import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

/** "Try without signing in" on the sign-in screen: a white, full-width button under "Log in". */
export function TryDemoButton({ locale, className }: { locale: Locale; className?: string }) {
  return (
    <Button asChild variant="outline" size="lg" className={cn("w-full text-foreground", className)}>
      <Link href="/demo">{getMessages(locale).signIn.tryDemo}</Link>
    </Button>
  );
}
