import { describe, expect, it } from "vitest";

import { formatNumber, intlTag, plural } from "@/lib/i18n/format";

const DAYS = { one: "dzień", few: "dni", many: "dni", other: "dnia" };
const PACKS = { one: "opakowanie", few: "opakowania", many: "opakowań", other: "opakowania" };

describe("plural", () => {
  it("picks the Polish one/few/many/other forms", () => {
    expect(plural("pl", 1, PACKS)).toBe("opakowanie");
    expect(plural("pl", 2, PACKS)).toBe("opakowania");
    expect(plural("pl", 5, PACKS)).toBe("opakowań");
    expect(plural("pl", 12, PACKS)).toBe("opakowań");
    expect(plural("pl", 22, PACKS)).toBe("opakowania");
    expect(plural("pl", 1.5, DAYS)).toBe("dnia");
  });

  it("falls back to other when a Polish form is left out", () => {
    expect(plural("pl", 5, { one: "x", other: "y" })).toBe("y");
  });

  it("uses one/other in English", () => {
    const forms = { one: "day", other: "days" };
    expect(plural("en", 1, forms)).toBe("day");
    expect(plural("en", 2, forms)).toBe("days");
    expect(plural("en", 0, forms)).toBe("days");
  });
});

describe("formatNumber", () => {
  it("uses the locale's decimal separator", () => {
    expect(formatNumber("en", 1.5)).toBe("1.5");
    expect(formatNumber("pl", 1.5)).toBe("1,5");
  });

  it("matches String() for whole and large numbers (no grouping)", () => {
    expect(formatNumber("en", 28)).toBe("28");
    expect(formatNumber("en", 12345)).toBe("12345");
    expect(formatNumber("pl", 12345)).toBe("12345");
  });
});

describe("intlTag", () => {
  it("maps each locale to its Intl tag", () => {
    expect(intlTag("en")).toBe("en-GB");
    expect(intlTag("pl")).toBe("pl-PL");
  });
});
