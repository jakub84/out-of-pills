import { describe, expect, it } from "vitest";

import {
  AVATARS_BY_KIND,
  isAvatarForKind,
  isProfileAvatar,
  validateDisplayName,
  PROFILE_AVATARS,
  PROFILE_KINDS,
  validateProfileFields,
} from "@/lib/profiles/validation";

describe("AVATARS_BY_KIND", () => {
  it("lists each kind's avatars in display order", () => {
    expect(AVATARS_BY_KIND).toEqual({
      me: ["woman", "man"],
      parent: ["mom", "dad", "grandma", "grandpa"],
      child: ["son", "daughter"],
      other: ["woman", "man", "grandma", "grandpa", "cat", "dog"],
    });
  });

  it("uses every catalogue avatar at least once", () => {
    const used = new Set(PROFILE_KINDS.flatMap((kind) => [...AVATARS_BY_KIND[kind]]));
    expect([...used].sort()).toEqual([...PROFILE_AVATARS].sort());
  });
});

describe("isProfileAvatar", () => {
  it("accepts every catalogue avatar", () => {
    for (const avatar of PROFILE_AVATARS) {
      expect(isProfileAvatar(avatar)).toBe(true);
    }
  });

  it("rejects unknown values and the empty string", () => {
    expect(isProfileAvatar("robot")).toBe(false);
    expect(isProfileAvatar("Mom")).toBe(false);
    expect(isProfileAvatar("")).toBe(false);
  });
});

describe("isAvatarForKind", () => {
  it("accepts every avatar listed for a kind", () => {
    for (const kind of PROFILE_KINDS) {
      for (const avatar of AVATARS_BY_KIND[kind]) {
        expect(isAvatarForKind(kind, avatar)).toBe(true);
      }
    }
  });

  it("rejects every catalogue avatar not listed for a kind", () => {
    for (const kind of PROFILE_KINDS) {
      const allowed: readonly string[] = AVATARS_BY_KIND[kind];
      for (const avatar of PROFILE_AVATARS.filter((value) => !allowed.includes(value))) {
        expect(isAvatarForKind(kind, avatar)).toBe(false);
      }
    }
  });

  it("rejects an unknown value and the empty string for every kind", () => {
    for (const kind of PROFILE_KINDS) {
      expect(isAvatarForKind(kind, "robot")).toBe(false);
      expect(isAvatarForKind(kind, "")).toBe(false);
    }
  });
});

describe("validateProfileFields", () => {
  const valid = { name: "Mom", kind: "parent", avatarColor: "rose", avatar: "grandma" };

  it("accepts a valid set of fields", () => {
    expect(validateProfileFields(valid, "en")).toEqual({});
  });

  it("accepts an empty avatar as no avatar", () => {
    expect(validateProfileFields({ ...valid, avatar: "" }, "en")).toEqual({});
  });

  it("rejects an empty or too long name", () => {
    expect(validateProfileFields({ ...valid, name: "   " }, "en")).toEqual({
      name: "Enter a profile name",
    });
    expect(validateProfileFields({ ...valid, name: "a".repeat(41) }, "en")).toEqual({
      name: "Use at most 40 characters",
    });
  });

  it("rejects an unknown kind without checking the avatar against it", () => {
    expect(validateProfileFields({ ...valid, kind: "pet" }, "en")).toEqual({
      kind: "Choose whose medications these are",
    });
  });

  it("rejects an unknown avatar colour", () => {
    expect(validateProfileFields({ ...valid, avatarColor: "red" }, "en")).toEqual({
      avatarColor: "Choose an avatar colour",
    });
  });

  it("rejects an avatar not allowed for the kind, or unknown", () => {
    expect(validateProfileFields({ ...valid, avatar: "son" }, "en")).toEqual({
      avatar: "Choose an avatar from the list",
    });
    expect(validateProfileFields({ ...valid, avatar: "robot" }, "en")).toEqual({
      avatar: "Choose an avatar from the list",
    });
  });
});

describe("validation in Polish", () => {
  const valid = { name: "Mama", kind: "parent", avatarColor: "rose", avatar: "mom" };

  it("asks for the names in Polish", () => {
    expect(validateDisplayName("", "pl")).toBe("Wpisz swoje imię");
    expect(validateDisplayName("a".repeat(41), "pl")).toBe("Użyj najwyżej 40 znaków");
    expect(validateProfileFields({ ...valid, name: "" }, "pl")).toEqual({ name: "Wpisz nazwę profilu" });
  });

  it("explains the choices in Polish", () => {
    expect(validateProfileFields({ ...valid, kind: "pet", avatarColor: "red" }, "pl")).toEqual({
      kind: "Wybierz, czyje to leki",
      avatarColor: "Wybierz kolor awatara",
    });
    expect(validateProfileFields({ ...valid, avatar: "son" }, "pl")).toEqual({
      avatar: "Wybierz awatar z listy",
    });
  });
});

describe("validateDisplayName", () => {
  it("requires 1 to 40 characters", () => {
    expect(validateDisplayName("Alex", "en")).toBeUndefined();
    expect(validateDisplayName("  ", "en")).toBe("Enter your first name");
    expect(validateDisplayName("a".repeat(41), "en")).toBe("Use at most 40 characters");
  });
});
