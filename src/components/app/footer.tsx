import { Link } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { useApp } from "@/lib/app-store";

export function AppFooter() {
  const { t } = useApp();

  return (
    <footer className="mt-8 hidden border-t border-border/60 bg-background/80 md:block">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5 font-extrabold text-foreground">
          <span className="grid h-5 w-5 place-items-center rounded-md bg-primary text-primary-foreground">
            <Zap className="h-3 w-3 fill-current" />
          </span>
          Banda<span className="-ml-1 text-primary">Go</span>
          <span className="font-medium text-muted-foreground">· Banda, Uttar Pradesh</span>
        </p>

        <div className="flex items-center gap-4 font-semibold">
          <Link to="/help" className="transition-colors hover:text-primary">
            {t("Help & Policies", "मदद व नीतियां")}
          </Link>
          <Link to="/sell" className="transition-colors hover:text-primary">
            {t("Sell", "बेचें")}
          </Link>
          <Link to="/delivery" className="transition-colors hover:text-primary">
            {t("Partner", "पार्टनर")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
