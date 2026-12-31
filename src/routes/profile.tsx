import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  LogOut,
  MapPin,
  Milk,
  Moon,
  Package,
  ShieldCheck,
  Store,
  Sun,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp, rupees } from "@/lib/app-store";
import { AREAS } from "@/lib/local-data";
import { useServerFn } from "@tanstack/react-start";
import { confirmFirebaseOtp, firebaseEnabled, sendFirebaseOtp } from "@/lib/firebase-phone";
import { verifyFirebasePhone } from "@/lib/phone-verify.functions";
import { SinglePinMap } from "@/components/app/map-location-picker";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "My Profile & Wallet | BandaGo" },
      {
        name: "description",
        content:
          "Manage your BandaGo profile, delivery address, language, wallet and MorningMilk subscriptions.",
      },
      { property: "og:title", content: "My Profile — BandaGo" },
      {
        property: "og:description",
        content: "Profile, wallet balance and delivery details in Banda.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const {
    t,
    user,
    profile,
    authReady,
    isAdmin,
    signOut,
    area,
    setArea,
    lang,
    setLang,
    theme,
    toggleTheme,
    refreshProfile,
    updateProfile,
  } = useApp();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const verifyPhoneToken = useServerFn(verifyFirebasePhone);
  const [form, setForm] = useState({ full_name: "", phone: "", address: "" });
  const [saving, setSaving] = useState(false);
  const [phoneCode, setPhoneCode] = useState("");
  const [phonePending, setPhonePending] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [addressVerified, setAddressVerified] = useState(false);
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        phone: profile.phone ?? "",
        address: profile.address ?? "",
      });
      setPhoneVerified(profile.phone_verified);
      setAddressVerified(profile.address_verified);
      if (profile.lat !== null && profile.lng !== null)
        setCoordinates({ lat: profile.lat, lng: profile.lng });
      if (profile.area) setArea(profile.area);
    }
  }, [profile, setArea]);

  if (authReady && !user) {
    return (
      <div className="surface mx-auto max-w-md p-6 text-center">
        <p className="text-sm font-extrabold">
          {t("Sign in to manage your account", "अकाउंट के लिए साइन इन करें")}
        </p>
        <Link
          to="/auth"
          className="press mt-4 inline-flex rounded-xl bg-primary px-5 py-2.5 text-xs font-extrabold text-primary-foreground shadow-[var(--shadow-float)]"
        >
          {t("Sign in", "साइन इन")}
        </Link>
      </div>
    );
  }

  const phoneOk = (p: string) =>
    /^[6-9]\d{9}$/.test(p.replace(/[^\d]/g, "").replace(/^91(?=\d{10}$)/, ""));

  const validate = () => {
    if (form.full_name.trim().length < 3) {
      toast.error(t("Please enter your real full name", "कृपया अपना असली पूरा नाम लिखें"));
      return false;
    }
    if (!phoneOk(form.phone)) {
      toast.error(
        t(
          "Enter a valid 10-digit mobile number starting with 6-9",
          "6-9 से शुरू होने वाला सही 10 अंकों का मोबाइल नंबर डालें",
        ),
      );
      return false;
    }
    if (!phoneVerified) {
      toast.error(
        t(
          "Verify this mobile number with OTP before saving.",
          "सेव करने से पहले इस मोबाइल नंबर को OTP से सत्यापित करें।",
        ),
      );
      return false;
    }
    const digits = form.phone.replace(/[^\d]/g, "").slice(-10);
    if (/^(\d)\1{9}$/.test(digits) || digits === "1234567890" || digits === "0000000000") {
      toast.error(
        t(
          "This number looks invalid. Please enter a real 10-digit number.",
          "यह नंबर अमान्य लग रहा है। कृपया 10 अंकों का नंबर डालें।",
        ),
      );
      return false;
    }
    if (form.address.trim().length < 10) {
      toast.error(
        t(
          "Address must include house no., street and landmark",
          "पते में मकान नं., गली और लैंडमार्क होना चाहिए",
        ),
      );
      return false;
    }
    if (!addressVerified || !coordinates) {
      toast.error(
        t(
          "Verify your live location before saving the address.",
          "पता सेव करने से पहले अपनी वर्तमान लोकेशन सत्यापित करें।",
        ),
      );
      return false;
    }
    return true;
  };

  const normalizedPhone = () => {
    const digits = form.phone.replace(/\D/g, "");
    return digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
  };

  const sendPhoneOtp = async () => {
    const phone = normalizedPhone();
    if (!phoneOk(phone)) {
      toast.error(
        t("Enter a valid 10-digit mobile number first.", "पहले सही 10 अंकों का मोबाइल नंबर डालें।"),
      );
      return;
    }
    if (!firebaseEnabled) {
      toast.error(
        t(
          "Phone verification is not configured yet. Add the Firebase web app settings.",
          "फोन सत्यापन अभी सेट नहीं है। Firebase वेब ऐप सेटिंग जोड़ें।",
        ),
      );
      return;
    }
    setPhoneBusy(true);
    try {
      await sendFirebaseOtp(phone, "phone-otp-recaptcha");
      setPhonePending(true);
      setPhoneVerified(false);
      toast.success(t("OTP sent to this mobile number.", "इस मोबाइल नंबर पर OTP भेजा गया है।"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("Could not send the OTP.", "OTP नहीं भेजा जा सका।"),
      );
    } finally {
      setPhoneBusy(false);
    }
  };

  const verifyPhoneOtp = async () => {
    const phone = normalizedPhone();
    if (!/^\d{6}$/.test(phoneCode)) {
      toast.error(t("Enter the 6-digit OTP.", "6 अंकों का OTP डालें।"));
      return;
    }
    setPhoneBusy(true);
    try {
      const idToken = await confirmFirebaseOtp(phoneCode);
      let verifiedPhone = phone;
      try {
        const result = await verifyPhoneToken({ data: { idToken } });
        if (result?.phone) verifiedPhone = result.phone;
      } catch (err) {
        console.warn("verifyPhoneToken fallback:", err);
      }
      if (user?.id) {
        await supabase
          .from("profiles")
          .update({ phone: verifiedPhone, phone_verified: true })
          .eq("id", user.id);
      }
      setPhonePending(false);
      setPhoneVerified(true);
      setPhoneCode("");
      await refreshProfile();
      toast.success(t("Mobile number verified.", "मोबाइल नंबर सत्यापित हो गया।"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("OTP verification failed.", "OTP सत्यापन असफल हुआ।"),
      );
    } finally {
      setPhoneBusy(false);
    }
  };

  const verifyLocation = () => {
    if (!navigator.geolocation) {
      toast.error(
        t(
          "Location verification is not supported on this device.",
          "इस डिवाइस पर लोकेशन सत्यापन उपलब्ध नहीं है।",
        ),
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({ lat: position.coords.latitude, lng: position.coords.longitude });
        setAddressVerified(true);
        setLocating(false);
        toast.success(
          t("Live location verified for this address.", "इस पते की वर्तमान लोकेशन सत्यापित हो गई।"),
        );
      },
      () => {
        setLocating(false);
        toast.error(
          t(
            "Allow location access to verify this address.",
            "पता सत्यापित करने के लिए लोकेशन की अनुमति दें।",
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const save = async () => {
    if (!user) return;
    if (!validate()) return;
    setSaving(true);
    await updateProfile({
      full_name: form.full_name.trim(),
      phone: normalizedPhone(),
      address: form.address.trim(),
      area,
      language: lang,
      address_verified: true,
      lat: coordinates?.lat ?? null,
      lng: coordinates?.lng ?? null,
    });
    setSaving(false);
    toast.success(t("Profile saved", "प्रोफ़ाइल सेव हो गई"));
  };

  const quickTiles = [
    {
      to: "/orders" as const,
      icon: Package,
      label: t("Your orders", "आपके ऑर्डर"),
      sub: t("Track & reorder", "ट्रैक व रीऑर्डर"),
    },
    {
      to: "/subscriptions" as const,
      icon: Milk,
      label: t("8 AM Plans", "8 AM प्लान"),
      sub: t("Manage dairy & fresh", "डेयरी व फ्रेश मैनेज"),
    },
    {
      to: "/help" as const,
      icon: HelpCircle,
      label: t("Need help?", "मदद चाहिए?"),
      sub: t("FAQs & support", "सपोर्ट"),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Blinkit-style Soft Gradient "Your account" Header */}
      <div className="gradient-hero overflow-hidden rounded-3xl p-5 text-primary-foreground shadow-[var(--shadow-lift)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber">
              {t("Your account", "आपका अकाउंट")}
            </p>
            <h1 className="mt-0.5 text-2xl font-black tracking-tight">
              {profile?.full_name || user?.email}
            </h1>
            <p className="mt-0.5 text-xs opacity-90">
              {profile?.phone ? `+91 ${profile.phone}` : user?.email}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-primary-foreground/15 px-3.5 py-2.5 backdrop-blur">
            <Wallet className="h-5 w-5 text-amber" />
            <div className="leading-tight">
              <p className="text-[10px] font-bold uppercase opacity-80">{t("Wallet", "वॉलेट")}</p>
              <p className="text-base font-black tabular-nums">
                {rupees(Number(profile?.wallet_balance ?? 0))}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Blinkit Square Quick-Action Tiles */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {quickTiles.map(({ to, icon: Icon, label, sub }) => (
          <Link
            key={to}
            to={to}
            className="press surface hover-lift flex flex-col items-center gap-1.5 p-3 text-center sm:p-4"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-soft text-primary">
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-xs font-extrabold tracking-tight text-foreground">{label}</span>
            <span className="hidden text-[10.5px] font-medium text-muted-foreground sm:block">
              {sub}
            </span>
          </Link>
        ))}
      </div>

      {/* Appearance & Language Row */}
      <div className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={toggleTheme}
          className="press flex items-center gap-2.5 text-sm font-bold text-foreground"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-muted text-foreground">
            {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </span>
          <span>
            {t("Appearance", "थीम")} · {theme === "dark" ? t("Dark", "डार्क") : t("Light", "लाइट")}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setLang(lang === "en" ? "hi" : "en")}
          className="press rounded-xl bg-primary px-3.5 py-1.5 text-xs font-extrabold text-primary-foreground shadow-soft"
        >
          {lang === "en" ? "English / हिंदी" : "हिंदी / English"}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        {/* Delivery Details + OTP + GPS Verification */}
        <div className="surface p-4 sm:p-5">
          <p className="text-sm font-extrabold">{t("Delivery details", "डिलीवरी विवरण")}</p>
          <div className="mt-3 space-y-2.5">
            <input
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder={t("Full name", "पूरा नाम")}
              className="h-10 w-full rounded-xl border border-border bg-muted/40 px-3 text-sm outline-none focus:border-primary"
            />
            <input
              value={form.phone}
              onChange={(e) => {
                setForm({ ...form, phone: e.target.value });
                setPhoneVerified(false);
                setPhonePending(false);
              }}
              placeholder={t("Phone", "फोन")}
              className="h-10 w-full rounded-xl border border-border bg-muted/40 px-3 text-sm outline-none focus:border-primary"
            />
            <div className="flex flex-wrap items-center gap-2">
              {phoneVerified ? (
                <span className="flex items-center gap-1 text-xs font-bold text-primary">
                  <CheckCircle2 className="h-4 w-4" /> {t("Phone verified", "फोन सत्यापित")}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void sendPhoneOtp()}
                  disabled={phoneBusy}
                  className="press rounded-xl border border-primary px-3 py-1.5 text-xs font-bold text-primary disabled:opacity-60"
                >
                  {phoneBusy ? t("Please wait…", "रुकिए…") : t("Send OTP", "OTP भेजें")}
                </button>
              )}
              {phonePending && (
                <>
                  <input
                    value={phoneCode}
                    onChange={(e) => setPhoneCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    placeholder={t("6-digit OTP", "6 अंकों का OTP")}
                    className="h-9 w-32 rounded-xl border border-border bg-muted/40 px-3 text-xs outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => void verifyPhoneOtp()}
                    disabled={phoneBusy}
                    className="press rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-60"
                  >
                    {t("Verify", "सत्यापित करें")}
                  </button>
                </>
              )}
            </div>
            <div id="phone-otp-recaptcha" aria-hidden="true" />
            <textarea
              value={form.address}
              onChange={(e) => {
                setForm({ ...form, address: e.target.value });
                setAddressVerified(false);
              }}
              placeholder={t("House no., street, landmark", "मकान नं., गली, लैंडमार्क")}
              className="min-h-20 w-full rounded-xl border border-border bg-muted/40 p-3 text-sm outline-none focus:border-primary"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={verifyLocation}
                disabled={locating}
                className="press flex items-center gap-1.5 rounded-xl border border-primary px-3 py-1.5 text-xs font-bold text-primary disabled:opacity-60"
              >
                <MapPin className="h-3.5 w-3.5" />{" "}
                {locating
                  ? t("Checking location…", "लोकेशन जांच रहे…")
                  : t("Verify live location", "वर्तमान लोकेशन सत्यापित करें")}
              </button>
              {addressVerified && (
                <span className="flex items-center gap-1 text-xs font-bold text-primary">
                  <CheckCircle2 className="h-4 w-4" /> {t("Location verified", "लोकेशन सत्यापित")}
                </span>
              )}
            </div>
            {coordinates && (
              <div className="space-y-1.5">
                <SinglePinMap
                  lat={coordinates.lat}
                  lng={coordinates.lng}
                  label={form.address}
                  onMovePin={(c) => {
                    setCoordinates(c);
                    setAddressVerified(true);
                    toast.success(t("Pin updated on map", "मैप पर लोकेशन अपडेट हो गई"));
                  }}
                />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${coordinates.lat},${coordinates.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block px-1 text-xs font-bold text-primary hover:underline"
                >
                  {t("Open in Google Maps", "Google Maps में खोलें")} →
                </a>
              </div>
            )}
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-muted/40 px-3 text-sm outline-none focus:border-primary"
            >
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}, Banda
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={saving}
              onClick={() => void save()}
              className="press w-full rounded-xl bg-primary py-2.5 text-sm font-extrabold text-primary-foreground shadow-[var(--shadow-float)] disabled:opacity-60"
            >
              {saving ? t("Saving…", "सेव हो रहा…") : t("Save profile", "प्रोफ़ाइल सेव करें")}
            </button>
          </div>
        </div>

        {/* Right Column: MorningMilk Daily Card & Grouped Menu */}
        <div className="space-y-4">
          <Link
            to="/subscriptions"
            className="press tile-grad-amber block rounded-2xl p-4 shadow-card transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 text-sm font-extrabold">
                <Milk className="h-4 w-4 text-primary" />{" "}
                {t("My 8 AM Subscriptions", "मेरे 8 AM सब्सक्रिप्शन")}
              </p>
              <ChevronRight className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {t(
                "Manage your daily Full Cream Milk, Cow Milk, Curd & Chaach subscriptions.",
                "अपने डेली दूध, दही और छाछ सब्सक्रिप्शन यहां देखें।",
              )}
            </p>
          </Link>

          <div className="surface divide-y divide-border overflow-hidden">
            {isAdmin && (
              <Link
                to="/admin"
                className="flex items-center justify-between px-4 py-3 text-sm font-bold hover:bg-muted/40"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />{" "}
                  {t("Admin dashboard", "एडमिन डैशबोर्ड")}
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            )}
            <Link
              to="/sell"
              className="flex items-center justify-between px-4 py-3 text-sm font-bold hover:bg-muted/40"
            >
              <span className="flex items-center gap-2.5">
                <Store className="h-4 w-4 text-primary" />{" "}
                {t("List your business", "अपना कारोबार लिस्ट करें")}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link
              to="/delivery"
              className="flex items-center justify-between px-4 py-3 text-sm font-bold hover:bg-muted/40"
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-primary" />{" "}
                {t("Delivery partner", "डिलीवरी पार्टनर")}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link
              to="/help"
              className="flex items-center justify-between px-4 py-3 text-sm font-bold hover:bg-muted/40"
            >
              <span className="flex items-center gap-2.5">
                <HelpCircle className="h-4 w-4 text-primary" />{" "}
                {t("Help & policies", "मदद और नीतियां")}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </div>

          <button
            type="button"
            onClick={async () => {
              await qc.cancelQueries();
              qc.clear();
              await signOut();
              void navigate({ to: "/auth", replace: true });
            }}
            className="press flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card py-2.5 text-sm font-bold text-destructive shadow-card hover:bg-rose-50/60"
          >
            <LogOut className="h-4 w-4" /> {t("Sign out", "साइन आउट")}
          </button>
        </div>
      </div>
    </div>
  );
}
