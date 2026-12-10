/**
 * English dictionary: the source of truth for every user-facing text. `pl.ts` is typed as
 * `Messages`, so a key missing there fails type-checking. Groups are added per area.
 */
export const en = {
  common: {
    appName: "Out of Pills",
  },
};

export type Messages = typeof en;
