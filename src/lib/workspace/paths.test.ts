import { describe, expect, it } from "vitest";

import { workspacePaths } from "@/lib/workspace/paths";

describe("workspacePaths", () => {
  it("builds the signed-in app's hrefs at the root", () => {
    const paths = workspacePaths("");
    expect(paths.home).toBe("/");
    expect(paths.profile("abc")).toBe("/?profile=abc");
    expect(paths.newProfile).toBe("/profiles/new");
    expect(paths.editProfile("abc")).toBe("/profiles/abc/edit");
    expect(paths.settings).toBe("/settings");
  });

  it("builds the demo's hrefs under /demo", () => {
    const paths = workspacePaths("/demo");
    expect(paths.home).toBe("/demo");
    expect(paths.profile("abc")).toBe("/demo?profile=abc");
    expect(paths.newProfile).toBe("/demo/profiles/new");
    expect(paths.editProfile("abc")).toBe("/demo/profiles/abc/edit");
    expect(paths.settings).toBe("/demo/settings");
  });

  it("encodes ids", () => {
    const paths = workspacePaths("/demo");
    expect(paths.profile("a b/c")).toBe("/demo?profile=a%20b%2Fc");
    expect(paths.editProfile("a b/c")).toBe("/demo/profiles/a%20b%2Fc/edit");
  });

  it("reads the id of an edit page and decodes it", () => {
    expect(workspacePaths("").editedProfileId("/profiles/abc/edit")).toBe("abc");
    expect(workspacePaths("").editedProfileId("/profiles/a%20b%2Fc/edit")).toBe("a b/c");
    expect(workspacePaths("/demo").editedProfileId("/demo/profiles/abc/edit")).toBe("abc");
  });

  it("returns null for any other path", () => {
    const app = workspacePaths("");
    for (const pathname of [
      "/",
      "/profiles/new",
      "/profiles//edit",
      "/profiles/a/b/edit",
      "/profiles/abc/edit/",
      "/profiles/abc",
      "/demo/profiles/abc/edit",
      "/profiles/%E0%A4%A/edit",
    ]) {
      expect(app.editedProfileId(pathname)).toBeNull();
    }
    const demo = workspacePaths("/demo");
    expect(demo.editedProfileId("/profiles/abc/edit")).toBeNull();
    expect(demo.editedProfileId("/demo")).toBeNull();
  });
});
