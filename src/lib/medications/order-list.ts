// Order list: which medications the list offers, which are ticked by default
// and how each copied line reads, in the page's language. Built from the
// `groupByUrgency` groups.

import { getMessages } from "@/lib/i18n";
import { plural } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";
import { formatTablets } from "./format";
import type { StockItem } from "./stock";

export const ORDER_PACKS_MIN = 1;
export const ORDER_PACKS_MAX = 9;

type OrderItem = StockItem & { packageSize: number };

type OrderGroups<T extends OrderItem> = { red: T[]; yellow: T[]; green: T[]; paused: T[] };

/** Every medication, red (ran-out first) → yellow → green → paused, each group in its order. */
export function orderCandidates<T extends OrderItem>(groups: OrderGroups<T>): T[] {
  return [...groups.red, ...groups.yellow, ...groups.green, ...groups.paused];
}

/** Ids ticked when the list opens: red and ran-out medications only. */
export function defaultOrderSelection<T extends OrderItem>(groups: OrderGroups<T>): string[] {
  return groups.red.map((item) => item.id);
}

/**
 * Ids ticked on the list, in candidate order: the user's own choice where there is one
 * (`ticks`: id → ticked), otherwise ticked only when red or ran-out. Choices for ids the
 * profile no longer has are ignored.
 */
export function tickedOrderIds<T extends OrderItem>(
  groups: OrderGroups<T>,
  ticks: Readonly<Record<string, boolean>>,
): Set<string> {
  const red = new Set(defaultOrderSelection(groups));
  return new Set(
    orderCandidates(groups)
      .filter((item) => ticks[item.id] ?? red.has(item.id))
      .map((item) => item.id),
  );
}

/** A pack count limited to ORDER_PACKS_MIN–ORDER_PACKS_MAX. */
export function clampPacks(packs: number): number {
  return Math.min(ORDER_PACKS_MAX, Math.max(ORDER_PACKS_MIN, packs));
}

/**
 * "- Aspirin — 1 pack (28 tabl.)" / "- Aspirin — 2 packs (56 tabl.)";
 * Polish "- Aspirin — 1 opakowanie (28 tabl.)" / "2 opakowania" / "5 opakowań".
 */
export function formatOrderLine(
  name: string,
  packs: number,
  packageSize: number,
  locale: Locale,
): string {
  const t = getMessages(locale);
  const unit = plural(locale, packs, t.orderList.packs);
  const tablets = t.format.tablets(formatTablets(packs * packageSize, locale));
  return `- ${name} — ${packs} ${unit} (${tablets})`;
}

/**
 * One line per selected candidate, in candidate order, joined with "\n" (no
 * heading, no trailing newline); "" when nothing is selected. `selection` maps
 * id → pack count, clamped to ORDER_PACKS_MIN–ORDER_PACKS_MAX.
 */
export function buildOrderText<T extends OrderItem>(
  candidates: readonly T[],
  selection: ReadonlyMap<string, number>,
  locale: Locale,
): string {
  const lines: string[] = [];
  for (const candidate of candidates) {
    const packs = selection.get(candidate.id);
    if (packs === undefined) continue;
    lines.push(formatOrderLine(candidate.name, clampPacks(packs), candidate.packageSize, locale));
  }
  return lines.join("\n");
}
