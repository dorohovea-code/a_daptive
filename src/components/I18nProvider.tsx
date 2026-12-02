"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

type I18nContextValue = {
  locale: Locale;
  defaultLocale: Locale;
  t: Dictionary;
  setLocale: (locale: Locale) => Promise<void>;
  pending: boolean;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale: initialLocale,
  defaultLocale,
  dictionary: initialDictionary,
  children,
}: {
  locale: Locale;
  defaultLocale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState(initialLocale);
  const [dictionary, setDictionary] = useState(initialDictionary);
  const [pending, startTransition] = useTransition();

  const setLocale = useCallback(
    async (next: Locale) => {
      const res = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: next }),
      });
      if (!res.ok) return;
      setLocaleState(next);
      setDictionary(getDictionary(next));
      document.documentElement.lang = next;
      startTransition(() => {
        router.refresh();
      });
    },
    [router],
  );

  const value = useMemo(
    () => ({
      locale,
      defaultLocale,
      t: dictionary,
      setLocale,
      pending,
    }),
    [locale, defaultLocale, dictionary, setLocale, pending],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
