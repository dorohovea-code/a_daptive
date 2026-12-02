import { cookies } from "next/headers";
import {
  getDefaultLocale,
  isLocale,
  LOCALE_COOKIE,
  resolveLocale,
  type Locale,
} from "@/lib/i18n/config";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type { Locale, Dictionary };
export {
  getDefaultLocale,
  isLocale,
  LOCALE_COOKIE,
  LOCALES,
  LOCALE_LABELS,
  resolveLocale,
} from "@/lib/i18n/config";
export { getDictionary } from "@/lib/i18n/dictionaries";

/** Resolve active locale: user preference → cookie → container default. */
export async function getRequestLocale(): Promise<Locale> {
  const jar = await cookies();
  const cookieLocale = jar.get(LOCALE_COOKIE)?.value ?? null;

  const session = await getSession();
  let userPreferred: string | null = null;
  if (session) {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { preferredLocale: true },
    });
    userPreferred = user?.preferredLocale ?? null;
  }

  return resolveLocale({ userPreferred, cookie: cookieLocale });
}

export async function getRequestDictionary(): Promise<{
  locale: Locale;
  dictionary: Dictionary;
  defaultLocale: Locale;
}> {
  const locale = await getRequestLocale();
  return {
    locale,
    dictionary: getDictionary(locale),
    defaultLocale: getDefaultLocale(),
  };
}
