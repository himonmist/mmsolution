"use client";
import { useEffect } from "react";

/**
 * WebMCP (https://webmachinelearning.github.io/webmcp/): exposes the site's actions as tools to
 * in-browser AI agents via navigator.modelContext. Read tools proxy the public /mcp server;
 * submit_inquiry posts to the same endpoint as the website's forms, after the user confirms.
 */
type ToolResult = { content: { type: "text"; text: string }[]; structuredContent?: unknown; isError?: boolean };
type Client = { requestUserInteraction?: <T>(cb: () => Promise<T>) => Promise<T> };
type Tool = { name: string; title?: string; description: string; inputSchema: object; annotations?: Record<string, boolean>; execute: (args: Record<string, unknown>, client?: Client) => Promise<ToolResult> };
type ModelContext = { registerTool?: (t: Tool, opts?: { signal?: AbortSignal }) => { unregister?: () => void } | void; unregisterTool?: (name: string) => void; provideContext?: (c: { tools: Tool[] }) => void };

let rpcId = 0;
async function callMcp(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const r = await fetch("/mcp", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method: "tools/call", params: { name, arguments: args } }) });
  const j = await r.json();
  if (j.error) return { content: [{ type: "text", text: j.error.message }], isError: true };
  return j.result;
}

const str = (description: string, maxLength = 200) => ({ type: "string", maxLength, description });
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

function tools(): Tool[] {
  return [
    { name: "search_products", title: "Search products", description: "Search the MM Business Solution IT product catalogue (laptops, desktops, printers, Canon toner, networking, servers, CCTV, UPS, software).", annotations: READ,
      inputSchema: { type: "object", properties: { query: str("Keywords, model or brand", 100), category: str("Category slug from list_categories", 96), brand: str("Brand slug, e.g. canon", 96), limit: { type: "integer", minimum: 1, maximum: 25 } } },
      execute: (a) => callMcp("search_products", a) },
    { name: "get_product", title: "Get product details", description: "Specifications, features, availability and inquiry link for one product.", annotations: READ,
      inputSchema: { type: "object", properties: { slug: str("Product slug from search_products", 96) }, required: ["slug"] }, execute: (a) => callMcp("get_product", a) },
    { name: "list_categories", title: "List product categories", description: "Product categories and subcategories with slugs.", annotations: READ, inputSchema: { type: "object", properties: {} }, execute: () => callMcp("list_categories", {}) },
    { name: "list_services", title: "List services", description: "IT services and solutions offered (networking, CCTV, printing, servers, software licensing, support).", annotations: READ, inputSchema: { type: "object", properties: {} }, execute: () => callMcp("list_services", {}) },
    { name: "get_contact_info", title: "Get contact information", description: "Office address, phone, e-mail, WhatsApp and business hours.", annotations: READ, inputSchema: { type: "object", properties: {} }, execute: () => callMcp("get_contact_info", {}) },
    {
      name: "submit_inquiry", title: "Send an inquiry or quotation request",
      description: "Send a product inquiry, networking project request, corporate quotation request or general message to the MM Business Solution sales team. The user is asked to confirm before it is sent. Our team replies by e-mail or phone; there is no online ordering.",
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
      inputSchema: { type: "object", required: ["type", "name", "email", "message"], properties: {
        type: { type: "string", enum: ["GENERAL", "PRODUCT", "NETWORKING_PROJECT", "CORPORATE_QUOTE"], description: "Kind of inquiry" },
        name: str("Customer's full name", 120), email: { type: "string", format: "email", maxLength: 160, description: "Customer's e-mail for the reply" },
        phone: str("Phone number, e.g. +8801XXXXXXXXX", 24), company: str("Company or organisation", 160),
        productName: str("Product the inquiry is about", 200), quantity: { type: "integer", minimum: 1, maximum: 100000, description: "Quantity required" },
        subject: str("Subject", 200), message: { type: "string", minLength: 5, maxLength: 5000, description: "Requirement details" },
      } },
      async execute(a, client) {
        const summary = `Send this ${String(a.type).toLowerCase().replace(/_/g, " ")} inquiry to MM Business Solution as ${a.name} <${a.email}>?\n\n${String(a.message).slice(0, 400)}`;
        const ask = async () => window.confirm(summary);
        const ok = client?.requestUserInteraction ? await client.requestUserInteraction(ask) : await ask();
        if (!ok) return { content: [{ type: "text", text: "The user cancelled the inquiry." }], isError: true };
        const r = await fetch("/api/inquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...a, meta: { source: "webmcp" } }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) return { content: [{ type: "text", text: `Not sent: ${j.error ?? r.status}${j.fieldErrors ? ` ${JSON.stringify(j.fieldErrors)}` : ""}` }], isError: true };
        return { content: [{ type: "text", text: "Inquiry sent. The MM Business Solution team will reply by e-mail or phone, usually within one business day." }] };
      },
    },
  ];
}

export function WebMcpTools() {
  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext ?? (document as Document & { modelContext?: ModelContext }).modelContext;
    if (!mc) return;
    const list = tools();
    const ac = new AbortController();
    const handles: ({ unregister?: () => void } | void)[] = [];
    try {
      if (mc.registerTool) for (const t of list) handles.push(mc.registerTool(t, { signal: ac.signal }));
      else mc.provideContext?.({ tools: list });
    } catch { /* tool already registered (e.g. fast refresh) */ }
    return () => {
      ac.abort();
      for (const h of handles) try { h?.unregister?.(); } catch { /* noop */ }
      if (mc.unregisterTool) for (const t of list) try { mc.unregisterTool(t.name); } catch { /* noop */ }
    };
  }, []);
  return null;
}
