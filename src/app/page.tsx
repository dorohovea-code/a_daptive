import Link from "next/link";

const advantages = [
  {
    title: "Tasks matched to your level",
    text: "The system picks the next exercises so they are challenging enough to grow on, without overwhelming you with work that is far too hard.",
  },
  {
    title: "Personal pace",
    text: "Every student follows their own path: some consolidate the basics faster, others reach advanced topics within a course sooner.",
  },
  {
    title: "Continuous feedback",
    text: "After every response, the ability estimate updates — practice always reflects your latest results, not a one-off test.",
  },
  {
    title: "Courses and groups",
    text: "Teachers assign courses to classes and cohorts: different groups can see different subjects and item banks.",
  },
  {
    title: "Formulas and graphs",
    text: "Items support plain text, mathematical formulas, and clear function graphs — like a modern course workbook.",
  },
  {
    title: "Transparent method",
    text: "Adaptation rests on established knowledge-measurement models. Details are on the page for researchers and educators.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="grid flex-1 items-center gap-12 py-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-10">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Online learning
          </p>
          <h1
            className="mt-3 text-4xl leading-[1.15] tracking-tight text-[var(--ink)] sm:text-5xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            a_daptive
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
            A learning platform with roles for students, teachers,
            methodologists, and admins. Teachers assign tests to groups;
            students take adaptive attempts matched to their level.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Sign up
            </Link>
            <Link
              href="/login"
              className="border border-[var(--ink)] bg-[var(--surface)] px-6 py-3 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Log in
            </Link>
          </div>
        </div>

        <div
          className="relative min-h-[220px] overflow-hidden border border-[var(--line)] bg-[var(--surface)] lg:min-h-[280px]"
          aria-hidden
        >
          <div
            className="absolute inset-0 opacity-90"
            style={{
              background:
                "linear-gradient(145deg, var(--accent-soft) 0%, transparent 45%), linear-gradient(320deg, #ebe4d4 0%, transparent 50%), var(--surface)",
            }}
          />
          <svg
            className="absolute inset-x-6 bottom-8 top-10 w-[calc(100%-3rem)]"
            viewBox="0 0 400 200"
            fill="none"
          >
            <path
              d="M20 160 C80 160 90 40 160 80 C220 115 240 30 320 50 C360 60 380 90 390 40"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="160" cy="80" r="5" fill="var(--accent)" />
            <circle cx="320" cy="50" r="5" fill="var(--ink)" />
            <text
              x="20"
              y="28"
              fill="var(--muted)"
              style={{ fontSize: 13, fontFamily: "var(--font-body)" }}
            >
              Student level → item difficulty
            </text>
          </svg>
        </div>
      </section>

      <section className="border-t border-[var(--line)] py-12">
        <h2
          className="text-2xl tracking-tight text-[var(--ink)]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Why adaptive learning
        </h2>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          Unlike one fixed exercise list for everyone, the platform reacts to
          your answers and suggests what is most useful for you right now.
        </p>
        <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {advantages.map((a) => (
            <li key={a.title}>
              <h3
                className="text-base font-semibold text-[var(--ink)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {a.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                {a.text}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-10 text-sm text-[var(--muted)]">
          How the mathematical model of adaptation works — see the{" "}
          <Link
            href="/science"
            className="font-medium text-[var(--accent)] underline-offset-2 hover:underline"
          >
            Science
          </Link>{" "}
          page.
        </p>
      </section>
    </div>
  );
}
