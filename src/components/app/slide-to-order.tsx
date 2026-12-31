import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Loader2 } from "lucide-react";
import { playSuccessChime, playTickSound, vibrateSuccess, vibrateTick } from "@/lib/haptics";

interface SlideToOrderProps {
  label: string;
  priceLabel?: string | undefined;
  confirmedLabel?: string | undefined;
  onComplete: () => void | Promise<void>;
  disabled?: boolean | undefined;
  busy?: boolean | undefined;
  tone?: "emerald" | "obsidian" | "amber" | undefined;
  compact?: boolean | undefined;
}

const THUMB_SIZE = 46;
const THUMB_SIZE_COMPACT = 40;
const TRACK_PAD = 5;

export function SlideToOrder({
  label,
  priceLabel,
  confirmedLabel = "Order confirmed!",
  onComplete,
  disabled = false,
  busy = false,
  tone = "emerald",
  compact = false,
}: SlideToOrderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const startClientXRef = useRef(0);
  const startOffsetRef = useRef(0);
  const lastStepRef = useRef(-1);
  const completedRef = useRef(false);

  const [offset, setOffset] = useState(0);
  const [maxOffset, setMaxOffset] = useState(220);
  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState(false);

  const thumbSize = compact ? THUMB_SIZE_COMPACT : THUMB_SIZE;
  const trackHeight = compact ? 50 : 56;

  useEffect(() => {
    const measure = () => {
      if (!trackRef.current) return;
      const w = trackRef.current.clientWidth;
      setMaxOffset(Math.max(40, w - thumbSize - TRACK_PAD * 2));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [thumbSize]);

  useEffect(() => {
    if (!busy && done) {
      const id = window.setTimeout(() => {
        setDone(false);
        setOffset(0);
        completedRef.current = false;
        lastStepRef.current = -1;
      }, 1500);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [busy, done]);

  const progress = maxOffset > 0 ? Math.min(1, Math.max(0, offset / maxOffset)) : 0;

  const finishSlide = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setOffset(maxOffset);
    setDragging(false);
    draggingRef.current = false;
    setDone(true);
    vibrateSuccess();
    playSuccessChime();
    void onComplete();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || busy || completedRef.current) return;
    if (trackRef.current) {
      const w = trackRef.current.clientWidth;
      setMaxOffset(Math.max(40, w - thumbSize - TRACK_PAD * 2));
    }
    draggingRef.current = true;
    setDragging(true);
    startClientXRef.current = e.clientX;
    startOffsetRef.current = offset;
    lastStepRef.current = 0;
    vibrateTick("light");
    playTickSound(0.05);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current || disabled || busy || completedRef.current) return;
    const delta = e.clientX - startClientXRef.current;
    const clamped = Math.max(0, Math.min(maxOffset, startOffsetRef.current + delta));
    setOffset(clamped);

    const p = maxOffset > 0 ? clamped / maxOffset : 0;
    const step = Math.floor(p * 6);
    if (step !== lastStepRef.current && step > 0) {
      lastStepRef.current = step;
      vibrateTick(step >= 4 ? "medium" : "light");
      playTickSound(p);
    }
  };

  const handlePointerEnd = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    const p = maxOffset > 0 ? offset / maxOffset : 0;
    if (p >= 0.76) {
      finishSlide();
    } else {
      setOffset(0);
      lastStepRef.current = -1;
    }
  };

  const trackTone =
    tone === "obsidian"
      ? "bg-obsidian text-obsidian-foreground ring-1 ring-white/12"
      : tone === "amber"
        ? "bg-amber text-amber-foreground shadow-[var(--shadow-amber)]"
        : "bg-primary text-primary-foreground shadow-[0_14px_30px_-10px_oklch(0.45_0.16_148/0.55)]";

  const fillTone =
    tone === "obsidian" ? "bg-primary/45" : tone === "amber" ? "bg-obsidian/15" : "bg-obsidian/28";

  const thumbTone =
    tone === "obsidian"
      ? "bg-primary text-primary-foreground"
      : tone === "amber"
        ? "bg-obsidian text-amber"
        : "bg-obsidian text-amber";

  return (
    <div
      ref={trackRef}
      style={{ height: trackHeight }}
      className={`relative w-full select-none overflow-hidden rounded-full touch-none ${trackTone} ${
        disabled ? "opacity-55" : ""
      }`}
    >
      {/* Progressive Left-to-Right Fill Trail */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 rounded-full ${fillTone} ${
          dragging ? "" : "transition-all duration-300 ease-out"
        }`}
        style={{ width: offset > 2 ? `${offset + thumbSize + TRACK_PAD}px` : "0px" }}
      />

      {/* Centered Label (absolute so it NEVER pushes the left thumb!) */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 px-14 text-center transition-opacity duration-150"
        style={{ opacity: done ? 1 : Math.max(0.18, 1 - progress * 1.15) }}
      >
        <span
          className={`truncate font-black tracking-tight ${
            compact ? "text-[12.5px]" : "text-[13.5px]"
          }`}
        >
          {busy ? "Placing order…" : done ? confirmedLabel : label}
        </span>
        {!done && !busy && priceLabel && (
          <span className="shrink-0 rounded-full bg-white/18 px-2 py-0.5 text-[11px] font-black tabular-nums">
            {priceLabel}
          </span>
        )}
      </div>

      {/* Right-Edge Animated Direction Chevrons */}
      {!done && !busy && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 flex -translate-y-1/2 items-center -space-x-2"
          style={{ opacity: Math.max(0, 0.72 - progress * 1.5) }}
        >
          <ChevronRight className="h-4 w-4 animate-pulse" />
          <ChevronRight className="h-4 w-4 animate-pulse [animation-delay:140ms]" />
          <ChevronRight className="h-4 w-4 animate-pulse [animation-delay:280ms]" />
        </span>
      )}

      {/* Draggable Circular Thumb — ALWAYS pinned to LEFT edge at rest */}
      <button
        type="button"
        aria-label={label}
        disabled={disabled || busy}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{
          left: TRACK_PAD,
          top: TRACK_PAD,
          width: thumbSize,
          height: thumbSize,
          transform: `translateX(${offset}px)`,
        }}
        className={`absolute z-10 grid cursor-grab place-items-center rounded-full shadow-lg active:cursor-grabbing ${thumbTone} ${
          dragging ? "scale-105" : "transition-transform duration-300 ease-out"
        }`}
      >
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : done ? (
          <Check className="h-5 w-5 animate-badge-pop" strokeWidth={3} />
        ) : (
          <ChevronRight className="h-5 w-5" strokeWidth={3} />
        )}
      </button>
    </div>
  );
}
