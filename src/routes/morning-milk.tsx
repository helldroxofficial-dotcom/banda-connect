import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck2, ChevronRight, Clock, Sparkles } from "lucide-react";
import { useApp } from "@/lib/app-store";
import { img } from "@/lib/images";
import { morningMilkItems, useDailySubscriptions, type MorningCategory } from "@/lib/morning-data";
import { MorningProductCard } from "@/components/app/morning-card";
import { MarketSubNav } from "@/components/views/market-views";
import { FloatingFoodIcons } from "@/components/app/floating-food-icons";

export const Route = createFileRoute("/morning-milk")({
  head: () => ({
    meta: [
      { title: "MorningMilk — Fresh Dairy & Daily Subscribe | BandaGo" },
      {
        name: "description",
        content:
          "Order fresh Full Cream Milk, Cow Milk, Curd (Dahi), Malai Paneer, Pure Desi Ghee & Chaach in Banda. Enable Daily 8 AM Subscribe.",
      },
    ],
  }),
  component: MorningMilkPage,
});

function MorningMilkPage() {
  const { t } = useApp();
  const subs = useDailySubscriptions();
  const [cat, setCat] = useState<"all" | MorningCategory>("all");

  const filters: { id: "all" | MorningCategory; label: string; imageKey: string }[] = [
    { id: "all", label: t("All Dairy", "सभी डेयरी"), imageKey: "morning-milk-bottle" },
    { id: "milk", label: t("Milk", "दूध"), imageKey: "grocery-milk" },
    { id: "curd-paneer", label: t("Dahi & Paneer", "दही व पनीर"), imageKey: "morning-dahi-bowl" },
    { id: "ghee-butter", label: t("Desi Ghee", "देसी घी"), imageKey: "grocery-ghee" },
    { id: "chaach", label: t("Chaach", "छाछ"), imageKey: "morning-chaach-glass" },
  ];

  const items =
    cat === "all" ? morningMilkItems : morningMilkItems.filter((i) => i.category === cat);

  return (
    <div className="animate-tab-in space-y-3.5">
      <div className="hidden md:block">
        <MarketSubNav active="morning-milk" />
      </div>

      {/* Editorial Pastel Cream + Emerald Dairy Hero */}
      <section className="hero-sheen soft-edge-shadow relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] bg-cream">
        <FloatingFoodIcons variant="dairy" />
        <div className="relative z-10 flex flex-col justify-center p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1 rounded-full bg-obsidian px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber shadow-soft">
            <Clock className="h-2.5 w-2.5" /> {t("8 AM Daily · 15m", "सुबह 8 बजे · 15m")}
          </span>
          <h1 className="editorial-italic mt-2.5 text-[24px] font-black leading-[1.02] tracking-tight text-foreground sm:text-3xl">
            {t("MorningMilk", "मॉर्निंग मिल्क")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-foreground/70 sm:text-xs">
            {t("Pure milk, dahi, paneer & desi ghee", "ताज़ा दूध, दही, पनीर और देसी घी")}
          </p>
          {subs.subscribedIds.length > 0 && (
            <p className="mt-2.5 inline-flex w-fit items-center gap-1 rounded-full bg-primary px-3 py-1 text-[10px] font-extrabold text-primary-foreground shadow-soft">
              <CalendarCheck2 className="h-3.5 w-3.5 text-amber" />
              {subs.subscribedIds.length} {t("daily active", "एक्टिव")}
            </p>
          )}
        </div>
        <div className="relative h-32 overflow-hidden p-2.5 sm:h-44 sm:p-3">
          <img
            src={img("morning-milk-bottle")}
            alt="MorningMilk Fresh Dairy"
            className="animate-float h-full w-full rounded-[22px] object-cover shadow-[var(--shadow-lift)]"
          />
          <span className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-0.5 text-[9px] font-black text-primary shadow-soft">
            <Sparkles className="h-2.5 w-2.5 text-amber-foreground" /> {t("Pure", "शुद्ध")}
          </span>
        </div>
      </section>

      {/* Direct Link to Manage 8 AM Subscriptions */}
      <Link
        to="/subscriptions"
        className="press flex items-center justify-between gap-3 rounded-full bg-obsidian px-4 py-2.5 text-xs font-extrabold text-obsidian-foreground shadow-[var(--shadow-soft)]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <CalendarCheck2 className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">
            {subs.subscribedIds.length > 0
              ? t(
                  `${subs.activeCount} active 8 AM plan${subs.activeCount === 1 ? "" : "s"} · Manage`,
                  `${subs.activeCount} एक्टिव 8 AM प्लान · मैनेज करें`,
                )
              : t("My 8 AM Subscriptions · Pause anytime", "मेरे 8 AM सब्सक्रिप्शन · कभी भी रोकें")}
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber px-2.5 py-1 text-[10px] font-black text-amber-foreground">
          {t("Open", "खोलें")}
          <ChevronRight className="h-3 w-3" />
        </span>
      </Link>

      {/* Circular Visual Filter Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => {
          const active = cat === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setCat(f.id)}
              className={`press flex shrink-0 items-center gap-2 rounded-full border p-1 pr-3.5 text-xs font-extrabold transition-all ${
                active
                  ? "border-obsidian bg-obsidian text-obsidian-foreground shadow-[var(--shadow-lift)]"
                  : "border-border/70 bg-card text-foreground shadow-soft hover:border-primary/40"
              }`}
            >
              <img src={img(f.imageKey)} alt="" className="h-7 w-7 rounded-full object-cover" />
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {items.map((item) => (
          <MorningProductCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
