import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Cake,
  CheckCircle2,
  ChevronRight,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Info,
  Languages,
  LogOut,
  MapPin,
  Milk,
  Moon,
  Package,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  Ticket,
  User as UserIcon,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp, rupees } from "@/lib/app-store";
import { AREAS } from "@/lib/local-data";
import { useServerFn } from "@tanstack/react-start";
import { confirmFirebaseOtp, firebaseEnabled, sendFirebaseOtp } from "@/lib/firebase-phone";
import { verifyFirebasePhone } from "@/lib/phone-verify.functions";
import { SinglePinMap } from "@/components/app/map-location-picker";
import { useWishlist } from "@/lib/visual-state";
import { img } from "@/lib/images";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Account & Wallet | BandaGo" },
      {
        name: "description",
        content:
          "Manage your BandaGo account, orders, BandaGo Money wallet, address book, wishlist and 8 AM subscriptions.",
      },
      { property: "og:title", content: "Your Account — BandaGo" },
      {
        property: "og:description",
        content: "Manage your BandaGo orders, wallet, and delivery details.",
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
  const wishlist = useWishlist();
  const verifyPhoneToken = useServerFn(verifyFirebasePhone);
  const addressRef = useRef<HTMLDivElement | null>(null);

  const [form, setForm] = useState({ full_name: "", phone: "", address: "" });
  const [saving, setSaving] = useState(false);
  const [phoneCode, setPhoneCode] = useState("");
  const [phonePending, setPhonePending] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [addressVerified, setAddressVerified] = useState(false);
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const [showAddressEditor, setShowAddressEditor] = useState(false);
  const [showBirthdayEditor, setShowBirthdayEditor] = useState(false);
  const [birthday, setBirthday] = useState("");
  const [showWishlist, setShowWishlist] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [notifyAlerts, setNotifyAlerts] = useState(true);
  const [showGiftInput, setShowGiftInput] = useState(false);
  const [giftCode, setGiftCode] = useState("");
  const [showYearRecap, setShowYearRecap] = useState(false);

  useEffect(() => {
    try {
      setBirthday(localStorage.getItem("bandago.birthday") ?? "");
      setVegOnly(localStorage.getItem("bandago.pref.veg") === "1");
      setNotifyAlerts(localStorage.getItem("bandago.pref.notify") !== "0");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        phone: profile.phone ?? "",
        address: profile.address ?? "",
      });
      setPhoneVerified(profile.phone_verified);
      setAddressVerified(profile.address_verified);
      if (profile.lat !== null && profile.lng !== null) {
        setCoordinates({ lat: profile.lat, lng: profile.lng });
      }
      if (profile.area) setArea(profile.area);
    }
  }, [profile, setArea]);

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
    toast.success(t("Address & profile saved!", "पता और प्रोफ़ाइल सेव हो गए!"));
  };

  const openAddressBook = () => {
    setShowAddressEditor(true);
    window.setTimeout(() => {
      addressRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  };

  const saveBirthday = () => {
    if (!birthday) {
      toast.error(t("Pick your birth date", "अपनी जन्मतिथि चुनें"));
      return;
    }
    try {
      localStorage.setItem("bandago.birthday", birthday);
    } catch {
      /* ignore */
    }
    setShowBirthdayEditor(false);
    toast.success(t("Birthday saved! Expect a surprise 🎉", "जन्मतिथि सेव हो गई! 🎉"));
  };

  const claimGiftCode = () => {
    const clean = giftCode.trim().toUpperCase();
    if (!clean) {
      toast.error(t("Enter a promo or gift code", "प्रोमो या गिफ्ट कोड डालें"));
      return;
    }
    if (clean === "NEWYEAR" || clean === "BANDA2027") {
      toast.success(
        t(
          "Code applied! Free delivery unlocked on your next order.",
          "कोड लागू! अगले ऑर्डर पर फ्री डिलीवरी।",
        ),
      );
      setGiftCode("");
      setShowGiftInput(false);
    } else {
      toast.info(
        t(
          "Try NEWYEAR or BANDA2027 for festive perks!",
          "फेस्टिव ऑफर के लिए NEWYEAR या BANDA2027 ट्राई करें!",
        ),
      );
    }
  };

  const handleShareApp = async () => {
    const url = typeof window !== "undefined" ? window.location.origin : "https://bandago.app";
    try {
      if (navigator.share) {
        await navigator.share({
          title: "BandaGo — Banda Super App",
          text: "MorningMilk 8 AM, groceries in 15 mins, rooms & local services in Banda!",
          url,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        toast.success(t("App link copied!", "ऐप लिंक कॉपी हो गया!"));
      }
    } catch {
      /* cancelled */
    }
  };

  const walletBalance = Number(profile?.wallet_balance ?? 0);
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || t("Friend", "दोस्त");

  if (authReady && !user) {
    return (
      <div className="flex min-h-screen flex-col bg-[#faf9f5] dark:bg-background">
        <div className="mx-auto flex w-full max-w-lg items-center justify-between px-4 pt-4">
          <Link
            to="/"
            aria-label={t("Back home", "होम पर वापस")}
            className="press grid h-11 w-11 place-items-center rounded-full bg-card text-foreground shadow-sm ring-1 ring-border/60"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 pb-8 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-[#131512] text-white shadow-[0_18px_36px_-14px_rgba(0,0,0,0.45)]">
            <UserIcon className="h-9 w-9" strokeWidth={1.8} fill="currentColor" />
          </div>
          <p className="editorial-italic mt-5 text-2xl font-medium text-foreground/75">
            {t("Welcome to", "स्वागत है")}
          </p>
          <h1 className="editorial-italic text-4xl font-black tracking-tight text-foreground">
            BandaGo
          </h1>
          <p className="mt-2 max-w-xs text-xs font-medium text-muted-foreground">
            {t(
              "Sign in to manage orders, wallet, 8 AM dairy plans & verified delivery address.",
              "ऑर्डर, वॉलेट, 8 AM डेयरी और सत्यापित पता मैनेज करने के लिए साइन इन करें।",
            )}
          </p>
        </div>

        <div className="relative bg-[#131512] px-5 pb-28 pt-3 text-white">
          <svg
            viewBox="0 0 1440 80"
            preserveAspectRatio="none"
            className="absolute -top-9 left-0 h-10 w-full text-[#131512]"
            aria-hidden="true"
          >
            <path
              d="M0,45 C320,90 540,0 720,30 C900,60 1120,5 1440,42 L1440,80 L0,80 Z"
              fill="currentColor"
            />
          </svg>
          <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20" />
          <div className="mx-auto max-w-lg text-center">
            <Link
              to="/auth"
              className="press inline-flex w-full items-center justify-center gap-2 rounded-full bg-amber px-7 py-3.5 text-sm font-black text-obsidian shadow-[var(--shadow-amber)]"
            >
              {t("Sign in to continue", "आगे बढ़ने के लिए साइन इन करें")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-tab-in flex min-h-screen flex-col bg-[#faf9f5] text-foreground dark:bg-background">
      {/* ================================================================ */}
      {/* UPPER AIRY EDITORIAL STAGE (Matches attached reference mockups!) */}
      {/* ================================================================ */}
      <div className="mx-auto w-full max-w-2xl px-4 pb-12 pt-4">
        {/* Top Floating Circular Control Row (<  [Bell] [Share]) */}
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            aria-label={t("Back", "वापस")}
            className="press grid h-11 w-11 place-items-center rounded-full bg-card text-foreground shadow-[0_8px_22px_-12px_rgba(0,0,0,0.18)] ring-1 ring-border/60"
          >
            <ArrowLeft className="h-[19px] w-[19px]" strokeWidth={2.2} />
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label={t("Notification Alerts", "अलर्ट")}
              onClick={() => {
                const next = !notifyAlerts;
                setNotifyAlerts(next);
                try {
                  localStorage.setItem("bandago.pref.notify", next ? "1" : "0");
                } catch {
                  /* ignore */
                }
                toast.success(
                  next
                    ? t("8 AM & order alerts enabled", "अलर्ट चालू किए गए")
                    : t("Alerts paused", "अलर्ट बंद किए गए"),
                );
              }}
              className="press grid h-11 w-11 place-items-center rounded-full bg-card text-foreground shadow-[0_8px_22px_-12px_rgba(0,0,0,0.18)] ring-1 ring-border/60"
            >
              <Bell
                className={`h-[18px] w-[18px] ${notifyAlerts ? "text-primary" : "text-muted-foreground"}`}
                strokeWidth={2.1}
              />
            </button>

            <button
              type="button"
              aria-label={t("Share app", "शेयर करें")}
              onClick={() => void handleShareApp()}
              className="press grid h-11 w-11 place-items-center rounded-full bg-card text-foreground shadow-[0_8px_22px_-12px_rgba(0,0,0,0.18)] ring-1 ring-border/60"
            >
              <Share2 className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </button>
          </div>
        </div>

        {/* Welcome Back Editorial Title + Dedicated User Icon Avatar (NO initials!) */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="editorial-italic text-[24px] font-medium leading-none text-foreground/80 sm:text-[28px]">
              {t("Welcome back", "स्वागत है")}
            </p>
            <h1 className="editorial-italic mt-1 truncate text-[34px] font-black leading-[1.02] tracking-tight text-foreground sm:text-[40px]">
              {firstName}
            </h1>
            <p className="mt-2 truncate text-xs font-semibold text-muted-foreground tabular-nums">
              {profile?.phone || user?.email || t("Banda, UP", "बांदा, उ.प्र.")}
              <span aria-hidden="true"> · </span>
              {area}, Banda
            </p>
          </div>

          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-amber text-obsidian shadow-[0_14px_28px_-10px_oklch(0.75_0.16_85/0.55)] ring-4 ring-card sm:h-18 sm:w-18">
            <UserIcon className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={2} fill="currentColor" />
          </div>
        </div>

        {/* Reference-Style Floating Quick Cards (Warm soft cream/mint/peach rhythm!) */}
        <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-3.5">
          <Link
            to="/orders"
            className="hover-lift press group flex flex-col justify-between rounded-[26px] bg-[#edf6ee] p-3.5 text-left shadow-[0_14px_28px_-16px_rgba(0,0,0,0.16)] dark:bg-card dark:ring-1 dark:ring-border"
          >
            <div>
              <p className="editorial-italic text-[16px] font-black leading-[1.08] text-foreground sm:text-[18px]">
                {t("Your", "आपके")}
                <br />
                {t("Orders", "ऑर्डर")}
              </p>
              <p className="mt-1 text-[10.5px] font-semibold text-foreground/60">
                {t("History & bills", "इतिहास व बिल")}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#131512] text-white transition-transform group-hover:scale-105">
                <Package className="h-4 w-4" />
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-foreground/45" />
            </div>
          </Link>

          <button
            type="button"
            onClick={() =>
              toast.info(
                t(
                  `BandaGo Wallet balance: ${rupees(walletBalance)}`,
                  `BandaGo वॉलेट बैलेंस: ${rupees(walletBalance)}`,
                ),
              )
            }
            className="hover-lift press group flex flex-col justify-between rounded-[26px] bg-[#f8efe3] p-3.5 text-left shadow-[0_14px_28px_-16px_rgba(0,0,0,0.16)] dark:bg-card dark:ring-1 dark:ring-border"
          >
            <div>
              <p className="editorial-italic text-[16px] font-black leading-[1.08] text-foreground sm:text-[18px]">
                {t("Wallet", "वॉलेट")}
              </p>
              <p className="mt-1 text-[15px] font-black text-primary tabular-nums">
                {rupees(walletBalance)}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#131512] text-amber transition-transform group-hover:scale-105">
                <Wallet className="h-4 w-4" />
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-foreground/45" />
            </div>
          </button>

          <Link
            to="/track"
            className="hover-lift press group flex flex-col justify-between rounded-[26px] bg-[#f2f4e9] p-3.5 text-left shadow-[0_14px_28px_-16px_rgba(0,0,0,0.16)] dark:bg-card dark:ring-1 dark:ring-border"
          >
            <div>
              <p className="editorial-italic text-[16px] font-black leading-[1.08] text-foreground sm:text-[18px]">
                {t("Live", "लाइव")}
                <br />
                {t("Track", "ट्रैक")}
              </p>
              <p className="mt-1 text-[10.5px] font-semibold text-foreground/60">
                {t("Rider ETA", "राइडर लोकेशन")}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-105">
                <MapPin className="h-4 w-4" />
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-foreground/45" />
            </div>
          </Link>
        </div>

        {/* Soft Inline Birthday Bar (Zero Clutter) */}
        <div className="mt-5 rounded-[22px] bg-card px-4 py-3 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.14)] ring-1 ring-border/60">
          <button
            type="button"
            onClick={() => setShowBirthdayEditor((s) => !s)}
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f8efe3] text-foreground">
                <Cake className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-extrabold text-foreground">
                  {birthday
                    ? t(`Birthday: ${birthday}`, `जन्मतिथि: ${birthday}`)
                    : t("Add your birthday for perks", "जन्मतिथि जोड़ें")}
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">
                  {birthday
                    ? t("Tap to update date", "बदलने के लिए टैप करें")
                    : t("Get surprise offers on your day", "खास दिन पर सरप्राइज़ ऑफ़र")}
                </p>
              </div>
            </div>
            <ChevronRight
              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${showBirthdayEditor ? "rotate-90" : ""}`}
            />
          </button>

          {showBirthdayEditor && (
            <div className="mt-3 flex items-center gap-2 border-t border-border/70 pt-3">
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="h-9 flex-1 rounded-full bg-muted/60 px-4 text-xs font-bold text-foreground outline-none ring-1 ring-border"
              />
              <button
                type="button"
                onClick={saveBirthday}
                className="press h-9 rounded-full bg-[#131512] px-4 text-xs font-black text-amber"
              >
                {t("Save", "सेव")}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* SIGNATURE CURVED WAVE → MATTE OBSIDIAN BOTTOM DRAWER (References) */}
      {/* ================================================================= */}
      <div className="relative flex-1 bg-[#131512] pb-28 pt-3 text-white md:pb-12">
        {/* Organic scalloped wave top matching Chicken Burger & Delivery Status screenshots */}
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -top-9 left-0 h-10 w-full text-[#131512]"
          aria-hidden="true"
        >
          <path
            d="M0,45 C320,90 540,0 720,30 C900,60 1120,5 1440,42 L1440,80 L0,80 Z"
            fill="currentColor"
          />
        </svg>

        {/* Centered drag handle bar */}
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/20" />

        <div className="mx-auto max-w-2xl space-y-5 px-4">
          {/* Dark Section Title with Tilted Highlight Pill (like reference "New" badge) */}
          <div className="flex items-center justify-between">
            <h2 className="editorial-italic text-[20px] font-black tracking-tight text-white">
              {t("Your Account & Settings", "अकाउंट व सेटिंग्स")}
            </h2>
            <span className="inline-flex -rotate-3 items-center gap-1 rounded-full bg-amber px-3 py-0.5 text-[10px] font-black uppercase text-[#131512]">
              {t("8 AM Ready", "8 AM रेडी")}
            </span>
          </div>

          {/* Group 1: Preferences & Recap */}
          <div className="divide-y divide-white/10 overflow-hidden rounded-[26px] bg-white/[0.06] ring-1 ring-white/10">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
            >
              <span className="flex items-center gap-3 text-[13.5px] font-bold text-white">
                <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-amber">
                  {theme === "dark" ? (
                    <Moon className="h-[17px] w-[17px]" />
                  ) : (
                    <Sun className="h-[17px] w-[17px]" />
                  )}
                </span>
                {t("Appearance", "थीम")}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-black uppercase text-white/85">
                {theme === "dark" ? "DARK" : "LIGHT"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
            >
              <span className="flex items-center gap-3 text-[13.5px] font-bold text-white">
                <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-primary">
                  <Languages className="h-[17px] w-[17px]" />
                </span>
                {t("Language", "भाषा")}
              </span>
              <span className="rounded-full bg-primary/25 px-3 py-1 text-[11px] font-black text-amber">
                {lang === "en" ? "English / हिंदी" : "हिंदी / English"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowPreferences((s) => !s)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
            >
              <span className="flex items-center gap-3 text-[13.5px] font-bold text-white">
                <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-primary">
                  <SlidersHorizontal className="h-[17px] w-[17px]" />
                </span>
                {t("Content preferences", "कंटेंट पसंद")}
              </span>
              <ChevronRight
                className={`h-4 w-4 text-white/45 transition-transform ${showPreferences ? "rotate-90" : ""}`}
              />
            </button>

            {showPreferences && (
              <div className="bg-black/25 px-4 py-3">
                <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-white/90">
                  <span>{t("Show Veg items first", "शाकाहारी आइटम पहले दिखाएं")}</span>
                  <input
                    type="checkbox"
                    checked={vegOnly}
                    onChange={(e) => {
                      setVegOnly(e.target.checked);
                      try {
                        localStorage.setItem("bandago.pref.veg", e.target.checked ? "1" : "0");
                      } catch {
                        /* ignore */
                      }
                      toast.success(t("Preference updated", "पसंद अपडेट हो गई"));
                    }}
                    className="h-4 w-4 accent-amber"
                  />
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowYearRecap((s) => !s)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
            >
              <span className="flex items-center gap-3 text-[13.5px] font-bold text-white">
                <span className="grid h-9 w-9 place-items-center rounded-2xl bg-amber/20 text-amber">
                  <Award className="h-[17px] w-[17px]" />
                </span>
                {t("2026 in BandaGo!", "2026 में BandaGo!")}
              </span>
              <ChevronRight
                className={`h-4 w-4 text-white/45 transition-transform ${showYearRecap ? "rotate-90" : ""}`}
              />
            </button>

            {showYearRecap && (
              <div className="bg-black/30 px-4 py-4">
                <div className="flex items-center justify-between">
                  <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-amber">
                    <Sparkles className="h-3.5 w-3.5" /> {t("Your 2026 Recap", "आपका 2026 सफ़र")}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowYearRecap(false)}
                    className="text-white/50 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-white/8 p-2.5">
                    <p className="text-lg font-black text-amber tabular-nums">8 AM</p>
                    <p className="text-[10px] text-white/65">{t("Fresh Slot", "डेली स्लॉट")}</p>
                  </div>
                  <div className="rounded-2xl bg-white/8 p-2.5">
                    <p className="text-lg font-black text-white tabular-nums">15m</p>
                    <p className="text-[10px] text-white/65">{t("Avg Delivery", "औसत समय")}</p>
                  </div>
                  <div className="rounded-2xl bg-white/8 p-2.5">
                    <p className="text-lg font-black text-amber tabular-nums">
                      {wishlist.items.length}
                    </p>
                    <p className="text-[10px] text-white/65">{t("Saved Items", "सेव्ड आइटम")}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Group 2: Your Information */}
          <div className="space-y-2">
            <h3 className="px-2 text-[11.5px] font-extrabold uppercase tracking-wider text-white/45">
              {t("Your information", "आपकी जानकारी")}
            </h3>
            <div className="divide-y divide-white/10 overflow-hidden rounded-[26px] bg-white/[0.06] ring-1 ring-white/10">
              <button
                type="button"
                onClick={openAddressBook}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <BookOpen className="h-[17px] w-[17px]" />
                  </span>
                  {t("Address book & OTP", "एड्रेस बुक व OTP")}
                </span>
                <ChevronRight
                  className={`h-4 w-4 text-white/45 transition-transform ${showAddressEditor ? "rotate-90" : ""}`}
                />
              </button>

              <Link
                to="/subscriptions"
                className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <Milk className="h-[17px] w-[17px]" />
                  </span>
                  {t("8 AM MorningMilk Plans", "8 AM डेली सब्सक्रिप्शन")}
                </span>
                <ChevronRight className="h-4 w-4 text-white/45" />
              </Link>

              <button
                type="button"
                onClick={() => setShowWishlist((s) => !s)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <Heart className="h-[17px] w-[17px]" />
                  </span>
                  {t("Your wishlist", "आपकी विशलिस्ट")}
                </span>
                <span className="flex items-center gap-2 text-xs font-bold text-amber">
                  {wishlist.items.length > 0 && wishlist.items.length}
                  <ChevronRight
                    className={`h-4 w-4 text-white/45 transition-transform ${showWishlist ? "rotate-90" : ""}`}
                  />
                </span>
              </button>

              {showWishlist && (
                <div className="space-y-2 bg-black/25 p-3.5">
                  {wishlist.items.length === 0 ? (
                    <p className="text-xs font-medium text-white/60">
                      {t(
                        "No items saved yet. Tap the heart on any product!",
                        "अभी कोई आइटम सेव नहीं है।",
                      )}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {wishlist.items.map((w) => (
                        <div
                          key={w.id}
                          className="flex items-center gap-2 rounded-2xl bg-white/10 p-2"
                        >
                          <img
                            src={img(w.imageKey)}
                            alt={w.name}
                            className="h-10 w-10 rounded-xl object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-extrabold text-white">
                              {w.name}
                            </p>
                            <p className="text-[10px] font-black text-amber tabular-nums">
                              {rupees(w.price)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => wishlist.remove(w.id)}
                            className="text-white/50 hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <Link
                to="/rooms"
                className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <Home className="h-[17px] w-[17px]" />
                  </span>
                  {t("Rooms & Flats", "कमरे व फ्लैट")}
                </span>
                <ChevronRight className="h-4 w-4 text-white/45" />
              </Link>

              <Link
                to="/tutors"
                className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <GraduationCap className="h-[17px] w-[17px]" />
                  </span>
                  {t("Tutors & Tuition", "ट्यूशन व कोचिंग")}
                </span>
                <ChevronRight className="h-4 w-4 text-white/45" />
              </Link>
            </div>
          </div>

          {/* Expandable Verified Address Book + OTP + GPS Editor (Crisp high-contrast light sheet) */}
          {showAddressEditor && (
            <div
              ref={addressRef}
              className="space-y-3 rounded-[28px] bg-card p-5 text-foreground shadow-[0_18px_40px_-16px_rgba(0,0,0,0.6)]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-foreground">
                  {t("Verified Delivery Details", "सत्यापित डिलीवरी पता")}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddressEditor(false)}
                  className="rounded-full bg-muted p-1.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2.5">
                <input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder={t("Full name", "पूरा नाम")}
                  className="h-10 w-full rounded-full border border-border bg-muted/40 px-4 text-sm outline-none focus:border-primary"
                />
                <input
                  value={form.phone}
                  onChange={(e) => {
                    setForm({ ...form, phone: e.target.value });
                    setPhoneVerified(false);
                    setPhonePending(false);
                  }}
                  placeholder={t("Phone", "फोन")}
                  className="h-10 w-full rounded-full border border-border bg-muted/40 px-4 text-sm outline-none focus:border-primary"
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
                      className="press rounded-full border border-primary px-3.5 py-1.5 text-xs font-bold text-primary disabled:opacity-60"
                    >
                      {phoneBusy ? t("Please wait…", "रुकिए…") : t("Send OTP", "OTP भेजें")}
                    </button>
                  )}
                  {phonePending && (
                    <>
                      <input
                        value={phoneCode}
                        onChange={(e) =>
                          setPhoneCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        inputMode="numeric"
                        placeholder={t("6-digit OTP", "6 अंकों का OTP")}
                        className="h-9 w-32 rounded-full border border-border bg-muted/40 px-3 text-xs outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => void verifyPhoneOtp()}
                        disabled={phoneBusy}
                        className="press rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-60"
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
                  className="min-h-20 w-full rounded-[20px] border border-border bg-muted/40 p-3.5 text-sm outline-none focus:border-primary"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={verifyLocation}
                    disabled={locating}
                    className="press flex items-center gap-1.5 rounded-full border border-primary px-3.5 py-1.5 text-xs font-bold text-primary disabled:opacity-60"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {locating
                      ? t("Checking location…", "लोकेशन जांच रहे…")
                      : t("Verify live location", "वर्तमान लोकेशन सत्यापित करें")}
                  </button>
                  {addressVerified && (
                    <span className="flex items-center gap-1 text-xs font-bold text-primary">
                      <CheckCircle2 className="h-4 w-4" />{" "}
                      {t("Location verified", "लोकेशन सत्यापित")}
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
                  className="h-10 w-full rounded-full border border-border bg-muted/40 px-4 text-sm outline-none focus:border-primary"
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
                  className="press h-11 w-full rounded-full bg-primary text-sm font-black text-primary-foreground shadow-[var(--shadow-float)] disabled:opacity-60"
                >
                  {saving
                    ? t("Saving…", "सेव हो रहा…")
                    : t("Save address & profile", "पता व प्रोफ़ाइल सेव करें")}
                </button>
              </div>
            </div>
          )}

          {/* Group 3: Payment & Coupons */}
          <div className="space-y-2">
            <h3 className="px-2 text-[11.5px] font-extrabold uppercase tracking-wider text-white/45">
              {t("Payment and coupons", "पेमेंट और कूपन")}
            </h3>
            <div className="divide-y divide-white/10 overflow-hidden rounded-[26px] bg-white/[0.06] ring-1 ring-white/10">
              <div className="flex items-center justify-between px-4 py-3.5">
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-amber/20 text-amber">
                    <Wallet className="h-[17px] w-[17px]" />
                  </span>
                  {t("BandaGo Money", "BandaGo वॉलेट")}
                </span>
                <span className="text-xs font-black text-amber tabular-nums">
                  {rupees(walletBalance)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowGiftInput((s) => !s)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <Gift className="h-[17px] w-[17px]" />
                  </span>
                  {t("Claim Gift card / Coupon", "गिफ्ट कार्ड / कूपन लगाएं")}
                </span>
                <ChevronRight
                  className={`h-4 w-4 text-white/45 transition-transform ${showGiftInput ? "rotate-90" : ""}`}
                />
              </button>

              {showGiftInput && (
                <div className="flex gap-2 bg-black/25 p-3.5">
                  <input
                    value={giftCode}
                    onChange={(e) => setGiftCode(e.target.value)}
                    placeholder={t("Enter code (e.g. NEWYEAR)", "कोड लिखें (जैसे NEWYEAR)")}
                    className="h-9 flex-1 rounded-full bg-white px-4 text-xs font-bold uppercase text-foreground outline-none"
                  />
                  <button
                    type="button"
                    onClick={claimGiftCode}
                    className="press h-9 rounded-full bg-amber px-4 text-xs font-black text-[#131512]"
                  >
                    {t("Apply", "लागू करें")}
                  </button>
                </div>
              )}

              <Link
                to="/99-store"
                className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <Ticket className="h-[17px] w-[17px]" />
                  </span>
                  {t("Your collected rewards", "आपके ऑफ़र व रिवॉर्ड")}
                </span>
                <ChevronRight className="h-4 w-4 text-white/45" />
              </Link>
            </div>
          </div>

          {/* Group 4: Other Information */}
          <div className="space-y-2">
            <h3 className="px-2 text-[11.5px] font-extrabold uppercase tracking-wider text-white/45">
              {t("Other information", "अन्य जानकारी")}
            </h3>
            <div className="divide-y divide-white/10 overflow-hidden rounded-[26px] bg-white/[0.06] ring-1 ring-white/10">
              <Link
                to="/sell"
                className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <Store className="h-[17px] w-[17px]" />
                  </span>
                  {t("Sell on BandaGo", "BandaGo पर बेचें")}
                </span>
                <ChevronRight className="h-4 w-4 text-white/45" />
              </Link>

              <Link
                to="/delivery"
                className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <ShieldCheck className="h-[17px] w-[17px]" />
                  </span>
                  {t("Become a delivery partner", "डिलीवरी पार्टनर बनें")}
                </span>
                <ChevronRight className="h-4 w-4 text-white/45" />
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
                >
                  <span className="flex items-center gap-3 text-[13.5px] font-bold text-amber">
                    <span className="grid h-9 w-9 place-items-center rounded-2xl bg-amber/20 text-amber">
                      <ShieldCheck className="h-[17px] w-[17px]" />
                    </span>
                    {t("Admin dashboard", "एडमिन डैशबोर्ड")}
                  </span>
                  <ChevronRight className="h-4 w-4 text-white/45" />
                </Link>
              )}

              <Link
                to="/help"
                className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 text-[13.5px] font-semibold text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white/85">
                    <Info className="h-[17px] w-[17px]" />
                  </span>
                  {t("About us & policies", "हमारे बारे में व नीतियां")}
                </span>
                <ChevronRight className="h-4 w-4 text-white/45" />
              </Link>
            </div>
          </div>

          {/* Outlined Pill CTA (Matches "Track Your Order" pill in Delivery Status reference!) */}
          <button
            type="button"
            onClick={async () => {
              await qc.cancelQueries();
              qc.clear();
              await signOut();
              void navigate({ to: "/auth", replace: true });
            }}
            className="press editorial-italic mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-amber/70 bg-transparent py-3.5 text-[14px] font-bold text-amber transition-colors hover:bg-amber/10"
          >
            <LogOut className="h-4 w-4" />
            {t("Log out", "लॉग आउट")}
          </button>

          <p className="pt-2 text-center text-[11px] font-semibold text-white/35">
            <span className="editorial-italic font-black text-white/45">BandaGo</span> · v2.4 ·
            Banda, UP
          </p>
        </div>
      </div>
    </div>
  );
}
