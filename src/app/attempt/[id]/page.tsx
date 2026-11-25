"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ItemContent } from "@/components/ItemContent";

type PromptSpec =
  | { type: "mcq"; options: string[] }
  | { type: "numeric" }
  | { type: "short" };

export default function AttemptPlayerPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [meta, setMeta] = useState<{
    testTitle: string;
    instruction: string;
    isDemo: boolean;
    status: string;
    showStudentMetrics: string;
    algorithmId: string;
  } | null>(null);
  const [next, setNext] = useState<{
    done: boolean;
    item?: {
      id: string;
      title: string;
      stem: string;
      difficulty: number;
      domainId: string;
    };
    promptSpec?: PromptSpec;
    theta?: number;
    pCorrect?: number;
    answeredCount?: number;
    maxItems?: number;
    reason?: string;
  } | null>(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    pCorrect: number;
    thetaAfter: number;
    difficultyAfter: number;
    metricsMode: string;
    isDemo: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/attempts/${id}/next`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed");
      return;
    }
    setMeta(data.attempt);
    setNext(data.next);
    setAnswer("");
    setFeedback(null);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!next?.item) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/attempts/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: next.item.id, answer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Submit failed");
      setFeedback(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  async function continueNext() {
    setBusy(true);
    await load();
    setBusy(false);
  }

  async function abandon() {
    await fetch(`/api/attempts/${id}/abandon`, { method: "POST" });
    router.push(meta?.isDemo ? "/" : "/dashboard");
  }

  if (!meta || !next) {
    return <p className="text-[var(--muted)]">Loading attempt…</p>;
  }

  const showFull =
    meta.isDemo ||
    meta.showStudentMetrics === "FULL" ||
    feedback?.metricsMode === "FULL";
  const showBrief =
    showFull ||
    meta.showStudentMetrics === "BRIEF" ||
    feedback?.metricsMode === "BRIEF";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            {meta.isDemo ? "Algorithm demo (sandbox)" : "Attempt"}
          </p>
          <h1
            className="mt-1 text-2xl tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {meta.testTitle}
          </h1>
          {meta.instruction && (
            <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
              {meta.instruction}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={abandon}
          className="text-sm text-[var(--muted)] underline-offset-2 hover:underline"
        >
          {meta.isDemo ? "Exit demo" : "Abandon attempt"}
        </button>
      </div>

      {meta.isDemo && (
        <p className="border border-[var(--line)] bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--ink)]">
          Sandbox mode — θ and item difficulty are not updated. Algorithm:{" "}
          <span className="font-mono">{meta.algorithmId}</span>
        </p>
      )}

      {error && (
        <p className="text-sm text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}

      {next.done || meta.status !== "IN_PROGRESS" ? (
        <div className="border border-[var(--line)] bg-[var(--surface)] px-6 py-8">
          <p className="text-lg font-semibold">Attempt finished</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {next.reason === "max_items"
              ? "Reached the item limit for this attempt."
              : "No more items available."}
          </p>
          <button
            type="button"
            onClick={() => router.push(meta.isDemo ? "/" : "/dashboard")}
            className="mt-4 bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            Back
          </button>
        </div>
      ) : (
        next.item && (
          <article className="border border-[var(--line)] bg-[var(--surface)] px-6 py-6">
            <p className="text-xs text-[var(--muted)]">
              {next.item.title}
              <span className="ml-3 font-mono">
                item {(next.answeredCount ?? 0) + 1}/{next.maxItems}
              </span>
              {showFull && (
                <span className="ml-3 font-mono">
                  b={next.item.difficulty.toFixed(2)} θ=
                  {(next.theta ?? 0).toFixed(2)} P=
                  {(((next.pCorrect ?? 0) * 100) | 0)}%
                </span>
              )}
            </p>
            <div className="mt-4">
              <ItemContent content={next.item.stem} />
            </div>

            {!feedback ? (
              <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
                {next.promptSpec?.type === "mcq" ? (
                  <div className="flex flex-col gap-2">
                    {next.promptSpec.options.map((opt) => (
                      <label
                        key={opt}
                        className="flex cursor-pointer items-center gap-2 border border-[var(--line)] px-3 py-2 has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent-soft)]"
                      >
                        <input
                          type="radio"
                          name="answer"
                          value={opt}
                          checked={answer === opt}
                          onChange={() => setAnswer(opt)}
                          required
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    className="border border-[var(--line)] bg-white px-3 py-2 font-mono"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder={
                      next.promptSpec?.type === "numeric"
                        ? "Numeric answer"
                        : "Answer"
                    }
                    required
                  />
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="self-start border border-[var(--ink)] px-4 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  Check
                </button>
              </form>
            ) : (
              <div
                className="mt-4 border-l-4 px-4 py-3 text-sm"
                style={{
                  borderColor: feedback.correct ? "var(--ok)" : "var(--danger)",
                  background: feedback.correct ? "#e8f5ec" : "#f8e8e8",
                }}
              >
                <p className="font-semibold">
                  {feedback.correct ? "Correct" : "Incorrect"}
                </p>
                {showBrief && (
                  <p className="mt-1 text-[var(--muted)]">
                    Level θ ≈{" "}
                    <span className="font-mono text-[var(--ink)]">
                      {feedback.thetaAfter.toFixed(3)}
                    </span>
                    {showFull && (
                      <>
                        {" "}
                        · P≈{(feedback.pCorrect * 100).toFixed(0)}% · b′=
                        {feedback.difficultyAfter.toFixed(3)}
                        {feedback.isDemo && " (not persisted)"}
                      </>
                    )}
                  </p>
                )}
                <button
                  type="button"
                  onClick={continueNext}
                  disabled={busy}
                  className="mt-3 bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
                >
                  Next item
                </button>
              </div>
            )}
          </article>
        )
      )}
    </div>
  );
}
