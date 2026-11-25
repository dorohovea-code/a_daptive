"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ItemContent } from "@/components/ItemContent";

type Domain = {
  id: string;
  title: string;
  parentId: string | null;
  _count: { items: number; children: number };
};

type Item = {
  id: string;
  title: string;
  difficulty: number;
  domain: { title: string };
};

type Test = {
  id: string;
  title: string;
  algorithmId: string;
  demoEnabled: boolean;
  demoToken: string | null;
  _count: { items: number };
  courses: { course: { title: string } }[];
};

type Course = { id: string; title: string };

export default function MethodistPage() {
  const router = useRouter();
  const [domains, setDomains] = useState<Domain[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [algorithms, setAlgorithms] = useState<{ id: string; label: string }[]>(
    [],
  );
  const [msg, setMsg] = useState<string | null>(null);

  const leaves = domains.filter((d) => d._count.children === 0);

  const [itemForm, setItemForm] = useState({
    domainId: "",
    title: "",
    stem: "",
    difficulty: 0,
    answerSpec:
      '{\n  "type": "numeric",\n  "answer": 0,\n  "tolerance": 0\n}',
  });

  const [testForm, setTestForm] = useState({
    title: "",
    instruction: "",
    algorithmId: "elo-rasch-1pl",
    maxItemsPerAttempt: 5,
    maxAttempts: 3,
    itemIds: [] as string[],
    courseIds: [] as string[],
    demoEnabled: true,
  });

  async function reload() {
    const [d, i, t, c] = await Promise.all([
      fetch("/api/domains").then((r) => r.json()),
      fetch("/api/items").then((r) => r.json()),
      fetch("/api/tests").then((r) => r.json()),
      fetch("/api/courses").then((r) => r.json()),
    ]);
    setDomains(d);
    setItems(i);
    setTests(t.tests ?? []);
    setAlgorithms(t.algorithms ?? []);
    setCourses(c);
    if (!itemForm.domainId && d.find((x: Domain) => x._count.children === 0)) {
      setItemForm((f) => ({
        ...f,
        domainId: d.find((x: Domain) => x._count.children === 0).id,
      }));
    }
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createItem(e: React.FormEvent) {
    e.preventDefault();
    let parsed: unknown;
    try {
      parsed = JSON.parse(itemForm.answerSpec);
    } catch {
      setMsg("Invalid answerSpec JSON");
      return;
    }
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...itemForm, answerSpec: parsed }),
    });
    setMsg(res.ok ? "Item created" : "Failed");
    if (res.ok) {
      setItemForm((f) => ({ ...f, title: "", stem: "" }));
      reload();
    }
  }

  async function createTest(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testForm),
    });
    setMsg(res.ok ? "Test created" : "Failed");
    if (res.ok) reload();
  }

  async function copyTest(id: string) {
    const res = await fetch(`/api/tests/${id}/copy`, { method: "POST" });
    setMsg(res.ok ? "Test copied — change algorithm on the copy if needed" : "Copy failed");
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
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1
          className="text-3xl tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Content
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Domains, items, tests, and algorithm demo sandbox.
        </p>
      </div>
      {msg && <p className="text-sm text-[var(--accent)]">{msg}</p>}

      <section className="grid gap-8 lg:grid-cols-2">
        <form onSubmit={createItem} className="flex flex-col gap-3">
          <h2
            className="text-lg"
            style={{ fontFamily: "var(--font-display)" }}
          >
            New item (leaf domain)
          </h2>
          <select
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
            value={itemForm.domainId}
            onChange={(e) =>
              setItemForm({ ...itemForm, domainId: e.target.value })
            }
          >
            {leaves.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
          <input
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
            placeholder="Title"
            value={itemForm.title}
            onChange={(e) =>
              setItemForm({ ...itemForm, title: e.target.value })
            }
            required
          />
          <textarea
            className="min-h-28 border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-sm"
            placeholder="Stem"
            value={itemForm.stem}
            onChange={(e) =>
              setItemForm({ ...itemForm, stem: e.target.value })
            }
            required
          />
          <input
            type="number"
            step="0.1"
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono"
            value={itemForm.difficulty}
            onChange={(e) =>
              setItemForm({
                ...itemForm,
                difficulty: Number(e.target.value),
              })
            }
          />
          <textarea
            className="min-h-24 border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-sm"
            value={itemForm.answerSpec}
            onChange={(e) =>
              setItemForm({ ...itemForm, answerSpec: e.target.value })
            }
          />
          <button
            type="submit"
            className="self-start bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            Save item
          </button>
          {itemForm.stem && (
            <div className="border border-[var(--line)] bg-white px-3 py-2">
              <ItemContent content={itemForm.stem} />
            </div>
          )}
        </form>

        <form onSubmit={createTest} className="flex flex-col gap-3">
          <h2
            className="text-lg"
            style={{ fontFamily: "var(--font-display)" }}
          >
            New test
          </h2>
          <input
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
            placeholder="Title"
            value={testForm.title}
            onChange={(e) =>
              setTestForm({ ...testForm, title: e.target.value })
            }
            required
          />
          <textarea
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
            placeholder="Instruction"
            value={testForm.instruction}
            onChange={(e) =>
              setTestForm({ ...testForm, instruction: e.target.value })
            }
          />
          <select
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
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
          <fieldset className="max-h-40 overflow-auto border border-[var(--line)] px-3 py-2 text-sm">
            <legend className="px-1 text-[var(--muted)]">Items</legend>
            {items.map((it) => (
              <label key={it.id} className="flex gap-2 py-0.5">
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
          <fieldset className="border border-[var(--line)] px-3 py-2 text-sm">
            <legend className="px-1 text-[var(--muted)]">Courses (optional)</legend>
            {courses.map((c) => (
              <label key={c.id} className="flex gap-2 py-0.5">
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
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={testForm.demoEnabled}
              onChange={(e) =>
                setTestForm({ ...testForm, demoEnabled: e.target.checked })
              }
            />
            Enable public demo token
          </label>
          <button
            type="submit"
            className="self-start bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            Save test
          </button>
        </form>
      </section>

      <section>
        <h2
          className="text-lg"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Tests
        </h2>
        <ul className="mt-3 flex flex-col gap-2">
          {tests.map((t) => (
            <li
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-3 border border-[var(--line)] px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium">{t.title}</p>
                <p className="text-xs text-[var(--muted)]">
                  {t.algorithmId} · {t._count.items} items
                  {t.courses.length > 0 &&
                    ` · ${t.courses.map((c) => c.course.title).join(", ")}`}
                  {t.demoToken && (
                    <> · demo /demo/{t.demoToken}</>
                  )}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => demo(t.id)}
                  className="text-[var(--accent)] underline-offset-2 hover:underline"
                >
                  Demo
                </button>
                <button
                  type="button"
                  onClick={() => copyTest(t.id)}
                  className="underline-offset-2 hover:underline"
                >
                  Copy
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
