"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/components/I18nProvider";

type Role = "ADMIN" | "METHODIST" | "TEACHER" | "STUDENT";

type Me = {
  userId: string;
  email: string;
  name: string;
  roles: Role[];
  activeRole: Role;
  studentId: string | null;
};

const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/admin",
  METHODIST: "/methodist",
  TEACHER: "/teacher",
  STUDENT: "/dashboard",
};

function isPlayerPath(pathname: string) {
  return pathname.startsWith("/attempt") || pathname.startsWith("/demo");
}

function isCabinetPath(pathname: string) {
  return (
    pathname.startsWith("/teacher") ||
    pathname.startsWith("/methodist") ||
    pathname.startsWith("/admin")
  );
}

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isPlayerPath(pathname)) {
    return <div className="player-shell">{children}</div>;
  }
  const mainClass = isCabinetPath(pathname)
    ? "app-shell__main app-shell__main--cabinet"
    : "app-shell__main";
  return (
    <div className="app-shell">
      <ShellHeader />
      <main className={mainClass}>{children}</main>
    </div>
  );
}

function ShellHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<Me | null | undefined>(undefined);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  async function switchRole(role: Role) {
    const res = await fetch("/api/auth/switch-role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (res.ok) {
      setUser(data.user);
      router.push(data.redirect ?? ROLE_HOME[role]);
      router.refresh();
    }
  }

  const active = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href))
      ? "is-active"
      : "";

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <Link href="/" className="app-header__brand">
          <span className="app-header__logo">a_daptive</span>
          <span className="app-header__tag">{t.brand.tagline}</span>
        </Link>
        <nav className="app-header__nav">
          <LanguageSwitcher />
          <Link href="/science" className={active("/science")}>
            {t.nav.science}
          </Link>
          <Link href="/authors/items" className={active("/authors")}>
            {t.nav.authors}
          </Link>
          {user?.activeRole === "STUDENT" && (
            <Link href="/dashboard" className={active("/dashboard")}>
              {t.nav.myTests}
            </Link>
          )}
          {user?.activeRole === "TEACHER" && (
            <Link href="/teacher" className={active("/teacher")}>
              {t.nav.teaching}
            </Link>
          )}
          {user?.activeRole === "METHODIST" && (
            <Link href="/methodist" className={active("/methodist")}>
              {t.nav.content}
            </Link>
          )}
          {user?.activeRole === "ADMIN" && (
            <Link href="/admin" className={active("/admin")}>
              {t.nav.admin}
            </Link>
          )}
          {user === null && (
            <>
              <Link href="/login" className={active("/login")}>
                {t.nav.logIn}
              </Link>
              <Link href="/register" className="app-btn app-btn--primary">
                {t.nav.signUp}
              </Link>
            </>
          )}
          {user && (
            <>
              {user.roles.length > 1 && (
                <label className="flex items-center gap-1.5 text-xs">
                  <span>{t.nav.role}</span>
                  <select
                    className="app-field"
                    style={{ width: "auto", padding: "0.2rem 0.4rem" }}
                    value={user.activeRole}
                    onChange={(e) => switchRole(e.target.value as Role)}
                  >
                    {user.roles.map((r) => (
                      <option key={r} value={r}>
                        {t.roles[r]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <span className="text-[var(--ink)]">
                {user.name}
                <span className="ml-1 text-xs text-[var(--muted)]">
                  {t.roles[user.activeRole]}
                </span>
              </span>
              <button type="button" className="app-btn app-btn--link" onClick={logout}>
                {t.nav.logOut}
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
