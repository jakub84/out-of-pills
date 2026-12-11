import { describe, expect, it } from "vitest";

import {
  CHANGE_NOTICE_KEY,
  noteLanguageChange,
  takeLanguageChange,
  type ChangeNoticeStorage,
} from "@/lib/i18n/change-notice";

function fakeStorage(initial: Record<string, string> = {}): ChangeNoticeStorage & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

const blocked: ChangeNoticeStorage = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

describe("language change notice", () => {
  it("hands the noted language back once", () => {
    const storage = fakeStorage();
    noteLanguageChange(() => storage, "pl");
    expect(takeLanguageChange(() => storage)).toBe("pl");
    expect(takeLanguageChange(() => storage)).toBeNull();
  });

  it("returns null when nothing was noted", () => {
    expect(takeLanguageChange(() => fakeStorage())).toBeNull();
  });

  it("drops a value that isn't a supported language", () => {
    const storage = fakeStorage({ [CHANGE_NOTICE_KEY]: "de" });
    expect(takeLanguageChange(() => storage)).toBeNull();
    expect(storage.data[CHANGE_NOTICE_KEY]).toBeUndefined();
  });

  it("doesn't throw when storage is blocked", () => {
    expect(() => noteLanguageChange(() => blocked, "pl")).not.toThrow();
    expect(takeLanguageChange(() => blocked)).toBeNull();
    const throwing = () => {
      throw new Error("no storage");
    };
    expect(() => noteLanguageChange(throwing, "en")).not.toThrow();
    expect(takeLanguageChange(throwing)).toBeNull();
  });
});
