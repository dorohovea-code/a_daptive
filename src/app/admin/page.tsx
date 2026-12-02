"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CabinetPage,
  CabinetSection,
  CabinetStatGrid,
} from "@/components/RoleCabinet";

export default function AdminOverviewPage() {
  const [groupCount, setGroupCount] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/groups")
      .then((r) => r.json())
      .then((g) => setGroupCount(Array.isArray(g) ? g.length : 0));
  }, []);

  return (
    <CabinetPage
      title="Overview"
      lead="System administration. Switch role in the header to open Content or Teaching cabinets."
    >
      <CabinetStatGrid
        items={[
          {
            label: "Groups",
            value: groupCount ?? "—",
            href: "/admin/groups",
          },
        ]}
      />

      <div className="cabinet-form-grid">
        <CabinetSection
          title="Group hierarchy"
          lead="Create root groups and nested cohorts."
        >
          <Link href="/admin/groups" className="app-btn app-btn--primary">
            Manage groups
          </Link>
        </CabinetSection>
        <CabinetSection
          title="Content & teaching"
          lead="Admins can open both cabinets directly, or switch active role in the header."
        >
          <div className="flex flex-wrap gap-2">
            <Link href="/methodist" className="app-btn app-btn--ghost">
              Content cabinet
            </Link>
            <Link href="/teacher" className="app-btn app-btn--ghost">
              Teaching cabinet
            </Link>
          </div>
        </CabinetSection>
      </div>
    </CabinetPage>
  );
}
