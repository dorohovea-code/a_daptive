"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function PublicDemoPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/attempts/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demoToken: token }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Demo unavailable");
        router.replace(`/attempt/${d.attemptId}`);
      })
      .catch((e) => setError(e.message));
  }, [token, router]);

  if (error) {
    return (
      <p className="text-[var(--danger)]" role="alert">
        {error}
      </p>
    );
  }
  return <p className="text-[var(--muted)]">Starting demo sandbox…</p>;
}
