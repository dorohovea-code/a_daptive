"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Domain = {
  id: string;
  title: string;
  slug: string;
  _count: { children: number };
};

export default function ItemExchangePage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [domainId, setDomainId] = useState("");
  const [tag, setTag] = useState("");
  const [defaultDomainId, setDefaultDomainId] = useState("");
  const [upsertByKey, setUpsertByKey] = useState(true);
  const [importText, setImportText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [report, setReport] = useState<string | null>(null);

  const leaves = domains.filter((d) => d._count.children === 0);

  useEffect(() => {
    fetch("/api/domains")
      .then((r) => r.json())
      .then((d) => {
        setDomains(d);
        const leaf = d.find((x: Domain) => x._count.children === 0);
        if (leaf) {
          setDefaultDomainId(leaf.id);
          setDomainId("");
        }
      });
  }, []);

  async function exportItems() {
    const params = new URLSearchParams({ download: "1" });
    if (domainId) params.set("domainId", domainId);
    if (tag.trim()) params.set("tag", tag.trim());
    window.location.href = `/api/items/export?${params.toString()}`;
  }

  async function previewExport() {
    const params = new URLSearchParams();
    if (domainId) params.set("domainId", domainId);
    if (tag.trim()) params.set("tag", tag.trim());
    const res = await fetch(`/api/items/export?${params}`);
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error ?? "Export failed");
      return;
    }
    setImportText(JSON.stringify(data, null, 2));
    setMsg(`Loaded ${data.items?.length ?? 0} items into the editor`);
    setReport(null);
  }

  async function runImport() {
    let file: unknown;
    try {
      file = JSON.parse(importText);
    } catch {
      setMsg("Paste valid JSON first");
      return;
    }
    const res = await fetch("/api/items/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        file,
        defaultDomainId: defaultDomainId || undefined,
        upsertByKey,
      }),
    });
    const data = await res.json();
    if (!res.ok && data.error) {
      setMsg(data.error + (data.details ? `: ${data.details}` : ""));
      setReport(null);
      return;
    }
    setMsg(
      `Import done — created ${data.created}, updated ${data.updated}, skipped ${data.skipped}`,
    );
    setReport(
      data.errors?.length
        ? data.errors
            .map(
              (e: { index: number; title: string; error: string }) =>
                `#${e.index + 1} ${e.title}: ${e.error}`,
            )
            .join("\n")
        : "No item-level errors.",
    );
  }

  function onFilePick(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImportText(String(reader.result ?? ""));
      setMsg(`Loaded file ${file.name}`);
    };
    reader.readAsText(file);
  }

  return (
    <CabinetPage
      title="Item import / export"
      lead="Portable JSON pack for stems, answers, optional difficulty, time limits, and tags."
      actions={
        <>
          <Link href="/authors/items" className="app-btn app-btn--ghost">
            Author guide
          </Link>
          <Link href="/methodist/items" className="app-btn app-btn--ghost">
            Back to items
          </Link>
        </>
      }
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <div className="cabinet-form-grid">
        <CabinetSection
          title="Export"
          lead="Download a_daptive.items v1 JSON (filter optional)."
        >
          <div className="cabinet-form">
            <label className="cabinet-label">
              Domain filter <span>(optional)</span>
              <select
                className="app-field"
                value={domainId}
                onChange={(e) => setDomainId(e.target.value)}
              >
                <option value="">All domains</option>
                {leaves.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="cabinet-label">
              Tag filter <span>(optional)</span>
              <input
                className="app-field"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="e.g. algebra"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="app-btn app-btn--primary"
                onClick={exportItems}
              >
                Download JSON
              </button>
              <button
                type="button"
                className="app-btn app-btn--ghost"
                onClick={previewExport}
              >
                Load into editor
              </button>
            </div>
          </div>
        </CabinetSection>

        <CabinetSection
          title="Import"
          lead="Paste JSON or pick a file. Items with a key upsert when enabled."
        >
          <div className="cabinet-form cabinet-form--wide">
            <label className="cabinet-label">
              Default leaf domain
              <select
                className="app-field"
                value={defaultDomainId}
                onChange={(e) => setDefaultDomainId(e.target.value)}
              >
                {leaves.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.slug})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm font-normal">
              <input
                type="checkbox"
                checked={upsertByKey}
                onChange={(e) => setUpsertByKey(e.target.checked)}
              />
              Upsert by <code>key</code> when present
            </label>
            <label className="cabinet-label">
              JSON file
              <input
                className="app-field"
                type="file"
                accept="application/json,.json"
                onChange={(e) => onFilePick(e.target.files?.[0] ?? null)}
              />
            </label>
            <label className="cabinet-label">
              Pack contents
              <textarea
                className="app-field min-h-56 font-mono text-sm"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='{ "format": "a_daptive.items", "version": 1, "items": [ … ] }'
              />
            </label>
            <button
              type="button"
              className="app-btn app-btn--primary self-start"
              onClick={runImport}
            >
              Import
            </button>
            {report && (
              <pre className="overflow-auto rounded-[var(--radius)] border border-[var(--line)] bg-[var(--paper)] p-3 text-xs whitespace-pre-wrap">
                {report}
              </pre>
            )}
          </div>
        </CabinetSection>
      </div>

      <CabinetSection title="Format cheat sheet">
        <p className="text-sm text-[var(--muted)]">
          Required: <code>title</code>, <code>stem</code>, <code>answer</code>.
          Optional: <code>key</code>, <code>explanation</code>,{" "}
          <code>domainPath</code> / <code>domainSlug</code>,{" "}
          <code>difficulty</code>, <code>timeLimitSec</code>, <code>tags</code>,{" "}
          <code>active</code>. Full spec: <code>docs/ITEM_EXCHANGE.md</code>,
          sample pack: <code>examples/items.sample.json</code>.
        </p>
      </CabinetSection>
    </CabinetPage>
  );
}
