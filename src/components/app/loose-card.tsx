import { useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Minus,
  Plus,
  PlusCircle,
  Scale,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { img } from "@/lib/images";
import { rupees, useApp } from "@/lib/app-store";
import type { LooseItem } from "@/lib/local-data";
import { useWishlist } from "@/lib/visual-state";

export function formatGrams(grams: number) {
  if (grams >= 1000) {
    const kg = grams / 1000;
    return Number.isInteger(kg) ? `${kg} kg` : `${kg.toFixed(2).replace(/\.?0+$/, "")} kg`;
  }
  return `${grams} g`;
}

export function WeightPickerModal({
  open,
  title,
  imageKey,
  perKg,
  mrpPerKg,
  initialGrams,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  imageKey: string;
  perKg: number;
  mrpPerKg?: number;
  initialGrams: number;
  onConfirm: (grams: number) => void;
  onClose: () => void;
}) {
  const { t } = useApp();
  const [grams, setGrams] = useState(initialGrams);
  const [rawInput, setRawInput] = useState(String(initialGrams));

  useEffect(() => {
    if (!open) return;
    setGrams(initialGrams);
    setRawInput(String(initialGrams));
  }, [open, initialGrams]);

  if (!open) return null;

  const apply = (val: number) => {
    const clamped = Math.max(1, Math.min(25000, Math.round(val) || 1));
    setGrams(clamped);
    setRawInput(String(clamped));
  };

  const price = Math.max(0.5, Math.round(((perKg * grams) / 1000) * 100) / 100);
  const mrp = mrpPerKg ? Math.max(0.5, Math.round(((mrpPerKg * grams) / 1000) * 100) / 100) : null;
  const savedAmt = mrp && mrp > price ? Math.round((mrp - price) * 100) / 100 : 0;

  const sliderMax = 5000;
  const sliderVal = Math.min(sliderMax, grams);
  const sliderPct = Math.max(2, (sliderVal / sliderMax) * 100);

  const quickWeights = [10, 50, 100, 250, 500, 750, 1000, 2000, 5000];

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/62 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="animate-slide-up flex max-h-[94vh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[40px] bg-cream shadow-[0_28px_70px_-14px_oklch(0.1_0.02_125/0.65)] sm:rounded-[40px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Upper Warm Cream Stage with Live Ring-Pointer Callout Chips */}
        <div className="relative px-5 pb-2 pt-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label={t("Close", "बंद करें")}
              className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-foreground shadow-[0_4px_14px_-4px_oklch(0.18_0.03_80/0.16)]"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-[11px] font-extrabold text-foreground shadow-soft tabular-nums">
              <Scale className="h-3.5 w-3.5 text-primary" />
              {rupees(perKg)}/kg · ₹{(perKg / 1000).toFixed(2)}/g
            </span>
          </div>

          <div className="mt-4 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-primary">
                {t("Custom Weight Studio", "कस्टम वज़न स्टूडियो")}
              </p>
              <h3 className="editorial-italic mt-0.5 line-clamp-2 text-[24px] font-black leading-[1.04] text-foreground">
                {title}
              </h3>
            </div>
            <div className="shrink-0 text-right tabular-nums">
              <p className="editorial-italic text-[24px] font-black leading-none text-coral">
                {rupees(price)}
              </p>
              {mrp && mrp > price && (
                <p className="mt-1 text-[11px] font-semibold text-muted-foreground line-through">
                  {rupees(mrp)}
                </p>
              )}
            </div>
          </div>

          {/* Floating Hero Visual + Live Pointer Callout Tags */}
          <div className="relative mx-auto mt-2 flex h-44 items-center justify-center">
            <img
              src={img(imageKey)}
              alt={title}
              className="animate-float h-36 w-36 rounded-[30px] border-[5px] border-card object-cover shadow-[0_24px_40px_-14px_oklch(0.2_0.04_80/0.35)]"
            />

            <div className="pointer-events-none absolute left-0 top-9 z-10 flex -rotate-6 items-center">
              <div className="rounded-[16px] bg-peach px-3 py-1.5 text-[11px] font-extrabold text-foreground shadow-soft tabular-nums">
                {formatGrams(grams)}
              </div>
              <span className="-ml-1.5 grid h-4 w-4 place-items-center rounded-full border-2 border-coral bg-cream">
                <span className="h-1.5 w-1.5 rounded-full bg-coral" />
              </span>
            </div>

            <div className="pointer-events-none absolute bottom-7 right-0 z-10 flex rotate-6 items-center">
              <span className="z-10 -mr-1.5 grid h-4 w-4 place-items-center rounded-full border-2 border-primary bg-cream">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              <div className="rounded-[16px] bg-mint px-3 py-1.5 text-[11px] font-extrabold text-primary shadow-soft tabular-nums">
                {savedAmt > 0
                  ? `${t("Save", "बचत")} ${rupees(savedAmt)}`
                  : t("Fresh pack", "ताज़ा पैक")}
              </div>
            </div>
          </div>
        </div>

        {/* Exact Scalloped Wavy Arch SVG Divider */}
        <div className="relative -mb-[1px] w-full shrink-0 leading-none text-[var(--obsidian)]">
          <svg
            viewBox="0 0 400 34"
            preserveAspectRatio="none"
            className="block h-8 w-full"
            aria-hidden="true"
          >
            <path
              d="M0,34 L0,16 Q42,0 92,12 Q200,34 308,12 Q358,0 400,16 L400,34 Z"
              fill="currentColor"
            />
          </svg>
          <span className="absolute left-1/2 top-4 h-1 w-9 -translate-x-1/2 rounded-full bg-white/25" />
        </div>

        {/* Obsidian Dark Lower Drawer */}
        <div className="obsidian-panel flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-2">
            {/* Numeric Pill Stepper (1g – 25kg) */}
            <div className="flex items-center gap-2 rounded-full border border-white/12 bg-obsidian-card p-1.5">
              <button
                type="button"
                onClick={() =>
                  apply(grams <= 10 ? grams - 1 : grams <= 100 ? grams - 10 : grams - 50)
                }
                aria-label="Decrease weight"
                className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-obsidian-foreground hover:bg-white/20"
              >
                <Minus className="h-4 w-4" strokeWidth={2.6} />
              </button>
              <div className="flex flex-1 items-baseline justify-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={25000}
                  inputMode="numeric"
                  value={rawInput}
                  onChange={(e) => {
                    setRawInput(e.target.value);
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n) && n >= 1) setGrams(Math.min(25000, n));
                  }}
                  onBlur={() => apply(parseInt(rawInput, 10) || 1)}
                  className="w-24 bg-transparent text-center text-2xl font-black text-obsidian-foreground outline-none tabular-nums"
                />
                <span className="text-xs font-extrabold text-amber">grams</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  apply(grams < 10 ? grams + 1 : grams < 100 ? grams + 10 : grams + 50)
                }
                aria-label="Increase weight"
                className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft"
              >
                <Plus className="h-4 w-4" strokeWidth={2.6} />
              </button>
            </div>

            {/* Interactive Capsule Range Slider (1g → 5kg) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-obsidian-foreground/65">
                <span>{t("Slide to customize", "स्लाइड करके वज़न चुनें")}</span>
                <span className="text-amber tabular-nums">1g — 5kg</span>
              </div>
              <div className="relative flex h-9 items-center">
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-75"
                    style={{ width: `${sliderPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={1}
                  max={sliderMax}
                  step={grams < 100 ? 1 : 10}
                  value={sliderVal}
                  onChange={(e) => apply(Number(e.target.value))}
                  aria-label={t("Slide weight in grams", "ग्राम में वज़न चुनें")}
                  className="banda-range absolute inset-0 h-full w-full"
                />
              </div>
            </div>

            {/* Quick Select Rounded-Full Pills */}
            <div className="space-y-2">
              <p className="editorial-italic text-[13px] font-black text-obsidian-foreground">
                {t("Quick Presets", "जल्दी चुनें")}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {quickWeights.map((g) => {
                  const active = grams === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => apply(g)}
                      className={`press rounded-full border py-2 text-xs font-extrabold tabular-nums transition-all ${
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_16px_-4px_oklch(0.5_0.165_148/0.6)]"
                          : "border-white/12 bg-obsidian-card text-obsidian-foreground hover:border-white/30"
                      }`}
                    >
                      {formatGrams(g)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Full-Width Emerald Pill CTA with Circular Obsidian Arrow */}
          <div className="px-5 pb-6 pt-2">
            <button
              type="button"
              onClick={() => {
                onConfirm(grams);
                onClose();
              }}
              className="press flex h-14 w-full items-center justify-between rounded-full bg-primary pl-6 pr-2 text-[14.5px] font-black text-primary-foreground shadow-[0_14px_28px_-10px_oklch(0.5_0.165_148/0.6)] transition-transform hover:brightness-105"
            >
              <span className="tabular-nums">
                {t("Add", "जोड़ें")} {formatGrams(grams)} · {rupees(price)}
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-obsidian text-obsidian-foreground">
                <ChevronRight className="h-5 w-5" strokeWidth={2.4} />
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LooseGroceryCard({ item }: { item: LooseItem }) {
  const { market, t, lang } = useApp();
  const wishlist = useWishlist();
  const inCart = market.items.find((i) => i.id === item.id);
  const [grams, setGrams] = useState<number>(inCart?.loose?.grams ?? item.defaultGrams);
  const [pickerOpen, setPickerOpen] = useState(false);

  const livePrice = Math.max(0.5, Math.round(((item.perKg * grams) / 1000) * 100) / 100);
  const liveMrp = item.mrpPerKg
    ? Math.max(0.5, Math.round(((item.mrpPerKg * grams) / 1000) * 100) / 100)
    : null;
  const off =
    liveMrp && liveMrp > livePrice ? Math.round(((liveMrp - livePrice) / liveMrp) * 100) : 0;
  const isSynced = Boolean(inCart && inCart.loose?.grams === grams);
  const isPresetWeight = grams === 500 || grams === 1000;
  const saved = wishlist.isSaved(item.id);

  const commitGramsToCart = (chosenGrams: number) => {
    const clamped = Math.max(1, Math.min(25000, Math.round(chosenGrams) || 1));
    const chosenPrice = Math.max(0.5, Math.round(((item.perKg * clamped) / 1000) * 100) / 100);
    const chosenMrp = item.mrpPerKg
      ? Math.max(0.5, Math.round(((item.mrpPerKg * clamped) / 1000) * 100) / 100)
      : null;

    setGrams(clamped);
    market.addLoose({
      id: item.id,
      name: `${item.name} (${formatGrams(clamped)})`,
      hindi: `${item.hindi} (${formatGrams(clamped)})`,
      price: chosenPrice,
      mrp: chosenMrp,
      unit: formatGrams(clamped),
      imageKey: item.imageKey,
      kind: "grocery",
      loose: { perKg: item.perKg, grams: clamped },
    });
    toast.success(
      t(
        `${formatGrams(clamped)} ${item.name} added to bag`,
        `${formatGrams(clamped)} ${item.hindi} बैग में जोड़ा गया`,
      ),
    );
  };

  return (
    <>
      <article className="soft-edge-shadow hover-lift group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-cream p-2.5">
        <div className="relative aspect-square overflow-hidden rounded-[22px] bg-card shadow-soft">
          <img
            src={img(item.imageKey)}
            alt={item.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            width={768}
            height={768}
            onClick={() => setPickerOpen(true)}
            className="img-zoom h-full w-full cursor-pointer object-cover"
          />

          {off > 0 && (
            <span className="absolute left-2 top-2 z-10 -rotate-6 rounded-full bg-obsidian px-2 py-0.5 text-[9.5px] font-black leading-none text-amber shadow-soft">
              {off}% OFF
            </span>
          )}

          <button
            type="button"
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            onClick={(e) => {
              e.stopPropagation();
              const added = wishlist.toggle({
                id: item.id,
                name: item.name,
                hindi: item.hindi,
                price: livePrice,
                mrp: liveMrp,
                unit: formatGrams(grams),
                imageKey: item.imageKey,
                perKg: item.perKg,
                section: "market",
                kind: "grocery",
              });
              toast.success(
                added ? t("Saved to wishlist", "विशलिस्ट में सेव") : t("Removed", "हटाया गया"),
              );
            }}
            className="press absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-card/90 shadow-soft backdrop-blur"
          >
            <Heart
              className={`h-3.5 w-3.5 transition-colors ${saved ? "fill-rose-500 text-rose-500" : "text-foreground/70"}`}
            />
          </button>

          {/* Signature Tactile Squircle Quick Add Button */}
          <button
            type="button"
            onClick={() => commitGramsToCart(grams)}
            aria-label={isSynced ? "Added" : "Add to bag"}
            className={`press absolute bottom-2 right-2 z-10 grid h-10 w-10 place-items-center rounded-[14px] shadow-[0_8px_18px_-6px_oklch(0.18_0.06_42/0.45)] transition-all ${
              isSynced
                ? "bg-primary text-primary-foreground"
                : "bg-coral text-white hover:scale-105"
            }`}
          >
            {isSynced ? (
              <Check className="h-[19px] w-[19px]" strokeWidth={2.8} />
            ) : (
              <PlusCircle className="h-[19px] w-[19px]" strokeWidth={2.1} />
            )}
          </button>
        </div>

        <div className="mt-2.5 flex flex-1 flex-col gap-1.5 px-1">
          <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-foreground/60">
            <span className="truncate tabular-nums">{rupees(item.perKg)}/kg</span>
            <span className="flex shrink-0 items-center gap-0.5">
              <Clock className="h-2.5 w-2.5 text-primary" /> 15m
            </span>
          </div>

          <h3
            onClick={() => setPickerOpen(true)}
            className="editorial-italic line-clamp-2 cursor-pointer text-[14px] font-black leading-[1.12] text-foreground hover:text-primary"
          >
            {lang === "hi" ? item.hindi : item.name}
          </h3>

          {/* Weight Preset + Prominent Premium Customize Trigger */}
          <div className="mt-0.5 grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => setGrams(500)}
              className={`press rounded-full py-1 text-[10px] font-extrabold tabular-nums transition-all ${
                grams === 500
                  ? "bg-obsidian text-obsidian-foreground shadow-soft"
                  : "bg-card/85 text-foreground/75 hover:bg-card"
              }`}
            >
              500g
            </button>
            <button
              type="button"
              onClick={() => setGrams(1000)}
              className={`press rounded-full py-1 text-[10px] font-extrabold tabular-nums transition-all ${
                grams === 1000
                  ? "bg-obsidian text-obsidian-foreground shadow-soft"
                  : "bg-card/85 text-foreground/75 hover:bg-card"
              }`}
            >
              1kg
            </button>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className={`press flex items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-extrabold tabular-nums transition-all ${
                !isPresetWeight
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : "bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground"
              }`}
            >
              <SlidersHorizontal className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">{!isPresetWeight ? formatGrams(grams) : "1g+"}</span>
            </button>
          </div>

          <div className="mt-auto flex items-center justify-between pt-1">
            <div className="flex items-baseline gap-1.5 leading-none tabular-nums">
              <span className="text-[15px] font-black text-foreground">{rupees(livePrice)}</span>
              {liveMrp && liveMrp > livePrice && (
                <span className="text-[10px] font-medium text-muted-foreground line-through">
                  {rupees(liveMrp)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="press text-[10px] font-black text-primary hover:underline"
            >
              {t("Customize", "कस्टमाइज़")} ›
            </button>
          </div>
        </div>
      </article>

      <WeightPickerModal
        open={pickerOpen}
        title={lang === "hi" ? item.hindi : item.name}
        imageKey={item.imageKey}
        perKg={item.perKg}
        {...(typeof item.mrpPerKg === "number" ? { mrpPerKg: item.mrpPerKg } : {})}
        initialGrams={grams}
        onConfirm={commitGramsToCart}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}
