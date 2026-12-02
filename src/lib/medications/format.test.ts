import { describe, expect, it } from "vitest";

import { formatDosage } from "@/lib/medications/format";

describe("formatDosage", () => {
  it("describes a daily dose", () => {
    expect(formatDosage(2, { kind: "daily" })).toBe("2 tabl. daily");
    expect(formatDosage(1.5, { kind: "daily" })).toBe("1.5 tabl. daily");
  });

  it("describes an every-N-days dose", () => {
    expect(formatDosage(1, { kind: "interval", everyDays: 3, anchor: "2026-11-25" })).toBe(
      "1 tabl. every 3 days",
    );
    expect(formatDosage(0.5, { kind: "interval", everyDays: 14, anchor: "2026-11-25" })).toBe(
      "0.5 tabl. every 14 days",
    );
  });

  it("lists chosen weekdays Monday first", () => {
    // Mon = 1, Thu = 8.
    expect(formatDosage(1, { kind: "weekdays", days: 9 })).toBe("1 tabl. on Mon, Thu");
    // Sun = 64, Wed = 4, Mon = 1: Sunday comes last.
    expect(formatDosage(2, { kind: "weekdays", days: 69 })).toBe("2 tabl. on Mon, Wed, Sun");
    expect(formatDosage(1, { kind: "weekdays", days: 32 })).toBe("1 tabl. on Sat");
  });

  it("describes all seven weekdays as daily", () => {
    expect(formatDosage(1, { kind: "weekdays", days: 127 })).toBe("1 tabl. daily");
  });
});
