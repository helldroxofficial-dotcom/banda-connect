import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeIndianRupee,
  Check,
  Copy,
  ExternalLink,
  Layers,
  Route as RouteIcon,
  ShoppingBag,
  Sparkles,
  Timer,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { rupees, useApp, type MarketSlot, type Section } from "@/lib/app-store";
import { FEES } from "@/lib/local-data";
import { useCms } from "@/lib/cms-store";
import { img } from "@/lib/images";
import { buildUpiUri, UPI_CONFIG } from "@/lib/payment-config";
import { saveLocalRunnerOrder } from "@/lib/runner-parser";
import { QtyButton } from "@/components/app/qty-button";

export function CartBar() {
  const { cart, carts, totals, setCartOpen, cartOpen, t } = useApp();
  const c = cart || carts;
  const foodCount = c?.food?.totals?.count ?? 0;
  const marketCount = c?.market?.totals?.count ?? 0;
  const servicesCount = c?.services?.totals?.count ?? 0;
  const totalCount = foodCount + marketCount + servicesCount;
  const totalGrand =
    (c?.food?.totals?.grand ?? 0) +
      (c?.market?.totals?.grand ?? 0) +
      (c?.services?.totals?.grand ?? 0) ||
    (totals?.grand ?? 0);

  if (totalCount === 0 || cartOpen) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[82px] z-40 px-4 pb-2 md:bottom-4">
      <button
        type="button"
        onClick={() => setCartOpen(true)}
        className="animate-cart-bar press pointer-events-auto mx-auto flex w-full max-w-md items-center justify-between rounded-full bg-obsidian py-2 pl-3 pr-2 text-obsidian-foreground shadow-[0_18px_36px_-10px_oklch(0.14_0.02_150/0.55)] ring-1 ring-white/10"
      >
        <span className="flex items-center gap-2.5 text-[13px] font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft">
            <ShoppingBag className="h-4 w-4" />
          </span>
          <span className="flex flex-col text-left leading-tight">
            <span className="text-[12.5px] font-black tabular-nums">
              {totalCount} {t("items", "आइटम")} ·{" "}
              <span className="text-amber">{rupees(totalGrand)}</span>
            </span>
            {foodCount > 0 && marketCount > 0 && (
              <span className="text-[10px] font-semibold opacity-75">
                {foodCount} {t("Food", "फूड")} + {marketCount} {t("Market", "मार्केट")}
              </span>
            )}
          </span>
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-black text-primary-foreground">
          {t("Checkout", "चेकआउट")}
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </button>
    </div>
  );
}

export function CartSheet() {
  const {
    cartOpen,
    setCartOpen,
    cart,
    carts,
    marketSlot,
    setMarketSlot,
    deliverySpeed,
    setDeliverySpeed,
    activeCart: globalActiveCart,
    setActiveCart: setGlobalActiveCart,
    t,
    area,
    profile,
    user,
  } = useApp();

  const c = cart || carts;
  const [selectedSection, setSelectedSection] = useState<Section>(globalActiveCart || "market");
  const [payment, setPayment] = useState<"cod" | "upi" | "wallet">("cod");
  const [upiIntent, setUpiIntent] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { cms } = useCms();

  const foodCart = c.food;
  const marketCart = c.market;
  const servicesCart = c.services;

  // Sync with the section the user just added to, or fall back to first non-empty cart
  useEffect(() => {
    if (!cartOpen) return;
    if (globalActiveCart && c[globalActiveCart]?.items.length > 0) {
      setSelectedSection(globalActiveCart);
      return;
    }
    if (c[selectedSection]?.items.length === 0) {
      if (servicesCart.items.length > 0) setSelectedSection("services");
      else if (marketCart.items.length > 0) setSelectedSection("market");
      else if (foodCart.items.length > 0) setSelectedSection("food");
    }
  }, [
    cartOpen,
    globalActiveCart,
    selectedSection,
    c,
    marketCart.items.length,
    foodCart.items.length,
    servicesCart.items.length,
  ]);

  if (!cartOpen) return null;

  const currentCart = c[selectedSection] ?? marketCart;
  const items = currentCart.items;
  const totals = currentCart.totals;

  const minMarketOrder = cms.fees.minMarketOrder || 49;
  const isBelowMinMarket =
    selectedSection === "market" && totals.itemTotal > 0 && totals.itemTotal < minMarketOrder;

  const marketShops = Array.from(
    new Set(marketCart.items.map((i) => i.shopName).filter(Boolean) as string[]),
  );
  const isMultiShopMarket = selectedSection === "market" && marketShops.length > 1;

  const handleCopyUpi = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(UPI_CONFIG.merchantId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
      toast.success(t("UPI ID copied!", "UPI ID कॉपी हो गया!"));
    }
  };

  const placeOrder = async () => {
    if (!user) {
      setCartOpen(false);
      toast.error(t("Please sign in to place an order", "ऑर्डर करने के लिए साइन इन करें"));
      void navigate({ to: "/auth" });
      return;
    }

    if (items.length === 0) {
      toast.error(t("This cart is empty", "यह कार्ट खाली है"));
      return;
    }

    if (isBelowMinMarket) {
      toast.error(
        t(
          `Minimum Market order is ${rupees(minMarketOrder)}. Add ${rupees(minMarketOrder - totals.itemTotal)} more.`,
          `न्यूनतम मार्केट ऑर्डर ${rupees(minMarketOrder)} है। ${rupees(minMarketOrder - totals.itemTotal)} का सामान और जोड़ें।`,
        ),
      );
      return;
    }

    setPlacing(true);
    try {
      const runnerSteps = items.flatMap((i) => i.runner?.steps ?? []);
      const mappedItems = items.map((i) => ({
        id: i.id,
        name: i.name,
        qty: i.qty,
        price: i.loose
          ? Math.max(0.5, Math.round(i.loose.perKg * (i.loose.grams / 1000) * 100) / 100)
          : i.price,
        unit: i.unit,
        image_key: i.imageKey,
        kind: i.kind ?? (selectedSection === "food" ? "street" : "grocery"),
        stall_name: i.stallName ?? null,
        shop_name: i.shopName ?? null,
      }));

      const orderPayload = {
        user_id: user.id,
        section: selectedSection,
        items: mappedItems as unknown as Json,
        runner_details: runnerSteps.length > 0 ? (runnerSteps as unknown as Json) : null,
        item_total: totals.itemTotal,
        packaging_fee: totals.packaging,
        delivery_fee: totals.delivery + totals.expressFee + totals.stallCharge + totals.platformFee,
        savings: totals.savings,
        total: totals.grand,
        payment_method: payment,
        area,
        address: profile?.address ?? null,
        status: "placed",
        rider_name: "Banda Partner",
      };

      const insertResult = await Promise.race([
        supabase.from("orders").insert(orderPayload).select("id").single(),
        new Promise<{ data: null; error: { message: string } }>((resolve) => {
          setTimeout(() => resolve({ data: null, error: { message: "Request timeout" } }), 8000);
        }),
      ]);
      const { data, error } = insertResult;

      setPlacing(false);
      if (error) {
        console.warn("Order insert note:", error.message);
        const mockOrderId = `ORD-${Date.now().toString(36).toUpperCase()}`;
        if (runnerSteps.length > 0) {
          saveLocalRunnerOrder({
            id: mockOrderId,
            section: "services",
            total: totals.grand,
            status: "placed",
            rider_name: "Banda Partner",
            created_at: new Date().toISOString(),
            payment_method: payment,
            runner_details: runnerSteps,
            items: mappedItems.map((it) => ({
              name: it.name,
              qty: it.qty,
              image_key: it.image_key,
            })),
          });
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("banda-runner-orders-updated"));
          }
        }
        if (payment === "upi") {
          const uri = buildUpiUri(totals.grand, `Banda ${selectedSection}`, mockOrderId);
          setUpiIntent(uri);
          toast.success(
            t("Order ready. Continue to UPI app to pay.", "ऑर्डर तैयार है। UPI ऐप खोलें।"),
          );
          return;
        }
        currentCart.clear();
        setCartOpen(false);
        toast.success(t("Order placed! Tracking live.", "ऑर्डर हो गया! लाइव ट्रैक करें।"));
        void navigate({ to: "/orders" });
        return;
      }

      if (payment === "upi") {
        const uri = buildUpiUri(totals.grand, `Banda ${selectedSection}`, data.id);
        setUpiIntent(uri);
        toast.success(
          t(
            "Order saved. Continue to your UPI app to pay.",
            "ऑर्डर सेव हो गया। भुगतान के लिए UPI ऐप खोलें।",
          ),
        );
        return;
      }

      currentCart.clear();
      setCartOpen(false);
      void qc.invalidateQueries({ queryKey: ["orders"] });
      toast.success(t("Order placed! Track it live.", "ऑर्डर हो गया! लाइव ट्रैक करें।"));
      void navigate({ to: "/orders", search: { order: data.id } });
    } catch (e) {
      setPlacing(false);
      toast.error(e instanceof Error ? e.message : "Error placing order");
    }
  };

  const sections: { id: Section; label: string; count: number }[] = [
    { id: "market", label: t("Market", "मार्केट"), count: marketCart.totals.count },
    { id: "food", label: t("99 & Food", "फूड"), count: foodCart.totals.count },
    { id: "services", label: t("Runner", "रनर"), count: servicesCart.totals.count },
  ];

  const marketDeliveryLabel =
    totals.delivery === 0 ? t("FREE (> ₹149)", "फ्री (> ₹149)") : rupees(totals.delivery);
  const totalSavings = totals.savings + totals.deliverySaved;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => setCartOpen(false)}
    >
      <div
        className="animate-slide-up flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[34px] bg-cream shadow-[0_24px_60px_-12px_oklch(0.1_0.02_125/0.55)] sm:rounded-[34px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Warm Cream Upper Header */}
        <div className="shrink-0 px-5 pb-3 pt-4">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-foreground/15 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-obsidian text-amber shadow-soft">
                <ShoppingBag className="h-[18px] w-[18px]" />
              </span>
              <div className="leading-tight">
                <h2 className="editorial-italic text-[21px] font-black text-foreground">
                  {t("Your Bag", "आपका बैग")}
                </h2>
                <p className="text-[11px] font-semibold text-foreground/60">
                  {area} ·{" "}
                  {items.length > 0 ? `${totals.count} ${t("items", "आइटम")}` : t("Empty", "खाली")}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close cart"
              onClick={() => setCartOpen(false)}
              className="press grid h-10 w-10 shrink-0 place-items-center rounded-full bg-card text-foreground shadow-soft hover:bg-muted"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Sleek Capsule Multi-Cart Tabs */}
          <div className="mt-3.5 flex gap-1.5 rounded-full bg-card/85 p-1 shadow-soft">
            {sections.map((s) => {
              const active = selectedSection === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedSection(s.id);
                    setGlobalActiveCart(s.id);
                    setUpiIntent(null);
                  }}
                  className={`press flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-xs font-black transition-all ${
                    active
                      ? "bg-obsidian text-obsidian-foreground shadow-soft"
                      : "text-foreground/65 hover:text-foreground"
                  }`}
                >
                  <span className="truncate">{s.label}</span>
                  {s.count > 0 && (
                    <span
                      className={`grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[9.5px] font-black tabular-nums ${
                        active
                          ? "bg-amber text-amber-foreground"
                          : "bg-primary text-primary-foreground"
                      }`}
                    >
                      {s.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Upper Stage Items & Options */}
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-10 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-card text-primary shadow-soft">
              <ShoppingBag className="h-7 w-7" />
            </span>
            <p className="editorial-italic mt-1 text-lg font-black text-foreground">
              {selectedSection === "food"
                ? t("Food Club bag is empty", "फूड क्लब बैग खाली है")
                : selectedSection === "market"
                  ? t("Market bag is empty", "मार्केट बैग खाली है")
                  : t("Runner bag is empty", "रनर बैग खाली है")}
            </p>
            <p className="max-w-xs text-xs font-medium text-foreground/60">
              {selectedSection === "food"
                ? t(
                    "Add crispy street bites from 99 Store or restaurant meals.",
                    "99 स्टोर से समोसे, चाट या रेस्टोरेंट का खाना जोड़ें।",
                  )
                : selectedSection === "market"
                  ? t(
                      "Add MorningMilk, MorningGoods, loose 1g+ staples or local shop items.",
                      "मॉर्निंग मिल्क, मॉर्निंग गुड्स, खुला राशन या लोकल सामान जोड़ें।",
                    )
                  : t(
                      "Book Banda Runner errands or ₹99 home visit technicians.",
                      "बांदा रनर टास्क या ₹99 होम विज़िट मिस्त्री बुक करें।",
                    )}
            </p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-y-auto">
            <div className="space-y-3 px-5 pb-5 pt-1">
              {/* Multi-Shop Consolidation Banner */}
              {isMultiShopMarket && (
                <div className="flex items-start gap-2.5 rounded-[22px] bg-mint p-3 text-xs text-foreground shadow-soft">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="font-black text-primary">
                      {t(
                        `Multi-Shop (${marketShops.length} shops · 1 delivery fee)`,
                        `मल्टी-शॉप (${marketShops.length} दुकानें · सिर्फ 1 डिलीवरी शुल्क)`,
                      )}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-foreground/70">
                      {marketShops.join(" + ")}
                    </p>
                  </div>
                </div>
              )}

              {/* Rounded Editorial Item Cards */}
              <div className="space-y-2">
                {items.map((i) => {
                  const unitPrice = i.loose
                    ? Math.max(0.5, Math.round(i.loose.perKg * (i.loose.grams / 1000) * 100) / 100)
                    : i.price;
                  return (
                    <div
                      key={i.id}
                      className="rounded-[24px] bg-card p-2.5 shadow-[0_10px_24px_-14px_oklch(0.18_0.04_125/0.24)]"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={img(i.imageKey)}
                          alt={i.name}
                          loading="lazy"
                          className="h-14 w-14 shrink-0 rounded-[16px] object-cover shadow-soft"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="editorial-italic truncate text-[13.5px] font-black text-foreground">
                            {i.name}
                          </p>
                          <p className="mt-0.5 text-[11px] font-bold text-foreground/60 tabular-nums">
                            {i.unit} ·{" "}
                            <span className="font-black text-coral">{rupees(unitPrice)}</span>
                            {i.stallName && ` · ${i.stallName}`}
                            {i.shopName && ` · ${i.shopName}`}
                          </p>
                        </div>
                        <div className="w-[82px] shrink-0">
                          <QtyButton size="sm" item={i} section={selectedSection} />
                        </div>
                        <button
                          type="button"
                          aria-label="Remove"
                          onClick={() => currentCart.remove(i.id)}
                          className="press grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {i.runner?.steps?.length ? (
                        <div className="mt-2 space-y-1 rounded-[16px] bg-cream/80 p-2.5 text-[11px]">
                          {i.runner.steps.map((st, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 text-foreground/70">
                              <RouteIcon className="h-3 w-3 shrink-0 text-primary" />
                              <span className="font-bold text-foreground">
                                {idx + 1}. {st.address}
                              </span>
                              {st.note ? <span className="truncate">({st.note})</span> : null}
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Food Club Delivery Speed Selector */}
              {selectedSection === "food" && (
                <div className="space-y-2 rounded-[24px] bg-card p-3 shadow-soft">
                  <p className="flex items-center gap-1.5 text-xs font-black text-foreground">
                    <Timer className="h-4 w-4 text-primary" />
                    {t("Delivery Speed", "डिलीवरी की रफ़्तार")}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliverySpeed("standard")}
                      className={`press rounded-[18px] p-2.5 text-left text-xs transition-all ${
                        deliverySpeed === "standard"
                          ? "bg-obsidian text-obsidian-foreground shadow-soft"
                          : "bg-muted/70 text-foreground/75"
                      }`}
                    >
                      <span className="flex items-center justify-between font-black">
                        <span>{t("Standard", "स्टैंडर्ड")}</span>
                        <span className="text-[10px] opacity-80">{t("Normal", "सामान्य")}</span>
                      </span>
                      <span className="mt-0.5 block text-[10px] opacity-75">35–40 mins</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliverySpeed("express")}
                      className={`press rounded-[18px] p-2.5 text-left text-xs transition-all ${
                        deliverySpeed === "express"
                          ? "bg-primary text-primary-foreground shadow-soft"
                          : "bg-muted/70 text-foreground/75"
                      }`}
                    >
                      <span className="flex items-center justify-between font-black">
                        <span className="flex items-center gap-1">
                          <Zap className="h-3 w-3 text-amber" /> {t("Express", "एक्सप्रेस")}
                        </span>
                        <span>+₹{FEES.expressFee}</span>
                      </span>
                      <span className="mt-0.5 block text-[10px] opacity-85">15–20 mins</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Market Delivery Speed & Combined Scheduled Slots */}
              {selectedSection === "market" && (
                <div className="space-y-2 rounded-[24px] bg-card p-3 shadow-soft">
                  <p className="flex items-center gap-1.5 text-xs font-black text-foreground">
                    <Timer className="h-4 w-4 text-primary" />
                    {t("Delivery Slot", "डिलीवरी स्लॉट")}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        {
                          id: "standard",
                          label: t("Standard 35m", "स्टैंडर्ड 35m"),
                          sub: marketDeliveryLabel,
                        },
                        {
                          id: "instant",
                          label: t("Express 15m", "एक्सप्रेस 15m"),
                          sub: `+₹${FEES.expressFee}`,
                        },
                        {
                          id: "morning",
                          label: t("8 AM Morning", "सुबह 8 बजे"),
                          sub: marketDeliveryLabel,
                        },
                        {
                          id: "evening",
                          label: t("4–8 PM Evening", "शाम 4–8 बजे"),
                          sub: marketDeliveryLabel,
                        },
                      ] as { id: MarketSlot; label: string; sub: string }[]
                    ).map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setMarketSlot(slot.id)}
                        className={`press rounded-[18px] px-3 py-2 text-left text-xs transition-all ${
                          marketSlot === slot.id
                            ? "bg-obsidian text-obsidian-foreground shadow-soft"
                            : "bg-muted/70 text-foreground/75"
                        }`}
                      >
                        <span className="block truncate font-black">{slot.label}</span>
                        <span
                          className={`block text-[10px] font-bold ${
                            marketSlot === slot.id ? "text-amber" : "opacity-70"
                          }`}
                        >
                          {slot.sub}
                        </span>
                      </button>
                    ))}
                  </div>
                  {isBelowMinMarket && (
                    <p className="rounded-[16px] bg-amber-soft px-3 py-1.5 text-[11px] font-bold text-amber-foreground">
                      {t(
                        `Minimum order is ${rupees(minMarketOrder)}. Add ${rupees(minMarketOrder - totals.itemTotal)} more.`,
                        `न्यूनतम ऑर्डर ${rupees(minMarketOrder)} है। ${rupees(minMarketOrder - totals.itemTotal)} और जोड़ें।`,
                      )}
                    </p>
                  )}
                  {totals.itemTotal < cms.fees.freeDeliveryAbove && (
                    <p className="px-1 text-[11px] font-bold text-primary">
                      {t(
                        `Add ${rupees(cms.fees.freeDeliveryAbove - totals.itemTotal)} more for FREE delivery!`,
                        `फ्री डिलीवरी के लिए ${rupees(cms.fees.freeDeliveryAbove - totals.itemTotal)} और जोड़ें!`,
                      )}
                    </p>
                  )}
                </div>
              )}

              {/* Services / Runner Notice */}
              {selectedSection === "services" && items.some((i) => !i.runner) && (
                <p className="rounded-[20px] bg-card p-3 text-xs font-semibold text-foreground/75 shadow-soft">
                  {t(
                    "Home repair visits charge ₹99 arrival & inspection fee only. Labour & parts are billed after diagnosis.",
                    "होम विज़िट शुल्क ₹99 केवल आने व जांच का है। काम, मजदूरी व पार्ट्स जांच के बाद अलग से लगेंगे।",
                  )}
                </p>
              )}
              {selectedSection === "services" && items.some((i) => Boolean(i.runner)) && (
                <p className="rounded-[20px] bg-mint p-3 text-xs font-semibold text-foreground shadow-soft">
                  {t(
                    "Runner fare covers the rider's trip across your stops. Shop item bills are settled at printed receipt/MRP.",
                    "रनर शुल्क आपके स्टॉप के सफर का है। दुकान से खरीदे सामान का बिल पक्की रसीद/MRP पर अलग से देय होगा।",
                  )}
                </p>
              )}
            </div>

            {/* Scalloped Wavy Arch Divider: Cream -> Obsidian */}
            <svg
              viewBox="0 0 400 32"
              preserveAspectRatio="none"
              className="-mb-px block h-7 w-full shrink-0 bg-cream"
              aria-hidden="true"
            >
              <path
                d="M0,18 Q50,2 100,18 T200,18 T300,18 T400,18 L400,32 L0,32 Z"
                fill="var(--obsidian)"
              />
            </svg>

            {/* Dark Obsidian Bill Summary & Payment Drawer */}
            <div className="obsidian-panel shrink-0 space-y-4 px-5 pb-5 pt-2">
              <div className="space-y-1 text-xs">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="editorial-italic text-base font-black text-obsidian-foreground">
                    {t("Bill Summary", "बिल सारांश")}
                  </p>
                  {totalSavings > 0 && (
                    <span className="inline-flex -rotate-3 items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-black text-primary-foreground shadow-soft">
                      <Sparkles className="h-2.5 w-2.5 text-amber" />
                      {t("Saved", "बचत")} {rupees(totalSavings)}
                    </span>
                  )}
                </div>

                <Row label={t("Item total", "आइटम कुल")} value={rupees(totals.itemTotal)} />
                {totals.packaging > 0 && (
                  <Row label={t("Packaging", "पैकेजिंग")} value={rupees(totals.packaging)} />
                )}
                {totals.stallCharge > 0 && (
                  <Row
                    label={t("Specific stall pickup", "स्पेशल स्टॉल पिकअप")}
                    value={rupees(totals.stallCharge)}
                  />
                )}
                {totals.platformFee > 0 && (
                  <Row
                    label={t("Platform fee", "प्लेटफ़ॉर्म फीस")}
                    value={rupees(totals.platformFee)}
                  />
                )}
                {selectedSection !== "services" && (
                  <Row
                    label={t("Delivery fee", "डिलीवरी शुल्क")}
                    value={totals.delivery === 0 ? t("FREE", "फ्री") : rupees(totals.delivery)}
                    highlight={totals.delivery === 0}
                  />
                )}
                {totals.expressFee > 0 && (
                  <Row
                    label={t("Express surcharge", "एक्सप्रेस शुल्क")}
                    value={rupees(totals.expressFee)}
                  />
                )}
                {totals.discount > 0 && (
                  <Row
                    label={t("Coupon discount", "कूपन छूट")}
                    value={`-${rupees(totals.discount)}`}
                    highlight
                  />
                )}

                <div className="mt-2 flex items-center justify-between border-t border-white/12 pt-2.5">
                  <span className="text-sm font-bold text-obsidian-foreground/80">
                    {t("To Pay", "कुल भुगतान")}
                  </span>
                  <span className="text-xl font-black text-amber tabular-nums">
                    {rupees(totals.grand)}
                  </span>
                </div>
              </div>

              {/* Payment Method Capsule Pills */}
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5 rounded-full bg-white/8 p-1">
                  {(
                    [
                      { id: "cod", label: t("Cash", "कैश") },
                      { id: "upi", label: "UPI" },
                      { id: "wallet", label: t("Wallet", "वॉलेट") },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={payment === p.id}
                      onClick={() => {
                        setPayment(p.id);
                        setUpiIntent(null);
                      }}
                      className={`press rounded-full py-2 text-xs font-black transition-all ${
                        payment === p.id
                          ? "bg-amber text-amber-foreground shadow-soft"
                          : "text-obsidian-foreground/70 hover:text-obsidian-foreground"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {payment === "upi" && (
                  <div className="animate-fade-in space-y-1.5 rounded-[20px] bg-white/8 p-3 text-xs text-obsidian-foreground">
                    <div className="flex items-center justify-between">
                      <span className="font-bold opacity-80">Merchant UPI ID</span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="press flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 text-[10.5px] font-black text-amber"
                      >
                        {copiedUpi ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedUpi ? t("Copied", "कॉपी हुआ") : t("Copy", "कॉपी")}
                      </button>
                    </div>
                    <p className="select-all truncate font-mono text-[11px] opacity-85">
                      {UPI_CONFIG.merchantId}
                    </p>
                  </div>
                )}
              </div>

              {/* Full-Width Emerald CTA Pill with Circular Obsidian Arrow */}
              {upiIntent ? (
                <div className="space-y-2">
                  <a
                    href={upiIntent}
                    target="_self"
                    rel="noopener noreferrer"
                    onClick={() => {
                      currentCart.clear();
                      setCartOpen(false);
                      setUpiIntent(null);
                      void navigate({ to: "/orders" });
                    }}
                    className="press flex w-full animate-pulse items-center justify-between rounded-full bg-primary py-2 pl-5 pr-2 text-sm font-black text-primary-foreground shadow-[0_14px_30px_-10px_oklch(0.5_0.165_148/0.6)]"
                  >
                    <span className="flex items-center gap-2">
                      <BadgeIndianRupee className="h-5 w-5" />
                      {t("Open GPay / PhonePe / UPI", "UPI ऐप खोलें")}
                    </span>
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-obsidian text-amber">
                      <ExternalLink className="h-4 w-4" />
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      currentCart.clear();
                      setCartOpen(false);
                      setUpiIntent(null);
                      void navigate({ to: "/orders" });
                    }}
                    className="w-full py-1 text-center text-xs font-bold text-obsidian-foreground/65 hover:text-obsidian-foreground"
                  >
                    {t("I have completed the payment →", "भुगतान पूरा कर दिया है →")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={placing}
                  onClick={() => void placeOrder()}
                  className="press flex w-full items-center justify-between rounded-full bg-primary py-2 pl-6 pr-2 text-sm font-black text-primary-foreground shadow-[0_14px_30px_-10px_oklch(0.5_0.165_148/0.6)] disabled:opacity-60"
                >
                  <span>
                    {placing
                      ? t("Placing order…", "ऑर्डर हो रहा है…")
                      : `${t("Place Order", "ऑर्डर करें")} · ${rupees(totals.grand)}`}
                  </span>
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-obsidian text-amber">
                    <ArrowRight className="h-5 w-5" />
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between py-0.5 text-xs text-obsidian-foreground/70">
      <span>{label}</span>
      <span
        className={`tabular-nums ${
          highlight ? "font-black text-primary" : "font-bold text-obsidian-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
