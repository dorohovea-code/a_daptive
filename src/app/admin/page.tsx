"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function AdminPage() {
  const [groups, setGroups] = useState<
    { id: string; name: string; parentId: string | null; _count: { students: number } }[]
  >([]);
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
    <div className="flex flex-col gap-8">
      <div>
        <h1
          className="text-3xl tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Admin
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          System administration. Content lives under{" "}
          <Link href="/methodist" className="text-[var(--accent)] underline-offset-2 hover:underline">
            Methodologist
          </Link>
          ; teaching under{" "}
          <Link href="/teacher" className="text-[var(--accent)] underline-offset-2 hover:underline">
            Teacher
          </Link>
          (switch role in the header).
        </p>
      </div>
      {msg && <p className="text-sm text-[var(--accent)]">{msg}</p>}

      <form onSubmit={createGroup} className="flex max-w-md flex-col gap-3">
        <h2
          className="text-lg"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Create group
        </h2>
        <input
          className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <select
          className="border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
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
        <button
          type="submit"
          className="self-start bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
        >
          Create
        </button>
      </form>

      <ul className="flex flex-col gap-2 text-sm">
        {groups.map((g) => (
          <li key={g.id} className="border border-[var(--line)] px-3 py-2">
            {g.name} · {g._count.students} students
            {g.parentId ? " · subgroup" : " · root"}
          </li>
        ))}
      </ul>
    </div>
  );
}
