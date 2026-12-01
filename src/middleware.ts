import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_ADMIN = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

/** True when the client explicitly asks for Markdown (agents); browsers never send text/markdown. */
export function wantsMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  return accept.split(",").some((part) => {
    const [type, ...params] = part.trim().toLowerCase().split(";").map((x) => x.trim());
    if (type !== "text/markdown" && type !== "text/x-markdown") return false;
    const q = params.find((p) => p.startsWith("q="));
    return !q || Number(q.slice(2)) > 0;
  });
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const dev = process.env.NODE_ENV !== "production";

  const isPage = !pathname.startsWith("/admin") && !pathname.startsWith("/api") && !pathname.startsWith("/md") && !pathname.startsWith("/studio");
  if (isPage && (req.method === "GET" || req.method === "HEAD") && wantsMarkdown(req.headers.get("accept"))) {
    const url = req.nextUrl.clone();
    url.pathname = `/md${pathname === "/" ? "" : pathname}`;
    const r = NextResponse.rewrite(url);
    r.headers.set("Vary", "Accept");
    return r;
  }

  if (pathname.startsWith("/admin") && !PUBLIC_ADMIN.some((p) => pathname.startsWith(p))) {
    const cookie = req.cookies.get(dev ? "mm_session" : "__Host-mm_session");
    if (!cookie) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com${dev ? " ws:" : ""}`,
    `frame-src https://www.facebook.com https://www.google.com https://www.youtube-nocookie.com`,
    `media-src 'self'`,
    `worker-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...((process.env.SITE_URL ?? "").startsWith("https://") || process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  if (isPage) {
    res.headers.set("Vary", "Accept");
    res.headers.set("Link", `</llms.txt>; rel="describedby"; type="text/plain", </.well-known/mcp/server-card.json>; rel="mcp-server-card"`);
  }
  if (pathname.startsWith("/admin")) {
    res.headers.set("Cache-Control", "no-store");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return res;
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|media|brand|uploads|icon.png|apple-icon.png|robots.txt|sitemap.xml|llms.txt|\\.well-known|mcp).*)", missing: [{ type: "header", key: "next-router-prefetch" }] }],
};
