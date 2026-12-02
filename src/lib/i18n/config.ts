export const LOCALES = ["en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_COOKIE = "a_daptive_locale";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
};

/** Container / deployment default language (main language). */
export function getDefaultLocale(): Locale {
  const raw =
    process.env.DEFAULT_LOCALE ??
    process.env.NEXT_PUBLIC_DEFAULT_LOCALE ??
    "en";
  return isLocale(raw) ? raw : "en";
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function resolveLocale(options: {
  userPreferred?: string | null;
  cookie?: string | null;
}): Locale {
  if (isLocale(options.userPreferred)) return options.userPreferred;
  if (isLocale(options.cookie)) return options.cookie;
  return getDefaultLocale();
}
