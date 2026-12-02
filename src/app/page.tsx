"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/components/I18nProvider";

type RoleKey = "STUDENT" | "TEACHER" | "METHODIST";

const ROLE_ORDER: RoleKey[] = ["STUDENT", "TEACHER", "METHODIST"];

export default function Home() {
  const { t } = useI18n();
  const [role, setRole] = useState<RoleKey>("STUDENT");
  const selected = t.home.roleFeatures[role];

  return (
    <div className="landing">
      <section className="landing-hero">
        <h1 className="landing-hero__title">a_daptive</h1>
        <p className="landing-hero__subtitle">{t.home.subtitle}</p>
        <div className="landing-hero__actions">
          <Link href="/register" className="app-btn app-btn--primary">
            {t.home.signUp}
          </Link>
          <Link href="/login" className="app-btn app-btn--ghost">
            {t.home.logIn}
          </Link>
        </div>
      </section>

      <section className="landing-roles app-panel" aria-label={t.home.chooseRole}>
        <p className="landing-roles__label">{t.home.chooseRole}</p>
        <div className="landing-roles__tabs" role="tablist">
          {ROLE_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={role === key}
              className={`landing-roles__tab${role === key ? " is-active" : ""}`}
              onClick={() => setRole(key)}
            >
              {t.roles[key]}
            </button>
          ))}
        </div>

        <div className="landing-roles__panel" role="tabpanel">
          <h2 className="landing-roles__title">{t.roles[role]}</h2>
          <p className="landing-roles__blurb">{selected.blurb}</p>
          <ul className="landing-roles__features">
            {selected.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          {role === "METHODIST" && "guideHref" in selected && (
            <p className="landing-roles__guide">
              <Link href={selected.guideHref}>{selected.guideLabel}</Link>
            </p>
          )}
        </div>
      </section>

      <p className="landing-science">
        {t.home.scienceHint}{" "}
        <Link href="/science">{t.home.scienceLink}</Link>
      </p>
    </div>
  );
}
