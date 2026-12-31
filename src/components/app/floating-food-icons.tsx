import { Apple, Citrus, Flame, Leaf, Milk, Sparkles, UtensilsCrossed, Wheat } from "lucide-react";

type Variant = "home" | "dairy" | "fresh" | "street" | "grocery";

const CONFIG: Record<
  Variant,
  {
    icon: typeof Milk;
    pos: string;
    anim: string;
    cls: string;
    size: string;
  }[]
> = {
  home: [
    {
      icon: Milk,
      pos: "right-2 top-0.5",
      anim: "animate-orbit-a",
      cls: "bg-card text-primary shadow-[0_8px_20px_-6px_oklch(0.18_0.04_148/0.28)] ring-1 ring-primary/20",
      size: "h-9 w-9",
    },
    {
      icon: Leaf,
      pos: "left-1.5 bottom-9",
      anim: "animate-orbit-b",
      cls: "bg-mint text-primary shadow-[0_8px_20px_-6px_oklch(0.18_0.04_148/0.28)] ring-1 ring-primary/25",
      size: "h-8 w-8",
    },
    {
      icon: Citrus,
      pos: "right-3 bottom-8",
      anim: "animate-orbit-c",
      cls: "bg-amber-soft text-coral shadow-[0_8px_20px_-6px_oklch(0.32_0.08_45/0.28)] ring-1 ring-coral/25",
      size: "h-8 w-8",
    },
    {
      icon: Flame,
      pos: "left-6 top-0.5",
      anim: "animate-orbit-a",
      cls: "bg-peach text-coral shadow-[0_8px_20px_-6px_oklch(0.32_0.08_45/0.28)] ring-1 ring-coral/25",
      size: "h-8 w-8",
    },
  ],
  dairy: [
    {
      icon: Milk,
      pos: "right-3 top-2.5",
      anim: "animate-orbit-a",
      cls: "bg-card text-primary shadow-soft ring-1 ring-primary/15",
      size: "h-8 w-8",
    },
    {
      icon: Sparkles,
      pos: "right-[36%] bottom-2.5",
      anim: "animate-orbit-b",
      cls: "bg-amber text-amber-foreground shadow-soft",
      size: "h-7 w-7",
    },
  ],
  fresh: [
    {
      icon: Leaf,
      pos: "right-3 top-2.5",
      anim: "animate-orbit-b",
      cls: "bg-card text-primary shadow-soft ring-1 ring-primary/15",
      size: "h-8 w-8",
    },
    {
      icon: Apple,
      pos: "right-[36%] bottom-2.5",
      anim: "animate-orbit-a",
      cls: "bg-peach text-coral shadow-soft",
      size: "h-7 w-7",
    },
    {
      icon: Citrus,
      pos: "right-[38%] top-2.5",
      anim: "animate-orbit-c",
      cls: "bg-amber text-amber-foreground shadow-soft",
      size: "h-6 w-6",
    },
  ],
  street: [
    {
      icon: Flame,
      pos: "right-3 top-2.5",
      anim: "animate-orbit-a",
      cls: "bg-amber text-amber-foreground shadow-soft",
      size: "h-8 w-8",
    },
    {
      icon: UtensilsCrossed,
      pos: "right-[36%] bottom-2.5",
      anim: "animate-orbit-b",
      cls: "bg-coral text-white shadow-soft",
      size: "h-7 w-7",
    },
  ],
  grocery: [
    {
      icon: Wheat,
      pos: "right-3 top-2.5",
      anim: "animate-orbit-a",
      cls: "bg-card text-amber-foreground shadow-soft ring-1 ring-amber/30",
      size: "h-8 w-8",
    },
    {
      icon: Leaf,
      pos: "right-[36%] bottom-2.5",
      anim: "animate-orbit-b",
      cls: "bg-primary text-primary-foreground shadow-soft",
      size: "h-7 w-7",
    },
  ],
};

export function FloatingFoodIcons({ variant }: { variant: Variant }) {
  const items = CONFIG[variant];
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-visible" aria-hidden="true">
      {items.map(({ icon: Icon, pos, anim, cls, size }, i) => (
        <span
          key={i}
          className={`absolute grid place-items-center rounded-full ${pos} ${anim} ${cls} ${size}`}
          style={{ animationDelay: `${i * 0.45}s` }}
        >
          <Icon className="h-[52%] w-[52%]" strokeWidth={2.3} />
        </span>
      ))}
    </div>
  );
}
