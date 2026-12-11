"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { useI18n } from "@/components/i18n/i18n-provider";
import { useNavigationPending } from "@/components/navigation/navigation-pending";
import { PageLoader } from "@/components/navigation/page-loader";
import { WorkspaceProvider, type WorkspaceActions } from "@/components/workspace/workspace-provider";
import * as mutations from "@/lib/demo/mutations";
import type { DemoMutation } from "@/lib/demo/mutations";
import { seedDemoState } from "@/lib/demo/sample-data";
import type { DemoState } from "@/lib/demo/state";
import { clearDemoState, loadDemoState, saveDemoState } from "@/lib/demo/storage";
import { demoResetMessage } from "@/lib/feedback/messages";
import { writeLocaleCookie } from "@/lib/i18n/cookie";
import type { LanguageResult, Locale } from "@/lib/i18n/locales";
import { todayInWarsaw } from "@/lib/medications/stock";

type Demo = {
  state: DemoState;
  /** Today in Warsaw from this browser's clock: demo data is not real, so it needs no server date. */
  today: string;
  /** Brings the sample data back. */
  reset: () => void;
  /** Forgets the demo and opens sign-up. */
  exit: () => void;
};

type DemoControls = Pick<Demo, "reset" | "exit">;

/** `loaded` is null until the tab's demo is read from `sessionStorage`. */
type DemoContextValue = DemoControls & { loaded: Pick<Demo, "state" | "today"> | null };

const DemoContext = createContext<DemoContextValue | null>(null);

/** The tab's demo in memory; `null` until loaded from `sessionStorage` after mount. */
type DemoStore = {
  get: () => DemoState | null;
  set: (next: DemoState) => void;
  subscribe: (listener: () => void) => () => void;
};

function createDemoStore(): DemoStore {
  let state: DemoState | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (next) => {
      state = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** The server render cannot see `sessionStorage`: it, and hydration, show the loader. */
const notLoadedOnServer = () => null;

/**
 * The demo's language switch: only this browser's cookie changes. The language is not part of
 * the demo store, and nothing reaches Supabase.
 */
async function demoSetLanguage(locale: Locale): Promise<LanguageResult> {
  writeLocaleCookie(locale);
  return { status: "success" };
}

/**
 * The demo mutations as workspace actions. Each runs against the latest state, so quick
 * submits never start from the same one, and saves the result for the tab. Errors are in
 * `locale`, the page's language.
 */
function demoActions(store: DemoStore, locale: Locale): WorkspaceActions {
  function action<Result>(mutation: DemoMutation<Result>) {
    return async (_prevState: Result, formData: FormData): Promise<Result> => {
      const current = store.get();
      if (!current) throw new Error("The demo has not loaded yet.");
      const { state: next, result } = mutation(current, formData, todayInWarsaw(), locale);
      if (next !== current) {
        saveDemoState(window.sessionStorage, next);
        store.set(next);
      }
      return result;
    };
  }

  return {
    addMedication: action(mutations.addMedication),
    addPackage: action(mutations.addPackage),
    correctPillCount: action(mutations.correctPillCount),
    editMedication: action(mutations.editMedication),
    pauseMedication: action(mutations.pauseMedication),
    resumeMedication: action(mutations.resumeMedication),
    removeMedication: action(mutations.removeMedication),
    createProfile: action(mutations.createProfile),
    updateProfile: action(mutations.updateProfile),
    deleteProfile: action(mutations.deleteProfile),
    setLanguage: demoSetLanguage,
  };
}

/**
 * The demo's store: loads the tab's demo from `sessionStorage` after mount, saves every change,
 * and provides the demo mutations as the workspace actions under `/demo`. Nothing here reaches
 * Supabase. The children always render, so the server prerenders every demo segment; parts
 * that need the data wait inside `DemoReady` (a loader until loaded, so server and client
 * HTML match).
 */
export function DemoProvider({ children }: { children: ReactNode }) {
  const { navigate } = useNavigationPending();
  // Fixed for the provider's life: a language change reloads the page, and the `[locale]`
  // root layout remounts with the new one.
  const { locale } = useI18n();
  const [store] = useState(createDemoStore);
  // Created once: the workspace context is memoised on it.
  const [actions] = useState(() => demoActions(store, locale));
  const state = useSyncExternalStore(store.subscribe, store.get, notLoadedOnServer);

  // Runs again when a hidden page is shown, so a demo cleared meanwhile starts fresh. Only a
  // fresh seed takes the page's language; a stored demo keeps its names.
  useEffect(() => {
    store.set(loadDemoState(window.sessionStorage, todayInWarsaw(), locale));
  }, [store, locale]);

  const reset = useCallback(() => {
    clearDemoState(window.sessionStorage);
    store.set(seedDemoState(todayInWarsaw(), locale));
    toast.success(demoResetMessage(locale));
  }, [store, locale]);

  const exit = useCallback(() => {
    clearDemoState(window.sessionStorage);
    navigate("/sign-up");
  }, [navigate]);

  // Today is read only once loaded: the server render never reaches the browser clock.
  const loaded = state ? { state, today: todayInWarsaw() } : null;

  return (
    <DemoContext value={{ loaded, reset, exit }}>
      <WorkspaceProvider basePath="/demo" actions={actions}>
        {children}
      </WorkspaceProvider>
    </DemoContext>
  );
}

function useDemoContext(): DemoContextValue {
  const demo = use(DemoContext);
  if (!demo) throw new Error("Demo hooks must be used inside a DemoProvider");
  return demo;
}

/** Renders `children` once the demo has loaded, `fallback` (the page loader) until then. */
export function DemoReady({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { locale } = useI18n();
  if (useDemoContext().loaded) return children;
  return fallback === undefined ? <PageLoader locale={locale} /> : fallback;
}

/** Reset demo and Create account; available before the demo has loaded. */
export function useDemoControls(): DemoControls {
  const { reset, exit } = useDemoContext();
  return { reset, exit };
}

/** The loaded demo; render the caller inside `DemoReady`. */
export function useDemo(): Demo {
  const { loaded, reset, exit } = useDemoContext();
  if (!loaded) throw new Error("useDemo must be used inside DemoReady");
  return { ...loaded, reset, exit };
}
