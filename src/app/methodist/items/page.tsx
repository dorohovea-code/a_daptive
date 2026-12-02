"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ItemContent } from "@/components/ItemContent";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Domain = {
  id: string;
  title: string;
  _count: { items: number; children: number };
};

type Item = {
  id: string;
  key: string | null;
  title: string;
  difficulty: number;
  timeLimitSec: number | null;
  tags: unknown;
  domain: { title: string };
};

function tagList(tags: unknown): string[] {
  return Array.isArray(tags) ? tags.map(String) : [];
}

export default function MethodistItemsPage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const leaves = domains.filter((d) => d._count.children === 0);

  const [itemForm, setItemForm] = useState({
    domainId: "",
    key: "",
    title: "",
    stem: "",
    explanation: "",
    difficulty: 0,
    timeLimitSec: "",
    tags: "",
    answerSpec:
      '{\n  "type": "numeric",\n  "answer": 0,\n  "tolerance": 0\n}',
  });

  async function reload() {
    const [d, i] = await Promise.all([
      fetch("/api/domains").then((r) => r.json()),
      fetch("/api/items").then((r) => r.json()),
    ]);
    setDomains(d);
    setItems(i);
    if (!itemForm.domainId) {
      const leaf = d.find((x: Domain) => x._count.children === 0);
      if (leaf) setItemForm((f) => ({ ...f, domainId: leaf.id }));
    }
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createItem(e: React.FormEvent) {
    e.preventDefault();
    let parsed: unknown;
    try {
      parsed = JSON.parse(itemForm.answerSpec);
    } catch {
      setMsg("Invalid answerSpec JSON");
      return;
    }
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domainId: itemForm.domainId,
        key: itemForm.key || undefined,
        title: itemForm.title,
        stem: itemForm.stem,
        explanation: itemForm.explanation,
        difficulty: itemForm.difficulty,
        timeLimitSec: itemForm.timeLimitSec || null,
        tags: itemForm.tags,
        answerSpec: parsed,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(res.ok ? "Item created" : data.error ?? "Failed");
    if (res.ok) {
      setItemForm((f) => ({
        ...f,
        key: "",
        title: "",
        stem: "",
        explanation: "",
        tags: "",
        timeLimitSec: "",
      }));
      reload();
    }
  }

  return (
    <CabinetPage
      title="Items"
      lead="Author tasks for leaf domains. Stems use Markdown and LaTeX-like math ($...$, $$...$$)."
      actions={
        <>
          <Link href="/authors/items" className="app-btn app-btn--ghost">
            Author guide
          </Link>
          <Link href="/methodist/items/exchange" className="app-btn app-btn--ghost">
            Import / export
          </Link>
        </>
      }
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <div className="cabinet-form-grid">
        <CabinetSection title="New item">
          <form onSubmit={createItem} className="cabinet-form cabinet-form--wide">
            <label className="cabinet-label">
              Leaf domain
              <select
                className="app-field"
                value={itemForm.domainId}
                onChange={(e) =>
                  setItemForm({ ...itemForm, domainId: e.target.value })
                }
              >
                {leaves.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="cabinet-label">
              Key <span>(optional, for import upsert)</span>
              <input
                className="app-field font-mono text-sm"
                value={itemForm.key}
                onChange={(e) =>
                  setItemForm({ ...itemForm, key: e.target.value })
                }
                placeholder="alg-linear-slope-1"
              />
            </label>
            <label className="cabinet-label">
              Title
              <input
                className="app-field"
                value={itemForm.title}
                onChange={(e) =>
                  setItemForm({ ...itemForm, title: e.target.value })
                }
                required
              />
            </label>
            <label className="cabinet-label">
              Stem <span>(Markdown + LaTeX-like math)</span>
              <textarea
                className="app-field min-h-28 font-mono text-sm"
                value={itemForm.stem}
                onChange={(e) =>
                  setItemForm({ ...itemForm, stem: e.target.value })
                }
                placeholder={"Given $y = 2x + 1$, find the slope."}
                required
              />
            </label>
            <label className="cabinet-label">
              Explanation <span>(optional)</span>
              <textarea
                className="app-field min-h-16 text-sm"
                value={itemForm.explanation}
                onChange={(e) =>
                  setItemForm({ ...itemForm, explanation: e.target.value })
                }
              />
            </label>
            <div className="cabinet-form-grid">
              <label className="cabinet-label">
                Difficulty
                <input
                  type="number"
                  step="0.1"
                  className="app-field font-mono"
                  value={itemForm.difficulty}
                  onChange={(e) =>
                    setItemForm({
                      ...itemForm,
                      difficulty: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="cabinet-label">
                Time limit (sec) <span>(optional)</span>
                <input
                  type="number"
                  min={1}
                  className="app-field font-mono"
                  value={itemForm.timeLimitSec}
                  onChange={(e) =>
                    setItemForm({ ...itemForm, timeLimitSec: e.target.value })
                  }
                  placeholder="90"
                />
              </label>
            </div>
            <label className="cabinet-label">
              Tags <span>(comma-separated)</span>
              <input
                className="app-field"
                value={itemForm.tags}
                onChange={(e) =>
                  setItemForm({ ...itemForm, tags: e.target.value })
                }
                placeholder="algebra, warmup"
              />
            </label>
            <label className="cabinet-label">
              Answer spec (JSON)
              <textarea
                className="app-field min-h-24 font-mono text-sm"
                value={itemForm.answerSpec}
                onChange={(e) =>
                  setItemForm({ ...itemForm, answerSpec: e.target.value })
                }
              />
            </label>
            <button type="submit" className="app-btn app-btn--primary self-start">
              Save item
            </button>
          </form>
        </CabinetSection>

        <div className="flex flex-col gap-4">
          <CabinetSection title="Preview">
            {itemForm.stem ? (
              <div className="player-item__stem">
                <ItemContent content={itemForm.stem} />
              </div>
            ) : (
              <p className="cabinet-empty">Stem preview appears here.</p>
            )}
          </CabinetSection>

          <CabinetSection title="Recent items" lead={`${items.length} total`}>
            {items.length === 0 ? (
              <p className="cabinet-empty">No items yet.</p>
            ) : (
              <ul className="cabinet-list">
                {items.slice(0, 12).map((it) => (
                  <li key={it.id} className="cabinet-row">
                    <div>
                      <strong>{it.title}</strong>
                      <p className="cabinet-row__meta">
                        {it.domain.title} · θ≈{it.difficulty}
                        {it.timeLimitSec ? ` · ${it.timeLimitSec}s` : ""}
                        {it.key ? ` · key ${it.key}` : ""}
                        {tagList(it.tags).length
                          ? ` · ${tagList(it.tags).join(", ")}`
                          : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CabinetSection>
        </div>
      </div>
    </CabinetPage>
  );
}
