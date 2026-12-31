import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bike,
  GraduationCap,
  HeartPulse,
  Home as HomeIcon,
  LayoutGrid,
  Leaf,
  Milk,
  Package,
  ShoppingBasket,
  Store,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";
import { useApp } from "@/lib/app-store";
import { img } from "@/lib/images";

type VisualTab = {
  to: string;
  labelEn: string;
  labelHi: string;
  imageKey?: string;
  icon: typeof LayoutGrid;
  exact?: boolean;
  match?: string[];
  accent?: "emerald" | "amber";
  badgeEn?: string;
  badgeHi?: string;
};

const VISUAL_TABS: VisualTab[] = [
  {
    to: "/",
    labelEn: "All",
    labelHi: "सभी",
    icon: LayoutGrid,
    exact: true,
    accent: "emerald",
  },
  {
    to: "/morning-goods",
    labelEn: "MorningGoods",
    labelHi: "मॉर्निंग गुड्स",
    imageKey: "morning-sabzi-basket",
    icon: Leaf,
    match: ["/morning-goods"],
    accent: "emerald",
    badgeEn: "Fresh",
    badgeHi: "ताज़ा",
  },
  {
    to: "/morning-milk",
    labelEn: "MorningMilk",
    labelHi: "मॉर्निंग मिल्क",
    imageKey: "morning-milk-bottle",
    icon: Milk,
    match: ["/morning-milk"],
    accent: "amber",
    badgeEn: "Daily",
    badgeHi: "रोज़",
  },
  {
    to: "/99-store",
    labelEn: "99 Store",
    labelHi: "99 स्टोर",
    imageKey: "street-samosa",
    icon: UtensilsCrossed,
    match: ["/99-store", "/stalls"],
    accent: "amber",
  },
  {
    to: "/grocery",
    labelEn: "Grocery",
    labelHi: "किराना",
    imageKey: "grocery-atta",
    icon: ShoppingBasket,
    match: ["/grocery", "/market"],
    accent: "emerald",
  },
  {
    to: "/shops",
    labelEn: "Shops",
    labelHi: "दुकानें",
    imageKey: "shop-sweets",
    icon: Store,
    match: ["/shops"],
    accent: "emerald",
  },
  {
    to: "/food",
    labelEn: "Food",
    labelHi: "फूड",
    imageKey: "restaurant-anand",
    icon: UtensilsCrossed,
    match: ["/restaurants", "/food", "/99-store", "/stalls"],
    accent: "amber",
  },
  {
    to: "/runner",
    labelEn: "Runner",
    labelHi: "रनर",
    imageKey: "runner",
    icon: Bike,
    match: ["/runner"],
    accent: "emerald",
  },
  {
    to: "/porter",
    labelEn: "Porter",
    labelHi: "पोर्टर",
    imageKey: "banner-local-shops",
    icon: Package,
    match: ["/porter"],
    accent: "amber",
  },
  {
    to: "/workers",
    labelEn: "Workers",
    labelHi: "मिस्त्री",
    imageKey: "worker-plumber",
    icon: Wrench,
    match: ["/workers", "/skills"],
    accent: "emerald",
  },
  {
    to: "/health",
    labelEn: "Health",
    labelHi: "स्वास्थ्य",
    imageKey: "doctor-1",
    icon: HeartPulse,
    match: ["/health"],
    accent: "emerald",
  },
  {
    to: "/rooms",
    labelEn: "Rooms",
    labelHi: "कमरे",
    imageKey: "shop-general",
    icon: HomeIcon,
    match: ["/rooms"],
    accent: "emerald",
  },
  {
    to: "/tutors",
    labelEn: "Tuition",
    labelHi: "ट्यूशन",
    imageKey: "shop-books",
    icon: GraduationCap,
    match: ["/tutors"],
    accent: "amber",
  },
];

export function VisualCategoryBar() {
  const { t } = useApp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="border-t border-border/50">
      <div className="no-scrollbar mx-auto flex max-w-5xl items-end gap-2 overflow-x-auto px-3 pb-1.5 pt-4 sm:justify-between sm:gap-1 sm:px-4">
        {VISUAL_TABS.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.to
            : (tab.match ?? [tab.to]).some((m) => pathname === m || pathname.startsWith(`${m}/`));
          const Icon = tab.icon;
          const isAmber = tab.accent === "amber";

          return (
            <Link
              key={tab.to}
              to={tab.to}
              className="group relative flex min-w-[60px] shrink-0 flex-col items-center gap-1 pb-1.5 text-center transition-transform active:scale-95"
            >
              {tab.badgeEn && tab.badgeHi && (
                <span
                  className={`badge-shine absolute -top-2.5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-[1px] text-[7.5px] font-black uppercase leading-tight tracking-wide shadow-soft ${
                    isAmber
                      ? "bg-amber text-amber-foreground"
                      : "bg-primary text-primary-foreground"
                  }`}
                >
                  {t(tab.badgeEn, tab.badgeHi)}
                </span>
              )}

              <span
                className={`relative grid h-10 w-10 place-items-center overflow-hidden rounded-full border-2 transition-all duration-300 sm:h-11 sm:w-11 ${
                  isActive
                    ? "scale-105 border-primary bg-primary text-primary-foreground shadow-[0_8px_18px_-6px_oklch(0.5_0.165_148/0.45)]"
                    : "border-border/70 bg-card text-foreground shadow-soft group-hover:-translate-y-0.5 group-hover:border-primary/40"
                }`}
              >
                {tab.imageKey ? (
                  <img
                    src={img(tab.imageKey)}
                    alt={t(tab.labelEn, tab.labelHi)}
                    loading="lazy"
                    className={`h-full w-full object-cover transition-transform duration-300 ${
                      isActive ? "scale-110" : "group-hover:scale-110"
                    }`}
                  />
                ) : (
                  <Icon
                    className={`h-4 w-4 transition-transform duration-300 sm:h-5 sm:w-5 ${
                      isActive ? "scale-110" : "group-hover:scale-110"
                    }`}
                    strokeWidth={2.3}
                  />
                )}
              </span>

              <span
                className={`whitespace-nowrap text-[9.5px] leading-tight tracking-tight transition-colors sm:text-[10px] ${
                  isActive
                    ? "font-black text-primary"
                    : "font-semibold text-muted-foreground group-hover:text-foreground"
                }`}
              >
                {t(tab.labelEn, tab.labelHi)}
              </span>

              <span
                className={`absolute bottom-0 h-[3px] rounded-full bg-primary transition-all duration-300 ${
                  isActive ? "w-6 opacity-100" : "w-0 opacity-0"
                }`}
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
