"use client";

import { createContext, use, useMemo, type ReactNode } from "react";

import type { LanguageResult, Locale } from "@/lib/i18n/locales";
import type { MedicationFormState, StockFormState } from "@/lib/medications/form-state";
import type { ProfileFormState } from "@/lib/profiles/form-state";
import { workspacePaths, type WorkspaceBasePath, type WorkspacePaths } from "@/lib/workspace/paths";

type FormAction<State> = (prevState: State, formData: FormData) => Promise<State>;

/**
 * The data-changing actions behind the shared dialogs and forms. The signed-in layout passes the
 * server actions; this module imports none, so the demo can plug in its own.
 */
export type WorkspaceActions = {
  addMedication: FormAction<MedicationFormState>;
  addPackage: FormAction<StockFormState>;
  correctPillCount: FormAction<StockFormState>;
  editMedication: FormAction<MedicationFormState>;
  pauseMedication: FormAction<StockFormState>;
  resumeMedication: FormAction<StockFormState>;
  removeMedication: FormAction<StockFormState>;
  createProfile: FormAction<ProfileFormState>;
  updateProfile: FormAction<ProfileFormState>;
  deleteProfile: FormAction<ProfileFormState>;
  /** Saves a language choice; the caller then reloads the page in that language. */
  setLanguage: (locale: Locale) => Promise<LanguageResult>;
};

type Workspace = { paths: WorkspacePaths; actions: WorkspaceActions };

const WorkspaceContext = createContext<Workspace | null>(null);

// Onboarding renders the profile form outside any workspace: it belongs to the signed-in app.
const SIGNED_IN_PATHS = workspacePaths("");

export function WorkspaceProvider({
  basePath,
  actions,
  children,
}: {
  basePath: WorkspaceBasePath;
  actions: WorkspaceActions;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({ paths: workspacePaths(basePath), actions }),
    [basePath, actions],
  );
  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}

/** In-app hrefs for the current workspace; the signed-in app's without a provider. */
export function useWorkspacePaths(): WorkspacePaths {
  return use(WorkspaceContext)?.paths ?? SIGNED_IN_PATHS;
}

/** The current workspace's actions; render the caller inside a `WorkspaceProvider`. */
export function useWorkspaceActions(): WorkspaceActions {
  const workspace = use(WorkspaceContext);
  if (!workspace) throw new Error("useWorkspaceActions must be used inside a WorkspaceProvider");
  return workspace.actions;
}
