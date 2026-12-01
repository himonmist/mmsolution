/**
 * Minimal, stateless MCP server (Streamable HTTP, JSON responses) exposing READ-ONLY catalogue tools.
 * No tool can write data: inquiries are submitted by people through the website (or in-browser WebMCP).
 */
import { z } from "zod";
import { searchProducts, getProduct, listCategories, listServices, contactInfo } from "@/lib/agent/catalog";

export const MCP_PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"] as const;
export const MCP_SERVER_INFO = { name: "mmbsbd-catalog", title: "MM Business Solution catalogue", version: "1.0.0" };

const slug = z.string().trim().min(1).max(96).regex(/^[a-z0-9-]+$/);
type ToolDef = { name: string; title: string; description: string; inputSchema: object; args: z.ZodTypeAny; run: (a: never) => Promise<Record<string, unknown>> };

export const TOOLS: ToolDef[] = [
  {
    name: "search_products", title: "Search products",
    description: "Search MM Business Solution's IT product catalogue (laptops, desktops, printers, Canon toner, networking, servers, CCTV, software). Returns matching products with links.",
    inputSchema: { type: "object", properties: {
      query: { type: "string", maxLength: 100, description: "Keywords, model or brand, e.g. 'NPG-88', 'Cisco switch'" },
      category: { type: "string", maxLength: 96, description: "Category slug from list_categories, e.g. 'printers-scanners'" },
      brand: { type: "string", maxLength: 96, description: "Brand slug, e.g. 'canon'" },
      limit: { type: "integer", minimum: 1, maximum: 25, default: 10 },
    } },
    args: z.object({ query: z.string().trim().max(100).optional(), category: slug.optional(), brand: slug.optional(), limit: z.number().int().min(1).max(25).optional() }),
    run: async (a: { query?: string; category?: string; brand?: string; limit?: number }) => ({ products: await searchProducts(a) }),
  },
  {
    name: "get_product", title: "Get product details",
    description: "Full details for one product by slug: description, specifications, features, availability, price display and inquiry link.",
    inputSchema: { type: "object", properties: { slug: { type: "string", maxLength: 96, description: "Product slug from search_products" } }, required: ["slug"] },
    args: z.object({ slug }),
    run: async (a: { slug: string }) => {
      const product = await getProduct(a.slug);
      if (!product) throw new ToolError(`No published product with slug "${a.slug}".`);
      return { product };
    },
  },
  {
    name: "list_categories", title: "List product categories",
    description: "All product categories and subcategories with their slugs.",
    inputSchema: { type: "object", properties: {} }, args: z.object({}),
    run: async () => ({ categories: await listCategories() }),
  },
  {
    name: "list_services", title: "List services",
    description: "IT services offered (equipment supply, networking, servers, CCTV, software licensing, printing, AV, cloud, maintenance).",
    inputSchema: { type: "object", properties: {} }, args: z.object({}),
    run: async () => ({ services: await listServices() }),
  },
  {
    name: "get_contact_info", title: "Get contact information",
    description: "Company contact details: e-mail, phone, WhatsApp, office address, business hours and the quote/contact pages.",
    inputSchema: { type: "object", properties: {} }, args: z.object({}),
    run: async () => contactInfo(),
  },
];

class ToolError extends Error {}
type Json = Record<string, unknown>;
const ok = (id: unknown, result: unknown) => ({ jsonrpc: "2.0" as const, id, result });
const err = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0" as const, id: id ?? null, error: { code, message } });

/** Handles one JSON-RPC message. Returns null for notifications (no response). */
export async function handleMcpMessage(msg: unknown): Promise<Json | null> {
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return err(null, -32600, "Invalid Request");
  const m = msg as { jsonrpc?: string; id?: unknown; method?: unknown; params?: Json };
  if (m.jsonrpc !== "2.0" || typeof m.method !== "string") return err(m.id, -32600, "Invalid Request");
  const isNotification = m.id === undefined;
  if (isNotification) return null; // notifications/initialized, cancelled, etc.

  switch (m.method) {
    case "initialize": {
      const requested = typeof m.params?.protocolVersion === "string" ? m.params.protocolVersion : "";
      const protocolVersion = (MCP_PROTOCOL_VERSIONS as readonly string[]).includes(requested) ? requested : MCP_PROTOCOL_VERSIONS[0];
      return ok(m.id, {
        protocolVersion, capabilities: { tools: { listChanged: false } }, serverInfo: MCP_SERVER_INFO,
        instructions: "Read-only catalogue of MM Business Solution (Dhaka, Bangladesh). Products are sold by quotation; direct users to the product page or /quote to send an inquiry.",
      });
    }
    case "ping": return ok(m.id, {});
    case "tools/list":
      return ok(m.id, { tools: TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } })) });
    case "tools/call": {
      const name = m.params?.name;
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) return err(m.id, -32602, `Unknown tool: ${String(name).slice(0, 60)}`);
      const parsed = tool.args.safeParse(m.params?.arguments ?? {});
      if (!parsed.success) return ok(m.id, { isError: true, content: [{ type: "text", text: `Invalid arguments: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}` }] });
      try {
        const data = await tool.run(parsed.data as never);
        return ok(m.id, { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: data });
      } catch (e) {
        if (e instanceof ToolError) return ok(m.id, { isError: true, content: [{ type: "text", text: e.message }] });
        console.error("[mcp] tool failed", name, e);
        return ok(m.id, { isError: true, content: [{ type: "text", text: "The tool failed. Please try again later." }] });
      }
    }
    default: return err(m.id, -32601, `Method not found: ${m.method.slice(0, 60)}`);
  }
}
