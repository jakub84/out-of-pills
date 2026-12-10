import { Logo } from "@/components/brand/logo";

/** Footer at the bottom of the main area, in the brand teal with the wordmark in white. */
export function AppFooter() {
  return (
    // `mt-auto` pins the footer to the bottom of a short page; the wrapper's `pt-16` keeps at
    // least 64px between it and the content on a long one (an auto margin can shrink to 0).
    <div className="mt-auto pt-16">
      <footer className="bg-primary text-primary-foreground">
        {/* Same width and side padding as the page content above it. */}
        <div className="mx-auto flex w-full max-w-[1000px] flex-col items-center gap-3 px-4 py-12 sm:flex-row sm:justify-between sm:px-10 lg:px-20">
          {/* The wordmark SVG is two-tone; brightness-0 + invert renders every path white. */}
          <Logo className="w-40 brightness-0 invert" />
          <p className="text-sm">© 2026 Out Of Pills Soon. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
