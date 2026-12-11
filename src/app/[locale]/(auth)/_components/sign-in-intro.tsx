import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";

/** Product pitch shown to the right of the sign-in card on wide screens (mock 176:552). */
export function SignInIntro({ locale }: { locale: Locale }) {
  const intro = getMessages(locale).signIn.intro;

  return (
    <section aria-labelledby="sign-in-intro-heading" className="max-w-[440px] xl:max-w-[722px]">
      <h2
        id="sign-in-intro-heading"
        className="font-heading text-[44px] leading-[48px] font-normal text-primary xl:text-[56px] xl:leading-[60px]"
      >
        <span className="block">{intro.headingStart}</span>
        <span className="text-brand-ink">{intro.headingQuote}</span>
        {intro.headingEnd}
      </h2>
      <p className="mt-10 max-w-[440px] font-heading text-2xl leading-7 text-brand-ink">
        <span className="text-primary">{intro.brand}</span>
        {intro.lede}
      </p>
      <dl className="mt-11 flex max-w-[425px] flex-col gap-8">
        {intro.features.map(({ title, body }) => (
          <div key={title} className="flex flex-col gap-2">
            <dt className="font-heading text-lg leading-6 font-bold text-primary">{title}</dt>
            <dd className="text-base leading-6 font-light text-brand-ink">{body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
