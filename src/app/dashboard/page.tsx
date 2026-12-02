"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";

type Row = {
  testId: string;
  title: string;
  sources: string[];
  maxAttempts: number;
  attemptsUsed: number;
  attemptsRemaining: number;
  inProgressAttemptId: string | null;
  closesAt: string | null;
};

export default function DashboardPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [tests, setTests] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/student/tests")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Failed");
        setTests(d.tests);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function start(testId: string, resumeId: string | null) {
    setBusy(testId);
    try {
      if (resumeId) {
        router.push(`/attempt/${resumeId}`);
        return;
      }
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not start");
      router.push(`/attempt/${data.attemptId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.common.error);
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1
          className="text-3xl tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {t.dashboard.title}
        </h1>
        <p className="mt-2 text-[var(--muted)]">{t.dashboard.lead}</p>
      </div>

      {error && (
        <p className="text-sm text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}

      {tests.length === 0 && !error && (
        <p className="text-[var(--muted)]">{t.dashboard.empty}</p>
      )}

      <ul className="flex flex-col gap-3">
        {tests.map((row) => (
          <li
            key={row.testId}
            className="flex flex-wrap items-center justify-between gap-4 border border-[var(--line)] bg-[var(--surface)] px-5 py-4"
          >
            <div>
              <h2
                className="text-lg"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {row.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {t.dashboard.attempts} {row.attemptsUsed}/{row.maxAttempts}
                {row.sources.length > 0 && (
                  <>
                    {" "}
                    · {t.dashboard.via} {row.sources.join(", ")}
                  </>
                )}
                {row.closesAt && (
                  <>
                    {" "}
                    · {t.dashboard.closes}{" "}
                    {new Date(row.closesAt).toLocaleString()}
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={
                busy === row.testId ||
                (row.attemptsRemaining <= 0 && !row.inProgressAttemptId)
              }
              onClick={() => start(row.testId, row.inProgressAttemptId)}
              className="app-btn app-btn--primary"
            >

              {row.inProgressAttemptId
                ? t.dashboard.continue
                : row.attemptsRemaining > 0
                  ? t.dashboard.start
                  : t.dashboard.noAttempts}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
