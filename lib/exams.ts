"use client"

// The exam bank (backend app/routes/exam_bank.py): questions and papers used only in exams.
import { useCallback, useEffect, useRef, useState } from "react"
import api from "@/lib/api"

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

export interface ExamQuestion {
  id: number
  set: Passage | null
  category: string
  topic: string
  sub_topic: string | null
  question: string
  image_url: string | null
  options: string[]
  correct_index: number
  keep_option_order: boolean
  explanation: string | null
  difficulty: Difficulty
  is_active: boolean
  /** How many papers use it (question lists only). */
  papers?: number
}

export interface ExamMeta {
  categories: string[]
  topics: { category: string; topic: string; questions: number }[]
  companies: { id: number; name: string }[]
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
  company: { id: number; name: string } | null
  status: PaperStatus
  sections: string[]
  totals: Totals
  updated_at: string | null
}

export interface PaperItem {
  question: ExamQuestion
  /** null = the section's marks */
  marks: number | null
  negative_marks: number | null
  is_fixed: boolean
}

export interface PaperSection {
  name: string
  duration_mins: number | null
  marks: number | null
  negative_marks: number | null
  shuffle_questions: boolean
  shuffle_options: boolean
  pick_count: number | null
  questions: PaperItem[]
}

export interface PaperDetail extends Omit<PaperSummary, "sections"> {
  company_id: number | null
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

/** The paper as one student sees it: no answers. */
export interface StudentPaper {
  title: string
  instructions: string | null
  timer_mode: "whole" | "section"
  totals: Totals
  sections: {
    name: string
    duration_mins: number | null
    questions: {
      id: number
      passage: Passage | null
      question: string
      image_url: string | null
      /** `id` is the option's place in the stored question, whatever order it is shown in */
      options: { id: number; text: string }[]
      marks: number
      negative_marks: number
    }[]
  }[]
}

const BACKEND = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/api$/, "")

/** Uploaded pictures live on the backend; links are used as they are. */
export const imageSrc = (url: string) => (url.startsWith("/") ? BACKEND + url : url)

export const errorText = (err: any, fallback: string): string => err?.response?.data?.error || fallback

export function useExamMeta() {
  const [meta, setMeta] = useState<ExamMeta | null>(null)
  const reload = useCallback(() => {
    api.get("/exam-bank/meta").then((r) => setMeta(r.data)).catch(() => {})
  }, [])
  useEffect(reload, [reload])
  return { meta, reload }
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
  const [pages, setPages] = useState(0)
  const latest = useRef(0)

  const query = JSON.stringify(params)
  const [shownQuery, setShownQuery] = useState(query)
  if (query !== shownQuery) {       // filters changed: start from page 1 in the same render
    setShownQuery(query)
    setPage(1)
  }

  const load = useCallback(async () => {
    const request = ++latest.current
    setLoading(true)
    try {
      const { data } = await api.get(url, { params: { ...JSON.parse(query), page, per_page: pageSize } })
      if (request !== latest.current) return
      setRows(data[key])
      setTotal(data.total)
      setPages(data.pages)
      setFailed(false)
      if (data.pages && page > data.pages) setPage(data.pages)    // the last row of the last page went away
    } catch {
      if (request === latest.current) { setRows([]); setTotal(0); setPages(0); setFailed(true) }
    } finally {
      if (request === latest.current) setLoading(false)
    }
  }, [url, key, query, page, pageSize])

  useEffect(() => { load() }, [load])

  return {
    rows, loading, failed, reload: load,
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
