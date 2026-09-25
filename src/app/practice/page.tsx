"use client";

import { useCallback, useEffect, useState } from "react";
import { ItemContent } from "@/components/ItemContent";

type SessionUser = {
  userId: string;
  name: string;
  role: "ADMIN" | "STUDENT";
  studentId: string | null;
};

type Student = {
  id: string;
  name: string;
  group: { id: string; name: string } | null;
  abilities: {
    theta: number;
    subdomain: { id: string; title: string; course: { title: string } };
  }[];
};

type CourseTree = {
  id: string;
  title: string;
  subdomains: { id: string; title: string }[];
  groups: { groupId: string }[];
};

type PromptSpec =
  | { type: "mcq"; options: string[] }
  | { type: "numeric" }
  | { type: "short" };

type NextPayload = {
  item: {
    id: string;
    title: string;
    stem: string;
    difficulty: number;
  } | null;
  promptSpec?: PromptSpec;
  theta?: number;
  pCorrect?: number;
};

export default function PracticePage() {
  const [me, setMe] = useState<SessionUser | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<CourseTree[]>([]);
  const [studentId, setStudentId] = useState("");
  const [subdomainId, setSubdomainId] = useState("");
  const [seen, setSeen] = useState<string[]>([]);
  const [payload, setPayload] = useState<NextPayload | null>(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    thetaAfter: number;
    pCorrect: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        const user = d.user as SessionUser | null;
        setMe(user);
        if (user?.role === "STUDENT" && user.studentId) {
          setStudentId(user.studentId);
        }
      });
  }, []);

  useEffect(() => {
    if (!me) return;
    const loads: Promise<void>[] = [
      fetch("/api/courses")
        .then((r) => r.json())
        .then(setCourses),
    ];
    if (me.role === "ADMIN") {
      loads.push(
        fetch("/api/students")
          .then((r) => r.json())
          .then((s) => {
            setStudents(s);
            if (!studentId && s[0]) setStudentId(s[0].id);
          }),
      );
    } else if (me.studentId) {
      loads.push(
        fetch("/api/students")
          .then((r) => r.json())
          .then((s: Student[]) => {
            setStudents(s.filter((x) => x.id === me.studentId));
          }),
      );
    }
    Promise.all(loads);
  }, [me, studentId]);

  const student = students.find((s) => s.id === studentId);
  const allowedCourses = courses.filter((c) => {
    if (!student?.group) return me?.role === "ADMIN";
    return c.groups.some((g) => g.groupId === student.group!.id);
  });

  useEffect(() => {
    const first = allowedCourses[0]?.subdomains[0];
    if (
      first &&
      !allowedCourses.some((c) =>
        c.subdomains.some((sd) => sd.id === subdomainId),
      )
    ) {
      setSubdomainId(first.id);
    }
  }, [studentId, allowedCourses, subdomainId]);

  const loadNext = useCallback(
    async (exclude: string[] = seen) => {
      if (!studentId || !subdomainId) return;
      setBusy(true);
      setError(null);
      setFeedback(null);
      setAnswer("");
      try {
        const res = await fetch("/api/practice/next", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId,
            subdomainId,
            excludeItemIds: exclude,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load");
        setPayload(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error");
      } finally {
        setBusy(false);
      }
    },
    [studentId, subdomainId, seen],
  );

  useEffect(() => {
    setSeen([]);
    setPayload(null);
  }, [studentId, subdomainId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!payload?.item) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/practice/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          itemId: payload.item.id,
          answer,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Grading failed");
      setFeedback({
        correct: data.correct,
        thetaAfter: data.thetaAfter,
        pCorrect: data.pCorrect,
      });
      setSeen((prev) => [...prev, payload.item!.id]);
      const s = await fetch("/api/students").then((r) => r.json());
      if (me?.role === "STUDENT" && me.studentId) {
        setStudents(s.filter((x: Student) => x.id === me.studentId));
      } else {
        setStudents(s);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  const ability = student?.abilities.find(
    (a) => a.subdomain.id === subdomainId,
  );

  if (!me) {
    return <p className="text-[var(--muted)]">Loading session…</p>;
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1
          className="text-3xl tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          My lessons
        </h1>
        <p className="mt-2 max-w-xl text-[var(--muted)]">
          {me.role === "STUDENT"
            ? `Hello, ${me.name}. The system will pick an item for your current level.`
            : "Admin mode: you can take a lesson on behalf of any student."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {me.role === "ADMIN" ? (
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-[var(--muted)]">Student</span>
            <select
              className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.group ? ` · ${s.group.name}` : ""}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-[var(--muted)]">Student</span>
            <p className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2">
              {student?.name ?? me.name}
              {student?.group ? ` · ${student.group.name}` : ""}
            </p>
          </div>
        )}
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-[var(--muted)]">Topic</span>
          <select
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
            value={subdomainId}
            onChange={(e) => setSubdomainId(e.target.value)}
          >
            {allowedCourses.map((c) => (
              <optgroup key={c.id} label={c.title}>
                {c.subdomains.map((sd) => (
                  <option key={sd.id} value={sd.id}>
                    {sd.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--muted)]">
        <span>
          Level ≈{" "}
          <strong className="font-mono text-[var(--ink)]">
            {(ability?.theta ?? payload?.theta ?? 0).toFixed(3)}
          </strong>
        </span>
        {payload?.pCorrect != null && (
          <span>
            Expected success ≈{" "}
            <strong className="font-mono text-[var(--ink)]">
              {(payload.pCorrect * 100).toFixed(0)}%
            </strong>
          </span>
        )}
        <button
          type="button"
          disabled={busy || !studentId || !subdomainId}
          onClick={() => loadNext(seen)}
          className="ml-auto bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {payload?.item ? "Next item" : "Start item"}
        </button>
      </div>

      {error && (
        <p className="text-sm text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}

      {payload && !payload.item && (
        <p className="text-[var(--muted)]">
          No unseen items left in this topic.
        </p>
      )}

      {payload?.item && (
        <article className="border border-[var(--line)] bg-[var(--surface)] px-6 py-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
            {payload.item.title}
            <span className="ml-3 font-mono normal-case tracking-normal">
              difficulty {payload.item.difficulty.toFixed(2)}
            </span>
          </p>
          <div className="mt-4">
            <ItemContent content={payload.item.stem} />
          </div>

          <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
            {payload.promptSpec?.type === "mcq" ? (
              <div className="flex flex-col gap-2">
                {payload.promptSpec.options.map((opt) => (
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
                  payload.promptSpec?.type === "numeric"
                    ? "Numeric answer"
                    : "Answer"
                }
                required
              />
            )}
            <button
              type="submit"
              disabled={busy || !!feedback}
              className="self-start border border-[var(--ink)] px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Check
            </button>
          </form>

          {feedback && (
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
              <p className="mt-1 text-[var(--muted)]">
                Predicted success was ≈{(feedback.pCorrect * 100).toFixed(0)}%.
                New level:{" "}
                <span className="font-mono text-[var(--ink)]">
                  {feedback.thetaAfter.toFixed(3)}
                </span>
              </p>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
