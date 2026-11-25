"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Group = {
  id: string;
  name: string;
  parentId: string | null;
  _count: { students: number; children: number };
};

type Test = {
  id: string;
  title: string;
  demoEnabled: boolean;
  demoToken: string | null;
};

type Course = { id: string; title: string };

type Assignment = {
  id: string;
  group: { name: string };
  test: { title: string } | null;
  course: { title: string } | null;
};

export default function TeacherPage() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [assignGroupId, setAssignGroupId] = useState("");
  const [assignMode, setAssignMode] = useState<"test" | "course">("course");
  const [assignTargetId, setAssignTargetId] = useState("");
  const [subName, setSubName] = useState("");
  const [subParent, setSubParent] = useState("");
  const [inviteGroupId, setInviteGroupId] = useState("");
  const [lastInvite, setLastInvite] = useState<string | null>(null);

  async function reload() {
    const [g, t, c, a] = await Promise.all([
      fetch("/api/groups").then((r) => r.json()),
      fetch("/api/tests").then((r) => r.json()),
      fetch("/api/courses").then((r) => r.json()),
      fetch("/api/assignments").then((r) => r.json()),
    ]);
    setGroups(g);
    setTests(t.tests ?? t);
    setCourses(c);
    setAssignments(a);
    if (!assignGroupId && g[0]) setAssignGroupId(g[0].id);
    if (!subParent && g[0]) setSubParent(g[0].id);
    if (!inviteGroupId && g[0]) setInviteGroupId(g[0].id);
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createAssignment(e: React.FormEvent) {
    e.preventDefault();
    const body =
      assignMode === "test"
        ? { groupId: assignGroupId, testId: assignTargetId }
        : { groupId: assignGroupId, courseId: assignTargetId };
    const res = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setMsg(res.ok ? "Assignment created" : data.error);
    reload();
  }

  async function createSubgroup(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: subName, parentId: subParent }),
    });
    setMsg(res.ok ? "Subgroup created" : "Failed");
    setSubName("");
    reload();
  }

  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId: inviteGroupId, maxUses: 30 }),
    });
    const data = await res.json();
    if (res.ok) {
      setLastInvite(data.token);
      setMsg("Invite created");
    } else setMsg(data.error);
  }

  async function runDemo(testId: string) {
    const res = await fetch("/api/attempts/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testId, isDemo: true }),
    });
    const data = await res.json();
    if (res.ok) router.push(`/attempt/${data.attemptId}`);
    else setMsg(data.error);
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1
          className="text-3xl tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Teaching
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Assign courses or tests, manage subgroups and invites, view results
          later.
        </p>
      </div>
      {msg && <p className="text-sm text-[var(--accent)]">{msg}</p>}

      <section className="grid gap-8 lg:grid-cols-2">
        <form onSubmit={createAssignment} className="flex flex-col gap-3">
          <h2
            className="text-lg"
            style={{ fontFamily: "var(--font-display)" }}
          >
            New assignment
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
          <div className="flex gap-3 text-sm">
            <label className="flex items-center gap-1">
              <input
                type="radio"
                checked={assignMode === "course"}
                onChange={() => {
                  setAssignMode("course");
                  setAssignTargetId(courses[0]?.id ?? "");
                }}
              />
              Course
            </label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                checked={assignMode === "test"}
                onChange={() => {
                  setAssignMode("test");
                  setAssignTargetId(tests[0]?.id ?? "");
                }}
              />
              Test
            </label>
          </div>
          <select
            className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
            value={assignTargetId}
            onChange={(e) => setAssignTargetId(e.target.value)}
          >
            {(assignMode === "course" ? courses : tests).map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="self-start bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            Assign
          </button>
        </form>

        <div className="flex flex-col gap-6">
          <form onSubmit={createSubgroup} className="flex flex-col gap-2">
            <h2
              className="text-lg"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Subgroup
            </h2>
            <select
              className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
              value={subParent}
              onChange={(e) => setSubParent(e.target.value)}
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  Under: {g.name}
                </option>
              ))}
            </select>
            <input
              className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
              placeholder="Subgroup name"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              required
            />
            <button
              type="submit"
              className="self-start border border-[var(--ink)] px-4 py-2 text-sm font-semibold"
            >
              Create
            </button>
          </form>

          <form onSubmit={createInvite} className="flex flex-col gap-2">
            <h2
              className="text-lg"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Invite link
            </h2>
            <select
              className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
              value={inviteGroupId}
              onChange={(e) => setInviteGroupId(e.target.value)}
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="self-start border border-[var(--ink)] px-4 py-2 text-sm font-semibold"
            >
              Generate
            </button>
            {lastInvite && (
              <p className="font-mono text-sm break-all">
                /register?invite={lastInvite}
              </p>
            )}
          </form>
        </div>
      </section>

      <section>
        <h2
          className="text-lg"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Current assignments
        </h2>
        <ul className="mt-3 flex flex-col gap-2 text-sm">
          {assignments.map((a) => (
            <li key={a.id} className="border border-[var(--line)] px-3 py-2">
              {a.group.name} ← {a.course?.title ?? a.test?.title}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2
          className="text-lg"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Algorithm demo
        </h2>
        <ul className="mt-3 flex flex-col gap-2">
          {tests.map((t) => (
            <li
              key={t.id}
              className="flex items-center justify-between gap-3 border border-[var(--line)] px-3 py-2 text-sm"
            >
              <span>{t.title}</span>
              <button
                type="button"
                onClick={() => runDemo(t.id)}
                className="text-[var(--accent)] underline-offset-2 hover:underline"
              >
                Run sandbox
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
