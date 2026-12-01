import { NextResponse } from "next/server";
import { handleMcpMessage, MCP_PROTOCOL_VERSIONS } from "@/lib/mcp/server";
import { clientIpFrom } from "@/lib/http";
import { limiters } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Expose-Headers": "Mcp-Protocol-Version",
};
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { ...CORS, "Cache-Control": "no-store" } });

export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }

/** Stateless server: no SSE stream to open. */
export function GET() { return new NextResponse("Method Not Allowed — POST JSON-RPC messages to this endpoint.", { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } }); }
export function DELETE() { return GET(); }

export async function POST(req: Request) {
  if (!limiters.mcp.hit(clientIpFrom(req)).allowed) return json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Rate limit exceeded" } }, 429);
  const pv = req.headers.get("mcp-protocol-version");
  if (pv && !(MCP_PROTOCOL_VERSIONS as readonly string[]).includes(pv)) return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: `Unsupported protocol version ${pv}` } }, 400);
  const text = await req.text();
  if (text.length > 64_000) return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Payload too large" } }, 413);
  let msg: unknown;
  try { msg = JSON.parse(text); } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400); }
  if (Array.isArray(msg)) return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Batching is not supported" } }, 400);
  const res = await handleMcpMessage(msg);
  if (res === null) return new NextResponse(null, { status: 202, headers: CORS });
  return json(res);
}
