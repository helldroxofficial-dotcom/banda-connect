import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  Flame,
  Mic,
  MicOff,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Timer,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { rupees, useApp } from "@/lib/app-store";
import { askAssistant, parseCartCommand } from "@/lib/assistant.functions";
import { useCms } from "@/lib/cms-store";
import { img } from "@/lib/images";
import { morningGoodsItems, morningMilkItems } from "@/lib/morning-data";
import { SlideToOrder } from "@/components/app/slide-to-order";
import { vibrateTick } from "@/lib/haptics";

type Msg = {
  role: "user" | "assistant";
  content: string;
  addedCount?: number;
};

type PickItem = {
  id: string;
  name: string;
  hindi: string;
  vendor: string;
  price: number;
  mrp: number | null;
  unit: string;
  rating: number;
  eta: string;
  slotsLeft: number;
  imageKey: string;
  category: "grocery" | "fresh" | "food" | "runner" | "rooms" | "health";
  section: "food" | "market" | "service";
  kind: "street" | "restaurant" | "grocery" | "service";
  route?:
    | "/runner"
    | "/porter"
    | "/workers"
    | "/rooms"
    | "/tutors"
    | "/health"
    | "/morning-milk"
    | "/morning-goods"
    | "/grocery"
    | "/food";
  veg?: boolean;
};

const ORDER_HINT_RE =
  /(samosa|tikki|chaat|golgappe|pani\s*puri|momos|kachori|biryani|thali|paneer|noodles|tel|oil|sarson|ghee|dal|arhar|chana|rice|chawal|sugar|cheeni|atta|milk|doodh|tea|chai|egg|biscuit|namkeen|plate|kg|kilo|gm|gram|litre|liter|\badd\b|\border\b|chahiye|bhejo|laao|mangao|समोसा|टिक्की|चाट|गोलगप्पे|मोमोज|तेल|घी|दाल|चावल|चीनी|आटा|दूध|प्लेट|किलो|ग्राम|लीटर)/i;

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

const BURST_DOTS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = i % 2 === 0 ? 115 : 82;
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    size: i % 3 === 0 ? 12 : i % 2 === 0 ? 9 : 6,
    tone: i % 3 === 0 ? "bg-amber" : i % 2 === 0 ? "bg-primary" : "bg-white",
  };
});

export function AiAssistant() {
  const {
    t,
    lang,
    cartOpen,
    setAssistantOn,
    food,
    market,
    cart,
    carts,
    setCartOpen,
    setActiveCart,
    profile,
    user,
  } = useApp();
  const navigate = useNavigate();
  const { streetCatalog, restaurantCatalog } = useCms();

  const [open, setOpen] = useState(false);
  const [splashing, setSplashing] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [voiceLang, setVoiceLang] = useState<"hi-IN" | "en-IN">(lang === "hi" ? "hi-IN" : "hi-IN");
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const ask = useServerFn(askAssistant);
  const parseOrder = useServerFn(parseCartCommand);

  const c = cart || carts;
  const totalCartCount =
    (c?.food?.totals?.count ?? 0) +
    (c?.market?.totals?.count ?? 0) +
    (c?.services?.totals?.count ?? 0);

  const firstName = useMemo(() => {
    const raw = profile?.full_name || user?.email?.split("@")[0] || t("Friend", "दोस्त");
    return raw.split(" ")[0] || t("Friend", "दोस्त");
  }, [profile?.full_name, user?.email, t]);

  const curatedPicks = useMemo<PickItem[]>(() => {
    const items: PickItem[] = [];

    // 1. 8 AM MorningMilk / Fresh Dairy
    const paneer = morningMilkItems[3];
    if (paneer) {
      items.push({
        id: paneer.id,
        name: paneer.name,
        hindi: paneer.hindi,
        vendor: t("MorningMilk · 8 AM Fresh", "मॉर्निंग मिल्क · 8 AM ताज़ा"),
        price: paneer.price,
        mrp: paneer.mrp,
        unit: paneer.unit,
        rating: 4.9,
        eta: "8 AM / 15m",
        slotsLeft: 5,
        imageKey: paneer.imageKey,
        category: "fresh",
        section: "market",
        kind: "grocery",
        veg: true,
      });
    }

    // 2. Grocery & Loose staple
    items.push({
      id: "ai-grocery-atta",
      name: "Chakki Fresh Atta",
      hindi: "चक्की ताज़ा आटा",
      vendor: t("Grocery & Loose (1g+)", "किराना व खुला राशन"),
      price: 215,
      mrp: 245,
      unit: "5 kg",
      rating: 4.8,
      eta: "15 mins",
      slotsLeft: 8,
      imageKey: "grocery-atta",
      category: "grocery",
      section: "market",
      kind: "grocery",
      route: "/grocery",
      veg: true,
    });

    // 3. MorningGoods Fresh Fruit Bowl
    const bowl = morningGoodsItems[0];
    if (bowl) {
      items.push({
        id: bowl.id,
        name: bowl.name,
        hindi: bowl.hindi,
        vendor: t("MorningGoods · Fresh Cut", "मॉर्निंग गुड्स · ताज़ा कट"),
        price: bowl.price,
        mrp: bowl.mrp,
        unit: bowl.unit,
        rating: 4.7,
        eta: "8 AM / 20m",
        slotsLeft: 3,
        imageKey: bowl.imageKey,
        category: "fresh",
        section: "market",
        kind: "grocery",
        veg: true,
      });
    }

    // 4. Food & 99 Store top items
    if (streetCatalog[0]) {
      const s = streetCatalog[0];
      items.push({
        id: s.id,
        name: s.name,
        hindi: s.hindi,
        vendor: t("99 Store · Nearby Stall", "99 स्टोर · नज़दीकी स्टॉल"),
        price: s.price,
        mrp: s.price + 15,
        unit: s.unit,
        rating: 4.7,
        eta: "15 mins",
        slotsLeft: 4,
        imageKey: s.imageKey,
        category: "food",
        section: "food",
        kind: "street",
        veg: true,
      });
    }
    const rest = restaurantCatalog[0];
    if (rest?.menu[0]) {
      items.push({
        id: `${rest.id}:${rest.menu[0].id}`,
        name: rest.menu[0].name,
        hindi: rest.menu[0].hindi,
        vendor: rest.name,
        price: rest.menu[0].price,
        mrp: rest.menu[0].price + 40,
        unit: "1 serving",
        rating: rest.rating,
        eta: rest.eta,
        slotsLeft: 4,
        imageKey: rest.menu[0].imageKey,
        category: "food",
        section: "food",
        kind: "restaurant",
        veg: rest.menu[0].veg,
      });
    }

    // 5. Runner & Home Services (Whole App Coverage!)
    items.push(
      {
        id: "svc-electrician",
        name: "Verified Electrician Visit",
        hindi: "इलेक्ट्रीशियन होम विज़िट",
        vendor: t("Home Workers · Inspection", "होम वर्कर · जांच शुल्क"),
        price: 99,
        mrp: 199,
        unit: "visit",
        rating: 4.8,
        eta: "25 mins",
        slotsLeft: 3,
        imageKey: "worker-electrician",
        category: "runner",
        section: "service",
        kind: "service",
        route: "/workers",
      },
      {
        id: "svc-runner",
        name: "Banda Task Runner",
        hindi: "बांदा टास्क रनर",
        vendor: t("Pickup & Drop Across City", "शहर में कहीं से सामान लाएं"),
        price: 39,
        mrp: null,
        unit: "per trip",
        rating: 4.9,
        eta: "10 mins",
        slotsLeft: 6,
        imageKey: "runner",
        category: "runner",
        section: "service",
        kind: "service",
        route: "/runner",
      },
      {
        id: "svc-rooms",
        name: "Rooms, Flats & PG in Banda",
        hindi: "कमरे, फ्लैट और पीजी",
        vendor: t("Civil Lines · Kalu Kuan", "सिविल लाइंस · कालू कुआं"),
        price: 3500,
        mrp: null,
        unit: "/month",
        rating: 4.6,
        eta: "Verified",
        slotsLeft: 2,
        imageKey: "shop-general",
        category: "rooms",
        section: "service",
        kind: "service",
        route: "/rooms",
      },
      {
        id: "svc-tutors",
        name: "Home Tuition & Coaching",
        hindi: "होम ट्यूशन व टीचर",
        vendor: t("Class 1–12 · All Subjects", "कक्षा 1–12 · सभी विषय"),
        price: 1200,
        mrp: null,
        unit: "/month",
        rating: 4.9,
        eta: "Free demo",
        slotsLeft: 5,
        imageKey: "shop-books",
        category: "rooms",
        section: "service",
        kind: "service",
        route: "/tutors",
      },
      {
        id: "svc-health",
        name: "Doctor & Lab Home Sample",
        hindi: "डॉक्टर व लैब जांच",
        vendor: t("Health Hub · Free Pickup", "हेल्थ हब · फ्री सैंपल पिकअप"),
        price: 299,
        mrp: 499,
        unit: "checkup",
        rating: 4.8,
        eta: "Same day",
        slotsLeft: 4,
        imageKey: "doctor-1",
        category: "health",
        section: "service",
        kind: "service",
        route: "/health",
      },
    );

    return items;
  }, [restaurantCatalog, streetCatalog, t]);

  const categories = [
    { id: "all", label: t("All BandaGo", "पूरा ऐप"), icon: "✨" },
    { id: "grocery", label: t("Grocery", "किराना"), icon: "🛒" },
    { id: "fresh", label: t("8 AM Fresh", "सुबह 8 AM"), icon: "🥛" },
    { id: "food", label: t("Food & ₹99", "फूड व चाट"), icon: "🍜" },
    { id: "runner", label: t("Runner & Fix", "रनर/मिस्त्री"), icon: "🛠️" },
    { id: "rooms", label: t("Rooms & Tuition", "रूम/ट्यूशन"), icon: "🏠" },
    { id: "health", label: t("Health", "हेल्थ"), icon: "🩺" },
  ];

  const filteredPicks = useMemo(() => {
    if (selectedCat === "all") return curatedPicks;
    const match = curatedPicks.filter((p) => p.category === selectedCat);
    return match.length > 0 ? match : curatedPicks;
  }, [curatedPicks, selectedCat]);

  const heroPick = filteredPicks[0] ?? curatedPicks[0];
  const morePicks = filteredPicks.slice(1, 9);

  useEffect(() => {
    const onOpenAi = (ev: Event) => {
      const mode = (ev as CustomEvent<{ mode?: "chat" | "voice" }>).detail?.mode;
      setAssistantOn(true);
      setOpen(true);
      setSplashing(true);
      vibrateTick("light");
      window.setTimeout(() => {
        setSplashing(false);
        if (mode === "voice") {
          toggleVoice();
        }
      }, 680);
    };
    window.addEventListener("banda:open-ai", onOpenAi);
    return () => window.removeEventListener("banda:open-ai", onOpenAi);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setAssistantOn, voiceLang]);

  useEffect(() => {
    if (msgs.length > 0 && scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [msgs.length, busy]);

  const handlePickAction = (item: PickItem, openCartAfter = false) => {
    if (item.section === "service" && item.route) {
      setOpen(false);
      void navigate({ to: item.route });
      return;
    }
    const target = item.section === "food" ? food : market;
    target.add(
      {
        id: item.id,
        name: item.name,
        hindi: item.hindi,
        price: item.price,
        mrp: item.mrp,
        unit: item.unit,
        imageKey: item.imageKey,
        kind: item.kind === "service" ? "grocery" : item.kind,
        minQty: 1,
      },
      1,
    );
    setActiveCart(item.section === "food" ? "food" : "market");
    toast.success(t(`${item.name} added to bag!`, `${item.hindi} बैग में जोड़ दिया गया!`));
    if (openCartAfter) {
      setOpen(false);
      window.setTimeout(() => setCartOpen(true), 120);
    }
  };

  const processCommand = async (rawText: string, fromVoice = false) => {
    const text = rawText.trim();
    if (!text || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setInput("");
    setBusy(true);

    try {
      const shouldParseOrder = fromVoice || ORDER_HINT_RE.test(text);
      if (shouldParseOrder) {
        const parsed = await parseOrder({ data: { text, lang } });
        if (parsed.items.length > 0) {
          let lastSection: "food" | "market" = "market";
          for (const it of parsed.items) {
            if (it.section === "food") {
              lastSection = "food";
              food.add(
                {
                  id: it.id,
                  name: it.name,
                  hindi: it.hindi,
                  price: it.price,
                  mrp: it.mrp,
                  unit: it.unit,
                  imageKey: it.imageKey,
                  kind: it.kind,
                  minQty: it.minQty,
                  stallId: it.stallId,
                  stallName: it.stallName,
                  restaurantId: it.restaurantId,
                  restaurantName: it.restaurantName,
                },
                it.qty,
              );
            } else if (it.loose && it.grams) {
              lastSection = "market";
              const weightLabel =
                it.grams >= 1000
                  ? `${(it.grams / 1000).toFixed(2).replace(/\.?0+$/, "")} kg`
                  : `${it.grams} g`;
              market.addLoose({
                id: it.id,
                name: `${it.name} (${weightLabel})`,
                hindi: it.hindi ? `${it.hindi} (${weightLabel})` : null,
                price: Math.round((it.loose.perKg * it.grams) / 1000),
                mrp: it.mrp ? Math.round((it.mrp * it.grams) / 1000) : null,
                unit: weightLabel,
                imageKey: it.imageKey,
                kind: "grocery",
                loose: { perKg: it.loose.perKg, grams: it.grams },
              });
            } else {
              lastSection = "market";
              market.add(
                {
                  id: it.id,
                  name: it.name,
                  hindi: it.hindi,
                  price: it.price,
                  mrp: it.mrp,
                  unit: it.unit,
                  imageKey: it.imageKey,
                  kind: "grocery",
                },
                it.qty,
              );
            }
          }
          setActiveCart(lastSection);
          toast.success(
            t(
              `Added ${parsed.items.length} item(s) to cart!`,
              `${parsed.items.length} आइटम कार्ट में जोड़े गए!`,
            ),
          );
          setMsgs([
            ...next,
            { role: "assistant", content: parsed.reply, addedCount: parsed.items.length },
          ]);
          setBusy(false);
          return;
        }
      }

      const res = await ask({
        data: {
          messages: next.map((m) => ({ role: m.role, content: m.content })),
          lang,
        },
      });
      setMsgs([...next, { role: "assistant", content: res.reply }]);
    } catch {
      setMsgs([
        ...next,
        {
          role: "assistant",
          content: t("Network issue. Please try again.", "नेटवर्क समस्या। दोबारा कोशिश कीजिए।"),
        },
      ]);
    }
    setBusy(false);
  };

  const toggleVoice = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.error(
        t(
          "Voice mic is not supported in this browser. Type your request below!",
          "इस ब्राउज़र में वॉइस माइक उपलब्ध नहीं है। नीचे लिखें!",
        ),
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = voiceLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript ?? "";
        setListening(false);
        if (transcript.trim()) {
          setInput(transcript);
          void processCommand(transcript, true);
        }
      };
      rec.onerror = (err) => {
        setListening(false);
        if (err.error !== "no-speech" && err.error !== "aborted") {
          toast.error(t("Could not capture voice. Try again.", "आवाज़ सुनाई नहीं दी। फिर बोलें।"));
        }
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      toast.error(t("Microphone permission denied.", "माइक्रोफ़ोन की अनुमति नहीं मिली।"));
    }
  };

  if (cartOpen || !open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background text-foreground animate-fade-in">
      {/* Radial dot-burst splash animation on open */}
      {splashing && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-obsidian/92"
        >
          <span className="animate-ai-ring absolute h-24 w-24 rounded-full border-4 border-primary/80" />
          <span className="animate-ai-ring absolute h-20 w-20 rounded-full border-2 border-amber/80 [animation-delay:90ms]" />
          {BURST_DOTS.map((d, i) => (
            <span
              key={i}
              style={{
                width: d.size,
                height: d.size,
                transform: `translate(${d.x}px, ${d.y}px)`,
              }}
              className={`animate-ai-burst absolute rounded-full ${d.tone}`}
            />
          ))}
          <div className="relative flex flex-col items-center gap-2 text-center animate-badge-pop">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_40px_oklch(0.55_0.18_148/0.75)]">
              <Sparkles className="h-8 w-8 text-amber" />
            </span>
            <p className="editorial-italic text-2xl font-black text-white">BandaGo AI</p>
            <p className="text-xs font-semibold text-white/75">
              {t("Your All-in-One Banda Assistant", "पूरे बांदा ऐप का स्मार्ट सहायक")}
            </p>
          </div>
        </div>
      )}

      {/* Sleek Super-App Header */}
      <div className="shrink-0 bg-gradient-to-b from-[#0b1f15] via-[#102b1d] to-obsidian px-4 pb-4 pt-3 text-white shadow-lg">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-amber/70">
              <Sparkles className="h-5 w-5 text-amber" />
            </span>
            <div className="leading-tight">
              <p className="editorial-italic text-base font-black text-white">Banda Mitra AI</p>
              <p className="text-[10.5px] font-semibold text-white/70">
                {t(
                  "Grocery · Food · 8 AM Dairy · Runner · Services",
                  "किराना · फूड · 8 AM डेयरी · रनर · सभी सेवाएं",
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVoiceLang((v) => (v === "hi-IN" ? "en-IN" : "hi-IN"))}
              className="press rounded-full bg-white/12 px-3 py-1.5 text-[11px] font-extrabold text-amber ring-1 ring-white/15"
            >
              {voiceLang === "hi-IN" ? "🎙 हिंदी" : "🎙 ENG"}
            </button>
            <button
              type="button"
              aria-label="Close AI assistant"
              onClick={() => setOpen(false)}
              className="press grid h-9 w-9 place-items-center rounded-full bg-white/12 text-white hover:bg-white/22"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mx-auto mt-3 max-w-2xl">
          <h1 className="editorial-italic text-[23px] font-black leading-tight text-white">
            {t(`Hi ${firstName}! How can I help?`, `नमस्ते ${firstName}! आज क्या चाहिए?`)}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-white/75">
            {t(
              "Order grocery, food, book electrician, find rooms or ask anything in Banda.",
              "किराना, खाना, मिस्त्री, रनर, रूम या ट्यूशन — सब कुछ एक जगह से बोलें या चुनें।",
            )}
          </p>
        </div>
      </div>

      {/* Main Scrollable Super-App AI Feed */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-28 pt-4">
        <div className="mx-auto max-w-2xl space-y-5">
          {/* 1. Whole-App Category Switcher Pills */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                {t("Explore BandaGo", "पूरा बांदा ऐप")}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-black text-primary">
                <Sparkles className="h-3 w-3" />
                {t("All-in-One AI", "स्मार्ट असिस्टेंट")}
              </span>
            </div>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {categories.map((cat) => {
                const active = selectedCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      vibrateTick("light");
                      setSelectedCat(cat.id);
                    }}
                    className={`press flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-black transition-all ${
                      active
                        ? "bg-primary text-primary-foreground shadow-soft"
                        : "bg-card text-foreground/80 shadow-soft ring-1 ring-border/70 hover:bg-muted"
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span className="whitespace-nowrap">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Featured Hero Pick Card */}
          {heroPick && (
            <section className="animate-deal-in overflow-hidden rounded-[28px] bg-card shadow-card ring-1 ring-border/70">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                <img
                  src={img(heroPick.imageKey)}
                  alt={heroPick.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                <span className="badge-shine absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber px-2.5 py-1 text-[10px] font-black uppercase text-amber-foreground shadow-sm">
                  <Sparkles className="h-3 w-3" />
                  {t("Top Pick for You", "आपके लिए बेस्ट")}
                </span>
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-obsidian/85 px-2.5 py-1 text-[10px] font-black text-amber backdrop-blur-sm">
                  <Flame className="h-3 w-3 text-coral" />
                  {t(`${heroPick.slotsLeft} slots left`, `${heroPick.slotsLeft} स्लॉट बचे`)}
                </span>

                <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <p className="editorial-italic truncate text-xl font-black leading-tight">
                      {lang === "hi" ? heroPick.hindi : heroPick.name}
                    </p>
                    <p className="truncate text-xs font-semibold text-white/80">
                      {heroPick.vendor}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-2xl bg-black/50 px-2.5 py-1 text-right backdrop-blur-sm">
                    <p className="inline-flex items-center gap-1 text-xs font-black text-amber tabular-nums">
                      <Star className="h-3 w-3 fill-amber" />
                      {heroPick.rating.toFixed(1)}
                    </p>
                    <p className="flex items-center gap-1 text-[10px] font-bold text-white/85">
                      <Timer className="h-2.5 w-2.5" />
                      {heroPick.eta}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground">{heroPick.unit}</p>
                    <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                      <span className="text-xl font-black text-foreground">
                        {rupees(heroPick.price)}
                      </span>
                      {heroPick.mrp && (
                        <span className="text-xs font-bold text-muted-foreground line-through">
                          {rupees(heroPick.mrp)}
                        </span>
                      )}
                    </div>
                  </div>

                  {heroPick.section !== "service" && (
                    <button
                      type="button"
                      onClick={() => handlePickAction(heroPick, false)}
                      className="press inline-flex items-center gap-1 rounded-full bg-primary-soft px-3.5 py-2 text-xs font-black text-primary"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
                      {t("Add only", "सिर्फ जोड़ें")}
                    </button>
                  )}
                </div>

                {heroPick.section === "service" && heroPick.route ? (
                  <button
                    type="button"
                    onClick={() => handlePickAction(heroPick)}
                    className="press flex h-[50px] w-full items-center justify-between rounded-full bg-primary px-5 text-sm font-black text-primary-foreground shadow-soft"
                  >
                    <span>{t("Open & Book Service", "सेवा खोलें व बुक करें")}</span>
                    <ArrowRight className="h-5 w-5" />
                  </button>
                ) : (
                  <SlideToOrder
                    label={t("Slide to order", "ऑर्डर के लिए स्लाइड करें")}
                    priceLabel={rupees(heroPick.price)}
                    confirmedLabel={t("Added & opening bag!", "बैग में जुड़ गया!")}
                    onComplete={() => handlePickAction(heroPick, true)}
                    tone="emerald"
                    compact
                  />
                )}
              </div>
            </section>
          )}

          {/* 3. Horizontal Suggestions Across the Entire App */}
          {morePicks.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="section-title">
                {t("Recommended across BandaGo", "पूरे ऐप से खास सुझाव")}
              </h2>
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
                {morePicks.map((item) => (
                  <div
                    key={item.id}
                    className="flex w-[166px] shrink-0 flex-col overflow-hidden rounded-2xl bg-card p-2 shadow-soft ring-1 ring-border/70"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted">
                      <img
                        src={img(item.imageKey)}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-obsidian/85 px-2 py-0.5 text-[8.5px] font-black text-amber">
                        {item.eta}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-[12.5px] font-black text-foreground">
                      {lang === "hi" ? item.hindi : item.name}
                    </p>
                    <p className="truncate text-[10px] font-semibold text-muted-foreground">
                      {item.vendor}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <span className="text-[12.5px] font-black text-foreground tabular-nums">
                        {rupees(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePickAction(item, false)}
                        className="press rounded-full bg-primary px-3 py-1 text-[10.5px] font-black text-primary-foreground"
                      >
                        {item.section === "service" ? t("Open", "खोलें") : t("ADD", "जोड़ें")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 4. Smart Voice Command Examples Spanning the Whole App */}
          <section className="space-y-2">
            <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              {t("Ask anything or order by voice", "बोलकर मंगाएं या पूछें")}
            </p>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {[
                "2 plate tikki aur 1L sarson tel",
                "500g arhar dal & Malai Paneer",
                "Electrician chahiye ₹99 visit",
                "Kalu Kuan me room dikhao",
                "Class 10 home tutor chahiye",
              ].map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => void processCommand(example, ORDER_HINT_RE.test(example))}
                  className="press shrink-0 rounded-full border border-border bg-card px-3.5 py-2 text-[11px] font-bold text-foreground shadow-soft hover:border-primary/40 hover:bg-primary-soft/40"
                >
                  🎙 “{example}”
                </button>
              ))}
            </div>
          </section>

          {/* 5. Live Conversation Thread */}
          {(msgs.length > 0 || busy || listening) && (
            <section className="space-y-2.5 pt-1">
              {msgs.map((m, i) => (
                <div key={i} className="space-y-1.5">
                  <div
                    className={`animate-tab-in max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
                      m.role === "user"
                        ? "ml-auto rounded-br-md bg-primary text-primary-foreground shadow-soft"
                        : "rounded-bl-md bg-card text-foreground shadow-card ring-1 ring-border/70"
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.addedCount && m.addedCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setCartOpen(true);
                      }}
                      className="press inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-black text-primary-foreground shadow-soft"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {t("View Cart & Slide to Order →", "कार्ट खोलें व स्लाइड करें →")}
                    </button>
                  ) : null}
                </div>
              ))}
              {busy && (
                <div className="inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-2 text-xs font-bold text-muted-foreground shadow-soft">
                  <span className="h-2 w-2 animate-ping rounded-full bg-primary" />
                  {t("Searching across BandaGo…", "पूरे ऐप में खोज रहा है…")}
                </div>
              )}
              {listening && (
                <div className="flex items-center gap-2 rounded-full bg-primary-soft px-4 py-2.5 text-xs font-black text-primary ring-1 ring-primary/30">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-primary" />
                  {t(
                    "Listening… Speak in Hindi, Bundeli or English",
                    "सुन रहा है… हिंदी, बुंदेली या इंग्लिश में बोलें",
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Sticky Bottom Prompt Dock */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border/70 bg-card/95 px-3 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <button
            type="button"
            aria-label="Voice order"
            onClick={toggleVoice}
            className={`press grid h-11 w-11 shrink-0 place-items-center rounded-full transition-all ${
              listening
                ? "animate-pulse bg-destructive text-destructive-foreground shadow-md"
                : "bg-amber text-amber-foreground shadow-soft"
            }`}
          >
            {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void processCommand(input);
            }}
            placeholder={t(
              "Order grocery, food, runner or ask anything…",
              "किराना, खाना, मिस्त्री, रूम या कुछ भी बोलें…",
            )}
            className="h-11 min-w-0 flex-1 rounded-full bg-muted px-4 text-sm font-medium outline-none ring-1 ring-transparent focus:bg-background focus:ring-primary/40"
          />

          {totalCartCount > 0 && (
            <button
              type="button"
              aria-label="Open Cart"
              onClick={() => {
                setOpen(false);
                setCartOpen(true);
              }}
              className="press relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-obsidian text-amber shadow-soft"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[9.5px] font-black text-white">
                {totalCartCount}
              </span>
            </button>
          )}

          <button
            type="button"
            aria-label="Send"
            onClick={() => void processCommand(input)}
            className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-float)]"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
