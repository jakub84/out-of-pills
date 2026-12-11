import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";

/** Plain form posting to the sign-out route; no client state needed. */
export function SignOutButton({ locale }: { locale: Locale }) {
  return (
    <form method="post" action="/auth/sign-out">
      <Button type="submit" variant="outline">
        {getMessages(locale).shell.signOut}
      </Button>
    </form>
  );
}
