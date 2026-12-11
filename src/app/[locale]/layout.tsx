import type { Metadata } from "next";
import { Geist, Geist_Mono, Josefin_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { NavigationPendingProvider } from "@/components/navigation/navigation-pending";
import { LanguageToast } from "@/components/settings/language-toast";
import { Toaster } from "@/components/ui/sonner";
import { getMessages } from "@/lib/i18n";
import { hasLocale, LOCALES } from "@/lib/i18n/locales";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Heading font from the mocks; exposed as the `font-heading` utility. */
const josefinSans = Josefin_Sans({
  variable: "--font-josefin-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
});

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);
  return { title: t.common.appName, description: t.metadata.description };
}

/** One static shell per language; the proxy rewrites each request to its language's segment. */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} ${josefinSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale}>
          <NavigationPendingProvider>{children}</NavigationPendingProvider>
          <Toaster />
          {/* After the Toaster, so it is listening when the toast fires on mount. */}
          <LanguageToast />
        </I18nProvider>
      </body>
    </html>
  );
}
