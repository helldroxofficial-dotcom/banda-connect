import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const outputPublicDir = path.join(rootDir, ".output", "public");
const outputServerDir = path.join(rootDir, ".output", "server");
const publicSourceDir = path.join(rootDir, "public");

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function prepare() {
  console.log("[prepare-dist] Preparing production artifacts in dist/...");

  // 1. Ensure dist exists
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  // 2. Copy source public assets first
  if (fs.existsSync(publicSourceDir)) {
    copyDirRecursive(publicSourceDir, distDir);
  }

  // 3. Copy .output/public assets
  if (fs.existsSync(outputPublicDir)) {
    copyDirRecursive(outputPublicDir, distDir);
  }

  // 4. Copy .output/server assets into dist/server
  if (fs.existsSync(outputServerDir)) {
    copyDirRecursive(outputServerDir, path.join(distDir, "server"));
  }

  // 5. Locate compiled main JS and CSS bundles in dist/assets
  const assetsDir = path.join(distDir, "assets");
  let mainJs = "";
  let mainCss = "";

  if (fs.existsSync(assetsDir)) {
    const assetFiles = fs.readdirSync(assetsDir);
    for (const f of assetFiles) {
      if (f.startsWith("index-") && f.endsWith(".js")) {
        mainJs = f;
      }
      if (f.startsWith("styles-") && f.endsWith(".css")) {
        mainCss = f;
      }
    }
  }

  console.log(`[prepare-dist] Found entry bundles: JS=${mainJs}, CSS=${mainCss}`);

  // 6. Fetch rich SSR HTML from local dev server if running, or craft full visual shell
  let ssrBodyInner = "";
  try {
    const res = await fetch("http://localhost:3000/", { signal: AbortSignal.timeout(2500) });
    if (res.ok) {
      const fullHtml = await res.text();
      const bodyStart = fullHtml.indexOf("<body");
      if (bodyStart !== -1) {
        const bodyTagClose = fullHtml.indexOf(">", bodyStart) + 1;
        const bodyEnd = fullHtml.indexOf("</body>");
        if (bodyTagClose !== -1 && bodyEnd !== -1) {
          let inner = fullHtml.slice(bodyTagClose, bodyEnd);
          // Strip out dev-only source annotations and dev scripts
          inner = inner.replace(/\s*data-tsd-source="[^"]*"/g, "");
          inner = inner.replace(/<script data-tsr-stream-part=""?>[\s\S]*?<\/script>/gi, "");
          inner = inner.replace(
            /<script[^>]*virtual:tanstack-start-dev-client-entry[^>]*><\/script>/gi,
            "",
          );
          inner = inner.replace(
            /<script>document\.currentScript\.remove\(\);[\s\S]*?<\/script>/gi,
            "",
          );
          inner = inner.replace(/<script>\(function\(a,f\)[\s\S]*?<\/script>/gi, "");
          ssrBodyInner = inner.trim();
          console.log(
            `[prepare-dist] Successfully extracted pre-rendered SSR DOM (${ssrBodyInner.length} bytes)`,
          );
        }
      }
    }
  } catch (err) {
    console.warn(
      `[prepare-dist] Could not extract live SSR DOM: ${err.message}. Using built-in visual shell.`,
    );
  }

  // 7. If live SSR DOM wasn't extracted, provide high-fidelity visual shell so screen is NEVER white
  if (!ssrBodyInner) {
    ssrBodyInner = `
      <div class="min-h-screen bg-background pb-24 font-sans text-foreground">
        <!-- Header -->
        <header class="gradient-hero sticky top-0 z-50 text-primary-foreground shadow-md bg-emerald-700">
          <div class="mx-auto flex max-w-3xl items-center gap-2 px-4 pt-3 pb-3">
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <span class="text-xl">⚡</span>
                <div>
                  <h1 class="text-base font-extrabold tracking-tight leading-tight text-white">Banda Bazaar</h1>
                  <p class="text-[11px] text-emerald-100 font-medium">Civil Lines, Banda • 15 min</p>
                </div>
              </div>
            </div>
            <a href="/auth" class="px-3 py-1 text-xs font-semibold rounded-full bg-white/20 text-white backdrop-blur-sm border border-white/30">
              Sign In
            </a>
          </div>
        </header>

        <!-- Main Body Skeleton -->
        <main class="mx-auto max-w-3xl px-4 py-4 space-y-4">
          <!-- Hero Banner -->
          <div class="rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-900 p-5 text-white shadow-lg">
            <div class="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200 text-xs font-medium mb-2">
              Banda's Hyper-Local SuperApp
            </div>
            <h2 class="text-xl font-bold">Everything in Banda, Delivered Fast</h2>
            <p class="mt-1 text-xs text-emerald-100">Groceries in 15 min, famous street food, trusted doctors & technicians.</p>
          </div>

          <!-- Quick Service Cards -->
          <div class="grid grid-cols-3 gap-2.5">
            <a href="/market" class="rounded-xl border border-border bg-card p-3 text-center shadow-xs">
              <div class="mx-auto h-10 w-10 rounded-full bg-emerald-100 text-emerald-700 grid place-items-center text-lg mb-1.5">🛍️</div>
              <div class="text-xs font-bold text-foreground">Banda Market</div>
              <div class="text-[10px] text-muted-foreground">15 min delivery</div>
            </a>
            <a href="/food" class="rounded-xl border border-border bg-card p-3 text-center shadow-xs">
              <div class="mx-auto h-10 w-10 rounded-full bg-amber-100 text-amber-700 grid place-items-center text-lg mb-1.5">🍲</div>
              <div class="text-xs font-bold text-foreground">Food Club</div>
              <div class="text-[10px] text-muted-foreground">Street & Dining</div>
            </a>
            <a href="/services" class="rounded-xl border border-border bg-card p-3 text-center shadow-xs">
              <div class="mx-auto h-10 w-10 rounded-full bg-blue-100 text-blue-700 grid place-items-center text-lg mb-1.5">🔧</div>
              <div class="text-xs font-bold text-foreground">Services</div>
              <div class="text-[10px] text-muted-foreground">Pros & Doctors</div>
            </a>
          </div>

          <!-- Shimmer Grid -->
          <div class="pt-2">
            <div class="h-4 w-32 bg-muted rounded-md mb-3 animate-pulse"></div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div class="h-44 rounded-xl border border-border bg-card p-3 space-y-2">
                <div class="h-24 w-full bg-muted rounded-lg animate-pulse"></div>
                <div class="h-3 w-3/4 bg-muted rounded-md animate-pulse"></div>
                <div class="h-3 w-1/2 bg-muted rounded-md animate-pulse"></div>
              </div>
              <div class="h-44 rounded-xl border border-border bg-card p-3 space-y-2">
                <div class="h-24 w-full bg-muted rounded-lg animate-pulse"></div>
                <div class="h-3 w-3/4 bg-muted rounded-md animate-pulse"></div>
                <div class="h-3 w-1/2 bg-muted rounded-md animate-pulse"></div>
              </div>
            </div>
          </div>
        </main>

        <!-- Bottom Navigation Shell -->
        <nav class="fixed bottom-0 inset-x-0 z-50 border-t border-border bg-background/95 backdrop-blur-md">
          <div class="mx-auto grid max-w-3xl grid-cols-5 py-2 text-center text-[10px] text-muted-foreground">
            <a href="/" class="flex flex-col items-center gap-1 text-primary font-bold">
              <span>🏠</span>
              <span>Home</span>
            </a>
            <a href="/food" class="flex flex-col items-center gap-1">
              <span>🍲</span>
              <span>Food</span>
            </a>
            <a href="/market" class="flex flex-col items-center gap-1">
              <span>🛍️</span>
              <span>Market</span>
            </a>
            <a href="/orders" class="flex flex-col items-center gap-1">
              <span>📦</span>
              <span>Orders</span>
            </a>
            <a href="/profile" class="flex flex-col items-center gap-1">
              <span>👤</span>
              <span>Profile</span>
            </a>
          </div>
        </nav>
      </div>
    `;
  }

  // 8. Generate robust HTML entry point with window.$_TSR bootstrap + error catcher
  const nowTs = Date.now();
  const indexHtmlContent = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
    <title>Banda Bazaar — Hyper-Local Super App</title>
    <meta
      name="description"
      content="Groceries, street food, trusted workers, doctors, rooms and tutors — everything in Banda, delivered fast."
    />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="Banda Bazaar — Hyper-Local Super App" />
    <meta
      property="og:description"
      content="Groceries, street food, trusted workers, doctors, rooms and tutors — everything in Banda, delivered fast."
    />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#0d9488" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="BandaBazaar" />
    <link rel="manifest" href="/manifest.json" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
    />
    ${mainCss ? `<link rel="stylesheet" href="/assets/${mainCss}" />` : ""}
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="icon" href="/icon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon.ico" type="image/x-icon" />
    ${mainJs ? `<link rel="modulepreload" href="/assets/${mainJs}" />` : ""}

    <!-- TanStack Start Client Hydration Bootstrap -->
    <script>
      (function() {
        var R = (self.$R = self.$R || {});
        R["tsr"] = [];
        self.$_TSR = {
          h: function() { this.hydrated = true; this.c(); },
          e: function() { this.streamEnded = true; this.c(); },
          c: function() {
            if (this.hydrated && this.streamEnded) {
              try { delete self.$_TSR; delete self.$R.tsr; } catch(e) {}
            }
          },
          p: function(e) { this.initialized ? e() : this.buffer.push(e); },
          buffer: [],
          t: new Map()
        };
        $_TSR.router = (function($R) {
          return ($R[0] = {
            manifest: ($R[1] = {
              routes: ($R[2] = {
                __root__: ($R[3] = {
                  preloads: ($R[4] = ["/assets/${mainJs}"]),
                  scripts: ($R[5] = [{ attrs: { type: "module", async: true, src: "/assets/${mainJs}" } }]),
                  css: ($R[6] = [{ href: "/assets/${mainCss}" }])
                })
              })
            }),
            matches: ($R[10] = [
              ($R[11] = { i: "__root__\\x00", u: ${nowTs}, s: "success", ssr: true }),
              ($R[12] = { i: "\\x00\\x00", u: ${nowTs}, s: "success", ssr: true })
            ])
          });
        })(R["tsr"]);
        $_TSR.e();
      })();
    </script>
  </head>
  <body>
    ${ssrBodyInner}

    <!-- Service Worker Registration for PWA Standalone Android App -->
    <script>
      if ("serviceWorker" in navigator) {
        window.addEventListener("load", function() {
          navigator.serviceWorker.register("/sw.js").catch(function(err) {
            console.warn("PWA SW registration failed:", err);
          });
        });
      }
    </script>

    ${mainJs ? `<script type="module" src="/assets/${mainJs}"></script>` : ""}
  </body>
</html>
`;

  fs.writeFileSync(path.join(distDir, "index.html"), indexHtmlContent, "utf-8");
  fs.writeFileSync(path.join(distDir, "200.html"), indexHtmlContent, "utf-8");
  fs.writeFileSync(path.join(distDir, "404.html"), indexHtmlContent, "utf-8");

  // Count files in dist
  let fileCount = 0;
  function countFiles(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        countFiles(path.join(dir, entry.name));
      } else {
        fileCount++;
      }
    }
  }
  countFiles(distDir);

  console.log(`[prepare-dist] Success! Output prepared with ${fileCount} files in dist/`);
}

prepare().catch((err) => {
  console.error("[prepare-dist] Fatal error:", err);
  process.exit(1);
});
