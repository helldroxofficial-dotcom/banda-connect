import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  MapPin,
  Phone,
  Share2,
  Sparkles,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { rupees, useApp } from "@/lib/app-store";
import { img } from "@/lib/images";
import { vibrateTick } from "@/lib/haptics";

export type TrackableOrder = {
  id: string;
  status: string;
  total: number;
  area?: string | null | undefined;
  address?: string | null | undefined;
  rider_name?: string | null | undefined;
  payment_method?: string | null | undefined;
  created_at?: string | undefined;
  items?:
    | Array<{
        name: string;
        qty: number;
        image_key?: string;
        price?: number;
      }>
    | undefined;
};

const STEPS = [
  {
    key: "placed",
    en: "Order\nReceived",
    hi: "ऑर्डर\nमिला",
    subEn: "Kitchen received your order",
    subHi: "किचन को ऑर्डर मिल गया",
  },
  {
    key: "packed",
    en: "Headed\nto Pickup",
    hi: "पिकअप\nके लिए",
    subEn: "Rider is picking up your bag",
    subHi: "राइडर सामान लेने पहुंचा",
  },
  {
    key: "on_the_way",
    en: "Order's on\nthe Way",
    hi: "रास्ते\nमें है",
    subEn: "Zipping across Banda streets",
    subHi: "राइडर तेज़ी से आ रहा है",
  },
  {
    key: "delivered",
    en: "Arriving\nSoon",
    hi: "पहुंचने\nवाला",
    subEn: "At your doorstep!",
    subHi: "आपके दरवाज़े पर!",
  },
];

export function DeliveryTrackView({
  order,
  isDemo = false,
}: {
  order: TrackableOrder;
  isDemo?: boolean;
}) {
  const { t, area } = useApp();
  const initialIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === order.status),
  );
  const [stepIdx, setStepIdx] = useState(initialIdx >= 0 ? initialIdx : 2);

  useEffect(() => {
    const matched = STEPS.findIndex((s) => s.key === order.status);
    if (matched >= 0 && !isDemo) setStepIdx(matched);
  }, [order.status, isDemo]);

  const currentStep = STEPS[stepIdx] ?? STEPS[2]!;

  const etaTime = useMemo(() => {
    const base = order.created_at ? new Date(order.created_at) : new Date();
    const minsAdd = stepIdx === 0 ? 22 : stepIdx === 1 ? 16 : stepIdx === 2 ? 9 : 2;
    const est = new Date(base.getTime() + minsAdd * 60 * 1000);
    return est.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    });
  }, [order.created_at, stepIdx]);

  const formattedDate = useMemo(() => {
    const d = order.created_at ? new Date(order.created_at) : new Date();
    return d.toLocaleDateString("en-IN", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  }, [order.created_at]);

  const riderProgressPct = Math.max(18, Math.min(100, ((stepIdx + 0.65) / STEPS.length) * 100));

  const shareTracking = () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.clipboard && url) {
      void navigator.clipboard.writeText(url);
    }
    toast.success(t("Live tracking link copied!", "लाइव ट्रैकिंग लिंक कॉपी हुआ!"));
  };

  const advancePreview = () => {
    vibrateTick("medium");
    setStepIdx((prev) => (prev + 1) % STEPS.length);
  };

  return (
    <div className="animate-tab-in mx-auto max-w-md space-y-4 pb-8">
      {/* Main Reference-Inspired Map + Curved Obsidian Delivery Status Card */}
      <div className="overflow-hidden rounded-[34px] bg-card shadow-[0_22px_50px_-18px_oklch(0.14_0.04_150/0.35)] ring-1 ring-border/60">
        {/* Upper Stylized Street Map Section */}
        <div className="relative overflow-hidden bg-[#f2f3ef] px-4 pb-16 pt-4">
          <svg
            viewBox="0 0 400 320"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <rect width="400" height="320" fill="#f3f4ef" />
            {/* Major light roads */}
            <path
              d="M-20,55 L420,108 M-20,155 L420,92 M35,-20 L118,340 M178,-20 L145,340 M286,-20 L330,340 M355,-20 L382,340 M-20,250 L420,210"
              stroke="#ffffff"
              strokeWidth="11"
              fill="none"
            />
            <path
              d="M-20,18 L420,268 M225,-20 L195,340 M-20,200 L420,245"
              stroke="#ffffff"
              strokeWidth="6"
              fill="none"
            />
            {/* Soft green park zones */}
            <rect x="20" y="75" width="60" height="44" rx="14" fill="#dfece0" opacity="0.65" />
            <rect x="292" y="138" width="66" height="50" rx="16" fill="#dfece0" opacity="0.65" />
            {/* Banda local street labels */}
            <text
              x="26"
              y="46"
              fill="#9ca3af"
              fontSize="9.5"
              fontWeight="600"
              transform="rotate(7 26 46)"
            >
              Station Rd
            </text>
            <text
              x="275"
              y="84"
              fill="#9ca3af"
              fontSize="9.5"
              fontWeight="600"
              transform="rotate(-7 275 84)"
            >
              Civil Lines
            </text>
            <text
              x="158"
              y="274"
              fill="#9ca3af"
              fontSize="9"
              fontWeight="600"
              transform="rotate(-4 158 274)"
            >
              Balkhandi Naka
            </text>
            <text
              x="56"
              y="232"
              fill="#9ca3af"
              fontSize="9"
              fontWeight="600"
              transform="rotate(4 56 232)"
            >
              Kalu Kuan
            </text>

            {/* Animated dashed green delivery route */}
            <path
              d="M28,205 Q118,225 224,252 T348,228"
              stroke="var(--primary)"
              strokeWidth="3.2"
              fill="none"
              strokeLinecap="round"
              className="route-dash"
            />
            {/* Destination pin */}
            <circle
              cx="348"
              cy="228"
              r="7"
              fill="var(--obsidian)"
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            {/* Moving rider marker dot */}
            <circle
              cx={stepIdx === 0 ? 78 : stepIdx === 1 ? 156 : stepIdx === 2 ? 236 : 326}
              cy={stepIdx === 0 ? 216 : stepIdx === 1 ? 236 : stepIdx === 2 ? 250 : 231}
              r="7.5"
              fill="var(--primary)"
              stroke="#ffffff"
              strokeWidth="3"
              className="transition-all duration-700"
            />
          </svg>

          {/* Top Circular Back & Share Buttons */}
          <div className="relative z-10 flex items-center justify-between">
            <Link
              to="/orders"
              aria-label="Back to orders"
              className="press grid h-11 w-11 place-items-center rounded-full bg-card/90 text-foreground shadow-soft backdrop-blur-md"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
            </Link>
            <span className="rounded-full bg-obsidian/90 px-3 py-1 text-[10.5px] font-black tracking-wide text-amber shadow-soft backdrop-blur-sm">
              #{order.id.slice(0, 8).toUpperCase()}
            </span>
            <button
              type="button"
              aria-label="Share live tracking"
              onClick={shareTracking}
              className="press grid h-11 w-11 place-items-center rounded-full bg-card/90 text-foreground shadow-soft backdrop-blur-md"
            >
              <Share2 className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </button>
          </div>

          {/* Floating White "Delivery Confirmed" Card with ETA Time */}
          <div className="relative z-10 mx-auto mt-5 max-w-[290px] rounded-[28px] bg-card/96 px-5 py-4 text-center shadow-[0_20px_40px_-14px_oklch(0.16_0.03_125/0.25)] backdrop-blur-md">
            <p className="editorial-italic text-[17px] font-black text-foreground">
              {stepIdx === 3
                ? t("Arriving Now!", "पहुंच गया!")
                : t("Delivery Confirmed", "डिलीवरी कन्फर्म")}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
              {formattedDate}
            </p>
            <p className="mt-1.5 text-[38px] font-black leading-none tracking-tight text-foreground tabular-nums">
              {etaTime}
            </p>
            <p className="mt-1 text-[11.5px] font-black text-primary">
              {t("Estimate Arrival", "अनुमानित समय")} · {rupees(Number(order.total || 0))}
            </p>
          </div>

          {/* Floating Circular Scooter Badge on Route */}
          <div className="relative z-10 mt-5 flex justify-center">
            <span className="animate-float grid h-12 w-12 place-items-center rounded-full bg-card shadow-[0_12px_26px_-6px_oklch(0.16_0.03_125/0.35)] ring-4 ring-white/90">
              <Bike className="h-6 w-6 text-coral" strokeWidth={2.2} />
            </span>
          </div>
        </div>

        {/* Smooth Wavy Curved Transition into Dark Obsidian Drawer */}
        <div className="relative -mb-px -mt-9 w-full leading-none text-[var(--obsidian)]">
          <svg
            viewBox="0 0 400 38"
            preserveAspectRatio="none"
            className="block h-9 w-full"
            aria-hidden="true"
          >
            <path
              d="M0,38 L0,16 Q48,0 104,13 Q200,36 296,13 Q352,0 400,16 L400,38 Z"
              fill="currentColor"
            />
          </svg>
          <span className="absolute left-1/2 top-4 h-1 w-10 -translate-x-1/2 rounded-full bg-white/25" />
        </div>

        {/* Dark Obsidian Delivery Status Drawer */}
        <div className="obsidian-panel space-y-4 px-5 pb-6 pt-2 text-center">
          <div>
            <h1 className="editorial-italic text-[19px] font-black text-obsidian-foreground">
              {t("Delivery Status", "डिलीवरी स्टेटस")}
            </h1>
            <p className="mt-0.5 text-xs font-semibold text-obsidian-foreground/75">
              {langText(currentStep.subEn, currentStep.subHi, t)}
            </p>
          </div>

          {/* Glowing Animated Rider Illustration */}
          <div className="relative mx-auto grid h-20 w-20 place-items-center">
            <span className="absolute inset-0 rounded-full bg-primary/30 blur-xl" />
            <span className="absolute inset-2 rounded-full bg-amber/20 blur-lg" />
            <span className="relative grid h-16 w-16 place-items-center rounded-full border border-white/12 bg-obsidian-card shadow-xl">
              {stepIdx === 3 ? (
                <CheckCircle2 className="h-8 w-8 text-primary" />
              ) : (
                <Bike className="animate-rider h-8 w-8 text-amber" strokeWidth={2.2} />
              )}
            </span>
          </div>

          {/* 4-Step Glowing Capsule Progress Bar */}
          <div className="space-y-2.5">
            <div className="relative mx-auto flex h-11 items-center rounded-full bg-white/12 p-1.5">
              <span
                className="h-full rounded-full bg-primary shadow-[0_0_18px_oklch(0.55_0.18_148/0.7)] transition-all duration-500"
                style={{ width: `${riderProgressPct}%` }}
              />
              <div className="pointer-events-none absolute inset-x-3 flex items-center justify-between">
                {STEPS.map((s, i) => {
                  const done = i <= stepIdx;
                  const current = i === stepIdx;
                  return (
                    <span
                      key={s.key}
                      className={`grid h-6 w-6 place-items-center rounded-full transition-all duration-300 ${
                        current ? "node-glow bg-white" : done ? "bg-white" : "bg-white/25"
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          done ? "bg-primary" : "bg-obsidian-card"
                        }`}
                      />
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1 text-center text-[10px] font-semibold leading-tight text-obsidian-foreground/60">
              {STEPS.map((s, i) => {
                const active = i === stepIdx;
                const done = i < stepIdx;
                return (
                  <span
                    key={s.key}
                    className={`whitespace-pre-line ${
                      active
                        ? "editorial-italic font-black text-amber"
                        : done
                          ? "font-bold text-primary"
                          : ""
                    }`}
                  >
                    {t(s.en, s.hi)}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Rider Info Row */}
          <div className="flex items-center justify-between rounded-2xl bg-white/8 px-3.5 py-2.5 text-left">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-black text-white">
                {(order.rider_name || "S").slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-black text-white">
                  {order.rider_name || "Sonu Rider"}
                </p>
                <p className="flex items-center gap-1 truncate text-[10.5px] font-medium text-white/65">
                  <MapPin className="h-3 w-3 shrink-0 text-amber" />
                  {order.address || `${order.area || area}, Banda`}
                </p>
              </div>
            </div>
            <a
              href="tel:+919415012347"
              onClick={() => toast.info(t("Connecting rider call…", "राइडर से कॉल जुड़ रही है…"))}
              className="press grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft"
              aria-label="Call rider"
            >
              <Phone className="h-4 w-4" />
            </a>
          </div>

          {/* Primary Action Pill CTA */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={advancePreview}
              className="press w-full rounded-full border-2 border-primary bg-primary/15 py-3 text-sm font-black text-amber transition-colors hover:bg-primary hover:text-white"
            >
              {isDemo
                ? t("Preview Next Delivery Step →", "अगला डिलीवरी स्टेप देखें →")
                : t("Refresh Live Status", "लाइव स्टेटस रिफ्रेश करें")}
            </button>

            <div className="flex items-center justify-center gap-4 text-[11px] font-semibold text-white/65">
              <Link to="/grocery" className="inline-flex items-center gap-1 hover:text-white">
                <Store className="h-3.5 w-3.5" />
                {t("View Store", "स्टोर देखें")}
              </Link>
              <span>·</span>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("banda:open-ai"))}
                className="inline-flex items-center gap-1 text-amber hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t("Chat With Banda Mitra", "मदद लें")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Order Items Preview Strip */}
      {order.items && order.items.length > 0 && (
        <div className="soft-edge-shadow rounded-[26px] bg-card p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              {t("Items in this delivery", "इस डिलीवरी के आइटम")}
            </p>
            <span className="text-xs font-black text-primary tabular-nums">
              {order.items.length} {t("items", "आइटम")}
            </span>
          </div>
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {order.items.map((it, idx) => (
              <div
                key={`${it.name}-${idx}`}
                className="flex w-[140px] shrink-0 items-center gap-2 rounded-2xl bg-cream/80 p-2"
              >
                <img
                  src={img(it.image_key)}
                  alt={it.name}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-black text-foreground">{it.name}</p>
                  <p className="text-[10px] font-bold text-muted-foreground tabular-nums">
                    ×{it.qty} {it.price ? `· ${rupees(it.price)}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function langText(en: string, hi: string, t: (e: string, h: string) => string) {
  return t(en, hi);
}
