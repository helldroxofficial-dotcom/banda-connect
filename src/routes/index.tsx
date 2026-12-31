import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Heart, PlusCircle, Sparkles, Store } from "lucide-react";
import { toast } from "sonner";
import { productsQuery } from "@/lib/queries";
import { ProductCard } from "@/components/app/product-card";
import { LooseGroceryCard } from "@/components/app/loose-card";
import { MorningProductCard } from "@/components/app/morning-card";
import { SwipeCardDeck, type SwipeDeckCard } from "@/components/app/swipe-card-deck";
import {
  BackToTopPill,
  MiniCollageCard,
  RecentlyViewedCard,
  SeeAllPill,
  VisualCategoryGrid,
} from "@/components/app/blinkit-ui";
import {
  AutoSlidingPromoPills,
  CountdownPartyHero,
  FeaturedThisWeekRow,
  HousefullSaleBanner,
} from "@/components/app/blinkit-home-sections";
import { ProductDetailSheet, type DetailModalItem } from "@/components/app/product-detail-sheet";
import { useApp, rupees } from "@/lib/app-store";
import { useCms } from "@/lib/cms-store";
import { img } from "@/lib/images";
import { morningGoodsItems, morningMilkItems } from "@/lib/morning-data";
import {
  formatViewedAgo,
  useRecentlyViewed,
  useWishlist,
  type SavedVisualItem,
} from "@/lib/visual-state";
import { PWAInstallButton } from "@/components/app/pwa-install-button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BandaGo — MorningMilk, Fresh Goods & Grocery in Banda" },
      {
        name: "description",
        content:
          "Order fresh MorningMilk dairy, MorningGoods veggies, salads & juices, groceries in 15 mins, and trusted local workers in Banda.",
      },
      { property: "og:title", content: "BandaGo — Hyper-Local Super App for Banda" },
      {
        property: "og:description",
        content:
          "MorningMilk dairy subscriptions, MorningGoods fresh produce, 15-min groceries & local services across Banda, UP.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

function toDetailItem(saved: SavedVisualItem): DetailModalItem {
  return {
    id: saved.id,
    name: saved.name,
    hindi: saved.hindi ?? null,
    price: saved.price,
    mrp: saved.mrp ?? null,
    unit: saved.unit,
    imageKey: saved.imageKey,
    ...(typeof saved.perKg === "number"
      ? { perKg: saved.perKg, isLoosePrimary: true, canBuyLoose: true }
      : {}),
    section: saved.section ?? "market",
    kind: saved.kind ?? "grocery",
  };
}

function Home() {
  const { t, area, lang, market } = useApp();
  const { cms, looseCatalog } = useCms();
  const { data: products = [] } = useQuery(productsQuery());
  const wishlist = useWishlist();
  const recent = useRecentlyViewed();
  const [sheetItem, setSheetItem] = useState<DetailModalItem | null>(null);

  const hs = cms.homeSections;
  const announcement = lang === "hi" ? cms.hero.announcementHi : cms.hero.announcementEn;

  const milkHero = morningMilkItems[0];
  const saladHero = morningGoodsItems[1];
  const juiceHero = morningGoodsItems[2];

  const addQuick = (qi: (typeof morningMilkItems)[number]) => {
    market.add({
      id: qi.id,
      name: qi.name,
      hindi: qi.hindi,
      price: qi.price,
      mrp: qi.mrp,
      unit: qi.unit,
      imageKey: qi.imageKey,
      kind: "grocery",
    });
    toast.success(t(`${qi.name} added to bag`, `${qi.hindi} बैग में जोड़ा गया`));
  };

  const editorialCards: SwipeDeckCard[] = [
    {
      id: "ed-milk",
      to: "/morning-milk",
      badge: t("8 AM Daily", "8 AM रोज़"),
      title: t("Fresh\nMilk", "ताज़ा\nदूध"),
      subtitle: milkHero ? `About ${milkHero.unit}` : "About 500 ml",
      price: milkHero ? `${rupees(milkHero.price)} · 8 AM` : "₹34 · 8 AM",
      imageKey: "morning-milk-bottle",
      bg: "bg-cream",
      btnBg: "bg-coral text-white",
      ...(milkHero ? { onQuickAdd: () => addQuick(milkHero) } : {}),
    },
    {
      id: "ed-goods",
      to: "/morning-goods",
      badge: t("Fresh Cut", "ताज़ा कट"),
      title: t("Hand\nSalad", "ताज़ा\nसलाद"),
      subtitle: saladHero ? `About ${saladHero.unit}` : "About 350 g",
      price: saladHero ? rupees(saladHero.price) : "₹69",
      imageKey: "morning-salad-box",
      bg: "bg-peach",
      btnBg: "bg-primary text-primary-foreground",
      ...(saladHero ? { onQuickAdd: () => addQuick(saladHero) } : {}),
    },
    {
      id: "ed-juice",
      to: "/morning-goods",
      badge: t("Cold Press", "कोल्ड प्रेस"),
      title: t("Cold\nJuices", "फ्रेश\nजूस"),
      subtitle: juiceHero ? `About ${juiceHero.unit}` : "About 300 ml",
      price: juiceHero ? rupees(juiceHero.price) : "₹59",
      imageKey: "morning-fresh-juice",
      bg: "bg-mint",
      btnBg: "bg-coral text-white",
      ...(juiceHero ? { onQuickAdd: () => addQuick(juiceHero) } : {}),
    },
    {
      id: "ed-99",
      to: "/99-store",
      badge: t("Under ₹99", "₹99 से कम"),
      title: t("99 Store\nBites", "99 स्टोर\nचाट"),
      subtitle: t("Golgappe · Samosa", "गोलगप्पे · समोसा"),
      price: t("From ₹15", "₹15 से"),
      imageKey: "street-golgappe",
      bg: "bg-amber-soft",
      btnBg: "bg-obsidian text-amber",
    },
  ];

  const spotlightItems = [
    {
      id: "sp-paneer",
      badge: t("New", "नया"),
      name: t("Malai Paneer", "मलाई पनीर"),
      meta: t("200g · 8 AM Fresh", "200g · सुबह 8 बजे"),
      price: 92,
      imageKey: "morning-malai-paneer",
      to: "/morning-milk" as const,
      item: morningMilkItems[3],
    },
    {
      id: "sp-fruit",
      badge: t("Hot", "हॉट"),
      name: t("Mixed Fruit Bowl", "मिक्स फ्रूट बाउल"),
      meta: t("Fresh cut daily", "रोज़ ताज़ा कटा हुआ"),
      price: 79,
      imageKey: "morning-fruit-bowl",
      to: "/morning-goods" as const,
      item: morningGoodsItems[0],
    },
    {
      id: "sp-golgappe",
      badge: t("₹99", "₹99"),
      name: t("Pani Puri Plate", "पानी पूरी प्लेट"),
      meta: t("Crispy street chaat", "क्रिस्पी चाट"),
      price: 15,
      imageKey: "street-golgappe",
      to: "/99-store" as const,
      item: undefined,
    },
  ];

  const storeOffers = [
    {
      to: "/morning-milk" as const,
      title: t("MorningMilk Dairy Store", "मॉर्निंग मिल्क डेयरी स्टोर"),
      imageKey: "morning-milk-bottle",
    },
    {
      to: "/morning-goods" as const,
      title: t("MorningGoods Fresh Market", "मॉर्निंग गुड्स फ्रेश मार्केट"),
      imageKey: "morning-sabzi-basket",
    },
    {
      to: "/99-store" as const,
      title: t("99 Store · Banda Street Bites", "99 स्टोर · बांदा चाट कॉर्नर"),
      imageKey: "banner-99-store",
    },
    {
      to: "/runner" as const,
      title: t("Task Runner & Porter Express", "टास्क रनर व पोर्टर एक्सप्रेस"),
      imageKey: "runner",
    },
  ];

  const groceryGrid = [
    {
      label: t("MorningMilk", "मॉर्निंग मिल्क"),
      imageKey: "morning-milk-bottle",
      to: "/morning-milk",
      tint: "amber" as const,
    },
    {
      label: t("Fruits & Juice", "फल व जूस"),
      imageKey: "morning-fresh-juice",
      to: "/morning-goods",
    },
    { label: t("Salads", "सलाद"), imageKey: "morning-salad-box", to: "/morning-goods" },
    {
      label: t("Sabzi Basket", "सब्ज़ी बास्केट"),
      imageKey: "morning-sabzi-basket",
      to: "/morning-goods",
    },
    { label: t("Atta & Dal", "आटा व दाल"), imageKey: "grocery-atta", to: "/grocery" },
    { label: t("Oil & Ghee", "तेल व घी"), imageKey: "grocery-mustard-oil", to: "/grocery" },
    { label: t("Spices", "मसाले"), imageKey: "grocery-spices", to: "/grocery" },
    { label: t("Tea & Snacks", "चाय व स्नैक्स"), imageKey: "grocery-tea", to: "/grocery" },
  ];

  const serviceGrid = [
    {
      label: t("Task Runner", "टास्क रनर"),
      imageKey: "runner",
      to: "/runner",
      tint: "amber" as const,
    },
    {
      label: t("Porter", "पोर्टर"),
      imageKey: "banner-local-shops",
      to: "/porter",
      tint: "amber" as const,
    },
    { label: t("Plumber", "प्लम्बर"), imageKey: "worker-plumber", to: "/workers" },
    { label: t("Electrician", "इलेक्ट्रीशियन"), imageKey: "worker-electrician", to: "/workers" },
    { label: t("Mechanic", "मैकेनिक"), imageKey: "worker-mechanic", to: "/workers" },
    { label: t("Doctor", "डॉक्टर"), imageKey: "doctor-1", to: "/health" },
    { label: t("Rooms", "कमरे"), imageKey: "shop-general", to: "/rooms" },
    {
      label: t("Tuition", "ट्यूशन"),
      imageKey: "shop-books",
      to: "/tutors",
      tint: "amber" as const,
    },
  ];

  return (
    <div className="space-y-6">
      <BackToTopPill />
      <PWAInstallButton variant="banner" />

      {announcement.trim().length > 0 && (
        <div className="rounded-2xl border border-amber bg-amber-soft px-4 py-2.5 text-center text-xs font-extrabold text-amber-foreground shadow-[var(--shadow-soft)]">
          📣 {announcement}
        </div>
      )}

      {/* 0. New Year 2027 Animated Party Countdown Deals Hero */}
      <CountdownPartyHero />

      {/* 0.5 Auto-Sliding Mini Promo Pills Strip */}
      <AutoSlidingPromoPills />

      {/* 1. Reference-Exact Store Header + Tilted Overlapping Squircle Cards + Offers for you */}
      {hs.hero && (
        <section className="space-y-5">
          {/* Minimal Store Header Row */}
          <div className="flex items-center justify-between gap-3 px-0.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-primary shadow-[0_4px_14px_-4px_oklch(0.18_0.03_150/0.18)] ring-1 ring-border/70">
                <Store className="h-[19px] w-[19px]" strokeWidth={2} />
              </span>
              <div className="min-w-0 leading-tight">
                <h1 className="truncate text-[16px] font-black tracking-tight text-foreground">
                  {t("BandaGo Store", "BandaGo स्टोर")}
                </h1>
                <p className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">
                  {t("Open 8:00 AM", "सुबह 8:00 बजे")} | {area} · 15m
                </p>
              </div>
            </div>
            <Link
              to="/grocery"
              className="shrink-0 text-[12.5px] font-extrabold text-primary hover:underline"
            >
              {t("Show All", "Show All")}
            </Link>
          </div>

          {/* Interactive Swipeable & Draggable Card Deck with Floating Food Icons */}
          <SwipeCardDeck cards={editorialCards} />

          {/* Reference "Offers for you" Ultra-Clean Pill Rows */}
          <div className="space-y-2.5 pt-1">
            <div className="px-0.5">
              <h2 className="editorial-italic text-[19px] font-black leading-tight text-foreground">
                {t("Offers for you", "Offers for you")}
              </h2>
              <p className="mt-0.5 text-[11.5px] font-medium text-muted-foreground">
                {t(
                  "Savings you don't want to miss. One unified bag.",
                  "एक ही बैग में डेयरी, सब्ज़ी, 99 स्टोर और रनर।",
                )}
              </p>
            </div>
            <div className="space-y-2">
              {storeOffers.map((row) => (
                <Link
                  key={row.title}
                  to={row.to}
                  className="press flex items-center gap-3.5 rounded-[26px] bg-muted/75 px-3.5 py-3 transition-all hover:bg-muted"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-card shadow-soft">
                    <img
                      src={img(row.imageKey)}
                      alt={row.title}
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold text-foreground">
                    {row.title}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-foreground/65" strokeWidth={2.1} />
                </Link>
              ))}
            </div>
          </div>

          {/* Dark Obsidian Spotlight Cards (Tilted Emerald New Badge + Overflow Thumb) */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="editorial-italic text-[19px] font-black text-foreground">
                {t("Our Popular Picks", "हमारे पॉपुलर पिक्स")}
              </h2>
              <Link
                to="/99-store"
                className="text-[12px] font-extrabold text-primary hover:underline"
              >
                {t("99 Store", "99 स्टोर")} →
              </Link>
            </div>

            <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-5 pb-3 pt-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-1">
              {spotlightItems.map((sp, idx) => (
                <div
                  key={sp.id}
                  className="obsidian-panel relative flex min-w-[248px] items-center gap-3 rounded-[26px] py-3 pl-3 pr-4 shadow-[0_18px_34px_-16px_oklch(0.12_0.02_125/0.55)] transition-transform hover:-translate-y-1 sm:min-w-0"
                >
                  {idx === 0 && (
                    <span className="absolute -left-2 -top-3 z-20 -rotate-12 rounded-full bg-primary px-3 py-1 text-[10.5px] font-black text-primary-foreground shadow-[0_8px_18px_-6px_oklch(0.5_0.165_148/0.6)]">
                      {sp.badge}
                    </span>
                  )}
                  <Link
                    to={sp.to}
                    className="-ml-4 h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[var(--obsidian)] bg-card shadow-[0_10px_20px_-8px_oklch(0_0_0/0.5)]"
                  >
                    <img
                      src={img(sp.imageKey)}
                      alt={sp.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={sp.to}
                      className="editorial-italic line-clamp-2 text-[12px] font-black leading-[1.2] text-obsidian-foreground"
                    >
                      {sp.name}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-bold">
                      <span className="text-amber tabular-nums">{rupees(sp.price)}</span>
                      <span className="truncate font-medium text-obsidian-foreground/60">
                        · {sp.meta}
                      </span>
                    </p>
                  </div>
                  {sp.item ? (
                    <button
                      type="button"
                      aria-label={`Add ${sp.name}`}
                      onClick={() => {
                        const qi = sp.item;
                        if (!qi) return;
                        market.add({
                          id: qi.id,
                          name: qi.name,
                          hindi: qi.hindi,
                          price: qi.price,
                          mrp: qi.mrp,
                          unit: qi.unit,
                          imageKey: qi.imageKey,
                          kind: "grocery",
                        });
                        toast.success(
                          t(`${qi.name} added to bag`, `${qi.hindi} बैग में जोड़ा गया`),
                        );
                      }}
                      className="press grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft"
                    >
                      <PlusCircle className="h-[18px] w-[18px]" strokeWidth={2.2} />
                    </button>
                  ) : (
                    <Link
                      to={sp.to}
                      className="press grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-obsidian-foreground"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 1.5 HOUSEFULL SALE & New Year 2027 Resolution Specials Banner */}
      <HousefullSaleBanner />

      {/* 2. TOP PRIORITY: MorningMilk — Fresh Dairy Horizontal Slider */}
      <section>
        <div className="mb-2.5 flex items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="section-title">
                {t("MorningMilk — Fresh Dairy", "मॉर्निंग मिल्क — ताज़ी डेयरी")}
              </h2>
              <span className="badge-shine inline-flex items-center gap-1 rounded-full bg-amber px-2 py-0.5 text-[9.5px] font-black uppercase text-amber-foreground">
                <Sparkles className="h-2.5 w-2.5" /> {t("8 AM Daily", "8 AM रोज़")}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-muted-foreground">
              {t(
                "Tap Daily Subscribe for 8 AM doorstep delivery",
                "सुबह 8 बजे डिलीवरी के लिए डेली सब्सक्राइब करें",
              )}
            </p>
          </div>
          <Link
            to="/morning-milk"
            className="shrink-0 text-xs font-extrabold text-primary hover:underline"
          >
            {t("See all", "सभी देखें")} →
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {morningMilkItems.map((item) => (
            <div key={item.id} className="w-[162px] shrink-0 sm:w-[178px]">
              <MorningProductCard item={item} />
            </div>
          ))}
        </div>
        <SeeAllPill
          to="/morning-milk"
          label={t("See all MorningMilk dairy", "सभी मॉर्निंग मिल्क डेयरी देखें")}
          images={morningMilkItems.slice(0, 3).map((m) => m.imageKey)}
        />
      </section>

      {/* 3. TOP PRIORITY: MorningGoods — Veggies, Salads & Juices Horizontal Slider */}
      <section>
        <div className="mb-2.5 flex items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="section-title">
                {t(
                  "MorningGoods — Veggies, Salads & Juices",
                  "मॉर्निंग गुड्स — सब्ज़ी, सलाद व जूस",
                )}
              </h2>
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[9.5px] font-black uppercase text-primary">
                {t("Fresh", "ताज़ा")}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-muted-foreground">
              {t(
                "Fresh cut fruit bowls, crisp salads & cold-pressed juices",
                "ताज़े फ्रूट बाउल, सलाद बॉक्स और कोल्ड-प्रेस्ड जूस",
              )}
            </p>
          </div>
          <Link
            to="/morning-goods"
            className="shrink-0 text-xs font-extrabold text-primary hover:underline"
          >
            {t("See all", "सभी देखें")} →
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {morningGoodsItems.map((item) => (
            <div key={item.id} className="w-[162px] shrink-0 sm:w-[178px]">
              <MorningProductCard item={item} />
            </div>
          ))}
        </div>
        <SeeAllPill
          to="/morning-goods"
          label={t("Explore all MorningGoods fresh items", "सभी मॉर्निंग गुड्स ताज़ा आइटम देखें")}
          images={morningGoodsItems.slice(0, 3).map((m) => m.imageKey)}
        />
      </section>

      {/* 4. Loose Staples (1g+) Slider */}
      {hs.topGrocery && looseCatalog.length > 0 && (
        <section>
          <div className="mb-2.5 flex items-end justify-between">
            <div>
              <h2 className="section-title">{t("Loose Staples (1g+)", "खुला राशन (1g+)")}</h2>
              <p className="text-[11px] font-semibold text-muted-foreground">
                {t("Pick 500g, 1kg or any custom weight", "500g, 1kg या मनचाहा वज़न चुनें")}
              </p>
            </div>
            <Link to="/grocery" className="text-xs font-extrabold text-primary hover:underline">
              {t("See all", "सभी देखें")} →
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {looseCatalog.slice(0, 8).map((item) => (
              <div key={item.id} className="w-[158px] shrink-0 sm:w-[172px]">
                <LooseGroceryCard item={item} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4.5 Blinkit-style "Frequently bought" Mini-Collage Row */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="section-title">{t("Frequently bought", "अक्सर खरीदे गए")}</h2>
          <Link to="/grocery" className="text-xs font-extrabold text-primary hover:underline">
            {t("See all", "सभी देखें")} →
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <MiniCollageCard
            label={t("Morning Dairy", "सुबह की डेयरी")}
            images={[
              "morning-milk-bottle",
              "morning-dahi-bowl",
              "morning-malai-paneer",
              "morning-chaach-glass",
            ]}
            extraCount={4}
            to="/morning-milk"
          />
          <MiniCollageCard
            label={t("Veggies & Salads", "सब्ज़ी व सलाद")}
            images={[
              "morning-sabzi-basket",
              "morning-salad-box",
              "morning-fruit-bowl",
              "morning-fresh-juice",
            ]}
            extraCount={6}
            to="/morning-goods"
          />
          <MiniCollageCard
            label={t("Chips & Chaat", "चाट व स्नैक्स")}
            images={["street-golgappe", "street-samosa", "street-momos", "street-tikki"]}
            extraCount={9}
            to="/99-store"
          />
          <MiniCollageCard
            label={t("Kitchen Staples", "किचन राशन")}
            images={["grocery-atta", "grocery-rice", "grocery-pulses", "grocery-mustard-oil"]}
            extraCount={12}
            to="/grocery"
          />
        </div>
      </section>

      {/* 4.8 Featured this week + NEW LAUNCH Dark Spotlight */}
      <FeaturedThisWeekRow />

      {/* 5. Lightweight Personal Rails with Timestamps */}
      {recent.items.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="section-title">{t("Continue browsing for", "फिर से देखें")}</h2>
              <p className="text-[11px] font-medium text-muted-foreground">
                {t("Pick up where you left off", "जहाँ छोड़ा था वहीं से शुरू करें")}
              </p>
            </div>
            <button
              type="button"
              onClick={recent.clear}
              className="text-[11px] font-bold text-muted-foreground hover:text-foreground"
            >
              {t("Clear", "साफ़ करें")}
            </button>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {recent.items.map((it) => (
              <RecentlyViewedCard
                key={it.id}
                item={it}
                label={rupees(it.price)}
                timeAgo={formatViewedAgo(it.viewedAt, lang)}
                onOpen={() => setSheetItem(toDetailItem(it))}
                onDismiss={() => recent.dismiss(it.id)}
              />
            ))}
          </div>
        </section>
      )}

      {wishlist.items.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="section-title flex items-center gap-1.5">
              <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
              {t("Your wishlist", "आपकी विशलिस्ट")}
            </h2>
            <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
              {wishlist.items.length} {t("saved", "सेव")}
            </span>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {wishlist.items.map((it) => (
              <RecentlyViewedCard
                key={it.id}
                item={it}
                label={`${rupees(it.price)} · ${it.unit}`}
                timeAgo={it.viewedAt ? formatViewedAgo(it.viewedAt, lang) : undefined}
                onOpen={() => setSheetItem(toDetailItem(it))}
                onDismiss={() => {
                  wishlist.remove(it.id);
                  toast.success(t("Removed from wishlist", "विशलिस्ट से हटाया गया"));
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* 6. Visual 4-Col Category Grids (Mini-ATM replaced with MorningMilk) */}
      <VisualCategoryGrid
        title={t("Grocery & Morning Fresh", "किराना और मॉर्निंग फ्रेश")}
        items={groceryGrid}
      />

      <VisualCategoryGrid
        title={t("Runner & Local Services", "रनर और लोकल सेवाएं")}
        items={serviceGrid}
      />

      {/* 7. Top Grocery Picks Slider */}
      {hs.topGrocery && products.length > 0 && (
        <section>
          <div className="mb-2.5 flex items-end justify-between">
            <h2 className="section-title">{t("Top grocery picks", "आज के टॉप किराना पिक")}</h2>
            <Link to="/grocery" className="text-xs font-extrabold text-primary hover:underline">
              {t("See all", "सभी देखें")} →
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {products.slice(0, 8).map((p) => (
              <div key={p.id} className="w-[158px] shrink-0 sm:w-[172px]">
                <ProductCard product={p} similarProducts={products} />
              </div>
            ))}
          </div>
          <SeeAllPill
            to="/grocery"
            label={t("See all grocery products", "सभी किराना प्रोडक्ट देखें")}
            images={products.slice(0, 3).map((p) => p.image_key)}
          />
        </section>
      )}

      <Link
        to="/help"
        className="block rounded-2xl border border-dashed border-border bg-muted/50 p-3.5 text-center text-xs font-semibold text-muted-foreground hover:bg-muted/80"
      >
        {t(
          "Delivery fees, 7-day warranty & MorningMilk daily delivery — read FAQs",
          "डिलीवरी फीस, 7 दिन वारंटी और मॉर्निंग मिल्क डेली डिलीवरी — FAQ पढ़ें",
        )}{" "}
        →
      </Link>

      <ProductDetailSheet item={sheetItem} onClose={() => setSheetItem(null)} />
    </div>
  );
}
