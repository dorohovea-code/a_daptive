import { z } from "zod";

export const answerSpecSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("mcq"),
    options: z.array(z.string()).min(2),
    answer: z.string(),
  }),
  z.object({
    type: z.literal("numeric"),
    answer: z.number(),
    tolerance: z.number().nonnegative().default(0),
  }),
  z.object({
    type: z.literal("short"),
    answer: z.string(),
    /** if true, compare case-insensitively after trim */
    ignoreCase: z.boolean().default(true),
  }),
]);

export type AnswerSpec = z.infer<typeof answerSpecSchema>;

export function parseAnswerSpec(raw: string): AnswerSpec {
  return answerSpecSchema.parse(JSON.parse(raw));
}

export function gradeAnswer(spec: AnswerSpec, submission: string): boolean {
  switch (spec.type) {
    case "mcq":
      return submission.trim() === spec.answer.trim();
    case "numeric": {
      const value = Number(submission.replace(",", ".").trim());
      if (Number.isNaN(value)) return false;
      return Math.abs(value - spec.answer) <= spec.tolerance;
    }
    case "short": {
      const a = spec.ignoreCase
        ? spec.answer.trim().toLowerCase()
        : spec.answer.trim();
      const b = spec.ignoreCase
        ? submission.trim().toLowerCase()
        : submission.trim();
      return a === b;
    }
  }
}

/** UI-only prompt shape — never includes the correct answer or tolerances. */
export type PublicPromptSpec =
  | { type: "mcq"; options: string[] }
  | { type: "numeric" }
  | { type: "short" };

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function toPublicPromptSpec(spec: AnswerSpec): PublicPromptSpec {
  if (spec.type === "mcq") {
    return { type: "mcq", options: shuffleInPlace([...spec.options]) };
  }
  return { type: spec.type };
}
