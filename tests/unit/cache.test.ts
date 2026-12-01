import { describe, it, expect } from "vitest";
import { reviveDates } from "@/lib/cache";

describe("cached query results", () => {
  it("turns *At ISO strings back into Dates and leaves other strings alone", () => {
    const r = reviveDates(JSON.parse(JSON.stringify([{ title: "2026-12-01T10:00:00.000Z", publishedAt: new Date("2026-12-01T10:00:00Z"), images: [{ createdAt: new Date(0) }], price: "1200" }])));
    expect(r[0].publishedAt).toBeInstanceOf(Date);
    expect(r[0].images[0].createdAt).toBeInstanceOf(Date);
    expect(r[0].title).toBe("2026-12-01T10:00:00.000Z");
    expect(r[0].price).toBe("1200");
  });
});
