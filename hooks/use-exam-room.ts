"use client"

/**
 * A running exam: questions, answers, clock, and saving (backend app/routes/exam_student.py).
 *
 * The server keeps the time and the answers. Every answer is also written to this
 * browser first and leaves it only when the server has it, so a refresh, a crash
 * or a short internet drop loses nothing.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import type { ExamSettings, StudentSection } from "@/lib/exams"
import api from "@/lib/api"

export interface Answer { selected: number | null; marked: boolean }
type Answers = Record<string, Answer>
type Action = "next" | "submit" | null

export interface Room {
  title: string
  timer_mode: "whole" | "section"
  settings: ExamSettings
  /** With a timer per section, only the current one has its questions. */
  sections: (StudentSection & { count: number })[]
  section_index: number
  tab_switches: number
}

export interface Announcement { at: string; text: string }

interface Clock { state: "in_progress" | "submitted"; section_index: number; seconds_left: number; submitted_by: "student" | "time" | "tabs" | null }

interface Unsent { key: string; answers: Answers; events: { id: string; kind: string }[] }

export type Stage = "loading" | "writing" | "moved" | "failed" | "finished"

const SAVE_AFTER_MS = 300
const RETRY_MS = 3_000
/** Also how the server knows the student is still connected, and how extra time and announcements arrive. */
const CHECK_IN_MS = 30_000
const TIMEOUT = { timeout: 15_000 }

export function useExamRoom(examId: string, userId: number | string | undefined) {
  const url = `/exams/${examId}`
  const storage = `careerezi_exam:${userId}:${examId}`

  const [stage, setStage] = useState<Stage>("loading")
  const [room, setRoom] = useState<Room | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [left, setLeft] = useState<number | null>(null)
  const [link, setLink] = useState<"saved" | "saving" | "offline">("saved")
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [submittedBy, setSubmittedBy] = useState<Clock["submitted_by"]>(null)

  const unsent = useRef<Unsent>({ key: "", answers: {}, events: [] })
  const current = useRef<Answers>({})            // what `answers` shows
  const syncNo = useRef(0)
  const heard = useRef(0)                        // announcements this page has
  const section = useRef(0)
  const last = useRef(true)                      // no section after this one
  const deadline = useRef<number | null>(null)   // on this computer's own steady clock, which nobody can set back
  const busy = useRef(false)
  const wanted = useRef<Action>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const live = useRef(false)

  const store = useCallback(() => {
    try { localStorage.setItem(storage, JSON.stringify(unsent.current)) } catch { /* private mode: still saved by sending */ }
  }, [storage])

  const setClock = useCallback((c: Clock) => {
    deadline.current = performance.now() + c.seconds_left * 1000
    setLeft(c.seconds_left)
  }, [])

  const finish = useCallback((by: Clock["submitted_by"]) => {
    live.current = false
    clearTimeout(timer.current)
    try { localStorage.removeItem(storage) } catch { /* nothing to remove */ }
    setSubmittedBy(by)
    setStage("finished")
  }, [storage])

  const open = useCallback(async () => {
    let stored: Unsent | null = null
    try { stored = JSON.parse(localStorage.getItem(storage) ?? "null") } catch { /* unreadable: start clean */ }
    const { data } = await api.post(`${url}/open`, { last_key: stored?.key ?? null }, TIMEOUT)
    if (data.state === "submitted") { finish(data.submitted_by); return }
    const sections = data.sections as Room["sections"]
    const shown = new Set(sections.flatMap((s) => s.questions.map((q) => String(q.id))))
    const kept: Answers = data.keep_unsent
      ? Object.fromEntries(Object.entries(stored?.answers ?? {}).filter(([q]) => shown.has(q))) : {}
    unsent.current = { key: data.key, answers: kept, events: stored?.events ?? [] }
    syncNo.current = data.sync_no
    section.current = data.section_index
    last.current = data.timer_mode === "whole" || data.section_index === sections.length - 1
    wanted.current = null
    store()
    current.current = { ...data.answers, ...kept }
    setAnswers(current.current)
    setRoom(data)
    heard.current = data.announcements.length
    setAnnouncements(data.announcements)
    setClock(data)
    live.current = true
    setStage("writing")
  }, [url, storage, finish, store, setClock])

  /** Send everything that is waiting. One request at a time; a failed one is tried again until it arrives. */
  const send = useCallback(async (action: Action = null) => {
    if (action) wanted.current = action
    if (busy.current || !live.current) return
    busy.current = true
    clearTimeout(timer.current)
    const now = { answers: { ...unsent.current.answers }, events: unsent.current.events.slice(0, 100), action: wanted.current }
    let again: number | null = null
    setLink("saving")
    try {
      const { data } = await api.post<Clock & { announcements?: Announcement[] }>(`${url}/sync`, {
        seen: heard.current,
        key: unsent.current.key, sync_no: ++syncNo.current, section_index: section.current, action: now.action, events: now.events,
        answers: Object.entries(now.answers).map(([q, a]) => ({ question_id: Number(q), ...a })),
      }, TIMEOUT)
      for (const [q, a] of Object.entries(now.answers)) if (unsent.current.answers[q] === a) delete unsent.current.answers[q]
      const sent = new Set(now.events.map((e) => e.id))
      unsent.current.events = unsent.current.events.filter((e) => !sent.has(e.id))
      store()
      if (wanted.current === now.action) wanted.current = null
      if (data.announcements?.length) {
        heard.current += data.announcements.length
        setAnnouncements((a) => [...a, ...data.announcements!])
      }
      if (data.state === "submitted") finish(data.submitted_by)
      else if (data.section_index !== section.current) await open()
      else setClock(data)
      setLink("saved")
      if (wanted.current || unsent.current.events.length || Object.keys(unsent.current.answers).length) again = SAVE_AFTER_MS
    } catch (err: any) {
      if (err?.response?.data?.code === "moved") { live.current = false; setStage("moved") }
      else if (err?.response?.status === 403 || err?.response?.status === 404) { live.current = false; setStage("failed") }
      else { setLink("offline"); again = RETRY_MS }
    } finally {
      busy.current = false
      if (live.current) timer.current = setTimeout(() => send(), again ?? CHECK_IN_MS)
    }
  }, [url, store, finish, open, setClock])

  const soon = useCallback(() => {
    if (busy.current) return                     // the running request schedules the next one
    clearTimeout(timer.current)
    timer.current = setTimeout(() => send(), SAVE_AFTER_MS)
  }, [send])

  const timeUp = left === 0

  const answer = useCallback((questionId: number, patch: Partial<Answer>) => {
    if (!live.current || timeUp) return
    const next = { ...(current.current[questionId] ?? { selected: null, marked: false }), ...patch }
    current.current = { ...current.current, [questionId]: next }
    setAnswers(current.current)
    unsent.current.answers[questionId] = next
    store()
    soon()
  }, [timeUp, store, soon])

  /** Note something that happened. With `once`, at most one per exam. */
  const note = useCallback((kind: string, once = false) => {
    if (!live.current) return
    unsent.current.events.push({ id: once ? kind : Math.random().toString(36).slice(2, 14) + Date.now().toString(36), kind })
    store()
    soon()
  }, [store, soon])

  const start = useCallback(() => {
    setStage("loading")
    open().then(() => soon()).catch(() => setStage("failed"))
  }, [open, soon])
  // Once, even when React mounts twice in development: every open() takes the exam over from the one before
  const started = useRef(false)
  useEffect(() => {
    if (userId === undefined || started.current) return
    started.current = true
    start()
  }, [userId, start])
  useEffect(() => () => clearTimeout(timer.current), [])

  // The clock. At zero the last answers go out together with the request to move on.
  useEffect(() => {
    if (stage !== "writing") return
    const tick = setInterval(() => {
      if (deadline.current === null) return
      const seconds = Math.max(0, Math.ceil((deadline.current - performance.now()) / 1000))
      setLeft(seconds)
      if (seconds === 0) { deadline.current = null; send(last.current ? "submit" : "next") }
    }, 500)
    return () => clearInterval(tick)
  }, [stage, send])

  // Back from another tab, from sleep, or online again: save, and read the server's clock
  useEffect(() => {
    const wake = () => { send() }
    document.addEventListener("visibilitychange", wake)
    window.addEventListener("online", wake)
    return () => { document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake) }
  }, [send])

  return { stage, room, announcements, answers, left, timeUp, link, submittedBy, answer, note, send, start, isLast: last.current }
}
