import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Mic, MicOff, Send, ShoppingBag, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-store";
import { askAssistant, parseCartCommand } from "@/lib/assistant.functions";

type Msg = {
  role: "user" | "assistant";
  content: string;
  addedCount?: number;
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

export function AiAssistant() {
  const { t, lang, cartOpen, setAssistantOn, food, market, setCartOpen, setActiveCart } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"hi-IN" | "en-IN">(lang === "hi" ? "hi-IN" : "hi-IN");
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      content: t(
        'Hi! I’m Banda Mitra Voice AI. Tap the mic and speak in Hindi, Bundeli or English — e.g. "Kalu Kuan se 2 plate tikki aur 1L sarson tel".',
        'नमस्ते! मैं बांदा मित्र वॉइस AI हूं। माइक दबाएं और हिंदी, बुंदेली या अंग्रेजी में बोलें — जैसे "कालू कुआं से 2 प्लेट टिक्की और 1L सरसों तेल"।',
      ),
    },
  ]);

  const ask = useServerFn(askAssistant);
  const parseOrder = useServerFn(parseCartCommand);

  useEffect(() => {
    setMsgs((current) => {
      if (current.length !== 1 || current[0]?.role !== "assistant") return current;
      return [
        {
          role: "assistant",
          content: t(
            'Hi! I’m Banda Mitra Voice AI. Tap the mic and speak in Hindi, Bundeli or English — e.g. "Kalu Kuan se 2 plate tikki aur 1L sarson tel".',
            'नमस्ते! मैं बांदा मित्र वॉइस AI हूं। माइक दबाएं और हिंदी, बुंदेली या अंग्रेजी में बोलें — जैसे "कालू कुआं से 2 प्लेट टिक्की और 1L सरसों तेल"।',
          ),
        },
      ];
    });
  }, [lang, t]);

  useEffect(() => {
    const onOpenAi = () => {
      setAssistantOn(true);
      setOpen(true);
    };
    window.addEventListener("banda:open-ai", onOpenAi);
    return () => window.removeEventListener("banda:open-ai", onOpenAi);
  }, [setAssistantOn]);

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
              `Added ${parsed.items.length} item(s) to cart via Banda Mitra!`,
              `बांदा मित्र ने ${parsed.items.length} आइटम कार्ट में जोड़े!`,
            ),
          );
          setMsgs([
            ...next,
            {
              role: "assistant",
              content: parsed.reply,
              addedCount: parsed.items.length,
            },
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
          "Voice mic is not supported in this browser. Type your order below!",
          "इस ब्राउज़र में वॉइस माइक उपलब्ध नहीं है। नीचे लिखकर ऑर्डर करें!",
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
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      toast.error(t("Microphone permission denied.", "माइक्रोफ़ोन की अनुमति नहीं मिली।"));
    }
  };

  if (cartOpen) return null;

  return (
    <>
      {open && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[6px]"
          onClick={() => setOpen(false)}
        >
          <div
            className="animate-slide-up flex h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-border/70 bg-background shadow-[var(--shadow-lift)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border" />
            <div className="flex items-center justify-between border-b border-border/80 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-soft text-primary">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold tracking-tight text-foreground">
                    Banda Mitra Voice AI
                  </p>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {t(
                      "Hindi · Bundeli · English smart order",
                      "हिंदी · बुंदेली · इंग्लिश स्मार्ट ऑर्डर",
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setVoiceLang((v) => (v === "hi-IN" ? "en-IN" : "hi-IN"))}
                  className="press rounded-xl border border-border bg-card px-2.5 py-1.5 text-[11px] font-bold text-foreground shadow-soft"
                >
                  {voiceLang === "hi-IN" ? "🎙 हिंदी" : "🎙 ENG"}
                </button>
                <button
                  type="button"
                  aria-label="Close assistant"
                  onClick={() => setOpen(false)}
                  className="press grid h-8 w-8 place-items-center rounded-full bg-muted/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Quick Voice Command Example Chips */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-border/60 bg-muted/35 px-4 py-2.5">
              {[
                "Kalu Kuan se 2 plate tikki aur 1L sarson tel",
                "2 plate pani puri aur 500g arhar dal",
                "2 pack samosa",
              ].map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => void processCommand(example, true)}
                  className="press shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-foreground shadow-soft transition-colors hover:border-primary/40 hover:bg-primary-soft/50"
                >
                  🎙 “{example}”
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {msgs.map((m, i) => (
                <div key={i} className="space-y-1.5">
                  <div
                    className={`animate-tab-in max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "ml-auto rounded-br-md bg-primary text-primary-foreground shadow-soft"
                        : "rounded-bl-md border border-border bg-card text-foreground shadow-card"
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
                      className="press inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary-soft px-3.5 py-2 text-xs font-extrabold text-primary shadow-soft"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {t("View Cart & Checkout →", "कार्ट देखें व ऑर्डर करें →")}
                    </button>
                  ) : null}
                </div>
              ))}
              {busy && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                  <span className="h-2 w-2 animate-ping rounded-full bg-primary" />
                  {t("Understanding your order…", "आपका ऑर्डर समझ रहा है…")}
                </div>
              )}
              {listening && (
                <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary-soft px-3 py-2 text-xs font-extrabold text-primary">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-primary" />
                  {t(
                    "Listening… Speak your order in Hindi or English",
                    "सुन रहा है… हिंदी या इंग्लिश में बोलें",
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-t border-border/80 bg-card/60 p-3 backdrop-blur-md">
              <button
                type="button"
                aria-label="Voice order"
                onClick={toggleVoice}
                className={`press grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-all ${
                  listening
                    ? "animate-pulse bg-destructive text-destructive-foreground shadow-md"
                    : "bg-amber text-amber-foreground shadow-soft hover:brightness-95"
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
                  "Speak or type e.g. '2 plate tikki aur 1L tel'…",
                  "बोलें या लिखें जैसे '2 प्लेट टिक्की और 1L तेल'…",
                )}
                className="h-11 flex-1 rounded-xl border border-border bg-card px-3.5 text-sm font-medium outline-none transition-shadow focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                aria-label="Send"
                onClick={() => void processCommand(input)}
                className="press grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-float)]"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
