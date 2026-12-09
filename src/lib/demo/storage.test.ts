import { describe, expect, it } from "vitest";

import { seedDemoState } from "@/lib/demo/sample-data";
import {
  DEMO_STORAGE_KEY,
  clearDemoState,
  loadDemoState,
  saveDemoState,
  type DemoStorage,
} from "@/lib/demo/storage";

const DEC_9 = "2026-12-09";

function fakeStorage(initial: Record<string, string> = {}): DemoStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe("loadDemoState", () => {
  it("seeds fresh sample data when nothing is stored", () => {
    expect(loadDemoState(fakeStorage(), DEC_9)).toEqual(seedDemoState(DEC_9));
  });

  it.each([
    ["unparsable data", "{not json"],
    ["another version", JSON.stringify({ ...seedDemoState(DEC_9), version: 2 })],
    ["a wrong shape", JSON.stringify({ version: 1, profiles: "x" })],
  ])("seeds fresh sample data for %s", (_label, stored) => {
    const storage = fakeStorage({ [DEMO_STORAGE_KEY]: stored });
    expect(loadDemoState(storage, DEC_9)).toEqual(seedDemoState(DEC_9));
  });

  it("returns what was saved, so edits survive a reload", () => {
    const storage = fakeStorage();
    const edited = { ...seedDemoState(DEC_9), caregiverName: "Sam" };
    saveDemoState(storage, edited);
    expect(loadDemoState(storage, "2026-12-10")).toEqual(edited);
  });

  it("starts fresh after the demo is cleared", () => {
    const storage = fakeStorage();
    saveDemoState(storage, { ...seedDemoState(DEC_9), caregiverName: "Sam" });
    clearDemoState(storage);
    expect(storage.data.size).toBe(0);
    expect(loadDemoState(storage, DEC_9)).toEqual(seedDemoState(DEC_9));
  });

  it("falls back to sample data when the storage is unavailable", () => {
    const blocked: DemoStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(loadDemoState(blocked, DEC_9)).toEqual(seedDemoState(DEC_9));
    expect(() => saveDemoState(blocked, seedDemoState(DEC_9))).not.toThrow();
    expect(() => clearDemoState(blocked)).not.toThrow();
  });
});
