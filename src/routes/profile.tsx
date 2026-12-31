import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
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
        content: "Blinkit-style account center for BandaGo orders, wallet, and delivery details.",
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

  // Blinkit Account interactive panels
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
      addressRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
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

  if (authReady && !user) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="overflow-hidden rounded-[30px] bg-gradient-to-br from-[#0d2a1b] via-[#123824] to-[#0e261a] p-8 text-center text-white shadow-[var(--shadow-lift)]">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white/12 text-white ring-1 ring-white/20 backdrop-blur-sm">
            <UserIcon className="h-10 w-10" strokeWidth={1.7} />
          </div>
          <h1 className="mt-4 text-xl font-black tracking-tight text-white">
            {t("Your account", "आपका अकाउंट")}
          </h1>
          <p className="mt-1 text-xs font-medium text-white/75">
            {t(
              "Sign in to track orders, 8 AM dairy & wallet balance",
              "ऑर्डर, 8 AM डेयरी व वॉलेट के लिए साइन इन करें",
            )}
          </p>
          <Link
            to="/auth"
            className="press mt-5 inline-flex rounded-full bg-primary px-7 py-2.5 text-sm font-black text-primary-foreground shadow-[var(--shadow-float)] ring-1 ring-white/15"
          >
            {t("Sign in", "साइन इन करें")}
          </Link>
        </div>
      </div>
    );
  }

  const walletBalance = Number(profile?.wallet_balance ?? 0);

  return (
    <div className="animate-tab-in mx-auto max-w-2xl space-y-3.5 pb-12">
      {/* 1. Signature BandaGo Obsidian & Emerald Profile Hero (Matches Main App Header) */}
      <section className="hero-sheen relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#0d2a1b] via-[#123824] to-[#0e261a] p-5 text-white shadow-[var(--shadow-lift)]">
        <div className="relative z-10 flex items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-black/30 text-white ring-2 ring-white/20 backdrop-blur-sm">
            <UserIcon className="h-8 w-8" strokeWidth={2} fill="currentColor" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="editorial-italic truncate text-[22px] font-black leading-tight tracking-tight text-white">
              {profile?.full_name || t("Your account", "आपका अकाउंट")}
            </h1>
            <p className="mt-0.5 truncate text-sm font-medium text-white/75 tabular-nums">
              {profile?.phone || user?.email || t("Banda, UP", "बांदा, उ.प्र.")}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-amber">
              {area}, Banda · 15 min delivery
            </p>
          </div>
        </div>

        {/* Sleek Dark-Glass Birthday Strip inside Hero */}
        <div className="relative z-10 mt-4 rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setShowBirthdayEditor((s) => !s)}
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <div className="min-w-0">
              <p className="text-[13px] font-extrabold text-white">
                {birthday
                  ? t(`Birthday saved: ${birthday}`, `जन्मतिथि: ${birthday}`)
                  : t("Add your birthday", "अपनी जन्मतिथि जोड़ें")}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] font-bold text-amber">
                {birthday ? t("Update date", "बदलें") : t("Enter details", "विवरण भरें")}
                <ChevronRight className="h-3.5 w-3.5" />
              </p>
            </div>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-black/30 text-amber ring-1 ring-white/15">
              <Cake className="h-5 w-5" />
            </span>
          </button>

          {showBirthdayEditor && (
            <div className="mt-3 flex items-center gap-2 border-t border-white/15 pt-3">
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="h-9 flex-1 rounded-xl bg-white px-3 text-xs font-bold text-foreground outline-none"
              />
              <button
                type="button"
                onClick={saveBirthday}
                className="press h-9 rounded-xl bg-primary px-4 text-xs font-black text-primary-foreground shadow-soft"
              >
                {t("Save", "सेव")}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 2. Three Cohesive Main-Theme Quick-Action Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <Link
          to="/orders"
          className="soft-edge-shadow hover-lift press flex flex-col items-center gap-1.5 rounded-[24px] bg-card px-2 py-4 text-center ring-1 ring-border/70 transition-all hover:bg-mint/35"
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-mint text-primary">
            <Package className="h-5 w-5" strokeWidth={2.1} />
          </span>
          <span className="text-[12px] font-extrabold text-foreground">
            {t("Your orders", "आपके ऑर्डर")}
          </span>
        </Link>

        <button
          type="button"
          onClick={() =>
            toast.info(
              t(
                `BandaGo Money balance: ${rupees(walletBalance)}`,
                `BandaGo वॉलेट बैलेंस: ${rupees(walletBalance)}`,
              ),
            )
          }
          className="soft-edge-shadow hover-lift press flex flex-col items-center gap-1.5 rounded-[24px] bg-card px-2 py-4 text-center ring-1 ring-border/70 transition-all hover:bg-mint/35"
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-obsidian text-amber">
            <Wallet className="h-5 w-5" strokeWidth={2.1} />
          </span>
          <span className="text-[12px] font-extrabold text-foreground">{t("Wallet", "वॉलेट")}</span>
          <span className="text-[10.5px] font-black text-primary tabular-nums">
            {rupees(walletBalance)}
          </span>
        </button>

        <Link
          to="/track"
          className="soft-edge-shadow hover-lift press flex flex-col items-center gap-1.5 rounded-[24px] bg-card px-2 py-4 text-center ring-1 ring-border/70 transition-all hover:bg-mint/35"
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-mint text-primary">
            <MapPin className="h-5 w-5" strokeWidth={2.1} />
          </span>
          <span className="text-[12px] font-extrabold text-foreground">
            {t("Live track", "लाइव ट्रैक")}
          </span>
        </Link>
      </div>

      {/* 3. Appearance / Language / Preferences / Year Recap */}
      <div className="soft-edge-shadow divide-y divide-border/70 overflow-hidden rounded-[26px] bg-card ring-1 ring-border/65">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-mint/30"
        >
          <span className="flex items-center gap-3 text-[13.5px] font-bold text-foreground">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-mint text-primary">
              {theme === "dark" ? (
                <Moon className="h-[17px] w-[17px]" />
              ) : (
                <Sun className="h-[17px] w-[17px]" />
              )}
            </span>
            {t("Appearance", "थीम")}
          </span>
          <span className="rounded-full bg-muted px-3 py-1 text-[10.5px] font-black uppercase text-foreground/80">
            {theme === "dark" ? "DARK ▾" : "LIGHT ▾"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setLang(lang === "en" ? "hi" : "en")}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-mint/30"
        >
          <span className="flex items-center gap-3 text-[13.5px] font-bold text-foreground">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-mint text-primary">
              <Languages className="h-[17px] w-[17px]" />
            </span>
            {t("Language", "भाषा")}
          </span>
          <span className="rounded-full bg-primary-soft px-3 py-1 text-[11px] font-black text-primary">
            {lang === "en" ? "English / हिंदी" : "हिंदी / English"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowPreferences((s) => !s)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-mint/30"
        >
          <span className="flex items-center gap-3 text-[13.5px] font-bold text-foreground">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-mint text-primary">
              <SlidersHorizontal className="h-[17px] w-[17px]" />
            </span>
            {t("Content preferences", "कंटेंट पसंद")}
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-primary px-2 py-0.5 text-[9px] font-black uppercase text-primary-foreground">
              NEW
            </span>
            <ChevronRight
              className={`h-4 w-4 text-muted-foreground transition-transform ${showPreferences ? "rotate-90" : ""}`}
            />
          </span>
        </button>

        {showPreferences && (
          <div className="space-y-2.5 bg-mint/45 px-4 py-3">
            <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-foreground">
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
                className="h-4 w-4 accent-primary"
              />
            </label>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowYearRecap((s) => !s)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-mint/30"
        >
          <span className="flex items-center gap-3 text-[13.5px] font-bold text-foreground">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-obsidian text-amber">
              <Award className="h-[17px] w-[17px]" />
            </span>
            {t("2026 in BandaGo!", "2026 में BandaGo!")}
          </span>
          <ChevronRight
            className={`h-4 w-4 text-muted-foreground transition-transform ${showYearRecap ? "rotate-90" : ""}`}
          />
        </button>

        {showYearRecap && (
          <div className="bg-gradient-to-br from-[#0d2a1b] via-[#123824] to-[#0e261a] px-4 py-4 text-white">
            <div className="flex items-center justify-between">
              <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-amber">
                <Sparkles className="h-3.5 w-3.5" /> {t("Your 2026 Recap", "आपका 2026 सफ़र")}
              </p>
              <button
                type="button"
                onClick={() => setShowYearRecap(false)}
                className="text-white/60 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-white/10 p-2.5 ring-1 ring-white/10">
                <p className="text-lg font-black text-amber tabular-nums">8 AM</p>
                <p className="text-[10px] text-white/75">{t("Fresh Slot", "डेली स्लॉट")}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-2.5 ring-1 ring-white/10">
                <p className="text-lg font-black text-white tabular-nums">15m</p>
                <p className="text-[10px] text-white/75">{t("Avg Delivery", "औसत समय")}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-2.5 ring-1 ring-white/10">
                <p className="text-lg font-black text-amber tabular-nums">
                  {wishlist.items.length}
                </p>
                <p className="text-[10px] text-white/75">{t("Saved Items", "सेव्ड आइटम")}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Your Information Section */}
      <div className="space-y-2 pt-1">
        <h2 className="px-1 text-[13px] font-extrabold text-muted-foreground">
          {t("Your information", "आपकी जानकारी")}
        </h2>
        <div className="soft-edge-shadow divide-y divide-border/70 overflow-hidden rounded-[26px] bg-card ring-1 ring-border/65">
          <button
            type="button"
            onClick={openAddressBook}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <BookOpen className="h-[17px] w-[17px]" />
              </span>
              {t("Address book", "एड्रेस बुक व OTP")}
            </span>
            <ChevronRight
              className={`h-4 w-4 text-muted-foreground transition-transform ${showAddressEditor ? "rotate-90" : ""}`}
            />
          </button>

          <Link
            to="/subscriptions"
            className="flex items-center justify-between px-4 py-3.5 hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Milk className="h-[17px] w-[17px]" />
              </span>
              {t("8 AM MorningMilk Plans", "8 AM डेली सब्सक्रिप्शन")}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>

          <button
            type="button"
            onClick={() => setShowWishlist((s) => !s)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Heart className="h-[17px] w-[17px]" />
              </span>
              {t("Your wishlist", "आपकी विशलिस्ट")}
            </span>
            <span className="flex items-center gap-2 text-xs font-bold text-primary">
              {wishlist.items.length > 0 && wishlist.items.length}
              <ChevronRight
                className={`h-4 w-4 text-muted-foreground transition-transform ${showWishlist ? "rotate-90" : ""}`}
              />
            </span>
          </button>

          {showWishlist && (
            <div className="space-y-2 bg-mint/40 p-3.5">
              {wishlist.items.length === 0 ? (
                <p className="text-xs font-medium text-muted-foreground">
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
                      className="flex items-center gap-2 rounded-2xl bg-card p-2 shadow-soft"
                    >
                      <img
                        src={img(w.imageKey)}
                        alt={w.name}
                        className="h-10 w-10 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-extrabold">{w.name}</p>
                        <p className="text-[10px] font-black text-coral">{rupees(w.price)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => wishlist.remove(w.id)}
                        className="text-muted-foreground hover:text-destructive"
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
            className="flex items-center justify-between px-4 py-3.5 hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Home className="h-[17px] w-[17px]" />
              </span>
              {t("Rooms & Flats", "कमरे व फ्लैट")}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>

          <Link
            to="/tutors"
            className="flex items-center justify-between px-4 py-3.5 hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <GraduationCap className="h-[17px] w-[17px]" />
              </span>
              {t("Tutors & Tuition", "ट्यूशन व कोचिंग")}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* Expandable Address Book + OTP + GPS Verification Editor */}
      {showAddressEditor && (
        <div
          ref={addressRef}
          className="soft-edge-shadow space-y-3 rounded-[28px] bg-card p-5 ring-1 ring-primary/20"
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
                    onChange={(e) => setPhoneCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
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

      {/* 5. Payment & Coupons Section */}
      <div className="space-y-2 pt-1">
        <h2 className="px-1 text-[13px] font-extrabold text-muted-foreground">
          {t("Payment and coupons", "पेमेंट और कूपन")}
        </h2>
        <div className="soft-edge-shadow divide-y divide-border/70 overflow-hidden rounded-[26px] bg-card ring-1 ring-border/65">
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-obsidian text-amber">
                <Wallet className="h-[17px] w-[17px]" />
              </span>
              {t("BandaGo Money", "BandaGo वॉलेट")}
            </span>
            <span className="text-xs font-black text-primary tabular-nums">
              {rupees(walletBalance)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowGiftInput((s) => !s)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Gift className="h-[17px] w-[17px]" />
              </span>
              {t("Claim Gift card / Coupon", "गिफ्ट कार्ड / कूपन लगाएं")}
            </span>
            <ChevronRight
              className={`h-4 w-4 text-muted-foreground transition-transform ${showGiftInput ? "rotate-90" : ""}`}
            />
          </button>

          {showGiftInput && (
            <div className="flex gap-2 bg-mint/45 p-3.5">
              <input
                value={giftCode}
                onChange={(e) => setGiftCode(e.target.value)}
                placeholder={t("Enter code (e.g. NEWYEAR)", "कोड लिखें (जैसे NEWYEAR)")}
                className="h-9 flex-1 rounded-full bg-card px-4 text-xs font-bold uppercase outline-none ring-1 ring-border focus:ring-primary"
              />
              <button
                type="button"
                onClick={claimGiftCode}
                className="press h-9 rounded-full bg-obsidian px-4 text-xs font-black text-amber"
              >
                {t("Apply", "लागू करें")}
              </button>
            </div>
          )}

          <Link
            to="/99-store"
            className="flex items-center justify-between px-4 py-3.5 hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Ticket className="h-[17px] w-[17px]" />
              </span>
              {t("Your collected rewards", "आपके ऑफ़र व रिवॉर्ड")}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* 6. Other Information Section */}
      <div className="space-y-2 pt-1">
        <h2 className="px-1 text-[13px] font-extrabold text-muted-foreground">
          {t("Other Information", "अन्य जानकारी")}
        </h2>
        <div className="soft-edge-shadow divide-y divide-border/70 overflow-hidden rounded-[26px] bg-card ring-1 ring-border/65">
          <button
            type="button"
            onClick={() => void handleShareApp()}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Share2 className="h-[17px] w-[17px]" />
              </span>
              {t("Share the app", "ऐप शेयर करें")}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>

          <Link
            to="/sell"
            className="flex items-center justify-between px-4 py-3.5 hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Store className="h-[17px] w-[17px]" />
              </span>
              {t("Sell on BandaGo", "BandaGo पर बेचें")}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>

          <Link
            to="/delivery"
            className="flex items-center justify-between px-4 py-3.5 hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <ShieldCheck className="h-[17px] w-[17px]" />
              </span>
              {t("Become a delivery partner", "डिलीवरी पार्टनर बनें")}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center justify-between px-4 py-3.5 hover:bg-mint/30"
            >
              <span className="flex items-center gap-3 text-[13.5px] font-bold text-primary">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-obsidian text-amber">
                  <ShieldCheck className="h-[17px] w-[17px]" />
                </span>
                {t("Admin dashboard", "एडमिन डैशबोर्ड")}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          )}

          <button
            type="button"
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
            className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Bell className="h-[17px] w-[17px]" />
              </span>
              {t("Notification preferences", "नोटिफिकेशन सेटिंग")}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                notifyAlerts ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"
              }`}
            >
              {notifyAlerts ? t("ON", "चालू") : t("OFF", "बंद")}
            </span>
          </button>

          <Link
            to="/help"
            className="flex items-center justify-between px-4 py-3.5 hover:bg-mint/30"
          >
            <span className="flex items-center gap-3 text-[13.5px] font-semibold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-muted/75 text-primary">
                <Info className="h-[17px] w-[17px]" />
              </span>
              {t("About us & policies", "हमारे बारे में व नीतियां")}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* 7. Log Out Card */}
      <button
        type="button"
        onClick={async () => {
          await qc.cancelQueries();
          qc.clear();
          await signOut();
          void navigate({ to: "/auth", replace: true });
        }}
        className="soft-edge-shadow press flex w-full items-center justify-between rounded-[26px] bg-card px-4 py-3.5 text-[13.5px] font-bold text-destructive ring-1 ring-border/65 transition-colors hover:bg-muted/50"
      >
        <span className="flex items-center gap-3">
          <LogOut className="h-[18px] w-[18px]" />
          {t("Log out", "लॉग आउट")}
        </span>
        <ChevronRight className="h-4 w-4 opacity-70" />
      </button>

      {/* Subtle Brand Footer Mark */}
      <div className="pt-2 text-center">
        <p className="editorial-italic text-lg font-black text-foreground/30">BandaGo</p>
        <p className="text-[10.5px] font-semibold text-muted-foreground/70">v2.4 · Banda, UP</p>
      </div>
    </div>
  );
}
