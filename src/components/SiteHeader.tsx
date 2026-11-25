"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Role = "ADMIN" | "METHODIST" | "TEACHER" | "STUDENT";

type Me = {
  userId: string;
  email: string;
  name: string;
  roles: Role[];
  activeRole: Role;
  studentId: string | null;
};

const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  METHODIST: "Methodologist",
  TEACHER: "Teacher",
  STUDENT: "Student",
};

const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/admin",
  METHODIST: "/methodist",
  TEACHER: "/teacher",
  STUDENT: "/dashboard",
};

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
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

  const linkClass = (href: string) =>
    `border-b pb-0.5 ${
      pathname === href || (href !== "/" && pathname.startsWith(href))
        ? "border-[var(--accent)] text-[var(--accent)]"
        : "border-transparent hover:text-[var(--ink)]"
    }`;

  return (
    <header className="border-b border-[var(--line)] bg-[var(--surface)]/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-4 px-5 py-4">
        <Link href="/" className="group">
          <span
            className="block text-2xl tracking-tight text-[var(--ink)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            a_daptive
          </span>
          <span className="text-xs tracking-wide text-[var(--muted)]">
            Learning platform
          </span>
        </Link>
        <nav className="site-nav flex flex-wrap items-center justify-end gap-x-4 gap-y-2 text-sm font-medium text-[var(--muted)]">
          <Link href="/science" className={linkClass("/science")}>
            Science
          </Link>
          {user?.activeRole === "STUDENT" && (
            <Link href="/dashboard" className={linkClass("/dashboard")}>
              My tests
            </Link>
          )}
          {user?.activeRole === "TEACHER" && (
            <Link href="/teacher" className={linkClass("/teacher")}>
              Teaching
            </Link>
          )}
          {user?.activeRole === "METHODIST" && (
            <Link href="/methodist" className={linkClass("/methodist")}>
              Content
            </Link>
          )}
          {user?.activeRole === "ADMIN" && (
            <Link href="/admin" className={linkClass("/admin")}>
              Admin
            </Link>
          )}
          {user === null && (
            <>
              <Link href="/login" className={linkClass("/login")}>
                Log in
              </Link>
              <Link
                href="/register"
                className="bg-[var(--accent)] px-3 py-1.5 text-white hover:brightness-110"
              >
                Sign up
              </Link>
            </>
          )}
          {user && (
            <>
              {user.roles.length > 1 && (
                <label className="flex items-center gap-1.5 text-xs">
                  <span className="text-[var(--muted)]">Role</span>
                  <select
                    className="border border-[var(--line)] bg-[var(--surface)] px-2 py-1 text-sm text-[var(--ink)]"
                    value={user.activeRole}
                    onChange={(e) => switchRole(e.target.value as Role)}
                  >
                    {user.roles.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABEL[r]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <span className="text-[var(--ink)]">
                {user.name}
                <span className="ml-1.5 text-xs text-[var(--muted)]">
                  {ROLE_LABEL[user.activeRole]}
                </span>
              </span>
              <button
                type="button"
                onClick={logout}
                className="border-b border-transparent pb-0.5 hover:text-[var(--ink)]"
              >
                Log out
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
