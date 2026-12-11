"use client";

import { ArrowLeft, Baby, Check, Heart, Plus, User, Users, type LucideIcon } from "lucide-react";
import { useActionState, useId, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { useI18n } from "@/components/i18n/i18n-provider";
import {
  PendingLink,
  useNavigationPending,
  useSavedFormReset,
} from "@/components/navigation/navigation-pending";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { useWorkspacePaths } from "@/components/workspace/workspace-provider";
import { readField } from "@/lib/auth/validation";
import { profileCreatedMessage, profileUpdatedMessage } from "@/lib/feedback/messages";
import { runSaveAction } from "@/lib/feedback/run-save-action";
import type { Messages } from "@/lib/i18n";
import { initialProfileFormState, type ProfileFormState } from "@/lib/profiles/form-state";
import {
  AVATAR_COLORS,
  AVATARS_BY_KIND,
  initialOf,
  isAvatarColor,
  isAvatarForKind,
  isProfileKind,
  type AvatarColor,
  type ProfileAvatar as ProfileAvatarId,
  type ProfileKind,
} from "@/lib/profiles/validation";
import { cn } from "@/lib/utils";
import { avatarBgClass } from "./avatar-colors";
import { ProfileAvatar } from "./profile-avatar";

type ProfileFormAction = (
  prevState: ProfileFormState,
  formData: FormData,
) => Promise<ProfileFormState>;

type ProfileFormProps = {
  /** The caregiver's first name: the first name chip for "For me". */
  displayName: string;
  action: ProfileFormAction;
  /** Where the secondary button leads; omitted → no secondary button. */
  backHref?: string;
  /** The secondary button's label; "Back" in the page's language when omitted. */
  backLabel?: string;
  /**
   * Submit button label. Creating appends the typed name, e.g. `Create profile "Mom"`;
   * editing shows it as is, e.g. "Save changes".
   */
  submitLabel: string;
  /** Onboarding header: rendered above a live "Profile: <typed name>" heading. */
  liveHeading?: { eyebrow: ReactNode; intro: ReactNode };
  /** Edit mode: the stored profile the form starts from; its id is posted as `profileId`. */
  initial?: {
    profileId: string;
    name: string;
    kind: ProfileKind;
    avatarColor: AvatarColor;
    avatar: ProfileAvatarId | null;
  };
};

/** Profile types in display order; label and hint come from `profiles.form.kinds`. */
const KIND_OPTIONS: { value: ProfileKind; icon: LucideIcon }[] = [
  { value: "me", icon: User },
  { value: "parent", icon: Users },
  { value: "child", icon: Baby },
  { value: "other", icon: Heart },
];

/** Radio value of the "No avatar" option; it is posted as an empty `avatar`. */
const NO_AVATAR = "none";

function avatarOptions(kind: ProfileKind, t: Messages["profiles"]) {
  const avatars: readonly ProfileAvatarId[] = AVATARS_BY_KIND[kind];
  return [
    { value: NO_AVATAR, avatar: null, label: t.form.noAvatar },
    ...avatars.map((avatar) => ({ value: avatar, avatar, label: t.avatars[avatar] })),
  ];
}

function nameChips(
  kind: ProfileKind,
  displayName: string,
  chips: Messages["profiles"]["form"]["nameChips"],
): string[] {
  switch (kind) {
    case "me":
      return displayName ? [displayName, chips.me] : [chips.me];
    case "parent":
      return [chips.mom, chips.dad];
    case "child":
      return [chips.son, chips.daughter];
    case "other":
      return [chips.partner];
  }
}

/** Profile form that confirms a saved profile, opens it, and starts empty on the next visit. */
export function ProfileForm(props: ProfileFormProps) {
  const { formKey, markSaved } = useSavedFormReset();

  return <ProfileFormFields key={formKey} {...props} onSaved={markSaved} />;
}

/** Profile type, name (with suggestion chips), avatar colour and optional avatar; posts `name`, `kind`, `avatarColor`, `avatar`. */
function ProfileFormFields({
  displayName,
  action,
  backHref,
  backLabel,
  submitLabel,
  liveHeading,
  initial: stored,
  onSaved,
}: ProfileFormProps & { onSaved: () => void }) {
  const editing = stored !== undefined;
  const { navigate } = useNavigationPending();
  const { locale, t: messages } = useI18n();
  const t = messages.profiles;
  const paths = useWorkspacePaths();
  const [state, formAction, isPending] = useActionState(
    async (prev: ProfileFormState, formData: FormData) => {
      // A failed request leaves the form as it is: every field lives in the state below.
      const result = await runSaveAction(
        () => action(prev, formData),
        initialProfileFormState,
        locale,
      );
      if (result.status === "success") {
        onSaved();
        const savedName = readField(formData, "name");
        toast.success(
          editing ? profileUpdatedMessage(locale, savedName) : profileCreatedMessage(locale, savedName),
        );
        navigate(result.profileId ? paths.profile(result.profileId) : paths.home);
      }
      return result;
    },
    initialProfileFormState,
  );
  // Stays on after a success, so a second click during navigation can't create a duplicate.
  const isSubmitting = isPending || state.status === "success";
  // Editing starts from the stored profile; creating from these defaults.
  const [kind, setKind] = useState<ProfileKind>(stored?.kind ?? "me");
  // Creating starts empty: the user types a name or picks a chip.
  const [name, setName] = useState(stored?.name ?? "");
  const [avatarColor, setAvatarColor] = useState<AvatarColor>(stored?.avatarColor ?? "mint");
  const [avatar, setAvatar] = useState<ProfileAvatarId | null>(stored?.avatar ?? null);

  const ids = useId();
  const kindHeadingId = `${ids}-kind`;
  const nameId = `${ids}-name`;
  const nameHintId = `${ids}-name-hint`;
  const nameErrorId = `${ids}-name-error`;
  const colorLabelId = `${ids}-color`;
  const avatarLabelId = `${ids}-avatar`;
  const avatarErrorId = `${ids}-avatar-error`;

  const trimmedName = name.trim();
  const initial = initialOf(name);
  const nameError = state.fieldErrors?.name;
  const avatarError = state.fieldErrors?.avatar;

  return (
    <form action={formAction} className="flex flex-col gap-12">
      {stored ? <input type="hidden" name="profileId" value={stored.profileId} /> : null}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="avatarColor" value={avatarColor} />
      <input type="hidden" name="avatar" value={avatar ?? ""} />

      {liveHeading ? (
        <div className="flex flex-col gap-3">
          <p className="font-heading text-2xl font-light text-brand-ink">{liveHeading.eyebrow}</p>
          <h1 className="font-heading text-4xl font-normal break-words text-foreground sm:text-[54px]">
            {t.label} <span className="text-primary">{trimmedName || "…"}</span>
          </h1>
          <p className="max-w-[526px] text-base leading-6 text-brand-subtle">
            {liveHeading.intro}
          </p>
        </div>
      ) : null}

      <section className="flex flex-col gap-5">
        <h2 id={kindHeadingId} className="font-heading text-2xl font-normal text-foreground sm:text-[32px]">
          {t.form.kindHeading}
        </h2>
        <RadioGroup
          aria-labelledby={kindHeadingId}
          value={kind}
          onValueChange={(value) => {
            if (!isProfileKind(value)) return;
            setKind(value);
            // Avatars differ per type: never keep a choice the new type's grid may not show.
            setAvatar(null);
          }}
          className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
        >
          {KIND_OPTIONS.map((option) => {
            const selected = option.value === kind;
            const Icon = option.icon;
            const itemId = `${ids}-kind-${option.value}`;
            const text = t.form.kinds[option.value];
            return (
              <Label
                key={option.value}
                htmlFor={itemId}
                className={cn(
                  "flex min-h-[130px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border bg-card px-2 py-5 text-center transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  selected
                    ? "border-primary bg-primary-tint shadow-[inset_0_0_0_1px_var(--primary)]"
                    : "border-border hover:bg-muted",
                )}
              >
                <RadioGroupItem id={itemId} value={option.value} className="sr-only" />
                <Icon aria-hidden className={cn("size-6", selected ? "text-primary" : "text-foreground")} />
                <span className="text-[15px] font-semibold text-foreground">{text.label}</span>
                <span className="text-[13px] leading-5 font-normal text-muted-foreground">
                  {text.hint}
                </span>
              </Label>
            );
          })}
        </RadioGroup>
        {state.fieldErrors?.kind ? (
          <p className="text-sm text-destructive">{state.fieldErrors.kind}</p>
        ) : null}
      </section>

      <div className="flex flex-col gap-12">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={nameId} className="font-light">
            {t.form.nameLabel}
          </Label>
          <Input
            id={nameId}
            name="name"
            autoComplete="off"
            aria-required
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? `${nameErrorId} ${nameHintId}` : nameHintId}
            className="sm:max-w-[367px]"
          />
          {nameError ? (
            <p id={nameErrorId} className="text-sm text-destructive">
              {nameError}
            </p>
          ) : null}
          <div role="group" aria-label={t.form.nameSuggestions} className="flex flex-wrap gap-2">
            {nameChips(kind, displayName, t.form.nameChips).map((chip) => {
              const selected = trimmedName === chip;
              return (
                <Button
                  key={chip}
                  type="button"
                  variant="outline"
                  aria-pressed={selected}
                  onClick={() => setName(chip)}
                  className={cn(
                    "h-auto max-w-full rounded-full px-3.5 py-2 text-[13px] font-semibold",
                    selected
                      ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                      : "bg-card text-foreground",
                  )}
                >
                  <span className="truncate">{chip}</span>
                </Button>
              );
            })}
          </div>
          <p id={nameHintId} className="text-[13px] text-brand-subtle">
            {t.form.nameHint}
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <Label id={colorLabelId} asChild className="font-light">
            <span>{t.form.avatarColor}</span>
          </Label>
          <RadioGroup
            aria-labelledby={colorLabelId}
            value={avatarColor}
            onValueChange={(value) => {
              if (isAvatarColor(value)) setAvatarColor(value);
            }}
            className="flex flex-wrap gap-4"
          >
            {AVATAR_COLORS.map((color) => {
              const selected = color === avatarColor;
              const itemId = `${ids}-color-${color}`;
              return (
                <Label
                  key={color}
                  htmlFor={itemId}
                  className={cn(
                    "relative flex size-16 cursor-pointer items-center justify-center rounded-full text-2xl font-semibold text-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-[7px] has-focus-visible:outline-foreground",
                    avatarBgClass[color],
                    selected
                      ? "ring-[3px] ring-primary ring-offset-2 ring-offset-card"
                      : "border border-border",
                  )}
                >
                  {/* Invisible but focusable; the label itself is the visible swatch. */}
                  <RadioGroupItem
                    id={itemId}
                    value={color}
                    aria-label={t.avatarColors[color]}
                    className="absolute inset-0 size-full border-0 opacity-0"
                  />
                  <span aria-hidden>{selected ? initial : null}</span>
                </Label>
              );
            })}
          </RadioGroup>
          {state.fieldErrors?.avatarColor ? (
            <p className="text-sm text-destructive">{state.fieldErrors.avatarColor}</p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <Label id={avatarLabelId} asChild className="font-light">
          <span>{t.form.avatar}</span>
        </Label>
        <RadioGroup
          aria-labelledby={avatarLabelId}
          aria-invalid={avatarError ? true : undefined}
          aria-describedby={avatarError ? avatarErrorId : undefined}
          value={avatar ?? NO_AVATAR}
          onValueChange={(value) => {
            setAvatar(isAvatarForKind(kind, value) ? value : null);
          }}
          className="flex flex-wrap gap-4"
        >
          {avatarOptions(kind, t).map((option) => {
            const selected = option.avatar === avatar;
            const itemId = `${ids}-avatar-${option.value}`;
            return (
              <Label
                key={option.value}
                htmlFor={itemId}
                className="group relative cursor-pointer rounded-full has-focus-visible:outline-2 has-focus-visible:outline-offset-[7px] has-focus-visible:outline-foreground"
              >
                {/* Invisible but focusable; covers the avatar without taking up layout space. */}
                <RadioGroupItem
                  id={itemId}
                  value={option.value}
                  className="absolute inset-0 size-full border-0 opacity-0"
                />
                {/* The outline follows the circle and leaves a see-through gap on any background. */}
                <span
                  className={cn(
                    "rounded-full outline-3 outline-offset-2 transition-colors",
                    selected ? "outline-primary" : "outline-transparent group-hover:outline-border",
                  )}
                >
                  <ProfileAvatar
                    initial={initial}
                    avatarColor={avatarColor}
                    avatar={option.avatar}
                    size="picker"
                  />
                </span>
                <span className="sr-only">{option.label}</span>
              </Label>
            );
          })}
        </RadioGroup>
        {avatarError ? (
          <p id={avatarErrorId} className="text-sm text-destructive">
            {avatarError}
          </p>
        ) : null}
      </div>

      <Separator />

      {state.status === "error" && state.message ? (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {backHref ? (
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-2 border-brand-subtle bg-card text-brand-ink hover:bg-muted"
          >
            <PendingLink href={backHref}>
              <ArrowLeft data-icon="inline-start" aria-hidden />
              {backLabel ?? messages.common.back}
            </PendingLink>
          </Button>
        ) : null}
        <Button type="submit" size="lg" disabled={isSubmitting} className="max-w-full min-w-0">
          {editing ? (
            <Check data-icon="inline-start" aria-hidden />
          ) : (
            <Plus data-icon="inline-start" aria-hidden />
          )}
          <span className="truncate">
            {isSubmitting
              ? editing
                ? messages.common.saving
                : t.form.creating
              : !editing && trimmedName
                ? t.form.submitNamed(submitLabel, trimmedName)
                : submitLabel}
          </span>
        </Button>
      </div>
    </form>
  );
}
