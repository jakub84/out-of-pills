import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getMessages, type Messages } from "./index";
import { hasLocale } from "./locales";

/**
 * A page's `generateMetadata`: the tab title "<page> · Out of Pills" in the page's language.
 * `params` is the route's params; an unknown locale is a 404, as in the pages themselves.
 */
export async function pageTitle(
  params: Promise<{ locale: string }>,
  title: (t: Messages) => string,
): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);
  return { title: `${title(t)} · ${t.common.appName}` };
}
