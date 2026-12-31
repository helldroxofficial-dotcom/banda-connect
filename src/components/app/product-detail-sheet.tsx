import { useEffect, useState } from "react";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Flame,
  Info,
  Scale,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { img } from "@/lib/images";
import { rupees, useApp, type Section } from "@/lib/app-store";
import { formatGrams, WeightPickerModal } from "@/components/app/loose-card";
import { recordRecentlyViewed, useWishlist } from "@/lib/visual-state";
import type { Product } from "@/lib/queries";

export type DetailModalItem = {
  id: string;
  name: string;
  hindi?: string | null;
  price: number;
  mrp?: number | null;
  unit: string;
  imageKey: string;
  perKg?: number;
  mrpPerKg?: number;
  isLoosePrimary?: boolean;
  canBuyLoose?: boolean;
  section?: Section;
  kind?: "grocery" | "street" | "restaurant";
  rating?: number;
  shelfLife?: string;
  similar?: Product[];
};

export function ProductDetailSheet({
  item,
  onClose,
}: {
  item: DetailModalItem | null;
  onClose: () => void;
}) {
  const { t, lang, market, food } = useApp();
  const wishlist = useWishlist();
  const [selectedGrams, setSelectedGrams] = useState<number>(item?.isLoosePrimary ? 500 : 1000);
  const [customOpen, setCustomOpen] = useState(false);

  useEffect(() => {
    if (!item) return;
    setSelectedGrams(item.isLoosePrimary ? 500 : 1000);
    recordRecentlyViewed({
      id: item.id,
      name: item.name,
      hindi: item.hindi ?? null,
      price: item.price,
      mrp: item.mrp ?? null,
      unit: item.unit,
      imageKey: item.imageKey,
      ...(typeof item.perKg === "number" ? { perKg: item.perKg } : {}),
      section: item.section === "food" ? "food" : "market",
      kind: item.kind ?? "grocery",
    });
  }, [item]);

  if (!item) return null;

  const saved = wishlist.isSaved(item.id);
  const hasLoose = Boolean(item.canBuyLoose && item.perKg);
  const unitOptions = hasLoose ? [100, 250, 500, 1000] : [];

  const activePrice =
    hasLoose && item.isLoosePrimary && item.perKg
      ? Math.max(0.5, Math.round(((item.perKg * selectedGrams) / 1000) * 100) / 100)
      : item.price;

  const activeMrp =
    hasLoose && item.isLoosePrimary && item.mrpPerKg
      ? Math.max(0.5, Math.round(((item.mrpPerKg * selectedGrams) / 1000) * 100) / 100)
      : item.mrp;

  const off =
    activeMrp && activeMrp > activePrice
      ? Math.round(((activeMrp - activePrice) / activeMrp) * 100)
      : 0;

  const handleShare = async () => {
    const text = `${item.name} — ${rupees(activePrice)} on BandaGo`;
    try {
      if (navigator.share) {
        await navigator.share({ title: item.name, text });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        toast.success(t("Copied link to share!", "शेयर करने के लिए कॉपी किया गया!"));
      }
    } catch {
      /* user cancelled share */
    }
  };

  const addCurrent = (gramsOverride?: number) => {
    if (item.section === "food") {
      food.add({
        id: item.id,
        name: item.name,
        hindi: item.hindi ?? null,
        price: item.price,
        mrp: item.mrp ?? null,
        unit: item.unit,
        imageKey: item.imageKey,
        kind: item.kind ?? "street",
      });
      toast.success(t("Added to Food bag!", "फूड बैग में जोड़ा गया!"));
      onClose();
      return;
    }

    if (hasLoose && item.perKg && (item.isLoosePrimary || typeof gramsOverride === "number")) {
      const g = gramsOverride ?? selectedGrams;
      const p = Math.max(0.5, Math.round(((item.perKg * g) / 1000) * 100) / 100);
      const m = item.mrpPerKg
        ? Math.max(0.5, Math.round(((item.mrpPerKg * g) / 1000) * 100) / 100)
        : null;
      market.addLoose({
        id: item.isLoosePrimary ? item.id : `${item.id}-loose`,
        name: `${item.name} (${formatGrams(g)})`,
        hindi: `${item.hindi ?? item.name} (${formatGrams(g)})`,
        price: p,
        mrp: m,
        unit: formatGrams(g),
        imageKey: item.imageKey,
        kind: "grocery",
        loose: { perKg: item.perKg, grams: g },
      });
      toast.success(t(`${formatGrams(g)} ${item.name} added!`, `${formatGrams(g)} जोड़ा गया!`));
      onClose();
      return;
    }

    market.add({
      id: item.id,
      name: item.name,
      hindi: item.hindi ?? null,
      price: item.price,
      mrp: item.mrp ?? null,
      unit: item.unit,
      imageKey: item.imageKey,
      kind: "grocery",
    });
    toast.success(t("Added to bag!", "बैग में जोड़ा गया!"));
    onClose();
  };

  return (
    <>
      <div
        className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/62 backdrop-blur-sm sm:items-center sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="animate-slide-up flex max-h-[93vh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[40px] bg-cream shadow-[0_28px_70px_-14px_oklch(0.1_0.02_125/0.65)] sm:rounded-[40px]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Upper Cream Stage with Back Chevron | Bookmark + Share */}
          <div className="relative px-5 pb-2 pt-5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onClose}
                aria-label={t("Back", "वापस")}
                className="press grid h-11 w-11 place-items-center rounded-full bg-card text-foreground shadow-[0_4px_14px_-4px_oklch(0.18_0.03_80/0.16)]"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Save item"
                  onClick={() => {
                    const nowSaved = wishlist.toggle({
                      id: item.id,
                      name: item.name,
                      hindi: item.hindi ?? null,
                      price: item.price,
                      mrp: item.mrp ?? null,
                      unit: item.unit,
                      imageKey: item.imageKey,
                      ...(typeof item.perKg === "number" ? { perKg: item.perKg } : {}),
                      section: item.section === "food" ? "food" : "market",
                      kind: item.kind ?? "grocery",
                    });
                    toast.success(
                      nowSaved
                        ? t("Saved to wishlist", "विशलिस्ट में सेव")
                        : t("Removed from wishlist", "विशलिस्ट से हटाया गया"),
                    );
                  }}
                  className="press grid h-11 w-11 place-items-center rounded-full bg-card shadow-[0_4px_14px_-4px_oklch(0.18_0.03_80/0.16)]"
                >
                  <Bookmark
                    className={`h-[18px] w-[18px] transition-colors ${saved ? "fill-primary text-primary" : "text-foreground"}`}
                    strokeWidth={2}
                  />
                </button>
                <button
                  type="button"
                  aria-label="Share"
                  onClick={() => void handleShare()}
                  className="press grid h-11 w-11 place-items-center rounded-full bg-card text-foreground shadow-[0_4px_14px_-4px_oklch(0.18_0.03_80/0.16)]"
                >
                  <Share2 className="h-[18px] w-[18px]" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* Split Editorial Title & Price Row */}
            <div className="mt-5 flex items-start justify-between gap-4">
              <h2 className="editorial-italic max-w-[65%] text-[28px] font-black leading-[1.02] text-foreground">
                {lang === "hi" && item.hindi ? item.hindi : item.name}
              </h2>
              <div className="shrink-0 text-right tabular-nums">
                <p className="editorial-italic text-[24px] font-black leading-none text-coral">
                  {rupees(activePrice)}
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-foreground/80">
                  {t("Fresh info", "ताज़ा")}
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-coral text-white">
                    <Info className="h-2.5 w-2.5" strokeWidth={2.8} />
                  </span>
                </p>
              </div>
            </div>

            {/* Hero Stage with Exact Floating Ring-Pointer Callout Chips */}
            <div className="relative mx-auto mt-3 flex h-52 items-center justify-center">
              <img
                src={img(item.imageKey)}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="animate-float h-44 w-44 rounded-[32px] border-[5px] border-card object-cover shadow-[0_26px_42px_-16px_oklch(0.2_0.04_80/0.35)]"
              />

              {/* Left Tilted Peach Callout Tag with Ring Pointer Dot */}
              <div className="pointer-events-none absolute left-0 top-12 z-10 -rotate-6 flex items-center">
                <div className="rounded-[18px] bg-peach px-3.5 py-2 text-[11px] font-bold text-foreground shadow-[0_10px_22px_-8px_oklch(0.22_0.04_50/0.22)]">
                  {hasLoose
                    ? t("Choose 1g+", "1g+ से चुनें")
                    : (item.shelfLife ?? t("Pure & Fresh", "शुद्ध व ताज़ा"))}
                </div>
                <span className="-ml-2 grid h-4 w-4 place-items-center rounded-full border-2 border-coral bg-cream shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-coral" />
                </span>
              </div>

              {/* Right Tilted Blush Callout Tag with Ring Pointer Dot */}
              <div className="pointer-events-none absolute bottom-9 right-0 z-10 rotate-6 flex items-center">
                <span className="-mr-2 z-10 grid h-4 w-4 place-items-center rounded-full border-2 border-coral bg-cream shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-coral" />
                </span>
                <div className="rounded-[18px] bg-blush px-3.5 py-2 text-[11px] font-bold text-foreground shadow-[0_10px_22px_-8px_oklch(0.22_0.04_24/0.2)]">
                  {off > 0 ? `${off}% OFF` : t("Popular", "लोकप्रिय")}
                </div>
              </div>
            </div>
          </div>

          {/* Exact Smooth Scalloped/Wavy Arch SVG Transition into Dark Obsidian Drawer */}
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

          {/* Obsidian Dark Lower Sheet */}
          <div className="obsidian-panel flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-2">
              {/* Weight Selector for Loose Items */}
              {hasLoose && item.perKg && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="editorial-italic text-sm font-black text-obsidian-foreground">
                      {t("Select Weight", "वज़न चुनें")}
                    </p>
                    <button
                      type="button"
                      onClick={() => setCustomOpen(true)}
                      className="press flex items-center gap-1 text-xs font-extrabold text-amber"
                    >
                      <Scale className="h-3.5 w-3.5" /> {t("Custom 1g+", "कस्टम 1g+")}
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {unitOptions.map((g) => {
                      const p = Math.max(0.5, Math.round(((item.perKg! * g) / 1000) * 100) / 100);
                      const active = selectedGrams === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setSelectedGrams(g)}
                          className={`press flex flex-col items-center rounded-2xl border px-2 py-2 transition-all ${
                            active
                              ? "border-primary bg-primary text-primary-foreground shadow-soft"
                              : "border-white/12 bg-obsidian-card text-obsidian-foreground"
                          }`}
                        >
                          <span className="text-[11px] font-extrabold">{formatGrams(g)}</span>
                          <span className="text-[10px] font-bold opacity-85 tabular-nums">
                            {rupees(p)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Popular / Similar Picks matching Reference Dark Cards + Tilted New Pill */}
              {item.similar && item.similar.length > 0 ? (
                <div className="space-y-3 pt-1">
                  <p className="editorial-italic text-[16px] font-black text-obsidian-foreground">
                    {t("Our Popular Picks", "हमारे पॉपुलर पिक्स")}
                  </p>
                  <div className="space-y-3">
                    {item.similar.slice(0, 2).map((sp, i) => (
                      <div
                        key={sp.id}
                        className="relative flex items-center gap-3.5 rounded-[24px] bg-obsidian-card py-2.5 pl-2 pr-4"
                      >
                        {i === 0 && (
                          <span className="absolute -left-1.5 -top-2.5 z-20 -rotate-12 rounded-full bg-primary px-3 py-0.5 text-[10px] font-black text-primary-foreground shadow-[0_6px_14px_-4px_oklch(0.5_0.165_148/0.6)]">
                            {t("New", "नया")}
                          </span>
                        )}
                        <img
                          src={img(sp.image_key)}
                          alt={sp.name}
                          loading="lazy"
                          className="-ml-2 h-14 w-16 shrink-0 rounded-[18px] object-cover shadow-[0_10px_20px_-8px_oklch(0_0_0/0.55)]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-extrabold text-obsidian-foreground">
                            {lang === "hi" && sp.hindi ? sp.hindi : sp.name}
                          </p>
                          <p className="mt-0.5 flex items-center gap-2 text-[11px] font-bold">
                            <span className="text-amber tabular-nums">
                              {rupees(Number(sp.price))}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-medium text-obsidian-foreground/65">
                              <Flame className="h-3 w-3 text-coral" /> {sp.unit}
                            </span>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 rounded-[22px] bg-obsidian-card px-4 py-3 text-xs font-bold text-obsidian-foreground/90">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                  {t(
                    "7-day easy replacement · Delivered in 15 mins across Banda",
                    "7 दिन रिप्लेसमेंट · पूरे बांदा में 15 मिनट डिलीवरी",
                  )}
                </div>
              )}
            </div>

            {/* Full-Width Emerald Pill CTA with Circular Obsidian Arrow */}
            <div className="px-5 pb-6 pt-2">
              <button
                type="button"
                onClick={() => addCurrent()}
                className="press flex h-14 w-full items-center justify-between rounded-full bg-primary pl-6 pr-2 text-[14.5px] font-black text-primary-foreground shadow-[0_14px_28px_-10px_oklch(0.5_0.165_148/0.6)] transition-transform hover:brightness-105"
              >
                <span>{t("Add To Bag", "बैग में जोड़ें")}</span>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-obsidian text-obsidian-foreground">
                  <ChevronRight className="h-5 w-5" strokeWidth={2.4} />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {hasLoose && item.perKg && (
        <WeightPickerModal
          open={customOpen}
          title={lang === "hi" && item.hindi ? item.hindi : item.name}
          imageKey={item.imageKey}
          perKg={item.perKg}
          {...(typeof item.mrpPerKg === "number" ? { mrpPerKg: item.mrpPerKg } : {})}
          initialGrams={selectedGrams}
          onConfirm={(g) => {
            setSelectedGrams(g);
            addCurrent(g);
          }}
          onClose={() => setCustomOpen(false)}
        />
      )}
    </>
  );
}
