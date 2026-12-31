import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { CalendarCheck2, ChevronRight, Clock, Heart, Star } from "lucide-react";
import { toast } from "sonner";
import { img } from "@/lib/images";
import { rupees, useApp } from "@/lib/app-store";
import { QtyButton } from "@/components/app/qty-button";
import { ProductDetailSheet } from "@/components/app/product-detail-sheet";
import { useWishlist } from "@/lib/visual-state";
import { useDailySubscriptions, type MorningItem } from "@/lib/morning-data";

export function MorningProductCard({ item }: { item: MorningItem }) {
  const { lang, t } = useApp();
  const navigate = useNavigate();
  const wishlist = useWishlist();
  const subs = useDailySubscriptions();
  const [variantIdx, setVariantIdx] = useState(0);
  const [detailOpen, setDetailOpen] = useState(false);

  const activeVariant = item.variants?.[variantIdx];
  const displayUnit = activeVariant?.label ?? item.unit;
  const price = activeVariant?.price ?? item.price;
  const mrp = activeVariant?.mrp ?? item.mrp;
  const off = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const cartItemId = activeVariant ? `${item.id}-${variantIdx}` : item.id;
  const saved = wishlist.isSaved(item.id);
  const subscribed = subs.isSubscribed(item.id);

  const isMilk = item.group === "milk";
  const surfaceBg = isMilk ? "bg-cream" : "bg-mint/75";

  return (
    <>
      <article
        className={`soft-edge-shadow hover-lift group relative flex h-full flex-col overflow-hidden rounded-[28px] p-2.5 transition-all ${surfaceBg}`}
      >
        {/* Editorial Floating Image Stage */}
        <div className="relative aspect-square overflow-hidden rounded-[22px] bg-card shadow-[0_10px_22px_-12px_oklch(0.18_0.04_125/0.22)]">
          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="block h-full w-full text-left"
          >
            <img
              src={img(item.imageKey)}
              alt={item.name}
              loading="lazy"
              width={512}
              height={512}
              className="img-zoom h-full w-full object-cover"
            />
          </button>

          {off > 0 && (
            <span className="absolute left-2 top-2 z-10 -rotate-6 rounded-full bg-obsidian px-2.5 py-1 text-[9.5px] font-black leading-none text-amber shadow-soft">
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
                price,
                mrp,
                unit: displayUnit,
                imageKey: item.imageKey,
                section: "market",
                kind: "grocery",
              });
              toast.success(
                added ? t("Saved to wishlist", "विशलिस्ट में सेव") : t("Removed", "हटाया गया"),
              );
            }}
            className="press absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-full bg-card/90 shadow-soft backdrop-blur"
          >
            <Heart
              className={`h-3.5 w-3.5 transition-colors ${saved ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}`}
            />
          </button>

          {/* Anchored Capsule ADD / Stepper button */}
          <div className="absolute bottom-2 right-2 z-10 w-[78px]">
            <QtyButton
              size="sm"
              section="market"
              item={{
                id: cartItemId,
                name: activeVariant ? `${item.name} (${activeVariant.label})` : item.name,
                hindi: activeVariant ? `${item.hindi} (${activeVariant.label})` : item.hindi,
                price,
                mrp,
                unit: displayUnit,
                imageKey: item.imageKey,
                kind: "grocery",
              }}
            />
          </div>
        </div>

        {/* Italic Editorial Title, Variant Pills & Daily Subscribe */}
        <div className="mt-2.5 flex flex-1 flex-col gap-1.5 px-1">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-[10px] font-bold text-foreground/60">{displayUnit}</span>
            {item.variants && item.variants.length > 1 && (
              <div className="flex shrink-0 gap-1">
                {item.variants.slice(0, 2).map((v, idx) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => setVariantIdx(idx)}
                    className={`press rounded-full px-2 py-0.5 text-[9px] font-black transition-all ${
                      variantIdx === idx
                        ? "bg-obsidian text-amber shadow-soft"
                        : "bg-card/85 text-foreground/75 hover:bg-card"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="editorial-italic line-clamp-2 text-left text-[13.5px] font-black leading-[1.12] text-foreground hover:text-primary"
          >
            {lang === "hi" ? item.hindi : item.name}
          </button>

          {item.subscribable &&
            (subscribed ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    subs.toggle(item.id, variantIdx);
                    toast.success(t("Removed from 8 AM plan", "8 AM प्लान से हटाया गया"));
                  }}
                  aria-pressed={true}
                  className="press flex min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-obsidian px-2 py-1 text-[9.5px] font-black text-amber shadow-soft"
                >
                  <CalendarCheck2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">{t("8 AM On", "8 AM चालू")}</span>
                </button>
                <Link
                  to="/subscriptions"
                  onClick={(e) => e.stopPropagation()}
                  className="press inline-flex shrink-0 items-center rounded-full bg-primary px-2 py-1 text-[9.5px] font-black text-primary-foreground shadow-soft"
                >
                  {t("Plan", "प्लान")}
                  <ChevronRight className="h-2.5 w-2.5" />
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  subs.toggle(item.id, variantIdx);
                  toast.success(
                    t(
                      `${item.name} added to daily 8 AM plan!`,
                      `${item.hindi} रोज़ सुबह 8 बजे प्लान में जुड़ा!`,
                    ),
                    {
                      action: {
                        label: t("View Plan", "प्लान देखें"),
                        onClick: () => void navigate({ to: "/subscriptions" }),
                      },
                    },
                  );
                }}
                aria-pressed={false}
                className="press flex w-full items-center justify-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-[9.5px] font-black text-primary ring-1 ring-primary/25 transition-all hover:bg-primary hover:text-primary-foreground"
              >
                <CalendarCheck2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{t("Daily Subscribe", "डेली सब्सक्राइब")}</span>
              </button>
            ))}

          <div className="mt-auto flex items-end justify-between gap-1 pt-0.5">
            <div className="leading-none">
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-[14.5px] font-black text-coral">{rupees(price)}</span>
                {mrp > price && (
                  <span className="text-[10px] font-semibold text-foreground/45 line-through">
                    {rupees(mrp)}
                  </span>
                )}
              </div>
              <span className="mt-1 flex items-center gap-1 text-[9.5px] font-bold text-foreground/60">
                <Clock className="h-2.5 w-2.5 text-primary" /> {item.eta}
                <Star className="ml-0.5 h-2.5 w-2.5 fill-amber text-amber" />
                {item.rating.toFixed(1)}
              </span>
            </div>
          </div>
        </div>
      </article>

      {detailOpen && (
        <ProductDetailSheet
          item={{
            id: cartItemId,
            name: activeVariant ? `${item.name} (${activeVariant.label})` : item.name,
            hindi: activeVariant ? `${item.hindi} (${activeVariant.label})` : item.hindi,
            price,
            mrp,
            unit: displayUnit,
            imageKey: item.imageKey,
            section: "market",
            kind: "grocery",
            rating: item.rating,
            shelfLife: item.shelfLife,
          }}
          onClose={() => setDetailOpen(false)}
        />
      )}
    </>
  );
}
