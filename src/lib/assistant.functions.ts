import { createServerFn } from "@tanstack/react-start";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  BANDA_LANDMARKS,
  getBandaPlaceDirectory,
  restaurants,
  stalls,
  stallMenus,
  streetItems,
  looseItems,
  type RunnerStepAction,
} from "@/lib/local-data";
import {
  computeLegKms,
  heuristicParseRunnerTask,
  type ParsedRunnerStop,
  type ParsedRunnerTaskResult,
  type RunnerClarification,
} from "@/lib/runner-parser";
export type { ParsedRunnerStop, ParsedRunnerTaskResult, RunnerClarification };

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timeout`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

type Msg = { role: "user" | "assistant"; content: string };

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((input: { messages: Msg[]; lang: "en" | "hi" }) => input)
  .handler(async ({ data }) => {
    const geminiApiKey = process.env["GEMINI_API_KEY"];
    const system = `You are "Banda Mitra", the helpful assistant of BandaGo — a hyper-local super app for Banda, Uttar Pradesh.
You help with: MorningMilk (fresh dairy, dahi, paneer, ghee, chaach with Daily 8 AM Subscribe), MorningGoods (fresh fruit bowls, green salads, cold-pressed juices & daily sabzi basket), grocery ordering (below-MRP, 15 min delivery), street food (Local Bites: chaat, samosa, golgappe, momos), trusted workers (plumber, electrician, bike mechanic, carpenter), doctors and lab tests, room rentals, tutors, and skill services.
Key policies: free delivery above Rs149, packaging Rs5, small order (<Rs100) Rs15, express 15-min Rs25, MorningMilk 8 AM daily delivery, 7-day warranty on groceries/electronics/repairs, no overcharging above MRP.
Reply in ${data.lang === "hi" ? "simple Hindi (Devanagari)" : "simple English"}, keep it under 80 words, warm, cheerful, and practical.`;

    if (geminiApiKey) {
      try {
        const ai = new GoogleGenAI({
          apiKey: geminiApiKey,
          httpOptions: { headers: { "User-Agent": "aistudio-build" } },
        });
        const conversationText = data.messages
          .slice(-8)
          .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
          .join("\n");
        const res = await withTimeout(
          ai.models.generateContent({
            model: "gemini-4-hydrogen",
            contents: `${system}\n\nConversation history:\n${conversationText}\n\nAssistant reply:`,
          }),
          5500,
          "askAssistant",
        );
        if (res.text) return { reply: res.text.trim() };
      } catch (err) {
        console.warn("Gemini askAssistant error, using fallback response:", err);
      }
    }

    // High quality offline fallback responses
    const lastUserMsg =
      data.messages
        .filter((m) => m.role === "user")
        .pop()
        ?.content.toLowerCase() || "";

    if (data.lang === "hi") {
      if (
        lastUserMsg.includes("milk") ||
        lastUserMsg.includes("dairy") ||
        lastUserMsg.includes("दूध") ||
        lastUserMsg.includes("दही") ||
        lastUserMsg.includes("पनीर")
      ) {
        return {
          reply:
            "मॉर्निंग मिल्क से ताज़ा फुल क्रीम दूध, गाय का दूध, दही, मलाई पनीर, देसी घी और छाछ मंगाएं। दूध कार्ड पर 'डेली सब्सक्राइब' चालू करके रोज़ सुबह 8 बजे डिलीवरी पाएं!",
        };
      }
      if (
        lastUserMsg.includes("डिलीवरी") ||
        lastUserMsg.includes("delivery") ||
        lastUserMsg.includes("टाइम") ||
        lastUserMsg.includes("समय")
      ) {
        return {
          reply:
            "बांदा शहर में किराना 15 मिनट एक्सप्रेस डिलीवरी में उपलब्ध है! ₹149 से ऊपर के ऑर्डर पर डिलीवरी बिल्कुल फ्री है।",
        };
      }
      if (
        lastUserMsg.includes("मिस्त्री") ||
        lastUserMsg.includes("plumber") ||
        lastUserMsg.includes("electrician") ||
        lastUserMsg.includes("काम")
      ) {
        return {
          reply:
            "BandaGo पर सभी सत्यापित प्लंबर, इलेक्ट्रीशियन, कारपेंटर और बाइक मैकेनिक उपलब्ध हैं। 'Services' टैब में जाकर तुरंत कॉल करें।",
        };
      }
      if (
        lastUserMsg.includes("समोसा") ||
        lastUserMsg.includes("चाट") ||
        lastUserMsg.includes("खाना") ||
        lastUserMsg.includes("food")
      ) {
        return {
          reply:
            "कालू कुआँ और स्टेशन रोड के मशहूर समोसे, गोलगप्पे और टिक्की अब 'Local Bites' में उपलब्ध हैं, फ्लैट ₹10 डिलीवरी शुल्क में!",
        };
      }
      return {
        reply:
          "नमस्ते! मैं बांदा मित्र हूँ। BandaGo पर मॉर्निंग मिल्क, ताज़े फल-सलाद-जूस, किराना, समोसे-चाट या मिस्त्री के बारे में जो चाहें पूछें!",
      };
    } else {
      if (
        lastUserMsg.includes("milk") ||
        lastUserMsg.includes("dairy") ||
        lastUserMsg.includes("paneer")
      ) {
        return {
          reply:
            "MorningMilk delivers fresh Full Cream Milk, Cow Milk, Curd, Malai Paneer, Desi Ghee & Chaach — turn on Daily Subscribe for 8 AM doorstep delivery!",
        };
      }
      if (
        lastUserMsg.includes("delivery") ||
        lastUserMsg.includes("time") ||
        lastUserMsg.includes("fast")
      ) {
        return {
          reply:
            "Groceries are delivered in 15 minutes across Banda! Orders above ₹149 get free home delivery.",
        };
      }
      if (
        lastUserMsg.includes("plumber") ||
        lastUserMsg.includes("electrician") ||
        lastUserMsg.includes("worker")
      ) {
        return {
          reply:
            "You can find verified local plumbers, electricians, mechanics and carpenters with direct contact under the Services tab.",
        };
      }
      return {
        reply:
          "Namaste! I am Banda Mitra. Ask me about MorningMilk daily dairy, MorningGoods fruits & juices, 15-min grocery delivery, or verified repair workers!",
      };
    }
  });

// ============ Voice/text command → cart items ============

type ResolvedCartItem = {
  ref: string;
  section: "food" | "market";
  id: string;
  name: string;
  hindi: string | null;
  price: number;
  mrp: number | null;
  unit: string;
  imageKey: string;
  kind: "grocery" | "street" | "restaurant";
  minQty: number;
  stallId: string | null;
  stallName: string | null;
  restaurantId: string | null;
  restaurantName: string | null;
  loose: { perKg: number; grams: number } | null;
  qty: number;
  grams: number | null;
};

const FALLBACK_PRODUCTS = [
  {
    id: "fallback-atta",
    name: "Fortune Chakki Fresh Atta",
    hindi: "चक्की आटा",
    price: 245,
    mrp: 270,
    unit: "5 kg",
    image_key: "grocery-atta",
  },
  {
    id: "fallback-rice",
    name: "Premium Basmati Rice",
    hindi: "बासमती चावल",
    price: 520,
    mrp: 610,
    unit: "5 kg",
    image_key: "grocery-rice",
  },
  {
    id: "fallback-dal",
    name: "Arhar / Toor Dal",
    hindi: "अरहर दाल",
    price: 148,
    mrp: 175,
    unit: "1 kg",
    image_key: "grocery-pulses",
  },
  {
    id: "fallback-oil",
    name: "Mustard Oil",
    hindi: "सरसों तेल",
    price: 162,
    mrp: 185,
    unit: "1 L",
    image_key: "grocery-mustard-oil",
  },
  {
    id: "fallback-spices",
    name: "Everest Garam Masala",
    hindi: "गरम मसाला",
    price: 78,
    mrp: 90,
    unit: "100 g",
    image_key: "grocery-spices",
  },
  {
    id: "fallback-tea",
    name: "Red Label Tea",
    hindi: "चाय पत्ती",
    price: 142,
    mrp: 160,
    unit: "250 g",
    image_key: "grocery-tea",
  },
  {
    id: "fallback-milk",
    name: "Amul Taaza Toned Milk",
    hindi: "अमूल दूध",
    price: 33,
    mrp: 35,
    unit: "500 ml",
    image_key: "grocery-milk",
  },
  {
    id: "fallback-eggs",
    name: "Farm Fresh Eggs",
    hindi: "अंडे",
    price: 84,
    mrp: 95,
    unit: "Tray of 12",
    image_key: "grocery-eggs",
  },
  {
    id: "fallback-biscuits",
    name: "Parle-G Biscuits",
    hindi: "बिस्किट",
    price: 40,
    mrp: 48,
    unit: "Pack of 4",
    image_key: "grocery-biscuits",
  },
  {
    id: "fallback-namkeen",
    name: "Masala Namkeen Mix",
    hindi: "नमकीन",
    price: 48,
    mrp: 55,
    unit: "400 g",
    image_key: "grocery-namkeen",
  },
];

const resolve = new Map<string, Omit<ResolvedCartItem, "ref" | "qty" | "grams">>();

function registerCatalog() {
  if (resolve.size > 0) return resolve;
  for (const it of streetItems) {
    resolve.set(`sf-${it.id}`, {
      section: "food",
      id: it.id,
      name: it.name,
      hindi: it.hindi,
      price: it.price,
      mrp: null,
      unit: it.unit,
      imageKey: it.imageKey,
      kind: "street",
      minQty: it.minQty,
      stallId: null,
      stallName: null,
      restaurantId: null,
      restaurantName: null,
      loose: null,
    });
  }
  for (const s of stalls) {
    for (const m of stallMenus[s.id] ?? []) {
      const it = streetItems.find((x) => x.id === m.itemId);
      if (!it) continue;
      resolve.set(`stall-${s.id}-${m.itemId}`, {
        section: "food",
        id: `${s.id}:${it.id}`,
        name: `${it.name} — ${s.vendor}`,
        hindi: it.hindi,
        price: m.price ?? it.price,
        mrp: null,
        unit: it.unit,
        imageKey: it.imageKey,
        kind: "street",
        minQty: it.minQty,
        stallId: s.id,
        stallName: s.vendor,
        restaurantId: null,
        restaurantName: null,
        loose: null,
      });
    }
  }
  for (const r of restaurants) {
    for (const d of r.menu) {
      resolve.set(`dish-${r.id}-${d.id}`, {
        section: "food",
        id: `${r.id}:${d.id}`,
        name: `${d.name} — ${r.name}`,
        hindi: d.hindi,
        price: d.price,
        mrp: null,
        unit: "1 serving",
        imageKey: d.imageKey,
        kind: "restaurant",
        minQty: 1,
        stallId: null,
        stallName: null,
        restaurantId: r.id,
        restaurantName: r.name,
        loose: null,
      });
    }
  }
  for (const l of looseItems) {
    resolve.set(l.id, {
      section: "market",
      id: l.id,
      name: l.name,
      hindi: l.hindi,
      price: l.perKg,
      mrp: l.mrpPerKg ?? null,
      unit: `per kg · ${l.minGrams}g+`,
      imageKey: l.imageKey,
      kind: "grocery",
      minQty: 1,
      stallId: null,
      stallName: null,
      restaurantId: null,
      restaurantName: null,
      loose: { perKg: l.perKg, grams: l.minGrams },
    });
  }
  for (const p of FALLBACK_PRODUCTS) {
    resolve.set(`prod-${p.id}`, {
      section: "market",
      id: p.id,
      name: p.name,
      hindi: p.hindi,
      price: p.price,
      mrp: p.mrp ?? null,
      unit: p.unit,
      imageKey: p.image_key,
      kind: "grocery",
      minQty: 1,
      stallId: null,
      stallName: null,
      restaurantId: null,
      restaurantName: null,
      loose: null,
    });
  }
  return resolve;
}

async function loadProducts(): Promise<typeof FALLBACK_PRODUCTS> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return FALLBACK_PRODUCTS;
  try {
    const supa = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    });
    const { data } = await supa
      .from("products")
      .select("id, name, hindi, price, mrp, unit, image_key")
      .eq("active", true)
      .limit(80);
    if (data?.length) return data as unknown as typeof FALLBACK_PRODUCTS;
  } catch {
    /* fall back to static list */
  }
  return FALLBACK_PRODUCTS;
}

export const parseCartCommand = createServerFn({ method: "POST" })
  .inputValidator((input: { text: string; lang: "en" | "hi" }) => input)
  .handler(async ({ data }): Promise<{ reply: string; items: ResolvedCartItem[] }> => {
    const catalog = registerCatalog();
    const products = await loadProducts();
    for (const p of products) {
      catalog.set(`prod-${p.id}`, {
        section: "market",
        id: p.id,
        name: p.name,
        hindi: p.hindi ?? null,
        price: Number(p.price),
        mrp: p.mrp != null ? Number(p.mrp) : null,
        unit: p.unit,
        imageKey: p.image_key,
        kind: "grocery",
        minQty: 1,
        stallId: null,
        stallName: null,
        restaurantId: null,
        restaurantName: null,
        loose: null,
      });
    }

    const geminiApiKey = process.env["GEMINI_API_KEY"];

    if (geminiApiKey) {
      try {
        const ai = new GoogleGenAI({
          apiKey: geminiApiKey,
          httpOptions: { headers: { "User-Agent": "aistudio-build" } },
        });

        const catalogLines = [...catalog.entries()]
          .slice(0, 55)
          .map(
            ([ref, e]) =>
              `${ref}: ${e.name} (${e.hindi || ""}) ₹${e.price}${e.loose ? " [LOOSE grams]" : ""}`,
          )
          .join("\n");

        const prompt = `You parse shopping commands for BandaGo (Banda, UP) in Hindi, Bundeli, Hinglish, or English.
The user says: "${data.text}"
Catalog subset:
${catalogLines}

Rules:
- For loose items (mustard oil/sarson tel, desi ghee, dal, rice, sugar, atta with weight like 250g, 500g, 750g, 1kg, 1L), use the loose ref (e.g. "loose-mustard") and set "grams" in grams (e.g. 1L = 1000, 500g = 500).
- If user names a stall (Kalu Kuan = f1, Station Road = f2, Gupta Ji = f3, Chowk = f4), use "stall-f1-..." ref.
- Street food items have min qty 2.

Output a strictly valid JSON object with format:
{
  "reply": "short warm confirmation sentence in ${data.lang === "hi" ? "Hindi Devanagari" : "English"}",
  "items": [
    { "ref": "catalog_ref_key", "qty": 1, "grams": null }
  ]
}`;

        const res = await withTimeout(
          ai.models.generateContent({
            model: "gemini-4-hydrogen",
            config: {
              responseMimeType: "application/json",
            },
            contents: prompt,
          }),
          5500,
          "parseCartCommand",
        );

        if (res.text) {
          const cleanJson = res.text.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "");
          const parsed = JSON.parse(cleanJson) as {
            reply?: string;
            items?: { ref: string; qty?: number; grams?: number | null }[];
          };
          const items: ResolvedCartItem[] = [];
          for (const it of parsed.items ?? []) {
            const entry = catalog.get(it.ref);
            if (!entry) continue;
            const grams = it.grams != null && it.grams > 0 ? Math.round(it.grams) : null;
            const minQty = entry.minQty;
            const qty = Math.max(minQty, Math.min(20, Math.round(it.qty ?? 1) || 1));
            items.push({
              ...entry,
              ref: it.ref,
              qty,
              grams: entry.loose ? (grams ?? entry.loose.grams) : null,
            });
          }
          if (items.length > 0) {
            return { reply: parsed.reply ?? "Added to your cart!", items };
          }
        }
      } catch (err) {
        console.warn("Gemini parseCartCommand fallback to keyword matcher:", err);
      }
    }

    // Smart Hindi/Bundeli/English multi-item phrase parser
    const text = data.text.toLowerCase();
    const matched: ResolvedCartItem[] = [];
    const seenIds = new Set<string>();

    // Detect famous stall mention
    let detectedStallId: string | null = null;
    if (
      text.includes("kalu kuan") ||
      text.includes("कालू कुआं") ||
      text.includes("कालू कुआँ") ||
      text.includes("pankaj")
    ) {
      detectedStallId = "f1";
    } else if (text.includes("station") || text.includes("स्टेशन") || text.includes("shukla")) {
      detectedStallId = "f2";
    } else if (text.includes("gupta") || text.includes("गुप्ता") || text.includes("civil lines")) {
      detectedStallId = "f3";
    } else if (text.includes("chowk") || text.includes("चौक") || text.includes("bhaiya")) {
      detectedStallId = "f4";
    }

    // Split sentence by conjunctions ("aur", "and", ",", "तथा", "और") so quantities stay tied to their own item
    const clauses = text
      .split(/(?:\s+aur\s+|\s+and\s+|,|और|तथा|\+)/i)
      .map((c) => c.trim())
      .filter(Boolean);

    const parseGrams = (clause: string): number | null => {
      const m = /(\d+(?:\.\d+)?)\s*(kg|kilo|किलो|l|litre|liter|लीटर|ली\.|g|gm|grams?|ग्राम)/i.exec(
        clause,
      );
      if (!m || !m[1] || !m[2]) return null;
      const val = parseFloat(m[1]);
      const unit = m[2].toLowerCase();
      if (
        unit.startsWith("kg") ||
        unit.startsWith("kilo") ||
        unit.startsWith("किलो") ||
        unit.startsWith("l") ||
        unit.startsWith("ली")
      ) {
        return Math.round(val * 1000);
      }
      return Math.round(val);
    };

    const parseQty = (clause: string): number | null => {
      if (clause.includes("दो") || /\bdo\b/.test(clause)) return 2;
      if (clause.includes("तीन") || /\bteen\b/.test(clause)) return 3;
      if (clause.includes("चार") || /\bchar\b/.test(clause)) return 4;
      const m = /(\d+)\s*(?:plate|plates|प्लेट|pack|packs|पैक|pc|pcs|पीस)?/i.exec(clause);
      if (m && m[1]) {
        const n = parseInt(m[1], 10);
        if (n > 0 && n <= 20) return n;
      }
      return null;
    };

    const looseMatchers: { words: string[]; ref: string }[] = [
      { words: ["sarson", "sarso", "mustard", "सरसों", "tel", "तेल"], ref: "loose-mustard" },
      { words: ["ghee", "घी"], ref: "loose-ghee" },
      { words: ["arhar", "toor", "अरहर", "तूर"], ref: "loose-arhar" },
      { words: ["chana", "चना"], ref: "loose-chana" },
      { words: ["dal", "दाल"], ref: "loose-arhar" },
      { words: ["cheeni", "sugar", "चीनी", "शक्कर"], ref: "loose-sugar" },
      { words: ["chawal", "rice", "चावल"], ref: "loose-rice" },
      { words: ["atta", "आटा"], ref: "loose-atta" },
    ];

    const keywords: { words: string[]; ref: string; streetId?: string; defaultQty: number }[] = [
      {
        words: ["samosa", "समोसा", "समोसे"],
        ref: "sf-sf-samosa",
        streetId: "sf-samosa",
        defaultQty: 2,
      },
      {
        words: [
          "golgappe",
          "golgappa",
          "pani puri",
          "panipuri",
          "पानी पूरी",
          "पानीपूरी",
          "गोलगप्पे",
        ],
        ref: "sf-sf-golgappe",
        streetId: "sf-golgappe",
        defaultQty: 2,
      },
      {
        words: ["tikki", "chaat", "टिक्की", "चाट"],
        ref: "sf-sf-tikki",
        streetId: "sf-tikki",
        defaultQty: 2,
      },
      {
        words: ["momos", "momo", "मोमोज", "मोमो"],
        ref: "sf-sf-momos",
        streetId: "sf-momos",
        defaultQty: 2,
      },
      {
        words: ["kachori", "कचौड़ी", "कचौरी"],
        ref: "sf-sf-kachori",
        streetId: "sf-kachori",
        defaultQty: 2,
      },
      {
        words: ["paneer biryani", "पनीर बिरयानी"],
        ref: "dish-rest-zaika-zaika-paneer-biryani",
        defaultQty: 1,
      },
      {
        words: ["biryani", "बिरयानी"],
        ref: "dish-rest-zaika-zaika-chicken-biryani",
        defaultQty: 1,
      },
      { words: ["thali", "थाली"], ref: "dish-rest-anand-anand-thali", defaultQty: 1 },
      { words: ["shahi paneer", "शाही पनीर"], ref: "dish-rest-anand-anand-paneer", defaultQty: 1 },
      { words: ["noodles", "नूडल्स"], ref: "dish-rest-zaika-zaika-noodles", defaultQty: 1 },
      { words: ["milk", "दूध", "doodh", "amul"], ref: "prod-fallback-milk", defaultQty: 1 },
      { words: ["tea", "चाय", "chai"], ref: "prod-fallback-tea", defaultQty: 1 },
      { words: ["egg", "अंडे", "ande"], ref: "prod-fallback-eggs", defaultQty: 1 },
      { words: ["biscuit", "बिस्किट"], ref: "prod-fallback-biscuits", defaultQty: 1 },
      { words: ["namkeen", "नमकीन"], ref: "prod-fallback-namkeen", defaultQty: 1 },
      { words: ["masala", "spice", "मसाला"], ref: "prod-fallback-spices", defaultQty: 1 },
    ];

    for (const clause of clauses) {
      let matchedLoose = false;
      const grams = parseGrams(clause);

      // Check loose items first when weight/loose item is mentioned
      for (const lm of looseMatchers) {
        if (lm.words.some((w) => clause.includes(w))) {
          const entry = catalog.get(lm.ref);
          if (entry && entry.loose && !seenIds.has(entry.id)) {
            const finalGrams = grams ?? (clause.includes("1") ? 1000 : entry.loose.grams);
            seenIds.add(entry.id);
            matched.push({
              ...entry,
              ref: lm.ref,
              qty: 1,
              grams: finalGrams,
              loose: { perKg: entry.loose.perKg, grams: finalGrams },
            });
            matchedLoose = true;
            break;
          }
        }
      }
      if (matchedLoose) continue;

      for (const kw of keywords) {
        if (kw.words.some((w) => clause.includes(w))) {
          let targetRef = kw.ref;
          if (detectedStallId && kw.streetId) {
            const stallCandidate = `stall-${detectedStallId}-${kw.streetId}`;
            if (catalog.has(stallCandidate)) targetRef = stallCandidate;
          }
          const entry = catalog.get(targetRef);
          if (entry && !seenIds.has(entry.id)) {
            seenIds.add(entry.id);
            const parsedNum = parseQty(clause);
            const qty = parsedNum != null ? Math.max(entry.minQty, parsedNum) : kw.defaultQty;
            matched.push({
              ...entry,
              ref: targetRef,
              qty,
              grams: entry.loose ? entry.loose.grams : null,
            });
          }
        }
      }
    }

    if (matched.length > 0) {
      const names = matched
        .map((m) =>
          m.loose && m.grams
            ? `${m.name} (${m.grams >= 1000 ? `${m.grams / 1000}kg` : `${m.grams}g`})`
            : `${m.qty}× ${m.name}`,
        )
        .join(", ");
      const reply =
        data.lang === "hi"
          ? `आपके कार्ट में जोड़ दिया गया है: ${names}`
          : `Added to your cart: ${names}`;
      return { reply, items: matched };
    }

    const reply =
      data.lang === "hi"
        ? "माफ़ कीजिए, हम समझ नहीं पाए। जैसे बोलें: 'कालू कुआं से 2 प्लेट टिक्की और 1L सरसों तेल'।"
        : "Try saying: 'Kalu Kuan se 2 plate tikki aur 1L sarson tel' or '2 samosas and 500g arhar dal'.";
    return { reply, items: [] };
  });

// ============ AI Runner Multi-Stop Hinglish Task Parser ============

export const parseRunnerTask = createServerFn({ method: "POST" })
  .inputValidator((input: { text: string; lang: "en" | "hi"; currentArea?: string }) => input)
  .handler(async ({ data }): Promise<ParsedRunnerTaskResult> => {
    const fallback = heuristicParseRunnerTask(data.text, data.lang, data.currentArea);
    const geminiApiKey = process.env["GEMINI_API_KEY"];
    if (!geminiApiKey || !data.text.trim()) {
      return fallback;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });

      const landmarkList = BANDA_LANDMARKS.map((l) => l.name).join(", ");
      const shopList = getBandaPlaceDirectory()
        .filter((p) => p.kind !== "landmark")
        .map((p) => p.name)
        .join(", ");
      const prompt = `You are a smart hyper-local task runner parser for Banda, Uttar Pradesh, India.
User instruction (Hindi / Bundeli / Hinglish / English): "${data.text}"
User's current selected area: "${data.currentArea ?? "Civil Lines"}, Banda"
Known Banda landmarks: ${landmarkList}
Known Banda shops, stalls, restaurants & clinics: ${shopList}

Break this into an ordered list of stops/steps the rider must execute sequentially.
Rules:
1. Map informal place names to real Banda landmarks when possible (e.g., "balkhandi naka" -> "Balkhandi Naka, Banda", "sabji mandi" -> "Sabji Mandi, Banda", "ghar"/"home" -> drop stop).
2. Each stop has: type ("buy" | "pickup" | "pay" | "errand" | "drop"), address, landmarkMatch (if matching known landmark), note (specific shop + exact items/quantities/instructions).
3. Estimate total parcel weight in kg (estimatedWeightKg) realistically from the mentioned items (default 2 if unclear).
4. Generate helpful clarifyingQuestions ONLY when truly ambiguous or missing:
   - kind "missing_drop": if user wrote "ghar" / "home" or omitted exact delivery destination, ask them to confirm via Current GPS or Map pin.
   - kind "ambiguous_item": if user said something vague like "fal" (fruits) or "sabji" without naming which fruits or weights, ask which specific items & qty.
   - kind "confirm_weight": if weight seems heavy (>5kg), ask to confirm parcel weight.
5. Keep summary and questions in ${data.lang === "hi" ? "simple Hindi (Devanagari)" : "concise Hinglish/English"}.`;

      const res = await withTimeout(
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                estimatedWeightKg: { type: Type.NUMBER },
                stops: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: { type: Type.STRING },
                      address: { type: Type.STRING },
                      landmarkMatch: { type: Type.STRING },
                      note: { type: Type.STRING },
                    },
                    required: ["type", "address", "note"],
                  },
                },
                clarifyingQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      stopIndex: { type: Type.NUMBER },
                      kind: { type: Type.STRING },
                      question: { type: Type.STRING },
                      suggestion: { type: Type.STRING },
                    },
                    required: ["id", "kind", "question"],
                  },
                },
              },
              required: ["summary", "stops", "estimatedWeightKg", "clarifyingQuestions"],
            },
          },
          contents: prompt,
        }),
        5500,
        "parseRunnerTask",
      );

      if (res.text) {
        const cleanJson = res.text.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "");
        const parsed = JSON.parse(cleanJson) as {
          summary?: string;
          estimatedWeightKg?: number;
          stops?: Array<{
            type?: string;
            address?: string;
            landmarkMatch?: string;
            note?: string;
          }>;
          clarifyingQuestions?: Array<{
            id?: string;
            stopIndex?: number;
            kind?: string;
            question?: string;
            suggestion?: string;
          }>;
        };

        const validTypes: RunnerStepAction[] = ["buy", "pickup", "pay", "errand", "drop"];
        const mappedStops: ParsedRunnerStop[] = (parsed.stops ?? [])
          .filter((s) => s.address && s.note)
          .map((s) => ({
            type: validTypes.includes(s.type as RunnerStepAction)
              ? (s.type as RunnerStepAction)
              : "errand",
            address: s.address!,
            ...(s.landmarkMatch ? { landmarkMatch: s.landmarkMatch } : {}),
            note: s.note!,
            km: 1.2,
          }));

        if (mappedStops.length >= 1) {
          const validKinds = ["missing_drop", "ambiguous_item", "confirm_weight"] as const;
          const mappedQuestions: RunnerClarification[] = (parsed.clarifyingQuestions ?? []).map(
            (q, i) => ({
              id: q.id || `q-${i}`,
              ...(typeof q.stopIndex === "number" ? { stopIndex: q.stopIndex } : {}),
              kind: validKinds.includes(q.kind as (typeof validKinds)[number])
                ? (q.kind as RunnerClarification["kind"])
                : "ambiguous_item",
              question: q.question || "",
              ...(q.suggestion ? { suggestion: q.suggestion } : {}),
            }),
          );
          const enrichedStops = computeLegKms(mappedStops);
          return {
            summary: parsed.summary || fallback.summary,
            stops: enrichedStops,
            estimatedWeightKg: Math.max(
              0.5,
              Math.round((Number(parsed.estimatedWeightKg) || fallback.estimatedWeightKg) * 10) /
                10,
            ),
            clarifyingQuestions: mappedQuestions.filter((q) => q.question.length > 0),
          };
        }
      }
    } catch (err) {
      console.warn("Gemini parseRunnerTask fallback to heuristic parser:", err);
    }

    return fallback;
  });
