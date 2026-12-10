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
    expect(loadDemoState(fakeStorage(), DEC_9, "en")).toEqual(seedDemoState(DEC_9, "en"));
  });

  it.each([
    ["unparsable data", "{not json"],
    ["another version", JSON.stringify({ ...seedDemoState(DEC_9, "en"), version: 2 })],
    ["a wrong shape", JSON.stringify({ version: 1, profiles: "x" })],
  ])("seeds fresh sample data for %s", (_label, stored) => {
    const storage = fakeStorage({ [DEMO_STORAGE_KEY]: stored });
    expect(loadDemoState(storage, DEC_9, "en")).toEqual(seedDemoState(DEC_9, "en"));
  });

  it("returns what was saved, so edits survive a reload", () => {
    const storage = fakeStorage();
    const edited = { ...seedDemoState(DEC_9, "en"), caregiverName: "Sam" };
    saveDemoState(storage, edited);
    expect(loadDemoState(storage, "2026-12-10", "en")).toEqual(edited);
  });

  it("seeds in the page's language when nothing is stored", () => {
    expect(loadDemoState(fakeStorage(), DEC_9, "pl")).toEqual(seedDemoState(DEC_9, "pl"));
  });

  it("keeps a stored demo's names when the language changes", () => {
    const storage = fakeStorage();
    const english = seedDemoState(DEC_9, "en");
    saveDemoState(storage, english);
    expect(loadDemoState(storage, DEC_9, "pl")).toEqual(english);
  });

  it("starts fresh after the demo is cleared", () => {
    const storage = fakeStorage();
    saveDemoState(storage, { ...seedDemoState(DEC_9, "en"), caregiverName: "Sam" });
    clearDemoState(storage);
    expect(storage.data.size).toBe(0);
    expect(loadDemoState(storage, DEC_9, "en")).toEqual(seedDemoState(DEC_9, "en"));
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
    expect(loadDemoState(blocked, DEC_9, "en")).toEqual(seedDemoState(DEC_9, "en"));
    expect(() => saveDemoState(blocked, seedDemoState(DEC_9, "en"))).not.toThrow();
    expect(() => clearDemoState(blocked)).not.toThrow();
  });
});
