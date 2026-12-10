import { Logo } from "@/components/brand/logo";
import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { MobileSidebarToggle } from "./mobile-sidebar-toggle";

/**
 * Footer at the bottom of the main area, in the brand teal with the wordmark in white.
 * Render it as a direct child of `SidebarInset`: the fragment's first child is the 64px gap
 * above the footer (`mt-auto` pins the footer to the bottom of a short page), which also
 * carries the mobile sidebar button and needs the whole main area to stick within.
 */
export function AppFooter({ locale }: { locale: Locale }) {
  return (
    <>
      <MobileSidebarToggle />
      <footer className="bg-primary text-primary-foreground">
        {/* Same width and side padding as the page content above it. */}
        <div className="mx-auto flex w-full max-w-[1000px] flex-col items-center gap-3 px-4 py-12 sm:flex-row sm:justify-between sm:px-10 lg:px-20">
          {/* The wordmark SVG is two-tone; brightness-0 + invert renders every path white. */}
          <Logo className="w-40 brightness-0 invert" />
          <p className="text-sm">{getMessages(locale).shell.copyright}</p>
        </div>
      </footer>
    </>
  );
}
