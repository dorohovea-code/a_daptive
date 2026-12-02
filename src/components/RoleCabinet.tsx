"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type CabinetNavItem = {
  href: string;
  label: string;
  description?: string;
};

export function RoleCabinet({
  title,
  lead,
  items,
  children,
}: {
  title: string;
  lead?: string;
  items: CabinetNavItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (pathname === href) return true;
    const depth = href.split("/").filter(Boolean).length;
    if (depth === 1) return false;
    // Prefer the most specific matching nav item
    const moreSpecific = items.some(
      (item) =>
        item.href !== href &&
        item.href.startsWith(`${href}/`) &&
        (pathname === item.href || pathname.startsWith(`${item.href}/`)),
    );
    if (moreSpecific) return false;
    return pathname.startsWith(`${href}/`);
  }

  return (
    <div className="cabinet">
      <aside className="cabinet__nav" aria-label={title}>
        <div className="cabinet__brand">
          <p className="cabinet__title">{title}</p>
          {lead && <p className="cabinet__lead">{lead}</p>}
        </div>
        <nav className="cabinet__links">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`cabinet__link${isActive(item.href) ? " is-active" : ""}`}
            >
              <span className="cabinet__link-label">{item.label}</span>
              {item.description && (
                <span className="cabinet__link-desc">{item.description}</span>
              )}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="cabinet__main">{children}</div>
    </div>
  );
}

export function CabinetPage({
  title,
  lead,
  actions,
  children,
}: {
  title: string;
  lead?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="cabinet-page">
      <header className="cabinet-page__head">
        <div>
          <h1 className="cabinet-page__title">{title}</h1>
          {lead && <p className="cabinet-page__lead">{lead}</p>}
        </div>
        {actions && <div className="cabinet-page__actions">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function CabinetSection({
  title,
  lead,
  children,
}: {
  title?: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section className="app-panel cabinet-section">
      {(title || lead) && (
        <div className="cabinet-section__head">
          {title && <h2 className="cabinet-section__title">{title}</h2>}
          {lead && <p className="cabinet-section__lead">{lead}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function CabinetStatGrid({
  items,
}: {
  items: { label: string; value: string | number; href?: string }[];
}) {
  return (
    <div className="cabinet-stats">
      {items.map((item) => {
        const inner = (
          <>
            <span className="cabinet-stat__value">{item.value}</span>
            <span className="cabinet-stat__label">{item.label}</span>
          </>
        );
        return item.href ? (
          <Link key={item.label} href={item.href} className="cabinet-stat">
            {inner}
          </Link>
        ) : (
          <div key={item.label} className="cabinet-stat">
            {inner}
          </div>
        );
      })}
    </div>
  );
}
