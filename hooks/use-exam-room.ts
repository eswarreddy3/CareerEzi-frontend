"use client"

/**
 * A running exam: questions, answers, clock, and saving (backend app/routes/exam_student.py).
 *
 * The server keeps the time and the answers. Every answer is also written to this
 * browser first and leaves it only when the server has it, so a refresh, a crash
 * or a short internet drop loses nothing.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import { errorText, type ExamSettings, type StudentSection } from "@/lib/exams"
import { isWaiting, type CodeRun, type Language } from "@/lib/exam-code"
import type { SpokenMeta } from "@/components/exams/written-question"
import api from "@/lib/api"

/** `language` and `code`: what is in the editor of a coding problem now. `text`: an essay, or what was
 * heard of a spoken answer, whose timing is in `meta`. The whole answer is always sent: the server
 * keeps what it is sent. */
export interface Answer {
  selected: number | null; marked: boolean; language: Language | null; code: string | null
  text?: string | null; meta?: SpokenMeta | null
}
/** The programs of one coding problem. `sent`: what was last submitted. */
export interface Programs { run?: CodeRun; submit?: CodeRun; sent?: { language: Language; code: string }; error?: string | null }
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

interface Clock { state: "in_progress" | "submitted"; section_index: number; seconds_left: number; submitted_by: "student" | "time" | "tabs" | "staff" | null }

interface Unsent { key: string; answers: Answers; events: { id: string; kind: string }[] }

export type Stage = "loading" | "writing" | "moved" | "failed" | "finished"

const SAVE_AFTER_MS = 300
/** While typing code: a save at most this often */
const SAVE_CODE_MS = 3_000
const RETRY_MS = 3_000
/** Also how the server knows the student is still connected, and how extra time and announcements arrive. */
const CHECK_IN_MS = 30_000
/** Away from the page for longer than this is noted when the student is back. A refresh is quicker. */
const LEFT_PAGE_MS = 10_000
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
  const [programs, setPrograms] = useState<Record<string, Programs>>({})
  const [seen, setSeen] = useState<Set<number>>(new Set())   // questions opened, kept in this browser only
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
  const due = useRef(Infinity)                   // when that timer fires
  const polls = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())       // one for each waiting program
  const written = useRef<Record<string, Partial<Record<Language, string>>>>({})      // code in each language, kept in this browser only
  const live = useRef(false)
  const arrived = useRef(0)                      // when this page was opened
  if (!arrived.current) arrived.current = Date.now()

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
    polls.current.forEach(clearTimeout)
    try { localStorage.removeItem(storage); localStorage.removeItem(`${storage}:code`); localStorage.removeItem(`${storage}:seen`); localStorage.removeItem(`${storage}:left`) } catch { /* nothing to remove */ }
    setSubmittedBy(by)
    setStage("finished")
  }, [storage])

  const schedule = useCallback((ms: number, run: () => void) => {
    clearTimeout(timer.current)
    due.current = performance.now() + ms
    timer.current = setTimeout(run, ms)
  }, [])

  const setProgram = useCallback((questionId: number | string, patch: Programs) =>
    setPrograms((all) => ({ ...all, [questionId]: { ...all[questionId], ...patch } })), [])

  const stopPoll = useCallback((key: string) => {
    clearTimeout(polls.current.get(key))
    polls.current.delete(key)
  }, [])

  /** Ask for a waiting program until it is done. Slower when it takes long, so a full queue isn't made fuller. */
  const poll = useCallback((run: CodeRun, tries = 0) => {
    const key = `${run.question_id}:${run.kind}`
    stopPoll(key)
    if (!isWaiting(run)) return
    const mine = setTimeout(async () => {
      let next: CodeRun | undefined = run
      try { next = (await api.get<CodeRun>(`${url}/code/${run.id}`, TIMEOUT)).data } catch (err: any) {
        if (err?.response?.status === 404) next = undefined          // removed: a newer one took its place
      }
      // A newer program was sent while this answer was on its way: it is no longer about what is shown
      if (!live.current || polls.current.get(key) !== mine) return
      if (!next) { stopPoll(key); setProgram(run.question_id, { [run.kind]: undefined }); return }
      if (next.status !== run.status) setProgram(run.question_id, { [run.kind]: next })
      poll(next, tries + 1)
    }, tries < 8 ? 800 : tries < 20 ? 2_000 : 5_000)
    polls.current.set(key, mine)
  }, [url, setProgram, stopPoll])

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
    try {
      const gone = Number(localStorage.getItem(`${storage}:left`))
      // A page loaded afresh counts from when the browser began to load it: a slow connection is not being away
      const back = gone > performance.timeOrigin ? arrived.current : performance.timeOrigin
      if (gone && back - gone > LEFT_PAGE_MS) unsent.current.events.push({ id: `left-${gone}`, kind: "left_page" })
      localStorage.removeItem(`${storage}:left`)
    } catch { /* can't tell */ }
    syncNo.current = data.sync_no
    section.current = data.section_index
    last.current = data.timer_mode === "whole" || data.section_index === sections.length - 1
    wanted.current = null
    store()
    current.current = { ...data.answers, ...kept }
    try { written.current = JSON.parse(localStorage.getItem(`${storage}:code`) ?? "{}") } catch { written.current = {} }
    try { setSeen(new Set(JSON.parse(localStorage.getItem(`${storage}:seen`) ?? "[]"))) } catch { /* shown as not opened */ }
    const submits = Object.entries(data.submits as Record<string, CodeRun & { code: string }>)
    setPrograms(Object.fromEntries(submits.map(([q, s]) => [q, { submit: s, sent: { language: s.language, code: s.code } }])))
    setAnswers(current.current)
    // Switches this browser has noted but not sent yet count too
    setRoom({ ...data, tab_switches: data.tab_switches + unsent.current.events.filter((e) => e.kind === "tab_switch").length })
    heard.current = data.announcements.length
    setAnnouncements(data.announcements)
    setClock(data)
    live.current = true
    submits.forEach(([, s]) => poll(s))
    setStage("writing")
  }, [url, storage, finish, store, setClock, poll])

  /** Send everything that is waiting. One request at a time; a failed one is tried again until it arrives. */
  const send = useCallback(async (action: Action = null) => {
    if (action) wanted.current = action
    if (busy.current || !live.current) return
    busy.current = true
    clearTimeout(timer.current)
    due.current = Infinity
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
      if (live.current) schedule(again ?? CHECK_IN_MS, () => send())
    }
  }, [url, store, finish, open, setClock, schedule])

  /** Save within `ms`. Never later than already planned: someone who keeps typing is saved too. */
  const soon = useCallback((ms = SAVE_AFTER_MS) => {
    if (busy.current) return                     // the running request schedules the next one
    if (due.current > performance.now() + ms) schedule(ms, () => send())
  }, [send, schedule])

  const timeUp = left === 0

  const answer = useCallback((questionId: number, patch: Partial<Answer>) => {
    if (!live.current || timeUp) return
    const next = { ...(current.current[questionId] ?? { selected: null, marked: false, language: null, code: null, text: null, meta: null }), ...patch }
    current.current = { ...current.current, [questionId]: next }
    setAnswers(current.current)
    unsent.current.answers[questionId] = next
    if (next.language && next.code !== null) {
      written.current = { ...written.current, [questionId]: { ...written.current[questionId], [next.language]: next.code } }
      try { localStorage.setItem(`${storage}:code`, JSON.stringify(written.current)) } catch { /* only the language you use is kept, on the server */ }
    }
    store()
    // Typing is saved every few seconds; a spoken answer that ends is saved at once
    soon(patch.code != null || (patch.text != null && !patch.meta?.done) ? SAVE_CODE_MS : SAVE_AFTER_MS)
  }, [timeUp, store, soon, storage])

  /** The student has opened this question. */
  const see = useCallback((questionId: number) => setSeen((all) => {
    if (all.has(questionId)) return all
    const next = new Set(all).add(questionId)
    try { localStorage.setItem(`${storage}:seen`, JSON.stringify([...next])) } catch { /* only colours the question numbers */ }
    return next
  }), [storage])

  /** Code this browser has for a problem in a language the student used before. */
  const codeIn = useCallback((questionId: number, language: Language) => written.current[questionId]?.[language], [])

  /** Run a program on the examples, or submit it. */
  const runCode = useCallback(async (questionId: number, language: Language, code: string, action: "run" | "submit") => {
    if (!live.current || timeUp) return
    setProgram(questionId, { error: null })
    try {
      const { data } = await api.post(`${url}/code`, { key: unsent.current.key, question_id: questionId, language, code, action }, TIMEOUT)
      if (!data.run) { send(); return }          // time is over: the clock takes care of it
      if (action === "submit") stopPoll(`${questionId}:run`)
      setProgram(questionId, { [action]: data.run, ...(action === "submit" && { run: undefined, sent: { language, code } }) })
      poll(data.run)
    } catch (err: any) {
      if (err?.response?.data?.code === "moved") { live.current = false; setStage("moved"); return }
      setProgram(questionId, { error: errorText(err, action === "submit" ? "Not submitted: there is no internet. Your code is kept. Try again." : "Could not run your code. Check your internet and try again.") })
    }
  }, [timeUp, url, send, poll, stopPoll, setProgram])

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
  useEffect(() => {
    const waiting = polls.current
    return () => { clearTimeout(timer.current); waiting.forEach(clearTimeout); waiting.clear() }
  }, [])

  // Closing the page, or opening something else in it, while the exam runs
  useEffect(() => {
    if (stage !== "writing") return
    const leave = () => { if (live.current) try { localStorage.setItem(`${storage}:left`, String(Date.now())) } catch { /* can't be told later */ } }
    window.addEventListener("pagehide", leave)
    return () => { window.removeEventListener("pagehide", leave); leave() }
  }, [stage, storage])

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

  return { stage, room, announcements, answers, left, timeUp, link, submittedBy, programs, seen, see, answer, codeIn, runCode, note, send, start, isLast: last.current }
}
