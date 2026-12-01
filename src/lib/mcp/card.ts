import { absUrl } from "@/lib/seo";
import { MCP_PROTOCOL_VERSIONS, MCP_SERVER_INFO, TOOLS } from "./server";

/** MCP Server Card (SEP-2127 / SEP-1649): discovery metadata for the remote MCP server. */
export function buildServerCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: "com.mmbsbd/catalog",
    title: MCP_SERVER_INFO.title,
    version: MCP_SERVER_INFO.version,
    description: "Read-only IT product catalogue, services and contact details for MM Business Solution.",
    websiteUrl: absUrl("/"),
    icons: [{ src: absUrl("/icon.png"), mimeType: "image/png", sizes: ["512x512"] }],
    remotes: [{ type: "streamable-http", url: absUrl("/mcp"), supportedProtocolVersions: [...MCP_PROTOCOL_VERSIONS] }],
    // Fields used by earlier card drafts and scanners.
    serverInfo: { name: MCP_SERVER_INFO.name, title: MCP_SERVER_INFO.title, version: MCP_SERVER_INFO.version },
    endpoint: absUrl("/mcp"),
    transport: { type: "streamable-http", endpoint: absUrl("/mcp") },
    protocolVersion: MCP_PROTOCOL_VERSIONS[0],
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false, schemes: [] },
    tools: TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description })),
    _meta: { "com.mmbsbd/readOnly": true, "com.mmbsbd/llmsTxt": absUrl("/llms.txt") },
  };
}

export function serverCardResponse() {
  return Response.json(buildServerCard(), { headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } });
}
