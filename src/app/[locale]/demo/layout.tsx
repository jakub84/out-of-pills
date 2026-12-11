import { notFound } from "next/navigation";

import { AppFooter } from "@/components/app-shell/app-footer";
import { AppHeader } from "@/components/app-shell/app-header";
import { DemoBanner } from "@/components/demo/demo-banner";
import { DemoProvider } from "@/components/demo/demo-provider";
import { DemoSidebar } from "@/components/demo/demo-sidebar";
import { PendingRegion } from "@/components/navigation/navigation-pending";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { hasLocale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";

export function generateMetadata({ params }: LayoutProps<"/[locale]/demo">) {
  return pageTitle(params, (t) => t.metadata.demo);
}

/**
 * Public demo (FR-020): the signed-in shell on sample data kept in this browser tab, with a
 * test-mode banner above the page content. Reads no session and never talks to Supabase.
 */
export default async function DemoLayout({ children, params }: LayoutProps<"/[locale]/demo">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    <DemoProvider>
      {/* TooltipProvider: collapsed sidebar rows show the profile name on hover. */}
      <TooltipProvider>
        <SidebarProvider defaultOpen className="flex-col">
          <AppHeader className="sticky top-0 z-20" />
          <div className="flex flex-1">
            <DemoSidebar />
            <SidebarInset>
              {/*
                `relative isolate` (moved here from the page) anchors the header illustration to
                the top of the banner and page together, so the banner never pushes it down.
              */}
              <div className="relative isolate w-full">
                {/* Same width and side padding as the page content below it. */}
                <div className="mx-auto w-full max-w-[1000px] px-4 pt-6 sm:px-10 lg:px-20">
                  <DemoBanner locale={locale} />
                </div>
                <PendingRegion>{children}</PendingRegion>
              </div>
              <AppFooter locale={locale} />
            </SidebarInset>
          </div>
        </SidebarProvider>
      </TooltipProvider>
    </DemoProvider>
  );
}
