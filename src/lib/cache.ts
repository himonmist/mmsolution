import { unstable_cache } from "next/cache";

/** Tag on every cached public-content query; admin saves call revalidateTag(CONTENT_TAG). */
export const CONTENT_TAG = "site-content";
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** The data cache stores JSON, so Date fields (named *At) come back as strings: turn them back into Dates. */
export function reviveDates<T>(v: T, key = ""): T {
  if (typeof v === "string") return (/At$/.test(key) && ISO.test(v) ? new Date(v) : v) as T;
  if (Array.isArray(v)) return v.map((x) => reviveDates(x)) as T;
  if (v && typeof v === "object" && !(v instanceof Date)) {
    for (const k of Object.keys(v)) (v as Record<string, unknown>)[k] = reviveDates((v as Record<string, unknown>)[k], k);
  }
  return v;
}

/**
 * Caches a read-only query across requests (fewer round trips to the database and no wait for a
 * sleeping serverless database). There is no timed expiry: entries refresh only when an admin saves content
 * (revalidateTag) or the site is redeployed, so visitors and crawlers never wake the database.
 * Tests run outside Next.js, so they call the query directly.
 */
export function cached<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string): (...args: A) => Promise<R> {
  if (process.env.VITEST) return fn;
  const c = unstable_cache(fn, ["mm", key], { tags: [CONTENT_TAG], revalidate: false });
  return async (...args: A) => reviveDates(await c(...args));
}
