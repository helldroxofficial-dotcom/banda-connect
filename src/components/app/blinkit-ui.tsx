import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUp, ChevronRight, X } from "lucide-react";
import { img } from "@/lib/images";
import type { SavedVisualItem } from "@/lib/visual-state";

/** Blinkit signature "[3 overlapping thumbs] See all products ›" pill bar */
export function SeeAllPill({ to, label, images }: { to: string; label: string; images: string[] }) {
  return (
    <Link
      to={to}
      className="press surface mt-2.5 flex items-center justify-center gap-2.5 rounded-full py-2.5 text-xs font-extrabold text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft/35"
    >
      <span className="flex -space-x-2">
        {images.slice(0, 3).map((key, idx) => (
          <img
            key={`${key}-${idx}`}
            src={img(key)}
            alt=""
            loading="lazy"
            className="h-6 w-6 rounded-full border-2 border-card bg-muted object-cover"
          />
        ))}
      </span>
      <span>{label}</span>
      <ChevronRight className="h-4 w-4" />
    </Link>
  );
}

/** Blinkit 4-column visual image-first category grid (image fills tile, minimal label) */
export function VisualCategoryGrid({
  title,
  items,
}: {
  title: string;
  items: { label: string; imageKey: string; to: string; tint?: "emerald" | "amber" }[];
}) {
  return (
    <section className="space-y-3">
      <h2 className="section-title">{title}</h2>
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {items.map((it) => (
          <Link
            key={`${title}-${it.label}`}
            to={it.to}
            className="press group flex flex-col items-center gap-1.5 text-center"
          >
            <span
              className={`soft-edge-shadow aspect-square w-full overflow-hidden rounded-[26px] p-1.5 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:rotate-1 ${
                it.tint === "amber" ? "bg-cream" : "bg-mint/75"
              }`}
            >
              <img
                src={img(it.imageKey)}
                alt={it.label}
                loading="lazy"
                className="h-full w-full rounded-[20px] object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </span>
            <span className="line-clamp-2 text-[11px] font-bold leading-tight tracking-tight text-foreground">
              {it.label}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Blinkit "Frequently bought" mini-collage card */
export function MiniCollageCard({
  label,
  images,
  extraCount,
  to,
}: {
  label: string;
  images: string[];
  extraCount?: number;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="press surface hover-lift flex w-[132px] shrink-0 flex-col items-center gap-1.5 p-2 text-center"
    >
      <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-muted/45 p-1">
        {images.slice(0, 4).map((k, i) => (
          <img
            key={`${k}-${i}`}
            src={img(k)}
            alt=""
            loading="lazy"
            className="aspect-square w-full rounded-lg bg-card object-cover"
          />
        ))}
      </div>
      {extraCount && extraCount > 0 ? (
        <span className="-mt-3 rounded-full border border-border bg-card px-2 py-0.5 text-[9.5px] font-extrabold text-muted-foreground shadow-soft">
          +{extraCount} more
        </span>
      ) : null}
      <p className="line-clamp-2 text-[11px] font-extrabold leading-tight text-foreground">
        {label}
      </p>
    </Link>
  );
}

/** Blinkit "Continue browsing" dismissible card with optional relative timestamp */
export function RecentlyViewedCard({
  item,
  onOpen,
  onDismiss,
  label,
  timeAgo,
}: {
  item: SavedVisualItem;
  onOpen: () => void;
  onDismiss: () => void;
  label: string;
  timeAgo?: string | undefined;
}) {
  return (
    <div className="soft-edge-shadow hover-lift relative w-[138px] shrink-0 overflow-hidden rounded-[26px] bg-cream/75 p-2">
      {timeAgo && (
        <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full bg-obsidian/80 px-2 py-0.5 text-[8.5px] font-bold text-white backdrop-blur-sm">
          {timeAgo}
        </span>
      )}
      <button
        type="button"
        aria-label="Remove"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
        className="press absolute right-2 top-2 z-10 grid h-6 w-6 place-items-center rounded-full bg-card/90 text-muted-foreground shadow-soft backdrop-blur hover:text-foreground"
      >
        <X className="h-3 w-3" />
      </button>
      <button type="button" onClick={onOpen} className="w-full text-left">
        <div className="aspect-square overflow-hidden rounded-[20px] bg-card shadow-soft">
          <img
            src={img(item.imageKey)}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
        <p className="editorial-italic mt-1.5 line-clamp-1 px-0.5 text-[11.5px] font-black text-foreground">
          {item.name}
        </p>
        <p className="px-0.5 text-[10.5px] font-black text-coral">{label}</p>
      </button>
    </div>
  );
}

/** Blinkit "↑ Back to top" floating pill — always clears the sticky header */
export function BackToTopPill() {
  const [visible, setVisible] = useState(false);
  const [topOffset, setTopOffset] = useState(222);

  useEffect(() => {
    const sync = () => {
      setVisible(window.scrollY > 420);
      const header = document.querySelector("header");
      if (header) {
        const rect = header.getBoundingClientRect();
        setTopOffset(Math.max(72, Math.round(rect.bottom) + 10));
      }
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      style={{ top: `${topOffset}px` }}
      className="press animate-fade-in fixed left-1/2 z-[45] flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 text-[11px] font-extrabold text-amber shadow-[0_14px_28px_-10px_oklch(0.12_0.02_125/0.55)] ring-1 ring-white/10"
    >
      <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.6} />
      Back to top
    </button>
  );
}
