"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CabinetPage, CabinetSection } from "@/components/RoleCabinet";

type Test = {
  id: string;
  title: string;
  demoEnabled: boolean;
  demoToken: string | null;
};

export default function TeacherDemoPage() {
  const router = useRouter();
  const [tests, setTests] = useState<Test[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tests")
      .then((r) => r.json())
      .then((t) => setTests(t.tests ?? t));
  }, []);

  async function runDemo(testId: string) {
    const res = await fetch("/api/attempts/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testId, isDemo: true }),
    });
    const data = await res.json();
    if (res.ok) router.push(`/attempt/${data.attemptId}`);
    else setMsg(data.error);
  }

  return (
    <CabinetPage
      title="Sandbox"
      lead="Run a demo attempt to feel the adaptive path without scoring a student."
    >
      {msg && <p className="cabinet-flash">{msg}</p>}

      <CabinetSection title="Available tests">
        {tests.length === 0 ? (
          <p className="cabinet-empty">No tests published yet.</p>
        ) : (
          <ul className="cabinet-list">
            {tests.map((t) => (
              <li key={t.id} className="cabinet-row">
                <div>
                  <strong>{t.title}</strong>
                  {t.demoToken && (
                    <p className="cabinet-row__meta">Public demo /demo/{t.demoToken}</p>
                  )}
                </div>
                <button
                  type="button"
                  className="app-btn app-btn--primary"
                  onClick={() => runDemo(t.id)}
                >
                  Run sandbox
                </button>
              </li>
            ))}
          </ul>
        )}
      </CabinetSection>
    </CabinetPage>
  );
}
