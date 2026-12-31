import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp, rupees } from "@/lib/app-store";
import { FEES } from "@/lib/local-data";
import { atmRequestsQuery } from "@/lib/queries";

export const Route = createFileRoute("/mini-atm")({
  head: () => ({
    meta: [
      { title: "Mini-ATM — Cash Delivered at Home | BandaGo" },
      {
        name: "description",
        content:
          "Request ₹500–₹5,000 cash delivered safely to your doorstep in Banda with OTP verification and a flat ₹20 fee.",
      },
    ],
  }),
  component: MiniAtmPage,
});

function MiniAtmPage() {
  const { t, user, profile, authReady } = useApp();
  const qc = useQueryClient();
  const [amount, setAmount] = useState(1000);
  const [busy, setBusy] = useState(false);
  const { data: atm = [] } = useQuery(atmRequestsQuery(Boolean(user)));

  const readyToRequest = Boolean(
    user &&
    profile?.phone_verified &&
    profile?.address_verified &&
    profile.address &&
    profile.phone,
  );

  const requestCash = async () => {
    if (!user) return;
    if (!readyToRequest) {
      toast.error(
        t(
          "Please verify your phone OTP & live GPS address in Profile first.",
          "कृपया पहले प्रोफ़ाइल में फोन OTP और लाइव GPS पता सत्यापित करें।",
        ),
      );
      return;
    }
    if (amount < 500 || amount > 5000) {
      toast.error(
        t("Amount must be between ₹500 and ₹5,000", "राशि ₹500 से ₹5,000 के बीच होनी चाहिए"),
      );
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("mini_atm_requests").insert({
      user_id: user.id,
      amount,
      fee: FEES.atmFee,
      address: profile?.address ?? null,
      phone: profile?.phone ?? null,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    void qc.invalidateQueries({ queryKey: ["atm-requests"] });
    toast.success(t("Rider will bring cash to your door.", "राइडर आपके घर कैश लेकर आएगा।"));
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="crisp-panel overflow-hidden">
        <div className="gradient-amber-hero p-5 text-amber-foreground">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] opacity-80">
            {t("Doorstep Cash Service", "घर पर कैश डिलीवरी")}
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight">
            <Banknote className="h-6 w-6" /> Mini-ATM
          </h1>
          <p className="mt-1 text-xs font-semibold opacity-90">
            {t(
              `₹500–₹5,000 · Flat ₹${FEES.atmFee} fee · OTP verified rider delivery`,
              `₹500–₹5,000 · फिक्स ₹${FEES.atmFee} फीस · OTP सत्यापित राइडर डिलीवरी`,
            )}
          </p>
        </div>

        <div className="space-y-4 p-5">
          {authReady && !user && (
            <div className="rounded-lg border border-border bg-muted/40 p-4 text-center">
              <p className="text-sm font-bold">
                {t("Sign in to request doorstep cash", "घर पर कैश मंगाने के लिए साइन इन करें")}
              </p>
              <Link
                to="/auth"
                className="press mt-3 inline-flex rounded-lg bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground"
              >
                {t("Sign in", "साइन इन")}
              </Link>
            </div>
          )}

          {user && !readyToRequest && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber/60 bg-amber-soft/30 p-3.5 text-xs">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-foreground" />
                <div>
                  <p className="font-extrabold text-foreground">
                    {t("Verification required", "सत्यापन ज़रूरी है")}
                  </p>
                  <p className="text-muted-foreground">
                    {t(
                      "Verify your mobile number and live GPS address in Profile before requesting cash.",
                      "कैश मंगाने से पहले प्रोफ़ाइल में मोबाइल OTP और लाइव GPS पता सत्यापित करें।",
                    )}
                  </p>
                </div>
              </div>
              <Link
                to="/profile"
                className="press shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground"
              >
                {t("Open Profile", "प्रोफ़ाइल खोलें")} →
              </Link>
            </div>
          )}

          {user && readyToRequest && (
            <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary-soft/50 px-3 py-2 text-xs text-primary">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate font-bold">
                {profile?.phone} · {profile?.address}
              </span>
              <Link to="/profile" className="shrink-0 font-extrabold underline">
                {t("Edit", "बदलें")}
              </Link>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-extrabold text-foreground">
              {t("Select cash amount", "कैश राशि चुनें")}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[500, 1000, 2000, 5000].map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAmount(a)}
                  className={`press rounded-lg border py-2.5 text-sm font-extrabold tabular-nums transition-colors ${
                    amount === a
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border bg-card text-foreground hover:border-primary/50"
                  }`}
                >
                  {rupees(a)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>{t("Cash amount", "कैश राशि")}</span>
              <span className="font-bold text-foreground tabular-nums">{rupees(amount)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>{t("Delivery & OTP fee", "डिलीवरी और OTP फीस")}</span>
              <span className="font-bold text-foreground tabular-nums">{rupees(FEES.atmFee)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-sm font-black text-foreground">
              <span>{t("Pay rider via UPI", "UPI से भुगतान")}</span>
              <span className="text-primary tabular-nums">{rupees(amount + FEES.atmFee)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={!readyToRequest || busy}
            onClick={() => void requestCash()}
            className="press flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber text-sm font-extrabold text-amber-foreground disabled:opacity-50"
          >
            <Banknote className="h-4 w-4" />
            {busy
              ? t("Sending request…", "रिक्वेस्ट भेजी जा रही…")
              : `${t("Request Cash", "कैश मंगाएं")} · ${rupees(amount)}`}
          </button>

          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {t(
              "Cash is handed over only after sharing the live delivery OTP with the verified BandaGo rider.",
              "कैश सिर्फ वेरिफाइड BandaGo राइडर को लाइव डिलीवरी OTP बताने के बाद ही दिया जाएगा।",
            )}
          </p>
        </div>
      </div>

      {atm.length > 0 && (
        <div className="crisp-panel p-4">
          <h2 className="mb-2 text-sm font-extrabold">
            {t("Your Mini-ATM requests", "आपकी मिनी-एटीएम रिक्वेस्ट")}
          </h2>
          <div className="divide-y divide-border">
            {atm.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-extrabold tabular-nums">
                    {rupees(Number(r.amount))} + {rupees(Number(r.fee))} {t("fee", "फीस")}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                  </p>
                </div>
                <span className="text-[10px] font-extrabold uppercase text-primary">
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
