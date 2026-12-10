import { describe, expect, it } from "vitest";

import {
  loadOrderChoices,
  ORDER_LIST_STORAGE_KEY,
  saveOrderChoices,
  type OrderListStorage,
} from "@/lib/medications/order-list-storage";

function fakeStorage(initial: Record<string, string> = {}): OrderListStorage & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

const blocked: OrderListStorage = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

describe("order list choices in sessionStorage", () => {
  it("starts with no choices", () => {
    expect(loadOrderChoices(() => fakeStorage(), "mom")).toEqual({ ticks: {}, packs: {} });
  });

  it("reads back what was saved, per profile", () => {
    const storage = fakeStorage();
    saveOrderChoices(() => storage, "mom", { ticks: { a: true, b: false }, packs: { a: 3 } });
    saveOrderChoices(() => storage, "dad", { ticks: { c: true }, packs: {} });
    expect(loadOrderChoices(() => storage, "mom")).toEqual({ ticks: { a: true, b: false }, packs: { a: 3 } });
    expect(loadOrderChoices(() => storage, "dad")).toEqual({ ticks: { c: true }, packs: {} });
  });

  it("drops malformed entries and clamps pack counts to 1–9", () => {
    const storage = fakeStorage({
      [ORDER_LIST_STORAGE_KEY]: JSON.stringify({
        mom: { ticks: { a: true, b: "yes" }, packs: { a: 12, b: 0, c: "2", d: 2.5 } },
      }),
    });
    expect(loadOrderChoices(() => storage, "mom")).toEqual({ ticks: { a: true }, packs: { a: 9, b: 1 } });
  });

  it("falls back to no choices on unparsable or blocked storage", () => {
    const broken = fakeStorage({ [ORDER_LIST_STORAGE_KEY]: "{not json" });
    expect(loadOrderChoices(() => broken, "mom")).toEqual({ ticks: {}, packs: {} });
    expect(loadOrderChoices(() => blocked, "mom")).toEqual({ ticks: {}, packs: {} });
    expect(() => saveOrderChoices(() => blocked, "mom", { ticks: {}, packs: {} })).not.toThrow();
  });

  it("falls back to no choices when even reading sessionStorage throws", () => {
    const unavailable = () => {
      throw new Error("SecurityError");
    };
    expect(loadOrderChoices(unavailable, "mom")).toEqual({ ticks: {}, packs: {} });
    expect(() => saveOrderChoices(unavailable, "mom", { ticks: {}, packs: {} })).not.toThrow();
  });
});
