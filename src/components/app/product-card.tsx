import { useState } from "react";
import { Clock, Heart, SlidersHorizontal, Star } from "lucide-react";
import { toast } from "sonner";
import { img } from "@/lib/images";
import { rupees, useApp, type Section } from "@/lib/app-store";
import { QtyButton } from "@/components/app/qty-button";
import { formatGrams, WeightPickerModal } from "@/components/app/loose-card";
import { ProductDetailSheet } from "@/components/app/product-detail-sheet";
import { useWishlist } from "@/lib/visual-state";
import { useCms } from "@/lib/cms-store";
import type { Product } from "@/lib/queries";

function parseBaseGrams(unit: string): number | null {
  const m = /(\d+(?:\.\d+)?)\s*(kg|l|litre|liter|g|gm|ml)/i.exec(unit);
  if (!m || !m[1] || !m[2]) return null;
  const val = parseFloat(m[1]);
  const u = m[2].toLowerCase();
  if (u === "kg" || u.startsWith("l")) return Math.round(val * 1000);
  return Math.round(val);
}

const LOOSE_ELIGIBLE_CATS = new Set(["atta", "rice-dal", "oils-ghee", "spices", "tea-sugar"]);

export function ProductCard({
  product,
  section = "market",
  similarProducts,
}: {
  product: Product;
  section?: Section;
  similarProducts?: Product[];
}) {
  const { lang, t, market } = useApp();
  const { cms } = useCms();
  const wishlist = useWishlist();
  const mrp = product.mrp ? Number(product.mrp) : null;
  const price = Number(product.price);
  const off = mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const baseGrams = parseBaseGrams(product.unit);
  const canBuyLoose =
    section === "market" &&
    baseGrams != null &&
    baseGrams >= 50 &&
    (cms.looseProductIds.includes(product.id) || LOOSE_ELIGIBLE_CATS.has(product.category_slug));

  const perKg = baseGrams ? Math.round((price / baseGrams) * 1000) : price;
  const mrpPerKg = mrp && baseGrams ? Math.round((mrp / baseGrams) * 1000) : undefined;
  const [looseModalOpen, setLooseModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const saved = wishlist.isSaved(product.id);

  const handleConfirmLoose = (gramsNum: number) => {
    const loosePrice = Math.max(0.5, Math.round(((perKg * gramsNum) / 1000) * 100) / 100);
    market.addLoose({
      id: `${product.id}-loose`,
      name: `${product.name} (${formatGrams(gramsNum)})`,
      hindi: `${product.hindi ?? product.name} (${formatGrams(gramsNum)})`,
      price: loosePrice,
      mrp: null,
      unit: formatGrams(gramsNum),
      imageKey: product.image_key,
      kind: "grocery",
      loose: { perKg, grams: gramsNum },
    });
    toast.success(
      t(
        `${formatGrams(gramsNum)} ${product.name} added!`,
        `${formatGrams(gramsNum)} ${product.hindi ?? product.name} जोड़ा गया!`,
      ),
    );
  };

  return (
    <>
      <article className="soft-edge-shadow hover-lift group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-mint/70 p-2.5 transition-all">
        {/* Editorial Floating Image Stage */}
        <div className="relative aspect-square overflow-hidden rounded-[22px] bg-card shadow-[0_10px_22px_-12px_oklch(0.18_0.04_125/0.22)]">
          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="block h-full w-full text-left"
          >
            <img
              src={img(product.image_key)}
              alt={product.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              width={768}
              height={768}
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
                id: product.id,
                name: product.name,
                hindi: product.hindi ?? null,
                price,
                mrp,
                unit: product.unit,
                imageKey: product.image_key,
                ...(canBuyLoose ? { perKg } : {}),
                section: section === "food" ? "food" : "market",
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
              section={section}
              item={{
                id: product.id,
                name: product.name,
                hindi: product.hindi,
                price,
                mrp,
                unit: product.unit,
                imageKey: product.image_key,
              }}
            />
          </div>
        </div>

        {/* Minimal Editorial Copy + Premium Loose Customize Trigger */}
        <div className="mt-2.5 flex flex-1 flex-col gap-1.5 px-1">
          <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-foreground/60">
            <span className="truncate">{product.unit}</span>
            <span className="inline-flex shrink-0 items-center gap-0.5">
              <Star className="h-2.5 w-2.5 fill-amber text-amber" /> 4.7
            </span>
          </div>

          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="editorial-italic line-clamp-2 text-left text-[13.5px] font-black leading-[1.12] text-foreground hover:text-primary"
          >
            {lang === "hi" && product.hindi ? product.hindi : product.name}
          </button>

          {canBuyLoose && (
            <button
              type="button"
              onClick={() => setLooseModalOpen(true)}
              className="press flex w-full items-center justify-center gap-1 rounded-full bg-obsidian px-2.5 py-1 text-[9.5px] font-black text-amber shadow-soft transition-transform hover:scale-[1.02]"
            >
              <SlidersHorizontal className="h-2.5 w-2.5" />
              {t("Customize 1g+", "कस्टमाइज़ 1g+")}
            </button>
          )}

          <div className="mt-auto flex items-end justify-between gap-1 pt-0.5">
            <div className="leading-none">
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-[14.5px] font-black text-coral">{rupees(price)}</span>
                {mrp && mrp > price && (
                  <span className="text-[10px] font-semibold text-foreground/45 line-through">
                    {rupees(mrp)}
                  </span>
                )}
              </div>
              <span className="mt-1 flex items-center gap-1 text-[9.5px] font-bold text-foreground/60">
                <Clock className="h-2.5 w-2.5 text-primary" /> 15 min
              </span>
            </div>
          </div>
        </div>
      </article>

      {canBuyLoose && (
        <WeightPickerModal
          open={looseModalOpen}
          title={lang === "hi" && product.hindi ? product.hindi : product.name}
          imageKey={product.image_key}
          perKg={perKg}
          {...(typeof mrpPerKg === "number" ? { mrpPerKg } : {})}
          initialGrams={250}
          onConfirm={handleConfirmLoose}
          onClose={() => setLooseModalOpen(false)}
        />
      )}

      {detailOpen && (
        <ProductDetailSheet
          item={{
            id: product.id,
            name: product.name,
            hindi: product.hindi ?? null,
            price,
            mrp,
            unit: product.unit,
            imageKey: product.image_key,
            perKg,
            ...(typeof mrpPerKg === "number" ? { mrpPerKg } : {}),
            canBuyLoose,
            section,
            kind: "grocery",
            ...(similarProducts ? { similar: similarProducts } : {}),
          }}
          onClose={() => setDetailOpen(false)}
        />
      )}
    </>
  );
}
