import Image from "next/image";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { LanguageToggle } from "@/components/i18n/language-toggle";

/**
 * Shared shell of the auth and password-reset screens (mock 176:552): thin teal top border, white page,
 * centred card with a grey border, holding the wordmark and mascot, then the screen's content, and the
 * "English · Polski" language toggle at the bottom. An optional `aside` sits to the right of the card on
 * wide screens (the sign-in intro). `languageToggle={false}` hides the toggle on screens used signed in
 * (reset password), where it would change only the cookie and the account's language would come back at
 * the next sign-in; signed-in users change the language in Settings.
 */
export function AuthCard({
  children,
  aside,
  languageToggle = true,
}: {
  children: ReactNode;
  aside?: ReactNode;
  languageToggle?: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col border-t-[3px] border-primary bg-card sm:items-center sm:justify-center sm:px-4 sm:py-10">
      <div className="flex w-full flex-1 flex-col sm:w-auto sm:flex-none lg:flex-row lg:items-start lg:gap-16 xl:gap-[115px]">
        <main className="flex w-full flex-1 flex-col items-center gap-9 bg-card px-6 py-12 sm:w-[469px] sm:max-w-full sm:flex-none sm:shrink-0 sm:rounded-[35px] sm:border sm:border-border sm:px-[46px] sm:pt-[52px] sm:pb-14">
          <Logo />
          {/* The mascot is a crop of a wider illustration; object-cover reproduces the mock's crop. */}
          <div className="relative h-[202px] w-[172px] shrink-0 overflow-hidden">
            <Image
              src="/brand/mascot.png"
              alt=""
              fill
              sizes="362px"
              className="object-cover"
            />
          </div>
          <div className="w-full">{children}</div>
          {languageToggle ? <LanguageToggle /> : null}
        </main>
        {aside ? <div className="hidden lg:block lg:pt-8">{aside}</div> : null}
      </div>
    </div>
  );
}
