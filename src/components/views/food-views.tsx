import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bike, Flame, Leaf, MapPin, Sparkles, Star, Timer } from "lucide-react";
import { useApp, rupees } from "@/lib/app-store";
import { useCms } from "@/lib/cms-store";
import { stallMenus } from "@/lib/local-data";
import { img } from "@/lib/images";
import { QtyButton } from "@/components/app/qty-button";
import { FloatingFoodIcons } from "@/components/app/floating-food-icons";
import { vibrateTick } from "@/lib/haptics";

export function VegDot({ veg }: { veg: boolean }) {
  return (
    <span
      className={`inline-grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[2px] border ${
        veg ? "border-emerald-600" : "border-rose-600"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${veg ? "bg-emerald-600" : "bg-rose-600"}`} />
    </span>
  );
}

/** Deterministic daily scarcity slot counter so popular dishes show live remaining slots */
function slotsForId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 97;
  }
  return 2 + (hash % 7); // 2..8 slots left today
}

function SlotBadge({ id }: { id: string }) {
  const { t } = useApp();
  const left = slotsForId(id);
  const pct = Math.max(18, Math.min(92, Math.round((left / 10) * 100)));
  return (
    <div className="flex items-center gap-1.5">
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-soft px-2 py-0.5 text-[9.5px] font-black text-amber-foreground">
        <Flame className="h-2.5 w-2.5 text-coral" />
        {t(`${left} slots left`, `${left} स्लॉट बचे`)}
      </span>
      <span className="hidden h-1.5 w-10 overflow-hidden rounded-full bg-muted sm:inline-block">
        <span
          className={`block h-full rounded-full ${left <= 3 ? "bg-coral" : "bg-primary"}`}
          style={{ width: `${pct}%` }}
        />
      </span>
    </div>
  );
}

export function FoodSubNav({ active }: { active: "all" | "99store" | "restaurants" }) {
  const { t } = useApp();
  const pills = [
    {
      id: "all" as const,
      to: "/food" as const,
      label: t("All Food", "सभी फूड"),
      imageKey: "restaurant-zaika",
      search: { tab: "all" as const },
    },
    {
      id: "99store" as const,
      to: "/food" as const,
      label: t("99 Store", "99 स्टोर"),
      imageKey: "street-samosa",
      search: { tab: "99store" as const },
    },
    {
      id: "restaurants" as const,
      to: "/food" as const,
      label: t("Meals", "मील्स"),
      imageKey: "restaurant-anand",
      search: { tab: "restaurants" as const },
    },
  ];
  return (
    <div className="no-scrollbar hidden items-center gap-2.5 overflow-x-auto pb-1 md:flex">
      {pills.map((p) => {
        const isActive = active === p.id;
        return (
          <Link
            key={p.id}
            to={p.to}
            search={p.search}
            className={`press group flex shrink-0 items-center gap-2 rounded-full border p-1.5 pr-4 transition-all duration-200 ${
              isActive
                ? p.id === "99store"
                  ? "border-amber bg-amber text-amber-foreground shadow-[var(--shadow-amber)]"
                  : "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-float)]"
                : "border-border bg-card text-foreground shadow-card hover:border-primary/40"
            }`}
          >
            <span className="h-8 w-8 overflow-hidden rounded-full bg-card/30">
              <img src={img(p.imageKey)} alt="" className="h-full w-full object-cover" />
            </span>
            <span className="whitespace-nowrap text-xs font-extrabold tracking-tight">
              {p.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Unified Zomato-style Food Hub combining 99 Store + Meals/Restaurants + Live Item Slots
 */
export function FoodHubView({ initialCategory = "all" }: { initialCategory?: string }) {
  const { t, lang } = useApp();
  const { streetCatalog, stallCatalog, restaurantCatalog } = useCms();

  const [category, setCategory] = useState(initialCategory);
  const [vegOnly, setVegOnly] = useState(false);
  const [nearFast, setNearFast] = useState(false);
  const [priceCap, setPriceCap] = useState<"all" | "99" | "200">("all");

  const categories = [
    { id: "all", label: t("All", "सभी"), imageKey: "restaurant-anand" },
    { id: "99store", label: t("99 Store", "99 स्टोर"), imageKey: "street-samosa" },
    { id: "chaat", label: t("Chaat", "चाट"), imageKey: "street-golgappe" },
    { id: "momos", label: t("Momos", "मोमोज"), imageKey: "street-momos" },
    { id: "thali", label: t("Thali", "थाली"), imageKey: "restaurant-anand" },
    { id: "biryani", label: t("Biryani", "बिरयानी"), imageKey: "restaurant-zaika" },
    { id: "sweets", label: t("Sweets", "मिठाई"), imageKey: "street-tikki" },
    { id: "meals", label: t("Meals", "मील्स"), imageKey: "banner-99-store" },
  ];

  const filteredBites = useMemo(() => {
    return streetCatalog.filter((it) => {
      if (priceCap === "99" && it.price > 99) return false;
      if (priceCap === "200" && it.price > 200) return false;
      if (category === "thali" || category === "biryani" || category === "meals") return false;
      if (category === "chaat") return /golgappe|chaat|tikki|samosa|kachori/i.test(it.name);
      if (category === "momos") return /momo|roll|noodle/i.test(it.name);
      if (category === "sweets") return /jalebi|sweet|lassi|rabri|gulab|tikki/i.test(it.name);
      return true;
    });
  }, [streetCatalog, category, priceCap]);

  const filteredRestaurants = useMemo(() => {
    if (category === "99store" || category === "chaat") return [];
    return restaurantCatalog.filter((r) => {
      if (vegOnly && !r.pureVeg) return false;
      if (nearFast) {
        const mins = parseInt(r.eta, 10) || 25;
        if (mins > 30) return false;
      }
      if (category === "thali" && !/thali|north|veg|anand/i.test(`${r.name} ${r.cuisine}`)) {
        return false;
      }
      if (category === "biryani" && !/biryani|zaika|mughlai|rice/i.test(`${r.name} ${r.cuisine}`)) {
        return false;
      }
      return true;
    });
  }, [restaurantCatalog, category, vegOnly, nearFast]);

  const filteredStalls = useMemo(() => {
    if (category === "thali" || category === "biryani" || category === "meals") return [];
    return stallCatalog;
  }, [stallCatalog, category]);

  return (
    <div className="animate-tab-in space-y-4 pb-8">
      {/* Cohesive Fresh Mint Food & Meals Hero (Matches GroceryView aesthetic) */}
      <section className="hero-sheen soft-edge-shadow relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] bg-mint">
        <FloatingFoodIcons variant="street" />
        <div className="relative z-10 flex flex-col justify-center p-4 sm:p-6">
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-obsidian px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber shadow-soft">
            {t("Fresh Kitchens · Live Slots", "ताज़ा किचन · लाइव स्लॉट")}
          </span>
          <h1 className="editorial-italic mt-2.5 text-[24px] font-black leading-[1.02] tracking-tight text-foreground sm:text-3xl">
            {t("Food & Meals", "फूड व मील्स")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-foreground/70 sm:text-xs">
            {t(
              "99 Store bites, famous stalls & family meals — all in one place.",
              "99 स्टोर चाट, मशहूर स्टॉल और फैमिली थाली — सब एक ही जगह।",
            )}
          </p>
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("banda:open-ai", { detail: { mode: "chat" } }))
            }
            className="press mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-black text-primary-foreground shadow-soft"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber" />
            {t("Ask AI to pick", "AI से चुनें")}
          </button>
        </div>
        <div className="relative h-32 overflow-hidden p-2.5 sm:h-44 sm:p-3">
          <img
            src={img("banner-99-store")}
            alt={t("Food and Meals", "फूड व मील्स")}
            referrerPolicy="no-referrer"
            className="h-full w-full rounded-[22px] object-cover shadow-[var(--shadow-lift)]"
          />
        </div>
      </section>

      {/* Zomato-style Circular Category Strip */}
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {categories.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                vibrateTick("light");
                setCategory(cat.id);
              }}
              className="press flex shrink-0 flex-col items-center gap-1.5"
            >
              <span
                className={`h-[62px] w-[62px] overflow-hidden rounded-full p-0.5 transition-all ${
                  active
                    ? "bg-primary shadow-[0_8px_20px_-6px_oklch(0.5_0.165_148/0.5)] ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "bg-card shadow-soft ring-1 ring-border/70"
                }`}
              >
                <img
                  src={img(cat.imageKey)}
                  alt={cat.label}
                  className="h-full w-full rounded-full object-cover"
                />
              </span>
              <span
                className={`whitespace-nowrap text-[11px] tracking-tight ${
                  active ? "font-black text-primary" : "font-bold text-foreground/75"
                }`}
              >
                {cat.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Filter Chips + Animated Veg Only Toggle */}
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => {
            vibrateTick("light");
            setVegOnly((v) => !v);
          }}
          className={`press inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-all ${
            vegOnly
              ? "border-primary bg-primary text-primary-foreground shadow-soft"
              : "border-border bg-card text-foreground shadow-soft"
          }`}
        >
          <Leaf className="h-3.5 w-3.5" />
          <span>{t("Veg Only", "केवल वेज")}</span>
          <span
            className={`relative ml-0.5 inline-flex h-4 w-7 items-center rounded-full transition-colors ${
              vegOnly ? "bg-obsidian/40" : "bg-muted"
            }`}
          >
            <span
              className={`h-3 w-3 rounded-full bg-white shadow transition-transform ${
                vegOnly ? "translate-x-3.5" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setNearFast((v) => !v)}
          className={`press inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors ${
            nearFast
              ? "border-obsidian bg-obsidian text-amber"
              : "border-border bg-card text-foreground shadow-soft"
          }`}
        >
          <Timer className="h-3.5 w-3.5" />
          {t("Near & Fast", "झटपट 25m")}
        </button>

        {(
          [
            { id: "99", label: t("Under ₹99", "₹99 से कम") },
            { id: "200", label: t("Under ₹200", "₹200 से कम") },
          ] as const
        ).map((cap) => {
          const active = priceCap === cap.id;
          return (
            <button
              key={cap.id}
              type="button"
              onClick={() => setPriceCap(active ? "all" : cap.id)}
              className={`press shrink-0 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors ${
                active
                  ? "border-amber bg-amber text-amber-foreground shadow-soft"
                  : "border-border bg-card text-foreground shadow-soft"
              }`}
            >
              {cap.label}
            </button>
          );
        })}
      </div>

      {/* Meals Under ₹250 Quick Banner Strip */}
      <div className="soft-edge-shadow flex items-center justify-between gap-3 rounded-[26px] bg-gradient-to-r from-mint via-cream to-amber-soft px-4 py-3 ring-1 ring-primary/15">
        <div className="min-w-0">
          <p className="editorial-italic text-[15px] font-black text-foreground">
            {t("Meals under ₹250 · 99 Store Picks", "₹250 से कम मील्स व 99 स्टोर")}
          </p>
          <p className="text-[11px] font-semibold text-foreground/65">
            {t(
              "Limited daily kitchen slots — grab before they sell out!",
              "रोज़ाना सीमित स्लॉट — खत्म होने से पहले ऑर्डर करें!",
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCategory("99store");
            setPriceCap("99");
          }}
          className="press shrink-0 rounded-full bg-obsidian px-3.5 py-2 text-[11px] font-black text-amber"
        >
          {t("Explore ₹99", "₹99 देखें")}
        </button>
      </div>

      {/* 1. Quick Bites / 99 Store Items with Live Remaining Slots */}
      {filteredBites.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="section-title">
              {t("99 Store · Quick Bites", "99 स्टोर · झटपट स्नैक्स")}
            </h2>
            <span className="text-[11px] font-bold text-primary">
              {filteredBites.length} {t("items live", "आइटम उपलब्ध")}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBites.map((it) => (
              <div
                key={it.id}
                className="soft-edge-shadow hover-lift flex gap-3 rounded-[26px] bg-cream/85 p-3 transition-all"
              >
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[20px] bg-card shadow-soft">
                  <img
                    src={img(it.imageKey)}
                    alt={it.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-1 left-1 rounded-full bg-obsidian/85 px-1.5 py-0.5 text-[8.5px] font-black text-amber">
                    15m
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-center gap-1.5">
                    <VegDot veg />
                    <p className="editorial-italic line-clamp-2 text-[12.5px] font-black leading-[1.22] text-foreground">
                      {lang === "hi" ? it.hindi : it.name}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[11px] font-semibold text-foreground/60">
                    {lang === "hi" ? it.unitHindi : it.unit} · {t("min", "न्यूनतम")} {it.minQty}
                  </p>
                  <div className="mt-1.5">
                    <SlotBadge id={it.id} />
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <span className="text-[15px] font-black text-coral tabular-nums">
                      {rupees(it.price)}
                    </span>
                    <div className="w-[84px] shrink-0">
                      <QtyButton
                        size="sm"
                        section="food"
                        item={{
                          id: it.id,
                          name: it.name,
                          hindi: it.hindi,
                          price: it.price,
                          mrp: null,
                          unit: it.unit,
                          imageKey: it.imageKey,
                          kind: "street",
                          minQty: it.minQty,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. Famous Banda Stalls */}
      {filteredStalls.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="section-title">{t("Famous Banda Stalls", "बांदा के मशहूर स्टॉल")}</h2>
            <span className="text-xs font-medium text-muted-foreground">
              {t("Tap to view full menu", "पूरा मेन्यू देखें")}
            </span>
          </div>

          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
            {filteredStalls.map((s) => (
              <Link
                key={s.id}
                to="/stalls/$stallId"
                params={{ stallId: s.id }}
                className="soft-edge-shadow hover-lift group flex w-[275px] shrink-0 gap-3 rounded-[26px] bg-peach/60 p-3 transition-all sm:w-auto"
              >
                <img
                  src={img(s.imageKey)}
                  alt={s.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-22 w-22 shrink-0 rounded-[20px] bg-card object-cover shadow-soft"
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="editorial-italic line-clamp-2 text-[12.5px] font-black leading-[1.22] text-foreground">
                    {lang === "hi" ? s.nameHindi : s.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-medium text-foreground/65">
                    {lang === "hi" ? s.vendorHindi : s.vendor}
                  </p>
                  <p className="mt-1 flex items-center gap-1 truncate text-xs font-medium text-foreground/60">
                    <MapPin className="h-3 w-3 shrink-0 text-coral" />
                    {lang === "hi" ? s.locationHindi : s.location}
                  </p>
                  <p className="mt-auto pt-2 text-[11.5px] font-black text-primary tabular-nums">
                    {s.rating} ★ · {s.eta} · {t("View menu", "मेन्यू")} →
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 3. Restaurants & Family Meals with Discount Banners & Live Slot Progress */}
      {filteredRestaurants.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="section-title">
              {t("Restaurants & Family Meals", "रेस्टोरेंट व फैमिली मील्स")}
            </h2>
            <span className="text-xs font-semibold text-muted-foreground">
              {filteredRestaurants.length} {t("kitchens open", "किचन खुले")}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredRestaurants.map((rest) => {
              const dishes = rest.menu.filter((d) => {
                if (vegOnly && !d.veg) return false;
                if (priceCap === "99" && d.price > 99) return false;
                if (priceCap === "200" && d.price > 200) return false;
                return true;
              });
              const displayDishes = dishes.length > 0 ? dishes : rest.menu;
              return (
                <div
                  key={rest.id}
                  className="soft-edge-shadow flex flex-col overflow-hidden rounded-[28px] bg-card ring-1 ring-border/60"
                >
                  <Link
                    to="/restaurants/$restaurantId"
                    params={{ restaurantId: rest.id }}
                    className="group relative block"
                  >
                    <div className="aspect-[16/8.5] overflow-hidden bg-muted/50">
                      <img
                        src={img(rest.imageKey)}
                        alt={rest.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="img-zoom h-full w-full object-cover"
                      />
                    </div>
                    <span className="badge-shine absolute left-3 top-3 rounded-full bg-obsidian/90 px-2.5 py-1 text-[10px] font-black text-amber shadow-sm backdrop-blur-sm">
                      {t("Flat ₹40 OFF above ₹199", "₹199 पर ₹40 छूट")}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3.5 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="editorial-italic truncate text-base font-black leading-tight">
                          {lang === "hi" ? rest.nameHindi : rest.name}
                        </h3>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-extrabold text-primary-foreground tabular-nums">
                          {rest.rating} <Star className="h-3 w-3 fill-current" />
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs opacity-90">
                        {lang === "hi" ? rest.cuisineHindi : rest.cuisine} · {rest.eta}
                        {rest.pureVeg ? ` · ${t("Pure Veg", "शुद्ध वेज")}` : ""}
                      </p>
                    </div>
                  </Link>

                  <div className="divide-y divide-border/70 px-3.5">
                    {displayDishes.slice(0, 2).map((dish) => (
                      <div key={dish.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <VegDot veg={dish.veg} />
                            <p className="editorial-italic line-clamp-2 text-[12px] font-black leading-[1.22]">
                              {lang === "hi" ? dish.hindi : dish.name}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-black text-foreground tabular-nums">
                              {rupees(dish.price)}
                            </span>
                            <SlotBadge id={`${rest.id}:${dish.id}`} />
                          </div>
                        </div>
                        <div className="w-[78px] shrink-0">
                          <QtyButton
                            size="sm"
                            section="food"
                            item={{
                              id: `${rest.id}:${dish.id}`,
                              name: `${dish.name} — ${rest.name}`,
                              hindi: dish.hindi,
                              price: dish.price,
                              mrp: null,
                              unit: "1 serving",
                              imageKey: dish.imageKey,
                              kind: "restaurant",
                              minQty: 1,
                              restaurantId: rest.id,
                              restaurantName: rest.name,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <Link
                    to="/restaurants/$restaurantId"
                    params={{ restaurantId: rest.id }}
                    className="mt-auto block border-t border-border bg-muted/40 py-2.5 text-center text-xs font-black text-primary transition-colors hover:bg-primary-soft/50"
                  >
                    {t(
                      `View full menu (${rest.menu.length} dishes)`,
                      `पूरा मेन्यू देखें (${rest.menu.length} डिश)`,
                    )}{" "}
                    →
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export function QuickBitesSection() {
  const { t, lang } = useApp();
  const { streetCatalog } = useCms();

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="section-title">{t("Quick Bites", "क्विक बाइट्स")}</h2>
        <span className="text-xs font-medium text-muted-foreground">
          {t("Any nearby stall · Min 2 per order", "नज़दीकी स्टॉल से · न्यूनतम 2")}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {streetCatalog.map((it) => (
          <div
            key={it.id}
            className="soft-edge-shadow hover-lift flex gap-3 rounded-[26px] bg-cream/85 p-3 transition-all"
          >
            <img
              src={img(it.imageKey)}
              alt={it.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-22 w-22 shrink-0 rounded-[20px] bg-card object-cover shadow-soft"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center gap-1.5">
                <VegDot veg />
                <p className="editorial-italic line-clamp-2 text-[12.5px] font-black leading-[1.22] text-foreground">
                  {lang === "hi" ? it.hindi : it.name}
                </p>
              </div>
              <p className="mt-0.5 text-[11px] font-semibold text-foreground/60">
                {lang === "hi" ? it.unitHindi : it.unit} · {t("min", "न्यूनतम")} {it.minQty}
              </p>
              <div className="mt-1">
                <SlotBadge id={it.id} />
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <span className="text-[15px] font-black text-coral tabular-nums">
                  {rupees(it.price)}
                </span>
                <div className="w-[84px] shrink-0">
                  <QtyButton
                    size="sm"
                    section="food"
                    item={{
                      id: it.id,
                      name: it.name,
                      hindi: it.hindi,
                      price: it.price,
                      mrp: null,
                      unit: it.unit,
                      imageKey: it.imageKey,
                      kind: "street",
                      minQty: it.minQty,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function FamousStallsSection() {
  const { t, lang } = useApp();
  const { stallCatalog } = useCms();

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="section-title">{t("Famous Banda Stalls", "बांदा के मशहूर स्टॉल")}</h2>
        <span className="text-xs font-medium text-muted-foreground">
          {t("Tap a stall to open its full menu", "पूरा मेन्यू देखने के लिए टैप करें")}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stallCatalog.map((s) => (
          <Link
            key={s.id}
            to="/stalls/$stallId"
            params={{ stallId: s.id }}
            className="soft-edge-shadow hover-lift group flex gap-3 rounded-[26px] bg-peach/60 p-3 transition-all"
          >
            <img
              src={img(s.imageKey)}
              alt={s.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-22 w-22 shrink-0 rounded-[20px] bg-card object-cover shadow-soft"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="editorial-italic line-clamp-2 text-[12.5px] font-black leading-[1.22] text-foreground">
                {lang === "hi" ? s.nameHindi : s.name}
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-foreground/65">
                {lang === "hi" ? s.vendorHindi : s.vendor}
              </p>
              <p className="mt-1 flex items-center gap-1 truncate text-xs font-medium text-foreground/60">
                <MapPin className="h-3 w-3 shrink-0 text-coral" />
                {lang === "hi" ? s.locationHindi : s.location}
              </p>
              <p className="mt-auto pt-2 text-[11.5px] font-black text-primary tabular-nums">
                {s.rating} ★ · {s.eta} · {t("View menu", "मेन्यू देखें")} →
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Store99View({
  initialFilter = "both",
  showNav = true,
}: {
  initialFilter?: "both" | "bites" | "stalls";
  showNav?: boolean;
}) {
  if (showNav && initialFilter === "both") {
    return <FoodHubView initialCategory="99store" />;
  }
  return <FoodHubView initialCategory={initialFilter === "stalls" ? "chaat" : "99store"} />;
}

export function StallDetailView({ stallId }: { stallId: string }) {
  const { t, lang } = useApp();
  const { cms, stallCatalog, streetCatalog } = useCms();
  const stall = stallCatalog.find((x) => x.id === stallId);

  if (!stall) {
    return (
      <div className="crisp-panel p-8 text-center">
        <p className="text-sm font-bold">{t("Stall not found", "स्टॉल नहीं मिला")}</p>
        <Link
          to="/food"
          search={{ tab: "all" }}
          className="mt-3 inline-block text-xs font-bold text-primary underline"
        >
          {t("Back to Food", "फूड पर वापस जाएं")}
        </Link>
      </div>
    );
  }

  const menu =
    stallMenus[stall.id] ??
    streetCatalog.slice(0, 3).map((x) => ({ itemId: x.id, price: x.price }));

  return (
    <div className="animate-tab-in space-y-4">
      <Link
        to="/food"
        search={{ tab: "all" }}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("Back to Food", "फूड पर वापस")}
      </Link>

      <div className="crisp-panel overflow-hidden">
        <div className="grid sm:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col justify-center p-5">
            <h1 className="text-xl font-extrabold tracking-tight">
              {lang === "hi" ? stall.nameHindi : stall.name}
            </h1>
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {lang === "hi" ? stall.vendorHindi : stall.vendor} ·{" "}
              {lang === "hi" ? stall.locationHindi : stall.location}
            </p>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted-foreground">
              <span className="font-bold text-primary tabular-nums">{stall.rating} ★</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Bike className="h-3.5 w-3.5" /> {stall.eta}
              </span>
              <span>·</span>
              <span>
                +{rupees(cms.fees.stallPickupExtra)} {t("stall pickup", "खास स्टॉल पिकअप")}
              </span>
            </p>
          </div>
          <img
            src={img(stall.imageKey)}
            alt={stall.name}
            referrerPolicy="no-referrer"
            className="h-44 w-full object-cover sm:h-full"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {menu.map((m) => {
          const it = streetCatalog.find((x) => x.id === m.itemId);
          if (!it) return null;
          const price = m.price ?? it.price;
          return (
            <div
              key={m.itemId}
              className="soft-edge-shadow hover-lift flex gap-3 rounded-[26px] bg-cream/85 p-3 transition-all"
            >
              <img
                src={img(it.imageKey)}
                alt={it.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-20 w-20 shrink-0 rounded-[18px] bg-card object-cover shadow-soft"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="editorial-italic line-clamp-2 text-[12.5px] font-black leading-[1.22]">
                  {lang === "hi" ? it.hindi : it.name}
                </p>
                <p className="text-[11px] font-medium text-foreground/60">
                  {lang === "hi" ? it.unitHindi : it.unit} · {t("min", "न्यूनतम")} {it.minQty}
                </p>
                <div className="mt-1">
                  <SlotBadge id={`${stall.id}:${it.id}`} />
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <span className="text-[14.5px] font-black text-coral tabular-nums">
                    {rupees(price)}
                  </span>
                  <div className="w-[84px] shrink-0">
                    <QtyButton
                      size="sm"
                      section="food"
                      item={{
                        id: `${stall.id}:${it.id}`,
                        name: `${it.name} — ${stall.vendor}`,
                        hindi: it.hindi,
                        price,
                        mrp: null,
                        unit: it.unit,
                        imageKey: it.imageKey,
                        kind: "street",
                        minQty: it.minQty,
                        stallId: stall.id,
                        stallName: stall.vendor,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RestaurantsView({ showNav = true }: { showNav?: boolean }) {
  if (showNav) {
    return <FoodHubView initialCategory="meals" />;
  }
  return <FoodHubView initialCategory="all" />;
}

export function RestaurantDetailView({ restaurantId }: { restaurantId: string }) {
  const { t, lang } = useApp();
  const { restaurantCatalog } = useCms();
  const [vegOnly, setVegOnly] = useState(false);
  const rest = restaurantCatalog.find((r) => r.id === restaurantId);

  if (!rest) {
    return (
      <div className="crisp-panel p-8 text-center">
        <p className="text-sm font-bold">{t("Restaurant not found", "रेस्टोरेंट नहीं मिला")}</p>
        <Link
          to="/food"
          search={{ tab: "all" }}
          className="mt-3 inline-block text-xs font-bold text-primary underline"
        >
          {t("Back to Food", "फूड पर वापस जाएं")}
        </Link>
      </div>
    );
  }

  const dishes = vegOnly ? rest.menu.filter((d) => d.veg) : rest.menu;

  return (
    <div className="animate-tab-in space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/food"
          search={{ tab: "all" }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("All Food", "सभी फूड")}
        </Link>

        <button
          type="button"
          onClick={() => setVegOnly((v) => !v)}
          className={`press inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
            vegOnly
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          <Leaf className="h-3.5 w-3.5" />
          {t("Veg only", "केवल वेज")}
        </button>
      </div>

      <div className="crisp-panel overflow-hidden">
        <div className="grid sm:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col justify-center p-5">
            <h1 className="text-xl font-extrabold tracking-tight">
              {lang === "hi" ? rest.nameHindi : rest.name}
            </h1>
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {lang === "hi" ? rest.cuisineHindi : rest.cuisine}
              {rest.pureVeg ? ` · ${t("Pure Veg", "शुद्ध शाकाहारी")}` : ""}
            </p>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted-foreground">
              <span className="font-bold text-primary tabular-nums">{rest.rating} ★</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {lang === "hi" ? rest.locationHindi : rest.location}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Bike className="h-3.5 w-3.5" /> {rest.eta}
              </span>
            </p>
          </div>
          <img
            src={img(rest.imageKey)}
            alt={rest.name}
            referrerPolicy="no-referrer"
            className="h-44 w-full object-cover sm:h-full"
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {dishes.map((dish) => (
          <div
            key={dish.id}
            className="soft-edge-shadow flex gap-3 rounded-[26px] bg-cream/70 p-3.5"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <VegDot veg={dish.veg} />
                {dish.bestseller && (
                  <span className="rounded-full bg-obsidian px-2 py-0.5 text-[9.5px] font-black text-amber">
                    {t("Bestseller", "बेस्टसेलर")}
                  </span>
                )}
              </div>
              <h2 className="editorial-italic line-clamp-2 text-[12.5px] font-black leading-[1.22]">
                {lang === "hi" ? dish.hindi : dish.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[14.5px] font-black text-coral tabular-nums">
                  {rupees(dish.price)}
                </p>
                <SlotBadge id={`${rest.id}:${dish.id}`} />
              </div>
              <p className="line-clamp-2 text-xs text-muted-foreground">{dish.desc}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end justify-between gap-2">
              <img
                src={img(dish.imageKey)}
                alt={dish.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-20 w-24 rounded-[18px] bg-card object-cover shadow-soft"
              />
              <div className="w-24">
                <QtyButton
                  size="sm"
                  section="food"
                  item={{
                    id: `${rest.id}:${dish.id}`,
                    name: `${dish.name} — ${rest.name}`,
                    hindi: dish.hindi,
                    price: dish.price,
                    mrp: null,
                    unit: "1 serving",
                    imageKey: dish.imageKey,
                    kind: "restaurant",
                    minQty: 1,
                    restaurantId: rest.id,
                    restaurantName: rest.name,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
