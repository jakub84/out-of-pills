import { describe, expect, it } from "vitest";

import { negotiateLocale } from "@/lib/i18n/negotiate";

describe("negotiateLocale", () => {
  it("picks Polish when it is the preferred language", () => {
    expect(negotiateLocale("pl-PL,pl;q=0.9,en-US;q=0.8,en;q=0.7")).toBe("pl");
    expect(negotiateLocale("pl")).toBe("pl");
  });

  it("picks English when English outweighs Polish", () => {
    expect(negotiateLocale("en-US,pl;q=0.5")).toBe("en");
    expect(negotiateLocale("pl;q=0.5,en;q=0.9")).toBe("en");
  });

  it("picks Polish when it is the highest-weighted supported language", () => {
    expect(negotiateLocale("de-DE,de;q=0.9,pl;q=0.8,en;q=0.5")).toBe("pl");
  });

  it("keeps header order on equal weights", () => {
    expect(negotiateLocale("en,pl")).toBe("en");
    expect(negotiateLocale("pl,en")).toBe("pl");
  });

  it("ignores case and spaces", () => {
    expect(negotiateLocale(" PL-pl ; q=1 , en ; q=0.4")).toBe("pl");
  });

  it("falls back to English for missing, empty, unsupported or garbage headers", () => {
    expect(negotiateLocale(null)).toBe("en");
    expect(negotiateLocale("")).toBe("en");
    expect(negotiateLocale("*")).toBe("en");
    expect(negotiateLocale("de-DE,fr;q=0.8")).toBe("en");
    expect(negotiateLocale(";;,,q=abc")).toBe("en");
  });

  it("never picks a language with q=0 or a malformed weight", () => {
    expect(negotiateLocale("pl;q=0")).toBe("en");
    expect(negotiateLocale("pl;q=abc")).toBe("en");
    expect(negotiateLocale("pl;q=2")).toBe("en");
  });
});
