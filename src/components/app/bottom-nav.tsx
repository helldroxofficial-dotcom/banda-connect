import { Compass, Home, LayoutGrid, UtensilsCrossed } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useApp } from "@/lib/app-store";

export function BottomNav() {
  const { t } = useApp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const isHome = pathname === "/";
  const isCategories =
    pathname === "/categories" ||
    pathname.startsWith("/categories/") ||
    pathname === "/grocery" ||
    pathname.startsWith("/grocery/") ||
    pathname === "/market" ||
    pathname.startsWith("/market/") ||
    pathname === "/morning-milk" ||
    pathname === "/morning-goods" ||
    pathname === "/subscriptions" ||
    pathname === "/shops" ||
    pathname.startsWith("/shops/");
  const isFood =
    pathname === "/food" ||
    pathname.startsWith("/food/") ||
    pathname === "/99-store" ||
    pathname.startsWith("/99-store/") ||
    pathname === "/restaurants" ||
    pathname.startsWith("/restaurants/") ||
    pathname.startsWith("/stalls/");
  const isServices =
    pathname === "/services" ||
    pathname.startsWith("/services/") ||
    pathname === "/runner" ||
    pathname === "/porter" ||
    pathname === "/workers" ||
    pathname === "/skills" ||
    pathname === "/health" ||
    pathname === "/rooms" ||
    pathname.startsWith("/rooms/") ||
    pathname === "/tutors" ||
    pathname.startsWith("/tutors/") ||
    pathname === "/demand";

  const tabs = [
    {
      to: "/" as const,
      label: t("Home", "होम"),
      active: isHome,
      icon: Home,
      filled: true,
    },
    {
      to: "/categories" as const,
      label: t("Categories", "कैटेगरी"),
      active: isCategories,
      icon: LayoutGrid,
      filled: false,
    },
    {
      to: "/food" as const,
      label: t("Food", "फूड"),
      active: isFood,
      icon: UtensilsCrossed,
      filled: false,
    },
    {
      to: "/services" as const,
      label: t("Services", "सेवाएं"),
      active: isServices,
      icon: Compass,
      filled: false,
    },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3.5 z-40 px-4 pb-[env(safe-area-inset-bottom)] md:hidden">
      <nav
        aria-label={t("Primary navigation", "मुख्य नेविगेशन")}
        className="dock-glass pointer-events-auto mx-auto flex w-fit items-center gap-2 rounded-full p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              {...(tab.to === "/food" ? { search: { tab: "all" as const } } : {})}
              aria-label={tab.label}
              aria-current={tab.active ? "page" : undefined}
              className={`press grid h-[52px] w-[52px] place-items-center rounded-full transition-all duration-300 ${
                tab.active
                  ? "bg-obsidian text-obsidian-foreground shadow-[0_8px_20px_-6px_oklch(0.12_0.02_125/0.55)]"
                  : "bg-card/55 text-foreground/80 hover:bg-card/85"
              }`}
            >
              <Icon
                className="h-[21px] w-[21px]"
                strokeWidth={tab.active ? 2.2 : 1.9}
                fill={tab.active && tab.filled ? "currentColor" : "none"}
              />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
