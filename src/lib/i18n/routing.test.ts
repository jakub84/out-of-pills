import { describe, expect, it } from "vitest";

import {
  hasLocalePrefix,
  isLocalizedPath,
  localizedPathname,
  resolveRequestLocale,
} from "@/lib/i18n/routing";

describe("resolveRequestLocale", () => {
  it("keeps a valid cookie, whatever the browser prefers", () => {
    expect(resolveRequestLocale("en", "pl-PL,pl;q=0.9")).toEqual({ locale: "en", setCookie: false });
    expect(resolveRequestLocale("pl", "en-US")).toEqual({ locale: "pl", setCookie: false });
  });

  it("negotiates and asks to set the cookie when it is missing", () => {
    expect(resolveRequestLocale(undefined, "pl-PL,pl;q=0.9")).toEqual({ locale: "pl", setCookie: true });
    expect(resolveRequestLocale(undefined, null)).toEqual({ locale: "en", setCookie: true });
  });

  it("replaces an invalid cookie", () => {
    expect(resolveRequestLocale("de", "pl")).toEqual({ locale: "pl", setCookie: true });
    expect(resolveRequestLocale("", "en")).toEqual({ locale: "en", setCookie: true });
  });
});

describe("hasLocalePrefix", () => {
  it("spots a path that already starts with a locale segment", () => {
    expect(hasLocalePrefix("/en")).toBe(true);
    expect(hasLocalePrefix("/pl/")).toBe(true);
    expect(hasLocalePrefix("/pl/demo")).toBe(true);
  });

  it("leaves other paths alone", () => {
    expect(hasLocalePrefix("/")).toBe(false);
    expect(hasLocalePrefix("/english")).toBe(false);
    expect(hasLocalePrefix("/plans")).toBe(false);
    expect(hasLocalePrefix("/demo/pl")).toBe(false);
  });
});

describe("isLocalizedPath", () => {
  it("accepts app pages", () => {
    expect(isLocalizedPath("/")).toBe(true);
    expect(isLocalizedPath("/sign-in")).toBe(true);
    expect(isLocalizedPath("/profiles/0b5c-42/edit")).toBe(true);
    expect(isLocalizedPath("/demo/profiles/new")).toBe(true);
    expect(isLocalizedPath("/authors")).toBe(true);
  });

  it("skips the auth route handlers", () => {
    expect(isLocalizedPath("/auth")).toBe(false);
    expect(isLocalizedPath("/auth/confirm")).toBe(false);
    expect(isLocalizedPath("/auth/sign-out")).toBe(false);
  });

  it("skips Next.js internals and files", () => {
    expect(isLocalizedPath("/_next/webpack-hmr")).toBe(false);
    expect(isLocalizedPath("/__nextjs_original-stack-frames")).toBe(false);
    expect(isLocalizedPath("/favicon.ico")).toBe(false);
    expect(isLocalizedPath("/robots.txt")).toBe(false);
    expect(isLocalizedPath("/brand/logo.svg")).toBe(false);
  });
});

describe("localizedPathname", () => {
  it("prefixes the path with the locale segment", () => {
    expect(localizedPathname("en", "/")).toBe("/en");
    expect(localizedPathname("pl", "/")).toBe("/pl");
    expect(localizedPathname("pl", "/demo/profiles/new")).toBe("/pl/demo/profiles/new");
    expect(localizedPathname("en", "/onboarding/name")).toBe("/en/onboarding/name");
  });
});
