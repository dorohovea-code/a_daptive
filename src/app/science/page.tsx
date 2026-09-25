import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Science — adaptation model · a_daptive",
  description:
    "Elo rating applied to a unidimensional Rasch (1PL) model within course subdomains",
};

export default function SciencePage() {
  return (
    <article className="mx-auto max-w-3xl">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
        Science
      </p>
      <h1
        className="mt-2 text-3xl tracking-tight sm:text-4xl"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Adaptive item selection model
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
        After every response the system updates its estimate of the student&apos;s
        ability. It uses the Elo rating system (Brinkhuis, 2014) applied to a
        unidimensional Rasch (1PL) measurement model within subdomains of the
        course.
      </p>

      <section className="mt-10 space-y-4">
        <h2
          className="text-xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Probability of a correct answer
        </h2>
        <p className="leading-relaxed text-[var(--muted)]">
          The probability of a correct answer is modelled as a logistic function
          of the difference between the student&apos;s current ability estimate{" "}
          <span className="font-mono text-[var(--ink)]">θ</span> and the
          item&apos;s difficulty{" "}
          <span className="font-mono text-[var(--ink)]">b</span>:
        </p>
        <div className="overflow-x-auto border border-[var(--line)] bg-[var(--surface)] px-5 py-4 font-mono text-sm text-[var(--ink)]">
          P(X = 1 | θ, b) = 1 / (1 + exp(−(θ − b)))
        </div>
      </section>

      <section className="mt-10 space-y-4">
        <h2
          className="text-xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Update after a response
        </h2>
        <p className="leading-relaxed text-[var(--muted)]">
          Let <span className="font-mono text-[var(--ink)]">x ∈ {"{0,1}"}</span>{" "}
          be the observed outcome and{" "}
          <span className="font-mono text-[var(--ink)]">p̂ = P(X=1)</span> the
          model prediction. Both estimates move in proportion to the difference
          between the observed outcome and that prediction:
        </p>
        <div className="space-y-2 overflow-x-auto border border-[var(--line)] bg-[var(--surface)] px-5 py-4 font-mono text-sm text-[var(--ink)]">
          <div>θ ← θ + Kₛ · (x − p̂)</div>
          <div>b ← b − Kᵢ · (x − p̂)</div>
        </div>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Defaults in this system:{" "}
          <span className="font-mono text-[var(--ink)]">Kₛ = 0.4</span>,{" "}
          <span className="font-mono text-[var(--ink)]">Kᵢ = 0.1</span>. Success
          above expectation raises θ and slightly lowers the item&apos;s
          difficulty estimate; an unexpected error does the opposite.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2
          className="text-xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Selecting the next item
        </h2>
        <p className="leading-relaxed text-[var(--muted)]">
          Within a course subdomain the ability θ is unidimensional. The next
          active item is chosen so that its difficulty{" "}
          <span className="font-mono text-[var(--ink)]">b</span> is close to
          current θ (target success probability near 50%): minimize{" "}
          <span className="font-mono text-[var(--ink)]">|b − θ|</span>.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2
          className="text-xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Implementation
        </h2>
        <p className="leading-relaxed text-[var(--muted)]">
          The calculation core lives in{" "}
          <code className="font-mono text-sm text-[var(--ink)]">
            src/lib/elo-rasch.ts
          </code>
          ; response history stores θ and b before and after the update, plus{" "}
          <span className="font-mono text-[var(--ink)]">p̂</span>.
        </p>
        <p className="text-sm text-[var(--muted)]">
          Brinkhuis, M. J. S. (2014).{" "}
          <em>
            Looking for the unknown: Applications of a flexible item response
            theory framework
          </em>
          .
        </p>
      </section>

      <p className="mt-12 text-sm text-[var(--muted)]">
        <Link
          href="/"
          className="text-[var(--accent)] underline-offset-2 hover:underline"
        >
          ← Back to home
        </Link>
      </p>
    </article>
  );
}
