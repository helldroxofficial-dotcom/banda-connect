import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bike,
  CheckCircle2,
  Loader2,
  Map as MapIcon,
  Mic,
  MicOff,
  Navigation,
  Package,
  Plus,
  Route as RouteIcon,
  Sparkles,
  Trash2,
  Truck,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp, rupees } from "@/lib/app-store";
import { useCms } from "@/lib/cms-store";
import {
  runnerQuote,
  resolveBandaCoords,
  type RunnerStep,
  type RunnerStepAction,
} from "@/lib/local-data";
import { img } from "@/lib/images";
import { demandPostsQuery, myOrdersQuery } from "@/lib/queries";
import { parseRunnerTask, type RunnerClarification } from "@/lib/assistant.functions";
import {
  estimateTaskWeightKg,
  heuristicParseRunnerTask,
  readLocalRunnerOrders,
  type LocalRunnerOrder,
} from "@/lib/runner-parser";
import {
  MapPickerModal,
  RouteDistanceSync,
  RunnerRouteMap,
  StopLocationInput,
} from "@/components/app/map-location-picker";
import { ServicesSubNav } from "@/components/views/services-views";

export type RunnerMode = "ai" | "task" | "porter";

type LocalDemandRecord = {
  id: string;
  title: string;
  details: string;
  budget: string;
  status: string;
  created_at: string;
};

const LOCAL_ERIKSHAW_KEY = "banda.erikshaw.demands.v1";

function readLocalDemands(): LocalDemandRecord[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_ERIKSHAW_KEY) || "[]") as LocalDemandRecord[];
  } catch {
    return [];
  }
}

function saveLocalDemand(item: LocalDemandRecord) {
  if (typeof window === "undefined") return;
  try {
    const next = [item, ...readLocalDemands()].slice(0, 10);
    localStorage.setItem(LOCAL_ERIKSHAW_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

type UiRunnerStep = RunnerStep & { uid: string };

function makeStep(
  uid: string,
  type: RunnerStepAction,
  address: string,
  note = "",
  km = 1.2,
): UiRunnerStep {
  const coords = resolveBandaCoords(address);
  return {
    uid,
    type,
    address,
    note,
    km,
    ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
  };
}

function stripStepUids(list: UiRunnerStep[]): RunnerStep[] {
  return list.map(({ uid: _uid, ...rest }) => rest);
}

export function RunnerBuilder({
  initialMode = "ai",
  showNav = true,
}: {
  initialMode?: RunnerMode;
  showNav?: boolean;
}) {
  const { t, lang, area, user, services, setActiveCart, setCartOpen } = useApp();
  const { cms } = useCms();
  const qc = useQueryClient();
  const parseTaskFn = useServerFn(parseRunnerTask);
  const { data: myOrders = [] } = useQuery(myOrdersQuery(user?.id));
  const { data: allDemands = [] } = useQuery(demandPostsQuery());

  const [mode, setMode] = useState<RunnerMode>(initialMode);
  const [aiInput, setAiInput] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [clarifications, setClarifications] = useState<RunnerClarification[]>([]);
  const [clarifyInputs, setClarifyInputs] = useState<Record<string, string>>({});

  const [taskWeightKg, setTaskWeightKg] = useState<number>(2);
  const [porterWeightKg, setPorterWeightKg] = useState<number>(1.5);
  const [porterPreset, setPorterPreset] = useState<string>("");
  const [activeStopIdx, setActiveStopIdx] = useState<number>(0);
  const [mapModalStopIdx, setMapModalStopIdx] = useState<number | null>(null);
  const [showRouteMap, setShowRouteMap] = useState<boolean>(false);
  const [localDemands, setLocalDemands] = useState<LocalDemandRecord[]>([]);
  const [localRunnerOrders, setLocalRunnerOrders] = useState<LocalRunnerOrder[]>([]);
  const [postingErikshaw, setPostingErikshaw] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const uidCounterRef = useRef(1);

  const [taskSteps, setTaskSteps] = useState<UiRunnerStep[]>(() => [
    makeStep("task-buy-0", "buy", "Balkhandi Naka, Banda", "", 0),
    makeStep("task-drop-1", "drop", `${area}, Banda`, "", 1.4),
  ]);
  const [porterSteps, setPorterSteps] = useState<UiRunnerStep[]>(() => [
    makeStep("porter-pickup-0", "pickup", "Station Road, Banda", "Parcel Pickup", 0),
    makeStep("porter-drop-1", "drop", `${area}, Banda`, "Parcel Drop", 1.5),
  ]);

  useEffect(() => {
    setMode(initialMode);
    setActiveStopIdx(0);
    setMapModalStopIdx(null);
  }, [initialMode]);

  const steps = mode === "porter" ? porterSteps : taskSteps;
  const setSteps = mode === "porter" ? setPorterSteps : setTaskSteps;
  const weightKg = mode === "porter" ? porterWeightKg : taskWeightKg;
  const setWeightKg = mode === "porter" ? setPorterWeightKg : setTaskWeightKg;

  useEffect(() => {
    setLocalDemands(readLocalDemands());
    setLocalRunnerOrders(readLocalRunnerOrders());
    const syncLocalOrders = () => setLocalRunnerOrders(readLocalRunnerOrders());
    window.addEventListener("banda-runner-orders-updated", syncLocalOrders);
    return () => {
      window.removeEventListener("banda-runner-orders-updated", syncLocalOrders);
      try {
        recognitionRef.current?.stop();
      } catch {
        /* ignore */
      }
    };
  }, []);

  const switchMode = (nextMode: RunnerMode) => {
    setMode(nextMode);
    setActiveStopIdx(0);
    setMapModalStopIdx(null);
  };

  const updateStepFor = useCallback(
    (targetMode: RunnerMode, idx: number, patch: Partial<RunnerStep>) => {
      const setter = targetMode === "porter" ? setPorterSteps : setTaskSteps;
      setter((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
    },
    [],
  );

  const updateStep = useCallback(
    (idx: number, patch: Partial<RunnerStep>) => {
      updateStepFor(mode, idx, patch);
    },
    [mode, updateStepFor],
  );

  const handleLegDistances = useCallback(
    (legKms: number[]) => {
      const setter = mode === "porter" ? setPorterSteps : setTaskSteps;
      setter((prev) => {
        if (legKms.length !== prev.length) return prev;
        let changed = false;
        const next = prev.map((s, i) => {
          const km = legKms[i] ?? s.km;
          if (Math.abs(km - s.km) > 0.05) changed = true;
          return { ...s, km };
        });
        return changed ? next : prev;
      });
    },
    [mode],
  );

  const handleMapClickPin = useCallback(
    (idx: number, coords: { lat: number; lng: number }) => {
      const curTarget = steps[idx];
      if (mode !== "porter" && curTarget?.type === "drop") {
        setClarifications((cq) => cq.filter((q) => q.kind !== "missing_drop"));
      }
      const setter = mode === "porter" ? setPorterSteps : setTaskSteps;
      setter((prev) =>
        prev.map((s, i) =>
          i === idx
            ? {
                ...s,
                lat: coords.lat,
                lng: coords.lng,
                address:
                  s.address && !s.address.includes("Confirm") && !s.address.startsWith("Your ")
                    ? s.address
                    : `Pinned (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}), Banda`,
              }
            : s,
        ),
      );
      toast.success(t(`Stop #${idx + 1} pinned on Map!`, `स्टॉप #${idx + 1} मैप पर पिन हो गया!`));
    },
    [mode, steps, t],
  );

  const addStop = () => {
    const insertAt = Math.max(1, taskSteps.length - 1);
    const uid = `stop-${uidCounterRef.current++}`;
    setTaskSteps((prev) => {
      const next = [...prev];
      next.splice(insertAt, 0, makeStep(uid, "buy", "Sabji Mandi, Banda", "", 1.0));
      return next;
    });
    setActiveStopIdx(insertAt);
  };

  const removeStop = (idx: number) => {
    if (taskSteps.length <= 2) return;
    setTaskSteps((prev) => prev.filter((_, i) => i !== idx));
    setActiveStopIdx((cur) => Math.max(0, cur >= idx ? cur - 1 : cur));
  };

  const moveStop = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= taskSteps.length) return;
    setTaskSteps((prev) => {
      const next = [...prev];
      const a = next[idx]!;
      const b = next[target]!;
      next[idx] = b;
      next[target] = a;
      return next;
    });
    setActiveStopIdx(target);
  };

  const quote = runnerQuote(steps, weightKg, {
    includedKm: cms.fees.runnerIncludedKm,
    baseFee: cms.fees.runnerBaseFee,
    perKm: cms.fees.runnerPerKm,
    extraStop: cms.fees.runnerExtraStop,
    heavySurcharge: cms.fees.runnerHeavySurcharge,
    bikeMaxKg: cms.fees.bikeMaxKg,
  });

  const handleAnalyzeTask = async (customText?: string) => {
    if (aiBusy) return;
    const text = (customText ?? aiInput).trim();
    if (!text) {
      toast.error(t("Type or speak your task first", "पहले अपना काम लिखें या बोलें"));
      return;
    }
    setAiBusy(true);
    try {
      let res;
      try {
        res = await Promise.race([
          parseTaskFn({ data: { text, lang, currentArea: area } }),
          new Promise<never>((_resolve, reject) => {
            setTimeout(() => reject(new Error("Task parser timeout")), 6500);
          }),
        ]);
      } catch {
        res = heuristicParseRunnerTask(text, lang, area);
      }
      setAiSummary(res.summary);
      setTaskWeightKg(res.estimatedWeightKg);
      setClarifications(res.clarifyingQuestions);
      setTaskSteps(
        res.stops.map((s, i) => ({
          uid: `ai-${uidCounterRef.current++}-${i}`,
          type: s.type,
          address: s.address,
          note: s.note,
          km: s.km,
          ...(typeof s.lat === "number" ? { lat: s.lat } : {}),
          ...(typeof s.lng === "number" ? { lng: s.lng } : {}),
        })),
      );
      setActiveStopIdx(0);
      toast.success(
        t(
          "Editable task plan ready! Review or pin stops below.",
          "टास्क प्लान तैयार है! नीचे स्टॉप चेक या एडिट करें।",
        ),
      );
    } finally {
      setAiBusy(false);
    }
  };

  const toggleVoice = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error(
        t(
          "Voice input not supported in this browser — type below.",
          "इस ब्राउज़र में वॉइस नहीं है — नीचे टाइप करें।",
        ),
      );
      return;
    }
    const rec = new Ctor();
    rec.lang = lang === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const heard = ev.results[0]?.[0]?.transcript ?? "";
      if (heard) {
        setAiInput(heard);
        void handleAnalyzeTask(heard);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try {
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      toast.error(
        t(
          "Could not access microphone — please type your task below.",
          "माइक शुरू नहीं हो सका — कृपया नीचे टाइप करें।",
        ),
      );
    }
  };

  const applyClarificationGps = (q: RunnerClarification) => {
    const idx =
      typeof q.stopIndex === "number"
        ? q.stopIndex
        : Math.max(
            0,
            steps.findIndex((s) => s.type === "drop"),
          );
    if (!navigator.geolocation) {
      toast.error(t("GPS not available", "GPS उपलब्ध नहीं"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateStep(idx, {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          address: t("Verified Current Home GPS, Banda", "सत्यापित वर्तमान घर GPS, बांदा"),
        });
        setClarifications((prev) => prev.filter((item) => item.id !== q.id));
        toast.success(t("Drop location locked to GPS!", "ड्रॉप लोकेशन GPS से लॉक हो गई!"));
      },
      () => {
        toast.error(t("Allow location permission to use GPS", "GPS के लिए लोकेशन अनुमति दें"));
      },
    );
  };

  const applyClarificationAnswer = (q: RunnerClarification) => {
    const answer = (clarifyInputs[q.id] || q.suggestion || "").trim();
    if (!answer) return;
    const idx = typeof q.stopIndex === "number" ? q.stopIndex : Math.max(0, steps.length - 2);
    const target = steps[idx];
    if (target) {
      updateStep(idx, {
        note: target.note.includes(answer) ? target.note : `${target.note} (${answer})`,
      });
    }
    const extraKg = estimateTaskWeightKg(answer, 0);
    if (extraKg > 0) {
      setWeightKg((prev) =>
        Math.min(100, Math.round((prev + Math.max(0, extraKg - 0.5)) * 10) / 10),
      );
    }
    setClarifications((prev) => prev.filter((item) => item.id !== q.id));
    toast.success(t("Task details updated!", "टास्क विवरण अपडेट हो गया!"));
  };

  const bookRunner = () => {
    if (quote.requiresErikshaw) {
      toast.error(
        t(
          `Bike riders carry max ${cms.fees.bikeMaxKg} kg. Post an E-Rickshaw demand below!`,
          `बाइक राइडर अधिकतम ${cms.fees.bikeMaxKg} kg ले जा सकते हैं। नीचे ई-रिक्शा डिमांड पोस्ट करें!`,
        ),
      );
      return;
    }
    if (steps.length < 2) {
      toast.error(t("At least 2 stops are required", "कम से कम 2 स्टॉप ज़रूरी हैं"));
      return;
    }
    const hasUnresolvedDrop =
      mode === "ai" &&
      clarifications.some((q) => q.kind === "missing_drop") &&
      steps.some(
        (s) =>
          s.type === "drop" &&
          (s.address.includes("Confirm") || s.address.startsWith("Your ")) &&
          typeof s.lat !== "number",
      );
    if (hasUnresolvedDrop) {
      toast.error(
        t(
          "Please confirm the final drop destination first (GPS or Map pin).",
          "पहले अंतिम डिलीवरी लोकेशन कन्फर्म करें (GPS या मैप पिन)।",
        ),
      );
      return;
    }
    const valid = steps.every((s) => s.address.trim().length > 0);
    if (!valid) {
      toast.error(t("Please enter address for all stops", "कृपया सभी स्टॉप का पता लिखें"));
      return;
    }
    const id = `runner-${Date.now()}`;
    const modeTag = mode === "porter" ? "Porter Parcel" : "Banda Task Runner";
    const startLabel = steps[0]?.address.split(",")[0]?.trim() || "Start";
    const endLabel = steps[steps.length - 1]?.address.split(",")[0]?.trim() || "Drop";
    services.add({
      id,
      name: `${modeTag} (${steps.length} stops · ${quote.totalKm.toFixed(1)} km · ${weightKg} kg)`,
      hindi: `${mode === "porter" ? "पोर्टर पार्सल" : "बांदा टास्क रनर"} (${steps.length} स्टॉप · ${quote.totalKm.toFixed(1)} किमी · ${weightKg} kg)`,
      price: quote.fee,
      mrp: null,
      unit: `${startLabel} → ${endLabel}`,
      imageKey: "runner",
      runner: { steps: stripStepUids(steps) },
    });
    setActiveCart("services");
    setCartOpen(true);
    toast.success(t("Task added to Services cart!", "टास्क सर्विसेज़ कार्ट में जुड़ गया!"));
  };

  const postErikshawDemand = async () => {
    const valid = steps.every((s) => s.address.trim().length > 0);
    if (!valid) {
      toast.error(t("Fill pickup & drop stops first", "पहले पिकअप और ड्रॉप पता भरें"));
      return;
    }
    setPostingErikshaw(true);
    const routeText = steps
      .map((s, i) => `#${i + 1} [${s.type}] ${s.address}: ${s.note}`)
      .join(" | ");
    const estFare = Math.max(90, Math.round(quote.fee + weightKg * 4));
    const title = `E-Rickshaw Load (~${weightKg} kg · ${quote.totalKm.toFixed(1)} km)`;

    const { error } = await supabase.from("demand_posts").insert({
      title,
      category: "erikshaw",
      budget: `Est. ₹${estFare}`,
      details: routeText,
      location: steps[0]?.address || area,
      user_id: user?.id ?? null,
    });
    setPostingErikshaw(false);

    if (error) {
      saveLocalDemand({
        id: `local-${Date.now()}`,
        title,
        details: routeText,
        budget: `Est. ₹${estFare}`,
        status: "pending_erikshaw",
        created_at: new Date().toISOString(),
      });
      setLocalDemands(readLocalDemands());
      toast.success(
        t(
          "E-Rickshaw demand saved! Track status below.",
          "ई-रिक्शा डिमांड सेव हो गई! नीचे स्टेटस ट्रैक करें।",
        ),
      );
      return;
    }

    void qc.invalidateQueries({ queryKey: ["demand-posts"] });
    void qc.invalidateQueries({ queryKey: ["my-demand-posts"] });
    toast.success(
      t(
        "Heavy Load E-Rickshaw demand posted! Our ops team will arrange & update live status.",
        "ई-रिक्शा भारी सामान डिमांड पोस्ट हो गई! टीम जल्द ही ई-रिक्शा अरेंज करेगी।",
      ),
    );
  };

  const erikshawDemands = allDemands.filter((d) => d.category === "erikshaw");
  const activeRunnerOrders = myOrders.filter(
    (o) => o.section === "services" || o.runner_details != null,
  );

  const actionLabels: Record<RunnerStepAction, { en: string; hi: string; emoji: string }> = {
    buy: { en: "Buy Items", hi: "सामान खरीदें", emoji: "🛒" },
    pickup: { en: "Pickup Parcel", hi: "पिकअप", emoji: "📦" },
    pay: { en: "Pay / Deposit", hi: "बिल / पेमेंट", emoji: "💳" },
    errand: { en: "General Task", hi: "अन्य काम", emoji: "⚡" },
    drop: { en: "Drop / Deliver", hi: "डिलीवर करें", emoji: "🏠" },
  };

  const quickTemplates = [
    {
      label: t("Samosa + Sabji", "समोसे + सब्ज़ी"),
      prompt:
        lang === "hi"
          ? "बलखंडी नाका से छप्पन भोग के समोसे 5 और सब्ज़ी मंडी से आलू 5kg, भिंडी 200gm लेकर घर दे जाना"
          : "balkhandi naka se chhappan bhog ke samose 5 aur sabji mandi se aloo 5kg, bhindi 200gm aur ghar de jana",
    },
    {
      label: t("Dawai + Sweets", "दवाई + मिठाई"),
      prompt:
        lang === "hi"
          ? "स्टेशन रोड मेडिकल स्टोर से दवाई और साहू स्वीट्स से पेड़ा 500g लेकर सिविल लाइंस दे आना"
          : "Station Road Shri Ram Medical se dawai aur Sahu Sweets se peda 500g lekar Civil Lines de aana",
    },
  ];

  const activeModalStep =
    mapModalStopIdx != null && steps[mapModalStopIdx] ? steps[mapModalStopIdx] : null;

  return (
    <div className="animate-tab-in space-y-3.5">
      {showNav && (
        <div className="hidden md:block">
          <ServicesSubNav active={mode === "porter" ? "porter" : "runner"} />
        </div>
      )}

      {/* Obsidian Editorial Runner Hero + Capsule Mode Switcher */}
      <div className="space-y-2.5">
        <div className="obsidian-panel hero-sheen relative flex items-center gap-3.5 overflow-hidden rounded-[28px] p-4 shadow-[var(--shadow-lift)] sm:gap-4 sm:px-5 sm:py-5">
          <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/30 blur-2xl" />
          <div className="relative z-10 shrink-0">
            <img
              src={img("runner")}
              alt="BandaGo Runner"
              className="h-14 w-14 rounded-[18px] border-2 border-white/20 object-cover shadow-soft sm:h-16 sm:w-16"
            />
            <span className="live-dot absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[var(--obsidian)] bg-primary" />
          </div>
          <div className="relative z-10 min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="badge-shine rounded-full bg-amber px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-foreground">
                {mode === "porter" ? t("Parcel", "पार्सल") : t("15m Errand", "15m रनर")}
              </span>
              <span className="text-[10px] font-bold text-obsidian-foreground/70">
                {t(`Up to ${cms.fees.bikeMaxKg} kg`, `${cms.fees.bikeMaxKg} kg तक`)}
              </span>
            </div>
            <h1 className="editorial-italic mt-1 text-[22px] font-black leading-tight text-obsidian-foreground sm:text-2xl">
              {mode === "porter"
                ? t("Porter Parcel", "पोर्टर पार्सल")
                : t("BandaGo Runner", "बांदागो रनर")}
            </h1>
            {/* Animated Route Line Motion Graphic */}
            <svg
              viewBox="0 0 180 18"
              className="mt-1.5 h-4 w-full max-w-[210px]"
              aria-hidden="true"
            >
              <circle cx="6" cy="9" r="4" className="fill-amber" />
              <line
                x1="14"
                y1="9"
                x2="166"
                y2="9"
                stroke="#34d399"
                strokeOpacity="0.85"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="route-dash"
              />
              <circle cx="174" cy="9" r="4" className="live-dot fill-primary" />
            </svg>
          </div>
        </div>

        <div className="flex gap-1 rounded-full border border-border/70 bg-muted/65 p-1">
          {(
            [
              { id: "ai" as RunnerMode, icon: Wand2, label: t("AI Auto", "AI ऑटो") },
              { id: "task" as RunnerMode, icon: Bike, label: t("Stops", "स्टॉप्स") },
              { id: "porter" as RunnerMode, icon: Package, label: t("Porter", "पोर्टर") },
            ] as const
          ).map(({ id, icon: Icon, label }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchMode(id)}
                className={`press flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-extrabold transition-all ${
                  active
                    ? "bg-obsidian text-obsidian-foreground shadow-soft"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-amber" : ""}`} />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="space-y-4">
          {/* Mode 1: Focused AI Auto Task Composer */}
          {mode === "ai" && (
            <div className="soft-edge-shadow space-y-3 rounded-[28px] bg-cream p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <Sparkles className="h-4 w-4 text-amber-foreground" />
                  {t("1. Tell us what to do (Hindi / English)", "1. अपना काम बोलकर या लिखकर बताएं")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {quickTemplates.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => {
                        setAiInput(tpl.prompt);
                        void handleAnalyzeTask(tpl.prompt);
                      }}
                      className="press rounded-lg border border-primary/30 bg-card px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary-soft"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <textarea
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleAnalyzeTask();
                    }
                  }}
                  placeholder={t(
                    'e.g. "Balkhandi naka Chhappan Bhog se 5 samose, Sabji Mandi se 2kg aloo lekar ghar de jana"',
                    'जैसे: "बलखंडी नाका छप्पन भोग से 5 समोसे और सब्जी मंडी से 2kg आलू लेकर घर दे जाना"',
                  )}
                  className="min-h-[78px] flex-1 rounded-lg border border-border bg-card p-3 text-xs font-medium outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={toggleVoice}
                  className={`press flex w-14 shrink-0 flex-col items-center justify-center rounded-lg border text-[11px] font-bold ${
                    listening
                      ? "animate-pulse border-rose-500 bg-rose-500 text-white"
                      : "border-primary/40 bg-card text-primary hover:bg-primary-soft"
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  <span className="mt-1">
                    {listening ? t("Stop", "रुकें") : t("Speak", "बोलें")}
                  </span>
                </button>
              </div>

              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void handleAnalyzeTask()}
                className="press flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-amber text-xs font-extrabold text-amber-foreground disabled:opacity-60"
              >
                {aiBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                {aiBusy
                  ? t("Building stops…", "स्टॉप तैयार हो रहे हैं…")
                  : t("Generate Editable Task Plan", "टास्क प्लान बनाएं (एडिट करें)")}
              </button>

              {aiSummary && (
                <p className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary-soft/60 px-3 py-2 text-xs font-bold text-primary">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {aiSummary}
                </p>
              )}

              {clarifications.length > 0 && (
                <div className="space-y-2 rounded-lg border border-amber bg-card p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-amber-foreground">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {t("Quick confirmation needed", "कृपया यह कन्फर्म करें")}
                  </p>
                  {clarifications.map((q) => (
                    <div key={q.id} className="space-y-2 rounded-lg bg-muted/50 p-2.5 text-xs">
                      <p className="font-bold text-foreground">{q.question}</p>
                      {q.kind === "missing_drop" ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => applyClarificationGps(q)}
                            className="press rounded-lg bg-primary px-3 py-1.5 text-[11px] font-extrabold text-primary-foreground"
                          >
                            {t("Use Current GPS", "वर्तमान GPS चुनें")}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const idx =
                                typeof q.stopIndex === "number"
                                  ? q.stopIndex
                                  : Math.max(0, steps.length - 1);
                              setActiveStopIdx(idx);
                              setMapModalStopIdx(idx);
                            }}
                            className="press rounded-lg border border-primary bg-card px-3 py-1.5 text-[11px] font-extrabold text-primary"
                          >
                            {t("Pick on Map", "मैप पर चुनें")}
                          </button>
                        </div>
                      ) : q.kind === "ambiguous_item" ? (
                        <div className="flex gap-1.5">
                          <input
                            value={clarifyInputs[q.id] ?? ""}
                            onChange={(e) =>
                              setClarifyInputs((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                applyClarificationAnswer(q);
                              }
                            }}
                            placeholder={q.suggestion ?? t("Type exact items…", "सही सामान लिखें…")}
                            className="h-9 flex-1 rounded-lg border border-border bg-card px-2.5 text-xs outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            onClick={() => applyClarificationAnswer(q)}
                            className="press rounded-lg bg-primary px-3 text-[11px] font-extrabold text-primary-foreground"
                          >
                            {t("Update", "अपडेट")}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setClarifications((prev) => prev.filter((item) => item.id !== q.id))
                          }
                          className="press rounded-lg bg-primary px-3 py-1.5 text-[11px] font-extrabold text-primary-foreground"
                        >
                          {t(`Confirm ${weightKg} kg`, `${weightKg} kg कन्फर्म करें`)}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mode 3: Porter Parcel Quick Presets */}
          {mode === "porter" && (
            <div className="soft-edge-shadow space-y-2.5 rounded-[28px] bg-peach/70 p-4 sm:p-5">
              <p className="text-xs font-extrabold text-foreground">
                {t(
                  "Parcel Type (sets estimated weight automatically)",
                  "पार्सल प्रकार चुनें (वज़न अपने आप सेट होगा)",
                )}
              </p>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
                {[
                  { id: "docs", label: t("Docs / Keys", "कागज़ / चाबी"), w: 0.5 },
                  { id: "tiffin", label: t("Home Tiffin", "घर का टिफिन"), w: 1.5 },
                  { id: "box", label: t("Shop Box", "दुकान बॉक्स"), w: 4 },
                  { id: "electronics", label: t("Electronics", "इलेक्ट्रॉनिक्स"), w: 6 },
                  { id: "heavy", label: t("Heavy Sack (15kg+)", "भारी बोरी (15kg+)"), w: 16 },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPorterPreset(p.id);
                      setPorterSteps((prev) =>
                        prev.map((st, idx) => (idx === 0 ? { ...st, note: p.label } : st)),
                      );
                      setPorterWeightKg(p.w);
                    }}
                    className={`press shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      porterPreset === p.id
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-card text-foreground hover:border-primary/50"
                    }`}
                  >
                    {p.label} · {p.w} kg
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stops Builder Card */}
          <div className="soft-edge-shadow space-y-3 rounded-[28px] bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-foreground">
                  {mode === "ai"
                    ? t("2. Review & Edit Stops", "2. स्टॉप चेक और एडिट करें")
                    : t("Route Stops (Pickup → Drop)", "रास्ते के स्टॉप चुनें")}
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  {t(
                    "Type any shop or locality, or tap Map to pin manually",
                    "दुकान या मोहल्ला लिखें, या मैप बटन से पिन करें",
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRouteMap((v) => !v)}
                className="press flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary-soft/70 px-3 py-1.5 text-[11px] font-extrabold text-primary"
              >
                <MapIcon className="h-3.5 w-3.5" />
                {showRouteMap
                  ? t("Hide Map", "मैप छुपाएं")
                  : t(
                      `Route Map (${quote.totalKm.toFixed(1)} km)`,
                      `रूट मैप (${quote.totalKm.toFixed(1)} km)`,
                    )}
              </button>
            </div>

            {showRouteMap ? (
              <RunnerRouteMap
                steps={steps}
                activeStopIndex={activeStopIdx}
                onPickMapPoint={handleMapClickPin}
                onLegDistances={handleLegDistances}
                onOpenStopModal={(idx) => setMapModalStopIdx(idx)}
              />
            ) : (
              <RouteDistanceSync steps={steps} onLegDistances={handleLegDistances} />
            )}

            <div className="space-y-2.5">
              {steps.map((s, idx) => {
                const isSelected = idx === activeStopIdx;
                const isDrop = s.type === "drop";
                return (
                  <div
                    key={s.uid}
                    onClick={() => setActiveStopIdx(idx)}
                    className={`space-y-2 rounded-lg border p-3 transition-colors ${
                      isSelected ? "border-primary bg-primary-soft/15" : "border-border bg-muted/20"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`grid h-6 w-6 place-items-center rounded-md text-[11px] font-black text-white ${
                            isDrop ? "bg-rose-600" : "bg-primary"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        {mode === "porter" ? (
                          <span className="text-xs font-extrabold text-foreground">
                            {idx === 0
                              ? t("Pickup Point", "पिकअप पॉइंट")
                              : t("Drop Point", "ड्रॉप पॉइंट")}
                          </span>
                        ) : (
                          <select
                            value={s.type}
                            onChange={(e) =>
                              updateStep(idx, { type: e.target.value as RunnerStepAction })
                            }
                            className="h-8 rounded-lg border border-border bg-card px-2 text-xs font-bold outline-none focus:border-primary"
                          >
                            {(Object.keys(actionLabels) as RunnerStepAction[]).map((k) => (
                              <option key={k} value={k}>
                                {actionLabels[k].emoji} {t(actionLabels[k].en, actionLabels[k].hi)}
                              </option>
                            ))}
                          </select>
                        )}
                        {idx > 0 && (
                          <span className="text-[11px] font-extrabold text-primary tabular-nums">
                            · {s.km.toFixed(1)} km
                          </span>
                        )}
                      </div>

                      {mode !== "porter" && steps.length > 2 && (
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStop(idx, -1);
                            }}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === steps.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              moveStop(idx, 1);
                            }}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeStop(idx);
                            }}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-destructive"
                            aria-label="Remove stop"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <StopLocationInput
                      value={s.address}
                      placeholder={t(
                        "Search shop (e.g. Chhappan Bhog, Sahu) or area…",
                        "दुकान (जैसे छप्पन भोग, साहू स्वीट्स) या एरिया खोजें…",
                      )}
                      hasCoords={typeof s.lat === "number"}
                      {...(typeof s.lat === "number" ? { lat: s.lat } : {})}
                      {...(typeof s.lng === "number" ? { lng: s.lng } : {})}
                      stopLabel={`Stop #${idx + 1} · ${t(actionLabels[s.type].en, actionLabels[s.type].hi)}`}
                      onFocus={() => setActiveStopIdx(idx)}
                      onOpenMap={() => {
                        setActiveStopIdx(idx);
                        setMapModalStopIdx(idx);
                      }}
                      onChange={(val) => {
                        const resolved = resolveBandaCoords(val);
                        setSteps((prev) =>
                          prev.map((st, i) => {
                            if (i !== idx) return st;
                            if (resolved) {
                              return { ...st, address: val, lat: resolved.lat, lng: resolved.lng };
                            }
                            const copy: UiRunnerStep = { ...st, address: val };
                            delete copy.lat;
                            delete copy.lng;
                            return copy;
                          }),
                        );
                        if (mode !== "porter" && s.type === "drop" && resolved) {
                          setClarifications((prev) =>
                            prev.filter((q) => q.kind !== "missing_drop"),
                          );
                        }
                      }}
                      onSelectPlace={({ address, lat, lng }) => {
                        updateStep(idx, { address, lat, lng });
                        if (mode !== "porter" && s.type === "drop") {
                          setClarifications((prev) =>
                            prev.filter((q) => q.kind !== "missing_drop"),
                          );
                        }
                      }}
                    />

                    <input
                      value={s.note}
                      onChange={(e) => updateStep(idx, { note: e.target.value })}
                      placeholder={t(
                        s.type === "drop"
                          ? "House no., floor, receiver phone…"
                          : "Items / instructions at this stop (e.g. 5 Samosas)…",
                        s.type === "drop"
                          ? "मकान नं., फ्लोर, रिसीवर का नंबर…"
                          : "यहाँ से क्या लेना / करना है (जैसे: 5 समोसे)…",
                      )}
                      className="h-9 w-full rounded-lg border border-border bg-card px-3 text-xs outline-none focus:border-primary"
                    />
                  </div>
                );
              })}
            </div>

            {mode !== "porter" && (
              <button
                type="button"
                onClick={addStop}
                className="press flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-primary/50 bg-primary-soft/40 text-xs font-extrabold text-primary hover:bg-primary-soft"
              >
                <Plus className="h-3.5 w-3.5" />
                {t(
                  `Add another stop (+₹${cms.fees.runnerExtraStop})`,
                  `एक और स्टॉप जोड़ें (+₹${cms.fees.runnerExtraStop})`,
                )}
              </button>
            )}
          </div>
        </div>

        {/* Sticky Right Column on Desktop: Weight + Fare + Live Tracker */}
        <div className="space-y-4 lg:sticky lg:top-[120px]">
          {/* Load Weight Card */}
          <div className="soft-edge-shadow space-y-3 rounded-[28px] bg-mint/75 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-foreground">
                  {t("Load Weight", "सामान का वज़न")}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {t(
                    `≤5 kg normal · >${cms.fees.bikeMaxKg} kg E-Rickshaw`,
                    `≤5 kg सामान्य · >${cms.fees.bikeMaxKg} kg ई-रिक्शा`,
                  )}
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1">
                <input
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Math.max(0.5, Number(e.target.value) || 0.5))}
                  className="w-12 bg-transparent text-right text-sm font-black outline-none tabular-nums"
                />
                <span className="text-xs font-bold text-muted-foreground">kg</span>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {[1, 3, 5, 8, 12, 20].map((kg) => (
                <button
                  key={kg}
                  type="button"
                  onClick={() => setWeightKg(kg)}
                  className={`press rounded-lg border py-1.5 text-[11px] font-bold tabular-nums ${
                    Math.abs(weightKg - kg) < 0.6
                      ? kg > cms.fees.bikeMaxKg
                        ? "border-amber bg-amber-soft text-amber-foreground"
                        : "border-primary bg-primary-soft text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {kg}kg
                </button>
              ))}
            </div>
          </div>

          {/* Final Fare Breakdown / Booking CTA */}
          {quote.requiresErikshaw ? (
            <div className="soft-edge-shadow space-y-3 rounded-[28px] bg-amber-soft p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber text-amber-foreground">
                  <Truck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-black text-foreground">
                    {t(
                      `Load (${weightKg} kg) exceeds ${cms.fees.bikeMaxKg} kg bike limit`,
                      `सामान (${weightKg} kg) बाइक की ${cms.fees.bikeMaxKg} kg सीमा से ज़्यादा है`,
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t(
                      "Post an E-Rickshaw demand — our ops team arranges a local vehicle and updates live status.",
                      "ई-रिक्शा डिमांड पोस्ट करें — हमारी टीम लोकल ई-रिक्शा अरेंज करेगी।",
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={postingErikshaw}
                onClick={() => void postErikshawDemand()}
                className="press flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber text-sm font-extrabold text-amber-foreground disabled:opacity-60"
              >
                <Truck className="h-4 w-4" />
                {postingErikshaw
                  ? t("Posting Demand…", "डिमांड पोस्ट हो रही…")
                  : t(
                      `Request E-Rickshaw (${weightKg} kg)`,
                      `ई-रिक्शा डिमांड पोस्ट करें (${weightKg} kg)`,
                    )}
              </button>
            </div>
          ) : (
            <div className="obsidian-panel hero-sheen relative space-y-3.5 overflow-hidden rounded-[28px] p-5 shadow-[var(--shadow-lift)]">
              <div className="flex items-center justify-between">
                <p className="editorial-italic flex items-center gap-1.5 text-base font-black text-obsidian-foreground">
                  <RouteIcon className="h-4 w-4 text-amber" />
                  {t("Route Fare", "राइड किराया")}
                </p>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10.5px] font-black text-amber tabular-nums">
                  {quote.totalKm.toFixed(1)} km · {weightKg} kg
                </span>
              </div>

              <div className="space-y-1.5 border-t border-white/12 pt-3 text-xs">
                <div className="flex justify-between text-obsidian-foreground/70">
                  <span>
                    {t(
                      `Base fare (first ${cms.fees.runnerIncludedKm} km)`,
                      `बेस किराया (पहले ${cms.fees.runnerIncludedKm} किमी)`,
                    )}
                  </span>
                  <span className="font-bold text-obsidian-foreground tabular-nums">
                    {rupees(cms.fees.runnerBaseFee)}
                  </span>
                </div>
                {quote.extraKm > 0 && (
                  <div className="flex justify-between text-obsidian-foreground/70">
                    <span>
                      {t(
                        `Extra distance (${quote.extraKm.toFixed(1)} km × ₹${cms.fees.runnerPerKm})`,
                        `अतिरिक्त दूरी (${quote.extraKm.toFixed(1)} किमी × ₹${cms.fees.runnerPerKm})`,
                      )}
                    </span>
                    <span className="font-bold text-obsidian-foreground tabular-nums">
                      {rupees(Math.round(quote.extraKm * cms.fees.runnerPerKm))}
                    </span>
                  </div>
                )}
                {quote.extraStopFee > 0 && (
                  <div className="flex justify-between text-obsidian-foreground/70">
                    <span>{t("Extra stops", "अतिरिक्त स्टॉप")}</span>
                    <span className="font-bold text-obsidian-foreground tabular-nums">
                      {rupees(quote.extraStopFee)}
                    </span>
                  </div>
                )}
                {quote.weightFee > 0 && (
                  <div className="flex justify-between text-obsidian-foreground/70">
                    <span>{t(`Heavy load (${weightKg} kg)`, `भारी सामान (${weightKg} kg)`)}</span>
                    <span className="font-bold text-obsidian-foreground tabular-nums">
                      {rupees(quote.weightFee)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-white/12 pt-2.5">
                  <span className="text-sm font-bold text-obsidian-foreground/85">
                    {t("Total Fee", "कुल शुल्क")}
                  </span>
                  <span className="text-xl font-black text-amber tabular-nums">
                    {rupees(quote.fee)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={bookRunner}
                className="press flex w-full items-center justify-between rounded-full bg-primary py-2 pl-5 pr-2 text-sm font-black text-primary-foreground shadow-[0_12px_28px_-10px_oklch(0.5_0.165_148/0.6)]"
              >
                <span>
                  {t(
                    `Book ${mode === "porter" ? "Porter" : "Runner"} · ${rupees(quote.fee)}`,
                    `${mode === "porter" ? "पोर्टर" : "रनर"} बुक करें · ${rupees(quote.fee)}`,
                  )}
                </span>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-obsidian text-amber">
                  <Bike className="h-4 w-4" />
                </span>
              </button>
            </div>
          )}

          {/* Live Runner & E-Rickshaw Tracker */}
          {(activeRunnerOrders.length > 0 ||
            localRunnerOrders.length > 0 ||
            erikshawDemands.length > 0 ||
            localDemands.length > 0) && (
            <div className="soft-edge-shadow space-y-2.5 rounded-[28px] bg-cream/85 p-4">
              <p className="editorial-italic flex items-center gap-1.5 text-sm font-black">
                <Navigation className="h-4 w-4 text-primary" />
                {t("Live Tracker", "लाइव ट्रैकर")}
              </p>

              <div className="divide-y divide-border">
                {[
                  ...activeRunnerOrders,
                  ...localRunnerOrders.filter(
                    (lo) => !activeRunnerOrders.some((ao) => ao.id === lo.id),
                  ),
                ]
                  .slice(0, 4)
                  .map((o) => (
                    <div key={o.id} className="py-2 text-xs">
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className="tabular-nums">
                          #{o.id.slice(0, 8).toUpperCase()} · {rupees(Number(o.total))}
                        </span>
                        <span className="text-[10px] font-extrabold uppercase text-primary">
                          {o.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {o.rider_name ? `Rider: ${o.rider_name} · ` : ""}
                        {new Date(o.created_at).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </p>
                    </div>
                  ))}

                {[...erikshawDemands.slice(0, 4), ...localDemands].map((d) => (
                  <div key={d.id} className="py-2 text-xs">
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="truncate">{d.title}</span>
                      <span className="shrink-0 text-[10px] font-extrabold uppercase text-amber-foreground">
                        {d.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    {d.details && (
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                        {d.details}
                      </p>
                    )}
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {d.budget ?? ""} ·{" "}
                      {new Date(d.created_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Map Picker Popup Modal for Stop Locations */}
      {mapModalStopIdx != null && activeModalStep && (
        <MapPickerModal
          open
          initialAddress={activeModalStep.address}
          {...(typeof activeModalStep.lat === "number" ? { initialLat: activeModalStep.lat } : {})}
          {...(typeof activeModalStep.lng === "number" ? { initialLng: activeModalStep.lng } : {})}
          stopLabel={`Stop #${mapModalStopIdx + 1} · ${t(
            actionLabels[activeModalStep.type].en,
            actionLabels[activeModalStep.type].hi,
          )}`}
          onClose={() => setMapModalStopIdx(null)}
          onConfirm={({ address, lat, lng }) => {
            updateStep(mapModalStopIdx, { address, lat, lng });
            if (activeModalStep.type === "drop") {
              setClarifications((prev) => prev.filter((q) => q.kind !== "missing_drop"));
            }
            setMapModalStopIdx(null);
            toast.success(
              t(
                `Stop #${mapModalStopIdx + 1} location updated!`,
                `स्टॉप #${mapModalStopIdx + 1} की लोकेशन सेट हो गई!`,
              ),
            );
          }}
        />
      )}
    </div>
  );
}
