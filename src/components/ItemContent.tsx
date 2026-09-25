"use client";

import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export type GraphSpec = {
  fn: string;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  samples?: number;
  label?: string;
};

const GRAPH_BLOCK =
  /:::graph\s*\n([\s\S]*?)\n:::/g;

function parseGraphBody(body: string): GraphSpec | null {
  try {
    return JSON.parse(body.trim()) as GraphSpec;
  } catch {
    return null;
  }
}

/** Safe-ish evaluator for expressions in x (numbers, + - * / ^, parentheses, Math.*). */
function compileFn(expr: string): ((x: number) => number) | null {
  const sanitized = expr
    .replace(/\^/g, "**")
    .replace(/\bsin\b/g, "Math.sin")
    .replace(/\bcos\b/g, "Math.cos")
    .replace(/\btan\b/g, "Math.tan")
    .replace(/\bexp\b/g, "Math.exp")
    .replace(/\blog\b/g, "Math.log")
    .replace(/\bsqrt\b/g, "Math.sqrt")
    .replace(/\babs\b/g, "Math.abs")
    .replace(/\bpi\b/gi, "Math.PI")
    .replace(/\be\b/g, "Math.E");

  if (!/^[\d\s+\-*/().,xMathsincotaexpqlgbrPIE_]+$/i.test(sanitized.replace(/\*\*/g, ""))) {
    return null;
  }
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function("x", `return (${sanitized});`) as (x: number) => number;
    fn(0);
    return fn;
  } catch {
    return null;
  }
}

function FunctionGraph({ spec }: { spec: GraphSpec }) {
  const width = 480;
  const height = 280;
  const pad = 36;
  const xMin = spec.xMin ?? -5;
  const xMax = spec.xMax ?? 5;
  const yMin = spec.yMin ?? -5;
  const yMax = spec.yMax ?? 5;
  const samples = spec.samples ?? 200;

  const path = useMemo(() => {
    const fn = compileFn(spec.fn);
    if (!fn) return "";
    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const x = xMin + ((xMax - xMin) * i) / samples;
      let y: number;
      try {
        y = fn(x);
      } catch {
        continue;
      }
      if (!Number.isFinite(y)) continue;
      const sx = pad + ((x - xMin) / (xMax - xMin)) * (width - 2 * pad);
      const sy = height - pad - ((y - yMin) / (yMax - yMin)) * (height - 2 * pad);
      pts.push(`${sx.toFixed(2)},${sy.toFixed(2)}`);
    }
    return pts.length ? `M ${pts.join(" L ")}` : "";
  }, [spec.fn, xMin, xMax, yMin, yMax, samples]);

  const x0 =
    xMin < 0 && xMax > 0
      ? pad + ((0 - xMin) / (xMax - xMin)) * (width - 2 * pad)
      : null;
  const y0 =
    yMin < 0 && yMax > 0
      ? height - pad - ((0 - yMin) / (yMax - yMin)) * (height - 2 * pad)
      : null;

  return (
    <figure className="my-6 overflow-hidden rounded-sm border border-[var(--line)] bg-[var(--surface)]">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={spec.label ?? `Graph of ${spec.fn}`}
      >
        <rect width={width} height={height} fill="transparent" />
        {x0 !== null && (
          <line
            x1={x0}
            y1={pad}
            x2={x0}
            y2={height - pad}
            stroke="var(--line)"
            strokeWidth={1}
          />
        )}
        {y0 !== null && (
          <line
            x1={pad}
            y1={y0}
            x2={width - pad}
            y2={y0}
            stroke="var(--line)"
            strokeWidth={1}
          />
        )}
        {path && (
          <path
            d={path}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <text
          x={pad}
          y={20}
          className="fill-[var(--muted)]"
          style={{ fontSize: 12, fontFamily: "var(--font-body)" }}
        >
          {spec.label ?? `y = ${spec.fn}`}
        </text>
      </svg>
    </figure>
  );
}

type Segment =
  | { kind: "md"; text: string }
  | { kind: "graph"; spec: GraphSpec };

function splitContent(source: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(GRAPH_BLOCK.source, "g");
  while ((match = re.exec(source)) !== null) {
    if (match.index > last) {
      segments.push({ kind: "md", text: source.slice(last, match.index) });
    }
    const spec = parseGraphBody(match[1]);
    if (spec) segments.push({ kind: "graph", spec });
    last = match.index + match[0].length;
  }
  if (last < source.length) {
    segments.push({ kind: "md", text: source.slice(last) });
  }
  return segments;
}

export function ItemContent({ content }: { content: string }) {
  const segments = useMemo(() => splitContent(content), [content]);

  return (
    <div className="item-content space-y-2 text-[1.05rem] leading-relaxed text-[var(--ink)]">
      {segments.map((seg, i) =>
        seg.kind === "graph" ? (
          <FunctionGraph key={i} spec={seg.spec} />
        ) : (
          <ReactMarkdown
            key={i}
            remarkPlugins={[remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {seg.text}
          </ReactMarkdown>
        ),
      )}
    </div>
  );
}
