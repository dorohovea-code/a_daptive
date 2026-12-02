"use client";

import { useEffect, useState } from "react";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Group = { id: string; name: string };
type Test = { id: string; title: string };
type Domain = { id: string; title: string; _count?: { children: number } };

type Props = {
  title: string;
  lead: string;
};

export function ResponseLogExport({ title, lead }: Props) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [testId, setTestId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [domainId, setDomainId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [includeDemo, setIncludeDemo] = useState(false);
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [msg, setMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/groups").then((r) => r.json()),
      fetch("/api/tests").then((r) => r.json()),
      fetch("/api/domains").then((r) => r.json()),
    ]).then(([g, t, d]) => {
      setGroups(Array.isArray(g) ? g : []);
      const testList = Array.isArray(t?.tests)
        ? t.tests
        : Array.isArray(t)
          ? t
          : [];
      setTests(testList);
      setDomains(Array.isArray(d) ? d : []);
    });
  }, []);

  const leaves = domains.filter((d) => (d._count?.children ?? 0) === 0);

  function buildParams(download: boolean) {
    const params = new URLSearchParams({ format });
    if (download) params.set("download", "1");
    else params.set("download", "0");
    if (testId) params.set("testId", testId);
    if (groupId) params.set("groupId", groupId);
    if (domainId) params.set("domainId", domainId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (includeDemo) params.set("includeDemo", "1");
    return params;
  }

  function download() {
    setMsg(null);
    setPreview(null);
    window.location.href = `/api/export/responses?${buildParams(true)}`;
  }

  async function previewCount() {
    setMsg(null);
    const params = buildParams(false);
    params.set("format", "json");
    const res = await fetch(`/api/export/responses?${params}`);
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error ?? "Export failed");
      setPreview(null);
      return;
    }
    const note = data.truncated
      ? ` (truncated at ${data.count} rows)`
      : "";
    setMsg(`Matched ${data.count} responses${note}.`);
    const sample = (data.responses as unknown[] | undefined)?.slice(0, 5) ?? [];
    setPreview(
      sample.length
        ? JSON.stringify(sample, null, 2)
        : "No rows for these filters.",
    );
  }

  return (
    <CabinetPage title={title} lead={lead}>
      {msg && <p className="cabinet-flash">{msg}</p>}

      <CabinetSection
        title="Filters"
        lead="One row per submitted response: θ/b before–after, P(correct), correctness, ids, timestamps."
      >
        <div className="cabinet-form cabinet-form--wide">
          <div className="cabinet-form-grid">
            <label className="cabinet-label">
              Test <span>(optional)</span>
              <select
                className="app-field"
                value={testId}
                onChange={(e) => setTestId(e.target.value)}
              >
                <option value="">All tests</option>
                {tests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="cabinet-label">
              Group <span>(optional)</span>
              <select
                className="app-field"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
              >
                <option value="">All groups in scope</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="cabinet-label">
              Domain <span>(optional)</span>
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
              From date
              <input
                className="app-field"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="cabinet-label">
              To date
              <input
                className="app-field"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
            <label className="cabinet-label">
              Format
              <select
                className="app-field"
                value={format}
                onChange={(e) =>
                  setFormat(e.target.value === "json" ? "json" : "csv")
                }
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm font-normal">
            <input
              type="checkbox"
              checked={includeDemo}
              onChange={(e) => setIncludeDemo(e.target.checked)}
            />
            Include sandbox / demo attempts
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="app-btn app-btn--primary"
              onClick={download}
            >
              Download {format.toUpperCase()}
            </button>
            <button
              type="button"
              className="app-btn app-btn--ghost"
              onClick={previewCount}
            >
              Preview count
            </button>
          </div>
        </div>
      </CabinetSection>

      {preview && (
        <CabinetSection title="Sample rows" lead="First five matches (JSON).">
          <pre className="overflow-auto rounded-[var(--radius)] border border-[var(--line)] bg-[var(--paper)] p-3 text-xs whitespace-pre-wrap">
            {preview}
          </pre>
        </CabinetSection>
      )}

      <CabinetSection title="Columns">
        <p className="text-sm text-[var(--muted)]">
          <code>responseId</code>, <code>createdAt</code>, attempt fields,{" "}
          student/group ids, <code>testId</code>/<code>algorithmId</code>, item
          + domain, <code>correct</code>, <code>answer</code>,{" "}
          <code>thetaBefore</code>/<code>thetaAfter</code>,{" "}
          <code>difficultyBefore</code>/<code>difficultyAfter</code>,{" "}
          <code>pCorrect</code>. Soft cap 50,000 rows per download.
        </p>
      </CabinetSection>
    </CabinetPage>
  );
}
