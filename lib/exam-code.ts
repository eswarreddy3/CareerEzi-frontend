// Coding problems in exams (backend app/services/exam_code/).

export type Language = "python" | "javascript" | "java" | "cpp" | "c"
export const LANGUAGES: Language[] = ["python", "javascript", "java", "cpp", "c"]
export const LANGUAGE_NAMES: Record<Language, string> = { python: "Python", javascript: "JavaScript", java: "Java", cpp: "C++", c: "C" }
/** Same as MAX_CODE in the backend. */
export const MAX_CODE = 50_000

const BASE_TYPES = { int: "Whole number", long: "Big whole number", float: "Decimal", bool: "True / false", str: "Text" }
/** Every type a function can take or return, with its name in plain words. */
export const VALUE_TYPES: [string, string][] = ["", "[]", "[][]"].flatMap((list) =>
  Object.entries(BASE_TYPES).map(([key, name]): [string, string] =>
    [key + list, list === "" ? name : `${list === "[]" ? "List" : "2D list"}: ${name.toLowerCase()}`]))

export interface Signature { name: string; params: { name: string; type: string }[]; returns: string }

export interface CodeTest {
  /** With a function: one value for each input. Without: the text given to the program. */
  args?: unknown[]
  input?: string
  expected: unknown
  hidden: boolean
  weight: number
}

/** The `code` of a coding problem. Holds hidden tests and the solution: only for people who manage it. */
export interface ProblemCode {
  /** null = the program reads input and prints output itself */
  signature: Signature | null
  tests: CodeTest[]
  order: "exact" | "any" | "deep"
  tolerance: number
  marking: "per_test" | "all"
  /** null: the box is empty. The server says what is missing */
  time_ms: number | null
  memory_mb: number | null
  languages: Language[]
  constraints: string
  solution: { language: Language; code: string }
  overrides: Partial<Record<Language, { starter?: string; driver?: string }>>
}

/** What lists and papers get instead of `code`. */
export interface ProblemBrief { languages: Language[]; tested: boolean; tests: number }

export type TestState = "ok" | "wrong" | "time" | "memory" | "output" | "crash" | "skipped"
export const TEST_STATE: Record<TestState, { label: string; className: string }> = {
  ok: { label: "Passed", className: "chip chip-success" },
  wrong: { label: "Wrong answer", className: "chip chip-danger" },
  time: { label: "Too slow", className: "chip chip-warning" },
  memory: { label: "Too much memory", className: "chip chip-warning" },
  output: { label: "Printed too much", className: "chip chip-warning" },
  crash: { label: "Error", className: "chip chip-danger" },
  skipped: { label: "Not run", className: "chip chip-neutral" },
}

export interface TestResult { state: TestState; value: unknown; printed: string; error: string; ms: number }

/** What a student may know about a problem. */
export interface StudentProblem {
  function: { name: string; inputs: string[] } | null
  samples: { input: string | string[]; expected: string }[]
  constraints: string
  languages: { key: Language; starter: string; time_ms: number }[]
  memory_mb: number
  tests: number
  marking: ProblemCode["marking"]
  order: ProblemCode["order"]
}

/** A program the student ran on the sample tests, or submitted. */
export interface CodeRun {
  id: number
  question_id: number
  kind: "run" | "submit"
  status: "queued" | "running" | "done" | "error"
  language: Language
  message: string | null
  compile_error: string | null
  /** Sample tests, after a run */
  tests: (Omit<TestResult, "value"> & { value: string | null })[] | null
  /** null when this exam doesn't tell */
  passed: number | null
  count: number | null
}

export const isWaiting = (run: CodeRun | null | undefined) => run?.status === "queued" || run?.status === "running"
