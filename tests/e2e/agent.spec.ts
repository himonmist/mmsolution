import { test, expect } from "@playwright/test";

test.describe("Agent readiness", () => {
  test("serves markdown when asked, HTML otherwise", async ({ request }) => {
    const md = await request.get("/products/canon-npg-88-toner", { headers: { Accept: "text/markdown" } });
    expect(md.status()).toBe(200);
    expect(md.headers()["content-type"]).toContain("text/markdown");
    expect(await md.text()).toMatch(/^# Canon NPG-88 Toner/m);
    const html = await request.get("/products/canon-npg-88-toner");
    expect(html.headers()["content-type"]).toContain("text/html");
  });

  test("discovery files: robots content signals, llms.txt, MCP server card", async ({ request }) => {
    expect(await (await request.get("/robots.txt")).text()).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=no");
    expect(await (await request.get("/llms.txt")).text()).toMatch(/^# MM Business Solution/);
    for (const p of ["/.well-known/mcp/server-card.json", "/mcp/server-card"]) {
      const card = await (await request.get(p)).json();
      expect(card.remotes[0].type).toBe("streamable-http");
    }
  });

  test("MCP endpoint answers JSON-RPC and rejects GET", async ({ request }) => {
    const r = await request.post("/mcp", { data: { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "e2e", version: "1" } } } });
    const j = await r.json();
    expect(j.result.capabilities.tools).toBeDefined();
    expect((await request.get("/mcp")).status()).toBe(405);
  });

  test("homepage registers WebMCP tools and exposes rich structured data", async ({ page }) => {
    await page.addInitScript(() => {
      const names: string[] = [];
      (window as unknown as { __tools: string[] }).__tools = names;
      Object.defineProperty(navigator, "modelContext", { value: { registerTool: (t: { name: string }) => { names.push(t.name); } } });
    });
    await page.goto("/");
    await expect.poll(() => page.evaluate(() => (window as unknown as { __tools: string[] }).__tools)).toContain("submit_inquiry");
    const types = await page.$$eval('script[type="application/ld+json"]', (els) => els.map((e) => e.textContent ?? "").join(" "));
    for (const t of ["FAQPage", "LocalBusiness", "WebSite", "ItemList", "Service"]) expect(types).toContain(`"${t}"`);
    await expect(page.locator("#faq")).toBeVisible();
  });
});
