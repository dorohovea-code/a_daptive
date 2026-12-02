"use client";

import { useEffect, useState } from "react";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Group = {
  id: string;
  name: string;
  parentId: string | null;
  _count: { students: number; children: number };
};

export default function TeacherGroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [subName, setSubName] = useState("");
  const [subParent, setSubParent] = useState("");
  const [inviteGroupId, setInviteGroupId] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [lastInvite, setLastInvite] = useState<string | null>(null);

  async function reload() {
    const g = await fetch("/api/groups").then((r) => r.json());
    setGroups(g);
    if (!subParent && g[0]) setSubParent(g[0].id);
    if (!inviteGroupId && g[0]) setInviteGroupId(g[0].id);
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createSubgroup(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: subName, parentId: subParent }),
    });
    setMsg(res.ok ? "Subgroup created" : "Failed");
    setSubName("");
    reload();
  }

  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        groupId: inviteGroupId,
        maxUses: 30,
        emailTo: inviteEmail.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setLastInvite(data.token);
      if (data.email?.sent) setMsg("Invite created and emailed");
      else if (data.email && !data.email.sent)
        setMsg(`Invite created; email failed: ${data.email.error}`);
      else setMsg("Invite created");
    } else setMsg(data.error);
  }

  return (
    <CabinetPage
      title="Groups"
      lead="Split classes into subgroups and share registration invites."
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <CabinetSection title="Your groups">
        {groups.length === 0 ? (
          <p className="cabinet-empty">No groups visible yet.</p>
        ) : (
          <ul className="cabinet-list">
            {groups.map((g) => (
              <li key={g.id} className="cabinet-row">
                <div>
                  <strong>{g.name}</strong>
                  <p className="cabinet-row__meta">
                    {g._count.students} students · {g._count.children} subgroups
                    {g.parentId ? " · nested" : " · root"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CabinetSection>

      <div className="cabinet-form-grid">
        <CabinetSection title="Create subgroup">
          <form onSubmit={createSubgroup} className="cabinet-form">
            <label className="cabinet-label">
              Parent group
              <select
                className="app-field"
                value={subParent}
                onChange={(e) => setSubParent(e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    Under: {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="cabinet-label">
              Name
              <input
                className="app-field"
                placeholder="Subgroup name"
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="app-btn app-btn--primary self-start">
              Create
            </button>
          </form>
        </CabinetSection>

        <CabinetSection title="Invite link">
          <form onSubmit={createInvite} className="cabinet-form">
            <label className="cabinet-label">
              Group
              <select
                className="app-field"
                value={inviteGroupId}
                onChange={(e) => setInviteGroupId(e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="cabinet-label">
              Email student <span>(optional)</span>
              <input
                className="app-field"
                type="email"
                placeholder="student@school.edu"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </label>
            <button type="submit" className="app-btn app-btn--ghost self-start">
              Generate invite
            </button>
            {lastInvite && (
              <p className="font-mono text-sm break-all text-[var(--ink)]">
                /register?invite={lastInvite}
              </p>
            )}
          </form>
        </CabinetSection>
      </div>
    </CabinetPage>
  );
}
