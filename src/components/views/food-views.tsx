import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bike, Leaf, MapPin, Star } from "lucide-react";
import { useApp, rupees } from "@/lib/app-store";
import { useCms } from "@/lib/cms-store";
import { stallMenus } from "@/lib/local-data";
import { img } from "@/lib/images";
import { QtyButton } from "@/components/app/qty-button";
import { FloatingFoodIcons } from "@/components/app/floating-food-icons";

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

export function FoodSubNav({ active }: { active: "all" | "99store" | "restaurants" }) {
  const { t } = useApp();
  const pills = [
    {
      id: "all" as const,
      to: "/food" as const,
      label: t("All Food", "सभी"),
      imageKey: "restaurant-zaika",
      search: { tab: "all" as const },
    },
    {
      id: "99store" as const,
      to: "/99-store" as const,
      label: t("99 Store", "99 स्टोर"),
      imageKey: "street-samosa",
    },
    {
      id: "restaurants" as const,
      to: "/restaurants" as const,
      label: t("Meals", "रेस्टोरेंट"),
      imageKey: "restaurant-anand",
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
            {...(p.search ? { search: p.search } : {})}
            className={`press group flex shrink-0 items-center gap-2 rounded-2xl border p-1.5 pr-3.5 transition-all duration-200 ${
              isActive
                ? p.id === "99store"
                  ? "border-amber bg-amber text-amber-foreground shadow-[var(--shadow-amber)]"
                  : "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-float)]"
                : "border-border bg-card text-foreground shadow-card hover:border-primary/40"
            }`}
          >
            <span
              className={`h-9 w-9 overflow-hidden rounded-xl transition-transform duration-300 ${
                isActive ? "scale-105 bg-card/30" : "bg-muted group-hover:scale-105"
              }`}
            >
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
                <p className="editorial-italic truncate text-[14.5px] font-black leading-tight text-foreground">
                  {lang === "hi" ? it.hindi : it.name}
                </p>
              </div>
              <p className="mt-0.5 text-[11px] font-semibold text-foreground/60">
                {lang === "hi" ? it.unitHindi : it.unit} · {t("min", "न्यूनतम")} {it.minQty}
              </p>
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
              <p className="editorial-italic truncate text-[14.5px] font-black leading-tight text-foreground">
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
  const { t } = useApp();
  const [filter, setFilter] = useState<"both" | "bites" | "stalls">(initialFilter);

  return (
    <div className="animate-tab-in space-y-3.5">
      {showNav && <FoodSubNav active="99store" />}

      <div className="obsidian-panel hero-sheen relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] shadow-[var(--shadow-lift)]">
        <FloatingFoodIcons variant="street" />
        <span className="pointer-events-none absolute -left-8 -top-10 h-32 w-32 rounded-full bg-amber/20 blur-2xl" />
        <div className="relative z-10 flex flex-col justify-center p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1 rounded-full bg-amber px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber-foreground shadow-soft">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-primary" />
            {t("Under ₹99", "₹99 से कम")}
          </span>
          <h1 className="editorial-italic mt-2.5 text-[24px] font-black leading-[1.02] tracking-tight text-obsidian-foreground sm:text-3xl">
            {t("99 Store", "99 स्टोर")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-obsidian-foreground/75 sm:text-xs">
            {t("Golgappe ₹15 · Samosa ₹25 · Tikki ₹40", "गोलगप्पे ₹15 · समोसा ₹25 · टिक्की ₹40")}
          </p>
        </div>
        <div className="relative h-32 overflow-hidden p-2.5 sm:h-44 sm:p-3">
          <img
            src={img("banner-99-store")}
            alt="99 Store Street Food"
            referrerPolicy="no-referrer"
            className="h-full w-full rounded-[22px] object-cover shadow-[var(--shadow-lift)]"
          />
        </div>
      </div>

      {/* Crisp Rounded-Full Segmented Filter */}
      <div className="inline-flex w-full max-w-sm gap-1 rounded-full border border-border/70 bg-muted/65 p-1">
        {(
          [
            { id: "both", label: t("All 99 Store", "सभी") },
            { id: "bites", label: t("Quick Bites", "क्विक बाइट्स") },
            { id: "stalls", label: t("Famous Stalls", "मशहूर स्टॉल") },
          ] as const
        ).map((sub) => (
          <button
            key={sub.id}
            type="button"
            onClick={() => setFilter(sub.id)}
            className={`press flex-1 whitespace-nowrap rounded-full py-1.5 text-xs font-extrabold transition-all ${
              filter === sub.id
                ? "bg-obsidian text-obsidian-foreground shadow-soft"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {sub.label}
          </button>
        ))}
      </div>

      {(filter === "both" || filter === "bites") && <QuickBitesSection />}
      {(filter === "both" || filter === "stalls") && <FamousStallsSection />}
    </div>
  );
}

export function StallDetailView({ stallId }: { stallId: string }) {
  const { t, lang } = useApp();
  const { cms, stallCatalog, streetCatalog } = useCms();
  const stall = stallCatalog.find((x) => x.id === stallId);

  if (!stall) {
    return (
      <div className="crisp-panel p-8 text-center">
        <p className="text-sm font-bold">{t("Stall not found", "स्टॉल नहीं मिला")}</p>
        <Link to="/99-store" className="mt-3 inline-block text-xs font-bold text-primary underline">
          {t("Back to 99 Store", "99 स्टोर पर वापस जाएं")}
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
        to="/99-store"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("Back to 99 Store", "99 स्टोर पर वापस")}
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
                <p className="editorial-italic text-[14px] font-black leading-tight">
                  {lang === "hi" ? it.hindi : it.name}
                </p>
                <p className="text-[11px] font-medium text-foreground/60">
                  {lang === "hi" ? it.unitHindi : it.unit} · {t("min", "न्यूनतम")} {it.minQty}
                </p>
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
  const { t, lang } = useApp();
  const { restaurantCatalog } = useCms();
  const [vegOnly, setVegOnly] = useState(false);

  const visibleRestaurants = vegOnly
    ? restaurantCatalog.filter((r) => r.pureVeg)
    : restaurantCatalog;

  return (
    <div className="animate-tab-in space-y-5">
      {showNav && <FoodSubNav active="restaurants" />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            {t("Restaurants & Family Kitchens", "रेस्टोरेंट और फैमिली किचन")}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-muted-foreground sm:text-sm">
            {t(
              "Thalis, biryani, North Indian and Chinese freshly packed in Banda.",
              "थाली, बिरयानी, नॉर्थ इंडियन और चाइनीज़ ताज़ा पैकिंग के साथ।",
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setVegOnly((v) => !v)}
          className={`press inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
            vegOnly
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          <Leaf className="h-3.5 w-3.5" />
          {t("Pure Veg", "शुद्ध शाकाहारी")}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {visibleRestaurants.map((rest) => {
          const dishes = vegOnly ? rest.menu.filter((d) => d.veg) : rest.menu;
          return (
            <div
              key={rest.id}
              className="soft-edge-shadow flex flex-col overflow-hidden rounded-[28px] bg-card"
            >
              <Link
                to="/restaurants/$restaurantId"
                params={{ restaurantId: rest.id }}
                className="group relative block"
              >
                <div className="aspect-[16/8] overflow-hidden bg-muted/50">
                  <img
                    src={img(rest.imageKey)}
                    alt={rest.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="img-zoom h-full w-full object-cover"
                  />
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3.5 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="editorial-italic truncate text-base font-black leading-tight">
                      {lang === "hi" ? rest.nameHindi : rest.name}
                    </h2>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded bg-primary px-1.5 py-0.5 text-xs font-extrabold text-primary-foreground tabular-nums">
                      {rest.rating} <Star className="h-3 w-3 fill-current" />
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs opacity-90">
                    {lang === "hi" ? rest.cuisineHindi : rest.cuisine} · {rest.eta}
                    {rest.pureVeg ? ` · ${t("Pure Veg", "शुद्ध शाकाहारी")}` : ""}
                  </p>
                </div>
              </Link>

              <div className="divide-y divide-border px-3.5">
                {dishes.slice(0, 2).map((dish) => (
                  <div key={dish.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <VegDot veg={dish.veg} />
                        <p className="truncate text-sm font-bold">
                          {lang === "hi" ? dish.hindi : dish.name}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs font-extrabold text-foreground tabular-nums">
                        {rupees(dish.price)}
                      </p>
                    </div>
                    <div className="w-[74px] shrink-0">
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
                className="mt-auto block border-t border-border bg-muted/40 py-2.5 text-center text-xs font-bold text-primary transition-colors hover:bg-primary-soft/50"
              >
                {t(
                  `Full menu (${dishes.length} dishes)`,
                  `पूरा मेन्यू देखें (${dishes.length} डिश)`,
                )}{" "}
                →
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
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
          to="/restaurants"
          className="mt-3 inline-block text-xs font-bold text-primary underline"
        >
          {t("Back to Restaurants", "रेस्टोरेंट पर वापस जाएं")}
        </Link>
      </div>
    );
  }

  const dishes = vegOnly ? rest.menu.filter((d) => d.veg) : rest.menu;

  return (
    <div className="animate-tab-in space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/restaurants"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("All Restaurants", "सभी रेस्टोरेंट")}
        </Link>

        <button
          type="button"
          onClick={() => setVegOnly((v) => !v)}
          className={`press inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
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
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs">
                <VegDot veg={dish.veg} />
                {dish.bestseller && (
                  <span className="rounded-full bg-obsidian px-2 py-0.5 text-[9.5px] font-black text-amber">
                    {t("Bestseller", "बेस्टसेलर")}
                  </span>
                )}
              </div>
              <h2 className="editorial-italic mt-1.5 text-[14.5px] font-black">
                {lang === "hi" ? dish.hindi : dish.name}
              </h2>
              <p className="mt-0.5 text-[14.5px] font-black text-coral tabular-nums">
                {rupees(dish.price)}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{dish.desc}</p>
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
