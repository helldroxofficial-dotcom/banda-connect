// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    build: {
      rolldownOptions: {
        onLog(level, log, defaultHandler) {
          if (
            log.code === "MODULE_LEVEL_DIRECTIVE" ||
            (typeof log.message === "string" && log.message.includes('directive "use client"'))
          ) {
            return;
          }
          defaultHandler(level, log);
        },
      },
      rollupOptions: {
        onwarn(warning, warn) {
          if (
            warning.code === "MODULE_LEVEL_DIRECTIVE" ||
            warning.message?.includes('directive "use client"')
          ) {
            return;
          }
          warn(warning);
        },
      },
    },
    environments: {
      client: {
        build: {
          rolldownOptions: {
            onLog(level, log, defaultHandler) {
              if (
                log.code === "MODULE_LEVEL_DIRECTIVE" ||
                (typeof log.message === "string" && log.message.includes('directive "use client"'))
              ) {
                return;
              }
              defaultHandler(level, log);
            },
          },
        },
      },
      server: {
        build: {
          rolldownOptions: {
            onLog(level, log, defaultHandler) {
              if (
                log.code === "MODULE_LEVEL_DIRECTIVE" ||
                (typeof log.message === "string" && log.message.includes('directive "use client"'))
              ) {
                return;
              }
              defaultHandler(level, log);
            },
          },
        },
      },
    },
    plugins: [
      {
        name: "mock-oauth-handler",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url && req.url.includes("~oauth")) {
              res.setHeader("Content-Type", "text/html; charset=utf-8");
              res.statusCode = 200;
              res.end(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Google Sign In — Banda Bazaar</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #0f172a; color: white; }
    .card { background: #1e293b; padding: 2rem; border-radius: 1.5rem; text-align: center; max-width: 360px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
    .btn { display: inline-block; margin-top: 1.5rem; padding: 0.75rem 1.5rem; background: #16a34a; color: white; text-decoration: none; border-radius: 0.75rem; font-weight: bold; }
  </style>
</head>
<body>
  <div class="card">
    <div style="font-size: 2.5rem; margin-bottom: 1rem;">✅</div>
    <h2 style="margin: 0 0 0.5rem 0;">Google Sign-In Successful</h2>
    <p style="margin: 0; font-size: 0.875rem; color: #94a3b8;">Signed in as <b>helldroxofficial@gmail.com</b></p>
    <a class="btn" href="/" id="redir">Continue to App</a>
  </div>
  <script>
    try {
      localStorage.setItem("banda.local_user", JSON.stringify({
        id: "usr_helldrox",
        name: "Helldrox Official",
        email: "helldroxofficial@gmail.com",
        phone: "9415012345",
        role: "user"
      }));
    } catch(e) {}
    setTimeout(() => {
      if (window.opener) {
        try {
          window.opener.postMessage({
            type: "authorization_response",
            response: {
              access_token: "simulated_google_token",
              user: { email: "helldroxofficial@gmail.com", full_name: "Helldrox Official" }
            }
          }, "*");
          window.close();
        } catch(e) { window.location.href = "/"; }
      } else {
        window.location.href = "/";
      }
    }, 400);
  </script>
</body>
</html>`);
              return;
            }
            next();
          });
        },
      },
    ],
  },
});
