import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Check,
  Clock,
  Minus,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { rupees, useApp } from "@/lib/app-store";
import { img } from "@/lib/images";
import {
  allMorningItems,
  morningGoodsItems,
  morningMilkItems,
  useDailySubscriptions,
  type SubFrequency,
} from "@/lib/morning-data";
import { FloatingFoodIcons } from "@/components/app/floating-food-icons";

export const Route = createFileRoute("/subscriptions")({
  head: () => ({
    meta: [
      { title: "My 8 AM Subscriptions — MorningMilk & MorningGoods | BandaGo" },
      {
        name: "description",
        content:
          "Manage your daily 8 AM MorningMilk dairy and MorningGoods fresh produce subscriptions in Banda. Pause, skip, adjust quantity or frequency anytime.",
      },
    ],
  }),
  component: SubscriptionsPage,
});

const FREQ_MULTIPLIER: Record<SubFrequency, number> = {
  daily: 30,
  weekdays: 22,
  alternate: 15,
};

function SubscriptionsPage() {
  const { t, lang, area } = useApp();
  const subs = useDailySubscriptions();
  const [confirmed, setConfirmed] = useState(false);

  const planEntries = subs.plans
    .map((plan) => {
      const item = allMorningItems.find((i) => i.id === plan.id);
      if (!item) return null;
      const variant = item.variants?.[plan.variantIdx];
      const unitPrice = variant?.price ?? item.price;
      const unitMrp = variant?.mrp ?? item.mrp;
      const unitLabel = variant?.label ?? item.unit;
      return { plan, item, unitPrice, unitMrp, unitLabel };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const activeEntries = planEntries.filter((e) => !e.plan.paused);
  const dailyTotal = activeEntries.reduce((sum, e) => sum + e.unitPrice * e.plan.qty, 0);
  const monthlyEstimate = activeEntries.reduce(
    (sum, e) => sum + e.unitPrice * e.plan.qty * FREQ_MULTIPLIER[e.plan.frequency],
    0,
  );
  const monthlySavings = activeEntries.reduce(
    (sum, e) =>
      sum + Math.max(0, e.unitMrp - e.unitPrice) * e.plan.qty * FREQ_MULTIPLIER[e.plan.frequency],
    0,
  );

  const starters = [
    morningMilkItems[0],
    morningMilkItems[2],
    morningGoodsItems[0],
    morningGoodsItems[2],
  ]
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .filter((x) => !subs.isSubscribed(x.id));

  const freqOptions: { id: SubFrequency; label: string }[] = [
    { id: "daily", label: t("Daily", "रोज़") },
    { id: "alternate", label: t("Alt Days", "एक दिन छोड़") },
    { id: "weekdays", label: t("Mon–Fri", "सोम–शुक्र") },
  ];

  const handleConfirm = () => {
    setConfirmed(true);
    toast.success(
      t(
        `8 AM delivery plan confirmed for ${area}! First drop tomorrow 8:00 AM.`,
        `${area} के लिए सुबह 8 बजे का प्लान कन्फर्म! कल सुबह 8 बजे पहली डिलीवरी।`,
      ),
    );
  };

  return (
    <div className="animate-tab-in mx-auto max-w-2xl space-y-0 pb-6">
      {/* Top Bar */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link
          to="/morning-milk"
          className="press inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-xs font-extrabold text-foreground shadow-soft ring-1 ring-border/70"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("Back", "वापस")}
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/morning-milk"
            className="press rounded-full bg-cream px-3 py-1.5 text-[11px] font-black text-foreground shadow-soft"
          >
            + {t("Dairy", "डेयरी")}
          </Link>
          <Link
            to="/morning-goods"
            className="press rounded-full bg-mint px-3 py-1.5 text-[11px] font-black text-primary shadow-soft"
          >
            + {t("Fresh", "ताज़ा")}
          </Link>
        </div>
      </div>

      {/* Unified Cream Upper Stage + Scalloped Wavy Arch + Obsidian Summary Drawer */}
      <div className="soft-edge-shadow overflow-hidden rounded-[34px] bg-cream">
        <div className="relative p-5 pb-6 sm:p-6">
          <FloatingFoodIcons variant="dairy" />

          <div className="relative z-10 pr-12">
            <span className="badge-shine inline-flex items-center gap-1.5 rounded-full bg-obsidian px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber shadow-soft">
              <Clock className="h-3 w-3" />{" "}
              {t("Next Drop: Tomorrow · 8:00 AM", "अगली डिलीवरी: कल सुबह 8 बजे")}
            </span>
            <h1 className="editorial-italic mt-3 text-[28px] font-black leading-[1.02] text-foreground sm:text-[34px]">
              {t("My 8 AM Plans", "मेरे सुबह 8 बजे के प्लान")}
            </h1>
            <p className="mt-1.5 text-xs font-semibold text-foreground/65">
              {t(
                `Free doorstep delivery in ${area}. Pause or change anytime.`,
                `${area} में फ्री होम डिलीवरी। कभी भी रोकें या बदलें।`,
              )}
            </p>
          </div>

          {/* Subscribed Plan Cards */}
          <div className="relative z-10 mt-5 space-y-3">
            {planEntries.length === 0 ? (
              <div className="rounded-[26px] bg-card/90 p-6 text-center shadow-soft">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mint text-primary shadow-soft">
                  <CalendarCheck2 className="h-7 w-7" />
                </span>
                <p className="editorial-italic mt-3 text-lg font-black text-foreground">
                  {t("No daily plans yet", "अभी कोई डेली प्लान नहीं")}
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs font-medium text-muted-foreground">
                  {t(
                    "Subscribe to fresh milk, dahi, fruit bowls, salads or cold-pressed juices for guaranteed 8 AM doorstep delivery.",
                    "ताज़ा दूध, दही, फ्रूट बाउल, सलाद या जूस सब्सक्राइब करें और रोज़ सुबह 8 बजे घर पर पाएं।",
                  )}
                </p>
              </div>
            ) : (
              planEntries.map(({ plan, item, unitPrice, unitLabel }) => (
                <article
                  key={plan.id}
                  className={`rounded-[26px] p-3.5 shadow-[0_12px_26px_-14px_oklch(0.18_0.04_125/0.25)] transition-all ${
                    plan.paused ? "bg-card/65 opacity-75" : "bg-card"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={img(item.imageKey)}
                      alt={item.name}
                      className="h-16 w-16 shrink-0 rounded-[18px] object-cover shadow-soft"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                              item.group === "milk"
                                ? "bg-amber-soft text-amber-foreground"
                                : "bg-mint text-primary"
                            }`}
                          >
                            {item.group === "milk"
                              ? t("MorningMilk", "मॉर्निंग मिल्क")
                              : t("MorningGoods", "मॉर्निंग गुड्स")}
                          </span>
                          <h2 className="editorial-italic mt-1 truncate text-[15px] font-black leading-tight text-foreground">
                            {lang === "hi" ? item.hindi : item.name}
                          </h2>
                          <p className="text-[11px] font-bold text-foreground/60 tabular-nums">
                            {unitLabel} ·{" "}
                            <span className="font-black text-coral">{rupees(unitPrice)}</span> /{" "}
                            {t("drop", "बार")}
                          </p>
                        </div>

                        <button
                          type="button"
                          aria-label={t("Remove subscription", "हटाएं")}
                          onClick={() => {
                            subs.remove(plan.id);
                            toast.success(t("Removed from 8 AM plan", "प्लान से हटाया गया"));
                          }}
                          className="press grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted/70 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Variant pills if item has sizes */}
                      {item.variants && item.variants.length > 1 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.variants.map((v, idx) => (
                            <button
                              key={v.label}
                              type="button"
                              onClick={() => subs.updatePlan(plan.id, { variantIdx: idx })}
                              className={`press rounded-full px-2.5 py-0.5 text-[10px] font-black transition-all ${
                                plan.variantIdx === idx
                                  ? "bg-obsidian text-amber"
                                  : "bg-muted text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {v.label} · {rupees(v.price)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quantity + Frequency + Pause Controls */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                    <div className="flex items-center gap-1 rounded-full bg-obsidian p-0.5 text-amber">
                      <button
                        type="button"
                        aria-label="decrease qty"
                        onClick={() => subs.updatePlan(plan.id, { qty: Math.max(1, plan.qty - 1) })}
                        className="press grid h-7 w-7 place-items-center rounded-full bg-white/10 text-obsidian-foreground"
                      >
                        <Minus className="h-3 w-3" strokeWidth={2.5} />
                      </button>
                      <span className="min-w-[26px] text-center text-xs font-black tabular-nums">
                        {plan.qty}
                      </span>
                      <button
                        type="button"
                        aria-label="increase qty"
                        onClick={() =>
                          subs.updatePlan(plan.id, { qty: Math.min(10, plan.qty + 1) })
                        }
                        className="press grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground"
                      >
                        <Plus className="h-3 w-3" strokeWidth={2.5} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {freqOptions.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => subs.updatePlan(plan.id, { frequency: f.id })}
                          className={`press rounded-full px-2.5 py-1 text-[10px] font-black transition-all ${
                            plan.frequency === f.id
                              ? "bg-primary text-primary-foreground shadow-soft"
                              : "bg-muted text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        subs.updatePlan(plan.id, { paused: !plan.paused });
                        toast.success(
                          plan.paused
                            ? t("Plan resumed for tomorrow 8 AM!", "कल सुबह 8 बजे से चालू!")
                            : t("Plan paused until you resume", "प्लान रोक दिया गया"),
                        );
                      }}
                      className={`press inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-black ${
                        plan.paused
                          ? "bg-amber text-amber-foreground"
                          : "bg-muted/80 text-foreground/80 hover:bg-muted"
                      }`}
                    >
                      {plan.paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                      {plan.paused ? t("Resume", "चालू करें") : t("Pause", "रोकें")}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>

        {/* Scalloped Wavy SVG Arch transitioning Cream -> Obsidian */}
        <svg
          viewBox="0 0 400 32"
          preserveAspectRatio="none"
          className="-mb-px block h-7 w-full bg-cream"
          aria-hidden="true"
        >
          <path
            d="M0,18 Q50,2 100,18 T200,18 T300,18 T400,18 L400,32 L0,32 Z"
            fill="var(--obsidian)"
          />
        </svg>

        {/* Dark Obsidian Summary & Confirmation Drawer */}
        <div className="obsidian-panel px-5 pb-6 pt-3 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-obsidian-foreground/60">
                {t("Morning 8 AM Summary", "सुबह 8 बजे का सारांश")}
              </p>
              <p className="editorial-italic mt-0.5 text-xl font-black text-obsidian-foreground tabular-nums">
                {activeEntries.length > 0
                  ? `${rupees(dailyTotal)} / ${t("delivery", "डिलीवरी")}`
                  : t("Ready to schedule", "शेड्यूल के लिए तैयार")}
              </p>
            </div>
            {monthlySavings > 0 && (
              <span className="inline-flex -rotate-3 items-center gap-1 rounded-full bg-primary px-3 py-1 text-[10.5px] font-black text-primary-foreground shadow-soft">
                <Sparkles className="h-3 w-3 text-amber" />
                {t("Save", "बचत")} {rupees(monthlySavings)}/{t("mo", "माह")}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-[20px] bg-white/8 p-3">
              <p className="text-[10.5px] font-semibold text-obsidian-foreground/60">
                {t("Est. Monthly", "अनुमानित मासिक")}
              </p>
              <p className="mt-0.5 text-base font-black text-amber tabular-nums">
                {rupees(monthlyEstimate)}
              </p>
            </div>
            <div className="rounded-[20px] bg-white/8 p-3">
              <p className="text-[10.5px] font-semibold text-obsidian-foreground/60">
                {t("Delivery Charge", "डिलीवरी चार्ज")}
              </p>
              <p className="mt-0.5 text-base font-black text-primary">
                {t("FREE · 8 AM", "फ्री · 8 AM")}
              </p>
            </div>
          </div>

          {activeEntries.length > 0 ? (
            <button
              type="button"
              onClick={handleConfirm}
              className="press mt-5 flex w-full items-center justify-between rounded-full bg-primary py-2 pl-6 pr-2 text-sm font-black text-primary-foreground shadow-[0_14px_30px_-10px_oklch(0.5_0.165_148/0.6)]"
            >
              <span>
                {confirmed
                  ? t("8 AM Plan Active · Update", "8 AM प्लान चालू है · अपडेट")
                  : t("Confirm 8 AM Delivery Plan", "सुबह 8 बजे का प्लान कन्फर्म करें")}
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-obsidian text-amber">
                {confirmed ? <Check className="h-5 w-5" /> : <ArrowRight className="h-5 w-5" />}
              </span>
            </button>
          ) : (
            <Link
              to="/morning-milk"
              className="press mt-5 flex w-full items-center justify-between rounded-full bg-primary py-2 pl-6 pr-2 text-sm font-black text-primary-foreground shadow-[0_14px_30px_-10px_oklch(0.5_0.165_148/0.6)]"
            >
              <span>{t("Browse MorningMilk & Goods", "मॉर्निंग मिल्क व गुड्स देखें")}</span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-obsidian text-amber">
                <ArrowRight className="h-5 w-5" />
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* Quick-Add Starter Subscriptions */}
      {starters.length > 0 && (
        <section className="mt-6 space-y-3">
          <h2 className="editorial-italic px-1 text-lg font-black text-foreground">
            {t("Add to your 8 AM drop", "सुबह 8 बजे के प्लान में जोड़ें")}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {starters.map((it) => (
              <div
                key={it.id}
                className={`soft-edge-shadow flex flex-col gap-2 rounded-[26px] p-2.5 ${
                  it.group === "milk" ? "bg-cream" : "bg-mint/75"
                }`}
              >
                <img
                  src={img(it.imageKey)}
                  alt={it.name}
                  className="aspect-[4/3] w-full rounded-[20px] object-cover shadow-soft"
                />
                <div className="px-0.5">
                  <p className="editorial-italic line-clamp-1 text-[13px] font-black text-foreground">
                    {lang === "hi" ? it.hindi : it.name}
                  </p>
                  <p className="text-[11px] font-bold text-foreground/65 tabular-nums">
                    {it.unit} · <span className="font-black text-coral">{rupees(it.price)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    subs.toggle(it.id, 0);
                    toast.success(
                      t(`${it.name} added to 8 AM plan!`, `${it.hindi} 8 AM प्लान में जोड़ा गया!`),
                    );
                  }}
                  className="press flex items-center justify-center gap-1 rounded-full bg-obsidian py-2 text-[11px] font-black text-amber shadow-soft"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t("Add Daily", "रोज़ जोड़ें")}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
