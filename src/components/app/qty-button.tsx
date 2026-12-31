import { Minus, Plus } from "lucide-react";
import { useApp, type CartItem, type Section } from "@/lib/app-store";

export function QtyButton({
  item,
  size = "md",
  section,
}: {
  item: Omit<CartItem, "qty">;
  size?: "sm" | "md";
  section?: Section;
}) {
  const app = useApp();
  const resolvedSection: Section =
    section ??
    (item.kind === "street" || item.kind === "restaurant"
      ? "food"
      : item.runner
        ? "services"
        : "market");
  const cart = app[resolvedSection] ?? app.carts?.[resolvedSection] ?? app.market;
  const { qtyOf, add, dec } = cart;
  const t = app.t;
  const qty = qtyOf(item.id);
  const min = Math.max(1, item.minQty ?? 1);
  const pad = size === "sm" ? "h-8 text-[10.5px]" : "h-9 text-xs";

  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={() => add(item)}
        className={`press ${pad} w-full whitespace-nowrap rounded-full bg-coral px-2.5 font-black uppercase tracking-wider text-white shadow-[0_10px_20px_-8px_oklch(0.28_0.1_35/0.5)] transition-all hover:brightness-105`}
      >
        {min > 1 ? `${t("ADD", "जोड़ें")} · ${min}` : t("ADD", "जोड़ें")}
      </button>
    );
  }

  return (
    <div
      className={`${pad} flex w-full items-center justify-between rounded-full bg-obsidian px-1 font-black text-amber shadow-[0_10px_20px_-8px_oklch(0.12_0.02_125/0.55)]`}
    >
      <button
        type="button"
        aria-label="decrease"
        onClick={() => dec(item.id)}
        className="press grid h-6 w-6 place-items-center rounded-full bg-white/10 text-obsidian-foreground hover:bg-white/20"
      >
        <Minus className="h-3 w-3" strokeWidth={2.6} />
      </button>
      <span key={qty} className="animate-badge-pop text-[11.5px] font-black tabular-nums">
        {qty}
      </span>
      <button
        type="button"
        aria-label="increase"
        onClick={() => add(item)}
        className="press grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground hover:brightness-110"
      >
        <Plus className="h-3 w-3" strokeWidth={2.6} />
      </button>
    </div>
  );
}
