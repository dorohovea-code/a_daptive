"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { useI18n } from "@/components/I18nProvider";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteToken, setInviteToken] = useState(
    searchParams.get("invite") ?? "invite-10a",
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, inviteToken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Registration failed");
      router.replace(data.redirect ?? "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <h1
        className="text-3xl tracking-tight sm:text-4xl"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {t.auth.signUpTitle}
      </h1>
      <p className="mt-3 text-[var(--muted)]">
        {t.auth.signUpLead}{" "}
        <code className="font-mono text-[var(--ink)]">invite-10a</code>
      </p>
      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-[var(--muted)]">{t.auth.name}</span>
          <input
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
          />
        </label>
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
          <span className="font-medium text-[var(--muted)]">{t.auth.password}</span>
          <input
            type="password"
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-[var(--muted)]">
            {t.auth.inviteToken}
          </span>
          <input
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 font-mono"
            value={inviteToken}
            onChange={(e) => setInviteToken(e.target.value)}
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
          className="bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? t.auth.creating : t.auth.createAccount}
        </button>
      </form>
      <p className="mt-6 text-sm text-[var(--muted)]">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="text-[var(--accent)] hover:underline">
          {t.auth.logIn}
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  const { t } = useI18n();
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">{t.auth.loading}</p>}>
      <RegisterForm />
    </Suspense>
  );
}
