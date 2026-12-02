"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ItemContent } from "@/components/ItemContent";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

type PromptSpec =
  | { type: "mcq"; options: string[] }
  | { type: "numeric" }
  | { type: "short" };

function formatSeconds(total: number) {
  const s = Math.max(0, Math.ceil(total));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function remainingFromDeadline(
  deadlineIso: string | null | undefined,
  skewMs: number,
): number | null {
  if (!deadlineIso) return null;
  const end = new Date(deadlineIso).getTime();
  if (Number.isNaN(end)) return null;
  return (end - (Date.now() + skewMs)) / 1000;
}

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
    timeLimitSec?: number | null;
    startedAt?: string;
  } | null>(null);
  const [next, setNext] = useState<{
    done: boolean;
    item?: {
      id: string;
      title: string;
      stem: string;
      difficulty?: number;
      timeLimitSec?: number;
    };
    promptSpec?: PromptSpec;
    theta?: number;
    pCorrect?: number;
    answeredCount?: number;
    maxItems?: number;
    reason?: string;
    itemDeadlineAt?: string | null;
    attemptDeadlineAt?: string | null;
    serverNow?: string;
  } | null>(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    timedOut?: boolean;
    pCorrect?: number;
    thetaAfter?: number;
    difficultyAfter?: number;
    metricsMode: string;
    isDemo: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [itemLeft, setItemLeft] = useState<number | null>(null);
  const [attemptLeft, setAttemptLeft] = useState<number | null>(null);
  const skewRef = useRef(0);
  const timedOutRef = useRef(false);
  const answerRef = useRef("");

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/attempts/${id}/next`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed");
      return;
    }
    if (data.next?.serverNow) {
      skewRef.current = Date.now() - new Date(data.next.serverNow).getTime();
    }
    timedOutRef.current = false;
    setMeta(data.attempt);
    setNext(data.next);
    setAnswer("");
    setFeedback(null);
    setItemLeft(
      remainingFromDeadline(data.next?.itemDeadlineAt, skewRef.current),
    );
    setAttemptLeft(
      remainingFromDeadline(data.next?.attemptDeadlineAt, skewRef.current),
    );
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const submitAnswer = useCallback(
    async (value: string, timedOut = false) => {
      if (!next?.item || busy || feedback) return;
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/attempts/${id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            itemId: next.item.id,
            answer: value,
            timedOut,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Submit failed");
        setFeedback(data);
        setItemLeft(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error");
        if (timedOut) {
          // Attempt may already be closed by the test timer.
          await load();
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, feedback, id, load, next?.item],
  );

  useEffect(() => {
    if (!next || next.done || feedback || !meta || meta.status !== "IN_PROGRESS") {
      return;
    }
    const tick = () => {
      const itemRem = remainingFromDeadline(
        next.itemDeadlineAt,
        skewRef.current,
      );
      const attRem = remainingFromDeadline(
        next.attemptDeadlineAt,
        skewRef.current,
      );
      setItemLeft(itemRem);
      setAttemptLeft(attRem);

      if (attRem != null && attRem <= 0) {
        if (!timedOutRef.current) {
          timedOutRef.current = true;
          void load();
        }
        return;
      }
      if (itemRem != null && itemRem <= 0 && !timedOutRef.current) {
        timedOutRef.current = true;
        void submitAnswer(answerRef.current, true);
      }
    };
    tick();
    const idTimer = window.setInterval(tick, 250);
    return () => window.clearInterval(idTimer);
  }, [feedback, load, meta, next, submitAnswer]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitAnswer(answer, false);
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

  const answered = next?.answeredCount ?? 0;
  const maxItems = next?.maxItems ?? 1;
  const progressPct = Math.min(
    100,
    Math.round(((answered + (feedback || next?.done ? 1 : 0)) / maxItems) * 100),
  );

  if (!meta || !next) {
    return (
      <>
        <header className="player-header">
          <span className="player-header__title">a_daptive</span>
        </header>
        <div className="player-body">
          <p className="text-[var(--muted)]">Loading…</p>
        </div>
      </>
    );
  }

  const showFull =
    meta.isDemo ||
    meta.showStudentMetrics === "FULL" ||
    feedback?.metricsMode === "FULL";
  const showBrief =
    showFull ||
    meta.showStudentMetrics === "BRIEF" ||
    feedback?.metricsMode === "BRIEF";

  const itemUrgent = itemLeft != null && itemLeft <= 10;
  const attemptUrgent = attemptLeft != null && attemptLeft <= 30;

  return (
    <>
      <header className="player-header" style={{ position: "relative" }}>
        <button
          type="button"
          className="app-btn app-btn--ghost"
          style={{ padding: "0.3rem 0.55rem", fontSize: "0.8rem" }}
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-label="Menu"
        >
          Menu
        </button>
        <div className="player-header__title" title={meta.testTitle}>
          {meta.testTitle}
          {meta.isDemo ? " · demo" : ""}
        </div>
        <div className="player-header__timers">
          {attemptLeft != null && (
            <span
              className={`player-timer${attemptUrgent ? " is-urgent" : ""}`}
              title="Attempt time left"
            >
              Test {formatSeconds(attemptLeft)}
            </span>
          )}
          {itemLeft != null && !feedback && !next.done && (
            <span
              className={`player-timer${itemUrgent ? " is-urgent" : ""}`}
              title="Item time left"
            >
              Item {formatSeconds(itemLeft)}
            </span>
          )}
          <span className="player-header__meta">
            {next.done
              ? "Done"
              : `${Math.min(answered + 1, maxItems)} / ${maxItems}`}
          </span>
        </div>
        <div className="player-progress" aria-hidden>
          <div
            className="player-progress__bar"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        {menuOpen && (
          <div
            className="app-panel"
            style={{
              position: "absolute",
              top: "calc(100% + 4px)",
              left: "0.75rem",
              minWidth: 200,
              padding: "0.65rem 0.75rem",
              zIndex: 50,
              display: "flex",
              flexDirection: "column",
              gap: "0.55rem",
            }}
          >
            <LanguageSwitcher />
            {meta.instruction && (
              <p className="text-xs text-[var(--muted)]">{meta.instruction}</p>
            )}
            {meta.isDemo && (
              <p className="text-xs text-[var(--muted)]">
                Sandbox · {meta.algorithmId}
              </p>
            )}
            <button
              type="button"
              className="app-btn app-btn--ghost"
              onClick={abandon}
            >
              {meta.isDemo ? "Exit demo" : "Leave attempt"}
            </button>
          </div>
        )}
      </header>

      <div className="player-body" onClick={() => menuOpen && setMenuOpen(false)}>
        {error && (
          <p className="mb-3 text-sm text-[var(--danger)]" role="alert">
            {error}
          </p>
        )}

        {next.done || meta.status !== "IN_PROGRESS" ? (
          <div className="player-item">
            <p className="text-lg font-semibold">Attempt finished</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {next.reason === "max_items"
                ? "Reached the item limit for this attempt."
                : next.reason === "time_limit"
                  ? "Time limit for this attempt was reached."
                  : "No more items available."}
            </p>
            <div className="player-actions">
              <button
                type="button"
                className="app-btn app-btn--primary"
                onClick={() => router.push(meta.isDemo ? "/" : "/dashboard")}
              >
                Back
              </button>
            </div>
          </div>
        ) : (
          next.item && (
            <article className="player-item">
              <p className="player-item__label">
                {next.item.title}
                {showFull &&
                  next.item.difficulty != null &&
                  next.theta != null &&
                  next.pCorrect != null && (
                    <span className="ml-2 font-mono">
                      b={next.item.difficulty.toFixed(2)} θ=
                      {next.theta.toFixed(2)} P=
                      {((next.pCorrect * 100) | 0)}%
                    </span>
                  )}
              </p>
              <div className="player-item__stem">
                <ItemContent content={next.item.stem} />
              </div>

              {!feedback ? (
                <form onSubmit={onSubmit}>
                  {next.promptSpec?.type === "mcq" ? (
                    <div className="player-options">
                      {next.promptSpec.options.map((opt) => (
                        <label key={opt} className="player-option">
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
                      className="app-field mt-5 font-mono"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder={
                        next.promptSpec?.type === "numeric"
                          ? "Numeric answer"
                          : "Answer"
                      }
                      required={!next.item.timeLimitSec}
                      autoFocus
                    />
                  )}
                  <div className="player-actions">
                    <button
                      type="submit"
                      disabled={busy}
                      className="app-btn app-btn--primary"
                    >
                      Check
                    </button>
                  </div>
                </form>
              ) : (
                <div
                  className={`player-feedback ${
                    feedback.correct
                      ? "player-feedback--ok"
                      : "player-feedback--bad"
                  }`}
                >
                  <p className="font-semibold">
                    {feedback.timedOut
                      ? "Time is up"
                      : feedback.correct
                        ? "Correct"
                        : "Incorrect"}
                  </p>
                  {showBrief && feedback.thetaAfter != null && (
                    <p className="mt-1 text-[var(--muted)]">
                      Level θ ≈{" "}
                      <span className="font-mono text-[var(--ink)]">
                        {feedback.thetaAfter.toFixed(3)}
                      </span>
                      {showFull &&
                        feedback.pCorrect != null &&
                        feedback.difficultyAfter != null && (
                          <>
                            {" "}
                            · P≈{(feedback.pCorrect * 100).toFixed(0)}% · b′=
                            {feedback.difficultyAfter.toFixed(3)}
                            {feedback.isDemo && " (not persisted)"}
                          </>
                        )}
                    </p>
                  )}
                  <div className="player-actions">
                    <button
                      type="button"
                      onClick={continueNext}
                      disabled={busy}
                      className="app-btn app-btn--primary"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </article>
          )
        )}
      </div>
    </>
  );
}
