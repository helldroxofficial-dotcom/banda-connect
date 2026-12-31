import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  GraduationCap,
  Home,
  MapPin,
  Phone,
  Share2,
  ShieldCheck,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-store";
import { img } from "@/lib/images";
import { rentListings, tutorListings } from "@/lib/local-data";
import { listingCopy } from "@/components/views/services-views";
import { getRichListingDetail } from "@/lib/listings-detail";

export function ListingDetailView({
  kind,
  listingId,
}: {
  kind: "room" | "tutor";
  listingId: string;
}) {
  const { t, lang } = useApp();
  const list = kind === "room" ? rentListings : tutorListings;
  const listing = list.find((item) => item.id === listingId);
  const backTo = kind === "room" ? "/rooms" : "/tutors";

  const [activePhoto, setActivePhoto] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [slot, setSlot] = useState(kind === "room" ? "Tomorrow 11 AM" : "Tomorrow 5 PM");
  const [booked, setBooked] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(`bandago.inquiry.${kind}.${listingId}`) === "1";
    } catch {
      return false;
    }
  });

  if (!listing) {
    return (
      <div className="soft-edge-shadow rounded-[28px] bg-cream/85 p-8 text-center">
        <p className="text-sm font-extrabold">
          {kind === "room"
            ? t("Room listing not found", "कमरे की लिस्टिंग नहीं मिली")
            : t("Tutor listing not found", "ट्यूशन की लिस्टिंग नहीं मिली")}
        </p>
        <Link
          to={backTo}
          className="press mt-4 inline-flex rounded-full bg-obsidian px-5 py-2 text-xs font-black text-amber"
        >
          {t("Back to listings", "वापस जाएं")}
        </Link>
      </div>
    );
  }

  const detail = getRichListingDetail(listing, kind);
  const gallery = detail.galleryKeys.length > 0 ? detail.galleryKeys : [detail.imageKey];
  const currentImgKey = gallery[activePhoto] ?? detail.imageKey;
  const isDemand = listing.type === "demand";
  const Icon = kind === "room" ? Home : GraduationCap;

  const submitInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error(t("Enter your name first", "पहले अपना नाम लिखें"));
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10))) {
      toast.error(t("Enter a valid 10-digit mobile number", "सही 10 अंकों का मोबाइल नंबर डालें"));
      return;
    }
    try {
      localStorage.setItem(`bandago.inquiry.${kind}.${listingId}`, "1");
    } catch {
      /* ignore storage errors */
    }
    setBooked(true);
    toast.success(
      kind === "room"
        ? t("Visit request sent to owner!", "मालिक को विज़िट रिक्वेस्ट भेज दी गई!")
        : t("Free demo class requested!", "फ्री डेमो क्लास रिक्वेस्ट भेज दी गई!"),
    );
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, url: shareUrl });
      } else if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success(t("Link copied!", "लिंक कॉपी हो गया!"));
      }
    } catch {
      /* cancelled */
    }
  };

  return (
    <div className="animate-tab-in mx-auto max-w-4xl space-y-5 pb-10">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to={backTo}
          className="press inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-xs font-extrabold text-foreground shadow-soft ring-1 ring-border/50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {kind === "room" ? t("All Rooms", "सभी कमरे") : t("All Tutors", "सभी टीचर")}
        </Link>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="press inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-2 text-xs font-extrabold text-foreground shadow-soft ring-1 ring-border/50"
        >
          <Share2 className="h-3.5 w-3.5" />
          {t("Share", "शेयर")}
        </button>
      </div>

      {/* Hero Split Card */}
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        {/* Left: Visual Gallery */}
        <div className="space-y-2.5">
          <div className="hero-sheen soft-edge-shadow relative aspect-[4/3] overflow-hidden rounded-[30px] bg-cream">
            <img
              src={img(currentImgKey)}
              alt={listing.title}
              className="h-full w-full object-cover transition-transform duration-500"
            />
            <span className="badge-shine absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-obsidian px-3 py-1 text-[10px] font-black uppercase text-amber shadow-md">
              <Icon className="h-3 w-3" />
              {detail.badge[lang]}
            </span>
            <span
              className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[10px] font-black uppercase shadow-md ${
                isDemand ? "bg-amber text-amber-foreground" : "bg-primary text-primary-foreground"
              }`}
            >
              {isDemand ? t("Wanted", "चाहिए") : t("Available", "उपलब्ध")}
            </span>
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-2">
              {gallery.map((gKey, i) => (
                <button
                  key={`${gKey}-${i}`}
                  type="button"
                  onClick={() => setActivePhoto(i)}
                  className={`press h-16 w-20 overflow-hidden rounded-2xl transition-all ${
                    i === activePhoto
                      ? "ring-2 ring-primary ring-offset-2"
                      : "opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img(gKey)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Primary Summary & Contiguous CTA */}
        <div className="soft-edge-shadow space-y-4 rounded-[30px] bg-cream/90 p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-primary">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t(`Verified since ${detail.verifiedSince}`, `${detail.verifiedSince} से सत्यापित`)}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 text-amber-foreground">
                <Star className="h-3.5 w-3.5 fill-amber text-amber" /> {listing.rating}
              </span>
            </div>
            <h1 className="editorial-italic mt-1.5 text-2xl font-black leading-tight text-foreground sm:text-[26px]">
              {listing.title}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-foreground/70">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-coral" />
              {listingCopy[listing.id]?.location[lang] ?? listing.location} · {listing.distanceKm}{" "}
              km
            </p>
          </div>

          <div className="flex items-baseline justify-between rounded-2xl bg-card px-4 py-3 shadow-soft">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {kind === "room"
                  ? t("Rent / Budget", "किराया / बजट")
                  : t("Monthly Fee", "मासिक फीस")}
              </p>
              <p className="text-xl font-black text-coral tabular-nums">{listing.price}</p>
            </div>
            <span className="rounded-full bg-mint px-3 py-1 text-[10.5px] font-black text-primary">
              {listingCopy[listing.id]?.by[lang] ?? listing.by}
            </span>
          </div>

          {/* Key Highlights Grid */}
          <div className="grid grid-cols-2 gap-2">
            {detail.highlights.map((h) => (
              <div key={h.label.en} className="rounded-2xl bg-card/85 p-3 shadow-soft">
                <p className="text-[10px] font-bold text-muted-foreground">{h.label[lang]}</p>
                <p className="mt-0.5 text-sm font-black text-foreground tabular-nums">
                  {h.value[lang]}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-xs font-semibold text-foreground/75">
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-primary" />
              {detail.schedule[lang]}
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-primary" />
              {t("Direct contact:", "सीधा संपर्क:")}{" "}
              <span className="font-mono font-bold">{detail.phoneLabel}</span>
            </p>
          </div>
        </div>
      </div>

      {/* About & Amenities / Subjects */}
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className="soft-edge-shadow space-y-3 rounded-[28px] bg-card p-5 ring-1 ring-border/40">
          <h2 className="editorial-italic text-lg font-black text-foreground">
            {kind === "room"
              ? t("About this room", "इस कमरे के बारे में")
              : t("About this tutor", "टीचर के बारे में")}
          </h2>
          <p className="text-sm leading-relaxed text-foreground/75">{detail.description[lang]}</p>
          <div className="rounded-2xl bg-mint/70 p-3 text-xs font-bold text-primary">
            📍 {detail.landmark[lang]}
          </div>

          <h3 className="pt-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            {kind === "room"
              ? t("Facilities & Amenities", "सुविधाएं")
              : t("Subjects & Features", "विषय और खासियतें")}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {detail.amenities.map((a) => (
              <div
                key={a.en}
                className="flex items-center gap-2 rounded-2xl bg-muted/65 px-3 py-2 text-xs font-bold text-foreground"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate">{a[lang]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Visit / Free Demo Booking Card */}
        <div className="obsidian-panel hero-sheen rounded-[28px] p-5 shadow-[var(--shadow-lift)]">
          <h2 className="editorial-italic flex items-center gap-2 text-lg font-black text-white">
            <CalendarCheck2 className="h-5 w-5 text-amber" />
            {kind === "room"
              ? t("Book a Free Visit", "फ्री विज़िट बुक करें")
              : t("Request Free Demo", "फ्री डेमो क्लास लें")}
          </h2>
          <p className="mt-1 text-xs text-white/70">
            {t(
              "No brokerage or platform fee. Direct confirmation callback in 15 mins.",
              "कोई ब्रोकरेज या फीस नहीं। 15 मिनट में सीधा कॉल बैक।",
            )}
          </p>

          {booked ? (
            <div className="mt-4 space-y-3 rounded-2xl bg-primary/20 p-4 text-center ring-1 ring-primary/40">
              <CheckCircle2 className="mx-auto h-9 w-9 text-amber" />
              <p className="text-sm font-black text-white">
                {t("Request confirmed!", "रिक्वेस्ट कन्फर्म हो गई!")}
              </p>
              <p className="text-xs text-white/75">
                {t(
                  "The verified owner/tutor will call you shortly on your number.",
                  "वेरिफाइड मालिक/टीचर जल्द ही आपको कॉल करेंगे।",
                )}
              </p>
              <button
                type="button"
                onClick={() => setBooked(false)}
                className="press rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold text-white"
              >
                {t("Update request", "रिक्वेस्ट बदलें")}
              </button>
            </div>
          ) : (
            <form onSubmit={submitInquiry} className="mt-4 space-y-2.5">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("Your full name", "आपका पूरा नाम")}
                className="h-10 w-full rounded-full bg-white/10 px-4 text-sm text-white placeholder:text-white/50 outline-none ring-1 ring-white/15 focus:ring-amber"
              />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                inputMode="tel"
                placeholder={t("10-digit mobile number", "10 अंकों का मोबाइल नंबर")}
                className="h-10 w-full rounded-full bg-white/10 px-4 text-sm text-white placeholder:text-white/50 outline-none ring-1 ring-white/15 focus:ring-amber"
              />
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
                className="h-10 w-full rounded-full bg-obsidian-card px-4 text-sm text-white outline-none ring-1 ring-white/15 focus:ring-amber"
              >
                {kind === "room" ? (
                  <>
                    <option value="Today 5 PM">{t("Today · 5 PM", "आज · शाम 5 बजे")}</option>
                    <option value="Tomorrow 11 AM">
                      {t("Tomorrow · 11 AM", "कल · सुबह 11 बजे")}
                    </option>
                    <option value="Tomorrow 5 PM">{t("Tomorrow · 5 PM", "कल · शाम 5 बजे")}</option>
                  </>
                ) : (
                  <>
                    <option value="Tomorrow 5 PM">
                      {t("Tomorrow · 5 PM Demo", "कल · शाम 5 बजे डेमो")}
                    </option>
                    <option value="Morning 8 AM">
                      {t("Morning · 8 AM Demo", "सुबह · 8 बजे डेमो")}
                    </option>
                    <option value="Weekend Slot">{t("Weekend Batch", "वीकेंड बैच")}</option>
                  </>
                )}
              </select>
              <button
                type="submit"
                className="press h-11 w-full rounded-full bg-primary text-sm font-black text-primary-foreground shadow-lg"
              >
                {kind === "room"
                  ? t("Send Visit Request", "विज़िट रिक्वेस्ट भेजें")
                  : t("Book Free Demo Class", "फ्री डेमो बुक करें")}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Reviews */}
      {detail.reviews.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="section-title">{t("Resident & Student Reviews", "लोगों के अनुभव")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {detail.reviews.map((rev) => (
              <div key={rev.name} className="soft-edge-shadow rounded-[24px] bg-cream/75 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold text-foreground">{rev.name}</p>
                  <span className="inline-flex items-center gap-0.5 text-xs font-black text-primary">
                    <Star className="h-3 w-3 fill-amber text-amber" /> {rev.rating}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-foreground/75">
                  {rev.text[lang]}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
