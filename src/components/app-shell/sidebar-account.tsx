import { LogOut } from "lucide-react";

import { SidebarSettingsLink } from "@/components/settings/settings-links";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { getCaregiver } from "@/lib/profiles/dal";

// The link-style footer buttons; on the collapsed icon rail only their icon stays.
const FOOTER_BUTTON_CLASS =
  "w-full justify-start px-0 text-brand-ink group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:hover:bg-muted";

/**
 * Sidebar footer: the caregiver's name, email, "Settings" and "Sign out". On the collapsed
 * icon rail only the buttons' icons stay. Reads the session: render it inside `<Suspense>`.
 */
export async function SidebarAccount({ locale }: { locale: Locale }) {
  const [user, caregiver] = await Promise.all([getCurrentUser(), getCaregiver()]);
  const { signOut } = getMessages(locale).shell;

  return (
    <div className="flex flex-col gap-3 group-data-[collapsible=icon]:items-center">
      <div className="flex min-w-0 flex-col gap-0.5 group-data-[collapsible=icon]:hidden">
        {caregiver ? (
          <p className="truncate text-sm font-semibold text-foreground">{caregiver.displayName}</p>
        ) : null}
        <p className="truncate text-xs text-brand-subtle" title={user.email}>
          {user.email}
        </p>
      </div>
      <div className="flex flex-col gap-1 group-data-[collapsible=icon]:items-center">
        <SidebarSettingsLink className={FOOTER_BUTTON_CLASS} />
        <form
          method="post"
          action="/auth/sign-out"
          className="w-full group-data-[collapsible=icon]:w-auto"
        >
          <Button
            type="submit"
            variant="link"
            size="md"
            title={signOut}
            className={FOOTER_BUTTON_CLASS}
          >
            {/* Only on the icon rail, where the label is hidden. */}
            <LogOut aria-hidden className="hidden group-data-[collapsible=icon]:block" />
            <span className="group-data-[collapsible=icon]:sr-only">{signOut}</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
