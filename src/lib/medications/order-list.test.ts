import { describe, expect, it } from "vitest";

import {
  buildOrderText,
  defaultOrderSelection,
  formatOrderLine,
  ORDER_PACKS_MAX,
  ORDER_PACKS_MIN,
  orderCandidates,
  tickedOrderIds,
} from "@/lib/medications/order-list";
import { computeStock, groupByUrgency, type StockItem } from "@/lib/medications/stock";

const NOV_5 = "2026-11-05";

type Item = StockItem & { packageSize: number };

function item(
  id: string,
  pillsCounted: number,
  { pausedOn = null, packageSize = 28 }: { pausedOn?: string | null; packageSize?: number } = {},
): Item {
  return {
    id,
    name: id,
    packageSize,
    stock: computeStock({ pillsCounted, countedOn: NOV_5, dailyDose: 1, pausedOn }, NOV_5),
  };
}

const RAN_OUT = item("Ranout", 0.5); // not enough for a dose
const RED = item("Red", 10); // 10 days
const YELLOW = item("Yellow", 20); // 20 days
const GREEN = item("Green", 100); // 100 days
const PAUSED = item("Paused", 2, { pausedOn: NOV_5 });

const GROUPS = groupByUrgency([GREEN, PAUSED, YELLOW, RED, RAN_OUT]);

describe("orderCandidates", () => {
  it("lists red (ran-out first), yellow, green, then paused", () => {
    expect(orderCandidates(GROUPS).map((c) => c.id)).toEqual([
      "Ranout",
      "Red",
      "Yellow",
      "Green",
      "Paused",
    ]);
  });
});

describe("defaultOrderSelection", () => {
  it("ticks red and ran-out medications only", () => {
    expect(defaultOrderSelection(GROUPS)).toEqual(["Ranout", "Red"]);
  });

  it("ticks nothing when no medication is red", () => {
    expect(defaultOrderSelection(groupByUrgency([YELLOW, GREEN, PAUSED]))).toEqual([]);
  });
});

describe("formatOrderLine", () => {
  it("uses 'pack' for one pack", () => {
    expect(formatOrderLine("Aspirin", 1, 28)).toBe("- Aspirin — 1 pack (28 tabl.)");
  });

  it("uses 'packs' for more than one", () => {
    expect(formatOrderLine("Aspirin", 2, 28)).toBe("- Aspirin — 2 packs (56 tabl.)");
  });

  it("formats a half-tablet total with formatTablets", () => {
    expect(formatOrderLine("Aspirin", 3, 14.5)).toBe("- Aspirin — 3 packs (43.5 tabl.)");
  });
});

describe("buildOrderText", () => {
  const candidates = orderCandidates(GROUPS);

  it("gives an empty string for an empty selection", () => {
    expect(buildOrderText(candidates, new Map())).toBe("");
  });

  it("follows candidate order whatever order the items were ticked in", () => {
    const selection = new Map([
      ["Green", 1],
      ["Red", 2],
      ["Ranout", 1],
    ]);
    expect(buildOrderText(candidates, selection)).toBe(
      ["- Ranout — 1 pack (28 tabl.)", "- Red — 2 packs (56 tabl.)", "- Green — 1 pack (28 tabl.)"].join(
        "\n",
      ),
    );
  });

  it("clamps pack counts to 1–9", () => {
    expect(ORDER_PACKS_MIN).toBe(1);
    expect(ORDER_PACKS_MAX).toBe(9);
    const selection = new Map([
      ["Red", 0],
      ["Yellow", 12],
    ]);
    expect(buildOrderText(candidates, selection)).toBe(
      "- Red — 1 pack (28 tabl.)\n- Yellow — 9 packs (252 tabl.)",
    );
  });
});

describe("tickedOrderIds", () => {
  it("ticks red and ran-out medications when the user has made no choice", () => {
    expect([...tickedOrderIds(GROUPS, {})]).toEqual(["Ranout", "Red"]);
  });

  it("keeps the user's own ticks and unticks, in candidate order", () => {
    const ticks = { Red: false, Paused: true, Yellow: true };
    expect([...tickedOrderIds(GROUPS, ticks)]).toEqual(["Ranout", "Yellow", "Paused"]);
  });

  it("ignores choices for medications the profile no longer has", () => {
    expect([...tickedOrderIds(GROUPS, { Gone: true })]).toEqual(["Ranout", "Red"]);
  });
});
