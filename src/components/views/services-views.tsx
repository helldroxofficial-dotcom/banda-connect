import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck,
  GraduationCap,
  HeartPulse,
  Home,
  MapPin,
  Phone,
  Sparkles,
  Star,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp, rupees } from "@/lib/app-store";
import { useCms, type ServicesTabId } from "@/lib/cms-store";
import {
  demandCategories,
  doctors,
  labTests,
  rentListings,
  tradeCategories,
  tutorListings,
} from "@/lib/local-data";
import { img } from "@/lib/images";
import { demandPostsQuery } from "@/lib/queries";

const workerCopy: Record<
  string,
  {
    name: { en: string; hi: string };
    location: { en: string; hi: string };
    experience: { en: string; hi: string };
    quote: { en: string; hi: string };
  }
> = {
  sp1: {
    name: { en: "Ramesh Kumar", hi: "रमेश कुमार" },
    location: { en: "Alha Ghat, Banda", hi: "अल्हा घाट, बांदा" },
    experience: { en: "8 yrs exp", hi: "8 साल का अनुभव" },
    quote: {
      en: "Tap leak fixed in 20 minutes, with a fixed rate.",
      hi: "नल का रिसाव 20 मिनट में ठीक किया, रेट भी फिक्स था।",
    },
  },
  sp2: {
    name: { en: "Sonu Vishwakarma", hi: "सोनू विश्वकर्मा" },
    location: { en: "Civil Lines, Banda", hi: "सिविल लाइंस, बांदा" },
    experience: { en: "12 yrs exp", hi: "12 साल का अनुभव" },
    quote: {
      en: "Checked the whole home's wiring without extra charges.",
      hi: "पूरे घर की वायरिंग चेक की, कोई अतिरिक्त चार्ज नहीं लिया।",
    },
  },
  sp3: {
    name: { en: "Imran Bike Point", hi: "इमरान बाइक पॉइंट" },
    location: { en: "Station Road, Banda", hi: "स्टेशन रोड, बांदा" },
    experience: { en: "6 yrs exp", hi: "6 साल का अनुभव" },
    quote: {
      en: "Started the bike at home so there was no need to search for a mechanic.",
      hi: "घर आकर बाइक स्टार्ट कर दी, मैकेनिक ढूंढने की जरूरत नहीं पड़ी।",
    },
  },
  sp4: {
    name: { en: "Deshraj Carpenter", hi: "देशराज बढ़ई" },
    location: { en: "Mataundh Road, Banda", hi: "मटौंध रोड, बांदा" },
    experience: { en: "10 yrs exp", hi: "10 साल का अनुभव" },
    quote: {
      en: "Fitted the cupboard door perfectly and worked neatly.",
      hi: "अलमारी का दरवाजा सही फिट किया और सफाई से काम किया।",
    },
  },
};

const skillCopy: Record<
  string,
  {
    name: { en: string; hi: string };
    service: { en: string; hi: string };
    location: { en: string; hi: string };
  }
> = {
  sk1: {
    name: { en: "Aarav Studio", hi: "आरव स्टूडियो" },
    service: { en: "Product & pre-wedding photography", hi: "प्रोडक्ट और प्री-वेडिंग फोटोग्राफी" },
    location: { en: "Station Road, Banda", hi: "स्टेशन रोड, बांदा" },
  },
  sk2: {
    name: { en: "Banda Web Solutions", hi: "बांदा वेब सॉल्यूशंस" },
    service: {
      en: "Website & app development for shops",
      hi: "दुकानों के लिए वेबसाइट और ऐप डेवलपमेंट",
    },
    location: { en: "Civil Lines, Banda", hi: "सिविल लाइंस, बांदा" },
  },
  sk3: {
    name: { en: "Ansari Laptop Care", hi: "अंसारी लैपटॉप केयर" },
    service: {
      en: "Laptop & mobile repair, data recovery",
      hi: "लैपटॉप और मोबाइल रिपेयर, डेटा रिकवरी",
    },
    location: { en: "Chowk Bazaar, Banda", hi: "चौक बाजार, बांदा" },
  },
};

const doctorCopy: Record<
  string,
  {
    name: { en: string; hi: string };
    speciality: { en: string; hi: string };
    clinic: { en: string; hi: string };
  }
> = {
  d1: {
    name: { en: "Dr. S. K. Tiwari", hi: "डॉ. एस. के. तिवारी" },
    speciality: { en: "General Physician (MBBS, MD)", hi: "जनरल फिजिशियन (MBBS, MD)" },
    clinic: { en: "Tiwari Clinic, Station Road", hi: "तिवारी क्लिनिक, स्टेशन रोड" },
  },
  d2: {
    name: { en: "Dr. Anjali Verma", hi: "डॉ. अंजली वर्मा" },
    speciality: { en: "Child Specialist (Pediatrician)", hi: "बाल रोग विशेषज्ञ" },
    clinic: { en: "Verma Child Care, Civil Lines", hi: "वर्मा चाइल्ड केयर, सिविल लाइंस" },
  },
};

const labCopy: Record<string, { en: string; hi: string }> = {
  l1: { en: "Complete Blood Count (CBC)", hi: "कम्प्लीट ब्लड काउंट (CBC)" },
  l2: { en: "Full Body Checkup (60 params)", hi: "फुल बॉडी चेकअप (60 जांच)" },
  l3: { en: "Diabetes Profile (HbA1c)", hi: "डायबिटीज प्रोफाइल (HbA1c)" },
  l4: { en: "Thyroid Profile (T3 T4 TSH)", hi: "थायरॉइड प्रोफाइल (T3 T4 TSH)" },
};

export const listingCopy: Record<
  string,
  {
    meta: { en: string; hi: string };
    location: { en: string; hi: string };
    by: { en: string; hi: string };
  }
> = {
  r1: {
    meta: { en: "1 BHK · Furnished · Bachelors allowed", hi: "1 BHK · फर्निश्ड · बैचलर स्वीकार्य" },
    location: { en: "Near Degree College, Banda", hi: "डिग्री कॉलेज के पास, बांदा" },
    by: { en: "Owner: Mahesh Gupta", hi: "मालिक: महेश गुप्ता" },
  },
  r2: {
    meta: { en: "2 BHK · Semi-furnished · Family only", hi: "2 BHK · सेमी-फर्निश्ड · केवल परिवार" },
    location: { en: "Civil Lines, Banda", hi: "सिविल लाइंस, बांदा" },
    by: { en: "Owner: Sunita Devi", hi: "मालिक: सुनीता देवी" },
  },
  r3: {
    meta: { en: "Student · Budget under ₹2,500", hi: "छात्र · ₹2,500 से कम बजट" },
    location: { en: "Near Degree College", hi: "डिग्री कॉलेज के पास" },
    by: { en: "Student: Rahul", hi: "छात्र: राहुल" },
  },
  t1: {
    meta: { en: "Class 6-10 · CBSE / UP Board", hi: "कक्षा 6-10 · CBSE / UP बोर्ड" },
    location: { en: "Station Road, Banda", hi: "स्टेशन रोड, बांदा" },
    by: { en: "Tutor: Amit Sir", hi: "ट्यूटर: अमित सर" },
  },
  t2: {
    meta: { en: "Reasoning · Quant · English", hi: "रीजनिंग · क्वांट · इंग्लिश" },
    location: { en: "Civil Lines, Banda", hi: "सिविल लाइंस, बांदा" },
    by: { en: "Tutor: Priya Ma'am", hi: "ट्यूटर: प्रिया मैम" },
  },
  t3: {
    meta: { en: "Evening slot · Home visit", hi: "शाम का समय · घर पर पढ़ाई" },
    location: { en: "Babu Pura, Banda", hi: "बाबू पुरा, बांदा" },
    by: { en: "Student: Neha", hi: "छात्रा: नेहा" },
  },
};

export type ServicesPageId = ServicesTabId | "porter";

export function ServicesSubNav({ active }: { active: ServicesPageId }) {
  const { t } = useApp();
  const links: { id: ServicesPageId; to: string; label: string; imageKey: string }[] = [
    { id: "runner", to: "/runner", label: t("Runner", "रनर"), imageKey: "runner" },
    { id: "porter", to: "/porter", label: t("Porter", "पोर्टर"), imageKey: "banner-local-shops" },
    { id: "workers", to: "/workers", label: t("Workers", "मिस्त्री"), imageKey: "worker-plumber" },
    { id: "skills", to: "/skills", label: t("Skills", "स्किल"), imageKey: "skill-photographer" },
    { id: "health", to: "/health", label: t("Health", "डॉक्टर"), imageKey: "doctor-1" },
    { id: "rooms", to: "/rooms", label: t("Rooms", "कमरे"), imageKey: "shop-general" },
    { id: "tutors", to: "/tutors", label: t("Tutors", "ट्यूशन"), imageKey: "shop-books" },
    { id: "demand", to: "/demand", label: t("Post Need", "डिमांड"), imageKey: "skill-developer" },
  ];

  return (
    <div className="no-scrollbar hidden items-center gap-2 overflow-x-auto pb-1 md:flex">
      {links.map((l) => {
        const isActive = active === l.id;
        return (
          <Link
            key={l.id}
            to={l.to}
            className={`press group flex shrink-0 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 transition-all duration-200 ${
              isActive ? "bg-primary-soft/80" : "hover:bg-muted/60"
            }`}
          >
            <span
              className={`h-12 w-12 overflow-hidden rounded-2xl border-2 p-0.5 shadow-card transition-all duration-300 ${
                isActive
                  ? "scale-105 border-primary bg-card shadow-[var(--shadow-float)]"
                  : "border-border bg-card group-hover:-translate-y-0.5"
              }`}
            >
              <img src={img(l.imageKey)} alt="" className="h-full w-full rounded-xl object-cover" />
            </span>
            <span
              className={`whitespace-nowrap text-[10.5px] font-extrabold tracking-tight ${
                isActive ? "text-primary" : "text-foreground"
              }`}
            >
              {l.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function DemandStrip({ category }: { category: string }) {
  const { t } = useApp();
  const { data: posts = [] } = useQuery(demandPostsQuery());
  const list = posts.filter((p) => p.category === category).slice(0, 3);
  const demandCategory = demandCategories.find((c) => c.id === category);
  const label = demandCategory ? t(demandCategory.label, demandCategory.hindi) : category;
  if (list.length === 0) return null;

  return (
    <div className="soft-edge-shadow rounded-[26px] bg-amber-soft/75 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-black text-amber-foreground">
          {t(`Open requests in ${label}`, `${label} में खुली ज़रूरतें`)} ({list.length})
        </p>
        <Link
          to="/demand"
          className="press rounded-full bg-obsidian px-2.5 py-0.5 text-[10px] font-black text-amber"
        >
          {t("Post yours", "अपनी पोस्ट करें")}
        </Link>
      </div>
      <div className="mt-2 divide-y divide-foreground/10">
        {list.map((p) => (
          <div key={p.id} className="py-1.5 text-xs">
            <p className="font-bold text-foreground">{p.title}</p>
            <p className="text-[11px] text-foreground/65">
              {p.location ?? "Banda"} {p.budget ? `· ${p.budget}` : ""} ·{" "}
              {new Date(p.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WorkersView({ showNav = true }: { showNav?: boolean }) {
  const { t, lang, services, setCartOpen, setActiveCart } = useApp();
  const { cms, proCatalog } = useCms();
  const [trade, setTrade] = useState<string>("all");

  const workerList = trade === "all" ? proCatalog : proCatalog.filter((p) => p.trade === trade);
  const visitCharge = cms.fees.visitCharge;

  return (
    <div className="animate-tab-in space-y-4">
      {showNav && <ServicesSubNav active="workers" />}

      {/* Editorial Obsidian + Shine Workers Hero */}
      <div className="obsidian-panel hero-sheen relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] shadow-[var(--shadow-lift)]">
        <span className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/30 blur-2xl" />
        <div className="relative z-10 p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1.5 rounded-full bg-amber px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber-foreground">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-primary" />
            {t(`₹${visitCharge} Visit`, `₹${visitCharge} विज़िट`)}
          </span>
          <h1 className="editorial-italic mt-2 text-[22px] font-black leading-[1.05] text-obsidian-foreground sm:text-3xl">
            {t("Verified Workers", "भरोसेमंद मिस्त्री")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-obsidian-foreground/70 sm:text-xs">
            {t(
              "Plumber, electrician, mechanic & carpenter",
              "प्लम्बर, इलेक्ट्रीशियन, मैकेनिक व बढ़ई",
            )}
          </p>
        </div>
        <div className="relative h-28 overflow-hidden p-2.5 sm:h-40 sm:p-3">
          <img
            src={img("worker-plumber")}
            alt="Verified Banda Workers"
            className="animate-float h-full w-full rounded-[22px] object-cover shadow-soft"
          />
          <span className="pointer-events-none absolute bottom-4 right-4 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft">
            <Wrench className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      <DemandStrip category="workers" />

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTrade("all")}
          className={`press shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-black transition-all ${
            trade === "all"
              ? "bg-obsidian text-amber shadow-soft"
              : "bg-card text-muted-foreground shadow-soft ring-1 ring-border/70 hover:text-foreground"
          }`}
        >
          {t("All", "सभी")}
        </button>
        {tradeCategories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setTrade(c.id)}
            className={`press shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-black transition-all ${
              trade === c.id
                ? "bg-obsidian text-amber shadow-soft"
                : "bg-card text-muted-foreground shadow-soft ring-1 ring-border/70 hover:text-foreground"
            }`}
          >
            {lang === "hi" ? c.hindi : c.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {workerList.map((p) => (
          <div
            key={p.id}
            className="soft-edge-shadow hover-lift flex flex-col rounded-[28px] bg-cream/85 p-4 transition-all"
          >
            <div className="flex gap-3.5">
              <img
                src={img(p.imageKey)}
                alt={p.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-18 w-18 shrink-0 rounded-[20px] bg-card object-cover shadow-soft"
              />
              <div className="min-w-0 flex-1">
                <h2 className="editorial-italic text-[15.5px] font-black text-foreground">
                  {workerCopy[p.id]?.name[lang] ?? p.name}
                </h2>
                <p className="mt-0.5 truncate text-xs font-medium text-foreground/65">
                  {workerCopy[p.id]?.location[lang] ?? p.location} ·{" "}
                  {workerCopy[p.id]?.experience[lang] ?? p.experience} · {p.distanceKm} km
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-black tabular-nums">
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-card px-2 py-0.5 text-primary shadow-soft">
                    <Star className="h-3 w-3 fill-amber text-amber" /> {p.rating}
                  </span>
                  <span className="text-foreground/60">
                    {p.jobs}+ {t("jobs", "काम")}
                  </span>
                </p>
              </div>
            </div>
            <p className="mt-3 rounded-[18px] bg-card/75 px-3 py-2 text-xs italic text-foreground/75">
              “{workerCopy[p.id]?.quote[lang] ?? p.reelQuote}”
            </p>
            <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
              <button
                type="button"
                onClick={() => {
                  const displayName = workerCopy[p.id]?.name[lang] ?? p.name;
                  services.add({
                    id: `visit-${p.id}`,
                    name: `${displayName} (${p.trade} visit)`,
                    hindi: `${workerCopy[p.id]?.name.hi ?? p.name} (विज़िट)`,
                    price: visitCharge,
                    mrp: null,
                    unit: t("Visit & inspection only", "केवल विज़िट व जांच"),
                    imageKey: p.imageKey,
                  });
                  setActiveCart("services");
                  setCartOpen(true);
                  toast.success(
                    t(
                      `Added ₹${visitCharge} visit fee for ${displayName}`,
                      `${displayName} का ₹${visitCharge} विज़िट चार्ज कार्ट में जोड़ा गया`,
                    ),
                  );
                }}
                className="press flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary text-xs font-black text-primary-foreground shadow-soft"
              >
                <CalendarCheck className="h-3.5 w-3.5" />
                {t(`Book · ₹${visitCharge}`, `बुक · ₹${visitCharge}`)}
              </button>
              <button
                type="button"
                onClick={() => toast(t("Call connects after booking", "बुकिंग के बाद कॉल जुड़ेगी"))}
                className="press flex h-10 items-center justify-center gap-1.5 rounded-full bg-card text-xs font-black text-foreground shadow-soft ring-1 ring-border/70 hover:bg-muted/60"
              >
                <Phone className="h-3.5 w-3.5 text-primary" />
                {t("Contact", "संपर्क")}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkillsView({ showNav = true }: { showNav?: boolean }) {
  const { t, lang } = useApp();
  const { skillCatalog } = useCms();

  return (
    <div className="animate-tab-in space-y-4">
      {showNav && <ServicesSubNav active="skills" />}

      <div className="hero-sheen soft-edge-shadow relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] bg-peach">
        <div className="relative z-10 p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1.5 rounded-full bg-obsidian px-2.5 py-0.5 text-[9.5px] font-black uppercase text-amber">
            <Sparkles className="h-2.5 w-2.5" /> {t("Local Talent", "लोकल टैलेंट")}
          </span>
          <h1 className="editorial-italic mt-2 text-[22px] font-black leading-[1.05] text-foreground sm:text-3xl">
            {t("Skills & Pros", "स्किल व फ्रीलांसर")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-foreground/70 sm:text-xs">
            {t("Photo, web dev, laptop & mobile care", "फोटोग्राफी, वेबसाइट व लैपटॉप रिपेयर")}
          </p>
        </div>
        <div className="relative h-28 overflow-hidden p-2.5 sm:h-40 sm:p-3">
          <img
            src={img("skill-photographer")}
            alt="Local Skills"
            className="animate-float h-full w-full rounded-[22px] object-cover shadow-soft"
          />
        </div>
      </div>

      <DemandStrip category="skills" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {skillCatalog.map((s) => (
          <div
            key={s.id}
            className="soft-edge-shadow hover-lift flex flex-col overflow-hidden rounded-[28px] bg-cream/85 p-2.5 transition-all"
          >
            <img
              src={img(s.imageKey)}
              alt={s.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="aspect-[16/9] w-full rounded-[22px] bg-card object-cover shadow-soft"
            />
            <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
              <span className="w-fit rounded-full bg-mint px-2.5 py-0.5 text-[9.5px] font-black text-primary">
                {s.tag}
              </span>
              <h2 className="editorial-italic mt-1.5 text-[15px] font-black text-foreground">
                {skillCopy[s.id]?.name[lang] ?? s.name}
              </h2>
              <p className="mt-0.5 text-xs text-foreground/65">
                {skillCopy[s.id]?.service[lang] ?? s.service}
              </p>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-foreground/60">
                <MapPin className="h-3 w-3 shrink-0 text-coral" />
                {skillCopy[s.id]?.location[lang] ?? s.location} · {s.distanceKm} km
              </p>
              <div className="mt-auto flex items-center justify-between pt-3">
                <span className="text-[14.5px] font-black text-coral tabular-nums">
                  {t("From", "शुरू")} {rupees(s.startingAt)}
                </span>
                <button
                  type="button"
                  onClick={() => toast.success(t("Request sent!", "रिक्वेस्ट भेज दी!"))}
                  className="press rounded-full bg-obsidian px-4 py-1.5 text-xs font-black text-amber shadow-soft"
                >
                  {t("Hire", "हायर करें")}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HealthView({ showNav = true }: { showNav?: boolean }) {
  const { t, lang } = useApp();

  return (
    <div className="animate-tab-in space-y-4">
      {showNav && <ServicesSubNav active="health" />}

      {/* Editorial Mint + Shine Health Hero */}
      <div className="hero-sheen soft-edge-shadow relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] bg-mint">
        <div className="relative z-10 p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-primary-foreground">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-amber" />
            {t("Home Sample Pickup", "घर से सैंपल पिकअप")}
          </span>
          <h1 className="editorial-italic mt-2 text-[22px] font-black leading-[1.05] text-foreground sm:text-3xl">
            {t("Health & Labs", "डॉक्टर व लैब टेस्ट")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-foreground/70 sm:text-xs">
            {t("Trusted clinics & blood test packages", "क्लिनिक अपॉइंटमेंट और ब्लड टेस्ट पैकेज")}
          </p>
        </div>
        <div className="relative h-28 overflow-hidden p-2.5 sm:h-40 sm:p-3">
          <img
            src={img("doctor-1")}
            alt="Banda Health Doctors"
            className="animate-float h-full w-full rounded-[22px] object-cover shadow-soft"
          />
          <span className="pointer-events-none absolute bottom-4 right-4 grid h-7 w-7 place-items-center rounded-full bg-obsidian text-amber shadow-soft">
            <HeartPulse className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      <DemandStrip category="health" />

      <div className="grid gap-3 md:grid-cols-2">
        {doctors.map((d) => (
          <div
            key={d.id}
            className="soft-edge-shadow hover-lift flex gap-3.5 rounded-[28px] bg-cream/85 p-3.5 transition-all"
          >
            <img
              src={img(d.imageKey)}
              alt={d.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-18 w-18 shrink-0 rounded-[20px] bg-card object-cover shadow-soft"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <h2 className="editorial-italic text-[15px] font-black text-foreground">
                {doctorCopy[d.id]?.name[lang] ?? d.name}
              </h2>
              <p className="text-xs font-semibold text-foreground/65">
                {doctorCopy[d.id]?.speciality[lang] ?? d.speciality}
              </p>
              <p className="truncate text-xs text-foreground/60">
                {doctorCopy[d.id]?.clinic[lang] ?? d.clinic}
              </p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <span className="text-xs font-black text-primary tabular-nums">
                  {d.rating} ★ · <span className="text-coral">{rupees(d.fee)}</span>
                  {d.homeVisit ? ` · ${t("Home", "होम")}` : ""}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    toast.success(t("Appointment requested!", "अपॉइंटमेंट रिक्वेस्ट भेजी!"))
                  }
                  className="press rounded-full bg-obsidian px-4 py-1.5 text-xs font-black text-amber shadow-soft"
                >
                  {t("Book", "बुक")}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Obsidian Lab Tests Card with Scalloped Accent */}
      <div className="obsidian-panel hero-sheen relative overflow-hidden rounded-[30px] p-5 shadow-[var(--shadow-lift)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="editorial-italic text-lg font-black text-obsidian-foreground">
            {t("Lab tests at home", "घर पर लैब टेस्ट")}
          </h2>
          <span className="badge-shine rounded-full bg-primary px-2.5 py-0.5 text-[9.5px] font-black text-primary-foreground">
            {t("FREE Pickup", "फ्री पिकअप")}
          </span>
        </div>
        <div className="mt-3 divide-y divide-white/10">
          {labTests.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-bold text-obsidian-foreground">
                  {labCopy[l.id]?.[lang] ?? l.name}
                </p>
                <p className="mt-0.5 text-xs tabular-nums">
                  <span className="text-obsidian-foreground/45 line-through">{rupees(l.mrp)}</span>{" "}
                  <span className="font-black text-amber">{rupees(l.price)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => toast.success(t("Sample pickup booked!", "सैंपल पिकअप बुक!"))}
                className="press rounded-full bg-primary px-4 py-1.5 text-xs font-black text-primary-foreground shadow-soft"
              >
                {t("Book", "बुक")}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ListingGrid({
  items,
  tone = "cream",
  kind,
}: {
  items: typeof rentListings;
  tone?: "cream" | "peach";
  kind: "room" | "tutor";
}) {
  const { t, lang } = useApp();
  const cardBg = tone === "peach" ? "bg-peach/65" : "bg-cream/85";
  const thumbKey = kind === "room" ? "shop-general" : "shop-books";
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((l) => {
        const cardInner = (
          <>
            <div className="relative mb-3 h-32 overflow-hidden rounded-[20px] bg-card shadow-soft">
              <img
                src={img(thumbKey)}
                alt={l.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span
                className={`absolute right-2 top-2 rounded-full px-2.5 py-0.5 text-[9.5px] font-black uppercase shadow-sm ${
                  l.type === "demand"
                    ? "bg-amber text-amber-foreground"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                {l.type === "demand" ? t("Wanted", "चाहिए") : t("Open", "उपलब्ध")}
              </span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <h2 className="editorial-italic text-[15.5px] font-black leading-snug text-foreground">
                {l.title}
              </h2>
            </div>
            <p className="mt-1 text-xs font-semibold text-foreground/65">
              {listingCopy[l.id]?.meta[lang] ?? l.meta}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs text-foreground/60">
              <MapPin className="h-3 w-3 shrink-0 text-coral" />
              {listingCopy[l.id]?.location[lang] ?? l.location} · {l.distanceKm} km
            </p>
            <div className="mt-auto flex items-center justify-between pt-3">
              <span className="text-[15px] font-black text-coral tabular-nums">{l.price}</span>
              <span className="inline-flex items-center rounded-full bg-obsidian px-3.5 py-1.5 text-[11px] font-black text-amber shadow-soft">
                {t("View Details →", "डिटेल्स देखें →")}
              </span>
            </div>
            <p className="mt-2.5 border-t border-foreground/10 pt-2 text-[11px] font-bold text-foreground/65">
              {listingCopy[l.id]?.by[lang] ?? l.by} ·{" "}
              <span className="text-primary">{l.rating} ★</span>
            </p>
          </>
        );

        return kind === "room" ? (
          <Link
            key={l.id}
            to="/rooms/$roomId"
            params={{ roomId: l.id }}
            className={`group soft-edge-shadow hover-lift flex flex-col rounded-[28px] p-3.5 transition-all ${cardBg}`}
          >
            {cardInner}
          </Link>
        ) : (
          <Link
            key={l.id}
            to="/tutors/$tutorId"
            params={{ tutorId: l.id }}
            className={`group soft-edge-shadow hover-lift flex flex-col rounded-[28px] p-3.5 transition-all ${cardBg}`}
          >
            {cardInner}
          </Link>
        );
      })}
    </div>
  );
}

export function RoomsView({ showNav = true }: { showNav?: boolean }) {
  const { t } = useApp();
  return (
    <div className="animate-tab-in space-y-4">
      {showNav && <ServicesSubNav active="rooms" />}

      {/* Editorial Cream + Shine Rooms Hero */}
      <div className="hero-sheen soft-edge-shadow relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] bg-cream">
        <div className="relative z-10 p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1.5 rounded-full bg-obsidian px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-primary" />
            {t("Zero Brokerage", "सीधे मालिक से")}
          </span>
          <h1 className="editorial-italic mt-2 text-[22px] font-black leading-[1.05] text-foreground sm:text-3xl">
            {t("Rooms & Flats", "कमरे और फ्लैट")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-foreground/70 sm:text-xs">
            {t("Student rooms, PG & family flats in Banda", "छात्रों के कमरे, PG और फैमिली फ्लैट")}
          </p>
        </div>
        <div className="relative h-28 overflow-hidden p-2.5 sm:h-40 sm:p-3">
          <img
            src={img("shop-general")}
            alt="Rooms and Flats in Banda"
            className="animate-float h-full w-full rounded-[22px] object-cover shadow-soft"
          />
          <span className="pointer-events-none absolute bottom-4 right-4 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft">
            <Home className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      <DemandStrip category="rooms" />
      <ListingGrid items={rentListings} tone="cream" kind="room" />
    </div>
  );
}

export function TutorsView({ showNav = true }: { showNav?: boolean }) {
  const { t } = useApp();
  return (
    <div className="animate-tab-in space-y-4">
      {showNav && <ServicesSubNav active="tutors" />}

      {/* Editorial Peach + Obsidian Shine Tuition Hero */}
      <div className="obsidian-panel hero-sheen relative grid grid-cols-[1.35fr_1fr] items-center overflow-hidden rounded-[30px] shadow-[var(--shadow-lift)]">
        <span className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-amber/20 blur-2xl" />
        <div className="relative z-10 p-4 sm:p-6">
          <span className="badge-shine inline-flex w-fit items-center gap-1.5 rounded-full bg-amber px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-amber-foreground">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-primary" />
            {t("Home & Batch", "होम व बैच")}
          </span>
          <h1 className="editorial-italic mt-2 text-[22px] font-black leading-[1.05] text-obsidian-foreground sm:text-3xl">
            {t("Tutors & Tuition", "ट्यूशन और कोचिंग")}
          </h1>
          <p className="mt-1 text-[11px] font-semibold text-obsidian-foreground/70 sm:text-xs">
            {t(
              "School, board & exam tutors in Banda",
              "स्कूल, बोर्ड और प्रतियोगी परीक्षाओं के टीचर",
            )}
          </p>
        </div>
        <div className="relative h-28 overflow-hidden p-2.5 sm:h-40 sm:p-3">
          <img
            src={img("shop-books")}
            alt="Tutors and Coaching in Banda"
            className="animate-float h-full w-full rounded-[22px] object-cover shadow-soft"
          />
          <span className="pointer-events-none absolute bottom-4 right-4 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft">
            <GraduationCap className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      <DemandStrip category="tutors" />
      <ListingGrid items={tutorListings} tone="peach" kind="tutor" />
    </div>
  );
}

export function DemandBoardView({ showNav = true }: { showNav?: boolean }) {
  const { t, user, area } = useApp();
  const qc = useQueryClient();
  const { data: posts = [] } = useQuery(demandPostsQuery());
  const [form, setForm] = useState({
    title: "",
    category: "workers",
    budget: "",
    details: "",
    contact: "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.title.trim()) {
      toast.error(t("Please write what you need", "कृपया लिखें आपको क्या चाहिए"));
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("demand_posts").insert({
      title: form.title,
      category: form.category,
      budget: form.budget || null,
      details: form.details || null,
      contact: form.contact || null,
      location: area,
      user_id: user?.id ?? null,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setForm({ title: "", category: "workers", budget: "", details: "", contact: "" });
    void qc.invalidateQueries({ queryKey: ["my-demand-posts"] });
    void qc.invalidateQueries({ queryKey: ["demand-posts"] });
    toast.success(
      t("Posted! Local sellers will contact you.", "पोस्ट हो गया! लोकल विक्रेता संपर्क करेंगे।"),
    );
  };

  return (
    <div className="animate-tab-in space-y-5">
      {showNav && <ServicesSubNav active="demand" />}
      <div>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
          {t("Post Your Need & E-Rickshaw Demand", "अपनी ज़रूरत / ई-रिक्शा डिमांड पोस्ट करें")}
        </h1>
        <p className="mt-0.5 text-xs font-medium text-muted-foreground sm:text-sm">
          {t(
            "Reverse marketplace — local shops, workers and E-Rickshaws reach out directly.",
            "लोकल दुकानदार, मिस्त्री और ई-रिक्शा आपसे खुद संपर्क करेंगे।",
          )}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <div className="soft-edge-shadow space-y-3 rounded-[28px] bg-cream p-4 sm:p-5">
          <h2 className="text-sm font-extrabold">{t("Create a new request", "नई रिक्वेस्ट")}</h2>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder={t("e.g. Need a cooler repair today", "जैसे: आज कूलर रिपेयर चाहिए")}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
            >
              <option value="workers">{t("Worker / Mistri", "मिस्त्री")}</option>
              <option value="erikshaw">
                {t("E-Rickshaw / Heavy Load", "ई-रिक्शा / भारी सामान")}
              </option>
              <option value="skills">{t("Skill / Freelancer", "स्किल")}</option>
              <option value="health">{t("Health / Doctor", "स्वास्थ्य")}</option>
              <option value="rooms">{t("Room / Rent", "कमरा")}</option>
              <option value="tutors">{t("Tutor", "ट्यूटर")}</option>
              <option value="product">{t("Product / Saman", "सामान")}</option>
            </select>
            <input
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
              placeholder={t("Budget ₹", "बजट ₹")}
              className="h-10 rounded-full border border-border/60 bg-background px-4 text-sm outline-none focus:border-primary"
            />
          </div>
          <input
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
            placeholder={t("Phone (optional)", "फोन (वैकल्पिक)")}
            className="h-10 w-full rounded-full border border-border/60 bg-background px-4 text-sm outline-none focus:border-primary"
          />
          <textarea
            value={form.details}
            onChange={(e) => setForm({ ...form, details: e.target.value })}
            placeholder={t("Details…", "विवरण…")}
            className="min-h-24 w-full rounded-[22px] border border-border/60 bg-background p-3.5 text-sm outline-none focus:border-primary"
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => void submit()}
            className="press h-11 w-full rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-sm disabled:opacity-60"
          >
            {saving ? t("Posting…", "पोस्ट हो रहा…") : t("Post need", "पोस्ट करें")}
          </button>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-extrabold">{t("Live demand board", "लाइव डिमांड बोर्ड")}</h2>
          {posts.length === 0 && (
            <p className="soft-edge-shadow rounded-[26px] bg-cream/80 p-5 text-xs text-muted-foreground">
              {t("No open needs right now.", "अभी कोई ज़रूरत पोस्ट नहीं है।")}
            </p>
          )}
          <div className="space-y-2.5">
            {posts.map((p) => (
              <div
                key={p.id}
                className="soft-edge-shadow rounded-[24px] bg-card p-4 ring-1 ring-border/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate text-sm font-bold">{p.title}</p>
                  <span className="shrink-0 text-[11px] font-bold text-amber-foreground">
                    {p.category} · {p.status.replace(/_/g, " ")}
                  </span>
                </div>
                {p.details && <p className="mt-1 text-xs text-muted-foreground">{p.details}</p>}
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {p.location ?? "Banda"} {p.budget ? `· ${p.budget}` : ""} ·{" "}
                  {new Date(p.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
