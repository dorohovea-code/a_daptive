"use client";

import { useEffect, useState } from "react";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Group = {
  id: string;
  name: string;
  parentId: string | null;
  _count: { students: number };
};

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function reload() {
    const g = await fetch("/api/groups").then((r) => r.json());
    setGroups(g);
  }

  useEffect(() => {
    reload();
  }, []);

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        parentId: parentId || null,
      }),
    });
    setMsg(res.ok ? "Group created" : "Failed");
    setName("");
    reload();
  }

  return (
    <CabinetPage
      title="Groups"
      lead="Root groups and nested cohorts for the whole platform."
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <div className="cabinet-form-grid">
        <CabinetSection title="Create group">
          <form onSubmit={createGroup} className="cabinet-form">
            <label className="cabinet-label">
              Name
              <input
                className="app-field"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                <option value="">Root group</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    Child of {g.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="app-btn app-btn--primary self-start">
              Create
            </button>
          </form>
        </CabinetSection>

        <CabinetSection title="All groups" lead={`${groups.length} total`}>
          {groups.length === 0 ? (
            <p className="cabinet-empty">No groups yet.</p>
          ) : (
            <ul className="cabinet-list">
              {groups.map((g) => (
                <li key={g.id} className="cabinet-row">
                  <div>
                    <strong>{g.name}</strong>
                    <p className="cabinet-row__meta">
                      {g._count.students} students
                      {g.parentId ? " · subgroup" : " · root"}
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
