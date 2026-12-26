import { prisma } from "@/lib/db";
import { cached } from "@/lib/cache";
import { getSettings } from "@/lib/settings";
import { absUrl } from "@/lib/seo";
import { listCategories, listServices } from "./catalog";

/** llms.txt (https://llmstxt.org): H1, blockquote summary, then sections of annotated links. */
async function buildLlmsTxtUncached(): Promise<string> {
  const s = await getSettings();
  const [cats, services, products, posts] = await Promise.all([
    listCategories(), listServices(),
    prisma.product.findMany({ where: { isPublished: true }, orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }], take: 60, select: { name: true, slug: true, shortDescription: true } }),
    prisma.blogPost.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 20, select: { title: true, slug: true, excerpt: true } }),
  ]);
  const c = s.contact;
  const l = (t: string, path: string, note?: string | null) => `- [${t.replace(/[[\]]/g, "")}](${absUrl(path)})${note ? `: ${note.replace(/\s+/g, " ").trim()}` : ""}`;
  return [
    `# ${c.companyName}`, "",
    `> IT products supplier and technology solutions provider in Dhaka, Bangladesh (${s.hero.eyebrow}). Computers, laptops, printers and Canon copiers/toner, networking, servers, CCTV, UPS and software (Autodesk, Adobe), plus installation and support. Products are sold by quotation — there is no online checkout.`, "",
    `Contact: ${c.email} · ${c.phone} · ${c.address.replace(/\s*\n\s*/g, " ")} · ${c.hours}.`, "",
    "Every page listed here is also available as Markdown: request it with the header `Accept: text/markdown`.", "",
    "## Key pages", "",
    l("Home", "/"), l("Products", "/products", "Searchable catalogue by category and brand"), l("Solutions & services", "/solutions"),
    l("Brands", "/brands"), l("Projects", "/projects"), l("About us", "/about"), l("Contact", "/contact", "Inquiry forms: general, product, networking project, corporate quotation"),
    l("Request a quote", "/quote"), "",
    "## Product categories", "", ...cats.map((x) => l(x.name, `/products?category=${x.slug}`, x.description)), "",
    "## Services", "", ...services.map((x) => l(x.title, `/solutions/${x.slug}`, x.summary)), "",
    "## Products", "", ...products.map((p) => l(p.name, `/products/${p.slug}`, p.shortDescription)), "",
    ...(posts.length ? ["## Guides & news", "", ...posts.map((p) => l(p.title, `/news/${p.slug}`, p.excerpt)), ""] : []),
    "## For agents", "",
    l("MCP server (read-only catalogue tools)", "/mcp", "Streamable HTTP, JSON-RPC: search_products, get_product, list_categories, list_services, get_contact_info"),
    l("MCP Server Card", "/.well-known/mcp/server-card.json"), l("Sitemap", "/sitemap.xml"), "",
    "## Optional", "", l("Privacy policy", "/privacy-policy"), l("Terms & conditions", "/terms"), "",
  ].join("\n");
}

/** robots.txt with Content Signals (https://contentsignals.org). */
export function buildRobotsTxt(base: string): string {
  return [
    "# Content Signals: search=yes (index and link to us), ai-input=yes (use in AI answers with a link), ai-train=no (do not use to train models).",
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    "Allow: /llms.txt",
    "Allow: /.well-known/",
    "Disallow: /admin",
    "Disallow: /api/",
    "Disallow: /search",
    "Disallow: /studio",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ].join("\n");
}

export const buildLlmsTxt = cached(() => buildLlmsTxtUncached(), "llms");
