"use client";

import type { ReactNode } from "react";
import { RoleCabinet } from "@/components/RoleCabinet";
import { useI18n } from "@/components/I18nProvider";

export default function MethodistLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const c = t.cabinet.methodist;

  return (
    <RoleCabinet
      title={c.title}
      lead={c.lead}
      items={[
        { href: "/methodist", label: c.overview, description: c.overviewDesc },
        {
          href: "/methodist/domains",
          label: c.domains,
          description: c.domainsDesc,
        },
        { href: "/methodist/items", label: c.items, description: c.itemsDesc },
        {
          href: "/methodist/items/exchange",
          label: c.exchange,
          description: c.exchangeDesc,
        },
        {
          href: "/authors/items",
          label: c.authorGuide,
          description: c.authorGuideDesc,
        },
        { href: "/methodist/tests", label: c.tests, description: c.testsDesc },
        {
          href: "/methodist/courses",
          label: c.courses,
          description: c.coursesDesc,
        },
        {
          href: "/methodist/export",
          label: c.export,
          description: c.exportDesc,
        },
      ]}
    >
      {children}
    </RoleCabinet>
  );
}
