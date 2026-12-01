import { test, expect } from "@playwright/test";
import { SMTPServer } from "smtp-server";
import { simpleParser, type ParsedMail } from "mailparser";

// A local SMTP sink so we can prove the production build e-mails inquiries.
let server: SMTPServer;
const inbox: ParsedMail[] = [];

test.beforeAll(async () => {
  server = new SMTPServer({
    secure: false, disabledCommands: ["STARTTLS"], authOptional: true,
    onAuth: (_a, _s, cb) => cb(null, { user: "test" }),
    onData: (stream, _s, cb) => { simpleParser(stream).then((m) => { inbox.push(m); cb(); }).catch(cb); },
  });
  await new Promise<void>((r) => server.listen(2525, "127.0.0.1", r));
});
test.afterAll(() => new Promise<void>((r) => server.close(() => r())));

test("submitting a product inquiry e-mails info@mmbsbd.com", async ({ page }) => {
  await page.goto("/products/canon-npg-88-toner");
  await page.getByRole("button", { name: "Request Product Inquiry" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Full name").fill("Email Test Buyer");
  await dlg.getByLabel("Company / Organization").fill("Test Corp");
  await dlg.getByLabel("Email").fill("buyer.email@example.com");
  await dlg.getByLabel("Required quantity").fill("4");
  await dlg.getByLabel(/^Message/).fill("Please quote 4 sets of NPG-88 toner.");
  await dlg.getByRole("button", { name: "Submit inquiry" }).click();
  await expect(dlg).toContainText("we've received your inquiry");

  await expect.poll(() => inbox.length, { timeout: 15_000 }).toBeGreaterThan(0);
  const m = inbox.at(-1)!;
  expect(m.to && "text" in m.to ? m.to.text : "").toContain("info@mmbsbd.com");
  expect(m.replyTo?.text).toContain("buyer.email@example.com");
  expect(m.subject).toContain("Product inquiry");
  expect(m.subject).toContain("Canon NPG-88 Toner");
  expect(m.text).toContain("Email Test Buyer");
  expect(m.text).toContain("Test Corp");
  expect(m.text).toContain("Quantity: 4");
  expect(m.text).toContain("Please quote 4 sets of NPG-88 toner.");
  expect(m.html || "").toContain("Open in CMS");
});
