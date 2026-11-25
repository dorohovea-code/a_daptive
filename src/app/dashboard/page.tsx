"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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
      setError(e instanceof Error ? e.message : "Error");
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
          My tests
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Assigned tests for your group. Start or continue an attempt.
        </p>
      </div>

      {error && (
        <p className="text-sm text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}

      {tests.length === 0 && !error && (
        <p className="text-[var(--muted)]">No tests assigned yet.</p>
      )}

      <ul className="flex flex-col gap-3">
        {tests.map((t) => (
          <li
            key={t.testId}
            className="flex flex-wrap items-center justify-between gap-4 border border-[var(--line)] bg-[var(--surface)] px-5 py-4"
          >
            <div>
              <h2
                className="text-lg"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {t.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Attempts {t.attemptsUsed}/{t.maxAttempts}
                {t.sources.length > 0 && (
                  <> · via {t.sources.join(", ")}</>
                )}
                {t.closesAt && (
                  <> · closes {new Date(t.closesAt).toLocaleString()}</>
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={
                busy === t.testId ||
                (t.attemptsRemaining <= 0 && !t.inProgressAttemptId)
              }
              onClick={() => start(t.testId, t.inProgressAttemptId)}
              className="bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {t.inProgressAttemptId
                ? "Continue"
                : t.attemptsRemaining > 0
                  ? "Start"
                  : "No attempts left"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
