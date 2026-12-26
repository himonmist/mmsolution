/** Read-only, public catalogue data shaped for agents (MCP, WebMCP, Markdown, llms.txt). */
import { cached } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { stripTags } from "@/lib/security/sanitize";
import { absUrl } from "@/lib/seo";
import { priceLabel } from "@/lib/price";
import type { Prisma } from "@prisma/client";

const AVAIL: Record<string, string> = { IN_STOCK: "In stock", LIMITED: "Limited stock", PRE_ORDER: "Pre-order", ON_REQUEST: "Available on request", OUT_OF_STOCK: "Out of stock", UNSPECIFIED: "Confirm with sales" };

async function searchProductsUncached(opts: { query?: string; category?: string; brand?: string; limit?: number }) {
  const where: Prisma.ProductWhereInput = { isPublished: true };
  if (opts.category) where.category = { OR: [{ slug: opts.category }, { parent: { slug: opts.category } }] };
  if (opts.brand) where.brand = { slug: opts.brand };
  if (opts.query) {
    const q = opts.query;
    where.OR = [{ name: { contains: q, mode: "insensitive" } }, { modelNumber: { contains: q, mode: "insensitive" } }, { shortDescription: { contains: q, mode: "insensitive" } },
      { brand: { name: { contains: q, mode: "insensitive" } } }, { category: { name: { contains: q, mode: "insensitive" } } }];
  }
  const rows = await prisma.product.findMany({
    where, take: Math.min(opts.limit ?? 10, 25), orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    select: { name: true, slug: true, modelNumber: true, shortDescription: true, availability: true, priceMode: true, price: true, currency: true,
      brand: { select: { name: true } }, category: { select: { name: true, slug: true } } },
  });
  return rows.map((p) => ({
    name: p.name, slug: p.slug, model: p.modelNumber, brand: p.brand?.name ?? null, category: p.category.name, categorySlug: p.category.slug,
    summary: p.shortDescription, availability: AVAIL[p.availability], price: priceLabel(p), url: absUrl(`/products/${p.slug}`),
  }));
}

async function getProductUncached(slug: string) {
  const p = await prisma.product.findFirst({
    where: { slug, isPublished: true },
    include: { brand: true, category: true, images: { orderBy: { sortOrder: "asc" } }, specifications: { orderBy: { sortOrder: "asc" } } },
  });
  if (!p) return null;
  return {
    name: p.name, slug: p.slug, model: p.modelNumber, brand: p.brand?.name ?? null, category: p.category.name, summary: p.shortDescription,
    description: stripTags(p.description ?? ""), features: p.features, availability: AVAIL[p.availability], price: priceLabel(p),
    specifications: p.specifications.map((s) => ({ group: s.group, label: s.label, value: s.value })),
    images: p.images.map((i) => absUrl(i.url)), url: absUrl(`/products/${p.slug}`), inquiryUrl: absUrl(`/products/${p.slug}#inquiry`),
  };
}

async function listCategoriesUncached() {
  const rows = await prisma.category.findMany({
    where: { isPublished: true, parentId: null }, orderBy: { sortOrder: "asc" },
    include: { children: { where: { isPublished: true }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } } },
  });
  return rows.map((c) => ({ name: c.name, slug: c.slug, description: c.description, url: absUrl(`/products?category=${c.slug}`), subcategories: c.children.map((k) => ({ name: k.name, slug: k.slug })) }));
}

async function listServicesUncached() {
  const rows = await prisma.service.findMany({ where: { isPublished: true }, orderBy: { sortOrder: "asc" } });
  return rows.map((s) => ({ title: s.title, slug: s.slug, summary: s.summary, features: s.features, url: absUrl(`/solutions/${s.slug}`) }));
}

export async function contactInfo() {
  const c = (await getSettings()).contact;
  return {
    company: c.companyName, email: c.email, phone: c.phone, whatsapp: c.whatsapp ? `https://wa.me/${c.whatsapp.replace(/\D/g, "")}` : null,
    address: c.address.replace(/\s*\n\s*/g, " "), hours: c.hours, contactPage: absUrl("/contact"), quotePage: absUrl("/quote"),
    note: "Products are sold by quotation (no online checkout). Send an inquiry or request a quote.",
  };
}

export const searchProducts = cached((opts: { query?: string; category?: string; brand?: string; limit?: number }) => searchProductsUncached(opts), "agentSearch");

export const getProduct = cached((slug: string) => getProductUncached(slug), "agentProduct");

export const listCategories = cached(() => listCategoriesUncached(), "agentCategories");

export const listServices = cached(() => listServicesUncached(), "agentServices");
