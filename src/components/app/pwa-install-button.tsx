import { useState } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { useApp } from "@/lib/app-store";

export function PWAInstallButton({ variant = "header" }: { variant?: "header" | "banner" }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const { t } = useApp();

  if (isInstalled || dismissed) {
    return null;
  }

  if (variant === "header") {
    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={() => void install()}
          aria-label="Install App"
          className="press flex shrink-0 items-center gap-1.5 rounded-full bg-amber px-2.5 py-1 text-[11px] font-extrabold text-amber-foreground shadow-sm animate-pulse-ring"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t("Install App", "ऐप इंस्टॉल")}</span>
        </button>
      );
    }

    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="press flex shrink-0 items-center gap-1.5 rounded-full bg-primary-foreground/20 px-2.5 py-1 text-[11px] font-bold text-primary-foreground"
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>{t("Install", "इंस्टॉल")}</span>
          </button>

          {showIOSGuide && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
              onClick={() => setShowIOSGuide(false)}
            >
              <div
                className="w-full max-w-sm rounded-2xl bg-card p-6 text-foreground shadow-2xl border border-border"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <h3 className="font-bold text-base">
                    {t("Install BandaGo on iPhone", "iPhone पर BandaGo इंस्टॉल करें")}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    className="p-1 text-muted-foreground"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                  <p>
                    1. Tap the <strong className="text-foreground">Share</strong> icon in the Safari
                    toolbar.
                  </p>
                  <p>
                    2. Scroll down and tap{" "}
                    <strong className="text-foreground">Add to Home Screen</strong>.
                  </p>
                  <p className="text-xs text-primary font-medium">
                    {t(
                      "Enjoy fast offline shopping & 15-min delivery like a native app!",
                      "बिना ब्राउज़र के सीधे होम स्क्रीन से 15 मिनट डिलीवरी का मज़ा लें!",
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="mt-5 w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground"
                >
                  {t("Got it", "समझ गया")}
                </button>
              </div>
            </div>
          )}
        </>
      );
    }

    return null;
  }

  // Variant === "banner" (for home screen top or bottom install prompt)
  if (!isInstallable && !isIOS) return null;

  return (
    <div className="relative mb-3 flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary-soft p-3 text-accent-foreground shadow-sm">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Smartphone className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-foreground">
            {t("Install Banda Super App", "बांदा सुपर ऐप इंस्टॉल करें")}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {t("Instant 1-tap ordering & offline access", "तेज़ ऑर्डर और होम स्क्रीन एक्सेस")}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className="press rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-soft"
          >
            {t("Install", "इंस्टॉल")}
          </button>
        )}
        {isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="press rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-soft"
          >
            {t("Guide", "गाइड")}
          </button>
        )}
        <button
          type="button"
          aria-label="Dismiss banner"
          onClick={() => setDismissed(true)}
          className="press p-1 text-muted-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
