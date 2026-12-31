import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bike,
  CheckCircle2,
  Clock,
  IdCard,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp, rupees } from "@/lib/app-store";
import { AREAS } from "@/lib/local-data";
import { myListingsQuery } from "@/lib/queries";

type Job = {
  id: string;
  order_id: string;
  rider_id: string | null;
  status: string;
  area: string | null;
  address: string | null;
  payout: number;
};

const NEXT_STATUS: Record<string, string> = {
  accepted: "picked_up",
  picked_up: "delivered",
};

export const Route = createFileRoute("/delivery")({
  head: () => ({
    meta: [
      { title: "Delivery Partner Onboarding | BandaGo" },
      {
        name: "description",
        content: "Apply to deliver groceries, 8 AM dairy and food across Banda with BandaGo.",
      },
    ],
  }),
  component: DeliveryPage,
});

function DeliveryPage() {
  const { t, user, authReady, profile, area, isRider } = useApp();
  const qc = useQueryClient();
  const { data: listings = [] } = useQuery(myListingsQuery(user?.id));
  const riderApps = listings.filter((l) => l.kind === "rider_application");

  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState({
    name: profile?.full_name ?? "",
    vehicle: "bike",
    area,
    shift: "morning_evening",
    idNumber: "",
  });
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsBusy, setJobsBusy] = useState(false);

  const loadJobs = useCallback(async () => {
    if (!user || !isRider) return;
    const { data, error } = await supabase
      .from("delivery_jobs")
      .select("id, order_id, rider_id, status, area, address, payout")
      .order("created_at", { ascending: false });
    if (!error) setJobs((data as Job[]) ?? []);
  }, [user, isRider]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const claimJob = async (job: Job) => {
    if (!user) return;
    setJobsBusy(true);
    const { error } = await supabase
      .from("delivery_jobs")
      .update({ rider_id: user.id, status: "accepted" })
      .eq("id", job.id)
      .is("rider_id", null)
      .eq("status", "available");
    setJobsBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("Job accepted", "काम स्वीकार किया"));
    void loadJobs();
  };

  const advanceJob = async (job: Job) => {
    const next = NEXT_STATUS[job.status];
    if (!next) return;
    setJobsBusy(true);
    const { error } = await supabase
      .from("delivery_jobs")
      .update({ status: next })
      .eq("id", job.id)
      .eq("rider_id", user?.id ?? "");
    setJobsBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(
      next === "delivered"
        ? t("Marked delivered", "डिलीवर हो गया")
        : t("Picked up", "पिक अप हो गया"),
    );
    void loadJobs();
  };

  if (authReady && !user) {
    return (
      <div className="mx-auto max-w-md rounded-[32px] bg-cream p-8 text-center shadow-card">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-obsidian text-amber">
          <Bike className="h-8 w-8" />
        </span>
        <h1 className="editorial-italic mt-4 text-xl font-black text-foreground">
          {t("Become a BandaGo Rider", "BandaGo राइडर बनें")}
        </h1>
        <p className="mt-1 text-xs font-medium text-muted-foreground">
          {t(
            "Sign in to apply as a delivery partner and earn weekly payouts.",
            "डिलीवरी पार्टनर आवेदन के लिए साइन इन करें।",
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
    const phone = profile?.phone?.replace(/\D/g, "");
    if (!user || !form.name.trim()) {
      toast.error(t("Your full name is required.", "पूरा नाम ज़रूरी है।"));
      return;
    }
    if (!profile?.phone_verified || !phone || !/^[6-9]\d{9}$/.test(phone)) {
      toast.error(
        t(
          "Verify a valid mobile number in your profile before applying.",
          "आवेदन से पहले प्रोफ़ाइल में सही मोबाइल नंबर सत्यापित करें।",
        ),
      );
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("service_listings").insert({
      user_id: user.id,
      kind: "rider_application",
      title: "Delivery partner application",
      provider_name: form.name.trim(),
      contact: phone,
      location: form.area,
      description: `Vehicle: ${form.vehicle} | Shift: ${form.shift} | ID: ${form.idNumber || "Pending"}`,
      status: "pending",
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
    void qc.invalidateQueries({ queryKey: ["my-listings"] });
    toast.success(t("Application sent for review!", "आवेदन समीक्षा के लिए भेज दिया गया!"));
  };

  const myJobs = jobs.filter(
    (j) => j.rider_id === user?.id && j.status !== "delivered" && j.status !== "cancelled",
  );
  const openJobs = jobs.filter((j) => j.status === "available" && !j.rider_id);

  return (
    <div className="animate-tab-in mx-auto max-w-2xl space-y-4 pb-8">
      {/* Editorial Obsidian Rider Hero */}
      <div className="obsidian-panel hero-sheen relative overflow-hidden rounded-[32px] p-5 text-obsidian-foreground shadow-[var(--shadow-lift)]">
        <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/35 blur-3xl" />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber px-2.5 py-0.5 text-[9.5px] font-black uppercase text-amber-foreground">
              <Sparkles className="h-3 w-3" />
              {isRider
                ? t("Active Rider", "एक्टिव राइडर")
                : t("Rider Onboarding", "राइडर रजिस्ट्रेशन")}
            </span>
            <h1 className="editorial-italic mt-2 text-2xl font-black text-white">
              {isRider
                ? t("Delivery Partner Console", "डिलीवरी पार्टनर डैशबोर्ड")
                : t("Earn with BandaGo", "BandaGo के साथ कमाएं")}
            </h1>
            <p className="mt-1 text-xs font-medium text-white/75">
              {isRider
                ? t(
                    "Claim open jobs & update live delivery status.",
                    "खुले काम लें और डिलीवरी स्टेटस अपडेट करें।",
                  )
                : t(
                    "Flexible 8 AM dairy & 15-min express slots across Banda.",
                    "सुबह 8 बजे और दिन भर फ्लेक्सिबल कमाई।",
                  )}
            </p>
          </div>
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-white/10">
            <Bike className="animate-rider h-7 w-7" />
          </span>
        </div>
      </div>

      {/* Live Rider Job Board (Approved Riders) */}
      {isRider && (
        <div className="soft-edge-shadow space-y-3 rounded-[28px] bg-card p-5">
          <p className="editorial-italic text-base font-black text-foreground">
            {t("My active jobs", "मेरे चालू काम")}
          </p>
          {myJobs.length === 0 && (
            <p className="rounded-2xl bg-cream/80 p-3 text-xs font-semibold text-muted-foreground">
              {t("No active jobs right now.", "अभी कोई चालू काम नहीं।")}
            </p>
          )}
          {myJobs.map((job) => (
            <div key={job.id} className="rounded-[22px] bg-mint/60 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-black text-foreground">
                  <Package className="h-4 w-4 text-primary" /> #
                  {job.order_id.slice(0, 8).toUpperCase()}
                </span>
                <span className="rounded-full bg-obsidian px-2.5 py-0.5 font-black text-amber tabular-nums">
                  {rupees(Number(job.payout))}
                </span>
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-foreground/75">
                <MapPin className="h-3.5 w-3.5 text-coral" /> {job.area ?? "Banda"} ·{" "}
                {job.address ?? "—"}
              </p>
              {NEXT_STATUS[job.status] && (
                <button
                  type="button"
                  disabled={jobsBusy}
                  onClick={() => void advanceJob(job)}
                  className="press mt-3 w-full rounded-full bg-primary py-2.5 text-xs font-black text-primary-foreground disabled:opacity-60"
                >
                  {job.status === "accepted"
                    ? t("Mark Picked Up", "पिक अप हो गया")
                    : t("Mark Delivered", "डिलीवर हो गया")}
                </button>
              )}
            </div>
          ))}

          <p className="editorial-italic pt-2 text-base font-black text-foreground">
            {t("Available jobs", "उपलब्ध काम")}
          </p>
          {openJobs.length === 0 && (
            <p className="rounded-2xl bg-cream/80 p-3 text-xs font-semibold text-muted-foreground">
              {t("No open jobs right now.", "अभी कोई खुला काम नहीं।")}
            </p>
          )}
          {openJobs.map((job) => (
            <div key={job.id} className="rounded-[22px] bg-cream p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-black">
                  <Package className="h-4 w-4 text-primary" /> #
                  {job.order_id.slice(0, 8).toUpperCase()}
                </span>
                <span className="font-black text-primary tabular-nums">
                  {rupees(Number(job.payout))}
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                <MapPin className="h-3 w-3" /> {job.area ?? "Banda"}
              </p>
              <button
                type="button"
                disabled={jobsBusy}
                onClick={() => void claimJob(job)}
                className="press mt-2.5 w-full rounded-full bg-obsidian py-2.5 text-xs font-black text-amber disabled:opacity-60"
              >
                {t("Accept job", "काम स्वीकारें")}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Multi-step Application Form (Non-riders) */}
      {!isRider &&
        (sent ? (
          <div className="soft-edge-shadow flex items-center gap-3.5 rounded-[28px] bg-mint p-5">
            <CheckCircle2 className="h-8 w-8 shrink-0 text-primary" />
            <div>
              <p className="editorial-italic text-base font-black text-foreground">
                {t("Application submitted!", "आवेदन जमा हो गया!")}
              </p>
              <p className="mt-0.5 text-xs font-medium text-foreground/75">
                {t(
                  "Our Banda operations team will review and approve your rider ID shortly.",
                  "हमारी टीम जल्द ही आपके राइडर आवेदन को रिव्यू करके अप्रूव करेगी।",
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="soft-edge-shadow space-y-4 rounded-[28px] bg-cream p-5">
            {/* Step indicator pills */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`flex-1 rounded-full py-2 text-xs font-black transition-all ${
                  step === 1 ? "bg-obsidian text-amber shadow-soft" : "bg-card text-foreground/65"
                }`}
              >
                1. {t("Personal & Vehicle", "नाम व वाहन")}
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className={`flex-1 rounded-full py-2 text-xs font-black transition-all ${
                  step === 2 ? "bg-obsidian text-amber shadow-soft" : "bg-card text-foreground/65"
                }`}
              >
                2. {t("Shifts & ID Check", "शिफ्ट व ID")}
              </button>
            </div>

            {step === 1 ? (
              <div className="space-y-3">
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t("Full name as on ID", "पूरा नाम")}
                  className="h-11 w-full rounded-full bg-card px-4 text-sm font-semibold outline-none ring-1 ring-border focus:ring-primary"
                />

                <div className="rounded-[22px] bg-card p-3.5 text-xs shadow-soft">
                  <p className="flex items-center gap-1.5 font-black text-foreground">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    {profile?.phone_verified
                      ? `${profile.phone} · ${t("Verified", "सत्यापित")}`
                      : t("Mobile number not verified", "मोबाइल नंबर सत्यापित नहीं")}
                  </p>
                  {!profile?.phone_verified && (
                    <Link
                      to="/profile"
                      className="mt-1.5 inline-flex font-black text-primary hover:underline"
                    >
                      {t("Verify number in Profile →", "प्रोफ़ाइल में OTP सत्यापित करें →")}
                    </Link>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 px-1 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                    {t("Choose Vehicle", "वाहन चुनें")}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "bike", label: t("Bike", "बाइक") },
                      { id: "cycle", label: t("Cycle", "साइकिल") },
                      { id: "auto", label: t("E-Auto", "ई-ऑटो") },
                    ].map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setForm({ ...form, vehicle: v.id })}
                        className={`press rounded-2xl py-2.5 text-xs font-black transition-all ${
                          form.vehicle === v.id
                            ? "bg-primary text-primary-foreground shadow-soft"
                            : "bg-card text-foreground/75 ring-1 ring-border"
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="press h-11 w-full rounded-full bg-obsidian text-sm font-black text-amber"
                >
                  {t("Continue to Shifts & ID →", "आगे बढ़ें →")}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <select
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  className="h-11 w-full rounded-full bg-card px-4 text-sm font-semibold outline-none ring-1 ring-border"
                >
                  {AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}, Banda
                    </option>
                  ))}
                </select>

                <div>
                  <p className="mb-1.5 px-1 text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                    <Clock className="mr-1 inline h-3 w-3" />
                    {t("Preferred Shift", "पसंदीदा शिफ्ट")}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "morning_8am", label: t("8 AM Morning Fresh", "सुबह 8 AM") },
                      { id: "morning_evening", label: t("Full Day Flexible", "फुल डे") },
                    ].map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => setForm({ ...form, shift: sh.id })}
                        className={`press rounded-2xl px-3 py-2.5 text-xs font-black ${
                          form.shift === sh.id
                            ? "bg-primary text-primary-foreground shadow-soft"
                            : "bg-card text-foreground/75 ring-1 ring-border"
                        }`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <IdCard className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={form.idNumber}
                    onChange={(e) => setForm({ ...form, idNumber: e.target.value })}
                    placeholder={t(
                      "Driving Licence / Aadhaar last 4 digits",
                      "DL / आधार अंतिम 4 अंक",
                    )}
                    className="h-11 w-full rounded-full bg-card pl-10 pr-4 text-sm font-semibold outline-none ring-1 ring-border"
                  />
                </div>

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
                    disabled={saving || !profile?.phone_verified}
                    onClick={() => void submit()}
                    className="press h-11 flex-1 rounded-full bg-primary text-sm font-black text-primary-foreground shadow-[var(--shadow-float)] disabled:opacity-55"
                  >
                    {saving
                      ? t("Submitting…", "भेज रहे हैं…")
                      : t("Submit Application", "आवेदन भेजें")}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

      {/* Application Status Tracker */}
      {riderApps.length > 0 && (
        <div className="soft-edge-shadow space-y-2.5 rounded-[28px] bg-card p-5">
          <p className="editorial-italic text-base font-black text-foreground">
            {t("Application Status", "आवेदन की स्थिति")}
          </p>
          {riderApps.map((app) => (
            <div
              key={app.id}
              className="flex items-center justify-between rounded-[20px] bg-mint/60 p-3.5"
            >
              <div>
                <p className="text-xs font-black text-foreground">{app.provider_name}</p>
                <p className="text-[11px] font-medium text-muted-foreground">{app.location}</p>
              </div>
              <span className="rounded-full bg-obsidian px-2.5 py-1 text-[10px] font-black uppercase text-amber">
                {app.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
