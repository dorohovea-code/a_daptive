"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Me = {
  userId: string;
  email: string;
  name: string;
  role: "ADMIN" | "STUDENT";
  studentId: string | null;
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

  const linkClass = (href: string) =>
    `border-b pb-0.5 ${
      pathname === href || (href !== "/" && pathname.startsWith(href))
        ? "border-[var(--accent)] text-[var(--accent)]"
        : "border-transparent hover:text-[var(--ink)]"
    }`;

  return (
    <header className="border-b border-[var(--line)] bg-[var(--surface)]/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-baseline justify-between gap-6 px-5 py-4">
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
        <nav className="site-nav flex flex-wrap items-center justify-end gap-x-5 gap-y-2 text-sm font-medium text-[var(--muted)]">
          <Link href="/science" className={linkClass("/science")}>
            Science
          </Link>
          {user?.role === "STUDENT" && (
            <Link href="/practice" className={linkClass("/practice")}>
              My lessons
            </Link>
          )}
          {user?.role === "ADMIN" && (
            <>
              <Link href="/admin" className={linkClass("/admin")}>
                Admin
              </Link>
              <Link href="/practice" className={linkClass("/practice")}>
                Lessons
              </Link>
            </>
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
              <span className="text-[var(--ink)]">
                {user.name}
                <span className="ml-1.5 text-xs text-[var(--muted)]">
                  {user.role === "ADMIN" ? "admin" : "student"}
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
