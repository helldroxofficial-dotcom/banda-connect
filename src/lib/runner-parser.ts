import {
  BANDA_LANDMARKS,
  haversineKm,
  resolveBandaCoords,
  searchBandaPlaces,
  type RunnerStepAction,
} from "@/lib/local-data";

export type ParsedRunnerStop = {
  type: RunnerStepAction;
  address: string;
  landmarkMatch?: string;
  lat?: number;
  lng?: number;
  note: string;
  km: number;
};

export type RunnerClarification = {
  id: string;
  stopIndex?: number;
  kind: "missing_drop" | "ambiguous_item" | "confirm_weight";
  question: string;
  suggestion?: string;
};

export type ParsedRunnerTaskResult = {
  summary: string;
  stops: ParsedRunnerStop[];
  estimatedWeightKg: number;
  clarifyingQuestions: RunnerClarification[];
};

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => {
    const idx = DEVANAGARI_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function estimateTaskWeightKg(text: string, defaultKg = 2): number {
  const raw = normalizeDigits(text);
  let totalGrams = 0;

  for (const m of raw.matchAll(/(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilo|kilos|किलो|किग्रा)/gi)) {
    totalGrams += parseFloat(m[1] || "0") * 1000;
  }
  for (const m of raw.matchAll(/(\d+(?:\.\d+)?)\s*(?:l|ltr|litre|liter|लीटर)/gi)) {
    totalGrams += parseFloat(m[1] || "0") * 1000;
  }
  for (const m of raw.matchAll(/(\d+(?:\.\d+)?)\s*(?:g|gm|gms|gram|grams|ग्राम)(?![a-z])/gi)) {
    totalGrams += parseFloat(m[1] || "0");
  }
  for (const m of raw.matchAll(
    /(\d+)\s*(?:samosa|samosas|samos|samose|समोसा|समोसे|plate|plates|प्लेट|box|pack|bottle|sack|bora|बोरी)/gi,
  )) {
    const unit = m[0].toLowerCase();
    const qty = parseInt(m[1] || "1", 10);
    if (unit.includes("sack") || unit.includes("bora") || unit.includes("बोरी")) {
      totalGrams += qty * 15000;
    } else if (unit.includes("box")) {
      totalGrams += qty * 1000;
    } else {
      totalGrams += qty * 150;
    }
  }

  if (totalGrams <= 0) return defaultKg;
  return Math.max(0.5, Math.round((totalGrams / 1000 + 0.5) * 10) / 10);
}

export function computeLegKms(stops: ParsedRunnerStop[]): ParsedRunnerStop[] {
  const enrichedAll = stops.map((s) => {
    const resolved =
      typeof s.lat === "number" && typeof s.lng === "number"
        ? { lat: s.lat, lng: s.lng }
        : resolveBandaCoords(s.address);
    return resolved ? { ...s, lat: resolved.lat, lng: resolved.lng } : { ...s };
  });

  return enrichedAll.map((s, idx) => {
    if (idx === 0) return { ...s, km: 0 };
    const prev = enrichedAll[idx - 1];
    const prevCoords =
      prev && typeof prev.lat === "number" && typeof prev.lng === "number"
        ? { lat: prev.lat, lng: prev.lng }
        : null;
    const curCoords =
      typeof s.lat === "number" && typeof s.lng === "number" ? { lat: s.lat, lng: s.lng } : null;

    if (prevCoords && curCoords) {
      const roadKm = Math.max(0.4, Math.round(haversineKm(prevCoords, curCoords) * 1.35 * 10) / 10);
      return { ...s, km: roadKm };
    }
    return { ...s, km: 1.4 };
  });
}

function findLandmarkOrShop(segLower: string) {
  const shops: Array<{
    name: string;
    lat: number;
    lng: number;
    matchedVia: "shop" | "landmark";
  }> = [];

  const shopHits = searchBandaPlaces(segLower, 5);
  for (const hit of shopHits) {
    if (hit.kind === "landmark") continue;
    const shortName = hit.name.split(",")[0]!.toLowerCase();
    const shortHindi = hit.hindi.split(",")[0]!.toLowerCase();
    const significantWords = shortName.split(/\s+/).filter((w) => w.length >= 4);
    const matchesTwoWords =
      significantWords.length >= 2 &&
      significantWords.filter((w) => segLower.includes(w)).length >= 2;
    const hindiWords = shortHindi.split(/\s+/).filter((w) => w.length >= 2);
    const matchesHindiWords =
      hindiWords.length >= 2 && hindiWords.filter((w) => segLower.includes(w)).length >= 2;
    if (
      segLower.includes(shortName) ||
      segLower.includes(shortHindi) ||
      matchesTwoWords ||
      matchesHindiWords
    ) {
      shops.push({ name: hit.name, lat: hit.lat, lng: hit.lng, matchedVia: "shop" });
      break;
    }
  }
  if (shops[0]) return shops[0];

  for (const lm of BANDA_LANDMARKS) {
    if (lm.aliases.some((a) => segLower.includes(a)) || segLower.includes(lm.name.toLowerCase())) {
      return { name: lm.name, lat: lm.lat, lng: lm.lng, matchedVia: "landmark" as const };
    }
  }

  return null;
}

function splitRunnerNarrative(raw: string): string[] {
  // Replace sequence phrases (both Hinglish/English and Devanagari Hindi) with a delimiter
  const normalized = raw
    .replace(/\s+(?:aur\s+fir|aur\s+phir|and\s+then|उसके\s+बाद|और\s+फिर)\s+/gi, " ||| ")
    .replace(/(?:^|\s)(?:phir|fir|then|फिर)(?=\s)/gi, " ||| ")
    // Split after "lekar / leke / laakar / लेकर / लेके / लाकर" when followed by a drop clause
    .replace(
      /(?<=\s(?:lekar|laakar|leke|लेकर|लाकर|लेके))\s+(?=[^|]*(?:ghar|home|drop|deliver|de\s+jana|de\s+aana|de\s+dena|pahucha|pahuncha|colony|lines|naka|road|chowk|kuan|घर|दे\s+जाना|दे\s+आना|पहुंचा|पहुँचा|लाइंस|रोड|चौक|नाका|कॉलोनी))/gi,
      " ||| ",
    )
    // Split on ", aur <clause with location/drop>" or " aur <clause with location/drop>"
    .replace(
      /(?:,\s*|\s+)(?:aur|and|और|तथा)\s+(?=[^,|]*(?:(?:^|\s)(?:se|par|pe|ghar|home|drop|deliver|de\s+jana|de\s+aana|से|पर|घर|दे\s+जाना|दे\s+आना|पहुंचा)(?=\s|$)|mandi|naka|road|chowk|kuan|lines|medical|sweets|मंडी|नाका|रोड|चौक|लाइंस|स्वीट्स))/gi,
      " ||| ",
    );

  return normalized
    .split("|||")
    .map((s) => s.replace(/^[,.\s]+|[,.\s]+$/g, "").trim())
    .filter(Boolean);
}

export function heuristicParseRunnerTask(
  text: string,
  lang: "en" | "hi",
  currentArea?: string,
): ParsedRunnerTaskResult {
  const raw = normalizeDigits(text.trim());
  const lower = raw.toLowerCase();
  const stops: ParsedRunnerStop[] = [];
  const questions: RunnerClarification[] = [];

  const estimatedWeightKg = estimateTaskWeightKg(raw, 2);
  const segments = splitRunnerNarrative(raw);

  for (const seg of segments) {
    const segL = seg.toLowerCase();

    const isSamePlaceRef =
      /(?:^|\s)(?:wahi\s+se|wahin\s+se|wahi\s+par|wahin\s+par|wahi\s+bhi|usi\s+jagah|same\s+place|वहीं\s+से|उसी\s+जगह|वहां\s+से|वहीं)(?=\s|$)/i.test(
        segL,
      ) && stops.length > 0;

    if (isSamePlaceRef) {
      const prev = stops[stops.length - 1]!;
      const cleanedSeg = seg
        .replace(/^(?:aur|and|और|तथा)\s+/i, "")
        .replace(/(?:^|\s)(?:le\s+lena|le\s+leana|le\s+aana|ले\s+लेना|ले\s+आना)(?=\s|$)/gi, "")
        .trim();
      if (cleanedSeg) {
        prev.note = prev.note ? `${prev.note}, ${cleanedSeg}` : cleanedSeg;
      }
      continue;
    }

    const isDropIntent =
      /(?:^|\s)(?:ghar|home|mere\s+paas|deliver|de\s+jana|de\s+aana|de\s+dena|pahucha|pahuncha|drop|la\s+dena|laa\s+dena|घर|पहुंचा|पहुँचा|दे\s+जाना|दे\s+आना|ला\s+देना)(?=\s|$)/i.test(
        segL,
      ) ||
      segL.includes("घर") ||
      segL.includes("पहुंचा") ||
      segL.includes("पहुँचा");

    const lm = findLandmarkOrShop(segL);

    const mentionsGenericHome =
      /(?:^|\s)(?:ghar|home|mere\s+paas|yaha|yahan|घर|यहाँ|यहा|मेरे\s+पास)(?=\s|$)/i.test(segL) ||
      segL.includes("घर");

    if (isDropIntent && (!lm || mentionsGenericHome)) {
      const dropNamedMatch =
        /^([^\n,;]{3,40}?)\s+(?:de\s+jana|de\s+aana|de\s+dena|pahucha|pahuncha|drop|deliver|दे\s+जाना|दे\s+आना|ला\s+देना|पहुंचा|पहुँचा)(?=\s|$)/i.exec(
          seg,
        );
      if (!mentionsGenericHome && dropNamedMatch?.[1]) {
        const cleanedDrop = dropNamedMatch[1]
          .replace(/^(?:aur|fir|phir|lekar|leke|और|फिर|लेकर)\s+/i, "")
          .trim();
        if (cleanedDrop) {
          stops.push({
            type: "drop",
            address: `${cleanedDrop}, Banda`,
            note: lang === "hi" ? "यहाँ सामान डिलीवर करें" : "Deliver all collected items here",
            km: 1.5,
          });
          continue;
        }
      }

      const homeAddr = currentArea
        ? `${currentArea}, Banda (Confirm exact house/pin)`
        : "Your Home / Current Location, Banda";
      stops.push({
        type: "drop",
        address: homeAddr,
        note: lang === "hi" ? "सामान घर पर डिलीवर करें" : "Deliver all collected items here",
        km: 1.5,
      });
      questions.push({
        id: "confirm-drop",
        stopIndex: stops.length - 1,
        kind: "missing_drop",
        question:
          lang === "hi"
            ? "आपने 'घर / यहाँ' लिखा है — पक्का पता या GPS लोकेशन कन्फर्म करें।"
            : "You mentioned 'Ghar / Home' — confirm exact house address or pick pin on Map / GPS.",
        suggestion:
          lang === "hi"
            ? "Use Current GPS दबाएं या मैप पर घर पिन करें"
            : "Tap 'GPS' or 'Map' to lock your exact house pin",
      });
      continue;
    }

    let address = lm ? lm.name : "";
    if (!address) {
      const seMatch = /([^\n,;]{3,40}?)\s+(?:se|से|par|पर|pe|पे)(?=\s|$)/i.exec(seg);
      if (seMatch?.[1]) {
        const cleaned = seMatch[1]
          .replace(/^(?:ek\s+kaam\s+karo|please|karo|bhai|aur|और|कृपया)\s+/i, "")
          .trim();
        if (cleaned && !/^(?:wahi|wahin|वहीं|वहां|ghar|घर)$/i.test(cleaned)) {
          address = `${cleaned}, Banda`;
        }
      }
    }
    if (!address) {
      address = isDropIntent ? "Civil Lines, Banda" : "Chowk Bazaar, Banda";
    }

    const actionType: RunnerStepAction = isDropIntent
      ? "drop"
      : /(?:bill|pay|jama|recharge|fees|जमा|बिल)/i.test(segL)
        ? "pay"
        : /(?:pick|collect|utha|keys|tiffin|file|उठा)/i.test(segL)
          ? "pickup"
          : "buy";

    let cleanNote = seg
      .replace(/^(?:ek\s+kaam\s+karo|please|aur|fir|phir|और|फिर)\s+/i, "")
      .replace(/\s+(?:lekar|laakar|leke|लेकर|लाकर|लेके)\s*$/i, "")
      .trim();

    if (lm) {
      const barePlace = lm.name.split(",")[0]!.trim();
      const escaped = barePlace.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const withoutLandmark = cleanNote
        .replace(new RegExp(`\\s*${escaped}\\s*(?:se|से|par|पर|pe|पे)?\\s*`, "i"), " ")
        .replace(/\s+/g, " ")
        .trim();
      if (withoutLandmark) {
        cleanNote = withoutLandmark;
      }
    }

    if (/^[^\n,]*?\s+(?:se|से)\s+\S/i.test(cleanNote)) {
      cleanNote = cleanNote.replace(/^[^\n,]*?\s+(?:se|से)\s+/i, "").trim();
    } else {
      cleanNote = cleanNote.replace(/\s+(?:se|से)\s*$/i, "").trim();
    }

    if (!cleanNote || (lm && cleanNote.toLowerCase() === lm.name.toLowerCase()) || isDropIntent) {
      if (isDropIntent) {
        cleanNote =
          lang === "hi"
            ? `${lm ? lm.name.split(",")[0] : "यहाँ"} सामान डिलीवर करें`
            : `Deliver all collected items${lm ? ` at ${lm.name.split(",")[0]}` : " here"}`;
      } else if (!cleanNote) {
        cleanNote = seg;
      }
    }

    stops.push({
      type: actionType,
      address,
      ...(lm ? { landmarkMatch: lm.name, lat: lm.lat, lng: lm.lng } : {}),
      note: cleanNote,
      km: 1.2,
    });
  }

  if (stops.length === 0) {
    stops.push(
      {
        type: "buy",
        address: "Chowk Bazaar, Banda",
        note: raw || "Buy requested items",
        km: 0,
      },
      {
        type: "drop",
        address: currentArea ? `${currentArea}, Banda` : "Civil Lines, Banda",
        note: lang === "hi" ? "डिलीवरी पता कन्फर्म करें" : "Confirm delivery address",
        km: 1.5,
      },
    );
  } else if (!stops.some((s) => s.type === "drop")) {
    stops.push({
      type: "drop",
      address: currentArea ? `${currentArea}, Banda` : "Your Location, Banda",
      note: lang === "hi" ? "सामान यहाँ पहुँचाएं" : "Final drop-off destination",
      km: 1.5,
    });
    questions.push({
      id: "missing-drop",
      stopIndex: stops.length - 1,
      kind: "missing_drop",
      question:
        lang === "hi"
          ? "अंतिम डिलीवरी लोकेशन साफ़ नहीं है — कृपया घर/ऑफिस का GPS या मैप पिन चुनें।"
          : "Final drop-off address isn't specified — confirm using GPS or pick on the Map.",
      suggestion: lang === "hi" ? "GPS से लोकेशन सेट करें" : "Set via Current GPS",
    });
  }

  if (/(?:^|\s)(?:fal|phal|fruits?|फल)(?=\s|,|$)/i.test(lower) || lower.includes("फल")) {
    const idx = stops.findIndex(
      (s) => /(?:^|\s)(?:fal|phal|fruits?)(?=\s|,|$)/i.test(s.note) || s.note.includes("फल"),
    );
    questions.push({
      id: "clarify-fruits",
      ...(idx >= 0 ? { stopIndex: idx } : {}),
      kind: "ambiguous_item",
      question:
        lang === "hi"
          ? "आपने 'फल (fruits)' लिखा है — कौन से फल और कितना वज़न लेना है? (जैसे: 1kg केला, 500g सेब)"
          : "You mentioned 'fruits (fal)' — please specify which fruits & quantity (e.g. 1kg Banana, 500g Apple).",
      suggestion: "1kg Banana & 500g Apple",
    });
  } else if (
    /(?:^|\s)(?:sabji|sabzi|vegetables?|सब्जी|सब्ज़ी)(?=\s|,|$)/i.test(lower) &&
    !/(?:aloo|bhindi|tamatar|pyaz|आलू|भिंडी|टमाटर|प्याज)/i.test(lower)
  ) {
    questions.push({
      id: "clarify-veggies",
      kind: "ambiguous_item",
      question:
        lang === "hi"
          ? "सब्ज़ी में क्या-क्या और कितने ग्राम/किलो लेना है, कृपया लिखें।"
          : "Which specific vegetables and weights should the rider buy?",
      suggestion: "Aloo 2kg, Tamatar 1kg",
    });
  }

  if (estimatedWeightKg > 5) {
    questions.push({
      id: "confirm-weight",
      kind: "confirm_weight",
      question:
        estimatedWeightKg > 10
          ? lang === "hi"
            ? `कुल वज़न ~${estimatedWeightKg} kg लग रहा है। बाइक राइडर अधिकतम 10kg ले जा सकते हैं — इससे ज़्यादा के लिए ई-रिक्शा डिमांड पोस्ट करें।`
            : `Estimated load is ~${estimatedWeightKg} kg. Bike riders carry max 10kg — above 10kg we'll arrange an E-Rickshaw.`
          : lang === "hi"
            ? `अनुमानित वज़न ~${estimatedWeightKg} kg है (5–10 kg स्लैब)। ज़रूरत हो तो वज़न एडजस्ट करें।`
            : `Estimated load is ~${estimatedWeightKg} kg (5–10 kg slab). Adjust weight if needed.`,
    });
  }

  const enriched = computeLegKms(stops);
  return {
    summary:
      lang === "hi"
        ? `${enriched.length} स्टॉप का टास्क तैयार किया गया (~${estimatedWeightKg} kg अनुमानित वज़न)।`
        : `Parsed ${enriched.length}-stop task (~${estimatedWeightKg} kg estimated load).`,
    stops: enriched,
    estimatedWeightKg,
    clarifyingQuestions: questions,
  };
}

export type LocalRunnerOrder = {
  id: string;
  section: "services";
  total: number;
  status: string;
  rider_name: string | null;
  created_at: string;
  payment_method: string;
  runner_details: Array<{
    type: RunnerStepAction;
    address: string;
    note: string;
    km: number;
    lat?: number;
    lng?: number;
  }>;
  items: Array<{ name: string; qty: number; image_key?: string }>;
};

const LOCAL_RUNNER_ORDERS_KEY = "banda.runner.orders.v1";

export function readLocalRunnerOrders(): LocalRunnerOrder[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_RUNNER_ORDERS_KEY) || "[]") as LocalRunnerOrder[];
  } catch {
    return [];
  }
}

export function saveLocalRunnerOrder(order: LocalRunnerOrder) {
  if (typeof window === "undefined") return;
  try {
    const existing = readLocalRunnerOrders().filter((o) => o.id !== order.id);
    localStorage.setItem(
      LOCAL_RUNNER_ORDERS_KEY,
      JSON.stringify([order, ...existing].slice(0, 12)),
    );
  } catch {
    /* ignore */
  }
}
