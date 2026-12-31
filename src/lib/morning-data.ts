import { useCallback, useEffect, useState } from "react";

export type MorningCategory =
  "milk" | "curd-paneer" | "ghee-butter" | "chaach" | "fruits" | "salads" | "juices" | "veggies";

export type MorningItem = {
  id: string;
  group: "milk" | "goods";
  category: MorningCategory;
  name: string;
  hindi: string;
  price: number;
  mrp: number;
  unit: string;
  imageKey: string;
  rating: number;
  eta: string;
  shelfLife: string;
  subscribable?: boolean;
  variants?: { label: string; price: number; mrp: number }[];
};

export const morningMilkItems: MorningItem[] = [
  {
    id: "mm-full-cream",
    group: "milk",
    category: "milk",
    name: "Full Cream Fresh Milk",
    hindi: "फुल क्रीम ताज़ा दूध",
    price: 34,
    mrp: 38,
    unit: "500 ml",
    imageKey: "morning-milk-bottle",
    rating: 4.9,
    eta: "8 AM / 15m",
    shelfLife: "Farm fresh · Chilled",
    subscribable: true,
    variants: [
      { label: "500 ml", price: 34, mrp: 38 },
      { label: "1 L", price: 66, mrp: 74 },
    ],
  },
  {
    id: "mm-cow-milk",
    group: "milk",
    category: "milk",
    name: "Pure Desi Cow Milk",
    hindi: "शुद्ध देसी गाय का दूध",
    price: 38,
    mrp: 42,
    unit: "500 ml",
    imageKey: "grocery-milk",
    rating: 4.9,
    eta: "8 AM / 15m",
    shelfLife: "A2 quality · Morning batch",
    subscribable: true,
    variants: [
      { label: "500 ml", price: 38, mrp: 42 },
      { label: "1 L", price: 74, mrp: 82 },
    ],
  },
  {
    id: "mm-fresh-curd",
    group: "milk",
    category: "curd-paneer",
    name: "Thick Fresh Curd (Dahi)",
    hindi: "गाढ़ा ताज़ा दही",
    price: 42,
    mrp: 48,
    unit: "400 g",
    imageKey: "morning-dahi-bowl",
    rating: 4.8,
    eta: "15m",
    shelfLife: "Set fresh daily",
    subscribable: true,
    variants: [
      { label: "400 g", price: 42, mrp: 48 },
      { label: "1 kg", price: 96, mrp: 110 },
    ],
  },
  {
    id: "mm-malai-paneer",
    group: "milk",
    category: "curd-paneer",
    name: "Soft Malai Paneer",
    hindi: "ताज़ा मलाई पनीर",
    price: 92,
    mrp: 105,
    unit: "200 g",
    imageKey: "morning-malai-paneer",
    rating: 4.9,
    eta: "15m",
    shelfLife: "Soft & fresh · No starch",
    variants: [
      { label: "200 g", price: 92, mrp: 105 },
      { label: "500 g", price: 215, mrp: 245 },
    ],
  },
  {
    id: "mm-desi-ghee",
    group: "milk",
    category: "ghee-butter",
    name: "Pure Cow Desi Ghee",
    hindi: "शुद्ध देसी गाय का घी",
    price: 315,
    mrp: 360,
    unit: "500 ml",
    imageKey: "grocery-ghee",
    rating: 4.9,
    eta: "15m",
    shelfLife: "Bilona style · Aromatic",
    variants: [
      { label: "250 ml", price: 165, mrp: 190 },
      { label: "500 ml", price: 315, mrp: 360 },
      { label: "1 L", price: 615, mrp: 710 },
    ],
  },
  {
    id: "mm-chaach",
    group: "milk",
    category: "chaach",
    name: "Masala Buttermilk (Chaach)",
    hindi: "मसाला छाछ (ठंडी)",
    price: 18,
    mrp: 22,
    unit: "300 ml",
    imageKey: "morning-chaach-glass",
    rating: 4.7,
    eta: "15m",
    shelfLife: "Chilled · Mint & Jeera",
    subscribable: true,
    variants: [
      { label: "300 ml", price: 18, mrp: 22 },
      { label: "Pack of 4", price: 68, mrp: 84 },
    ],
  },
];

export const morningGoodsItems: MorningItem[] = [
  {
    id: "mg-fruit-bowl",
    group: "goods",
    category: "fruits",
    name: "Fresh Mixed Fruit Bowl",
    hindi: "ताज़ा मिक्स फ्रूट बाउल",
    price: 89,
    mrp: 110,
    unit: "350 g bowl",
    imageKey: "morning-fruit-bowl",
    rating: 4.9,
    eta: "8 AM / 15m",
    shelfLife: "Fresh cut morning batch",
    subscribable: true,
  },
  {
    id: "mg-salad-box",
    group: "goods",
    category: "salads",
    name: "Healthy Green Salad Box",
    hindi: "हेल्दी ग्रीन सलाद बॉक्स",
    price: 75,
    mrp: 95,
    unit: "280 g box",
    imageKey: "morning-salad-box",
    rating: 4.8,
    eta: "8 AM / 15m",
    shelfLife: "Crisp sprouts & veggies",
    subscribable: true,
  },
  {
    id: "mg-orange-pom-juice",
    group: "goods",
    category: "juices",
    name: "Orange & Pomegranate Juice",
    hindi: "संतरा और अनार जूस",
    price: 99,
    mrp: 125,
    unit: "2 × 250 ml",
    imageKey: "morning-fresh-juice",
    rating: 4.9,
    eta: "8 AM / 15m",
    shelfLife: "Cold-pressed · No sugar",
    subscribable: true,
  },
  {
    id: "mg-sabzi-basket",
    group: "goods",
    category: "veggies",
    name: "Daily Sabzi Basket",
    hindi: "डेली ताज़ा सब्ज़ी बास्केट",
    price: 129,
    mrp: 165,
    unit: "2.5 kg combo",
    imageKey: "morning-sabzi-basket",
    rating: 4.8,
    eta: "8 AM / 15m",
    shelfLife: "Handpicked from mandi",
    subscribable: true,
  },
  {
    id: "mg-seasonal-fruits",
    group: "goods",
    category: "fruits",
    name: "Morning Seasonal Fruits Pack",
    hindi: "मौसमी फल पैक",
    price: 149,
    mrp: 185,
    unit: "1.5 kg pack",
    imageKey: "morning-fruit-bowl",
    rating: 4.7,
    eta: "15m",
    shelfLife: "Apple, kiwi & pomegranate",
  },
  {
    id: "mg-sprouts-salad",
    group: "goods",
    category: "salads",
    name: "Protein Sprouts Salad",
    hindi: "प्रोटीन स्प्राउट्स सलाद",
    price: 65,
    mrp: 85,
    unit: "250 g box",
    imageKey: "morning-salad-box",
    rating: 4.8,
    eta: "15m",
    shelfLife: "Moong, cucumber & tomato",
  },
];

export const allMorningItems: MorningItem[] = [...morningMilkItems, ...morningGoodsItems];

export type SubFrequency = "daily" | "alternate" | "weekdays";

export type SubscriptionPlan = {
  id: string;
  variantIdx: number;
  qty: number;
  frequency: SubFrequency;
  paused: boolean;
};

const SUBS_KEY = "bandago.milk-subs.v1";
const PLANS_KEY = "bandago.milk-plans.v1";
const SUBS_EVENT = "bandago:milk-subs";

function readSubs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SUBS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function readPlans(): SubscriptionPlan[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PLANS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as SubscriptionPlan[];
    }
    // Migrate legacy ID-only subscriptions cleanly
    const legacy = readSubs();
    return legacy.map((id) => ({
      id,
      variantIdx: 0,
      qty: 1,
      frequency: "daily" as const,
      paused: false,
    }));
  } catch {
    return [];
  }
}

function writePlans(next: SubscriptionPlan[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PLANS_KEY, JSON.stringify(next));
    localStorage.setItem(SUBS_KEY, JSON.stringify(next.map((p) => p.id)));
    window.dispatchEvent(new CustomEvent(SUBS_EVENT));
  } catch {
    /* ignore quota errors */
  }
}

export function useDailySubscriptions() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);

  useEffect(() => {
    const sync = () => setPlans(readPlans());
    sync();
    window.addEventListener(SUBS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SUBS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const subscribedIds = plans.map((p) => p.id);
  const activeCount = plans.filter((p) => !p.paused).length;
  const isSubscribed = useCallback((id: string) => plans.some((p) => p.id === id), [plans]);
  const getPlan = useCallback((id: string) => plans.find((p) => p.id === id), [plans]);

  const toggle = useCallback((id: string, variantIdx = 0) => {
    const current = readPlans();
    const exists = current.some((x) => x.id === id);
    const next = exists
      ? current.filter((x) => x.id !== id)
      : [...current, { id, variantIdx, qty: 1, frequency: "daily" as const, paused: false }];
    writePlans(next);
    setPlans(next);
    return !exists;
  }, []);

  const updatePlan = useCallback((id: string, patch: Partial<Omit<SubscriptionPlan, "id">>) => {
    const current = readPlans();
    const next = current.map((p) => (p.id === id ? { ...p, ...patch } : p));
    writePlans(next);
    setPlans(next);
  }, []);

  const remove = useCallback((id: string) => {
    const next = readPlans().filter((p) => p.id !== id);
    writePlans(next);
    setPlans(next);
  }, []);

  return {
    plans,
    subscribedIds,
    activeCount,
    isSubscribed,
    getPlan,
    toggle,
    updatePlan,
    remove,
  };
}
