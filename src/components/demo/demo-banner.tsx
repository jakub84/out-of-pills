import { FlaskConical } from "lucide-react";

/**
 * Test-mode note at the top of every demo page, under the header and in line with the page
 * content. Reset demo and Create account live in the sidebar footer.
 */
export function DemoBanner() {
  return (
    <section
      aria-label="Demo mode"
      // `w-fit`: stays on the left, clear of the header illustration on the right.
      className="flex w-fit max-w-full items-start gap-3 rounded-[16px] border border-dashed border-border bg-card px-4 py-3 text-sm text-brand-subtle"
    >
      <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-ink" />
      <p>
        <span className="font-semibold text-brand-ink">Demo</span> — changes aren&apos;t saved and
        reset when you close this tab.
      </p>
    </section>
  );
}
