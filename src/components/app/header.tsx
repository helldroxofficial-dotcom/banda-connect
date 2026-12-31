import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Globe,
  HelpCircle,
  Home,
  LocateFixed,
  MapPin,
  Mic,
  Moon,
  Plus,
  Search,
  Sparkles,
  Store,
  Sun,
  User,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApp } from "@/lib/app-store";
import { AREAS, looseItems, pros, restaurants, shops, skills, stalls } from "@/lib/local-data";
import { allMorningItems } from "@/lib/morning-data";
import { productsQuery } from "@/lib/queries";
import { img } from "@/lib/images";
import { QtyButton } from "@/components/app/qty-button";
import { PWAInstallButton } from "@/components/app/pwa-install-button";
import { VisualCategoryBar } from "@/components/app/visual-category-bar";

type Hit = { id: string; title: string; sub: string; image: string; to: string };

const SEARCH_HINTS_EN = [
  "Search",
  "Search MorningMilk...",
  "Search fresh fruit bowls...",
  "Search atta, dal & oil...",
  "Search 99 store bites...",
  "Search electrician ₹99...",
];

const SEARCH_HINTS_HI = [
  "खोजें",
  "खोजें मॉर्निंग मिल्क...",
  "खोजें फ्रूट बाउल व जूस...",
  "खोजें आटा, दाल व तेल...",
  "खोजें 99 स्टोर समोसा...",
  "खोजें इलेक्ट्रीशियन ₹99...",
];

export function AppHeader() {
  const app = useApp();
  const { area, setArea, lang, setLang, theme, toggleTheme, t, user } = app;
  const [menuOpen, setMenuOpen] = useState(false);
  const [areaOpen, setAreaOpen] = useState(false);
  const [areaSearch, setAreaSearch] = useState("");
  const [locatingGps, setLocatingGps] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hintIdx, setHintIdx] = useState(0);
  const navigate = useNavigate();
  const { data: products = [] } = useQuery(productsQuery());

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error(
        t("Location is not supported on this device.", "इस डिवाइस पर लोकेशन उपलब्ध नहीं है।"),
      );
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocatingGps(false);
        toast.success(
          t("Live location detected! Delivery ETA: 15 mins.", "लाइव लोकेशन मिल गई! समय: 15 मिनट।"),
        );
        setAreaOpen(false);
      },
      () => {
        setLocatingGps(false);
        toast.error(
          t(
            "Allow location access or select your Banda area below.",
            "लोकेशन अनुमति दें या नीचे अपना एरिया चुनें।",
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const filteredAreas = AREAS.filter((a) =>
    `${a} banda`.toLowerCase().includes(areaSearch.trim().toLowerCase()),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setHintIdx((prev) => (prev + 1) % SEARCH_HINTS_EN.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const searchPlaceholder =
    lang === "hi"
      ? (SEARCH_HINTS_HI[hintIdx] ?? SEARCH_HINTS_HI[0])
      : (SEARCH_HINTS_EN[hintIdx] ?? SEARCH_HINTS_EN[0]);

  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const out: Hit[] = [];
    if ("99 store quick bites chaat samosa".includes(term)) {
      out.push({
        id: "hub-99store",
        title: "99 Store · Quick Bites & Famous Stalls",
        sub: "Food & 99 Store · Under ₹99",
        image: img("banner-99-store"),
        to: "/99-store",
      });
    }
    if ("morningmilk morning milk dairy dahi paneer ghee chaach".includes(term)) {
      out.push({
        id: "hub-morningmilk",
        title: "MorningMilk · Fresh Dairy (8 AM Daily)",
        sub: "Milk, Dahi, Malai Paneer, Desi Ghee & Chaach",
        image: img("morning-milk-bottle"),
        to: "/morning-milk",
      });
    }
    if ("morninggoods morning goods veggies salad juice fruits sabzi".includes(term)) {
      out.push({
        id: "hub-morninggoods",
        title: "MorningGoods · Veggies, Salads & Juices",
        sub: "Fresh Fruit Bowls, Salads & Cold-Pressed Juices",
        image: img("morning-sabzi-basket"),
        to: "/morning-goods",
      });
    }
    for (const m of allMorningItems) {
      if (`${m.name} ${m.hindi} ${m.category}`.toLowerCase().includes(term)) {
        out.push({
          id: m.id,
          title: m.name,
          sub: `${m.group === "milk" ? "MorningMilk" : "MorningGoods"} · ₹${m.price} / ${m.unit}`,
          image: img(m.imageKey),
          to: m.group === "milk" ? "/morning-milk" : "/morning-goods",
        });
      }
    }
    for (const l of looseItems) {
      if (`${l.name} ${l.hindi} loose 1g`.toLowerCase().includes(term)) {
        out.push({
          id: l.id,
          title: l.name,
          sub: `Loose Grocery (1g+) · ₹${l.perKg}/kg`,
          image: img(l.imageKey),
          to: "/grocery",
        });
      }
    }
    for (const p of products) {
      if (`${p.name} ${p.hindi ?? ""}`.toLowerCase().includes(term)) {
        out.push({
          id: p.id,
          title: p.name,
          sub: `Grocery · ${p.unit}`,
          image: img(p.image_key),
          to: "/grocery",
        });
      }
    }
    for (const s of stalls)
      if (`${s.name} ${s.vendor}`.toLowerCase().includes(term))
        out.push({
          id: s.id,
          title: s.name,
          sub: `99 Store · ${s.vendor}`,
          image: img(s.imageKey),
          to: `/stalls/${s.id}`,
        });
    for (const r of restaurants)
      if (`${r.name} ${r.cuisine}`.toLowerCase().includes(term))
        out.push({
          id: r.id,
          title: r.name,
          sub: `Restaurant · ${r.cuisine}`,
          image: img(r.imageKey),
          to: `/restaurants/${r.id}`,
        });
    for (const s of shops)
      if (`${s.name} ${s.tags}`.toLowerCase().includes(term))
        out.push({
          id: s.id,
          title: s.name,
          sub: `Shop · ${s.location}`,
          image: img(s.imageKey),
          to: `/shops/${s.id}`,
        });
    for (const p of pros)
      if (`${p.name} ${p.trade}`.toLowerCase().includes(term))
        out.push({
          id: p.id,
          title: p.name,
          sub: `Worker · ${p.trade}`,
          image: img(p.imageKey),
          to: "/workers",
        });
    for (const s of skills)
      if (`${s.name} ${s.service}`.toLowerCase().includes(term))
        out.push({
          id: s.id,
          title: s.name,
          sub: `Skill · ${s.tag}`,
          image: img(s.imageKey),
          to: "/skills",
        });
    return out.slice(0, 8);
  }, [q, products]);

  const productById = (id: string) => products.find((p) => p.id === id);

  const walletBalance = Number(app.profile?.wallet_balance ?? 0);
  const displayAddress = app.profile?.address || `${area}, Banda`;

  return (
    <header className="sticky top-0 z-50 bg-background/95 shadow-[0_6px_22px_-16px_oklch(0.16_0.03_150/0.22)] backdrop-blur-xl backdrop-saturate-150">
      {/* Main Spacious Top Header Band (Matches reference screenshot hierarchy in BandaGo's main emerald/obsidian theme) */}
      <div className="bg-gradient-to-b from-[#0d2a1b] via-[#123824] to-[#0e261a] text-white">
        <div className="mx-auto max-w-5xl px-4 pb-3.5 pt-3.5 sm:pt-4">
          {/* Row 1: Generous 3-line ETA + Distance + HOME address | Right Wallet(₹) + Dedicated User Icon */}
          <div className="flex items-start justify-between gap-3">
            {/* Desktop compact brand + menu */}
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <button
                type="button"
                aria-label={t("Open menu", "मेनू खोलें")}
                onClick={() => setMenuOpen(true)}
                className="press mt-0.5 hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-white/12 text-white hover:bg-white/20 md:grid"
              >
                <svg width="17" height="13" viewBox="0 0 18 14" fill="none" aria-hidden="true">
                  <rect x="0" y="1" width="18" height="1.8" rx="0.9" fill="currentColor" />
                  <rect x="0" y="6.1" width="14" height="1.8" rx="0.9" fill="currentColor" />
                  <rect x="0" y="11.2" width="18" height="1.8" rx="0.9" fill="currentColor" />
                </svg>
              </button>

              {/* Exact 3-line Blinkit-proportioned delivery ETA header */}
              <button
                type="button"
                onClick={() => setAreaOpen(true)}
                className="press flex min-w-0 flex-1 flex-col items-start text-left"
              >
                <span className="text-[12px] font-extrabold leading-none tracking-tight text-white/90">
                  BandaGo in
                </span>

                <div className="mt-1 flex flex-wrap items-center gap-2 leading-none">
                  <span className="text-[25px] font-black tracking-tight text-white sm:text-[27px]">
                    15 minutes
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/14 px-2 py-1 text-[10.5px] font-bold text-white/95 ring-1 ring-white/12 backdrop-blur-sm">
                    <Store className="h-3 w-3 text-amber" strokeWidth={2.3} />
                    {t("960 m away", "960 मी. दूर")}
                  </span>
                </div>

                <div className="mt-1.5 flex max-w-full items-center gap-1 leading-none text-white/90">
                  <span className="shrink-0 text-[12px] font-black uppercase tracking-tight text-white">
                    HOME -
                  </span>
                  <span className="truncate text-[12.5px] font-medium text-white/85">
                    {displayAddress}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white" strokeWidth={2.8} />
                </div>
              </button>
            </div>

            {/* Desktop inline search bar */}
            <div className="relative mt-1 hidden min-w-0 flex-1 md:block">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/65"
                strokeWidth={2.1}
              />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-11 w-full rounded-2xl bg-white pl-11 pr-[92px] text-[13.5px] font-medium text-foreground shadow-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-amber/60"
              />
              {q ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQ("")}
                  className="press absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <div className="absolute right-1.5 top-1/2 flex h-8 -translate-y-1/2 items-center">
                  <button
                    type="button"
                    aria-label={t("Voice search with AI", "आवाज़ से खोजें")}
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("banda:open-ai", { detail: { mode: "voice" } }),
                      )
                    }
                    className="press grid h-8 w-9 place-items-center rounded-lg text-foreground/80 hover:bg-muted hover:text-primary"
                  >
                    <Mic className="h-4 w-4" strokeWidth={2.2} />
                  </button>
                  <span aria-hidden="true" className="h-5 w-px bg-border/90" />
                  <button
                    type="button"
                    aria-label={t("Open BandaGo AI", "AI खोलें")}
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("banda:open-ai", { detail: { mode: "chat" } }),
                      )
                    }
                    className="press grid h-8 w-9 place-items-center rounded-lg text-primary hover:bg-primary-soft/60"
                  >
                    <Sparkles className="h-4 w-4" strokeWidth={2.2} />
                  </button>
                </div>
              )}
              {hits.length > 0 && (
                <SearchDropdown
                  hits={hits}
                  productById={productById}
                  onSelect={(to) => {
                    setQ("");
                    void navigate({ to });
                  }}
                />
              )}
            </div>

            {/* Right Action Circles: Wallet (₹0 badge) + Dedicated Profile User Icon (NEVER initials!) */}
            <div className="flex shrink-0 items-center gap-2.5 pt-1">
              <div className="hidden md:block">
                <PWAInstallButton variant="header" />
              </div>

              <button
                type="button"
                aria-label={t("Menu", "मेनू")}
                onClick={() => setMenuOpen(true)}
                className="press hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-white/12 text-white md:hidden"
              >
                <Bell className="h-4 w-4" />
              </button>

              <Link
                to="/profile"
                aria-label={t("BandaGo Wallet", "वॉलेट")}
                className="press relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/35 text-amber ring-1 ring-white/15 backdrop-blur-sm transition-transform hover:scale-105"
              >
                <Wallet className="h-[20px] w-[20px]" strokeWidth={2.1} />
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-obsidian px-1.5 py-[1px] text-[9.5px] font-black leading-none text-white ring-1 ring-white/25 tabular-nums">
                  ₹{Math.round(walletBalance)}
                </span>
              </Link>

              <Link
                to="/profile"
                aria-label={t("Account", "खाता")}
                className="press relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-black/35 text-white ring-1 ring-white/20 backdrop-blur-sm transition-transform hover:scale-105"
              >
                <User className="h-[22px] w-[22px]" strokeWidth={2.2} fill="currentColor" />
              </Link>
            </div>
          </div>

          {/* Row 2 (Mobile): Clean Full-Width White Search Bar with Divider + Voice/AI Mic */}
          <div className="relative mt-3.5 md:hidden">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-[19px] w-[19px] -translate-y-1/2 text-foreground/75"
              strokeWidth={2.1}
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-12 w-full rounded-2xl bg-white pl-11 pr-[96px] text-[14.5px] font-medium text-foreground shadow-[0_8px_20px_-10px_oklch(0_0_0/0.3)] outline-none placeholder:text-foreground/50 focus:ring-2 focus:ring-amber/60"
            />
            {q ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQ("")}
                className="press absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <div className="absolute right-1.5 top-1/2 flex h-8 -translate-y-1/2 items-center">
                <button
                  type="button"
                  aria-label={t("Voice search with AI", "आवाज़ से खोजें")}
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("banda:open-ai", { detail: { mode: "voice" } }),
                    )
                  }
                  className="press grid h-9 w-10 place-items-center rounded-lg text-foreground/85 hover:bg-muted hover:text-primary"
                >
                  <Mic className="h-[19px] w-[19px]" strokeWidth={2.2} />
                </button>
                <span aria-hidden="true" className="h-5 w-px bg-border/90" />
                <button
                  type="button"
                  aria-label={t("Open BandaGo AI", "AI खोलें")}
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("banda:open-ai", { detail: { mode: "chat" } }),
                    )
                  }
                  className="press grid h-9 w-10 place-items-center rounded-lg text-primary hover:bg-primary-soft/60"
                >
                  <Sparkles className="h-[19px] w-[19px]" strokeWidth={2.2} />
                </button>
              </div>
            )}
            {hits.length > 0 && (
              <SearchDropdown
                hits={hits}
                productById={productById}
                onSelect={(to) => {
                  setQ("");
                  void navigate({ to });
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Subtle Circular Category Strip */}
      <VisualCategoryBar />

      {/* Sleek Slide/Modal Menu Drawer (Theme, Language, Area & Quick Links) */}
      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent className="max-w-sm overflow-hidden rounded-[32px] border-0 bg-card p-5 shadow-[var(--shadow-lift)]">
          <DialogHeader>
            <DialogTitle className="editorial-italic flex items-center gap-2 text-xl font-black">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground">
                <Zap className="h-4 w-4 fill-amber text-amber" />
              </span>
              BandaGo
            </DialogTitle>
            <DialogDescription>
              {t(
                "8 AM Morning Fresh & 15-min delivery in Banda",
                "सुबह 8 बजे मॉर्निंग फ्रेश व 15 मिनट डिलीवरी",
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-1">
            {/* Quick Settings Row */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "hi" : "en")}
                className="press flex items-center justify-center gap-2 rounded-2xl bg-muted/80 py-3 text-xs font-extrabold text-foreground"
              >
                <Globe className="h-4 w-4 text-primary" />
                {lang === "en" ? "ENG → हिंदी" : "हिंदी → ENG"}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="press flex items-center justify-center gap-2 rounded-2xl bg-muted/80 py-3 text-xs font-extrabold text-foreground"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-amber-500" />
                ) : (
                  <Moon className="h-4 w-4 text-foreground" />
                )}
                {theme === "dark" ? t("Light Mode", "लाइट मोड") : t("Dark Mode", "डार्क मोड")}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setAreaOpen(true);
              }}
              className="press flex w-full items-center justify-between rounded-2xl bg-mint px-4 py-3 text-xs font-extrabold text-foreground"
            >
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                {area}, Banda
              </span>
              <span className="text-primary">{t("Change", "बदलें")}</span>
            </button>

            <div className="space-y-1.5 pt-1">
              {[
                {
                  to: "/morning-milk",
                  label: t("MorningMilk · 8 AM Dairy", "मॉर्निंग मिल्क · 8 AM डेयरी"),
                },
                {
                  to: "/morning-goods",
                  label: t("MorningGoods · Veggies & Juices", "मॉर्निंग गुड्स · सब्ज़ी व जूस"),
                },
                {
                  to: "/subscriptions",
                  label: t("My 8 AM Subscriptions", "मेरे सुबह 8 बजे के सब्सक्रिप्शन"),
                },
                { to: "/99-store", label: t("99 Store · Quick Bites", "99 स्टोर · झटपट चाट") },
                { to: "/grocery", label: t("Grocery & Loose (1g+)", "किराना व खुला राशन (1g+)") },
                { to: "/runner", label: t("Task Runner & Porter", "टास्क रनर व पोर्टर") },
                { to: "/tutors", label: t("Tuition & Home Tutors", "ट्यूशन व होम ट्यूटर") },
                { to: "/orders", label: t("Track My Orders", "मेरे ऑर्डर ट्रैक करें") },
                { to: "/help", label: t("Help & 7-Day Warranty", "मदद व 7 दिन वारंटी") },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="press flex items-center justify-between rounded-2xl bg-muted/55 px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))}
            </div>

            <Link
              to="/help"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-bold text-muted-foreground hover:text-primary"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {t("Need help? BandaGo Support", "मदद चाहिए? BandaGo सपोर्ट")}
            </Link>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={areaOpen} onOpenChange={setAreaOpen}>
        <DialogContent className="max-w-md overflow-hidden rounded-[32px] border-0 bg-cream p-5 shadow-[var(--shadow-lift)]">
          <DialogHeader>
            <DialogTitle className="editorial-italic text-xl font-black text-foreground">
              {t("Select delivery location", "डिलीवरी लोकेशन चुनें")}
            </DialogTitle>
            <DialogDescription className="text-xs font-medium">
              {t("Delivering fresh in 15 mins across Banda", "बांदा में 15 मिनट में ताज़ा डिलीवरी")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-1">
            {/* Search input */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={areaSearch}
                onChange={(e) => setAreaSearch(e.target.value)}
                placeholder={t(
                  "Search area, colony or landmark…",
                  "एरिया, कॉलोनी या लैंडमार्क खोजें…",
                )}
                className="h-11 w-full rounded-full bg-card pl-10 pr-4 text-sm font-medium outline-none ring-1 ring-border focus:ring-2 focus:ring-primary/35"
              />
            </div>

            {/* Quick actions: Use current location & Add new address */}
            <div className="divide-y divide-border/70 overflow-hidden rounded-[22px] bg-card shadow-soft">
              <button
                type="button"
                disabled={locatingGps}
                onClick={handleUseCurrentLocation}
                className="press flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-mint/40"
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-soft text-primary">
                    <LocateFixed className="h-4 w-4" />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[13px] font-black text-primary">
                      {locatingGps
                        ? t("Detecting GPS location…", "लोकेशन खोज रहे हैं…")
                        : t("Use current location", "वर्तमान लोकेशन इस्तेमाल करें")}
                    </span>
                    <span className="text-[10.5px] font-semibold text-muted-foreground">
                      {t("Using device GPS coordinates", "डिवाइस GPS द्वारा सत्यापित")}
                    </span>
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>

              <Link
                to="/profile"
                onClick={() => setAreaOpen(false)}
                className="press flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-mint/40"
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-soft text-amber-foreground">
                    <Plus className="h-4 w-4" />
                  </span>
                  <span className="text-[13px] font-black text-foreground">
                    {t("Add new address", "नया पता जोड़ें")}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </div>

            {/* Saved Home card */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {t("Your saved address", "आपका सेव किया पता")}
              </p>
              <button
                type="button"
                onClick={() => setAreaOpen(false)}
                className="press flex w-full items-start gap-3 rounded-[22px] bg-card p-3.5 text-left shadow-soft ring-1 ring-primary/30"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-mint text-primary">
                  <Home className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-foreground">Home</span>
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[9.5px] font-black text-primary">
                      {t("You're here", "आप यहाँ हैं")}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-medium text-muted-foreground">
                    {app.profile?.address || `${area}, Banda, Uttar Pradesh`}
                  </p>
                </div>
              </button>
            </div>

            {/* All Banda Areas */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {t("Choose Banda area", "बांदा एरिया चुनें")}
              </p>
              <div className="grid max-h-48 gap-1.5 overflow-y-auto pr-0.5">
                {filteredAreas.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setArea(a);
                      setAreaSearch("");
                      setAreaOpen(false);
                    }}
                    className={`press flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition-colors ${
                      a === area
                        ? "bg-obsidian text-amber shadow-soft"
                        : "bg-card text-foreground hover:bg-muted/70"
                    }`}
                  >
                    <span>{a}, Banda</span>
                    <MapPin className="h-3.5 w-3.5 opacity-70" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={bellOpen} onOpenChange={setBellOpen}>
        <DialogContent className="max-w-sm rounded-[32px]">
          <DialogHeader>
            <DialogTitle className="editorial-italic font-black">
              {t("Notifications", "सूचनाएं")}
            </DialogTitle>
          </DialogHeader>
          <ul className="divide-y divide-border text-sm">
            <li className="py-3 font-medium">
              {t(
                "Free delivery on orders above ₹149 today.",
                "आज ₹149 से ऊपर के ऑर्डर पर फ्री डिलीवरी।",
              )}
            </li>
            <li className="py-3 font-medium">
              {t(
                "New: Live Stall Pickup from Kalu Kuan chaat corner.",
                "नया: कालू कुआँ चाट कॉर्नर से लाइव स्टॉल पिकअप।",
              )}
            </li>
            <li className="py-3 font-medium">
              {t(
                "MorningMilk daily 8 AM subscriptions now live for milk, dahi & chaach.",
                "मॉर्निंग मिल्क डेली सुबह 8 बजे सब्सक्रिप्शन अब दूध, दही और छाछ के लिए लाइव है।",
              )}
            </li>
          </ul>
        </DialogContent>
      </Dialog>
    </header>
  );
}

function SearchDropdown({
  hits,
  productById,
  onSelect,
}: {
  hits: Hit[];
  productById: (id: string) =>
    | {
        id: string;
        name: string;
        hindi: string | null;
        price: number | string;
        mrp: number | string | null;
        unit: string;
        image_key: string;
      }
    | undefined;
  onSelect: (to: string) => void;
}) {
  return (
    <div className="animate-fade-in absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-80 overflow-y-auto rounded-[28px] border border-border/70 bg-card p-1 text-foreground shadow-[var(--shadow-lift)]">
      {hits.map((h) => {
        const p = productById(h.id);
        return (
          <div
            key={h.id}
            className="flex items-center gap-3 rounded-[20px] px-3 py-2 transition-colors hover:bg-muted/50"
          >
            <img
              src={h.image}
              alt=""
              loading="lazy"
              className="h-10 w-10 shrink-0 rounded-full object-cover"
            />
            <button
              type="button"
              onClick={() => onSelect(h.to)}
              className="min-w-0 flex-1 text-left"
            >
              <p className="truncate text-sm font-bold">{h.title}</p>
              <p className="truncate text-xs text-muted-foreground">{h.sub}</p>
            </button>
            {p && (
              <div className="w-20 shrink-0">
                <QtyButton
                  size="sm"
                  item={{
                    id: p.id,
                    name: p.name,
                    hindi: p.hindi,
                    price: Number(p.price),
                    mrp: p.mrp ? Number(p.mrp) : null,
                    unit: p.unit,
                    imageKey: p.image_key,
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
