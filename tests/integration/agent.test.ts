import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/db";
import { handleMcpMessage, MCP_PROTOCOL_VERSIONS } from "@/lib/mcp/server";
import { renderMarkdown } from "@/lib/agent/markdown";
import { buildLlmsTxt, buildRobotsTxt } from "@/lib/agent/discovery";
import { resetDb } from "./helpers";

async function seedCatalog() {
  const printers = await prisma.category.create({ data: { name: "Printers & Scanners", slug: "printers-scanners", description: "Laser and ink printers." } });
  const toner = await prisma.category.create({ data: { name: "Toner & Cartridges", slug: "toner-cartridges", parentId: printers.id } });
  const canon = await prisma.brand.create({ data: { name: "Canon", slug: "canon" } });
  await prisma.product.create({ data: {
    name: "Canon NPG-88 Toner", slug: "canon-npg-88-toner", modelNumber: "NPG-88", shortDescription: "Genuine Canon copier toner.", isPublished: true,
    categoryId: toner.id, brandId: canon.id, description: "<p>Fits <strong>DX C3926</strong>.</p><script>x</script>",
    specifications: { create: [{ label: "Colour", value: "Black, Cyan, Magenta, Yellow", sortOrder: 0 }] },
    images: { create: [{ url: "/media/studio/toner.webp", sortOrder: 0 }] },
  } });
  await prisma.product.create({ data: { name: "Hidden Draft", slug: "hidden-draft", categoryId: toner.id, isPublished: false } });
  await prisma.service.create({ data: { title: "Printing & Document Solutions", slug: "printing-document-solutions", summary: "Copiers and toner supply.", features: ["Toner supply"] } });
}

beforeEach(async () => { await resetDb(); await seedCatalog(); });

const rpc = (method: string, params?: unknown, id: number | string = 1) => ({ jsonrpc: "2.0", id, method, params });

describe("MCP server (JSON-RPC over Streamable HTTP)", () => {
  it("initializes with server info, tools capability and a supported protocol version", async () => {
    const r = await handleMcpMessage(rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } }));
    expect(r).toMatchObject({ jsonrpc: "2.0", id: 1, result: { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "mmbsbd-catalog" } } });
    const r2 = await handleMcpMessage(rpc("initialize", { protocolVersion: "1999-01-01", capabilities: {} }));
    expect(MCP_PROTOCOL_VERSIONS).toContain((r2 as { result: { protocolVersion: string } }).result.protocolVersion);
  });

  it("accepts notifications without a response and answers ping", async () => {
    expect(await handleMcpMessage({ jsonrpc: "2.0", method: "notifications/initialized" })).toBeNull();
    expect(await handleMcpMessage(rpc("ping"))).toEqual({ jsonrpc: "2.0", id: 1, result: {} });
  });

  it("lists only read-only tools with JSON schemas", async () => {
    const r = (await handleMcpMessage(rpc("tools/list"))) as { result: { tools: { name: string; inputSchema: object; annotations: { readOnlyHint: boolean } }[] } };
    const names = r.result.tools.map((t) => t.name);
    expect(names).toEqual(expect.arrayContaining(["search_products", "get_product", "list_categories", "list_services", "get_contact_info"]));
    for (const t of r.result.tools) { expect(t.inputSchema).toMatchObject({ type: "object" }); expect(t.annotations.readOnlyHint).toBe(true); }
  });

  it("searches published products only and returns structured + text content", async () => {
    const r = (await handleMcpMessage(rpc("tools/call", { name: "search_products", arguments: { query: "npg" } }))) as { result: { content: { type: string; text: string }[]; structuredContent: { products: { slug: string; url: string }[] } } };
    expect(r.result.structuredContent.products.map((p) => p.slug)).toEqual(["canon-npg-88-toner"]);
    expect(r.result.structuredContent.products[0].url).toMatch(/\/products\/canon-npg-88-toner$/);
    expect(r.result.content[0].type).toBe("text");
    const hidden = (await handleMcpMessage(rpc("tools/call", { name: "search_products", arguments: { query: "hidden" } }))) as { result: { structuredContent: { products: unknown[] } } };
    expect(hidden.result.structuredContent.products).toEqual([]);
  });

  it("filters by category including subcategories", async () => {
    const r = (await handleMcpMessage(rpc("tools/call", { name: "search_products", arguments: { category: "printers-scanners" } }))) as { result: { structuredContent: { products: unknown[] } } };
    expect(r.result.structuredContent.products).toHaveLength(1);
  });

  it("gets product details with specs, plain-text description and no script content", async () => {
    const r = (await handleMcpMessage(rpc("tools/call", { name: "get_product", arguments: { slug: "canon-npg-88-toner" } }))) as { result: { structuredContent: { product: { name: string; description: string; specifications: { label: string }[]; inquiryUrl: string } } } };
    const p = r.result.structuredContent.product;
    expect(p.name).toBe("Canon NPG-88 Toner");
    expect(p.description).toContain("Fits DX C3926");
    expect(p.description).not.toMatch(/<|script/);
    expect(p.specifications[0].label).toBe("Colour");
    expect(p.inquiryUrl).toMatch(/\/products\/canon-npg-88-toner/);
  });

  it("returns tool errors (isError) for unknown products and invalid arguments, protocol errors for unknown tools/methods", async () => {
    const missing = (await handleMcpMessage(rpc("tools/call", { name: "get_product", arguments: { slug: "nope" } }))) as { result: { isError: boolean } };
    expect(missing.result.isError).toBe(true);
    const bad = (await handleMcpMessage(rpc("tools/call", { name: "search_products", arguments: { query: "x".repeat(500) } }))) as { result: { isError: boolean } };
    expect(bad.result.isError).toBe(true);
    const unknownTool = (await handleMcpMessage(rpc("tools/call", { name: "delete_everything", arguments: {} }))) as { error: { code: number } };
    expect(unknownTool.error.code).toBe(-32602);
    const unknownMethod = (await handleMcpMessage(rpc("resources/write"))) as { error: { code: number } };
    expect(unknownMethod.error.code).toBe(-32601);
    const invalid = (await handleMcpMessage({ hello: "world" })) as { error: { code: number } };
    expect(invalid.error.code).toBe(-32600);
  });

  it("returns contact info and services", async () => {
    const c = (await handleMcpMessage(rpc("tools/call", { name: "get_contact_info", arguments: {} }))) as { result: { structuredContent: { email: string } } };
    expect(c.result.structuredContent.email).toBe("info@mmbsbd.com");
    const s = (await handleMcpMessage(rpc("tools/call", { name: "list_services", arguments: {} }))) as { result: { structuredContent: { services: { slug: string }[] } } };
    expect(s.result.structuredContent.services[0].slug).toBe("printing-document-solutions");
  });
});

describe("Markdown representations", () => {
  it("renders the homepage, catalogue, product and service as markdown", async () => {
    const home = await renderMarkdown("/", new URLSearchParams());
    expect(home).toMatch(/^# MM Business Solution/m);
    expect(home).toContain("[Printers & Scanners]");
    const list = await renderMarkdown("/products", new URLSearchParams("category=toner-cartridges"));
    expect(list).toContain("Canon NPG-88 Toner");
    const product = await renderMarkdown("/products/canon-npg-88-toner", new URLSearchParams());
    expect(product).toMatch(/^# Canon NPG-88 Toner/m);
    expect(product).toContain("| Colour | Black, Cyan, Magenta, Yellow |");
    expect(product).not.toContain("<script");
    expect(await renderMarkdown("/solutions/printing-document-solutions", new URLSearchParams())).toMatch(/^# Printing & Document Solutions/m);
  });
  it("returns null for unknown or unpublished pages and for the admin area", async () => {
    expect(await renderMarkdown("/products/hidden-draft", new URLSearchParams())).toBeNull();
    expect(await renderMarkdown("/admin", new URLSearchParams())).toBeNull();
    expect(await renderMarkdown("/nope/x", new URLSearchParams())).toBeNull();
  });
  it("escapes markdown-breaking characters in table cells", async () => {
    await prisma.productSpecification.create({ data: { productId: (await prisma.product.findFirstOrThrow({ where: { slug: "canon-npg-88-toner" } })).id, label: "Pipe|test", value: "a|b", sortOrder: 9 } });
    const md = await renderMarkdown("/products/canon-npg-88-toner", new URLSearchParams());
    expect(md).toContain("| Pipe\\|test | a\\|b |");
  });
});

describe("discovery files", () => {
  it("llms.txt follows the llmstxt.org shape and links key pages", async () => {
    const t = await buildLlmsTxt();
    expect(t).toMatch(/^# MM Business Solution\n\n> /);
    expect(t).toMatch(/## Products/);
    expect(t).toContain("/products/canon-npg-88-toner");
    expect(t).toContain("/solutions/printing-document-solutions");
    expect(t).not.toContain("hidden-draft");
    expect(t).toContain("/mcp");
  });
  it("robots.txt declares content signals and keeps private areas closed", () => {
    const r = buildRobotsTxt("https://mmbsbd.com");
    expect(r).toMatch(/Content-Signal: search=yes, ai-input=yes, ai-train=no/);
    expect(r).toMatch(/Disallow: \/admin/);
    expect(r).toMatch(/Sitemap: https:\/\/mmbsbd\.com\/sitemap\.xml/);
  });
});
