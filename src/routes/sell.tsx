import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, MapPin, Sparkles, Store } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp } from "@/lib/app-store";
import { AREAS } from "@/lib/local-data";
import { myListingsQuery } from "@/lib/queries";

export const Route = createFileRoute("/sell")({
  head: () => ({
    meta: [
      { title: "List Your Business | BandaGo" },
      {
        name: "description",
        content: "Onboard your shop, food stall, tuition or local service on BandaGo.",
      },
    ],
  }),
  component: SellerPage,
});

function SellerPage() {
  const { t, user, authReady, profile, area } = useApp();
  const qc = useQueryClient();
  const { data: listings = [] } = useQuery(myListingsQuery(user?.id));
  const sellerListings = listings.filter((l) => l.kind !== "rider_application");

  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState({
    title: "",
    provider_name: profile?.full_name ?? "",
    kind: "shop",
    description: "",
    price_text: "",
    timings: "8:00 AM - 9:30 PM",
    contact: profile?.phone ?? "",
    location: area,
  });
  const [saving, setSaving] = useState(false);

  if (authReady && !user) {
    return (
      <div className="mx-auto max-w-md rounded-[32px] bg-peach/70 p-8 text-center shadow-card">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-obsidian text-amber">
          <Store className="h-8 w-8" />
        </span>
        <h1 className="editorial-italic mt-4 text-xl font-black text-foreground">
          {t("Sell on BandaGo", "BandaGo पर बेचें")}
        </h1>
        <p className="mt-1 text-xs font-medium text-foreground/70">
          {t(
            "Sign in to list your local shop, food stall, tuition or service.",
            "अपनी दुकान, स्टॉल या सर्विस लिस्ट करने के लिए साइन इन करें।",
          )}
        </p>
        <Link
          to="/auth"
          className="press mt-5 inline-flex rounded-full bg-primary px-7 py-2.5 text-sm font-black text-primary-foreground shadow-[var(--shadow-float)]"
        >
          {t("Sign in", "साइन इन करें")}
        </Link>
      </div>
    );
  }

  const submit = async () => {
    if (!user || !form.title.trim() || !form.provider_name.trim() || !form.contact.trim()) {
      toast.error(
        t(
          "Business name, owner name and contact are required.",
          "कारोबार, मालिक का नाम और संपर्क ज़रूरी है।",
        ),
      );
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("service_listings").insert({
      user_id: user.id,
      title: form.title.trim(),
      provider_name: form.provider_name.trim(),
      kind: form.kind,
      description: `${form.description.trim()}${form.timings ? ` | Timings: ${form.timings}` : ""}`,
      price_text: form.price_text.trim(),
      contact: form.contact.trim(),
      location: form.location,
      status: "pending",
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setForm({
      title: "",
      provider_name: profile?.full_name ?? "",
      kind: "shop",
      description: "",
      price_text: "",
      timings: "8:00 AM - 9:30 PM",
      contact: profile?.phone ?? "",
      location: area,
    });
    setStep(1);
    void qc.invalidateQueries({ queryKey: ["my-listings"] });
    toast.success(
      t(
        "Submitted for review! Admin approval is required before it goes live.",
        "रिव्यू के लिए भेज दिया गया! लाइव होने से पहले एडमिन अप्रूवल ज़रूरी है।",
      ),
    );
  };

  return (
    <div className="animate-tab-in mx-auto max-w-2xl space-y-4 pb-8">
      {/* Editorial Hero */}
      <div className="obsidian-panel hero-sheen relative overflow-hidden rounded-[32px] p-5 text-obsidian-foreground shadow-[var(--shadow-lift)]">
        <span className="pointer-events-none absolute -left-8 -top-10 h-32 w-32 rounded-full bg-amber/20 blur-3xl" />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber px-2.5 py-0.5 text-[9.5px] font-black uppercase text-amber-foreground">
              <Sparkles className="h-3 w-3" /> {t("Partner Setup", "दुकान रजिस्ट्रेशन")}
            </span>
            <h1 className="editorial-italic mt-2 text-2xl font-black text-white">
              {t("List Your Business", "अपना कारोबार जोड़ें")}
            </h1>
            <p className="mt-1 text-xs font-medium text-white/75">
              {t(
                "Reach every home across Banda with 15-min delivery & verified listings.",
                "पूरे बांदा में हर घर तक पहुंचें।",
              )}
            </p>
          </div>
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-white/10">
            <Store className="h-7 w-7" />
          </span>
        </div>
      </div>

      {/* Multi-step Listing Wizard */}
      <div className="soft-edge-shadow space-y-4 rounded-[28px] bg-cream p-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex-1 rounded-full py-2 text-xs font-black transition-all ${
              step === 1 ? "bg-obsidian text-amber shadow-soft" : "bg-card text-foreground/65"
            }`}
          >
            1. {t("Business Details", "दुकान विवरण")}
          </button>
          <button
            type="button"
            onClick={() => setStep(2)}
            className={`flex-1 rounded-full py-2 text-xs font-black transition-all ${
              step === 2 ? "bg-obsidian text-amber shadow-soft" : "bg-card text-foreground/65"
            }`}
          >
            2. {t("Location & Timings", "लोकेशन व समय")}
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-3">
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={t("Business / shop / stall name", "दुकान या कारोबार का नाम")}
              className="h-11 w-full rounded-full bg-card px-4 text-sm font-semibold outline-none ring-1 ring-border focus:ring-primary"
            />
            <input
              value={form.provider_name}
              onChange={(e) => setForm({ ...form, provider_name: e.target.value })}
              placeholder={t("Owner / contact person", "मालिक का नाम")}
              className="h-11 w-full rounded-full bg-card px-4 text-sm font-semibold outline-none ring-1 ring-border focus:ring-primary"
            />

            <div>
              <p className="mb-1.5 px-1 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                {t("Category", "कैटेगरी")}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: "shop", label: t("Shop", "दुकान") },
                  { id: "stall", label: t("Food Stall", "फूड स्टॉल") },
                  { id: "worker", label: t("Service Pro", "मिस्त्री") },
                  { id: "skill", label: t("Tuition / Skill", "ट्यूशन/स्किल") },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setForm({ ...form, kind: c.id })}
                    className={`press rounded-2xl py-2.5 text-xs font-black ${
                      form.kind === c.id
                        ? "bg-primary text-primary-foreground shadow-soft"
                        : "bg-card text-foreground/75 ring-1 ring-border"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              placeholder={t("Phone number", "फोन नंबर")}
              className="h-11 w-full rounded-full bg-card px-4 text-sm font-semibold outline-none ring-1 ring-border focus:ring-primary"
            />

            <button
              type="button"
              onClick={() => setStep(2)}
              className="press h-11 w-full rounded-full bg-obsidian text-sm font-black text-amber"
            >
              {t("Continue to Location & Menu →", "आगे बढ़ें →")}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
              <select
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="h-11 w-full rounded-full bg-card pl-10 pr-4 text-sm font-semibold outline-none ring-1 ring-border"
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}, Banda
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-foreground" />
              <input
                value={form.timings}
                onChange={(e) => setForm({ ...form, timings: e.target.value })}
                placeholder={t("Shop timings (e.g. 8 AM - 9 PM)", "दुकान का समय")}
                className="h-11 w-full rounded-full bg-card pl-10 pr-4 text-sm font-semibold outline-none ring-1 ring-border"
              />
            </div>

            <input
              value={form.price_text}
              onChange={(e) => setForm({ ...form, price_text: e.target.value })}
              placeholder={t(
                "Starting price / menu range (e.g. ₹20 - ₹250)",
                "शुरुआती कीमत / मेन्यू रेंज",
              )}
              className="h-11 w-full rounded-full bg-card px-4 text-sm font-semibold outline-none ring-1 ring-border"
            />

            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={t("What do you sell or offer?", "आप क्या बेचते या सेवा देते हैं?")}
              className="min-h-24 w-full rounded-[22px] bg-card p-3.5 text-sm font-medium outline-none ring-1 ring-border"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="press h-11 rounded-full bg-card px-5 text-xs font-black text-foreground ring-1 ring-border"
              >
                ← {t("Back", "पीछे")}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void submit()}
                className="press h-11 flex-1 rounded-full bg-primary text-sm font-black text-primary-foreground shadow-[var(--shadow-float)] disabled:opacity-60"
              >
                {saving
                  ? t("Submitting…", "भेज रहे हैं…")
                  : t("Submit for Approval", "मंज़ूरी के लिए भेजें")}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Submissions Status */}
      <div className="soft-edge-shadow rounded-[28px] bg-card p-5">
        <p className="editorial-italic text-base font-black text-foreground">
          {t("Your submissions", "आपकी भेजी लिस्टिंग")}
        </p>
        {sellerListings.length === 0 ? (
          <p className="mt-2 rounded-2xl bg-cream/80 p-3 text-xs font-medium text-muted-foreground">
            {t("No submissions yet.", "अभी कोई लिस्टिंग नहीं भेजी।")}
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {sellerListings.map((listing) => (
              <div
                key={listing.id}
                className="flex items-center justify-between rounded-[20px] bg-mint/60 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-black text-foreground">{listing.title}</p>
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    {listing.kind} · {listing.location}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-obsidian px-2.5 py-1 text-[10px] font-black uppercase text-amber">
                  <CheckCircle2 className="h-3 w-3 text-primary" />
                  {listing.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
