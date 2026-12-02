import type { Metadata } from "next";
import { Literata, Source_Sans_3, JetBrains_Mono } from "next/font/google";
import { AppChrome } from "@/components/AppChrome";
import { I18nProvider } from "@/components/I18nProvider";
import { getRequestDictionary } from "@/lib/i18n";
import "./globals.css";

const display = Literata({
  variable: "--font-display",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
});

const body = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "a_daptive — learning platform",
  description:
    "Adaptive learning: courses, groups, and items matched to each student",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, dictionary, defaultLocale } = await getRequestDictionary();

  return (
    <html
      lang={locale}
      className={`${display.variable} ${body.variable} ${mono.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        <I18nProvider
          locale={locale}
          defaultLocale={defaultLocale}
          dictionary={dictionary}
        >
          <AppChrome>{children}</AppChrome>
        </I18nProvider>
      </body>
    </html>
  );
}
