import { NextResponse, after } from "next/server";
import { submitInquiry } from "@/lib/services/inquiries";
import { clientIpFrom, readJson } from "@/lib/http";
import { notifyNewInquiry } from "@/lib/services/notify";

export async function POST(req: Request) {
  const r = await readJson(req);
  if (!r.ok) return r.res;
  const result = await submitInquiry(r.body, { ip: clientIpFrom(req) });
  if (!result.ok) return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors }, { status: result.status });
  // E-mail the team after responding (honeypot hits return ok without an id and send nothing).
  if (result.id) { const id = result.id; after(() => notifyNewInquiry(id).then(() => undefined)); }
  return NextResponse.json({ ok: true }, { status: 201 });
}
