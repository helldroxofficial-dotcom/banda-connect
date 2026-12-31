import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Banknote,
  Bike,
  CheckCircle2,
  Megaphone,
  PackageCheck,
  RotateCcw,
  Share2,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp, rupees } from "@/lib/app-store";
import { myOrdersQuery, atmRequestsQuery, myDemandPostsQuery } from "@/lib/queries";
import { img } from "@/lib/images";
import { readLocalRunnerOrders, type LocalRunnerOrder } from "@/lib/runner-parser";

const STEPS = ["placed", "packed", "on_the_way", "delivered"];

export const Route = createFileRoute("/orders")({
  validateSearch: (search: Record<string, unknown>): { order?: string } =>
    typeof search["order"] === "string" ? { order: search["order"] } : {},
  head: () => ({
    meta: [
      { title: "My Orders & Live Tracking | BandaGo" },
      {
        name: "description",
        content:
          "Track your BandaGo orders live, see rider updates, bill breakup and report any issue within 7 days.",
      },
      { property: "og:title", content: "My Orders — BandaGo" },
      {
        property: "og:description",
        content: "Live order tracking and 7-day warranty support for every BandaGo order.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Orders,
});

type OrderItemShape = {
  id?: string;
  name: string;
  price?: number;
  qty: number;
  image_key?: string;
  unit?: string;
};

function Orders() {
  const { t, user, authReady, market, setActiveCart, setCartOpen } = useApp();
  const { order: highlight } = Route.useSearch();
  const { data: orders = [], isLoading, refetch } = useQuery(myOrdersQuery(user?.id));
  const { data: atm = [] } = useQuery(atmRequestsQuery(Boolean(user)));
  const { data: needs = [] } = useQuery(myDemandPostsQuery(user?.id));
  const [localRunnerOrders, setLocalRunnerOrders] = useState<LocalRunnerOrder[]>([]);

  useEffect(() => {
    setLocalRunnerOrders(readLocalRunnerOrders());
    const sync = () => setLocalRunnerOrders(readLocalRunnerOrders());
    window.addEventListener("banda-runner-orders-updated", sync);
    return () => window.removeEventListener("banda-runner-orders-updated", sync);
  }, []);

  if (authReady && !user) {
    return (
      <div className="surface mx-auto max-w-md p-6 text-center">
        <p className="text-sm font-extrabold">
          {t("Sign in to see your orders", "अपने ऑर्डर देखने के लिए साइन इन करें")}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("Reorder favourites in one tap.", "अपने पसंदीदा ऑर्डर एक टैप में दोहराएं।")}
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

  const rate = async (id: string, rating: number) => {
    const { error } = await supabase.from("orders").update({ rating }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(t("Thanks for rating!", "रेटिंग के लिए धन्यवाद!"));
      void refetch();
    }
  };

  const reorderItems = (items: OrderItemShape[]) => {
    let added = 0;
    items.forEach((it, idx) => {
      const price = Number(it.price ?? 0);
      if (price <= 0) return;
      market.add(
        {
          id: it.id ?? `reorder-${idx}-${it.name.toLowerCase().replace(/\s+/g, "-")}`,
          name: it.name,
          price,
          mrp: null,
          unit: it.unit ?? "1 pack",
          imageKey: it.image_key ?? "grocery-atta",
          kind: "grocery",
        },
        Math.max(1, it.qty || 1),
      );
      added += 1;
    });
    if (added > 0) {
      setActiveCart("market");
      setCartOpen(true);
      toast.success(t("Items added back to your cart!", "सामान फिर से कार्ट में जोड़ दिया!"));
    } else {
      toast(t("Open grocery to pick fresh items", "ताज़ा सामान के लिए किराना खोलें"));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Blinkit-style Order History Header with visual quick pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">{t("Your orders", "मेरे ऑर्डर")}</h1>
          <p className="text-xs font-medium text-muted-foreground">
            {t("Track live & reorder in one tap", "लाइव ट्रैक करें और एक टैप में फिर से मंगाएं")}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/grocery"
            className="press surface flex items-center gap-1.5 rounded-full p-1 pr-3 text-xs font-extrabold text-foreground"
          >
            <img src={img("grocery-atta")} alt="" className="h-6 w-6 rounded-full object-cover" />
            {t("Grocery", "किराना")}
          </Link>
          <Link
            to="/runner"
            className="press surface flex items-center gap-1.5 rounded-full p-1 pr-3 text-xs font-extrabold text-foreground"
          >
            <img src={img("runner")} alt="" className="h-6 w-6 rounded-full object-cover" />
            {t("Runner", "रनर")}
          </Link>
        </div>
      </div>

      {atm.length > 0 && (
        <div className="surface p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-extrabold">
            <Banknote className="h-4 w-4 text-primary" /> Mini-ATM ·{" "}
            {t("cash requests", "कैश रिक्वेस्ट")}
          </p>
          <div className="divide-y divide-border">
            {atm.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-bold tabular-nums">
                    {rupees(Number(r.amount))} + {rupees(Number(r.fee))} {t("fee", "फीस")}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                  </p>
                </div>
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-primary">
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {needs.length > 0 && (
        <div className="surface p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-extrabold">
            <Megaphone className="h-4 w-4 text-primary" />{" "}
            {t(
              "My posted needs & E-Rickshaw demands",
              "मेरी पोस्ट की गई ज़रूरतें व ई-रिक्शा डिमांड",
            )}
          </p>
          <div className="divide-y divide-border">
            {needs.map((n) => (
              <div key={n.id} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-xs font-bold">{n.title}</p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      n.status === "erikshaw_arranged" || n.status === "completed"
                        ? "bg-primary-soft text-primary"
                        : "bg-amber-soft text-amber-foreground"
                    }`}
                  >
                    {n.category} · {n.status.replace(/_/g, " ")}
                  </span>
                </div>
                {n.details && (
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                    {n.details}
                  </p>
                )}
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {n.location ?? "Banda"} {n.budget ? `· ${n.budget}` : ""} ·{" "}
                  {new Date(n.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="skeleton h-40 rounded-2xl" />
          ))}
        </div>
      )}

      {!isLoading && orders.length === 0 && localRunnerOrders.length === 0 && (
        <div className="surface p-8 text-center text-sm text-muted-foreground">
          <img
            src={img("banner-market-fresh")}
            alt=""
            className="mx-auto mb-3 h-24 w-24 rounded-2xl object-cover shadow-card"
          />
          <p className="font-extrabold text-foreground">
            {t("No orders yet", "अभी कोई ऑर्डर नहीं")}
          </p>
          <p className="mt-1 text-xs">
            {t("Your first order is just 15 minutes away!", "पहला ऑर्डर सिर्फ 15 मिनट दूर है!")}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Link
              to="/grocery"
              className="press rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground shadow-[var(--shadow-float)]"
            >
              {t("Browse Grocery", "किराना देखें")}
            </Link>
            <Link
              to="/99-store"
              className="press rounded-xl border border-border bg-card px-4 py-2 text-xs font-extrabold text-foreground"
            >
              {t("Open 99 Store", "99 स्टोर खोलें")}
            </Link>
          </div>
        </div>
      )}

      {localRunnerOrders
        .filter((lo) => !orders.some((o) => o.id === lo.id))
        .map((lo) => {
          const step = Math.max(0, STEPS.indexOf(lo.status));
          return (
            <div key={lo.id} className="surface overflow-hidden p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                    <Bike className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-black leading-tight text-foreground">
                      {lo.status === "delivered"
                        ? t("Arrived in 15 mins", "15 मिनट में पहुंचा")
                        : t("Runner task active", "रनर टास्क चालू")}
                    </p>
                    <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
                      {rupees(Number(lo.total))} · #{lo.id.slice(0, 8).toUpperCase()} ·{" "}
                      {new Date(lo.created_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-primary">
                  {lo.status.replace(/_/g, " ")}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-2">
                {STEPS.map((s, i) => (
                  <div key={s} className="flex flex-1 items-center gap-2">
                    <span
                      className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`}
                    />
                    {i === step && <Bike className="animate-rider h-4 w-4 shrink-0 text-primary" />}
                  </div>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {`${t("Rider", "राइडर")} ${lo.rider_name ?? "BandaGo Partner"} · ${lo.payment_method.toUpperCase()}`}
              </p>

              {lo.runner_details.length > 0 && (
                <div className="mt-2.5 space-y-1 rounded-xl border border-border bg-muted/40 p-2.5 text-[11px]">
                  <p className="font-bold text-primary">
                    {t("Runner Stops", "रनर स्टॉप")} ({lo.runner_details.length})
                  </p>
                  {lo.runner_details.map((rs, idx) => (
                    <p key={idx} className="truncate text-muted-foreground">
                      {idx + 1}. [{rs.type}] {rs.address} {rs.note ? `— ${rs.note}` : ""}
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        })}

      {orders.map((o) => {
        const items = (o.items as OrderItemShape[]) ?? [];
        const runnerSteps = Array.isArray(o.runner_details)
          ? (o.runner_details as Array<{
              type?: string;
              address?: string;
              note?: string;
              km?: number;
            }>)
          : [];
        const step = Math.max(0, STEPS.indexOf(o.status));
        const delivered = o.status === "delivered";

        return (
          <div
            key={o.id}
            className={`overflow-hidden rounded-[28px] border border-border/60 bg-card shadow-[0_16px_38px_-16px_oklch(0.16_0.03_150/0.22)] ${highlight === o.id ? "ring-2 ring-primary" : ""}`}
          >
            {/* Reference-Exact Live Map + Scalloped Wavy Obsidian Delivery Status Tracker */}
            {!delivered ? (
              <>
                <div className="relative overflow-hidden bg-muted/70 px-4 pb-16 pt-4">
                  {/* Clean Vector Banda Street Map Grid Background */}
                  <svg
                    viewBox="0 0 400 230"
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                  >
                    <rect width="400" height="230" fill="#f3f3f0" />
                    <path
                      d="M-10,45 L410,95 M-10,130 L410,75 M45,-10 L110,240 M170,-10 L145,240 M280,-10 L325,240 M355,-10 L370,240 M-10,190 L410,160"
                      stroke="#ffffff"
                      strokeWidth="9"
                      fill="none"
                    />
                    <path
                      d="M-10,15 L410,210 M220,-10 L195,240"
                      stroke="#ffffff"
                      strokeWidth="5"
                      fill="none"
                    />
                    <text
                      x="26"
                      y="38"
                      fill="#9ca3af"
                      fontSize="9"
                      fontWeight="600"
                      transform="rotate(7 26 38)"
                    >
                      Station Rd
                    </text>
                    <text
                      x="268"
                      y="72"
                      fill="#9ca3af"
                      fontSize="9"
                      fontWeight="600"
                      transform="rotate(-8 268 72)"
                    >
                      Civil Lines
                    </text>
                    <text
                      x="160"
                      y="206"
                      fill="#9ca3af"
                      fontSize="8.5"
                      fontWeight="600"
                      transform="rotate(-4 160 206)"
                    >
                      Balkhandi Naka
                    </text>
                    {/* Animated Dashed Emerald Route Path */}
                    <path
                      d="M78,162 Q132,175 198,195"
                      stroke="var(--primary)"
                      strokeWidth="2.6"
                      fill="none"
                      strokeLinecap="round"
                      className="route-dash"
                    />
                    <circle
                      cx="198"
                      cy="195"
                      r="5"
                      fill="var(--primary)"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                  </svg>

                  {/* Top Floating Share Action */}
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="rounded-full bg-card/90 px-3 py-1 text-[10px] font-extrabold text-foreground shadow-soft backdrop-blur">
                      #{o.id.slice(0, 6).toUpperCase()}
                    </span>
                    <button
                      type="button"
                      aria-label="Share tracking"
                      onClick={() =>
                        toast.success(t("Tracking link copied!", "ट्रैकिंग लिंक कॉपी हो गया!"))
                      }
                      className="press grid h-9 w-9 place-items-center rounded-full bg-card/90 text-foreground shadow-soft backdrop-blur"
                    >
                      <Share2 className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>

                  {/* Floating White Confirmation Card */}
                  <div className="relative z-10 mx-auto mt-3 max-w-[290px] rounded-[28px] bg-card/96 p-4 text-center shadow-[0_18px_36px_-14px_oklch(0.18_0.03_125/0.24)] backdrop-blur">
                    <p className="text-[15px] font-black text-foreground">
                      {t("Delivery Confirmed", "ऑर्डर कन्फर्म")}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {new Date(o.created_at).toLocaleDateString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                    <p className="mt-1.5 text-[32px] font-black leading-none tracking-tight text-foreground tabular-nums">
                      15 <span className="text-base font-extrabold text-foreground/70">mins</span>
                    </p>
                    <p className="mt-1 text-[10.5px] font-extrabold text-primary">
                      {t("Estimate Arrival", "अनुमानित समय")} · {rupees(Number(o.total))}
                    </p>
                  </div>

                  {/* Floating Circular Rider Badge over Map */}
                  <div className="relative z-10 mx-auto mt-2.5 flex justify-center">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-card shadow-[0_10px_24px_-6px_oklch(0.18_0.03_125/0.35)] ring-4 ring-white/70">
                      <Bike className="h-5 w-5 text-coral" strokeWidth={2.2} />
                    </span>
                  </div>
                </div>

                {/* Exact Scalloped/Wavy Obsidian Transition */}
                <div className="relative -mb-[1px] -mt-8 w-full leading-none text-[var(--obsidian)]">
                  <svg
                    viewBox="0 0 400 34"
                    preserveAspectRatio="none"
                    className="block h-8 w-full"
                    aria-hidden="true"
                  >
                    <path
                      d="M0,34 L0,16 Q42,0 92,12 Q200,34 308,12 Q358,0 400,16 L400,34 Z"
                      fill="currentColor"
                    />
                  </svg>
                  <span className="absolute left-1/2 top-4 h-1 w-9 -translate-x-1/2 rounded-full bg-white/25" />
                </div>

                {/* Obsidian Dark Delivery Status Drawer */}
                <div className="obsidian-panel px-5 pb-5 pt-2">
                  <p className="editorial-italic text-center text-[15px] font-black text-obsidian-foreground">
                    {t("Delivery Status", "डिलीवरी स्टेटस")}
                  </p>
                  <p className="mt-0.5 text-center text-[11px] font-medium text-obsidian-foreground/70">
                    {step === 2
                      ? t("Order's on the Way", "ऑर्डर रास्ते में है")
                      : `${t("Rider", "राइडर")} ${o.rider_name ?? "Sonu"} · ${o.status.replace(/_/g, " ")}`}
                  </p>

                  {/* Glowing Delivery Rider Icon Badge */}
                  <div className="relative mx-auto my-3.5 grid h-16 w-16 place-items-center">
                    <span className="absolute inset-0 rounded-full bg-coral/25 blur-xl" />
                    <span className="relative grid h-14 w-14 place-items-center rounded-full border border-white/10 bg-obsidian-card shadow-lg">
                      <Bike className="animate-rider h-7 w-7 text-coral" strokeWidth={2} />
                    </span>
                  </div>

                  {/* Thick Capsule Progress Track with Bullseye White Ring Nodes */}
                  <div className="relative mx-auto flex h-11 max-w-sm items-center rounded-full bg-white/10 p-1.5">
                    <span
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{
                        width: `${Math.max(16, Math.min(100, ((step + 0.6) / STEPS.length) * 100))}%`,
                      }}
                    />
                    <div className="pointer-events-none absolute inset-x-3 flex items-center justify-between">
                      {STEPS.map((s, i) => {
                        const done = i <= step;
                        const current = i === step;
                        return (
                          <span
                            key={s}
                            className={`grid h-6 w-6 place-items-center rounded-full transition-all ${
                              current ? "node-glow bg-white" : done ? "bg-white" : "bg-white/20"
                            }`}
                          >
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                done ? "bg-primary" : "bg-obsidian-card"
                              }`}
                            />
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mx-auto mt-2.5 grid max-w-sm grid-cols-4 text-center text-[10px] font-semibold leading-tight text-obsidian-foreground/65">
                    <span className={step === 0 ? "font-extrabold text-primary" : ""}>
                      {t("Order\nReceived", "ऑर्डर\nमिला")}
                    </span>
                    <span className={step === 1 ? "font-extrabold text-primary" : ""}>
                      {t("Headed\nto Pickup", "पिकअप\nके लिए")}
                    </span>
                    <span className={step === 2 ? "font-extrabold text-amber" : ""}>
                      {t("Order's on\nthe Way", "रास्ते\nमें है")}
                    </span>
                    <span className={step === 3 ? "font-extrabold text-primary" : ""}>
                      {t("Arriving\nSoon", "पहुंचने\nवाला")}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-col items-center gap-2">
                    <Link
                      to="/track/$orderId"
                      params={{ orderId: o.id }}
                      className="press rounded-full border border-primary/65 px-7 py-2 text-xs font-extrabold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      {t("Track Your Order Live →", "लाइव ट्रैक करें →")}
                    </Link>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent("banda:open-ai"))}
                      className="text-[10.5px] font-medium text-obsidian-foreground/60 hover:text-obsidian-foreground"
                    >
                      {t("Need Help?", "मदद चाहिए?")}{" "}
                      <span className="font-bold text-obsidian-foreground">
                        {t("Chat With Banda Mitra", "Banda Mitra से बात करें")}
                      </span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-start justify-between gap-2 p-4 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-black leading-tight text-foreground">
                      {t("Arrived in 15 mins", "15 मिनट में पहुंचा")}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {rupees(Number(o.total))} · {o.payment_method.toUpperCase()} ·{" "}
                      {new Date(o.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </p>
                  </div>
                </div>
                {Number(o.savings) > 0 && (
                  <span className="shrink-0 rounded-full bg-amber-soft px-2.5 py-0.5 text-[10px] font-extrabold text-amber-foreground tabular-nums">
                    {t("Saved", "बचत")} {rupees(Number(o.savings))}
                  </span>
                )}
              </div>
            )}

            {/* Horizontal Product Thumbnail Row */}
            {items.length > 0 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
                {items.slice(0, 8).map((i, idx) => (
                  <div
                    key={idx}
                    className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-border/70 bg-muted/40"
                    title={`${i.name} ×${i.qty}`}
                  >
                    <img
                      src={img(i.image_key)}
                      alt={i.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    {i.qty > 1 && (
                      <span className="absolute bottom-0.5 right-0.5 rounded-full bg-obsidian px-1.5 text-[9px] font-black text-obsidian-foreground tabular-nums">
                        ×{i.qty}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {runnerSteps.length > 0 && (
              <div className="mx-4 mb-2 space-y-1 rounded-xl border border-border bg-muted/40 p-2.5 text-[11px]">
                <p className="font-bold text-primary">
                  {t("Runner Stops", "रनर स्टॉप")} ({runnerSteps.length})
                </p>
                {runnerSteps.map((rs, idx) => (
                  <p key={idx} className="truncate text-muted-foreground">
                    {idx + 1}. [{rs.type ?? "stop"}] {rs.address ?? "Banda"}{" "}
                    {rs.note ? `— ${rs.note}` : ""}
                  </p>
                ))}
              </div>
            )}

            {/* Rating strip */}
            <div className="flex items-center justify-between gap-2 border-t border-border/70 px-4 py-2.5">
              <div className="flex items-center gap-1">
                <span className="mr-1 text-[11px] font-bold text-muted-foreground">
                  {t("Rate", "रेटिंग")}:
                </span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`Rate ${n}`}
                    onClick={() => void rate(o.id, n)}
                    className="press"
                  >
                    <Star
                      className={`h-4 w-4 ${(o.rating ?? 0) >= n ? "fill-amber text-amber" : "text-muted-foreground/60"}`}
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  toast.success(
                    t("Issue reported — team will call you.", "समस्या दर्ज — टीम कॉल करेगी।"),
                  )
                }
                className="press flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-foreground"
              >
                <PackageCheck className="h-3.5 w-3.5" />
                {t("Help (7d)", "मदद (7 दिन)")}
              </button>
            </div>

            {/* Blinkit Bottom Action Bar: Reorder | Details */}
            {items.length > 0 && (
              <div className="grid grid-cols-2 divide-x divide-border border-t border-border bg-muted/25 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => reorderItems(items)}
                  className="press flex items-center justify-center gap-1.5 py-2.5 text-primary hover:bg-primary-soft/50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t("Reorder", "फिर से मंगाएं")}
                </button>
                <Link
                  to="/grocery"
                  className="press flex items-center justify-center gap-1 py-2.5 text-foreground hover:bg-muted/60"
                >
                  {t("Add fresh items", "ताज़ा सामान जोड़ें")}
                </Link>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
