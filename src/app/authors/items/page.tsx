"use client";

import { useState } from "react";
import Link from "next/link";
import { ItemContent } from "@/components/ItemContent";

const PACK_WRAPPER = `{
  "format": "a_daptive.items",
  "version": 1,
  "items": [ /* one or more items below */ ]
}`;

const EXAMPLE_NUMERIC = {
  key: "alg-linear-slope-1",
  title: "Slope of a line",
  stem: "The line $y = 2x + 1$. What is the **slope**?",
  answer: { type: "numeric", answer: 2, tolerance: 0 },
  explanation: "The coefficient of $x$ is the slope.",
  domainPath: "algebra/linear",
  difficulty: -0.5,
  timeLimitSec: 90,
  tags: ["algebra", "warmup"],
  active: true,
};

const EXAMPLE_MCQ = {
  key: "alg-quad-disc-1",
  title: "Discriminant",
  stem: "For $x^2 - 5x + 6 = 0$, the discriminant is:",
  answer: {
    type: "mcq",
    options: ["1", "13", "25", "36"],
    answer: "1",
  },
  domainSlug: "quadratic",
  difficulty: 0.7,
  tags: ["algebra", "quadratic"],
};

const EXAMPLE_SHORT = {
  key: "calc-power-rule-1",
  title: "Power rule",
  stem: "Find $\\frac{d}{dx}(x^3)$. Enter your answer like `3x^2`.",
  answer: { type: "short", answer: "3x^2", ignoreCase: true },
  domainPath: "calculus/derivatives",
  difficulty: -0.3,
  timeLimitSec: 120,
  tags: ["calculus"],
};

const EXAMPLE_GRAPH = {
  key: "alg-graph-intercept-1",
  title: "Y-intercept from a graph",
  stem: `Graph of $y = -\\frac{1}{2}x + 1$:

:::graph
{"fn":"-0.5*x+1","xMin":-4,"xMax":4,"yMin":-2,"yMax":4,"label":"y = −½x + 1"}
:::

What is the **y-intercept**?`,
  answer: { type: "numeric", answer: 1, tolerance: 0 },
  domainPath: "algebra/linear",
  difficulty: 0.2,
  tags: ["graph", "linear"],
};

function pretty(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function CopyBlock({ title, code }: { title: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="author-example">
      <div className="author-example__bar">
        <span className="author-example__title">{title}</span>
        <button type="button" className="app-btn app-btn--ghost" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="author-example__code">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function PreviewCard({ label, stem }: { label: string; stem: string }) {
  return (
    <div className="author-preview app-panel">
      <p className="author-preview__label">{label}</p>
      <div className="player-item__stem">
        <ItemContent content={stem} />
      </div>
    </div>
  );
}

export default function ItemAuthorsPage() {
  return (
    <article className="author-guide">
      <p className="author-guide__eyebrow">For item authors</p>
      <h1 className="author-guide__title">Item bank format</h1>
      <p className="author-guide__lead">
        Build and share tasks as an <code>a_daptive.items</code> JSON pack.
        Stems use Markdown and <strong>LaTeX-like</strong> math. Below are the
        main question types and optional settings, with live previews.
      </p>
      <div className="author-guide__actions">
        <Link href="/methodist/items/exchange" className="app-btn app-btn--primary">
          Open import / export
        </Link>
        <Link href="/methodist/items" className="app-btn app-btn--ghost">
          Create item in UI
        </Link>
      </div>

      <section className="author-section">
        <h2>Pack wrapper</h2>
        <p>
          Every file starts with format and version, then an <code>items</code>{" "}
          array.
        </p>
        <CopyBlock title="File envelope" code={PACK_WRAPPER} />
      </section>

      <section className="author-section">
        <h2>Item settings</h2>
        <p>Required fields first; everything else is optional.</p>
        <div className="author-table-wrap app-panel">
          <table className="author-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Required</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>title</code>
                </td>
                <td>yes</td>
                <td>Short label in banks and lists</td>
              </tr>
              <tr>
                <td>
                  <code>stem</code>
                </td>
                <td>yes</td>
                <td>Student-facing prompt (Markdown + LaTeX-like math)</td>
              </tr>
              <tr>
                <td>
                  <code>answer</code>
                </td>
                <td>yes</td>
                <td>
                  Scoring object: <code>numeric</code>, <code>mcq</code>, or{" "}
                  <code>short</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>key</code>
                </td>
                <td>no</td>
                <td>Stable id — re-import updates the same item</td>
              </tr>
              <tr>
                <td>
                  <code>explanation</code>
                </td>
                <td>no</td>
                <td>Solution notes (not shown as the stem)</td>
              </tr>
              <tr>
                <td>
                  <code>domainPath</code> / <code>domainSlug</code>
                </td>
                <td>no</td>
                <td>
                  Leaf domain, e.g. <code>algebra/linear</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>difficulty</code>
                </td>
                <td>no</td>
                <td>Rasch difficulty (default 0; harder → higher)</td>
              </tr>
              <tr>
                <td>
                  <code>timeLimitSec</code>
                </td>
                <td>no</td>
                <td>
                  Per-item time limit in seconds (player countdown; late answers
                  count as incorrect). Tests can also set an overall attempt
                  limit in the Content → Tests form.
                </td>
              </tr>
              <tr>
                <td>
                  <code>tags</code>
                </td>
                <td>no</td>
                <td>
                  Labels array, e.g. <code>["warmup","exam"]</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>active</code>
                </td>
                <td>no</td>
                <td>Default true — inactive items stay out of new picks</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="author-section">
        <h2>LaTeX-like math in stems</h2>
        <ul className="author-list">
          <li>
            Inline: <code>$y = 2x + 1$</code>
          </li>
          <li>
            Display: <code>{"$$\\int_0^1 x\\,dx$$"}</code>
          </li>
          <li>Bold / lists / code via normal Markdown</li>
        </ul>
      </section>

      <section className="author-section">
        <h2>1. Numeric</h2>
        <p>
          Number answers with optional <code>tolerance</code> (absolute).
        </p>
        <div className="author-split">
          <CopyBlock title="numeric item" code={pretty(EXAMPLE_NUMERIC)} />
          <PreviewCard label="Student preview" stem={EXAMPLE_NUMERIC.stem} />
        </div>
      </section>

      <section className="author-section">
        <h2>2. Multiple choice (MCQ)</h2>
        <p>
          <code>options</code> is the list shown to the student;{" "}
          <code>answer</code> must match one option exactly.
        </p>
        <div className="author-split">
          <CopyBlock title="mcq item" code={pretty(EXAMPLE_MCQ)} />
          <PreviewCard label="Student preview" stem={EXAMPLE_MCQ.stem} />
        </div>
      </section>

      <section className="author-section">
        <h2>3. Short text</h2>
        <p>
          Exact string match. Use <code>ignoreCase: true</code> for friendlier
          checking.
        </p>
        <div className="author-split">
          <CopyBlock title="short item" code={pretty(EXAMPLE_SHORT)} />
          <PreviewCard label="Student preview" stem={EXAMPLE_SHORT.stem} />
        </div>
      </section>

      <section className="author-section">
        <h2>4. Stem with a graph</h2>
        <p>
          Embed a <code>:::graph</code> block in the stem (JSON with{" "}
          <code>fn</code> and axis bounds). Pair it with any answer type.
        </p>
        <div className="author-split">
          <CopyBlock title="graph + numeric" code={pretty(EXAMPLE_GRAPH)} />
          <PreviewCard label="Student preview" stem={EXAMPLE_GRAPH.stem} />
        </div>
      </section>

      <section className="author-section">
        <h2>Next steps</h2>
        <ul className="author-list">
          <li>
            Full field reference: <code>docs/ITEM_EXCHANGE.md</code>
          </li>
          <li>
            Sample pack file: <code>examples/items.sample.json</code>
          </li>
          <li>
            Import a pack in the Content cabinet →{" "}
            <Link href="/methodist/items/exchange">Import / export</Link>
          </li>
        </ul>
      </section>
    </article>
  );
}
