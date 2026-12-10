import type { Locale } from "@/lib/i18n/locales";
import { seedDemoState } from "./sample-data";
import { DEMO_STATE_VERSION, type DemoState } from "./state";

export const DEMO_STORAGE_KEY = "out-of-pills-demo";

/** The part of `sessionStorage` the demo uses; passed in so tests can use a fake. */
export type DemoStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isDemoState(value: unknown): value is DemoState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Record<string, unknown>;
  return (
    state.version === DEMO_STATE_VERSION &&
    typeof state.caregiverName === "string" &&
    Array.isArray(state.profiles) &&
    Array.isArray(state.medications)
  );
}

/**
 * The demo stored in this tab, or fresh sample data counted on `today` and named in `locale`
 * when nothing valid is stored (missing, unparsable, another version) or the storage is blocked.
 * A stored demo keeps its names whatever the language now is.
 */
export function loadDemoState(storage: DemoStorage, today: string, locale: Locale): DemoState {
  try {
    const stored = storage.getItem(DEMO_STORAGE_KEY);
    if (stored !== null) {
      const parsed: unknown = JSON.parse(stored);
      if (isDemoState(parsed)) return parsed;
    }
  } catch {
    // Unparsable data or blocked storage: start from the sample data.
  }
  return seedDemoState(today, locale);
}

/** Keeps the demo for this tab; a blocked or full storage only loses edits on reload. */
export function saveDemoState(storage: DemoStorage, state: DemoState): void {
  try {
    storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The demo keeps working in memory.
  }
}

/** Forgets the demo, so the next load starts from fresh sample data. */
export function clearDemoState(storage: DemoStorage): void {
  try {
    storage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Nothing stored that could be read back either.
  }
}
