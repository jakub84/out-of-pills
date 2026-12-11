"use client";

import { RotateCcw, UserPlus } from "lucide-react";
import { Suspense } from "react";

import { ProfileNav } from "@/components/app-shell/profile-nav";
import { SidebarFrame } from "@/components/app-shell/sidebar-frame";
import { useI18n } from "@/components/i18n/i18n-provider";
import { SidebarSettingsLink } from "@/components/settings/settings-links";
import { Button } from "@/components/ui/button";
import { buildProfileNavItems } from "@/lib/profiles/nav-items";
import { DemoReady, useDemo, useDemoControls } from "./demo-provider";

// The link-style footer buttons of the signed-in sidebar; on the icon rail only the icon stays.
const FOOTER_BUTTON_CLASS =
  "w-full justify-start px-0 text-brand-ink group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:hover:bg-muted";

/** The demo profiles with their running-out dots; render inside `DemoReady`. */
function DemoProfileNav() {
  const { state, today } = useDemo();
  return <ProfileNav profiles={buildProfileNavItems(state.profiles, state.medications, today)} />;
}

/**
 * Demo sidebar: the demo profiles with their running-out dots, and Settings / Reset demo /
 * Create account where the signed-in app shows the account.
 */
export function DemoSidebar() {
  const { reset, exit } = useDemoControls();
  const { locale, t } = useI18n();

  return (
    <SidebarFrame
      locale={locale}
      profiles={
        // ProfileNav reads the URL's search params.
        <Suspense fallback={null}>
          <DemoReady fallback={null}>
            <DemoProfileNav />
          </DemoReady>
        </Suspense>
      }
      footer={
        <div className="flex flex-col gap-1 group-data-[collapsible=icon]:items-center">
          <SidebarSettingsLink className={FOOTER_BUTTON_CLASS} />
          <Button
            type="button"
            variant="link"
            size="md"
            title={t.demo.resetDemo}
            onClick={reset}
            className={FOOTER_BUTTON_CLASS}
          >
            <RotateCcw aria-hidden className="hidden group-data-[collapsible=icon]:block" />
            <span className="group-data-[collapsible=icon]:sr-only">{t.demo.resetDemo}</span>
          </Button>
          <Button
            type="button"
            variant="link"
            size="md"
            title={t.demo.createAccount}
            onClick={exit}
            className={FOOTER_BUTTON_CLASS}
          >
            <UserPlus aria-hidden className="hidden group-data-[collapsible=icon]:block" />
            <span className="group-data-[collapsible=icon]:sr-only">{t.demo.createAccount}</span>
          </Button>
        </div>
      }
    />
  );
}
