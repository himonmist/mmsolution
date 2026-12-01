import { describe, it, expect, beforeEach, vi } from "vitest";

const sent: { to: string; subject: string; text: string; html?: string; replyTo?: string }[] = [];
vi.mock("@/lib/mailer", () => ({
  sendMail: vi.fn(async (m: (typeof sent)[number]) => { sent.push(m); }),
}));

import { prisma } from "@/lib/db";
import { submitInquiry } from "@/lib/services/inquiries";
import { notifyNewInquiry, buildInquiryEmail } from "@/lib/services/notify";
import { resetDb } from "./helpers";

beforeEach(async () => { await resetDb(); sent.length = 0; delete process.env.INQUIRY_NOTIFY_TO; });

describe("inquiry e-mail notification", () => {
  it("sends the inquiry to the company e-mail with reply-to set to the customer", async () => {
    const c = await prisma.category.create({ data: { name: "Laptops", slug: "laptops" } });
    const p = await prisma.product.create({ data: { name: "HP ProBook", slug: "hp-probook", categoryId: c.id, isPublished: true } });
    const r = await submitInquiry({ type: "PRODUCT", name: "Rahim Uddin", company: "Acme Ltd", email: "rahim@example.com", phone: "01711000000", productId: p.id, quantity: 20, message: "Need a quote for 20 units." }, { ip: "1.1.1.1" });
    expect(r.ok && r.id).toBeTruthy();
    await notifyNewInquiry(r.ok ? r.id! : "");
    expect(sent).toHaveLength(1);
    const m = sent[0];
    expect(m.to).toBe("info@mmbsbd.com");
    expect(m.replyTo).toBe("rahim@example.com");
    expect(m.subject).toContain("Product inquiry");
    expect(m.subject).toContain("HP ProBook");
    expect(m.text).toContain("Rahim Uddin");
    expect(m.text).toContain("Acme Ltd");
    expect(m.text).toContain("01711000000");
    expect(m.text).toContain("Quantity: 20");
    expect(m.text).toContain("Need a quote for 20 units.");
    expect(m.text).toMatch(/\/admin\/inquiries\//);
  });

  it("uses the e-mail saved in Site settings and allows an override", async () => {
    await prisma.siteSetting.create({ data: { key: "contact", value: { email: "sales@mmbsbd.com" } } });
    const r = await submitInquiry({ type: "GENERAL", name: "Karim", email: "k@example.com", message: "Hello there team" }, { ip: "2.2.2.2" });
    await notifyNewInquiry(r.ok ? r.id! : "");
    expect(sent[0].to).toBe("sales@mmbsbd.com");
    process.env.INQUIRY_NOTIFY_TO = "ops@mmbsbd.com";
    await notifyNewInquiry(r.ok ? r.id! : "");
    expect(sent[1].to).toBe("ops@mmbsbd.com");
  });

  it("escapes HTML and blocks header injection", () => {
    const m = buildInquiryEmail({
      id: "x", type: "GENERAL", name: "Evil\r\nBcc: victim@example.com", company: null, email: "e@example.com", phone: null,
      productName: null, quantity: null, subject: "<b>hi</b>", message: "<script>alert(1)</script>", meta: null, createdAt: new Date(),
    }, "https://site.test");
    expect(m.subject).not.toMatch(/[\r\n]/);
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("&lt;script&gt;");
  });

  it("never throws if the mail server fails (inquiry is already saved)", async () => {
    const mailer = await import("@/lib/mailer");
    vi.mocked(mailer.sendMail).mockRejectedValueOnce(new Error("SMTP down"));
    const r = await submitInquiry({ type: "GENERAL", name: "Karim", email: "k@example.com", message: "Hello there team" }, { ip: "3.3.3.3" });
    await expect(notifyNewInquiry(r.ok ? r.id! : "")).resolves.toBe(false);
    expect(await prisma.inquiry.count()).toBe(1);
  });
});
