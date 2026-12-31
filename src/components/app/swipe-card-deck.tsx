import { useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, PlusCircle } from "lucide-react";
import { img } from "@/lib/images";
import { FloatingFoodIcons } from "@/components/app/floating-food-icons";

export type SwipeDeckCard = {
  id: string;
  to: string;
  title: string;
  subtitle: string;
  price: string;
  imageKey: string;
  bg: string;
  btnBg: string;
  badge?: string;
  onQuickAdd?: () => void;
};

export function SwipeCardDeck({ cards }: { cards: SwipeDeckCard[] }) {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [flyingDir, setFlyingDir] = useState<-1 | 0 | 1>(0);
  const startXRef = useRef(0);
  const movedRef = useRef(false);

  const count = cards.length;
  if (count === 0) return null;

  const advance = (dir: 1 | -1) => {
    if (flyingDir !== 0) return;
    // dir === 1 -> next card (swipe left), dir === -1 -> previous card (swipe right)
    setFlyingDir(dir);
    setDragX(0);
    setDragging(false);
    window.setTimeout(() => {
      setIndex((prev) => (prev + (dir === 1 ? 1 : -1) + count) % count);
      setFlyingDir(0);
    }, 220);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow dragging from anywhere on the card (image, text, background), only skip quick-add button
    if ((e.target as HTMLElement).closest("button")) return;
    setDragging(true);
    movedRef.current = false;
    startXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = e.clientX - startXRef.current;
    if (Math.abs(dx) > 8) movedRef.current = true;
    setDragX(dx);
  };

  const onPointerUp = (cardTo?: string) => {
    if (!dragging) return;
    if (dragX < -48) {
      advance(1);
    } else if (dragX > 48) {
      advance(-1);
    } else {
      const wasTap = !movedRef.current;
      setDragging(false);
      setDragX(0);
      if (wasTap && cardTo) {
        void navigate({ to: cardTo });
      }
    }
  };

  // True bidirectional symmetrical fan: previous card peeks LEFT, current sits CENTER, next peeks RIGHT
  const prevIdx = (index - 1 + count) % count;
  const nextIdx = (index + 1) % count;
  const stack: { role: "prev" | "front" | "next"; card: SwipeDeckCard }[] = [
    ...(count > 2 ? [{ role: "prev" as const, card: cards[prevIdx]! }] : []),
    ...(count > 1 ? [{ role: "next" as const, card: cards[nextIdx]! }] : []),
    { role: "front" as const, card: cards[index]! },
  ];

  const dragProgress = Math.min(1, Math.abs(dragX) / 130);
  const draggingRight = dragX > 0;
  const draggingLeft = dragX < 0;

  return (
    <div className="relative select-none pb-3 pt-6">
      {/* Ambient floating food icons — unclipped above the deck edges */}
      <FloatingFoodIcons variant="home" />

      <div className="relative mx-auto h-[254px] w-full max-w-[356px] touch-pan-y sm:h-[270px] sm:max-w-[440px]">
        {stack.map(({ role, card }) => {
          const isFront = role === "front";
          const isPrev = role === "prev";

          let transform = "";
          let opacity = 1;
          let zIndex = 10;

          if (isFront) {
            zIndex = 25;
            if (flyingDir !== 0) {
              // flyingDir=1 (next) flies off left (-340px), flyingDir=-1 (prev) flies off right (+340px)
              const exitX = flyingDir === 1 ? -340 : 340;
              transform = `translate3d(${exitX}px, 12px, 0) rotate(${flyingDir === 1 ? -16 : 16}deg)`;
              opacity = 0;
            } else {
              const rot = dragX * 0.055;
              transform = `translate3d(${dragX}px, ${Math.abs(dragX) * 0.03}px, 0) rotate(${rot}deg)`;
            }
          } else if (isPrev) {
            const p = draggingRight || flyingDir === -1 ? (flyingDir === -1 ? 1 : dragProgress) : 0;
            const tx = -20 + p * 20;
            const ty = 8 - p * 8;
            const rot = -4.5 + p * 4.5;
            const scale = 0.91 + p * 0.09;
            transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${scale})`;
            opacity = 0.84 + p * 0.16;
            zIndex = draggingRight || flyingDir === -1 ? 20 : 12;
          } else {
            // role === "next"
            const p = draggingLeft || flyingDir === 1 ? (flyingDir === 1 ? 1 : dragProgress) : 0;
            const tx = 20 - p * 20;
            const ty = 8 - p * 8;
            const rot = 4.5 - p * 4.5;
            const scale = 0.91 + p * 0.09;
            transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${scale})`;
            opacity = 0.84 + p * 0.16;
            zIndex = draggingLeft || flyingDir === 1 ? 20 : 14;
          }

          return (
            <div
              key={`${role}-${card.id}`}
              onPointerDown={isFront ? onPointerDown : undefined}
              onPointerMove={isFront ? onPointerMove : undefined}
              onPointerUp={isFront ? () => onPointerUp(card.to) : undefined}
              onPointerCancel={isFront ? () => onPointerUp() : undefined}
              style={{
                transform,
                opacity,
                zIndex,
                transition:
                  isFront && dragging
                    ? "none"
                    : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease",
              }}
              className={`soft-edge-shadow absolute inset-x-7 bottom-2 top-2 flex flex-col justify-between overflow-hidden rounded-[34px] p-5 will-change-transform sm:inset-x-9 sm:p-6 ${card.bg} ${
                isFront ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"
              }`}
            >
              <div className="relative z-10 flex max-w-[58%] flex-col gap-1">
                {card.badge && (
                  <span className="w-fit rounded-full bg-obsidian/90 px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber shadow-soft">
                    {card.badge}
                  </span>
                )}
                <h2 className="editorial-italic mt-1 whitespace-pre-line text-[25px] font-black leading-[0.98] text-foreground sm:text-[30px]">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-[11px] font-semibold text-foreground/65">
                  {card.subtitle}
                </p>
                <p className="text-[12.5px] font-black text-foreground/90 tabular-nums">
                  {card.price}
                </p>
              </div>

              {/* Crisp floating product visual right side */}
              <div className="pointer-events-none absolute -bottom-3 -right-3 h-[168px] w-[144px] overflow-hidden rounded-tl-[36px] shadow-[0_18px_32px_-12px_oklch(0.18_0.04_80/0.38)] sm:h-[192px] sm:w-[172px]">
                <img
                  src={img(card.imageKey)}
                  alt={card.title.replace("\n", " ")}
                  draggable={false}
                  className={`h-full w-full object-cover transition-transform duration-500 ${
                    isFront ? "animate-float" : ""
                  }`}
                />
              </div>

              {/* Tactile Squircle + Circle-Plus Button */}
              {card.onQuickAdd ? (
                <button
                  type="button"
                  aria-label={`Add ${card.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    card.onQuickAdd?.();
                  }}
                  className={`press relative z-20 grid h-12 w-12 place-items-center rounded-[16px] shadow-[0_12px_24px_-8px_oklch(0.2_0.08_42/0.45)] transition-transform hover:scale-105 ${card.btnBg}`}
                >
                  <PlusCircle className="h-[22px] w-[22px]" strokeWidth={1.9} />
                </button>
              ) : (
                <Link
                  to={card.to}
                  aria-label={`Open ${card.title}`}
                  onClick={(e) => e.stopPropagation()}
                  className={`press relative z-20 grid h-12 w-12 place-items-center rounded-[16px] shadow-[0_12px_24px_-8px_oklch(0.12_0.04_125/0.45)] transition-transform hover:scale-105 ${card.btnBg}`}
                >
                  <ChevronRight className="h-[22px] w-[22px]" strokeWidth={2.2} />
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {/* Swipe Hint Dots + One-Tap Prev/Next Arrows */}
      <div className="mt-2 flex items-center justify-center gap-3">
        <button
          type="button"
          aria-label="Previous card"
          onClick={() => advance(-1)}
          className="press grid h-7 w-7 place-items-center rounded-full bg-card text-foreground shadow-soft ring-1 ring-border/60 hover:bg-muted"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5">
          {cards.map((c, i) => {
            const active = i === index;
            return (
              <button
                key={c.id}
                type="button"
                aria-label={`Go to card ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? "w-6 bg-primary"
                    : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Next card"
          onClick={() => advance(1)}
          className="press grid h-7 w-7 place-items-center rounded-full bg-card text-foreground shadow-soft ring-1 ring-border/60 hover:bg-muted"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
