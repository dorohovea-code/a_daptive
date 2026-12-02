"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CabinetPage,
  CabinetSection,
  CabinetStatGrid,
} from "@/components/RoleCabinet";

type Counts = {
  groups: number;
  assignments: number;
  tests: number;
  courses: number;
};

export default function TeacherOverviewPage() {
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/groups").then((r) => r.json()),
      fetch("/api/assignments").then((r) => r.json()),
      fetch("/api/tests").then((r) => r.json()),
      fetch("/api/courses").then((r) => r.json()),
    ]).then(([g, a, t, c]) => {
      setCounts({
        groups: Array.isArray(g) ? g.length : 0,
        assignments: Array.isArray(a) ? a.length : 0,
        tests: Array.isArray(t.tests) ? t.tests.length : Array.isArray(t) ? t.length : 0,
        courses: Array.isArray(c) ? c.length : 0,
      });
    });
  }, []);

  return (
    <CabinetPage
      title="Overview"
      lead="Assign courses and tests, grow subgroups, and try adaptive demos without leaving teaching mode."
    >
      <CabinetStatGrid
        items={[
          {
            label: "Groups",
            value: counts?.groups ?? "—",
            href: "/teacher/groups",
          },
          {
            label: "Assignments",
            value: counts?.assignments ?? "—",
            href: "/teacher/assignments",
          },
          {
            label: "Available tests",
            value: counts?.tests ?? "—",
            href: "/teacher/demo",
          },
          {
            label: "Courses",
            value: counts?.courses ?? "—",
            href: "/teacher/assignments",
          },
        ]}
      />

      <div className="cabinet-form-grid">
        <CabinetSection
          title="Assign work"
          lead="Send a course or a single test to a group."
        >
          <Link href="/teacher/assignments" className="app-btn app-btn--primary">
            Open assignments
          </Link>
        </CabinetSection>
        <CabinetSection
          title="Class structure"
          lead="Create subgroups and share invite links."
        >
          <Link href="/teacher/groups" className="app-btn app-btn--ghost">
            Manage groups
          </Link>
        </CabinetSection>
        <CabinetSection
          title="Algorithm sandbox"
          lead="Preview how an adaptive test feels for a student."
        >
          <Link href="/teacher/demo" className="app-btn app-btn--ghost">
            Run sandbox
          </Link>
        </CabinetSection>
      </div>
    </CabinetPage>
  );
}
