// SQL practice: students write SELECT queries on sample databases. The backend checks every answer
// (app/routes/sql_practice.py); this file only fetches and posts.
import api from "@/lib/api"

export type SqlDatabase = "college" | "company" | "shop"
export type Difficulty = "Easy" | "Medium" | "Hard"

export interface SqlColumnInfo {
  name: string
  type: string
  nullable: boolean
  primary: boolean
  unique: boolean
  references: { table: string; column: string } | null
}
export interface SqlTable { name: string; rows: number; columns: SqlColumnInfo[] }
export interface SqlRelationship { from_table: string; from_column: string; to_table: string; to_column: string }
export interface SqlSchema { name: SqlDatabase; label: string; tables: SqlTable[]; relationships: SqlRelationship[] }

export interface ResultColumn { name: string; type: string; numeric: boolean }
export interface SqlResult { columns: ResultColumn[]; rows: unknown[][]; truncated: boolean; elapsed_ms?: number }
export interface ExpectedResult { columns: ResultColumn[]; rows: unknown[][]; total_rows: number }

export interface SqlQuestionItem {
  slug: string
  title: string
  database: SqlDatabase
  database_label: string
  difficulty: Difficulty
  topics: string[]
  points: number
  solved: boolean
  tries: number
}
export interface SqlQuestion extends SqlQuestionItem {
  question: string
  hint: string | null
  order_matters: boolean
  expected: ExpectedResult
  last_query: string | null
  solution: string | null
  next_slug: string | null
}
export interface SqlQuestionList {
  questions: SqlQuestionItem[]
  solved: number
  total: number
  databases: { name: SqlDatabase; label: string }[]
  topics: string[]
  enabled: boolean
}
export interface SubmitResult {
  correct: boolean
  reason: string | null
  error: { message: string; code: string } | null
  result: SqlResult | null
  points_awarded: number
  already_solved: boolean
  tries: number
  solution: string
}

export const DATABASE_LABELS: Record<SqlDatabase, string> = { college: "College", company: "Company", shop: "Online shop" }
export const DATABASE_BLURB: Record<SqlDatabase, string> = {
  college: "Departments, students, subjects, faculty, marks, attendance and placements",
  company: "Departments, employees and their managers, projects, salary history and leaves",
  shop: "Categories, products, customers, orders, order items, payments and reviews",
}

/** The error text of a failed request, as the backend wrote it. */
export function errorText(e: unknown, fallback = "Something went wrong"): string {
  const data = (e as { response?: { data?: { error?: unknown; message?: string } } })?.response?.data
  if (typeof data?.error === "string") return data.error
  return data?.message || fallback
}

export const fetchSchema = () => api.get<{ databases: SqlSchema[] }>("/sql/databases").then((r) => r.data.databases)
export const fetchQuestions = () => api.get<SqlQuestionList>("/sql/questions").then((r) => r.data)
export const fetchQuestion = (slug: string) => api.get<SqlQuestion>(`/sql/questions/${slug}`).then((r) => r.data)
export const runQuery = (database: SqlDatabase, query: string) =>
  api.post<{ result: SqlResult }>("/sql/run", { database, query }).then((r) => r.data.result)
export const submitQuery = (slug: string, query: string) =>
  api.post<SubmitResult>(`/sql/questions/${slug}/submit`, { query }).then((r) => r.data)

// ── Staff ──
export interface AdminSqlQuestion {
  id: number
  slug: string
  title: string
  database: SqlDatabase
  difficulty: Difficulty
  topics: string[]
  question: string
  hint: string | null
  solution: string
  order_matters: boolean
  points: number | null
  points_given: number
  sort_order: number
  is_active: boolean
  expected: ExpectedResult
  students_tried: number
  students_solved: number
}
export type AdminSqlInput = Partial<Omit<AdminSqlQuestion, "id" | "expected" | "points_given" | "students_tried" | "students_solved">>

export const adminFetchQuestions = () =>
  api.get<{ questions: AdminSqlQuestion[]; topics: string[]; enabled: boolean }>("/super-admin/sql/questions").then((r) => r.data)
export const adminFetchSchema = () => api.get<{ databases: SqlSchema[] }>("/super-admin/sql/databases").then((r) => r.data.databases)
export const adminCreate = (q: AdminSqlInput) => api.post<AdminSqlQuestion>("/super-admin/sql/questions", q).then((r) => r.data)
export const adminUpdate = (id: number, q: AdminSqlInput) => api.patch<AdminSqlQuestion>(`/super-admin/sql/questions/${id}`, q).then((r) => r.data)
export const adminDelete = (id: number) => api.delete(`/super-admin/sql/questions/${id}`)
export const adminBulk = (questions: unknown[]) =>
  api.post<{ created: number; updated: number; errors: { item: string; error: string }[] }>("/super-admin/sql/questions/bulk", { questions }).then((r) => r.data)
export const adminCheck = (database: SqlDatabase, query: string) =>
  api.post<{ result: SqlResult }>("/super-admin/sql/check", { database, query }).then((r) => r.data.result)

/** A cell as text: NULL shown as NULL. */
export function cellText(v: unknown): string {
  if (v === null || v === undefined) return "NULL"
  return String(v)
}
