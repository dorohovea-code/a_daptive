"use client";

import type { ReactNode } from "react";
import { RoleCabinet } from "@/components/RoleCabinet";
import { useI18n } from "@/components/I18nProvider";

export default function TeacherLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const c = t.cabinet.teacher;

  return (
    <RoleCabinet
      title={c.title}
      lead={c.lead}
      items={[
        { href: "/teacher", label: c.overview, description: c.overviewDesc },
        {
          href: "/teacher/assignments",
          label: c.assignments,
          description: c.assignmentsDesc,
        },
        {
          href: "/teacher/groups",
          label: c.groups,
          description: c.groupsDesc,
        },
        {
          href: "/teacher/export",
          label: c.export,
          description: c.exportDesc,
        },
        { href: "/teacher/demo", label: c.demo, description: c.demoDesc },
      ]}
    >
      {children}
    </RoleCabinet>
  );
}
