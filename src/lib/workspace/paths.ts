/** Where a workspace lives: the signed-in app at the root, the demo under `/demo`. */
export type WorkspaceBasePath = "" | "/demo";

export type WorkspacePaths = {
  /** The profile screen; without `?profile=` it shows the oldest profile. */
  home: string;
  profile: (id: string) => string;
  newProfile: string;
  editProfile: (id: string) => string;
  settings: string;
  /** The profile id in `<base>/profiles/<id>/edit`, or `null` for any other path. */
  editedProfileId: (pathname: string) => string | null;
};

/** In-app hrefs for one base path, so the app and the demo share their navigation code. */
export function workspacePaths(basePath: WorkspaceBasePath): WorkspacePaths {
  const home = basePath || "/";
  const editPrefix = `${basePath}/profiles/`;

  return {
    home,
    profile: (id) => `${home}?profile=${encodeURIComponent(id)}`,
    newProfile: `${basePath}/profiles/new`,
    editProfile: (id) => `${basePath}/profiles/${encodeURIComponent(id)}/edit`,
    settings: `${basePath}/settings`,
    editedProfileId: (pathname) => {
      if (!pathname.startsWith(editPrefix) || !pathname.endsWith("/edit")) return null;
      const segment = pathname.slice(editPrefix.length, -"/edit".length);
      if (!segment || segment.includes("/")) return null;
      try {
        return decodeURIComponent(segment);
      } catch {
        // A malformed escape is not an id.
        return null;
      }
    },
  };
}
