import { Home, ShoppingBasket, User } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useApp } from "@/lib/app-store";

export function BottomNav() {
  const app = useApp();
  const { t, setCartOpen } = app;
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const foodCount =
    app?.cart?.food?.totals?.count ??
    app?.carts?.food?.totals?.count ??
    app?.food?.totals?.count ??
    0;
  const marketCount =
    app?.cart?.market?.totals?.count ??
    app?.carts?.market?.totals?.count ??
    app?.market?.totals?.count ??
    0;
  const servicesCount =
    app?.cart?.services?.totals?.count ??
    app?.carts?.services?.totals?.count ??
    app?.services?.totals?.count ??
    0;
  const totalCount = (app?.totals?.count ?? 0) || foodCount + marketCount + servicesCount;

  const isHome = pathname === "/";
  const isProfile =
    pathname === "/profile" ||
    pathname.startsWith("/profile/") ||
    pathname === "/orders" ||
    pathname.startsWith("/orders/");

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3.5 z-40 px-4 pb-[env(safe-area-inset-bottom)] md:hidden">
      <nav
        aria-label={t("Primary navigation", "मुख्य नेविगेशन")}
        className="dock-glass pointer-events-auto mx-auto flex w-fit items-center gap-2 rounded-full p-1.5"
      >
        <Link
          to="/"
          aria-label={t("Home", "होम")}
          className={`press grid h-[52px] w-[52px] place-items-center rounded-full transition-all duration-300 ${
            isHome
              ? "bg-obsidian text-obsidian-foreground shadow-[0_8px_20px_-6px_oklch(0.12_0.02_125/0.55)]"
              : "bg-card/55 text-foreground/80 hover:bg-card/85"
          }`}
        >
          <Home
            className="h-[21px] w-[21px]"
            strokeWidth={isHome ? 2.2 : 1.9}
            fill={isHome ? "currentColor" : "none"}
          />
        </Link>

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          aria-label={t("Open Bag", "बैग खोलें")}
          className="press relative grid h-[52px] w-[52px] place-items-center rounded-full bg-card/55 text-foreground/85 transition-all duration-300 hover:bg-card/85"
        >
          <ShoppingBasket className="h-[21px] w-[21px]" strokeWidth={1.9} />
          {totalCount > 0 && (
            <span
              key={totalCount}
              className="animate-badge-pop absolute right-1.5 top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[9.5px] font-black text-primary-foreground shadow-soft tabular-nums"
            >
              {totalCount}
            </span>
          )}
        </button>

        <Link
          to="/profile"
          aria-label={t("Account", "खाता")}
          className={`press grid h-[52px] w-[52px] place-items-center rounded-full transition-all duration-300 ${
            isProfile
              ? "bg-obsidian text-obsidian-foreground shadow-[0_8px_20px_-6px_oklch(0.12_0.02_125/0.55)]"
              : "bg-card/55 text-foreground/80 hover:bg-card/85"
          }`}
        >
          <User className="h-[21px] w-[21px]" strokeWidth={isProfile ? 2.2 : 1.9} />
        </Link>
      </nav>
    </div>
  );
}
