import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Bike, MapPin, Search, X } from "lucide-react";
import { categoriesQuery, productsQuery } from "@/lib/queries";
import { ProductCard } from "@/components/app/product-card";
import { LooseGroceryCard } from "@/components/app/loose-card";
import { useApp, rupees } from "@/lib/app-store";
import { useCms } from "@/lib/cms-store";
import { shopMenus } from "@/lib/local-data";
import { img } from "@/lib/images";
import { QtyButton } from "@/components/app/qty-button";
import { FloatingFoodIcons } from "@/components/app/floating-food-icons";

type GroceryKindFilter = "all" | "loose" | "packaged";

export function MarketSubNav({
  active,
}: {
  active: "morning-goods" | "morning-milk" | "grocery" | "shops";
}) {
  const { t } = useApp();
  const pills = [
    {
      id: "morning-goods" as const,
      to: "/morning-goods" as const,
      label: t("MorningGoods", "मॉर्निंग गुड्स"),
      imageKey: "morning-sabzi-basket",
    },
    {
      id: "morning-milk" as const,
      to: "/morning-milk" as const,
      label: t("MorningMilk", "मॉर्निंग मिल्क"),
      imageKey: "morning-milk-bottle",
    },
    {
      id: "grocery" as const,
      to: "/grocery" as const,
      label: t("Grocery", "किराना"),
      imageKey: "grocery-atta",
    },
    {
      id: "shops" as const,
      to: "/shops" as const,
      label: t("Shops", "दुकानें"),
      imageKey: "shop-sweets",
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
            className={`press group flex shrink-0 items-center gap-2 rounded-2xl border p-1.5 pr-3.5 transition-all duration-200 ${
              isActive
                ? p.id === "morning-milk"
                  ? "border-amber bg-amber text-amber-foreground shadow-[var(--shadow-amber)]"
                  : "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-float)]"
                : "border-border bg-card text-foreground shadow-card hover:border-primary/40"
            }`}
          >
            <span
              className={`h-9 w-9 overflow-hidden rounded-xl transition-transform duration-300 ${
                isActive ? "scale-105 bg-primary-foreground/20" : "bg-muted group-hover:scale-105"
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

export function GroceryView({ showNav = true }: { showNav?: boolean }) {
  const { t, lang } = useApp();
  const { looseCatalog } = useCms();
  const { data: categories = [] } = useQuery(categoriesQuery());
  const { data: products = [], isLoading, isError, refetch } = useQuery(productsQuery());
  const [cat, setCat] = useState<string>("all");
  const [searchText, setSearchText] = useState<string>("");
  const [kindFilter, setKindFilter] = useState<GroceryKindFilter>("all");

  const qLower = searchText.trim().toLowerCase();
  const matchingLoose =
    kindFilter === "packaged"
      ? []
      : looseCatalog.filter((l) => {
          const catOk = cat === "all" || l.category === cat;
          const qOk =
            !qLower ||
            l.name.toLowerCase().includes(qLower) ||
            l.hindi.toLowerCase().includes(qLower);
          return catOk && qOk;
        });

  const matchingPackaged =
    kindFilter === "loose"
      ? []
      : products.filter((p) => {
          const catOk = cat === "all" || p.category_slug === cat;
          const qOk =
            !qLower ||
            p.name.toLowerCase().includes(qLower) ||
            (p.hindi ?? "").toLowerCase().includes(qLower);
          return catOk && qOk;
        });

  return (
    <div className="animate-tab-in space-y-3.5">
      {showNav && <MarketSubNav active="grocery" />}

      {/* Editorial Fresh Mint Grocery Hero */}
      <div className="hero-sheen soft-edge-shadow relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] bg-mint">
        <FloatingFoodIcons variant="grocery" />
        <div className="relative z-10 flex flex-col justify-center p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1 rounded-full bg-obsidian px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber shadow-soft">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-primary" />
            {t("Below MRP · 15m", "MRP से कम · 15m")}
          </span>
          <h1 className="editorial-italic mt-2.5 text-[24px] font-black leading-[1.02] tracking-tight text-foreground sm:text-3xl">
            {t("Grocery & 1g+", "किराना और 1g+")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-foreground/70 sm:text-xs">
            {t("Pick 500g, 1kg or custom weight", "500g, 1kg या मनचाहा वज़न")}
          </p>
        </div>
        <div className="relative h-32 overflow-hidden p-2.5 sm:h-44 sm:p-3">
          <img
            src={img("banner-market-fresh")}
            alt="Fresh Loose Staples"
            referrerPolicy="no-referrer"
            className="h-full w-full rounded-[22px] object-cover shadow-[var(--shadow-lift)]"
          />
        </div>
      </div>

      {/* Slim Filter & Desktop Search Row */}
      <div className="flex items-center gap-2">
        <div className="relative hidden flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={t(
              "Search atta, arhar dal, mustard oil, ghee, spices…",
              "खोजें: आटा, अरहर दाल, सरसों तेल, देसी घी, मसाले…",
            )}
            className="h-10 w-full rounded-full border border-border/70 bg-card pl-10 pr-9 text-sm font-medium outline-none transition-colors focus:border-primary"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText("")}
              aria-label="Clear search"
              className="press absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex w-full shrink-0 gap-1 rounded-full border border-border/70 bg-muted/65 p-1 sm:w-auto">
          {(
            [
              { id: "all" as GroceryKindFilter, label: t("All", "सभी") },
              { id: "loose" as GroceryKindFilter, label: t("Loose 1g+", "खुला 1g+") },
              { id: "packaged" as GroceryKindFilter, label: t("Packaged", "पैक्ड") },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setKindFilter(f.id)}
              className={`press flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-extrabold transition-all sm:flex-initial ${
                kindFilter === f.id
                  ? "bg-obsidian text-obsidian-foreground shadow-soft"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCat("all")}
          className={`press shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
            cat === "all"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          }`}
        >
          {t("All", "सभी")}
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.slug)}
            className={`press shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
              cat === c.slug
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {lang === "hi" && c.hindi ? c.hindi : c.name}
          </button>
        ))}
      </div>

      {/* Loose Grocery Grid */}
      {matchingLoose.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="section-title">{t("Loose Staples", "खुला राशन")}</h2>
            <span className="text-xs font-semibold text-muted-foreground tabular-nums">
              {matchingLoose.length} {t("items", "आइटम")} · {t("Default 500g / 1kg", "500g / 1kg")}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {matchingLoose.map((item) => (
              <LooseGroceryCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* Packaged Grocery Grid */}
      {kindFilter !== "loose" &&
        (isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-56 rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="soft-edge-shadow flex flex-col items-center gap-3 rounded-[28px] bg-cream/85 p-6 text-center">
            <p className="text-sm font-bold">
              {t(
                "Packaged grocery is taking longer than usual.",
                "पैक्ड किराना लोड होने में समय लग रहा है।",
              )}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="press rounded-full bg-primary px-5 py-2 text-xs font-bold text-primary-foreground"
            >
              {t("Try again", "फिर कोशिश करें")}
            </button>
          </div>
        ) : matchingPackaged.length > 0 ? (
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="section-title">{t("Packaged Essentials", "पैक्ड सामान")}</h2>
              <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                {matchingPackaged.length} {t("items", "आइटम")} · {t("Below MRP", "MRP से कम")}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {matchingPackaged.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ) : matchingLoose.length === 0 ? (
          <div className="soft-edge-shadow rounded-[28px] bg-cream/85 p-8 text-center text-sm text-muted-foreground">
            {t("No matching grocery items found.", "खोज के अनुसार कोई किराना उपलब्ध नहीं है।")}
          </div>
        ) : null)}

      {kindFilter === "loose" && matchingLoose.length === 0 && (
        <div className="soft-edge-shadow rounded-[28px] bg-cream/85 p-8 text-center text-sm text-muted-foreground">
          {t(
            "No matching loose staples in this category.",
            "इस कैटेगरी में कोई खुला राशन नहीं मिला।",
          )}
        </div>
      )}
    </div>
  );
}

export function ShopsView({ showNav = true }: { showNav?: boolean }) {
  const { t, lang } = useApp();
  const { shopCatalog } = useCms();

  return (
    <div className="animate-tab-in space-y-3.5">
      {showNav && <MarketSubNav active="shops" />}

      <div className="hero-sheen soft-edge-shadow relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] bg-peach">
        <FloatingFoodIcons variant="grocery" />
        <div className="relative z-10 flex flex-col justify-center p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1 rounded-full bg-obsidian px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber shadow-soft">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-primary" />
            {t("One flat fee", "एक ही डिलीवरी शुल्क")}
          </span>
          <h1 className="editorial-italic mt-2.5 text-[24px] font-black leading-[1.02] tracking-tight text-foreground sm:text-3xl">
            {t("Local Shops", "लोकल दुकानें")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-foreground/70 sm:text-xs">
            {t("Mithai, books, cosmetics & more", "मिठाई, किताबें, कॉस्मेटिक्स व अन्य")}
          </p>
        </div>
        <div className="relative h-32 overflow-hidden p-2.5 sm:h-44 sm:p-3">
          <img
            src={img("banner-local-shops")}
            alt="Banda Local Shops"
            referrerPolicy="no-referrer"
            className="animate-float h-full w-full rounded-[22px] object-cover shadow-[var(--shadow-lift)]"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shopCatalog.map((s) => (
          <Link
            key={s.id}
            to="/shops/$shopId"
            params={{ shopId: s.id }}
            className="soft-edge-shadow hover-lift group overflow-hidden rounded-[28px] bg-cream/75 p-2.5 transition-all"
          >
            <div className="aspect-[16/9] overflow-hidden rounded-[22px] bg-card shadow-soft">
              <img
                src={img(s.imageKey)}
                alt={s.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="img-zoom h-full w-full object-cover"
              />
            </div>
            <div className="px-1.5 pb-1 pt-3">
              <h2 className="editorial-italic text-[15px] font-black tracking-tight text-foreground">
                {lang === "hi" ? s.nameHindi : s.name}
              </h2>
              <p className="mt-0.5 line-clamp-1 text-xs font-medium text-foreground/65">
                {lang === "hi" ? s.tagsHindi : s.tags}
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-foreground/10 pt-2 text-xs">
                <span className="flex items-center gap-1 text-foreground/65">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-coral" />
                  <span className="truncate">{lang === "hi" ? s.locationHindi : s.location}</span>
                </span>
                <span className="shrink-0 font-black text-primary tabular-nums">
                  {s.rating} ★ · {s.eta} {t("min", "मिनट")}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ShopDetailView({ shopId }: { shopId: string }) {
  const { t, lang } = useApp();
  const { shopCatalog } = useCms();
  const shop = shopCatalog.find((x) => x.id === shopId);

  if (!shop) {
    return (
      <div className="soft-edge-shadow rounded-[28px] bg-cream/85 p-8 text-center">
        <p className="text-sm font-bold">{t("Shop not found", "दुकान नहीं मिली")}</p>
        <Link
          to="/shops"
          className="mt-3 inline-block rounded-full bg-obsidian px-4 py-2 text-xs font-bold text-white"
        >
          {t("Back to Local Shops", "लोकल दुकानों पर वापस जाएं")}
        </Link>
      </div>
    );
  }

  const menu = shopMenus[shop.id] ?? [];

  return (
    <div className="animate-tab-in space-y-4">
      <Link
        to="/shops"
        className="press inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-xs font-extrabold text-foreground shadow-soft ring-1 ring-border/70 hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("All Local Shops", "सभी लोकल दुकानें")}
      </Link>

      <div className="hero-sheen soft-edge-shadow overflow-hidden rounded-[30px] bg-cream">
        <div className="grid sm:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col justify-center p-5">
            <span className="badge-shine inline-flex w-fit items-center gap-1 rounded-full bg-obsidian px-2.5 py-0.5 text-[9.5px] font-black uppercase text-amber">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-primary" />
              {shop.rating} ★ · {shop.eta} {t("min", "मिनट")}
            </span>
            <h1 className="editorial-italic mt-2.5 text-2xl font-black tracking-tight text-foreground">
              {lang === "hi" ? shop.nameHindi : shop.name}
            </h1>
            <p className="mt-1 text-xs font-semibold text-foreground/65">
              {lang === "hi" ? shop.tagsHindi : shop.tags}
            </p>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-foreground/75">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-coral" />
                {lang === "hi" ? shop.locationHindi : shop.location}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-primary">
                <Bike className="h-3.5 w-3.5" />
                {shop.eta} {t("min", "मिनट")}
              </span>
            </p>
          </div>
          <div className="p-2.5 sm:p-3">
            <img
              src={img(shop.imageKey)}
              alt={shop.name}
              referrerPolicy="no-referrer"
              className="h-40 w-full rounded-[22px] object-cover shadow-soft sm:h-full"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {menu.map((m) => (
          <div
            key={m.id}
            className="soft-edge-shadow hover-lift flex gap-3 rounded-[26px] bg-card p-3 transition-all"
          >
            <img
              src={img(m.imageKey)}
              alt={m.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-20 w-20 shrink-0 rounded-[18px] bg-muted/50 object-cover shadow-soft"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="editorial-italic line-clamp-2 text-[12px] font-black leading-[1.22]">
                {lang === "hi" ? m.hindi : m.name}
              </p>
              <p className="text-[11px] font-medium text-muted-foreground">
                {lang === "hi" ? m.unitHindi : m.unit}
              </p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <div className="leading-none">
                  <span className="text-[14.5px] font-black text-coral tabular-nums">
                    {rupees(m.price)}
                  </span>
                  {m.mrp ? (
                    <span className="ml-1 text-[10.5px] text-muted-foreground line-through tabular-nums">
                      {rupees(m.mrp)}
                    </span>
                  ) : null}
                </div>
                <div className="w-[82px] shrink-0">
                  <QtyButton
                    size="sm"
                    section="market"
                    item={{
                      id: m.id,
                      name: m.name,
                      hindi: m.hindi,
                      price: m.price,
                      mrp: m.mrp ?? null,
                      unit: m.unit,
                      imageKey: m.imageKey,
                      kind: "grocery",
                      shopId: shop.id,
                      shopName: shop.name,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
