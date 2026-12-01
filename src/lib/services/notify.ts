import { prisma } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/seo";

const TYPE_LABEL: Record<string, string> = {
  GENERAL: "General contact", PRODUCT: "Product inquiry", NETWORKING_PROJECT: "Networking project", CORPORATE_QUOTE: "Corporate IT quotation",
};
const oneLine = (s: string) => s.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

type Inq = {
  id: string; type: string; name: string; company: string | null; email: string; phone: string | null;
  productName: string | null; quantity: number | null; subject: string | null; message: string; meta: unknown; createdAt: Date;
};

export function buildInquiryEmail(q: Inq, base: string) {
  const label = TYPE_LABEL[q.type] ?? "Inquiry";
  const who = oneLine(q.company ? `${q.name} (${q.company})` : q.name);
  const about = q.productName ?? q.subject;
  const subject = oneLine(`New ${label}${about ? ` — ${about}` : ""} — ${who}`).slice(0, 200);
  const meta = (q.meta && typeof q.meta === "object" ? q.meta : {}) as Record<string, string>;
  const rows: [string, string | number | null | undefined][] = [
    ["Type", label], ["Name", q.name], ["Company", q.company], ["Email", q.email], ["Phone", q.phone],
    ["Product", q.productName], ["Quantity", q.quantity], ["Subject", q.subject],
    ...Object.entries(meta).map(([k, v]) => [k.replace(/^\w/, (c) => c.toUpperCase()), v] as [string, string]),
    ["Received", q.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (Dhaka)"],
  ];
  const filled = rows.filter(([, v]) => v !== null && v !== undefined && v !== "");
  const adminUrl = `${base}/admin/inquiries/${q.id}`;
  const text = [
    `New inquiry from the MM Business Solution website`, "",
    ...filled.map(([k, v]) => `${k}: ${oneLine(String(v))}`), "", "Message:", q.message, "",
    `Open in CMS: ${adminUrl}`, `Reply to this e-mail to answer the customer directly.`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#071426;max-width:640px">
<h2 style="color:#092D60;margin:0 0 12px">New ${esc(label)}</h2>
<table cellpadding="6" style="border-collapse:collapse;width:100%">${filled.map(([k, v]) => `<tr><td style="background:#F5F8FC;font-weight:bold;width:140px;border:1px solid #E3E9F2">${esc(k)}</td><td style="border:1px solid #E3E9F2">${esc(String(v))}</td></tr>`).join("")}</table>
<p style="margin:16px 0 4px;font-weight:bold">Message</p>
<div style="white-space:pre-wrap;border:1px solid #E3E9F2;padding:12px;border-radius:8px">${esc(q.message)}</div>
<p style="margin-top:16px"><a href="${esc(adminUrl)}" style="background:#ED1018;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none">Open in CMS</a></p>
<p style="color:#64748B;font-size:12px">Reply to this e-mail to answer the customer directly.</p></div>`;
  return { subject, text, html, replyTo: EMAIL_RE.test(q.email) ? q.email : undefined };
}

/** E-mails a saved inquiry to the company inbox. Never throws: the inquiry is already stored in the CMS. */
export async function notifyNewInquiry(id: string): Promise<boolean> {
  try {
    const q = await prisma.inquiry.findUnique({ where: { id } });
    if (!q) return false;
    const to = process.env.INQUIRY_NOTIFY_TO || (await getSettings()).contact.email;
    if (!EMAIL_RE.test(to)) return false;
    await sendMail({ to, ...buildInquiryEmail(q, siteUrl()) });
    return true;
  } catch (e) {
    console.error("[notify] inquiry e-mail failed:", (e as Error).message);
    return false;
  }
}
