import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
  secFetchSite: (site, ctx) => {
    if (site === "same-origin" || site === "same-site") return true;
    // Behind AI Studio / Cloud Run preview iframes, browser fetch from inside the
    // preview iframe carries our custom non-simple header `x-tsr-serverFn: true`.
    if (ctx.request.headers.get("x-tsr-serverFn") === "true") {
      const origin = ctx.request.headers.get("Origin");
      if (!origin) return true;
      try {
        const originHost = new URL(origin).host;
        const forwardedHost =
          ctx.request.headers.get("X-Forwarded-Host") ?? ctx.request.headers.get("Host");
        if (forwardedHost && originHost === forwardedHost) return true;
        return originHost.endsWith(".run.app") || originHost.startsWith("localhost");
      } catch {
        return false;
      }
    }
    return false;
  },
  origin: (origin, ctx) => {
    try {
      const reqUrl = new URL(ctx.request.url);
      if (origin === reqUrl.origin) return true;
      const originHost = new URL(origin).host;
      const forwardedHost =
        ctx.request.headers.get("X-Forwarded-Host") ?? ctx.request.headers.get("Host");
      if (forwardedHost && originHost === forwardedHost) return true;
      return originHost.endsWith(".run.app") || originHost.startsWith("localhost");
    } catch {
      return false;
    }
  },
  allowRequestsWithoutOriginCheck: true,
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [errorMiddleware, csrfMiddleware],
}));
