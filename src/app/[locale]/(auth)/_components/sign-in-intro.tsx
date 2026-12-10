const FEATURES = [
  {
    title: "Knows what's left.",
    body: "Track every pack, blister and bottle. We do the counting, so you can stop shaking boxes to check.",
  },
  {
    title: "Warns you before it's too late.",
    body: "You get a friendly heads-up days before you run out, not at 11 PM on a Sunday.",
  },
  {
    title: "Handles the whole family.",
    body: "Separate profiles for you, mom, your brother, or anyone whose pills you end up managing anyway.",
  },
  {
    title: "Turns panic into a shopping list.",
    body: "See exactly what to buy and when, in one tidy list.",
  },
] as const;

/** Product pitch shown to the right of the sign-in card on wide screens (mock 176:552). */
export function SignInIntro() {
  return (
    <section aria-labelledby="sign-in-intro-heading" className="max-w-[440px] xl:max-w-[722px]">
      <h2
        id="sign-in-intro-heading"
        className="font-heading text-[44px] leading-[48px] font-normal text-primary xl:text-[56px] xl:leading-[60px]"
      >
        <span className="block">Never hear</span>
        <span className="text-brand-ink">&quot;wait, we&apos;re out?&quot;</span> again.
      </h2>
      <p className="mt-10 max-w-[440px] font-heading text-2xl leading-7 text-brand-ink">
        <span className="text-primary">Out of Pills soon?</span> keeps an eye on your medicine
        cabinet, so you don&apos;t have to.
      </p>
      <dl className="mt-11 flex max-w-[425px] flex-col gap-8">
        {FEATURES.map(({ title, body }) => (
          <div key={title} className="flex flex-col gap-2">
            <dt className="font-heading text-lg leading-6 font-bold text-primary">{title}</dt>
            <dd className="text-base leading-6 font-light text-brand-ink">{body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
