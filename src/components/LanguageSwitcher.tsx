"use client";

import { LOCALES, LOCALE_LABELS, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/components/I18nProvider";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, pending, t } = useI18n();

  return (
    <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
      {!compact && <span>{t.nav.language}</span>}
      <select
        className="app-field"
        style={{ width: "auto", padding: "0.2rem 0.45rem", fontSize: "0.8rem" }}
        value={locale}
        disabled={pending}
        onChange={(e) => setLocale(e.target.value as Locale)}
        aria-label={t.nav.language}
      >
        {LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_LABELS[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
