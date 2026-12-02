"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Item = {
  id: string;
  title: string;
  domain: { title: string };
};

type Course = { id: string; title: string };

type Test = {
  id: string;
  title: string;
  algorithmId: string;
  demoEnabled: boolean;
  demoToken: string | null;
  _count: { items: number };
  courses: { course: { title: string } }[];
};

export default function MethodistTestsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [algorithms, setAlgorithms] = useState<{ id: string; label: string }[]>(
    [],
  );
  const [msg, setMsg] = useState<string | null>(null);

  const [testForm, setTestForm] = useState({
    title: "",
    instruction: "",
    algorithmId: "elo-rasch-1pl",
    maxItemsPerAttempt: 5,
    maxAttempts: 3,
    timeLimitSec: "",
    itemIds: [] as string[],
    courseIds: [] as string[],
    demoEnabled: true,
  });

  async function reload() {
    const [i, t, c] = await Promise.all([
      fetch("/api/items").then((r) => r.json()),
      fetch("/api/tests").then((r) => r.json()),
      fetch("/api/courses").then((r) => r.json()),
    ]);
    setItems(i);
    setTests(t.tests ?? []);
    setAlgorithms(t.algorithms ?? []);
    setCourses(c);
  }

  useEffect(() => {
    reload();
  }, []);

  async function createTest(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testForm),
    });
    setMsg(res.ok ? "Test created" : "Failed");
    if (res.ok) {
      setTestForm((f) => ({
        ...f,
        title: "",
        instruction: "",
        timeLimitSec: "",
        itemIds: [],
        courseIds: [],
      }));
      reload();
    }
  }

  async function copyTest(id: string) {
    const res = await fetch(`/api/tests/${id}/copy`, { method: "POST" });
    setMsg(
      res.ok
        ? "Test copied — change algorithm on the copy if needed"
        : "Copy failed",
    );
    reload();
  }

  async function demo(id: string) {
    const res = await fetch("/api/attempts/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testId: id, isDemo: true }),
    });
    const data = await res.json();
    if (res.ok) router.push(`/attempt/${data.attemptId}`);
    else setMsg(data.error);
  }

  return (
    <CabinetPage
      title="Tests"
      lead="Assemble items into adaptive tests, attach courses, and run demos."
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <CabinetSection title="New test">
        <form onSubmit={createTest} className="cabinet-form cabinet-form--wide">
          <div className="cabinet-form-grid">
            <label className="cabinet-label">
              Title
              <input
                className="app-field"
                value={testForm.title}
                onChange={(e) =>
                  setTestForm({ ...testForm, title: e.target.value })
                }
                required
              />
            </label>
            <label className="cabinet-label">
              Algorithm
              <select
                className="app-field"
                value={testForm.algorithmId}
                onChange={(e) =>
                  setTestForm({ ...testForm, algorithmId: e.target.value })
                }
              >
                {algorithms.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="cabinet-label">
            Instruction
            <textarea
              className="app-field min-h-20"
              value={testForm.instruction}
              onChange={(e) =>
                setTestForm({ ...testForm, instruction: e.target.value })
              }
            />
          </label>
          <div className="cabinet-form-grid">
            <label className="cabinet-label">
              Max items per attempt
              <input
                type="number"
                min={1}
                className="app-field font-mono"
                value={testForm.maxItemsPerAttempt}
                onChange={(e) =>
                  setTestForm({
                    ...testForm,
                    maxItemsPerAttempt: Number(e.target.value),
                  })
                }
              />
            </label>
            <label className="cabinet-label">
              Attempt time limit (sec) <span>(optional)</span>
              <input
                type="number"
                min={1}
                className="app-field font-mono"
                value={testForm.timeLimitSec}
                onChange={(e) =>
                  setTestForm({ ...testForm, timeLimitSec: e.target.value })
                }
                placeholder="e.g. 600"
              />
            </label>
          </div>
          <div className="cabinet-form-grid">
            <fieldset className="cabinet-check-list">
              <legend className="px-1 text-xs text-[var(--muted)]">Items</legend>
              {items.map((it) => (
                <label key={it.id}>
                  <input
                    type="checkbox"
                    checked={testForm.itemIds.includes(it.id)}
                    onChange={(e) => {
                      setTestForm((f) => ({
                        ...f,
                        itemIds: e.target.checked
                          ? [...f.itemIds, it.id]
                          : f.itemIds.filter((x) => x !== it.id),
                      }));
                    }}
                  />
                  {it.title} · {it.domain.title}
                </label>
              ))}
            </fieldset>
            <fieldset className="cabinet-check-list">
              <legend className="px-1 text-xs text-[var(--muted)]">
                Courses (optional)
              </legend>
              {courses.map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={testForm.courseIds.includes(c.id)}
                    onChange={(e) => {
                      setTestForm((f) => ({
                        ...f,
                        courseIds: e.target.checked
                          ? [...f.courseIds, c.id]
                          : f.courseIds.filter((x) => x !== c.id),
                      }));
                    }}
                  />
                  {c.title}
                </label>
              ))}
            </fieldset>
          </div>
          <label className="flex items-center gap-2 text-sm font-normal">
            <input
              type="checkbox"
              checked={testForm.demoEnabled}
              onChange={(e) =>
                setTestForm({ ...testForm, demoEnabled: e.target.checked })
              }
            />
            Enable public demo token
          </label>
          <button type="submit" className="app-btn app-btn--primary self-start">
            Save test
          </button>
        </form>
      </CabinetSection>

      <CabinetSection title="Published tests" lead={`${tests.length} total`}>
        {tests.length === 0 ? (
          <p className="cabinet-empty">No tests yet.</p>
        ) : (
          <ul className="cabinet-list">
            {tests.map((t) => (
              <li key={t.id} className="cabinet-row">
                <div>
                  <strong>{t.title}</strong>
                  <p className="cabinet-row__meta">
                    {t.algorithmId} · {t._count.items} items
                    {t.courses.length > 0 &&
                      ` · ${t.courses.map((c) => c.course.title).join(", ")}`}
                    {t.demoToken && ` · /demo/${t.demoToken}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="app-btn app-btn--primary"
                    onClick={() => demo(t.id)}
                  >
                    Demo
                  </button>
                  <button
                    type="button"
                    className="app-btn app-btn--ghost"
                    onClick={() => copyTest(t.id)}
                  >
                    Copy
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CabinetSection>
    </CabinetPage>
  );
}
