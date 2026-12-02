"use client";

import { useEffect, useState } from "react";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Group = { id: string; name: string };
type Test = { id: string; title: string };
type Course = { id: string; title: string };
type Assignment = {
  id: string;
  group: { name: string };
  test: { title: string } | null;
  course: { title: string } | null;
};

export default function TeacherAssignmentsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [assignGroupId, setAssignGroupId] = useState("");
  const [assignMode, setAssignMode] = useState<"test" | "course">("course");
  const [assignTargetId, setAssignTargetId] = useState("");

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
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const list = assignMode === "course" ? courses : tests;
    if (list[0] && !list.some((x) => x.id === assignTargetId)) {
      setAssignTargetId(list[0].id);
    }
  }, [assignMode, courses, tests, assignTargetId]);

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

  return (
    <CabinetPage
      title="Assignments"
      lead="Give a group a full course or a single adaptive test."
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <div className="cabinet-form-grid">
        <CabinetSection title="New assignment">
          <form onSubmit={createAssignment} className="cabinet-form">
            <label className="cabinet-label">
              Group
              <select
                className="app-field"
                value={assignGroupId}
                onChange={(e) => setAssignGroupId(e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2 font-normal">
                <input
                  type="radio"
                  checked={assignMode === "course"}
                  onChange={() => setAssignMode("course")}
                />
                Course
              </label>
              <label className="flex items-center gap-2 font-normal">
                <input
                  type="radio"
                  checked={assignMode === "test"}
                  onChange={() => setAssignMode("test")}
                />
                Test
              </label>
            </div>
            <label className="cabinet-label">
              {assignMode === "course" ? "Course" : "Test"}
              <select
                className="app-field"
                value={assignTargetId}
                onChange={(e) => setAssignTargetId(e.target.value)}
              >
                {(assignMode === "course" ? courses : tests).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="app-btn app-btn--primary self-start">
              Assign
            </button>
          </form>
        </CabinetSection>

        <CabinetSection
          title="Current assignments"
          lead={`${assignments.length} active`}
        >
          {assignments.length === 0 ? (
            <p className="cabinet-empty">No assignments yet.</p>
          ) : (
            <ul className="cabinet-list">
              {assignments.map((a) => (
                <li key={a.id} className="cabinet-row">
                  <span>
                    <strong>{a.group.name}</strong>
                    <span className="cabinet-row__meta">
                      {" "}
                      ← {a.course?.title ?? a.test?.title}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CabinetSection>
      </div>
    </CabinetPage>
  );
}
