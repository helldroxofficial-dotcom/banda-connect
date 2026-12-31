import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AREAS, FEES, FOOD_FEES, RUNNER_FEES, runnerQuote } from "@/lib/local-data";
import { CMS_EVENT, DEFAULT_CMS, getCmsConfig, type CmsFees } from "@/lib/cms-store";
import type { RunnerStep } from "@/lib/local-data";

export type Section = "food" | "market" | "services";

export type CartItem = {
  id: string;
  name: string;
  hindi?: string | null;
  price: number;
  mrp?: number | null;
  unit: string;
  imageKey: string;
  qty: number;
  /** "street" items follow Local Bites rules: min 2 plates, no packaging, flat ₹10 delivery. */
  kind?: "grocery" | "street" | "restaurant";
  /** Minimum plates/packs per order (street food = 2). */
  minQty?: number;
  /** Set when the user picked one specific stall (extra ₹10). */
  stallId?: string | null;
  stallName?: string | null;
  /** Premium Food Club restaurant item (₹9 platform fee + restaurant delivery). */
  restaurantId?: string | null;
  restaurantName?: string | null;
  /** Optional local shop metadata for multi-shop consolidation in Market cart. */
  shopId?: string | null;
  shopName?: string | null;
  /** Loose, open-measured grocery: price per kg with a custom weight. */
  loose?: { perKg: number; grams: number } | null;
  /** Banda Runner task: ordered multi-point steps. */
  runner?: { steps: RunnerStep[] } | null;
};

export type AppliedCoupon = {
  code: string;
  description_en: string;
  description_hi: string;
  merchant_name: string | null;
  discount: number;
};

export function computeCouponDiscount(
  coupon: {
    discount_type: string;
    discount_value: number | string;
    min_order: number | string;
    max_discount: number | string | null;
  },
  itemTotal: number,
): number {
  const min = Number(coupon.min_order) || 0;
  if (itemTotal < min) return 0;
  const pct = Number(coupon.discount_value) || 0;
  const raw = coupon.discount_type === "percent" ? Math.round((itemTotal * pct) / 100) : pct;
  const cap = coupon.max_discount != null ? Number(coupon.max_discount) : Infinity;
  return Math.min(raw, cap, itemTotal);
}

export type Lang = "en" | "hi";
export type Theme = "light" | "dark";
export type DeliverySpeed = "standard" | "express";
export type MarketSlot = "standard" | "instant" | "morning" | "evening";

type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  phone_verified: boolean;
  area: string | null;
  address: string | null;
  address_verified: boolean;
  lat: number | null;
  lng: number | null;
  wallet_balance: number;
  language: string;
};

export type SectionTotals = {
  count: number;
  itemTotal: number;
  savings: number;
  packaging: number;
  delivery: number;
  deliverySaved: number;
  stallCharge: number;
  expressFee: number;
  platformFee: number;
  discount: number;
  grand: number;
};

export type SectionCart = {
  items: CartItem[];
  qtyOf: (id: string) => number;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  addLoose: (item: Omit<CartItem, "qty"> & { loose: { perKg: number; grams: number } }) => void;
  dec: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
  totals: SectionTotals;
  coupon: AppliedCoupon | null;
  setCoupon: (c: AppliedCoupon | null) => void;
  t: (en: string, hi: string) => string;
};

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (en: string, hi: string) => string;
  area: string;
  setArea: (a: string) => void;

  cart: Record<Section, SectionCart>;
  carts: Record<Section, SectionCart>;
  food: SectionCart;
  market: SectionCart;
  services: SectionCart;

  activeCart: Section;
  setActiveCart: (s: Section) => void;

  totals: SectionTotals & { streetTotal?: number };
  items: CartItem[];
  express: boolean;
  setExpress: (v: boolean) => void;
  deliverySpeed: DeliverySpeed;
  setDeliverySpeed: (s: DeliverySpeed) => void;
  clear: () => void;
  remove: (id: string) => void;

  marketSlot: MarketSlot;
  setMarketSlot: (s: MarketSlot) => void;

  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;

  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  assistantOn: boolean;
  setAssistantOn: (v: boolean) => void;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  isRider: boolean;
  authReady: boolean;
  refreshProfile: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<void>;
  signOut: () => Promise<void>;
  loginLocal: (data: {
    name: string;
    email: string;
    phone?: string;
    role?: "user" | "admin" | "rider";
    avatar?: string;
  }) => void;
};

const AppCtx = createContext<Ctx | null>(null);
const CART_KEY = "banda.carts.v2";
const LANG_KEY = "banda.lang";
const AREA_KEY = "banda.area";
const AI_KEY = "banda.ai.on";
const THEME_KEY = "banda.theme";

const emptyTotals: SectionTotals = {
  count: 0,
  itemTotal: 0,
  savings: 0,
  packaging: 0,
  delivery: 0,
  deliverySaved: 0,
  stallCharge: 0,
  expressFee: 0,
  platformFee: 0,
  discount: 0,
  grand: 0,
};

function linePrice(item: CartItem): number {
  if (item.loose) {
    return Math.max(0.5, Math.round(item.loose.perKg * (item.loose.grams / 1000) * 100) / 100);
  }
  return item.price;
}
function lineTotal(item: CartItem): number {
  return linePrice(item) * item.qty;
}

function calculateTotals(
  section: Section,
  items: CartItem[],
  applied: AppliedCoupon | null,
  marketSlot: MarketSlot,
  foodSpeed: DeliverySpeed,
  cmsFees: CmsFees,
): SectionTotals {
  const count = items.reduce((s, i) => s + i.qty, 0);
  const itemTotal = Math.round(items.reduce((s, i) => s + lineTotal(i), 0) * 100) / 100;
  const savings = Math.max(
    0,
    Math.round(
      items.reduce((s, i) => s + Math.max(0, (i.mrp ?? i.price) - linePrice(i)) * i.qty, 0),
    ),
  );

  if (section === "food") {
    const streetTotal = items
      .filter((i) => i.kind === "street")
      .reduce((s, i) => s + lineTotal(i), 0);
    const restaurantTotal = items
      .filter((i) => i.kind === "restaurant")
      .reduce((s, i) => s + lineTotal(i), 0);
    const platformFee = restaurantTotal > 0 ? cmsFees.platformFee : 0;
    const delivery =
      (streetTotal > 0 ? cmsFees.streetDelivery : 0) +
      (restaurantTotal > 0 ? cmsFees.restaurantDelivery : 0);
    const stallCharge = items.some((i) => i.stallId) ? cmsFees.stallPickupExtra : 0;
    const expressFee = foodSpeed === "express" && itemTotal > 0 ? cmsFees.expressFee : 0;
    const discount = applied ? computeCouponDiscount(applied as never, itemTotal) : 0;
    return {
      ...emptyTotals,
      count,
      itemTotal,
      savings,
      delivery,
      stallCharge,
      expressFee,
      platformFee,
      discount,
      grand: Math.max(
        0,
        Math.round(itemTotal + platformFee + delivery + stallCharge + expressFee - discount),
      ),
    };
  }

  if (section === "market") {
    const hasPackaged = items.some((i) => !i.loose);
    const packaging = hasPackaged ? FEES.packaging : 0;
    // Multi-shop consolidation: single flat fee regardless of how many distinct shops are in the cart
    const base =
      itemTotal === 0
        ? 0
        : itemTotal >= cmsFees.freeDeliveryAbove
          ? 0
          : itemTotal < FEES.smallOrderBelow
            ? cmsFees.smallOrderFee
            : cmsFees.standardFee;
    const delivery = base;
    const expressFee = marketSlot === "instant" && itemTotal > 0 ? cmsFees.expressFee : 0;
    const discount = applied ? computeCouponDiscount(applied as never, itemTotal) : 0;
    return {
      ...emptyTotals,
      count,
      itemTotal,
      savings,
      packaging,
      delivery,
      expressFee,
      discount,
      deliverySaved: itemTotal > 0 && base === 0 ? cmsFees.standardFee : 0,
      grand: Math.max(0, Math.round(itemTotal + packaging + delivery + expressFee - discount)),
    };
  }

  const discount = applied ? computeCouponDiscount(applied as never, itemTotal) : 0;
  return {
    ...emptyTotals,
    count,
    itemTotal,
    savings,
    discount,
    grand: Math.max(0, Math.round(itemTotal - discount)),
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [cartsState, setCartsState] = useState<Record<Section, CartItem[]>>({
    food: [],
    market: [],
    services: [],
  });
  const [coupons, setCoupons] = useState<Record<Section, AppliedCoupon | null>>({
    food: null,
    market: null,
    services: null,
  });
  const [lang, setLangState] = useState<Lang>("en");
  const [theme, setThemeState] = useState<Theme>("light");
  const [area, setAreaState] = useState<string>(AREAS[0]);
  const [marketSlot, setMarketSlotState] = useState<MarketSlot>("standard");
  const [deliverySpeed, setDeliverySpeedState] = useState<DeliverySpeed>("standard");
  const [cartOpen, setCartOpen] = useState(false);
  const [assistantOn, setAssistantOnState] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isRider, setIsRider] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [cmsFees, setCmsFees] = useState<CmsFees>(DEFAULT_CMS.fees);

  const [localUser, setLocalUser] = useState<{
    id: string;
    name: string;
    email: string;
    phone: string;
    role: "user" | "admin" | "rider";
  } | null>(null);

  const loginLocal = useCallback(
    (data: {
      name: string;
      email: string;
      phone?: string;
      role?: "user" | "admin" | "rider";
      avatar?: string;
    }) => {
      const id = `usr_${Date.now().toString(36)}`;
      const safePhone = data.phone?.replace(/\D/g, "") || "9415012345";
      const userObj = {
        id,
        name: data.name,
        email: data.email,
        phone: safePhone,
        role: data.role || "user",
        avatar: data.avatar,
      };
      setLocalUser(userObj);
      try {
        localStorage.setItem("banda.local_user", JSON.stringify(userObj));
      } catch {
        /* ignore */
      }
      setProfile({
        id,
        full_name: data.name,
        phone: safePhone,
        phone_verified: true,
        area: area || AREAS[0],
        address: `${area || AREAS[0]}, Banda`,
        address_verified: true,
        lat: 25.4764,
        lng: 80.3353,
        wallet_balance: 500,
        language: lang,
      });
      setIsAdmin(data.role === "admin");
      setIsRider(data.role === "rider");
      setAuthReady(true);
    },
    [area, lang],
  );

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      setProfile((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch };
        return next;
      });

      if (localUser) {
        const updatedLocal = {
          ...localUser,
          name: patch.full_name ?? localUser.name,
          phone: patch.phone ?? localUser.phone,
        };
        setLocalUser(updatedLocal);
        try {
          localStorage.setItem("banda.local_user", JSON.stringify(updatedLocal));
        } catch {
          /* ignore */
        }
      }

      if (session?.user?.id) {
        try {
          await supabase.from("profiles").update(patch).eq("id", session.user.id);
        } catch (e) {
          console.warn("Remote profile sync note:", e);
        }
      }
    },
    [localUser, session],
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<Section, CartItem[]>>;
        setCartsState({
          food: parsed.food ?? [],
          market: parsed.market ?? [],
          services: parsed.services ?? [],
        });
      }
      const l = localStorage.getItem(LANG_KEY);
      if (l === "hi" || l === "en") setLangState(l);
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === "dark" || savedTheme === "light") {
        setThemeState(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      }
      const a = localStorage.getItem(AREA_KEY);
      if (a) setAreaState(a);
      const ai = localStorage.getItem(AI_KEY);
      if (ai === "0") setAssistantOnState(false);

      // Restore local user if no remote session
      const savedUser = localStorage.getItem("banda.local_user");
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setLocalUser(parsed);
        setProfile({
          id: parsed.id,
          full_name: parsed.name,
          phone: parsed.phone,
          phone_verified: true,
          area: a || AREAS[0],
          address: `${a || AREAS[0]}, Banda`,
          address_verified: true,
          lat: 25.4764,
          lng: 80.3353,
          wallet_balance: 500,
          language: l === "hi" || l === "en" ? l : "en",
        });
        setIsAdmin(parsed.role === "admin");
        setIsRider(parsed.role === "rider");
        setAuthReady(true);
      }

      setCmsFees(getCmsConfig().fees);
    } catch {
      /* ignore */
    }
    const onCmsUpdate = () => setCmsFees(getCmsConfig().fees);
    window.addEventListener(CMS_EVENT, onCmsUpdate);
    window.addEventListener("storage", onCmsUpdate);
    return () => {
      window.removeEventListener(CMS_EVENT, onCmsUpdate);
      window.removeEventListener("storage", onCmsUpdate);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cartsState));
    } catch {
      /* ignore */
    }
  }, [cartsState]);

  const loadRoleAndProfile = useCallback(async (uid: string) => {
    try {
      const [{ data: prof }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", uid),
      ]);
      if (prof) setProfile(prof as Profile);
      if (roles) {
        setIsAdmin(Boolean(roles?.some((r) => r.role === "admin")));
        setIsRider(Boolean(roles?.some((r) => r.role === "rider")));
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setAuthReady(true);
      if (s?.user) {
        setTimeout(() => void loadRoleAndProfile(s.user.id), 0);
      } else if (!localUser) {
        setProfile(null);
        setIsAdmin(false);
        setIsRider(false);
      }
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (data?.session) {
        setSession(data.session);
        if (data.session.user) void loadRoleAndProfile(data.session.user.id);
      }
      setAuthReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadRoleAndProfile, localUser]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const setArea = useCallback((a: string) => {
    setAreaState(a);
    try {
      localStorage.setItem(AREA_KEY, a);
    } catch {
      /* ignore */
    }
  }, []);

  const setAssistantOn = useCallback((v: boolean) => {
    setAssistantOnState(v);
    try {
      localStorage.setItem(AI_KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, []);

  const add = useCallback((section: Section, item: Omit<CartItem, "qty">, qty = 1) => {
    const min = Math.max(1, item.minQty ?? 1);
    setCartsState((prev) => {
      const list = prev[section];
      const found = list.find((i) => i.id === item.id);
      let next: CartItem[];
      if (found) {
        next = list.map((i) => (i.id === item.id ? { ...i, qty: i.qty + Math.max(1, qty) } : i));
      } else {
        next = [...list, { ...item, qty: Math.max(min, qty) }];
      }
      return { ...prev, [section]: next };
    });
  }, []);

  const addLoose = useCallback(
    (
      section: Section,
      item: Omit<CartItem, "qty"> & { loose: { perKg: number; grams: number } },
    ) => {
      setCartsState((prev) => {
        const list = prev[section];
        const found = list.find((i) => i.id === item.id);
        let next: CartItem[];
        if (found) {
          next = list.map((i) => (i.id === item.id ? { ...i, loose: item.loose } : i));
        } else {
          next = [...list, { ...item, qty: 1 }];
        }
        return { ...prev, [section]: next };
      });
    },
    [],
  );

  const dec = useCallback((section: Section, id: string) => {
    setCartsState((prev) => {
      const list = prev[section];
      const next = list.flatMap((i) => {
        if (i.id !== id) return [i];
        const min = Math.max(1, i.minQty ?? 1);
        return i.qty - 1 >= min ? [{ ...i, qty: i.qty - 1 }] : [];
      });
      return { ...prev, [section]: next };
    });
  }, []);

  const remove = useCallback((section: Section, id: string) => {
    setCartsState((prev) => ({ ...prev, [section]: prev[section].filter((i) => i.id !== id) }));
  }, []);

  const clear = useCallback((section: Section) => {
    setCartsState((prev) => ({ ...prev, [section]: [] }));
    setCoupons((prev) => ({ ...prev, [section]: null }));
  }, []);

  const setCoupon = useCallback((section: Section, c: AppliedCoupon | null) => {
    setCoupons((prev) => ({ ...prev, [section]: c }));
  }, []);

  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme);
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", nextTheme === "dark");
    }
    try {
      localStorage.setItem(THEME_KEY, nextTheme);
    } catch {
      /* ignore */
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const setMarketSlot = useCallback((s: MarketSlot) => {
    setMarketSlotState(s);
    if (s === "instant") setDeliverySpeedState("express");
    else if (s === "standard") setDeliverySpeedState("standard");
  }, []);

  const setDeliverySpeed = useCallback((s: DeliverySpeed) => {
    setDeliverySpeedState(s);
    setMarketSlotState((prev) =>
      s === "express" ? "instant" : prev === "instant" ? "standard" : prev,
    );
  }, []);

  const t = useCallback((en: string, hi: string) => (lang === "hi" ? hi : en), [lang]);
  const [activeCart, setActiveCart] = useState<Section>("market");
  const express = deliverySpeed === "express";
  const setExpress = useCallback(
    (v: boolean) => setDeliverySpeed(v ? "express" : "standard"),
    [setDeliverySpeed],
  );

  const clearAll = useCallback(() => {
    clear("food");
    clear("market");
    clear("services");
  }, [clear]);

  const removeItem = useCallback(
    (id: string) => {
      remove("food", id);
      remove("market", id);
      remove("services", id);
    },
    [remove],
  );

  const makeCart = useCallback(
    (section: Section): SectionCart => {
      const items = cartsState[section];
      const applied = coupons[section];
      const totals = calculateTotals(section, items, applied, marketSlot, deliverySpeed, cmsFees);

      return {
        items,
        qtyOf: (id: string) => items.find((i) => i.id === id)?.qty ?? 0,
        add: (item, qty = 1) => add(section, item, qty),
        addLoose: (item) => addLoose(section, item),
        dec: (id) => dec(section, id),
        remove: (id) => remove(section, id),
        clear: () => clear(section),
        totals,
        coupon: applied,
        setCoupon: (c) => setCoupon(section, c),
        t,
      };
    },
    [
      cartsState,
      coupons,
      add,
      addLoose,
      dec,
      remove,
      clear,
      setCoupon,
      marketSlot,
      deliverySpeed,
      cmsFees,
      t,
    ],
  );

  const food = useMemo(() => makeCart("food"), [makeCart]);
  const market = useMemo(() => makeCart("market"), [makeCart]);
  const services = useMemo(() => makeCart("services"), [makeCart]);

  const totalCount = food.totals.count + market.totals.count + services.totals.count;
  const totalItemTotal =
    food.totals.itemTotal + market.totals.itemTotal + services.totals.itemTotal;
  const totalSavings = food.totals.savings + market.totals.savings + services.totals.savings;
  const totalPackaging =
    food.totals.packaging + market.totals.packaging + services.totals.packaging;
  const totalDelivery = food.totals.delivery + market.totals.delivery + services.totals.delivery;
  const totalGrand = food.totals.grand + market.totals.grand + services.totals.grand;

  const totalExpress =
    food.totals.expressFee + market.totals.expressFee + services.totals.expressFee;
  const totalPlatform =
    food.totals.platformFee + market.totals.platformFee + services.totals.platformFee;

  const aggregatedTotals: SectionTotals & { streetTotal?: number } = useMemo(
    () => ({
      count: totalCount,
      itemTotal: totalItemTotal,
      savings: totalSavings,
      packaging: totalPackaging,
      delivery: totalDelivery,
      deliverySaved: market.totals.deliverySaved,
      stallCharge: food.totals.stallCharge,
      expressFee: totalExpress,
      platformFee: totalPlatform,
      discount: food.totals.discount + market.totals.discount + services.totals.discount,
      grand: totalGrand,
      streetTotal: food.items
        .filter((i) => i.kind === "street")
        .reduce((s, i) => s + lineTotal(i), 0),
    }),
    [
      totalCount,
      totalItemTotal,
      totalSavings,
      totalPackaging,
      totalDelivery,
      market.totals.deliverySaved,
      food.totals.stallCharge,
      totalExpress,
      totalPlatform,
      food.totals.discount,
      market.totals.discount,
      services.totals.discount,
      totalGrand,
      food.items,
    ],
  );

  const allItems = useMemo(
    () => [...food.items, ...market.items, ...services.items],
    [food.items, market.items, services.items],
  );

  const refreshProfile = useCallback(async () => {
    if (session?.user) await loadRoleAndProfile(session.user.id);
  }, [session, loadRoleAndProfile]);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      /* ignore */
    }
    setLocalUser(null);
    try {
      localStorage.removeItem("banda.local_user");
    } catch {
      /* ignore */
    }
    setProfile(null);
    setIsAdmin(false);
    setIsRider(false);
  }, []);

  const value: Ctx = {
    lang,
    setLang,
    t,
    area,
    setArea,
    cart: { food, market, services },
    carts: { food, market, services },
    food,
    market,
    services,
    activeCart,
    setActiveCart,
    totals: aggregatedTotals,
    items: allItems,
    express,
    setExpress,
    deliverySpeed,
    setDeliverySpeed,
    clear: clearAll,
    remove: removeItem,
    marketSlot,
    setMarketSlot,
    theme,
    setTheme,
    toggleTheme,
    cartOpen,
    setCartOpen,
    assistantOn,
    setAssistantOn,
    session,
    user:
      session?.user ??
      (localUser
        ? ({
            id: localUser.id,
            email: localUser.email,
            user_metadata: { full_name: localUser.name },
          } as unknown as User)
        : null),
    profile,
    isAdmin,
    isRider,
    authReady,
    refreshProfile,
    updateProfile,
    signOut,
    loginLocal,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export const rupees = (n: number) => {
  if (Number.isInteger(n)) return `₹${n.toLocaleString("en-IN")}`;
  if (Math.abs(n) < 10) return `₹${n.toFixed(2).replace(/\.?0+$/, "")}`;
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
};

export { RUNNER_FEES };
