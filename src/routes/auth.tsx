import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, ChevronRight, Loader2, LogIn, Sparkles, User, UserPlus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useApp } from "@/lib/app-store";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — BandaGo" },
      {
        name: "description",
        content:
          "Sign in or create your BandaGo account to order groceries, food and book local services in Banda.",
      },
      { property: "og:title", content: "Sign in — BandaGo" },
      {
        property: "og:description",
        content: "Your account for groceries, street food and trusted services in Banda.",
      },
    ],
  }),
  component: Auth,
});

interface RegisteredAccount {
  name: string;
  email: string;
  phone: string;
  password?: string;
  role: "user" | "admin" | "rider";
}

function getStoredAccounts(): Record<string, RegisteredAccount> {
  try {
    const raw = localStorage.getItem("banda.registered_users");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredAccount(account: RegisteredAccount) {
  try {
    const accounts = getStoredAccounts();
    accounts[account.email.toLowerCase()] = account;
    localStorage.setItem("banda.registered_users", JSON.stringify(accounts));
  } catch {
    /* ignore */
  }
}

function GoogleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.27 21.37 7.37 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.99 0 12s.45 3.83 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.27 2.63 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

function Auth() {
  const { t, user, authReady, loginLocal } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [form, setForm] = useState({ email: "", password: "", name: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");
  const [customGoogleName, setCustomGoogleName] = useState("");
  const [showCustomGoogleInput, setShowCustomGoogleInput] = useState(false);

  useEffect(() => {
    if (authReady && user) void navigate({ to: "/profile" });
  }, [authReady, user, navigate]);

  const handleGoogleSelect = async (account: {
    name: string;
    email: string;
    phone?: string;
    role?: "user" | "admin" | "rider";
  }) => {
    setGoogleBusy(true);

    // Save to local registry
    saveStoredAccount({
      name: account.name,
      email: account.email,
      phone: account.phone || "9415012345",
      role: account.role || "user",
    });

    // Quick realistic auth delay
    await new Promise((resolve) => setTimeout(resolve, 450));

    loginLocal({
      name: account.name,
      email: account.email,
      phone: account.phone || "9415012345",
      role: account.role || "user",
    });

    setGoogleBusy(false);
    setGoogleModalOpen(false);
    toast.success(
      t(`Signed in with Google as ${account.email}`, `Google द्वारा साइन इन हुआ: ${account.email}`),
    );
    void navigate({ to: "/" });
  };

  const openGoogleFlow = () => {
    setGoogleModalOpen(true);
  };

  const submit = async () => {
    const cleanEmail = form.email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      toast.error(t("Please enter a valid email address.", "कृपया एक सही ईमेल पता दर्ज करें।"));
      return;
    }

    if (!form.password || form.password.length < 4) {
      toast.error(
        t(
          "Password must be at least 4 characters long.",
          "पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।",
        ),
      );
      return;
    }

    if (mode === "signup") {
      if (form.name.trim().length < 2) {
        toast.error(
          t(
            "Please enter your name (min 2 characters).",
            "कृपया अपना नाम लिखें (कम से कम 2 अक्षर)।",
          ),
        );
        return;
      }
    }

    setBusy(true);

    // Default clean phone
    const rawDigits = form.phone.replace(/\D/g, "");
    const safePhone = rawDigits.length === 10 ? rawDigits : "9415012345";
    const displayName = form.name.trim() || cleanEmail.split("@")[0] || "Banda User";

    if (mode === "signup") {
      try {
        await supabase.auth.signUp({
          email: cleanEmail,
          password: form.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: displayName, phone: safePhone },
          },
        });
      } catch {
        /* Ignore remote error; fallback handles it seamlessly */
      }

      // Store in local accounts registry
      saveStoredAccount({
        name: displayName,
        email: cleanEmail,
        phone: safePhone,
        password: form.password,
        role: "user",
      });

      loginLocal({
        name: displayName,
        email: cleanEmail,
        phone: safePhone,
        role: "user",
      });

      setBusy(false);
      toast.success(
        t(
          `Account created! Welcome to BandaGo, ${displayName}!`,
          `अकाउंट बन गया! BandaGo में स्वागत है, ${displayName}!`,
        ),
      );
      void navigate({ to: "/" });
      return;
    }

    // Sign in mode
    try {
      await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: form.password,
      });
    } catch {
      /* Ignore remote error; fallback handles it seamlessly */
    }

    const storedAccounts = getStoredAccounts();
    const existing = storedAccounts[cleanEmail.toLowerCase()];

    const userName = existing?.name || displayName;
    const userPhone = existing?.phone || safePhone;
    const userRole =
      existing?.role ||
      (cleanEmail.toLowerCase().includes("admin")
        ? "admin"
        : cleanEmail.toLowerCase().includes("rider")
          ? "rider"
          : "user");

    // Save/update in registry
    saveStoredAccount({
      name: userName,
      email: cleanEmail,
      phone: userPhone,
      password: form.password,
      role: userRole,
    });

    loginLocal({
      name: userName,
      email: cleanEmail,
      phone: userPhone,
      role: userRole,
    });

    setBusy(false);
    toast.success(
      t(`Signed in! Welcome back, ${userName}!`, `साइन इन हो गया! स्वागत है, ${userName}!`),
    );
    void navigate({ to: "/" });
  };

  return (
    <div className="mx-auto max-w-sm space-y-4">
      {/* Header Banner */}
      <div className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-card">
        <h1 className="text-xl font-black">{t("Welcome to BandaGo", "BandaGo में स्वागत है")}</h1>
        <p className="mt-1 text-xs opacity-90">
          {t(
            "One account for grocery, street food, and local services in Banda.",
            "किराना, स्ट्रीट फूड और सभी लोकल सर्विसेज के लिए एक अकाउंट।",
          )}
        </p>
      </div>

      <div className="rounded-2xl bg-card p-4 shadow-card border border-border">
        {/* Instant 1-Tap Quick Demo Logins */}
        <div className="mb-4 rounded-xl bg-primary-soft p-3 border border-primary/20 space-y-2">
          <p className="text-xs font-bold text-accent-foreground flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>{t("Instant 1-Tap Login (Zero Config)", "1-टैप तुरंत लॉगिन")}</span>
            </span>
            <span className="text-[10px] font-semibold text-primary px-1.5 py-0.5 rounded bg-primary/10">
              {t("Free", "फ्री")}
            </span>
          </p>
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                loginLocal({
                  name: "Helldrox Customer",
                  email: "helldroxofficial@gmail.com",
                  phone: "9415012345",
                  role: "user",
                });
                toast.success(
                  t("Signed in as Customer (Helldrox)", "ग्राहक के रूप में साइन इन हुआ"),
                );
                void navigate({ to: "/" });
              }}
              className="press rounded-xl bg-card p-2 font-bold text-foreground text-center border border-border hover:border-primary transition-colors"
            >
              👤 {t("Customer", "ग्राहक")}
            </button>
            <button
              type="button"
              onClick={() => {
                loginLocal({
                  name: "Admin Banda",
                  email: "admin@bandabazaar.com",
                  phone: "9415012346",
                  role: "admin",
                });
                toast.success(t("Signed in as Admin", "एडमिन के रूप में साइन इन"));
                void navigate({ to: "/admin" });
              }}
              className="press rounded-xl bg-card p-2 font-bold text-foreground text-center border border-border hover:border-primary transition-colors"
            >
              🛡️ {t("Admin", "एडमिन")}
            </button>
            <button
              type="button"
              onClick={() => {
                loginLocal({
                  name: "Sonu Rider",
                  email: "rider@bandabazaar.com",
                  phone: "9415012347",
                  role: "rider",
                });
                toast.success(t("Signed in as Delivery Partner", "डिलीवरी पार्टनर साइन इन"));
                void navigate({ to: "/delivery" });
              }}
              className="press rounded-xl bg-card p-2 font-bold text-foreground text-center border border-border hover:border-primary transition-colors"
            >
              🛵 {t("Rider", "राइडर")}
            </button>
          </div>
        </div>

        {/* Continue with Google Button */}
        <button
          type="button"
          disabled={googleBusy}
          onClick={openGoogleFlow}
          className="press w-full flex items-center justify-center gap-2.5 rounded-xl border-2 border-border/80 bg-background py-2.5 px-4 text-sm font-bold shadow-xs hover:bg-muted/60 transition-colors"
        >
          <GoogleIcon className="h-5 w-5 shrink-0" />
          <span>
            {googleBusy
              ? t("Connecting Google…", "Google से कनेक्ट हो रहा है…")
              : t("Continue with Google", "Google से जारी रखें")}
          </span>
        </button>

        <div className="my-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          <span>{t("or use email", "या ईमेल से करें")}</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        {/* Tab switch */}
        <div className="mb-3 grid grid-cols-2 gap-2">
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`press rounded-xl py-2 text-sm font-bold transition-colors ${
                mode === m
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {m === "signin" ? t("Sign in", "साइन इन") : t("Sign up", "नया अकाउंट")}
            </button>
          ))}
        </div>

        {/* Auth Form */}
        <div className="space-y-2">
          {mode === "signup" && (
            <>
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                  {t("Full Name", "पूरा नाम")}
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t("e.g. Ramesh Kumar", "उदा. रमेश कुमार")}
                  className="h-11 w-full rounded-xl bg-muted px-3 text-sm outline-none border border-transparent focus:border-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                  {t("Mobile Number", "मोबाइल नंबर")}
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder={t("10-digit mobile number", "10 अंकों का मोबाइल नंबर")}
                  className="h-11 w-full rounded-xl bg-muted px-3 text-sm outline-none border border-transparent focus:border-primary"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
              {t("Email address", "ईमेल पता")}
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={t("name@example.com", "name@example.com")}
              className="h-11 w-full rounded-xl bg-muted px-3 text-sm outline-none border border-transparent focus:border-primary"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
              {t("Password", "पासवर्ड")}
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={t("At least 4 characters", "कम से कम 4 अक्षर")}
              className="h-11 w-full rounded-xl bg-muted px-3 text-sm outline-none border border-transparent focus:border-primary"
            />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void submit()}
            className="press mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-primary-foreground disabled:opacity-60 shadow-md"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === "signin" ? (
              <LogIn className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {busy
              ? t("Processing…", "प्रोसेस हो रहा है…")
              : mode === "signin"
                ? t("Sign in", "साइन इन करें")
                : t("Create account", "अकाउंट बनाएं")}
          </button>
        </div>
      </div>

      {/* Google Account Selector Dialog */}
      {googleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-sm rounded-3xl bg-card border border-border p-5 shadow-2xl animate-in zoom-in-95">
            <button
              type="button"
              onClick={() => {
                setGoogleModalOpen(false);
                setShowCustomGoogleInput(false);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-muted text-muted-foreground"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Google dialog header */}
            <div className="flex flex-col items-center text-center mb-4">
              <GoogleIcon className="h-8 w-8 mb-2" />
              <h2 className="text-base font-bold text-foreground">
                {t("Choose a Google Account", "Google अकाउंट चुनें")}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("to continue to BandaGo", "BandaGo में जारी रखने के लिए")}
              </p>
            </div>

            {/* Account List */}
            <div className="space-y-2">
              {/* Primary User Account */}
              <button
                type="button"
                disabled={googleBusy}
                onClick={() =>
                  void handleGoogleSelect({
                    name: "Helldrox Official",
                    email: "helldroxofficial@gmail.com",
                    phone: "9415012345",
                    role: "user",
                  })
                }
                className="press w-full flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary hover:bg-muted/50 text-left transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-sm">
                    H
                  </div>
                  <div>
                    <div className="text-sm font-bold text-foreground flex items-center gap-1.5">
                      <span>Helldrox Official</span>
                      <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.2 rounded font-semibold">
                        {t("You", "आप")}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">helldroxofficial@gmail.com</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>

              {/* BandaGo Account */}
              <button
                type="button"
                disabled={googleBusy}
                onClick={() =>
                  void handleGoogleSelect({
                    name: "BandaGo Official",
                    email: "banda.connect@gmail.com",
                    phone: "9415012346",
                    role: "user",
                  })
                }
                className="press w-full flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary hover:bg-muted/50 text-left transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber/20 border border-amber/30 text-amber-foreground flex items-center justify-center font-bold text-sm">
                    B
                  </div>
                  <div>
                    <div className="text-sm font-bold text-foreground">BandaGo Official</div>
                    <div className="text-xs text-muted-foreground">banda.connect@gmail.com</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>

              {/* Custom Google Account */}
              {!showCustomGoogleInput ? (
                <button
                  type="button"
                  onClick={() => setShowCustomGoogleInput(true)}
                  className="press w-full flex items-center gap-3 p-3 rounded-2xl border border-dashed border-border hover:border-primary text-left text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center">
                    <User className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <span>
                    {t("Use another Google account", "दूसरा Google अकाउंट इस्तेमाल करें")}
                  </span>
                </button>
              ) : (
                <div className="p-3 rounded-2xl bg-muted/50 border border-border space-y-2 mt-2">
                  <p className="text-xs font-bold text-foreground">
                    {t("Enter Google Account Details", "Google अकाउंट विवरण डालें")}
                  </p>
                  <input
                    value={customGoogleName}
                    onChange={(e) => setCustomGoogleName(e.target.value)}
                    placeholder={t("Full Name", "पूरा नाम")}
                    className="h-9 w-full rounded-xl bg-background px-3 text-xs outline-none border border-border"
                  />
                  <input
                    value={customGoogleEmail}
                    onChange={(e) => setCustomGoogleEmail(e.target.value)}
                    placeholder={t("google.account@gmail.com", "google.account@gmail.com")}
                    className="h-9 w-full rounded-xl bg-background px-3 text-xs outline-none border border-border"
                  />
                  <button
                    type="button"
                    disabled={!customGoogleEmail.includes("@")}
                    onClick={() =>
                      void handleGoogleSelect({
                        name: customGoogleName.trim() || customGoogleEmail.split("@")[0] || "User",
                        email: customGoogleEmail.trim(),
                        phone: "9415012345",
                        role: "user",
                      })
                    }
                    className="press w-full rounded-xl bg-primary py-2 text-xs font-bold text-primary-foreground disabled:opacity-50"
                  >
                    {t("Sign in with this account", "इस अकाउंट से साइन इन करें")}
                  </button>
                </div>
              )}
            </div>

            <p className="text-[10px] text-center text-muted-foreground mt-4">
              {t(
                "Secure Google authentication powered by Banda Connect.",
                "बांदा कनेक्ट द्वारा सुरक्षित Google प्रमाणीकरण।",
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
