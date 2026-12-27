"use client"

// The exam bank (backend app/routes/exam_bank.py): questions and papers used only in exams.
import { useCallback, useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import api from "@/lib/api"
import type { ProblemBrief, StudentProblem } from "@/lib/exam-code"

export type Difficulty = "Easy" | "Medium" | "Hard"
export const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard"]
export const DIFFICULTY_CHIP: Record<Difficulty, string> = {
  Easy: "chip chip-success", Medium: "chip chip-warning", Hard: "chip chip-danger",
}

/** A passage, table or image that several questions share. */
export interface Passage {
  id: number
  title: string
  passage: string | null
  image_url: string | null
}

export type QuestionKind = "mcq" | "coding" | "essay" | "speaking"
/** Marked by AI after the exam (backend services/exam_marking.py) */
export const WRITTEN_KINDS: QuestionKind[] = ["essay", "speaking"]
export const isWritten = (kind: string | undefined) => kind === "essay" || kind === "speaking"
export const KIND_LABEL: Record<QuestionKind, string> = {
  mcq: "Multiple choice", coding: "Coding", essay: "Essay (AI-marked)", speaking: "Spoken English (AI-marked)",
}

/** A share of the mark, from 0 to 100. Same keys as DEFAULT_WEIGHTS in services/exam_marking.py */
export type Criterion = "content" | "organisation" | "language" | "fluency" | "accuracy"
export const CRITERION_LABEL: Record<Criterion, string> = {
  content: "Content", organisation: "Organisation", language: "Language", fluency: "Fluency", accuracy: "Reading accuracy",
}
export const DEFAULT_WEIGHTS: Record<"essay" | "talk" | "read", Partial<Record<Criterion, number>>> = {
  essay: { content: 50, organisation: 25, language: 25 },
  talk: { content: 35, organisation: 20, language: 25, fluency: 20 },
  read: { accuracy: 70, fluency: 30 },
}

/** How an essay or spoken answer is set. `points`: what a good answer covers, for the AI; students never see it */
export interface WrittenTask {
  min_words?: number; max_words?: number
  mode?: "talk" | "read"; passage?: string | null; prep_seconds?: number; speak_seconds?: number
  points?: string | null
  weights?: Partial<Record<Criterion, number>>
}

export interface ExamQuestion {
  id: number
  kind: QuestionKind
  /** Coding only, like `code` */
  title: string | null
  code: ProblemBrief | null
  /** Essays and spoken answers only */
  task?: WrittenTask | null
  set: Passage | null
  category: string
  topic: string
  sub_topic: string | null
  question: string
  image_url: string | null
  options: string[]
  /** null for a coding problem */
  correct_index: number | null
  keep_option_order: boolean
  explanation: string | null
  difficulty: Difficulty
  is_active: boolean
  /** How many papers use it (question lists only). */
  papers?: number
  /** How it went in every exam that used it unchanged: totals only (question lists only) */
  quality?: QuestionQuality | null
  /** The first question of its family, when AI wrote it from another one */
  variant_of_id?: number | null
  // Question lists only:
  /** Written by AI and not approved yet: no paper can use it */
  is_draft?: boolean
  source?: "human" | "ai"
  /** AI solved the draft again without its answer. `answer`: the option it found; null for none */
  ai_check?: { agrees: boolean; answer: number | null; why: string | null; missing?: boolean; edited?: boolean } | null
  /** AI versions can be made from it */
  can_vary?: boolean
}

/** A question or problem in one line. */
export const questionName = (q: Pick<ExamQuestion, "title" | "question">) => q.title ?? q.question
/** What the question form sends. */
export interface QuestionQuality {
  exams: number; shown: number; percent: number | null; gap: number | null
  flags: ("check_key" | "too_easy" | "too_hard" | "reversed" | "skipped")[]; popular: number | null
}

export type QuestionFields = Omit<ExamQuestion, "id" | "kind" | "title" | "code" | "set" | "is_active" | "papers" | "quality"> & { set_id: number | null }

/** Bank papers are given to colleges and vendors in groups, never one by one (backend routes/exam_groups.py). */
export interface PaperGroup {
  id: number
  name: string
  description: string | null
  /** Only for the logo */
  company: { id: number; name: string; slug: string; logo_url: string | null; logo_color: string | null; logo_letter: string | null } | null
}
/** Who gets a paper that is in the group: college admins, vendors at one of their colleges, and HODs. CareerEzi only. */
export interface GivenGroup extends PaperGroup { colleges: number; vendor_colleges: number; hods: number }
export interface GroupInfo extends GivenGroup { ready: number; draft: number }
export interface GroupAccessRow { college_id: number; college: string; vendor: string | null; given: boolean; conducts: boolean }
export interface GroupDetail extends GroupInfo { papers: PaperSummary[]; access: GroupAccessRow[]; hod_names: string[] }

/** "6 colleges and 2 vendors have this group", or that nobody does. */
export function givenText({ colleges, vendor_colleges: vendors, hods }: Pick<GivenGroup, "colleges" | "vendor_colleges" | "hods">): string {
  const parts = [colleges && `${colleges} ${colleges === 1 ? "college" : "colleges"}`,
    vendors && `vendors at ${vendors} ${vendors === 1 ? "college" : "colleges"}`, hods && `${hods} ${hods === 1 ? "HOD" : "HODs"}`].filter(Boolean)
  return parts.join(", ").replace(/, ([^,]*)$/, " and $1")
}

/** What someone may choose for an exam. A group that isn't `open` has only its name and number of papers. */
export interface LibraryGroup extends PaperGroup { papers: number; open: boolean }
export interface Library { own: number; groups: LibraryGroup[] }
export interface PaperOutline extends Omit<PaperSummary, "sections"> {
  /** Why this college can't have it yet, for example no AI marking */
  blocked: string[]
  instructions: string | null
  timer_mode: "whole" | "section"
  sections: {
    name: string; type: QuestionKind; questions: number; out_of: number; marks: number; negative: boolean; minutes: number | null
    topics: { topic: string; questions: number }[]; levels: Partial<Record<Difficulty, number>>
  }[]
}

export interface ExamMeta {
  categories: string[]
  /** Empty for vendors and colleges */
  groups: GivenGroup[]
  topics: { category: string; topic: string; questions: number }[]
  companies: { id: number; name: string }[]
  /** The compiler server is connected: coding problems can be tested */
  compiler_ready: boolean
  /** May make papers ready and approve AI drafts */
  can_publish: boolean
}

export type PaperStatus = "draft" | "ready" | "archived"
export const STATUS_CHIP: Record<PaperStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "chip chip-warning" },
  ready: { label: "Ready", className: "chip chip-success" },
  archived: { label: "Archived", className: "chip chip-neutral" },
}

export interface Totals { questions: number; marks: number; minutes: number | null }

export interface PaperSummary {
  id: number
  title: string
  /** null: its own paper of a vendor or college, or a bank paper still to be put in a group */
  group: { id: number; name: string } | null
  status: PaperStatus
  sections: string[]
  totals: Totals
  updated_at: string | null
  /** Super admin only: the vendor or college it belongs to. Empty for a bank paper. */
  owner_name?: string | null
}

export interface PaperItem {
  question: ExamQuestion
  /** null = the section's marks */
  marks: number | null
  negative_marks: number | null
  is_fixed: boolean
  /** In an exam: the wording was changed here and isn't saved yet. */
  edit?: QuestionFields
}

export interface PaperSection {
  name: string
  type: QuestionKind
  duration_mins: number | null
  marks: number | null
  negative_marks: number | null
  shuffle_questions: boolean
  shuffle_options: boolean
  pick_count: number | null
  questions: PaperItem[]
}

export interface PaperDetail extends Omit<PaperSummary, "sections"> {
  group_id: number | null
  instructions: string | null
  timer_mode: "whole" | "section"
  duration_mins: number | null
  version: number
  check: { errors: string[]; warnings: string[] }
  sections: PaperSection[]
}

/** What one student gets. Same rules as `totals` in the backend's services/exam_papers.py. */
export function paperTotals(p: Pick<PaperDetail, "timer_mode" | "duration_mins" | "sections">): Totals {
  let questions = 0, marks = 0
  for (const s of p.sections) {
    const each = s.questions.map((q) => q.marks ?? s.marks ?? 0)
    const given = s.pick_count ? each.slice(0, s.pick_count) : each
    questions += given.length
    marks += given.reduce((a, b) => a + b, 0)
  }
  const minutes = p.timer_mode === "whole"
    ? p.duration_mins
    : p.sections.reduce((n, s) => n + (s.duration_mins ?? 0), 0) || null
  return { questions, marks: Math.round(marks * 100) / 100, minutes }
}

/** A question as a student sees it: no answer. */
export interface StudentQuestion {
  id: number
  /** Coding problems only */
  title: string | null
  coding: StudentProblem | null
  passage: Passage | null
  question: string
  image_url: string | null
  /** `id` is the option's place in the stored question, whatever order it is shown in */
  options: { id: number; text: string }[]
  /** Essays and spoken answers only: what the student is asked to do */
  task: Pick<WrittenTask, "min_words" | "max_words" | "mode" | "passage" | "prep_seconds" | "speak_seconds"> | null
  marks: number
  negative_marks: number
}

export interface StudentSection<Q = StudentQuestion> {
  name: string
  duration_mins: number | null
  questions: Q[]
}

export interface StudentPaper {
  title: string
  instructions: string | null
  timer_mode: "whole" | "section"
  totals: Totals
  sections: StudentSection[]
}

// ── Exams: a paper given to students ─────────────────────────────────────────

/** Same keys and choices as SETTINGS in the backend's services/exams.py. */
export interface ExamSettings {
  camera: boolean
  mic: boolean
  no_device: "allow" | "block"
  device_lost: "hide" | "note"
  block_copy: boolean
  full_screen: boolean
  tab_switch: "ignore" | "count" | "submit"
  tab_limit: number
  results_open: "after_end" | "on_submit" | "manual"
  show_answers: boolean
  /** Coding and essays: what may be pasted. "own" = only what was copied inside the exam's own boxes */
  paste: "allow" | "own" | "block"
  suggestions: boolean
  test_results: boolean
  /** Report only: the share of the marks that passes, 1 to 100; null = no pass mark. Can change at any time */
  pass_percent: number | null
}

export interface ExamType {
  id: number
  name: string
  /** Only in the lists for conducting: theirs to rename or delete. */
  own?: boolean
}

export interface ConductMeta {
  colleges: { id: number; name: string }[]
  types: ExamType[]
  presets: { key: string; name: string; settings: ExamSettings }[]
  /** Vendors and college admins: may write their own questions and papers */
  own_papers: boolean
  has_exams: boolean
}

export type ExamPhase = "draft" | "upcoming" | "live" | "ended" | "cancelled"
export const PHASE_CHIP: Record<ExamPhase, { label: string; className: string }> = {
  draft: { label: "Draft", className: "chip chip-warning" },
  upcoming: { label: "Upcoming", className: "chip chip-primary" },
  live: { label: "Open now", className: "chip chip-success" },
  ended: { label: "Closed", className: "chip chip-neutral" },
  cancelled: { label: "Cancelled", className: "chip chip-danger" },
}

/** {} / [] = no limit; null = every section of the branch. */
export interface ExamTargets { branches: Record<string, string[] | null>; passout_years: number[] }

export interface ExamSummary {
  id: number
  title: string
  type: ExamType | null
  college: { id: number; name: string }
  phase: ExamPhase
  starts_at: string | null
  ends_at: string | null
  totals: Totals
  targets: ExamTargets
  started: number
  finished: number
  invited?: number
  /** Super admin only: who conducts it, when that isn't CareerEzi */
  owner_name?: string | null
}

export interface ExamDetail extends ExamSummary {
  invited: number
  instructions: string | null
  timer_mode: "whole" | "section"
  duration_mins: number | null
  settings: ExamSettings
  sections: PaperSection[]
  check: PaperDetail["check"]
  /** What CareerEzi has to turn on first, for the sections as last saved */
  blocked: string[]
  paper: { id: number; title: string; status: PaperStatus } | null
  is_modified: boolean
  adjustments: Record<string, "cancel" | "full">
  /** Submitted papers that don't have the latest question change in their marks yet */
  left_to_mark: number
  /** Submitted papers with a program or an AI-marked answer that could not be checked */
  unchecked: number
  results_released: boolean
  results_open: boolean
  log: { at: string; by: string; text: string }[]
  announcements: { at: string; text: string }[]
  can: {
    /** It is theirs. Otherwise the super admin is only looking. */
    control: boolean
    /** Edit and schedule. Off when the permission was taken away. */
    conduct: boolean
    edit_paper: boolean
    add_questions: boolean
    update_paper: boolean
    see_results: boolean
  }
  version: number
  /** Students get an email when it is scheduled, moved or cancelled, and a reminder */
  email_on: boolean
  /** Only right after a change students are emailed about: false = the emails could not be started */
  emailing?: boolean
}

export type StudentExamState = "upcoming" | "open" | "in_progress" | "submitted" | "missed"

export interface StudentExam {
  id: number
  title: string
  type: ExamType | null
  totals: Totals
  starts_at: string
  ends_at: string
  state: StudentExamState
  results_open: boolean
  can_retake: boolean
  extra_mins: number
}

export const STATE_CHIP: Record<StudentExamState, { label: string; className: string }> = {
  upcoming: { label: "Upcoming", className: "chip chip-primary" },
  open: { label: "Not started", className: "chip chip-success" },
  in_progress: { label: "In progress", className: "chip chip-warning" },
  submitted: { label: "Submitted", className: "chip chip-neutral" },
  missed: { label: "Missed", className: "chip chip-danger" },
}

export const examHref = (e: StudentExam) => (e.state === "submitted" ? `/exams/${e.id}/result` : `/exams/${e.id}`)

export interface StudentExamDetail extends StudentExam {
  instructions: string | null
  timer_mode: "whole" | "section"
  sections: { name: string; type: PaperSection["type"]; minutes: number | null; questions: number }[]
  settings: ExamSettings
  now: string
}

export const formatWhen = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "Not set"

/** A date and time for <input type="datetime-local">, in this computer's time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

/** The same shape the server sends, so an unchanged value isn't an unsaved change. */
export const fromLocalInput = (value: string): string | null =>
  value ? new Date(value).toISOString().replace(/\.\d{3}Z$/, "Z") : null

export function useConductMeta() {
  const [meta, setMeta] = useState<ConductMeta | null>(null)
  const [failed, setFailed] = useState(false)
  const reload = useCallback(() => {
    api.get("/exam-manage/meta").then((r) => { setMeta(r.data); setFailed(false) }).catch(() => setFailed(true))
  }, [])
  useEffect(reload, [reload])
  return { meta, failed, reload }
}

/** Where this person's exam pages are: the same pages serve the CareerEzi team, vendors, college admins and branch admins. */
export function useExamBase(): string {
  const path = usePathname()
  if (path.startsWith("/branch-admin")) return "/branch-admin/exams"
  return path.startsWith("/vendor") ? "/vendor/exams" : path.startsWith("/admin") ? "/admin/exams" : "/super-admin/exams"
}

const BACKEND = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/api$/, "")

/** Uploaded pictures live on the backend; links are used as they are. */
export const imageSrc = (url: string) => (url.startsWith("/") ? BACKEND + url : url)

export const errorText = (err: any, fallback: string): string => err?.response?.data?.error || fallback

/** Report cards as a PDF, one page per student, over the exams of the progress report: the same `params`
 *  (college_id, type, days, branch, section, year, exams), and `user_id` for one student. Throws a readable message. */
export async function downloadReportCards(params: Record<string, unknown>, fileName = "report_cards.pdf") {
  try {
    const { data } = await api.get("/exam-results/report-cards.pdf", { params, responseType: "blob", timeout: 180_000 })
    const url = URL.createObjectURL(data)
    const a = document.createElement("a")
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  } catch (err: any) {
    let message = "Could not make the report cards. Please try again."
    try { message = JSON.parse(await err?.response?.data?.text())?.error || message } catch { /* not JSON */ }
    throw new Error(message)
  }
}

/** `enabled` false: this person has no questions of their own to choose from. */
export function useExamMeta(enabled = true) {
  const [meta, setMeta] = useState<ExamMeta | null>(null)
  const reload = useCallback(() => {
    if (enabled) api.get("/exam-bank/meta").then((r) => setMeta(r.data)).catch(() => {})
  }, [enabled])
  useEffect(reload, [reload])
  return { meta, reload }
}

/** One thing from the server. `url` null: nothing to load yet. */
export function useGet<T>(url: string | null) {
  const [state, setState] = useState<{ url: string | null; data: T | null; failed: boolean }>({ url: null, data: null, failed: false })
  const latest = useRef(0)
  const reload = useCallback(() => {
    const request = ++latest.current
    if (!url) return
    api.get(url).then((r) => ({ data: r.data as T, failed: false }), () => ({ data: null, failed: true }))
      .then((answer) => { if (request === latest.current) setState({ url, ...answer }) })
  }, [url])
  useEffect(reload, [reload])
  const current = state.url === url          // never show the last address's answer for this one
  return {
    data: current ? state.data : null, failed: current && state.failed, reload,
    set: (data: T) => setState({ url, data, failed: false }),
  }
}

/**
 * One page of a server list. `params` are the filters; changing them goes back
 * to page 1. Only the newest request's answer is used.
 */
export function usePagedList<T>(url: string, key: string, params: Record<string, string>, startSize = 25) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(startSize)
  const [total, setTotal] = useState(0)
  const [answer, setAnswer] = useState<any>(null)
  const [pages, setPages] = useState(0)
  const latest = useRef(0)

  const query = JSON.stringify(params)
  const [shownQuery, setShownQuery] = useState(query)
  if (query !== shownQuery) {       // filters changed: start from page 1 in the same render
    setShownQuery(query)
    setPage(1)
  }

  // `quiet`: a page that updates itself must not flicker, or lose its rows to one failed request
  const load = useCallback(async (quiet = false) => {
    const request = ++latest.current
    if (!quiet) setLoading(true)
    try {
      const { data } = await api.get(url, { params: { ...JSON.parse(query), page, per_page: pageSize } })
      if (request !== latest.current) return
      setRows(data[key])
      setAnswer(data)
      setTotal(data.total)
      setPages(data.pages)
      setFailed(false)
      if (data.pages && page > data.pages) setPage(data.pages)    // the last row of the last page went away
    } catch {
      if (request === latest.current && !quiet) { setRows([]); setTotal(0); setPages(0); setFailed(true) }
    } finally {
      if (request === latest.current) setLoading(false)
    }
  }, [url, key, query, page, pageSize])

  useEffect(() => { load() }, [load])

  return {
    rows, loading, failed, reload: useCallback(() => load(), [load]), refresh: useCallback(() => load(true), [load]),
    /** The whole last answer, for anything sent next to the rows. */
    data: answer,
    paging: {
      page, pages, total, pageSize, onPageChange: setPage,
      onPageSizeChange: (n: number) => { setPageSize(n); setPage(1) },
    },
  }
}

/** `value`, once it has stopped changing. */
export function useSettled<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return settled
}
