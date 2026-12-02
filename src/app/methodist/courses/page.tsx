"use client";

import { useEffect, useState } from "react";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Course = {
  id: string;
  title: string;
  slug: string;
  description?: string;
  _count?: { assignments: number };
  tests?: { test: { title: string } }[];
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9а-яё]+/gi, "-")
    .replace(/^-|-$/g, "");
}

export default function MethodistCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");

  async function reload() {
    const c = await fetch("/api/courses").then((r) => r.json());
    setCourses(c);
  }

  useEffect(() => {
    reload();
  }, []);

  async function createCourse(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        slug: slug || slugify(title),
        description,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(res.ok ? "Course created" : data.error ?? "Failed");
    if (res.ok) {
      setTitle("");
      setSlug("");
      setDescription("");
      reload();
    }
  }

  return (
    <CabinetPage
      title="Courses"
      lead="Bundle tests so teachers can assign a whole subject at once."
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <div className="cabinet-form-grid">
        <CabinetSection title="New course">
          <form onSubmit={createCourse} className="cabinet-form">
            <label className="cabinet-label">
              Title
              <input
                className="app-field"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slug || slug === slugify(title)) {
                    setSlug(slugify(e.target.value));
                  }
                }}
                required
              />
            </label>
            <label className="cabinet-label">
              Slug
              <input
                className="app-field"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
              />
            </label>
            <label className="cabinet-label">
              Description
              <textarea
                className="app-field min-h-20"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <button type="submit" className="app-btn app-btn--primary self-start">
              Create course
            </button>
          </form>
        </CabinetSection>

        <CabinetSection title="Courses" lead={`${courses.length} total`}>
          {courses.length === 0 ? (
            <p className="cabinet-empty">No courses yet.</p>
          ) : (
            <ul className="cabinet-list">
              {courses.map((c) => (
                <li key={c.id} className="cabinet-row">
                  <div>
                    <strong>{c.title}</strong>
                    <p className="cabinet-row__meta">
                      {c.slug}
                      {c.tests && c.tests.length > 0
                        ? ` · ${c.tests.map((t) => t.test.title).join(", ")}`
                        : " · no tests linked"}
                      {typeof c._count?.assignments === "number" &&
                        ` · ${c._count.assignments} assignments`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CabinetSection>
      </div>
    </CabinetPage>
  );
}
