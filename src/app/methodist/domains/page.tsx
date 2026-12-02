"use client";

import { useEffect, useState } from "react";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Domain = {
  id: string;
  title: string;
  slug: string;
  parentId: string | null;
  _count: { items: number; children: number };
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9а-яё]+/gi, "-")
    .replace(/^-|-$/g, "");
}

export default function MethodistDomainsPage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");

  async function reload() {
    const d = await fetch("/api/domains").then((r) => r.json());
    setDomains(d);
  }

  useEffect(() => {
    reload();
  }, []);

  async function createDomain(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/domains", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        slug: slug || slugify(title),
        parentId: parentId || null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(res.ok ? "Domain created" : data.error ?? "Failed");
    if (res.ok) {
      setTitle("");
      setSlug("");
      setParentId("");
      reload();
    }
  }

  return (
    <CabinetPage
      title="Domains"
      lead="Topic tree. Only leaf domains (no children) can hold items."
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <div className="cabinet-form-grid">
        <CabinetSection title="New domain">
          <form onSubmit={createDomain} className="cabinet-form">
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
              Parent <span>(optional)</span>
              <select
                className="app-field"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
              >
                <option value="">Root domain</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    Child of {d.title}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="app-btn app-btn--primary self-start">
              Create domain
            </button>
          </form>
        </CabinetSection>

        <CabinetSection title="Domain tree" lead={`${domains.length} total`}>
          {domains.length === 0 ? (
            <p className="cabinet-empty">No domains yet.</p>
          ) : (
            <ul className="cabinet-list">
              {domains.map((d) => (
                <li key={d.id} className="cabinet-row">
                  <div>
                    <strong>{d.title}</strong>
                    <p className="cabinet-row__meta">
                      {d.slug} · {d._count.items} items · {d._count.children}{" "}
                      children
                      {d._count.children === 0 ? " · leaf" : ""}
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
