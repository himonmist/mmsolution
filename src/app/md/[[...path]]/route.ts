import { renderMarkdown } from "@/lib/agent/markdown";
export const dynamic = "force-dynamic";

/** Markdown twin of public pages. Reached via middleware rewrite when the client sends `Accept: text/markdown`. */
export async function GET(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await ctx.params;
  const md = await renderMarkdown("/" + path.join("/"), new URL(req.url).searchParams);
  const headers = { "Content-Type": "text/markdown; charset=utf-8", Vary: "Accept", "Cache-Control": "private, max-age=300", "X-Robots-Tag": "noindex" };
  if (md === null) return new Response("# Not found\n\nThis page has no Markdown version. See /llms.txt for available pages.\n", { status: 404, headers });
  return new Response(md, { headers: { ...headers, "x-markdown-tokens": String(Math.ceil(md.length / 4)) } });
}
