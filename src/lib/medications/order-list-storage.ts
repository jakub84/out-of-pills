// The order list's ticks and pack counts, kept per profile for this browser tab only
// (`sessionStorage`, never Supabase), so reopening the list keeps the user's choices.

import { clampPacks } from "./order-list";

export const ORDER_LIST_STORAGE_KEY = "out-of-pills-order-list";

/**
 * Returns the part of `sessionStorage` the list uses; a getter, because reading
 * `window.sessionStorage` itself throws when the browser blocks storage. Tests pass a fake.
 */
export type OrderListStorage = Pick<Storage, "getItem" | "setItem">;
export type GetOrderListStorage = () => OrderListStorage;

/** The user's own choices: `ticks` id → ticked (absent = the red default), `packs` id → count. */
export type OrderChoices = {
  ticks: Record<string, boolean>;
  packs: Record<string, number>;
};

type StoredChoices = Record<string, OrderChoices>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toChoices(value: unknown): OrderChoices {
  const choices: OrderChoices = { ticks: {}, packs: {} };
  if (!isRecord(value)) return choices;
  if (isRecord(value.ticks)) {
    for (const [id, ticked] of Object.entries(value.ticks)) {
      if (typeof ticked === "boolean") choices.ticks[id] = ticked;
    }
  }
  if (isRecord(value.packs)) {
    for (const [id, packs] of Object.entries(value.packs)) {
      if (Number.isInteger(packs)) choices.packs[id] = clampPacks(packs as number);
    }
  }
  return choices;
}

function readAll(storage: GetOrderListStorage): StoredChoices {
  try {
    const stored = storage().getItem(ORDER_LIST_STORAGE_KEY);
    if (stored === null) return {};
    const parsed: unknown = JSON.parse(stored);
    return isRecord(parsed) ? (parsed as StoredChoices) : {};
  } catch {
    // Unparsable data or blocked storage: no choices.
    return {};
  }
}

/** The profile's choices stored in this tab; none when missing, malformed or blocked. */
export function loadOrderChoices(storage: GetOrderListStorage, profileId: string): OrderChoices {
  return toChoices(readAll(storage)[profileId]);
}

/** Keeps the profile's choices for this tab; a blocked or full storage only forgets them. */
export function saveOrderChoices(
  storage: GetOrderListStorage,
  profileId: string,
  choices: OrderChoices,
): void {
  try {
    storage().setItem(
      ORDER_LIST_STORAGE_KEY,
      JSON.stringify({ ...readAll(storage), [profileId]: choices }),
    );
  } catch {
    // The list keeps working for this opening.
  }
}
