import { describe, expect, it } from "vitest";

import {
  dateTileParts,
  formatDays,
  formatDosage,
  formatFullDate,
  formatLongDate,
  formatShortDate,
  formatTablets,
  weekdayShortNames,
} from "@/lib/medications/format";

describe("formatDosage", () => {
  it("describes a daily dose", () => {
    expect(formatDosage(2, { kind: "daily" }, "en")).toBe("2 tabl. daily");
    expect(formatDosage(1.5, { kind: "daily" }, "en")).toBe("1.5 tabl. daily");
  });

  it("describes an every-N-days dose", () => {
    expect(formatDosage(1, { kind: "interval", everyDays: 3, anchor: "2026-11-25" }, "en")).toBe(
      "1 tabl. every 3 days",
    );
    expect(formatDosage(0.5, { kind: "interval", everyDays: 14, anchor: "2026-11-25" }, "en")).toBe(
      "0.5 tabl. every 14 days",
    );
  });

  it("lists chosen weekdays Monday first", () => {
    // Mon = 1, Thu = 8.
    expect(formatDosage(1, { kind: "weekdays", days: 9 }, "en")).toBe("1 tabl. on Mon, Thu");
    // Sun = 64, Wed = 4, Mon = 1: Sunday comes last.
    expect(formatDosage(2, { kind: "weekdays", days: 69 }, "en")).toBe("2 tabl. on Mon, Wed, Sun");
    expect(formatDosage(1, { kind: "weekdays", days: 32 }, "en")).toBe("1 tabl. on Sat");
  });

  it("describes all seven weekdays as daily", () => {
    expect(formatDosage(1, { kind: "weekdays", days: 127 }, "en")).toBe("1 tabl. daily");
  });

  it("describes each schedule in Polish, with a decimal comma", () => {
    expect(formatDosage(2, { kind: "daily" }, "pl")).toBe("2 tabl. dziennie");
    expect(formatDosage(1.5, { kind: "daily" }, "pl")).toBe("1,5 tabl. dziennie");
    expect(formatDosage(1, { kind: "interval", everyDays: 3, anchor: "2026-11-25" }, "pl")).toBe(
      "1 tabl. co 3 dni",
    );
    expect(formatDosage(0.5, { kind: "interval", everyDays: 14, anchor: "2026-11-25" }, "pl")).toBe(
      "0,5 tabl. co 14 dni",
    );
    expect(formatDosage(2, { kind: "weekdays", days: 69 }, "pl")).toBe("2 tabl. w pn, śr, niedz");
    expect(formatDosage(1, { kind: "weekdays", days: 127 }, "pl")).toBe("1 tabl. dziennie");
  });
});

describe("dates", () => {
  // Friday, 13 November 2026.
  const NOV_13 = "2026-11-13";

  it("keeps the English part order", () => {
    expect(formatShortDate(NOV_13, "en")).toBe("Fri 13 Nov");
    expect(formatLongDate(NOV_13, "en")).toBe("Fri, 13 November");
    expect(formatFullDate(NOV_13, "en")).toBe("Friday, 13 November");
    expect(dateTileParts(NOV_13, "en")).toEqual({ weekday: "Friday", dayMonth: "13.11" });
  });

  it("formats Polish dates with genitive months", () => {
    expect(formatShortDate(NOV_13, "pl")).toBe("pt. 13 lis");
    expect(formatLongDate(NOV_13, "pl")).toBe("pt., 13 listopada");
    expect(formatFullDate(NOV_13, "pl")).toBe("piątek, 13 listopada");
    expect(dateTileParts(NOV_13, "pl")).toEqual({ weekday: "piątek", dayMonth: "13.11" });
  });

  it("formats dates across months in both languages", () => {
    expect(formatShortDate("2027-03-05", "en")).toBe("Fri 5 Mar");
    expect(formatShortDate("2027-03-05", "pl")).toBe("pt. 5 mar");
    expect(formatLongDate("2026-12-05", "pl")).toBe("sob., 5 grudnia");
    expect(dateTileParts("2027-03-05", "pl")).toEqual({ weekday: "piątek", dayMonth: "5.03" });
  });
});

describe("formatTablets", () => {
  it("uses the locale's decimal separator", () => {
    expect(formatTablets(18, "en")).toBe("18");
    expect(formatTablets(1.5, "en")).toBe("1.5");
    expect(formatTablets(9999, "en")).toBe("9999");
    expect(formatTablets(1.5, "pl")).toBe("1,5");
    expect(formatTablets(9999, "pl")).toBe("9999");
  });
});

describe("weekdayShortNames", () => {
  it("lists the weekdays Monday first", () => {
    expect(weekdayShortNames("en")).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(weekdayShortNames("pl")).toEqual(["pn", "wt", "śr", "czw", "pt", "sob", "niedz"]);
  });
});

describe("formatDays", () => {
  it("uses day / days in English", () => {
    expect(formatDays(1, "en")).toBe("1 day");
    expect(formatDays(2, "en")).toBe("2 days");
    expect(formatDays(9, "en")).toBe("9 days");
  });

  it("uses the Polish plural forms", () => {
    expect(formatDays(1, "pl")).toBe("1 dzień");
    expect(formatDays(2, "pl")).toBe("2 dni");
    expect(formatDays(5, "pl")).toBe("5 dni");
    expect(formatDays(12, "pl")).toBe("12 dni");
    expect(formatDays(22, "pl")).toBe("22 dni");
  });
});
