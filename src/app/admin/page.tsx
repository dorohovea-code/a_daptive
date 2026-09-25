"use client";

import { useEffect, useState } from "react";
import { ItemContent } from "@/components/ItemContent";

type Course = {
  id: string;
  title: string;
  slug: string;
  description: string;
  subdomains: {
    id: string;
    title: string;
    slug: string;
    _count: { items: number };
  }[];
  groups: { group: { id: string; name: string } }[];
};

type Group = {
  id: string;
  name: string;
  courses: { courseId: string; course: { id: string; title: string } }[];
  students: { id: string; name: string; email: string }[];
  _count: { students: number };
};

type Item = {
  id: string;
  title: string;
  stem: string;
  difficulty: number;
  answerSpec: string;
  subdomain: {
    title: string;
    course: { title: string };
  };
};

export default function AdminPage() {
  const [tab, setTab] = useState<"courses" | "groups" | "items">("courses");
  const [courses, setCourses] = useState<Course[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const [newItem, setNewItem] = useState({
    subdomainId: "",
    title: "",
    stem: "",
    difficulty: 0,
    answerSpec: '{\n  "type": "numeric",\n  "answer": 0,\n  "tolerance": 0\n}',
  });

  const [newGroupName, setNewGroupName] = useState("");
  const [assignGroupId, setAssignGroupId] = useState("");
  const [assignCourseIds, setAssignCourseIds] = useState<string[]>([]);

  async function reload() {
    const [c, g, i] = await Promise.all([
      fetch("/api/courses").then((r) => r.json()),
      fetch("/api/groups").then((r) => r.json()),
      fetch("/api/items").then((r) => r.json()),
    ]);
    setCourses(c);
    setGroups(g);
    setItems(i);
    if (!newItem.subdomainId && c[0]?.subdomains[0]) {
      setNewItem((prev) => ({
        ...prev,
        subdomainId: c[0].subdomains[0].id,
      }));
    }
    if (!assignGroupId && g[0]) {
      setAssignGroupId(g[0].id);
      setAssignCourseIds(g[0].courses.map((x: { courseId: string }) => x.courseId));
    }
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const g = groups.find((x) => x.id === assignGroupId);
    if (g) setAssignCourseIds(g.courses.map((c) => c.courseId));
  }, [assignGroupId, groups]);

  async function createItem(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(newItem.answerSpec);
    } catch {
      setMessage("answerSpec: invalid JSON");
      return;
    }
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newItem, answerSpec: parsed }),
    });
    if (!res.ok) {
      setMessage("Could not create item");
      return;
    }
    setMessage("Item created");
    setNewItem((prev) => ({
      ...prev,
      title: "",
      stem: "",
    }));
    reload();
  }

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newGroupName }),
    });
    setNewGroupName("");
    setMessage("Group created");
    reload();
  }

  async function saveAssignment(e: React.FormEvent) {
    e.preventDefault();
    await fetch(`/api/groups/${assignGroupId}/courses`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseIds: assignCourseIds }),
    });
    setMessage("Group courses updated");
    reload();
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1
          className="text-3xl tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Admin
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Courses, items (Markdown + KaTeX + graphs), and assigning courses to groups.
        </p>
      </div>

      <div className="flex gap-2 border-b border-[var(--line)]">
        {(
          [
            ["courses", "Courses"],
            ["items", "Items"],
            ["groups", "Groups"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className="border-b-2 px-3 py-2 text-sm font-medium"
            style={{
              borderColor: tab === id ? "var(--accent)" : "transparent",
              color: tab === id ? "var(--accent)" : "var(--muted)",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {message && (
        <p className="text-sm text-[var(--accent)]" role="status">
          {message}
        </p>
      )}

      {tab === "courses" && (
        <ul className="flex flex-col gap-4">
          {courses.map((c) => (
            <li
              key={c.id}
              className="border border-[var(--line)] bg-[var(--surface)] px-5 py-4"
            >
              <h2
                className="text-xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {c.title}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">{c.description}</p>
              <ul className="mt-3 flex flex-wrap gap-3 text-sm">
                {c.subdomains.map((sd) => (
                  <li
                    key={sd.id}
                    className="border border-[var(--line)] px-2 py-1"
                  >
                    {sd.title} · {sd._count.items} items
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-[var(--muted)]">
                Groups:{" "}
                {c.groups.map((g) => g.group.name).join(", ") || "—"}
              </p>
            </li>
          ))}
        </ul>
      )}

      {tab === "items" && (
        <div className="grid gap-8 lg:grid-cols-2">
          <form onSubmit={createItem} className="flex flex-col gap-3">
            <h2
              className="text-lg"
              style={{ fontFamily: "var(--font-display)" }}
            >
              New item
            </h2>
            <label className="text-sm">
              <span className="text-[var(--muted)]">Topic</span>
              <select
                className="mt-1 w-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
                value={newItem.subdomainId}
                onChange={(e) =>
                  setNewItem({ ...newItem, subdomainId: e.target.value })
                }
              >
                {courses.map((c) => (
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
            <input
              className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
              placeholder="Title"
              value={newItem.title}
              onChange={(e) =>
                setNewItem({ ...newItem, title: e.target.value })
              }
              required
            />
            <textarea
              className="min-h-40 border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-sm"
              placeholder="Stem (Markdown, $formulas$, :::graph ... :::)"
              value={newItem.stem}
              onChange={(e) =>
                setNewItem({ ...newItem, stem: e.target.value })
              }
              required
            />
            <label className="text-sm">
              <span className="text-[var(--muted)]">Difficulty b (logit)</span>
              <input
                type="number"
                step="0.1"
                className="mt-1 w-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono"
                value={newItem.difficulty}
                onChange={(e) =>
                  setNewItem({
                    ...newItem,
                    difficulty: Number(e.target.value),
                  })
                }
              />
            </label>
            <textarea
              className="min-h-28 border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-sm"
              value={newItem.answerSpec}
              onChange={(e) =>
                setNewItem({ ...newItem, answerSpec: e.target.value })
              }
              required
            />
            <button
              type="submit"
              className="self-start bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              Save
            </button>
            {newItem.stem && (
              <div className="mt-2 border border-[var(--line)] bg-white px-4 py-3">
                <p className="mb-2 text-xs uppercase tracking-wider text-[var(--muted)]">
                  Preview
                </p>
                <ItemContent content={newItem.stem} />
              </div>
            )}
          </form>

          <ul className="flex max-h-[70vh] flex-col gap-3 overflow-auto">
            {items.map((it) => (
              <li
                key={it.id}
                className="border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm"
              >
                <p className="font-medium">{it.title}</p>
                <p className="text-xs text-[var(--muted)]">
                  {it.subdomain.course.title} · {it.subdomain.title} · b=
                  <span className="font-mono text-[var(--ink)]">
                    {it.difficulty.toFixed(2)}
                  </span>
                  <span className="ml-2 text-[var(--accent)]">
                    {it.difficulty < -0.5
                      ? "easy"
                      : it.difficulty <= 1
                        ? "medium"
                        : "hard"}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "groups" && (
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <form onSubmit={createGroup} className="flex gap-2">
              <input
                className="flex-1 border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
                placeholder="Group name"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                required
              />
              <button
                type="submit"
                className="bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
              >
                Create
              </button>
            </form>

            <form onSubmit={saveAssignment} className="flex flex-col gap-3">
              <h2
                className="text-lg"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Assign courses
              </h2>
              <select
                className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
                value={assignGroupId}
                onChange={(e) => setAssignGroupId(e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              <fieldset className="flex flex-col gap-2">
                {courses.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={assignCourseIds.includes(c.id)}
                      onChange={(e) => {
                        setAssignCourseIds((prev) =>
                          e.target.checked
                            ? [...prev, c.id]
                            : prev.filter((id) => id !== c.id),
                        );
                      }}
                    />
                    {c.title}
                  </label>
                ))}
              </fieldset>
              <button
                type="submit"
                className="self-start border border-[var(--ink)] px-4 py-2 text-sm font-semibold"
              >
                Save assignment
              </button>
            </form>
          </div>

          <ul className="flex flex-col gap-3">
            {groups.map((g) => (
              <li
                key={g.id}
                className="border border-[var(--line)] bg-[var(--surface)] px-4 py-3"
              >
                <p
                  className="text-lg"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {g.name}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Courses:{" "}
                  {g.courses.map((c) => c.course.title).join(", ") || "—"}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Students ({g._count.students}):{" "}
                  {g.students.map((s) => s.name).join(", ") || "—"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
