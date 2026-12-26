/** Markdown representations of public pages, served when an agent sends `Accept: text/markdown`. */
import { prisma } from "@/lib/db";
import { cached } from "@/lib/cache";
import { getSettings } from "@/lib/settings";
import { sanitizeRichText } from "@/lib/security/sanitize";
import { absUrl } from "@/lib/seo";
import { searchProducts, getProduct, listCategories, listServices, contactInfo } from "./catalog";

const decode = (s: string) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const cell = (s: unknown) => String(s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
const link = (text: string, href: string) => `[${text.replace(/[[\]]/g, "")}](${absUrl(href)})`;

/** Convert sanitised CMS HTML to Markdown (headings, lists, emphasis, links, quotes, paragraphs). */
export function htmlToMarkdown(html: string | null | undefined): string {
  if (!html) return "";
  let s = sanitizeRichText(html);
  s = s.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n\n## $1\n\n").replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n\n### $1\n\n").replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, "\n\n#### $1\n\n")
    .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, "**$2**").replace(/<(em|i)>([\s\S]*?)<\/\1>/gi, "_$2_")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href, t) => `[${t}](${href.startsWith("/") ? absUrl(href) : href})`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1").replace(/<\/?(ul|ol)[^>]*>/gi, "\n")
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, "\n\n> $1\n\n").replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n").replace(/<[^>]+>/g, "");
  return decode(s).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

const footer = async () => {
  const c = await contactInfo();
  return `\n\n---\n\n**${c.company}** — ${c.address} · ${c.phone} · ${c.email}${c.whatsapp ? ` · WhatsApp ${c.whatsapp}` : ""}\n\nProducts are sold by quotation: ${link("Request a quote", "/quote")} · ${link("Contact", "/contact")}\n`;
};

async function home() {
  const s = await getSettings();
  const [cats, services, featured] = await Promise.all([listCategories(), listServices(),
    prisma.product.findMany({ where: { isPublished: true, isFeatured: true }, orderBy: { sortOrder: "asc" }, take: 12, select: { name: true, slug: true, shortDescription: true } })]);
  return [
    `# MM Business Solution — ${s.hero.eyebrow}`, "", `> ${s.hero.description}`, "",
    `## ${s.intro.heading}`, "", s.intro.body, "", ...s.intro.pillars.map((p) => `- **${p.title}** — ${p.body}`), "",
    "## Product categories", "", ...cats.map((c) => `- ${link(c.name, `/products?category=${c.slug}`)}${c.description ? ` — ${c.description}` : ""}`), "",
    "## Featured products", "", ...featured.map((p) => `- ${link(p.name, `/products/${p.slug}`)}${p.shortDescription ? ` — ${p.shortDescription}` : ""}`), "",
    "## Services", "", ...services.map((x) => `- ${link(x.title, `/solutions/${x.slug}`)} — ${x.summary ?? ""}`), "",
    "## Key pages", "", `- ${link("All products", "/products")}`, `- ${link("Solutions & services", "/solutions")}`, `- ${link("Brands", "/brands")}`,
    `- ${link("Projects", "/projects")}`, `- ${link("News & insights", "/news")}`, `- ${link("About us", "/about")}`, `- ${link("Contact", "/contact")}`,
  ].join("\n");
}

async function products(q: URLSearchParams) {
  const category = q.get("category") ?? undefined, brand = q.get("brand") ?? undefined, query = q.get("q") ?? undefined;
  const items = await searchProducts({ category: category?.slice(0, 96), brand: brand?.slice(0, 96), query: query?.slice(0, 100), limit: 25 });
  const cats = await listCategories();
  const title = category ? cats.flatMap((c) => [c, ...c.subcategories]).find((c) => c.slug === category)?.name ?? "Products" : "Products";
  return [
    `# ${title}`, "", "| Product | Brand | Model | Availability | Price |", "|---|---|---|---|---|",
    ...items.map((p) => `| ${link(p.name, `/products/${p.slug}`)} | ${cell(p.brand)} | ${cell(p.model)} | ${cell(p.availability)} | ${cell(p.price ?? "—")} |`),
    "", items.length ? "" : "_No products match._", "## Categories", "", ...cats.map((c) => `- ${link(c.name, `/products?category=${c.slug}`)}${c.subcategories.length ? ` (${c.subcategories.map((k) => link(k.name, `/products?category=${k.slug}`)).join(", ")})` : ""}`),
  ].join("\n");
}

async function product(slug: string) {
  const p = await getProduct(slug);
  if (!p) return null;
  return [
    `# ${p.name}`, "", [p.brand && `**Brand:** ${p.brand}`, p.model && `**Model:** ${p.model}`, `**Category:** ${p.category}`, `**Availability:** ${p.availability}`, p.price && `**Price:** ${p.price}`].filter(Boolean).join(" · "), "",
    p.summary ?? "", "", p.description, "",
    ...(p.features.length ? ["## Features", "", ...p.features.map((f) => `- ${f}`), ""] : []),
    ...(p.specifications.length ? ["## Specifications", "", "| Specification | Value |", "|---|---|", ...p.specifications.map((s) => `| ${cell(s.label)} | ${cell(s.value)} |`), ""] : []),
    ...(p.images.length ? [`![${p.name}](${p.images[0]})`, ""] : []),
    `**Inquire:** ${p.url} (use "Request Product Inquiry") · ${link("Request a quote", "/quote")}`,
  ].join("\n");
}

async function service(slug: string) {
  const s = await prisma.service.findFirst({ where: { slug, isPublished: true } });
  if (!s) return null;
  return [`# ${s.title}`, "", s.summary ?? "", "", ...s.features.map((f) => `- ${f}`), "", htmlToMarkdown(s.description), "", `Start an inquiry: ${absUrl("/contact?type=NETWORKING_PROJECT")}`].join("\n");
}

async function cmsDoc(kind: "post" | "project" | "page", slug: string) {
  if (kind === "post") {
    const p = await prisma.blogPost.findFirst({ where: { slug, status: "PUBLISHED" } });
    return p && [`# ${p.title}`, "", p.publishedAt ? `_${p.publishedAt.toISOString().slice(0, 10)} · ${p.category}_` : "", "", p.excerpt ?? "", "", htmlToMarkdown(p.body)].join("\n");
  }
  if (kind === "project") {
    const p = await prisma.project.findFirst({ where: { slug, isPublished: true } });
    return p && [`# ${p.title}`, "", `**Category:** ${p.category}${p.clientName ? ` · **Client:** ${p.clientName}` : ""}${p.isDemo ? " · _Sample project_" : ""}`, "", p.summary ?? "", "", htmlToMarkdown(p.description), "", htmlToMarkdown(p.implementationDetails), "", p.technologies.length ? `**Technologies:** ${p.technologies.join(", ")}` : ""].join("\n");
  }
  const p = await prisma.page.findFirst({ where: { slug, status: "PUBLISHED" } });
  return p && [`# ${p.title}`, "", htmlToMarkdown(p.body)].join("\n");
}

async function listing(kind: "solutions" | "news" | "projects" | "brands") {
  if (kind === "solutions") return ["# Solutions & services", "", ...(await listServices()).map((s) => `## ${link(s.title, `/solutions/${s.slug}`)}\n\n${s.summary ?? ""}\n\n${s.features.map((f) => `- ${f}`).join("\n")}\n`)].join("\n");
  if (kind === "news") return ["# News & insights", "", ...(await prisma.blogPost.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" } })).map((p) => `- ${link(p.title, `/news/${p.slug}`)} — ${p.excerpt ?? ""}`)].join("\n");
  if (kind === "projects") return ["# Projects", "", ...(await prisma.project.findMany({ where: { isPublished: true }, orderBy: { sortOrder: "asc" } })).map((p) => `- ${link(p.title, `/projects/${p.slug}`)} — ${p.category}${p.isDemo ? " (sample)" : ""}`)].join("\n");
  return ["# Brands", "", ...(await prisma.brand.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } })).map((b) => `- ${link(b.name, `/products?brand=${b.slug}`)}${b.description ? ` — ${b.description}` : ""}`)].join("\n");
}

async function about() {
  const s = await getSettings();
  return [`# ${s.about.heading}`, "", s.about.body, "", `**Mission:** ${s.about.mission}`, "", `**Vision:** ${s.about.vision}`].join("\n");
}

async function contact() {
  const c = await contactInfo();
  return [`# Contact ${c.company}`, "", `- **Address:** ${c.address}`, `- **Phone:** ${c.phone}`, `- **E-mail:** ${c.email}`, c.whatsapp ? `- **WhatsApp:** ${c.whatsapp}` : "", `- **Hours:** ${c.hours}`, "",
    `Send an inquiry with the form at ${c.contactPage} (general, product, networking project or corporate quotation), or request a quote at ${c.quotePage}.`].join("\n");
}

const SLUG = /^[a-z0-9-]{1,96}$/;

/** Returns Markdown for a public path, or null when there is no Markdown representation. */
async function renderMarkdownUncached(pathname: string, query: URLSearchParams): Promise<string | null> {
  const parts = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  let body: string | null = null;
  const [a, b, ...rest] = parts;
  if (rest.length) return null;
  if (!a) body = await home();
  else if (a === "products" && !b) body = await products(query);
  else if (a === "products" && b && SLUG.test(b)) body = await product(b);
  else if (a === "solutions" && !b) body = await listing("solutions");
  else if (a === "solutions" && b && SLUG.test(b)) body = await service(b);
  else if (a === "news" && !b) body = await listing("news");
  else if (a === "news" && b && SLUG.test(b)) body = await cmsDoc("post", b);
  else if (a === "projects" && !b) body = await listing("projects");
  else if (a === "projects" && b && SLUG.test(b)) body = await cmsDoc("project", b);
  else if (a === "brands" && !b) body = await listing("brands");
  else if (a === "about" && !b) body = await about();
  else if ((a === "contact" || a === "quote") && !b) body = await contact();
  else if ((a === "privacy-policy" || a === "terms") && !b) body = await cmsDoc("page", a);
  else if (a === "p" && b && SLUG.test(b)) body = await cmsDoc("page", b);
  if (!body) return null;
  return body.replace(/\n{3,}/g, "\n\n") + (await footer());
}

const renderCached = cached((pathname: string, qs: string) => renderMarkdownUncached(pathname, new URLSearchParams(qs)), "markdown");
/** Returns Markdown for a public path, or null when there is no Markdown representation (cached until content changes). */
export const renderMarkdown = (pathname: string, query: URLSearchParams) => renderCached(pathname, query.toString());
