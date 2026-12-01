import { buildRobotsTxt } from "@/lib/agent/discovery";
import { siteUrl } from "@/lib/seo";
export const dynamic = "force-dynamic";
export function GET() {
  return new Response(buildRobotsTxt(siteUrl()), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
