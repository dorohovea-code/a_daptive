"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { useI18n } from "@/components/I18nProvider";

const DEMOS = [
  { roleKey: "ADMIN" as const, email: "admin@example.com", password: "admin123" },
  {
    roleKey: "METHODIST" as const,
    email: "methodist@example.com",
    password: "method123",
  },
  {
    roleKey: "TEACHER" as const,
    email: "teacher@example.com",
    password: "teach123",
    note: "+ Methodologist",
  },
  {
    roleKey: "STUDENT" as const,
    email: "anna@example.com",
    password: "student123",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const { t, setLocale } = useI18n();
  const [email, setEmail] = useState("anna@example.com");
  const [password, setPassword] = useState("student123");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Login failed");
      if (data.locale) {
        await setLocale(data.locale);
      }
      router.replace(next || data.redirect || "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-10 lg:grid-cols-[1.1fr_0.9fr]">
      <div>
        <h1
          className="text-3xl tracking-tight sm:text-4xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {t.auth.logInTitle}
        </h1>
        <p className="mt-3 text-[var(--muted)]">{t.auth.logInLead}</p>
        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-[var(--muted)]">{t.auth.email}</span>
            <input
              type="email"
              className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-[var(--muted)]">
              {t.auth.password}
            </span>
            <input
              type="password"
              className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && (
            <p className="text-sm text-[var(--danger)]" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="self-start bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? t.auth.signingIn : t.auth.logIn}
          </button>
        </form>
      </div>
      <aside className="border border-[var(--line)] bg-[var(--surface)] px-5 py-5">
        <h2
          className="text-lg"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {t.auth.demoAccounts}
        </h2>
        <ul className="mt-4 flex flex-col gap-2">
          {DEMOS.map((d) => (
            <li key={d.email}>
              <button
                type="button"
                onClick={() => {
                  setEmail(d.email);
                  setPassword(d.password);
                }}
                className="w-full border border-[var(--line)] px-3 py-2.5 text-left hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
                  {t.roles[d.roleKey]}
                  {"note" in d && d.note ? ` ${d.note}` : ""}
                </span>
                <span className="mt-0.5 block font-mono text-sm">{d.email}</span>
                <span className="text-xs text-[var(--muted)]">{d.password}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-[var(--muted)]">
          {t.auth.noAccount}{" "}
          <Link href="/register" className="text-[var(--accent)] hover:underline">
            {t.auth.signUpLink}
          </Link>
        </p>
      </aside>
    </div>
  );
}

export default function LoginPage() {
  const { t } = useI18n();
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">{t.auth.loading}</p>}>
      <LoginForm />
    </Suspense>
  );
}
