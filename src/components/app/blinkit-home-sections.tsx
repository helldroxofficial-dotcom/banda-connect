import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { rupees, useApp } from "@/lib/app-store";
import { img } from "@/lib/images";
import { morningGoodsItems, morningMilkItems } from "@/lib/morning-data";

/** Sleek faceted disco orb centered inside the Countdown Party Hero */
function DiscoOrb() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="animate-disco-spin h-11 w-11 shrink-0 drop-shadow-[0_0_22px_oklch(0.865_0.165_90/0.55)] sm:h-12 sm:w-12"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="bandaDiscoGrad" cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor="oklch(0.98 0.06 90)" />
          <stop offset="48%" stopColor="oklch(0.865 0.165 90)" />
          <stop offset="85%" stopColor="oklch(0.45 0.16 148)" />
          <stop offset="100%" stopColor="oklch(0.16 0.03 148)" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="27" fill="url(#bandaDiscoGrad)" />
      <ellipse
        cx="32"
        cy="32"
        rx="27"
        ry="10"
        fill="none"
        stroke="white"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <ellipse
        cx="32"
        cy="32"
        rx="10"
        ry="27"
        fill="none"
        stroke="white"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <line x1="6" y1="21" x2="58" y2="21" stroke="white" strokeOpacity="0.32" strokeWidth="1" />
      <line x1="6" y1="43" x2="58" y2="43" stroke="white" strokeOpacity="0.32" strokeWidth="1" />
      <circle cx="23" cy="20" r="3.5" fill="white" fillOpacity="0.9" />
      <circle cx="43" cy="39" r="2.5" fill="white" fillOpacity="0.7" />
    </svg>
  );
}

/**
 * 1. Seamless Full-Bleed Blinkit-Style New Year 2027 "COUNTDOWN DEALS" Hero
 * Edge-to-edge on mobile directly underneath the All category bar (zero box margins!).
 */
export function CountdownPartyHero() {
  const { t, market } = useApp();
  const [tickerIdx, setTickerIdx] = useState(0);
  const [dealIdx, setDealIdx] = useState(0);

  const launchTicker = [
    {
      label: t("NEW LAUNCH", "नया लॉन्च"),
      text: t(
        "Malai Paneer 200g · Zero preservatives, 8 AM fresh",
        "मलाई पनीर 200g · सुबह 8 बजे ताज़ा",
      ),
      imageKey: "morning-malai-paneer",
      to: "/morning-milk" as const,
    },
    {
      label: t("NEW LAUNCH", "नया लॉन्च"),
      text: t("Cold-Pressed Anar Juice · Zero added sugar", "कोल्ड-प्रेस्ड अनार जूस · बिना चीनी"),
      imageKey: "morning-fresh-juice",
      to: "/morning-goods" as const,
    },
    {
      label: t("NEW LAUNCH", "नया लॉन्च"),
      text: t("Party Chaat Platter · Hot snacks under ₹99", "पार्टी चाट प्लैटर · ₹99 से कम"),
      imageKey: "street-golgappe",
      to: "/99-store" as const,
    },
  ];

  const topDeals = [
    {
      id: "td-paneer",
      title: t("Malai Paneer", "मलाई पनीर"),
      mrp: 115,
      price: 92,
      imageKey: "morning-malai-paneer",
      unit: "200 g",
      hindi: "मलाई पनीर",
      to: "/morning-milk" as const,
      item: morningMilkItems[3],
    },
    {
      id: "td-fruit",
      title: t("Fruit Bowl", "फ्रूट बाउल"),
      mrp: 99,
      price: 79,
      imageKey: "morning-fruit-bowl",
      unit: "300 g",
      hindi: "मिक्स फ्रूट बाउल",
      to: "/morning-goods" as const,
      item: morningGoodsItems[0],
    },
    {
      id: "td-juice",
      title: t("Fresh Juice", "ताज़ा जूस"),
      mrp: 75,
      price: 59,
      imageKey: "morning-fresh-juice",
      unit: "300 ml",
      hindi: "ताज़ा जूस",
      to: "/morning-goods" as const,
      item: morningGoodsItems[2],
    },
    {
      id: "td-samosa",
      title: t("Hot Samosa", "गरमागरम समोसा"),
      mrp: 25,
      price: 15,
      imageKey: "street-samosa",
      unit: "2 pcs",
      hindi: "समोसा",
      to: "/99-store" as const,
      item: undefined,
    },
  ];

  const categoryTiles = [
    {
      tag: t("Up to 50% OFF", "50% तक छूट"),
      title: t("Snacks", "स्नैक्स"),
      imageKey: "street-golgappe",
      to: "/99-store" as const,
    },
    {
      tag: t("Up to 45% OFF", "45% तक छूट"),
      title: t("Drinks", "जूस व ड्रिंक"),
      imageKey: "morning-fresh-juice",
      to: "/morning-goods" as const,
    },
    {
      tag: t("8 AM Fresh", "8 AM ताज़ा"),
      title: t("Dairy", "डेयरी"),
      imageKey: "morning-milk-bottle",
      to: "/morning-milk" as const,
    },
    {
      tag: t("15 Min Fast", "15 मि. एक्सप्रेस"),
      title: t("Party Pack", "पार्टी पैक"),
      imageKey: "grocery-namkeen",
      to: "/grocery" as const,
    },
  ];

  const occasionMarquee = [
    {
      title: t("PARTY SPECIALS", "पार्टी स्पेशल"),
      sub: t("Crispy chaat & bites", "चाट और स्नैक्स"),
      imageKey: "street-samosa",
      to: "/99-store" as const,
    },
    {
      title: t("MORNING DAIRY", "मॉर्निंग डेयरी"),
      sub: t("Milk, Dahi & Paneer", "दूध, दही व पनीर"),
      imageKey: "morning-dahi-bowl",
      to: "/morning-milk" as const,
    },
    {
      title: t("FRESH BOWLS", "ताज़े फ्रूट बाउल"),
      sub: t("Salads & Juices", "सलाद और जूस"),
      imageKey: "morning-salad-box",
      to: "/morning-goods" as const,
    },
    {
      title: t("DAILY STAPLES", "किचन राशन"),
      sub: t("Atta, Dal & Spices", "आटा, दाल व मसाले"),
      imageKey: "grocery-atta",
      to: "/grocery" as const,
    },
  ];

  useEffect(() => {
    const tId = window.setInterval(() => {
      setTickerIdx((i) => (i + 1) % launchTicker.length);
    }, 3400);
    const dId = window.setInterval(() => {
      setDealIdx((i) => (i + 1) % topDeals.length);
    }, 3200);
    return () => {
      window.clearInterval(tId);
      window.clearInterval(dId);
    };
  }, [launchTicker.length, topDeals.length]);

  const activeTicker = launchTicker[tickerIdx] ?? launchTicker[0]!;
  const activeDeal = topDeals[dealIdx] ?? topDeals[0]!;

  return (
    <section className="relative -mx-4 -mt-4 overflow-hidden bg-gradient-to-b from-[#0b1f15] via-[#10261b] to-[#1a140f] text-white sm:mx-0 sm:mt-0 sm:rounded-[28px] sm:shadow-[0_18px_40px_-16px_oklch(0.12_0.04_150/0.55)]">
      {/* Subtle Ambient Party Glows */}
      <span className="pointer-events-none absolute left-1/2 top-0 h-32 w-72 -translate-x-1/2 rounded-full bg-amber/20 blur-3xl" />
      <span className="pointer-events-none absolute -left-10 bottom-10 h-40 w-40 rounded-full bg-primary/25 blur-3xl" />
      <span className="pointer-events-none absolute -right-10 bottom-10 h-40 w-40 rounded-full bg-coral/18 blur-3xl" />

      {/* Minimal Twinkle Sparkles */}
      <span className="animate-twinkle pointer-events-none absolute left-[12%] top-6 h-1.5 w-1.5 rounded-full bg-amber" />
      <span className="animate-confetti-a pointer-events-none absolute right-[15%] top-5 h-2 w-1 rounded-full bg-primary" />
      <span className="animate-twinkle pointer-events-none absolute left-[24%] top-14 h-1 w-1 rounded-full bg-white/80" />
      <span className="animate-confetti-b pointer-events-none absolute right-[24%] top-12 h-1.5 w-1.5 rounded-sm bg-coral" />

      {/* Centered Disco Orb + COUNTDOWN DEALS Headline */}
      <div className="relative z-10 px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5">
            <DiscoOrb />
            <div className="text-left leading-none">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-amber/90">
                {t("New Year 2027", "न्यू ईयर 2027")}
              </p>
              <h2 className="editorial-italic mt-0.5 text-[24px] font-black tracking-tight text-white sm:text-[28px]">
                COUNTDOWN <span className="text-amber">DEALS</span>
              </h2>
            </div>
          </div>
        </div>

        {/* Full-Width Slim NEW LAUNCH Ticker Bar */}
        <Link
          to={activeTicker.to}
          key={activeTicker.text}
          className="animate-deal-in mt-3 flex items-center gap-2 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/12 backdrop-blur-sm transition-colors hover:bg-white/15"
        >
          <img
            src={img(activeTicker.imageKey)}
            alt=""
            className="h-6 w-6 shrink-0 rounded-md object-cover"
          />
          <span className="shrink-0 rounded bg-primary px-1.5 py-0.5 text-[8.5px] font-black uppercase tracking-wide text-primary-foreground">
            {activeTicker.label}
          </span>
          <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-white/95">
            {activeTicker.text}
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-amber" />
        </Link>

        {/* Clean 3-Column Symmetric Bento (Tall TOP DEALS left + 2x2 Right Tiles) */}
        <div className="mt-3 grid grid-cols-[1.06fr_1.48fr] items-stretch gap-2 sm:gap-2.5">
          {/* Left: Tall Auto-Sliding TOP DEALS Card */}
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-b from-[#164a30] via-[#113925] to-[#0d2419] p-2.5 text-center ring-1 ring-white/12">
            <div className="flex items-center justify-center gap-1.5">
              <span className="whitespace-nowrap text-[13px] font-black tracking-tight text-white">
                {t("TOP DEALS", "टॉप डील्स")}
              </span>
            </div>

            <div
              key={activeDeal.id}
              className="animate-deal-in mt-1.5 flex flex-1 flex-col items-center justify-between"
            >
              <div>
                <div className="inline-flex items-baseline gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-black text-obsidian tabular-nums shadow-sm">
                  <span className="text-[9.5px] font-bold text-foreground/45 line-through">
                    {rupees(activeDeal.mrp)}
                  </span>
                  <span>{rupees(activeDeal.price)}</span>
                </div>
                <p className="editorial-italic mt-1 line-clamp-2 text-[11px] font-black leading-[1.18] text-white/95">
                  {activeDeal.title}
                </p>
              </div>

              <div className="relative mt-2 w-full flex-1 overflow-hidden rounded-xl bg-white p-1 shadow-sm">
                <Link
                  to={activeDeal.to}
                  className="block aspect-square w-full overflow-hidden rounded-lg"
                >
                  <img
                    src={img(activeDeal.imageKey)}
                    alt={activeDeal.title}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </Link>
                <button
                  type="button"
                  aria-label={`Add ${activeDeal.title}`}
                  onClick={() => {
                    if (activeDeal.item) {
                      market.add({
                        id: activeDeal.item.id,
                        name: activeDeal.item.name,
                        hindi: activeDeal.item.hindi,
                        price: activeDeal.item.price,
                        mrp: activeDeal.item.mrp,
                        unit: activeDeal.item.unit,
                        imageKey: activeDeal.item.imageKey,
                        kind: "grocery",
                      });
                    } else {
                      market.add({
                        id: activeDeal.id,
                        name: activeDeal.title,
                        hindi: activeDeal.hindi,
                        price: activeDeal.price,
                        mrp: activeDeal.mrp,
                        unit: activeDeal.unit,
                        imageKey: activeDeal.imageKey,
                        kind: "street",
                      });
                    }
                    toast.success(
                      t(`${activeDeal.title} added!`, `${activeDeal.hindi} बैग में जोड़ा गया!`),
                    );
                  }}
                  className="press absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground shadow-md ring-2 ring-white"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.6} />
                </button>
              </div>
            </div>

            {/* Minimal Dot Progress */}
            <div className="mt-2 flex justify-center gap-1">
              {topDeals.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  aria-label={`Deal ${i + 1}`}
                  onClick={() => setDealIdx(i)}
                  className={`h-1 rounded-full transition-all ${
                    i === dealIdx ? "w-4 bg-amber" : "w-1 bg-white/30"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Right: 2x2 Tight Equal-Height Category Deal Cards */}
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {categoryTiles.map((tile) => (
              <Link
                key={tile.title}
                to={tile.to}
                className="press group flex flex-col overflow-hidden rounded-2xl bg-gradient-to-b from-[#173628] to-[#0f231a] text-center ring-1 ring-white/12 transition-transform hover:-translate-y-0.5"
              >
                <span className="mx-auto w-fit whitespace-nowrap rounded-b-lg bg-white px-2 py-0.5 text-[8.5px] font-black leading-none text-obsidian">
                  {tile.tag}
                </span>
                <p className="mt-1 truncate px-1.5 text-[11.5px] font-black leading-tight text-white">
                  {tile.title}
                </p>
                <div className="mt-1.5 flex-1 p-1.5 pt-1">
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-white">
                    <img
                      src={img(tile.imageKey)}
                      alt={tile.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Seamless Scrolling Product-Occasion Strip */}
      <div className="relative overflow-hidden border-t border-white/10 bg-black/35 pb-7 pt-2">
        <div className="animate-marquee flex w-max gap-3 px-3">
          {[...occasionMarquee, ...occasionMarquee].map((pill, idx) => (
            <Link
              key={`${pill.title}-${idx}`}
              to={pill.to}
              className="flex shrink-0 items-center gap-2 rounded-xl bg-white/10 py-1 pl-1 pr-3 text-white ring-1 ring-white/10 transition-colors hover:bg-white/18"
            >
              <img
                src={img(pill.imageKey)}
                alt=""
                className="h-7 w-7 shrink-0 rounded-lg bg-white object-cover"
              />
              <div className="leading-tight">
                <p className="whitespace-nowrap text-[9.5px] font-black tracking-wide text-amber">
                  {pill.title}
                </p>
                <p className="whitespace-nowrap text-[9px] font-medium text-white/75">{pill.sub}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Smooth Blinkit-style curved bottom edge transitioning cleanly into page background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 leading-none text-background"
      >
        <svg viewBox="0 0 400 28" preserveAspectRatio="none" className="block h-6 w-full sm:h-7">
          <path d="M0,28 L0,6 Q200,34 400,6 L400,28 Z" fill="currentColor" />
        </svg>
      </div>
    </section>
  );
}

/**
 * 2. Auto-Sliding Product-Related Mini Pills Strip
 * Shows real products with thumbnail photos, unit, MRP/price — NOT app feature pitches!
 */
export function AutoSlidingPromoPills() {
  const { t } = useApp();
  const [idx, setIdx] = useState(0);

  const productPills = [
    {
      name: t("Malai Paneer", "मलाई पनीर"),
      meta: t("200g · Fresh 8 AM Dairy", "200g · सुबह 8 बजे ताज़ा"),
      price: 92,
      mrp: 115,
      imageKey: "morning-malai-paneer",
      to: "/morning-milk" as const,
      tag: t("Trending", "ट्रेंडिंग"),
    },
    {
      name: t("Mixed Fruit Bowl", "मिक्स फ्रूट बाउल"),
      meta: t("300g · Ready to eat", "300g · तुरंत खाएं"),
      price: 79,
      mrp: 99,
      imageKey: "morning-fruit-bowl",
      to: "/morning-goods" as const,
      tag: t("Fresh Cut", "ताज़ा कट"),
    },
    {
      name: t("Cold-Pressed Juice", "ताज़ा कोल्ड-प्रेस्ड जूस"),
      meta: t("300ml · Orange & Anar", "300ml · संतरा व अनार"),
      price: 59,
      mrp: 75,
      imageKey: "morning-fresh-juice",
      to: "/morning-goods" as const,
      tag: t("Bestseller", "बेस्टसेलर"),
    },
    {
      name: t("Crispy Golgappe Plate", "क्रिस्पी गोलगप्पे प्लेट"),
      meta: t("6 pcs · Under ₹99 Store", "6 पीस · ₹99 स्टोर"),
      price: 15,
      mrp: 25,
      imageKey: "street-golgappe",
      to: "/99-store" as const,
      tag: t("Hot Bite", "हॉट चाट"),
    },
  ];

  useEffect(() => {
    const id = window.setInterval(() => setIdx((i) => (i + 1) % productPills.length), 3600);
    return () => window.clearInterval(id);
  }, [productPills.length]);

  const item = productPills[idx] ?? productPills[0]!;

  return (
    <div className="space-y-1.5">
      <Link
        to={item.to}
        key={item.name}
        className="animate-deal-in press flex items-center gap-3 rounded-2xl bg-card px-3 py-2.5 shadow-soft ring-1 ring-border/70 transition-colors hover:bg-muted/40"
      >
        <img
          src={img(item.imageKey)}
          alt={item.name}
          className="h-11 w-11 shrink-0 rounded-xl bg-muted object-cover shadow-sm"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="editorial-italic truncate text-[12px] font-black leading-tight text-foreground">
              {item.name}
            </span>
            <span className="shrink-0 rounded-full bg-primary-soft px-1.5 py-0.5 text-[8.5px] font-black uppercase text-primary">
              {item.tag}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">
            {item.meta}
          </p>
        </div>
        <div className="shrink-0 text-right leading-tight tabular-nums">
          <p className="text-[13px] font-black text-coral">{rupees(item.price)}</p>
          <p className="text-[10px] font-semibold text-muted-foreground line-through">
            {rupees(item.mrp)}
          </p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </Link>
      <div className="flex justify-center gap-1">
        {productPills.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-label={`Product pill ${i + 1}`}
            onClick={() => setIdx(i)}
            className={`h-1 rounded-full transition-all ${
              i === idx ? "w-4 bg-primary" : "w-1 bg-foreground/20"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * 3. Full-Bleed HOUSEFULL SALE & New Year 2027 Resolution Specials Banner
 */
export function HousefullSaleBanner() {
  const { t, market } = useApp();
  const featuredItem = morningMilkItems[4];

  const rightTiles = [
    {
      off: t("Up to 65% OFF", "65% तक छूट"),
      title: t("Kitchen", "किचन"),
      imageKey: "grocery-atta",
      to: "/grocery" as const,
    },
    {
      off: t("Up to 50% OFF", "50% तक छूट"),
      title: t("Tea & Snacks", "चाय व स्नैक्स"),
      imageKey: "grocery-tea",
      to: "/grocery" as const,
    },
    {
      off: t("Free Pickup", "फ्री पिकअप"),
      title: t("Health Labs", "हेल्थ व लैब"),
      imageKey: "doctor-1",
      to: "/health" as const,
    },
    {
      off: t("Instant", "तुरंत बुक"),
      title: t("Home Fix", "मिस्त्री सेवा"),
      imageKey: "worker-electrician",
      to: "/workers" as const,
    },
  ];

  const resolutions = [
    {
      title: t("Set it Up", "नया कमरा"),
      sub: t("Rooms & PG", "रूम व PG"),
      imageKey: "shop-general",
      to: "/rooms" as const,
    },
    {
      title: t("Get Active", "हेल्दी डाइट"),
      sub: t("Fresh Salads", "ताज़ा सलाद"),
      imageKey: "morning-salad-box",
      to: "/morning-goods" as const,
    },
    {
      title: t("Protein Rich", "प्रोटीन डाइट"),
      sub: t("Paneer & Eggs", "पनीर व अंडे"),
      imageKey: "morning-malai-paneer",
      to: "/morning-milk" as const,
    },
    {
      title: t("Pick A Skill", "नया सीखें"),
      sub: t("Home Tuition", "होम ट्यूशन"),
      imageKey: "shop-books",
      to: "/tutors" as const,
    },
  ];

  return (
    <section className="hero-sheen relative -mx-4 overflow-hidden bg-gradient-to-br from-amber-soft via-amber/65 to-cream px-4 py-5 sm:mx-0 sm:rounded-[28px] sm:px-5 sm:shadow-[0_18px_36px_-18px_oklch(0.62_0.16_80/0.4)]">
      {/* Header */}
      <div className="mb-3.5 flex flex-col items-center text-center">
        <div className="flex items-center gap-2">
          <span className="editorial-italic text-[24px] font-black tracking-tight text-primary sm:text-[28px]">
            HOUSEFULL
          </span>
          <span className="badge-shine -rotate-6 rounded-lg bg-primary px-2.5 py-0.5 text-sm font-black uppercase text-primary-foreground shadow-sm">
            SALE
          </span>
        </div>
        <p className="mt-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-obsidian/70">
          {t(
            "New Year 2027 · Fresh 8 AM & 15m Express",
            "न्यू ईयर 2027 · सुबह 8 बजे और 15 मि. एक्सप्रेस",
          )}
        </p>
      </div>

      {/* 5-Tile Bento */}
      <div className="grid grid-cols-[1.02fr_1.48fr] items-stretch gap-2 sm:gap-2.5">
        <div className="flex flex-col justify-between overflow-hidden rounded-2xl bg-primary p-2.5 text-center text-primary-foreground shadow-sm">
          <div>
            <p className="whitespace-nowrap text-[9.5px] font-black uppercase tracking-wider text-amber">
              {t("New Year Deal", "न्यू ईयर डील")}
            </p>
            <div className="mt-1 inline-flex items-baseline gap-1 rounded-full bg-obsidian/85 px-2.5 py-0.5 text-[11px] font-black text-amber tabular-nums">
              <span className="text-[9px] text-white/55 line-through">
                {rupees(featuredItem?.mrp ?? 320)}
              </span>
              {rupees(featuredItem?.price ?? 285)}
            </div>
            <p className="editorial-italic mt-1 line-clamp-2 text-[11px] font-black leading-[1.18] text-white">
              {featuredItem?.name ?? t("Pure Desi Ghee", "शुद्ध देसी घी")}
            </p>
          </div>
          <Link
            to="/morning-milk"
            className="mt-2 aspect-square w-full overflow-hidden rounded-xl bg-white"
          >
            <img
              src={img(featuredItem?.imageKey ?? "grocery-ghee")}
              alt={featuredItem?.name ?? "Pure Desi Ghee"}
              className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
            />
          </Link>
          {featuredItem && (
            <button
              type="button"
              onClick={() => {
                market.add({
                  id: featuredItem.id,
                  name: featuredItem.name,
                  hindi: featuredItem.hindi,
                  price: featuredItem.price,
                  mrp: featuredItem.mrp,
                  unit: featuredItem.unit,
                  imageKey: featuredItem.imageKey,
                  kind: "grocery",
                });
                toast.success(t(`${featuredItem.name} added!`, `${featuredItem.hindi} जोड़ा गया!`));
              }}
              className="press mt-2 rounded-full bg-amber py-1.5 text-[10.5px] font-black text-amber-foreground shadow-sm"
            >
              {t("Add to Bag", "जोड़ें")}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
          {rightTiles.map((tile) => (
            <Link
              key={tile.title}
              to={tile.to}
              className="press group flex flex-col justify-between overflow-hidden rounded-2xl bg-primary text-center text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <span className="mx-auto w-fit whitespace-nowrap rounded-b-lg bg-white px-2 py-0.5 text-[8.5px] font-black text-primary">
                {tile.off}
              </span>
              <p className="mt-1 truncate px-1.5 text-[11px] font-extrabold text-white">
                {tile.title}
              </p>
              <div className="mt-1 p-1.5 pt-1">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-white">
                  <img
                    src={img(tile.imageKey)}
                    alt={tile.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* New Year Resolution Specials */}
      <div className="mt-4">
        <h3 className="editorial-italic mb-2.5 text-center text-[17px] font-black text-obsidian">
          {t("New Year Resolution Specials", "न्यू ईयर रेज़ोल्यूशन स्पेशल")}
        </h3>
        <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
          {resolutions.map((res) => (
            <Link
              key={res.title}
              to={res.to}
              className="press group flex flex-col items-center overflow-hidden rounded-2xl bg-card p-1.5 text-center shadow-sm transition-transform hover:-translate-y-1"
            >
              <p className="w-full truncate pt-0.5 text-[10px] font-black text-foreground sm:text-xs">
                {res.title}
              </p>
              <p className="w-full truncate text-[9px] font-bold text-primary">{res.sub}</p>
              <div className="mt-1.5 aspect-square w-full overflow-hidden rounded-xl bg-muted">
                <img
                  src={img(res.imageKey)}
                  alt={res.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * 4. "Featured this week" Cards + Dark Obsidian "NEW LAUNCH" Spotlight Banner
 */
export function FeaturedThisWeekRow() {
  const { t } = useApp();

  const cards = [
    {
      badge: t("NEWLY LAUNCHED", "नया लॉन्च"),
      badgeStyle: "bg-coral text-white",
      title: t("Sabzi Basket", "सब्ज़ी बास्केट"),
      sub: t("Daily · 8 AM fresh", "रोज़ सुबह 8 बजे"),
      imageKey: "morning-sabzi-basket",
      to: "/morning-goods" as const,
      frame: "bg-amber",
    },
    {
      badge: t("FEATURED", "खास पसंद"),
      badgeStyle: "bg-primary text-primary-foreground",
      title: t("Cow Milk & Dahi", "दूध व दही"),
      sub: t("Farm fresh dairy", "शुद्ध डेयरी"),
      imageKey: "morning-dahi-bowl",
      to: "/morning-milk" as const,
      frame: "bg-obsidian",
    },
    {
      badge: t("EXCLUSIVE", "एक्सक्लूसिव"),
      badgeStyle: "bg-obsidian text-amber",
      title: t("Banda Chaat", "बांदा चाट"),
      sub: t("Golgappe & Tikki", "गोलगप्पे व टिक्की"),
      imageKey: "street-tikki",
      to: "/99-store" as const,
      frame: "bg-peach",
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="section-title">{t("Featured this week", "इस हफ्ते के खास")}</h2>
        <Link to="/grocery" className="text-xs font-extrabold text-primary hover:underline">
          {t("See all", "सभी देखें")} →
        </Link>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
        {cards.map((c) => (
          <Link
            key={c.title}
            to={c.to}
            className={`press hover-lift relative flex w-[152px] shrink-0 flex-col overflow-hidden rounded-[22px] p-1.5 shadow-card sm:w-auto ${c.frame}`}
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[17px] bg-card">
              <img
                src={img(c.imageKey)}
                alt={c.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
              />
              <span
                className={`badge-shine absolute left-2 top-2 whitespace-nowrap rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-wide shadow-sm ${c.badgeStyle}`}
              >
                {c.badge}
              </span>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-2.5 text-white">
                <p className="truncate text-[12.5px] font-black leading-tight">{c.title}</p>
                <p className="truncate text-[9.5px] font-medium text-white/80">{c.sub}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Dark Obsidian NEW LAUNCH Product Spotlight */}
      <div className="obsidian-panel hero-sheen relative grid grid-cols-[1.45fr_1fr] items-center overflow-hidden rounded-[24px] shadow-[var(--shadow-lift)]">
        <span className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-primary/35 blur-2xl" />
        <div className="relative z-10 p-4 sm:p-6">
          <span className="badge-shine inline-block rounded-full bg-amber px-2.5 py-0.5 text-[8.5px] font-black uppercase text-amber-foreground">
            {t("New Launch", "नया लॉन्च")}
          </span>
          <h3 className="editorial-italic mt-2 text-[18px] font-black leading-tight text-white sm:text-2xl">
            {t("Cold-Pressed Detox Juices", "कोल्ड-प्रेस्ड जूस व बाउल")}
          </h3>
          <p className="mt-1 text-[11px] font-medium text-white/70">
            {t("Zero sugar · Delivered fresh by 8 AM.", "बिना चीनी · सुबह 8 बजे ताज़ा डिलीवरी।")}
          </p>
          <Link
            to="/morning-goods"
            className="press mt-3 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1.5 text-xs font-black text-primary-foreground shadow-sm"
          >
            {t("Shop now", "अभी ऑर्डर करें")}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="relative h-32 p-2.5 sm:h-40 sm:p-3">
          <img
            src={img("morning-fresh-juice")}
            alt="Cold-Pressed Juices"
            className="animate-float h-full w-full rounded-[18px] object-cover shadow-lg"
          />
        </div>
      </div>
    </section>
  );
}
