"use client";

import { Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { FORM_DIALOG_CONTENT_CLASS } from "@/components/dialogs/form-dialog";
import { useI18n } from "@/components/i18n/i18n-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { orderListCopiedMessage } from "@/lib/feedback/messages";
import type { Locale } from "@/lib/i18n/locales";
import {
  ORDER_PACKS_MAX,
  ORDER_PACKS_MIN,
  buildOrderText,
  clampPacks,
  orderCandidates,
  tickedOrderIds,
} from "@/lib/medications/order-list";
import {
  loadOrderChoices,
  saveOrderChoices,
  type OrderChoices,
} from "@/lib/medications/order-list-storage";
import { cn } from "@/lib/utils";
import type { UrgencyGroups } from "./medication-overview";
import { urgencyBgClass } from "./urgency";

type OrderListDialogProps = { profileId: string; profileName: string; groups: UrgencyGroups };

/** Text field height in lines: grows with the list, then scrolls. */
const TEXT_MIN_ROWS = 3;
const TEXT_MAX_ROWS = 8;

function textFor(groups: UrgencyGroups, choices: OrderChoices, locale: Locale): string {
  const ticked = tickedOrderIds(groups, choices.ticks);
  const selection = new Map(
    [...ticked].map((id) => [id, choices.packs[id] ?? ORDER_PACKS_MIN] as const),
  );
  return buildOrderText(orderCandidates(groups), selection, locale);
}

/**
 * "Order list" button and dialog: tick medications, set pack counts, edit the text and copy
 * it. Ticks and pack counts are kept per profile for this tab (`sessionStorage`, never the
 * database); no actions, so the app and the demo share it.
 */
export function OrderListDialog({ profileId, profileName, groups }: OrderListDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="lg">
          Order list
        </Button>
      </DialogTrigger>
      <DialogContent className={FORM_DIALOG_CONTENT_CLASS}>
        {/* Content unmounts when closed: every opening reloads the stored choices. */}
        <OrderListBody profileId={profileId} profileName={profileName} groups={groups} />
      </DialogContent>
    </Dialog>
  );
}

function OrderListBody({
  profileId,
  profileName,
  groups,
}: OrderListDialogProps) {
  const { locale } = useI18n();
  const candidates = orderCandidates(groups);
  // Mounted only after the user opens the dialog, so this never runs on the server.
  const [choices, setChoices] = useState<OrderChoices>(() =>
    loadOrderChoices(() => window.sessionStorage, profileId),
  );
  // Editable; regenerated from the ticks whenever a tick or a pack count changes.
  const [text, setText] = useState(() => textFor(groups, choices, locale));
  const [copyFailed, setCopyFailed] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const ticked = tickedOrderIds(groups, choices.ticks);
  const packsOf = (id: string) => choices.packs[id] ?? ORDER_PACKS_MIN;

  function update(next: OrderChoices) {
    setChoices(next);
    saveOrderChoices(() => window.sessionStorage, profileId, next);
    setText(textFor(groups, next, locale));
    setCopyFailed(false);
  }

  function toggle(id: string, checked: boolean) {
    update({ ...choices, ticks: { ...choices.ticks, [id]: checked } });
  }

  function changePacks(id: string, delta: number) {
    update({ ...choices, packs: { ...choices.packs, [id]: clampPacks(packsOf(id) + delta) } });
  }

  async function copy() {
    try {
      // Missing outside secure contexts (plain HTTP): handled like a refused write.
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
    } catch {
      // Leave the list selected so the device's own copy command works.
      setCopyFailed(true);
      textRef.current?.focus();
      textRef.current?.select();
      // iOS Safari ignores select() on a textarea; an explicit range works everywhere.
      textRef.current?.setSelectionRange(0, text.length);
      return;
    }
    toast.success(orderListCopiedMessage(locale));
  }

  const lineCount = text === "" ? 0 : text.split("\n").length;

  return (
    <div className="flex flex-col gap-5">
      <DialogHeader className="gap-1.5 pr-8">
        <DialogTitle className="font-heading text-2xl font-normal">Order list</DialogTitle>
        <DialogDescription className="break-words text-brand-subtle">
          Choose what to order for {profileName}. Medications running out are ticked unless you
          untick them.
        </DialogDescription>
      </DialogHeader>

      <ul className="flex flex-col divide-y rounded-xl border bg-card">
        {candidates.map((item) => {
          const checked = ticked.has(item.id);
          const count = packsOf(item.id);
          const checkboxId = `order-${item.id}`;
          return (
            <li key={item.id} className="flex items-center gap-3 px-4 py-3">
              <Checkbox
                id={checkboxId}
                checked={checked}
                onCheckedChange={(value) => toggle(item.id, value === true)}
              />
              <Label
                htmlFor={checkboxId}
                className="min-w-0 flex-1 gap-2 leading-snug font-normal text-foreground"
              >
                <span
                  aria-hidden
                  className={cn("size-2.5 shrink-0 rounded-full", urgencyBgClass[item.stock.urgency])}
                />
                <span className="min-w-0 break-words">{item.name}</span>
              </Label>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Fewer packs of ${item.name}`}
                  disabled={!checked || count <= ORDER_PACKS_MIN}
                  onClick={() => changePacks(item.id, -1)}
                >
                  <Minus aria-hidden />
                </Button>
                <span
                  aria-live="polite"
                  className={cn(
                    "w-4 text-center text-sm font-medium tabular-nums",
                    !checked && "text-muted-foreground",
                  )}
                >
                  {count}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={`More packs of ${item.name}`}
                  disabled={!checked || count >= ORDER_PACKS_MAX}
                  onClick={() => changePacks(item.id, 1)}
                >
                  <Plus aria-hidden />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-2">
        <Label htmlFor="order-list-text">Text to copy</Label>
        <textarea
          id="order-list-text"
          ref={textRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setCopyFailed(false);
          }}
          placeholder="Tick a medication to add it to the list, or type here."
          rows={Math.min(TEXT_MAX_ROWS, Math.max(TEXT_MIN_ROWS, lineCount))}
          className="w-full resize-y rounded-xl border bg-card px-4 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <p className="text-xs text-muted-foreground">
          You can edit the text. Changing a tick or a pack count writes the list again.
        </p>
      </div>

      {copyFailed ? (
        <Alert>
          <AlertDescription>
            Couldn&apos;t copy automatically. The list is selected — copy it with your
            device&apos;s copy command.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap gap-3 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={text.trim() === ""}
          onClick={copy}
          className="flex-1 sm:flex-none"
        >
          Copy
        </Button>
        <DialogClose asChild>
          <Button type="button" size="lg" className="flex-1 sm:flex-none">
            Close
          </Button>
        </DialogClose>
      </div>
    </div>
  );
}
