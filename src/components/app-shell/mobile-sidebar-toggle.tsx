"use client";

import { Menu, X } from "lucide-react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

/**
 * Round teal button that opens and closes the profiles sheet below `md`, and the 64px gap
 * above the footer on every screen size.
 *
 * The gap is a `sticky bottom-0` strip, rendered right before the footer as a direct child of
 * the main area: while scrolling it rides the bottom of the viewport, and once the footer
 * scrolls in it stops in its own place, so the button, 24px above the strip's bottom edge,
 * never covers the footer. The strip ignores pointer events, so it never blocks the content
 * underneath.
 *
 * While the profiles sheet is open, `z-60` lifts the button above the sheet's overlay, where
 * it shows a cross; otherwise `z-40` keeps it under every dialog, sheet and menu (`z-50`), so
 * it never covers a full-screen dialog's buttons. While the sheet is open the button lets taps
 * through to the overlay, which closes the sheet; taking the tap itself would close the sheet
 * on pointer-down and reopen it on click.
 */
export function MobileSidebarToggle() {
  const { openMobile, toggleSidebar } = useSidebar();
  const { t } = useI18n();

  return (
    <div
      className={cn(
        "pointer-events-none sticky bottom-0 mt-auto h-16 shrink-0",
        openMobile ? "z-60" : "z-40",
      )}
    >
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={openMobile ? t.shell.hideProfiles : t.shell.showProfiles}
        aria-expanded={openMobile}
        className={cn(
          "absolute right-6 bottom-6 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg outline-none transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden",
          openMobile ? "pointer-events-none" : "pointer-events-auto",
        )}
      >
        {/* Both icons stay mounted and cross-fade with a quarter turn when the sheet opens or closes. */}
        <Menu
          aria-hidden
          className={cn(
            "absolute size-6 transition-[rotate,scale,opacity] duration-200 ease-out motion-reduce:transition-none",
            openMobile && "rotate-90 scale-50 opacity-0",
          )}
        />
        <X
          aria-hidden
          className={cn(
            "absolute size-6 transition-[rotate,scale,opacity] duration-200 ease-out motion-reduce:transition-none",
            !openMobile && "-rotate-90 scale-50 opacity-0",
          )}
        />
      </button>
    </div>
  );
}
