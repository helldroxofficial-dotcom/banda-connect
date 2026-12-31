import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ChevronRight,
  Globe,
  HelpCircle,
  MapPin,
  Moon,
  Search,
  Sparkles,
  Sun,
  User,
  X,
  Zap,
} from "lucide-react";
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
  const [bellOpen, setBellOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hintIdx, setHintIdx] = useState(0);
  const navigate = useNavigate();
  const { data: products = [] } = useQuery(productsQuery());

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
        sub: "Food Club · Street food under ₹99",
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

  const initials = (user?.email?.slice(0, 2) || "BG").toUpperCase();

  return (
    <header className="sticky top-0 z-50 bg-background/92 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto max-w-5xl px-4 pb-2 pt-3">
        {/* Reference Top Bar: Soft Circular Menu Button | Brand/Area (desktop) | Circular Bell + Avatar */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={t("Open menu", "मेनू खोलें")}
            onClick={() => setMenuOpen(true)}
            className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted/90 text-foreground transition-colors hover:bg-muted"
          >
            {/* Clean 2-3 rounded horizontal menu bars matching reference icon */}
            <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden="true">
              <rect x="0" y="1" width="18" height="1.8" rx="0.9" fill="currentColor" />
              <rect x="0" y="6.1" width="14" height="1.8" rx="0.9" fill="currentColor" />
              <rect x="0" y="11.2" width="18" height="1.8" rx="0.9" fill="currentColor" />
            </svg>
          </button>

          {/* Compact Desktop Brand & Area */}
          <Link to="/" className="press hidden shrink-0 items-center gap-2 md:flex">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft">
              <Zap className="h-4 w-4 fill-amber text-amber" strokeWidth={2.2} />
            </span>
            <span className="editorial-italic text-base font-black text-foreground">BandaGo</span>
          </Link>

          {/* Center-Left Area Chip on Mobile (minimal & airy) */}
          <button
            type="button"
            onClick={() => setAreaOpen(true)}
            className="press flex min-w-0 items-center gap-1 rounded-full bg-muted/65 px-3 py-1.5 text-left transition-colors hover:bg-muted md:max-w-[180px]"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2.2} />
            <span className="truncate text-[11.5px] font-bold text-foreground">{area}</span>
          </button>

          {/* Desktop Inline Soft Pill Search Bar */}
          <div className="relative hidden min-w-0 flex-1 md:block">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={2}
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-11 w-full rounded-full bg-muted/85 pl-11 pr-16 text-[13.5px] font-medium text-foreground outline-none transition-all placeholder:text-muted-foreground focus:bg-card focus:ring-2 focus:ring-primary/20"
            />
            {q ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQ("")}
                className="press absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-card"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Open Banda Mitra Voice AI"
                onClick={() => window.dispatchEvent(new CustomEvent("banda:open-ai"))}
                className="press absolute right-2 top-1/2 inline-flex h-7 items-center gap-1 -translate-y-1/2 rounded-full bg-obsidian px-2.5 text-[10px] font-extrabold text-obsidian-foreground"
              >
                <Sparkles className="h-3 w-3 text-amber" />
                AI
              </button>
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

          {/* Right Circular Bell + Profile Avatar */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <PWAInstallButton variant="header" />

            <button
              type="button"
              aria-label={t("Notifications", "सूचनाएं")}
              onClick={() => setBellOpen(true)}
              className="press relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted/90 text-foreground transition-colors hover:bg-muted"
            >
              <Bell className="h-[19px] w-[19px]" strokeWidth={1.9} />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full border-2 border-muted bg-primary" />
            </button>

            <Link
              to="/profile"
              aria-label={t("Profile", "प्रोफ़ाइल")}
              className="press relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-amber text-xs font-black text-amber-foreground ring-2 ring-amber/60 ring-offset-2 ring-offset-background transition-transform hover:scale-105"
            >
              {user ? (
                <span>{initials}</span>
              ) : (
                <User className="h-[19px] w-[19px]" strokeWidth={2.2} />
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Airy Full-Pill Search Bar (Exact Reference Look) */}
        <div className="relative mt-3 md:hidden">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-foreground/65"
            strokeWidth={1.9}
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-12 w-full rounded-full bg-muted/85 pl-11 pr-16 text-[14px] font-medium text-foreground outline-none transition-all placeholder:text-muted-foreground focus:bg-card focus:ring-2 focus:ring-primary/20"
          />
          {q ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQ("")}
              className="press absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-card"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Open Banda Mitra Voice AI"
              onClick={() => window.dispatchEvent(new CustomEvent("banda:open-ai"))}
              className="press absolute right-2 top-1/2 inline-flex h-8 items-center gap-1 -translate-y-1/2 rounded-full bg-obsidian px-3 text-[10.5px] font-extrabold text-obsidian-foreground shadow-soft"
            >
              <Sparkles className="h-3 w-3 text-amber" />
              AI
            </button>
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
        <DialogContent className="max-w-sm rounded-[32px]">
          <DialogHeader>
            <DialogTitle className="editorial-italic font-black">
              {t("Choose your area", "अपना एरिया चुनें")}
            </DialogTitle>
            <DialogDescription>
              {t("BandaGo delivers across Banda city", "BandaGo पूरे बांदा शहर में डिलीवर करता है")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            {AREAS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => {
                  setArea(a);
                  setAreaOpen(false);
                }}
                className={`press flex items-center justify-between rounded-2xl border p-3 text-left text-sm transition-colors ${
                  a === area
                    ? "border-primary bg-mint font-extrabold text-primary"
                    : "border-border hover:bg-muted/60"
                }`}
              >
                <span>{a}, Banda</span>
                <MapPin className="h-4 w-4 opacity-60" />
              </button>
            ))}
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
