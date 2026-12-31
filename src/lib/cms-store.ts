import { useEffect, useState } from "react";
import {
  FEES,
  FOOD_FEES,
  RUNNER_FEES,
  looseItems as baseLooseItems,
  pros as basePros,
  restaurants as baseRestaurants,
  shops as baseShops,
  skills as baseSkills,
  stalls as baseStalls,
  streetItems as baseStreetItems,
  type LooseItem,
  type Pro,
  type Restaurant,
  type Shop,
  type Stall,
  type StreetItem,
} from "@/lib/local-data";

export type NavTabId = "home" | "food" | "market" | "services" | "orders" | "profile";
export type ServicesTabId =
  "runner" | "workers" | "skills" | "health" | "rooms" | "tutors" | "demand";

export type HomeSectionId =
  | "hero"
  | "launchpad"
  | "spotlights"
  | "voiceAi"
  | "topGrocery"
  | "famousStalls"
  | "trustedWorkers"
  | "postDemand";

export type CmsFees = {
  visitCharge: number;
  streetDelivery: number;
  stallPickupExtra: number;
  freeDeliveryAbove: number;
  minMarketOrder: number;
  smallOrderFee: number;
  standardFee: number;
  expressFee: number;
  platformFee: number;
  restaurantDelivery: number;
  runnerBaseFee: number;
  runnerIncludedKm: number;
  runnerPerKm: number;
  runnerExtraStop: number;
  runnerHeavySurcharge: number;
  bikeMaxKg: number;
};

export type CmsHero = {
  eyebrowEn: string;
  eyebrowHi: string;
  titleEn: string;
  titleHi: string;
  highlightEn: string;
  highlightHi: string;
  imageKey: string;
  announcementEn: string;
  announcementHi: string;
};

export type CmsConfig = {
  navTabs: Record<NavTabId, boolean>;
  servicesTabs: Record<ServicesTabId, boolean>;
  homeSections: Record<HomeSectionId, boolean>;
  hero: CmsHero;
  fees: CmsFees;
  customLoose: LooseItem[];
  disabledIds: string[];
  customStreetItems: StreetItem[];
  customStalls: Stall[];
  customRestaurants: Restaurant[];
  customShops: Shop[];
  customPros: Pro[];
  looseProductIds: string[];
};

const CMS_STORAGE_KEY = "banda.cms.v1";
export const CMS_EVENT = "banda-cms-updated";

export const DEFAULT_CMS: CmsConfig = {
  navTabs: {
    home: true,
    food: true,
    market: true,
    services: true,
    orders: true,
    profile: true,
  },
  servicesTabs: {
    runner: true,
    workers: true,
    skills: true,
    health: true,
    rooms: true,
    tutors: true,
    demand: true,
  },
  homeSections: {
    hero: true,
    launchpad: true,
    spotlights: true,
    voiceAi: true,
    topGrocery: true,
    famousStalls: true,
    trustedWorkers: true,
    postDemand: true,
  },
  hero: {
    eyebrowEn: "Banda ka apna express app",
    eyebrowHi: "बांदा का अपना एक्सप्रेस ऐप",
    titleEn: "Everything in Banda,",
    titleHi: "बांदा में सब कुछ,",
    highlightEn: "delivered in 15 mins",
    highlightHi: "सिर्फ 15 मिनट में",
    imageKey: "banner-market-fresh",
    announcementEn: "",
    announcementHi: "",
  },
  fees: {
    visitCharge: FEES.visitCharge,
    streetDelivery: FEES.streetDelivery,
    stallPickupExtra: FEES.stallPickupExtra,
    freeDeliveryAbove: FEES.freeDeliveryAbove,
    minMarketOrder: 49,
    smallOrderFee: FEES.smallOrderFee,
    standardFee: FEES.standardFee,
    expressFee: FEES.expressFee,
    platformFee: FOOD_FEES.platformFee,
    restaurantDelivery: FOOD_FEES.restaurantDelivery,
    runnerBaseFee: RUNNER_FEES.baseFee,
    runnerIncludedKm: RUNNER_FEES.includedKm,
    runnerPerKm: RUNNER_FEES.perKm,
    runnerExtraStop: RUNNER_FEES.extraStop,
    runnerHeavySurcharge: 20,
    bikeMaxKg: 10,
  },
  customLoose: [],
  disabledIds: [],
  customStreetItems: [],
  customStalls: [],
  customRestaurants: [],
  customShops: [],
  customPros: [],
  looseProductIds: [],
};

function mergeCms(raw: Partial<CmsConfig> | null): CmsConfig {
  if (!raw) return DEFAULT_CMS;
  return {
    ...DEFAULT_CMS,
    ...raw,
    navTabs: { ...DEFAULT_CMS.navTabs, ...(raw.navTabs ?? {}) },
    servicesTabs: { ...DEFAULT_CMS.servicesTabs, ...(raw.servicesTabs ?? {}) },
    homeSections: { ...DEFAULT_CMS.homeSections, ...(raw.homeSections ?? {}) },
    hero: { ...DEFAULT_CMS.hero, ...(raw.hero ?? {}) },
    fees: { ...DEFAULT_CMS.fees, ...(raw.fees ?? {}) },
    customLoose: Array.isArray(raw.customLoose) ? raw.customLoose : [],
    disabledIds: Array.isArray(raw.disabledIds) ? raw.disabledIds : [],
    customStreetItems: Array.isArray(raw.customStreetItems) ? raw.customStreetItems : [],
    customStalls: Array.isArray(raw.customStalls) ? raw.customStalls : [],
    customRestaurants: Array.isArray(raw.customRestaurants) ? raw.customRestaurants : [],
    customShops: Array.isArray(raw.customShops) ? raw.customShops : [],
    customPros: Array.isArray(raw.customPros) ? raw.customPros : [],
    looseProductIds: Array.isArray(raw.looseProductIds) ? raw.looseProductIds : [],
  };
}

export function getCmsConfig(): CmsConfig {
  if (typeof window === "undefined") return DEFAULT_CMS;
  try {
    const raw = localStorage.getItem(CMS_STORAGE_KEY);
    if (!raw) return DEFAULT_CMS;
    return mergeCms(JSON.parse(raw) as Partial<CmsConfig>);
  } catch {
    return DEFAULT_CMS;
  }
}

export function updateCmsConfig(updater: Partial<CmsConfig> | ((prev: CmsConfig) => CmsConfig)) {
  const prev = getCmsConfig();
  const next = typeof updater === "function" ? updater(prev) : mergeCms({ ...prev, ...updater });
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(CMS_EVENT, { detail: next }));
    } catch {
      /* ignore storage quota errors */
    }
  }
  return next;
}

export function resetCmsConfig() {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(CMS_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(CMS_EVENT, { detail: DEFAULT_CMS }));
    } catch {
      /* ignore */
    }
  }
  return DEFAULT_CMS;
}

export function useCms() {
  const [cms, setCms] = useState<CmsConfig>(DEFAULT_CMS);

  useEffect(() => {
    setCms(getCmsConfig());
    const onUpdate = (e: Event) => {
      const custom = e as CustomEvent<CmsConfig>;
      setCms(custom.detail ?? getCmsConfig());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === CMS_STORAGE_KEY) setCms(getCmsConfig());
    };
    window.addEventListener(CMS_EVENT, onUpdate);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CMS_EVENT, onUpdate);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const hidden = new Set(cms.disabledIds);

  return {
    cms,
    updateCms: updateCmsConfig,
    resetCms: resetCmsConfig,
    looseCatalog: [...cms.customLoose, ...baseLooseItems].filter((i) => !hidden.has(i.id)),
    streetCatalog: [...cms.customStreetItems, ...baseStreetItems].filter((i) => !hidden.has(i.id)),
    stallCatalog: [...cms.customStalls, ...baseStalls].filter((i) => !hidden.has(i.id)),
    restaurantCatalog: [...cms.customRestaurants, ...baseRestaurants].filter(
      (i) => !hidden.has(i.id),
    ),
    shopCatalog: [...cms.customShops, ...baseShops].filter((i) => !hidden.has(i.id)),
    proCatalog: [...cms.customPros, ...basePros].filter((i) => !hidden.has(i.id)),
    skillCatalog: baseSkills.filter((i) => !hidden.has(i.id)),
    isHidden: (id: string) => hidden.has(id),
    toggleItemVisibility: (id: string) =>
      updateCmsConfig((prev) => {
        const exists = prev.disabledIds.includes(id);
        return {
          ...prev,
          disabledIds: exists
            ? prev.disabledIds.filter((x) => x !== id)
            : [...prev.disabledIds, id],
        };
      }),
  };
}
