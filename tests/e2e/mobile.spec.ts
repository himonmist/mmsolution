import { test, expect } from "@playwright/test";

test("mobile navigation and no horizontal scroll", async ({ page }) => {
  await page.goto("/products");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();
});

test("back-to-top button works on mobile and stays clear of the contact buttons", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, 3000));
  const btn = page.locator("button[aria-label=\"Back to top\"]");
  await expect(btn).toHaveCSS("opacity", "1");
  const b = (await btn.boundingBox())!, wa = (await page.getByLabel("Chat on WhatsApp").boundingBox())!;
  expect(b.width).toBeGreaterThanOrEqual(44);
  expect(b.y + b.height).toBeLessThanOrEqual(wa.y);
  await btn.tap();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
});
