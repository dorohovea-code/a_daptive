"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CabinetPage,
  CabinetSection,
  CabinetStatGrid,
} from "@/components/RoleCabinet";

type Counts = {
  domains: number;
  items: number;
  tests: number;
  courses: number;
};

export default function MethodistOverviewPage() {
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/domains").then((r) => r.json()),
      fetch("/api/items").then((r) => r.json()),
      fetch("/api/tests").then((r) => r.json()),
      fetch("/api/courses").then((r) => r.json()),
    ]).then(([d, i, t, c]) => {
      setCounts({
        domains: Array.isArray(d) ? d.length : 0,
        items: Array.isArray(i) ? i.length : 0,
        tests: Array.isArray(t.tests) ? t.tests.length : 0,
        courses: Array.isArray(c) ? c.length : 0,
      });
    });
  }, []);

  return (
    <CabinetPage
      title="Overview"
      lead="Build the content bank in order: domains → items → tests → courses."
    >
      <CabinetStatGrid
        items={[
          {
            label: "Domains",
            value: counts?.domains ?? "—",
            href: "/methodist/domains",
          },
          {
            label: "Items",
            value: counts?.items ?? "—",
            href: "/methodist/items",
          },
          {
            label: "Tests",
            value: counts?.tests ?? "—",
            href: "/methodist/tests",
          },
          {
            label: "Courses",
            value: counts?.courses ?? "—",
            href: "/methodist/courses",
          },
        ]}
      />

      <div className="cabinet-form-grid">
        <CabinetSection title="Domains" lead="Leaf domains hold items.">
          <Link href="/methodist/domains" className="app-btn app-btn--ghost">
            Manage domains
          </Link>
        </CabinetSection>
        <CabinetSection title="Items" lead="Create stems with answer specs.">
          <Link href="/methodist/items" className="app-btn app-btn--primary">
            New item
          </Link>
        </CabinetSection>
        <CabinetSection title="Tests" lead="Wire items to an algorithm.">
          <Link href="/methodist/tests" className="app-btn app-btn--ghost">
            Build tests
          </Link>
        </CabinetSection>
        <CabinetSection title="Courses" lead="Bundle tests for teachers.">
          <Link href="/methodist/courses" className="app-btn app-btn--ghost">
            Manage courses
          </Link>
        </CabinetSection>
      </div>
    </CabinetPage>
  );
}
