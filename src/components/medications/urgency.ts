import {
  AlarmClockCheck,
  CirclePause,
  ClockAlert,
  MessageCircleWarning,
  type LucideIcon,
} from "lucide-react";

import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import type { Urgency } from "@/lib/medications/stock";

/** Background of the urgency dot / bar fill (tokens from `globals.css`). */
export const urgencyBgClass: Record<Urgency, string> = {
  "ran-out": "bg-urgency-red",
  red: "bg-urgency-red",
  yellow: "bg-urgency-yellow",
  green: "bg-urgency-green",
  paused: "bg-muted-foreground",
};

/** Text in the urgency colour (days-left number, group headers). */
export const urgencyTextClass: Record<Urgency, string> = {
  "ran-out": "text-urgency-red",
  red: "text-urgency-red",
  yellow: "text-urgency-yellow",
  green: "text-urgency-green",
  paused: "text-muted-foreground",
};

/** Light urgency background with a matching soft border (e.g. the "After adding" preview). */
export const urgencyTintClass: Record<Urgency, string> = {
  "ran-out": "border-urgency-red/40 bg-urgency-red-tint",
  red: "border-urgency-red/40 bg-urgency-red-tint",
  yellow: "border-urgency-yellow/40 bg-urgency-yellow-tint",
  green: "border-urgency-green/40 bg-urgency-green-tint",
  paused: "border-border bg-muted",
};

/** Short label of the urgency group (PRD FR-015 thresholds): "14 days or less", … */
export function urgencyLabel(locale: Locale, urgency: Urgency): string {
  return getMessages(locale).urgency.label[urgency];
}

export type UrgencyGroup = "red" | "yellow" | "green";

/** The run-out tile's label below 420px, where three tiles share one row: "≤ 14 days", … */
export function urgencyShortLabel(locale: Locale, group: UrgencyGroup): string {
  return getMessages(locale).urgency.shortLabel[group];
}

/** Groups of cards on the overview: the run-out groups, then paused medications. */
export type CardGroup = UrgencyGroup | "paused";

/** A group's look; its label comes from `urgencyLabel(locale, key)`. */
type GroupStyle<K extends CardGroup> = {
  key: K;
  Icon: LucideIcon;
  textClass: string;
};

/** The run-out groups in display order (tiles and grouped cards, mock 176:226). */
export const URGENCY_GROUPS: (GroupStyle<UrgencyGroup> & { borderClass: string })[] = [
  {
    key: "red",
    Icon: MessageCircleWarning,
    textClass: urgencyTextClass.red,
    borderClass: "border-urgency-red",
  },
  {
    key: "yellow",
    Icon: ClockAlert,
    textClass: urgencyTextClass.yellow,
    borderClass: "border-urgency-yellow",
  },
  {
    key: "green",
    Icon: AlarmClockCheck,
    textClass: urgencyTextClass.green,
    borderClass: "border-urgency-green",
  },
];

/** Card groups in display order: the run-out groups, then paused (which has no run-out tile). */
export const CARD_GROUPS: GroupStyle<CardGroup>[] = [
  ...URGENCY_GROUPS,
  {
    key: "paused",
    Icon: CirclePause,
    textClass: urgencyTextClass.paused,
  },
];
