import { describe, it, expect } from "vitest";
import { wantsMarkdown } from "@/middleware";
import { buildServerCard } from "@/lib/mcp/card";

describe("markdown negotiation", () => {
  it("only switches to markdown when the client explicitly accepts it", () => {
    expect(wantsMarkdown("text/markdown")).toBe(true);
    expect(wantsMarkdown("text/markdown, text/html;q=0.9")).toBe(true);
    expect(wantsMarkdown("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")).toBe(false);
    expect(wantsMarkdown("text/markdown;q=0, text/html")).toBe(false);
    expect(wantsMarkdown(null)).toBe(false);
  });
});

describe("MCP server card", () => {
  it("has the SEP-2127 shape with a streamable-http remote and capabilities", () => {
    const card = buildServerCard();
    expect(card.name).toMatch(/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    expect(card.description.length).toBeLessThanOrEqual(100);
    expect(card.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(card.remotes[0]).toMatchObject({ type: "streamable-http" });
    expect(card.remotes[0].url).toMatch(/\/mcp$/);
    expect(card.capabilities.tools).toBeDefined();
    expect(card.tools.map((t) => t.name)).toContain("search_products");
  });
});
