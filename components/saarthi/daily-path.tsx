"use client"

/**
 * The daily path: "Day 6 of 30 · Time and Work" until the target date.
 *
 * One main topic a day, more when the student has over an hour (services/ai/coach/path.py), chosen by rules from the
 * lessons and questions we have, and adjusted each new day to how the last ones
 * went. Steps tick from the student's own activity, so the only thing this card
 * ever saves is "I opened the guide". What Saarthi says here is rules too.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  ArrowRight, CornerDownRight, Gauge, History, Route, Sparkles,
} from "lucide-react"
import { toast } from "sonner"

import { GlassCard } from "@/components/glass-card"
import { AGENTS, Dot, EASE, PALETTE } from "@/components/saarthi/agents"
import { CoachSays, type LogRow } from "@/components/saarthi/coach-says"
import type { SaarthiMood } from "@/components/saarthi/orb"
import { LevelCheckDialog } from "@/components/saarthi/level-check"
import { PathRoute, shortDate } from "@/components/saarthi/path-route"
import { ScoreRing } from "@/components/saarthi/score-ring"
import { StudyTimeButton } from "@/components/saarthi/study-time"
import { TopicGuideSheet } from "@/components/saarthi/topic-guide-sheet"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  fetchPath, markPathGuideRead, setPathMinutes,
  type PathDay, type PathDayShort, type PathStep, type PathToday, type StudyPath,
} from "@/lib/ai"
import { fireStars } from "@/lib/effects"
import { studyTime } from "@/lib/study-time"
import { usePlanStore } from "@/store/planStore"
import { cn } from "@/lib/utils"

const EMPTY_TEXT: Record<PathDayShort["type"], string> = {
  topic: "Nothing left to do here.",
  review: "Saarthi picks your weakest topics on the day, from how you have done by then.",
  mock: "Nothing left to do here.",
  test: "No new topics today. Rest, and go in calm. Good luck!",
  goal: "You made it to the end of this path. Pick your next goal when you are ready.",
}

const names = (list: string[]) =>
  list.length < 3 ? list.join(" and ") : `${list[0]}, ${list[1]} and ${list.length - 2} more`

/** What Saarthi has to say about today, most important first. */
function todayLines(path: StudyPath, next: PathStep | undefined): string[] {
  const { day, note } = path
  const out: string[] = []
  const check = path.check.last
  if (check && new Date(check.taken_at).toDateString() === new Date().toDateString() && day.status !== "done" && day.type !== "goal") {
    const known = check.topics.filter((t) => t.right === t.total).map((t) => t.label)
    out.push(known.length
      ? `Level check: ${check.score}%. You already know ${names(known)}, so I took ${known.length > 1 ? "them" : "it"} off your path.`
      : `Level check: ${check.score}%. We start from the basics, and that's fine.`)
  }
  if (day.status === "done") {
    if (day.topics.length > 1) {
      const hard = day.topics.filter((t) => t.verdict === "again").map((t) => t.title)
      if (day.score != null) out.push(`All ${day.topics.length} topics done, ${day.score}% at the first try. Well played.`)
      else out.push(`All ${day.topics.length} topics done. Well played.`)
      if (hard.length) out.push(`${names(hard)} ${hard.length > 1 ? "were" : "was"} hard. I'll bring ${hard.length > 1 ? "them" : "it"} back soon, starting with easier questions.`)
    } else if (day.verdict === "strong") out.push(`${day.score}% at the first try in ${day.title}. That one is yours.`)
    else if (day.verdict === "again") out.push(`${day.score}% at the first try in ${day.title}. No problem: I'll bring it back soon, starting with easier questions.`)
    else if (day.score != null) out.push(`${day.score}% at the first try in ${day.title}. Good work, you'll revise it in a few days.`)
    else out.push("Today is done. Well played.")
  }
  if (note?.moved.length) {
    out.push(day.topics.some((t) => t.title === note.moved[0])
      ? `You didn't get to ${names(note.moved)}, so I moved ${note.moved.length > 1 ? "them, starting today" : "it to today"}. Your end date stays the same.`
      : `You didn't get to ${names(note.moved)}, so I moved ${note.moved.length > 1 ? "them" : "it"} to the days ahead.`)
  }
  if (note?.again.length) out.push(`${names(note.again)} went badly at the first try, so I've planned ${note.again.length > 1 ? "them" : "it"} once more.`)
  if (note?.known) out.push(`You already know ${note.known === 1 ? "a topic" : `${note.known} topics`} I had planned, so you move on faster.`)
  if (note?.dropped) out.push(`To fit everything in, I left out ${note.dropped === 1 ? "the last topic" : `the last ${note.dropped} topics`}.`)
  if (day.status !== "done") {
    out.push(next
      ? `Today is ${day.title}${day.minutes ? `, about ${studyTime(day.minutes)}` : ""}. Next: ${next.label.charAt(0).toLowerCase()}${next.label.slice(1)}${day.topics.length > 1 ? ` (${next.detail})` : ""}.`
      : EMPTY_TEXT[day.type])
  }
  return out
}

/** What was looked at and changed for today (coach/path.py), in the order it happens there. */
function todayLog({ days, day, done, total, known, note }: StudyPath): LogRow[] {
  const scores = days.flatMap((d) => (d.score == null ? [] : [d.score]))
  const log: LogRow[] = [{ label: "Read your progress", value: `${done} of ${total} days finished` }]
  if (scores.length) {
    log.push({ label: "Checked your first tries", value: `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}% on average` })
  }
  if (note?.moved.length) log.push({ label: "Moved what you missed", value: names(note.moved) })
  if (note?.again.length) log.push({ label: "Brought back", value: names(note.again) })
  if (known) log.push({ label: "Skipped what you know", value: `${known} topic${known === 1 ? "" : "s"}` })
  if (day.steps.length) {
    log.push({ label: "Planned today", value: `${day.steps.length} step${day.steps.length === 1 ? "" : "s"}, about ${studyTime(day.minutes)}` })
  }
  return log
}

/** ... and about another day, when that one is open. */
function dayLine(path: StudyPath): string {
  const { day } = path
  if (day.status === "partly") {
    return `You finished ${day.topics.filter((t) => t.status === "done").length} of ${day.topics.length} topics that day. I moved the others.`
  }
  if (day.status === "moved") {
    if (day.topics.length > 1) return "You didn't get to these that day, so I moved them."
    const later = day.topics[0].moved_to
    return later ? `You didn't get to this one that day. It's on day ${later} now.` : "You didn't get to this one, and there was no room left for it."
  }
  if (day.status === "done") return day.score != null ? `You got ${day.score}% at the first try here.` : "You finished this day."
  if (day.status === "skipped") return "A revision day you missed. Nothing to catch up on."
  if (day.status === "open") return "You can still take this one."
  if (day.again) return `${day.title.replace(" · again", "")} is back because the first round was hard. We'll start with easier questions.`
  return day.type === "topic" ? `${day.topics.length > 1 ? "These are" : "This one is"} coming up. You can start early if you like.` : EMPTY_TEXT[day.type]
}

export function DailyPath({ targetName }: { targetName?: string | null }) {
  /** ?day=, from the dashboard: a number or "today" */
  const asked = useSearchParams().get("day")
  const [path, setPath] = useState<StudyPath | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading")
  /** The day being looked at; null = follow today. */
  const [openDay, setOpenDay] = useState<number | null>(Number(asked) || null)
  const [guide, setGuide] = useState<{ topic: string; day: number } | null>(null)
  const [saving, setSaving] = useState(false)
  // The plan is fetched again after any activity: the path's ticks follow it.
  const loadedAt = usePlanStore((s) => s.loadedAt)

  useEffect(() => {
    let alive = true
    fetchPath(openDay)
      .then((p) => { if (alive) { setPath(p); setState("ready") } })
      .catch(() => { if (alive) setState((s) => (s === "ready" ? s : "failed")) })
    return () => { alive = false }
  }, [openDay, loadedAt])

  // Opened from the dashboard: show the path, not the top of the page
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (state !== "ready" || !asked) return
    box.current?.scrollIntoView({ block: "start" })
    window.history.replaceState(window.history.state, "", window.location.pathname)
  }, [state, asked])

  // Stars when today gets finished while looking at it, not on every visit
  const before = useRef<string | null>(null)
  const todayStatus = path?.days[path.today - 1].status
  const wentWell = path?.days[path.today - 1].verdict !== "again"
  useEffect(() => {
    if (!todayStatus) return
    if (before.current && before.current !== "done" && todayStatus === "done" && wentWell) fireStars()
    before.current = todayStatus
  }, [todayStatus, wentWell])

  const reduced = useReducedMotion()
  const lines = useMemo(() => {
    if (!path) return []
    return path.day.n === path.today ? todayLines(path, path.day.steps.find((st) => !st.done)) : [dayLine(path)]
  }, [path])

  const log = useMemo(() => (path && path.day.n === path.today ? todayLog(path) : []), [path])

  const closeGuide = useCallback(() => setGuide(null), [])
  const [checking, setChecking] = useState(false)
  const closeCheck = useCallback(() => setChecking(false), [])

  function checked(next: StudyPath | null) {
    setOpenDay(null)
    setPath(next)
    usePlanStore.getState().fetch(true).catch(() => {})       // the panel's topic may have changed
  }

  async function openGuide(step: PathStep, day: number) {
    setGuide({ topic: step.guide!, day })
    try { setPath(await markPathGuideRead(day, step.topic)) } catch { /* finishing the practice ticks it too */ }
  }

  async function changeMinutes(value: number) {
    setSaving(true)
    try {
      setPath(await setPathMinutes(value))
      setOpenDay(null)
      usePlanStore.getState().fetch(true).catch(() => {})     // the panel and the target form show it too
      toast.success(`Your path now fits ${studyTime(value)} a day`)
      return true
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Could not change your study time")
      return false
    } finally { setSaving(false) }
  }

  if (state === "loading") return <Skeleton className="h-64 w-full rounded-2xl" />
  if (state === "failed") {
    return (
      <GlassCard className="flex flex-wrap items-center justify-between gap-3 p-5">
        <p className="text-sm text-soft-foreground">Your daily path could not be loaded.</p>
        <Button variant="outline" size="sm" onClick={() => { setState("loading"); usePlanStore.getState().fetch().catch(() => setState("failed")) }}>
          Try again
        </Button>
      </GlassCard>
    )
  }
  if (!path) return null      // no live target, or nothing in our bank for this company

  const { day } = path
  const isToday = day.n === path.today
  const nextLate = path.catch_up.find((n) => n !== day.n)
  const mood: SaarthiMood = saving ? "thinking"
    : day.status === "done" && day.verdict !== "again" ? "celebrating"
    : day.status === "done" ? "concerned" : "idle"

  return (
    <div ref={box} className="scroll-mt-20">
    <GlassCard className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-semibold">
            <Route className="h-4 w-4 text-primary" />
            Day {path.today} of {path.total}
            {targetName && <span className="font-normal text-soft-foreground">to {targetName}</span>}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {path.done} day{path.done === 1 ? "" : "s"} finished
          </p>
        </div>
        <StudyTimeButton minutes={path.minutes} saving={saving} onSave={changeMinutes} />
      </div>

      <div className="mt-4">
        <CoachSays log={log} lines={lines} mood={mood} />
      </div>

      {path.check.available && day.type !== "goal" && (path.check.last ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-soft-foreground">
          <span>
            Level check: <span className="font-mono font-semibold tabular-nums text-foreground">{path.check.last.score}%</span>
            {path.check.before && ` (${path.check.before.score}% before)`}
          </span>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setChecking(true)}>Check again</Button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <Gauge aria-hidden className="h-5 w-5 shrink-0 text-soft-foreground" />
          <p className="min-w-0 flex-1 basis-52 text-sm">
            <span className="font-medium">Know some of this already?</span>{" "}
            <span className="text-soft-foreground">Take a 10-minute level check and your path skips it.</span>
          </p>
          <Button variant="outline" size="sm" onClick={() => setChecking(true)}>Check my level</Button>
        </div>
      ))}

      <div className="mt-5">
        <PathRoute days={path.days} today={path.today} open={day.n}
                   onOpen={(n) => setOpenDay(n === path.today ? null : n)}
                   steps={day.steps} />
      </div>

      {/* ── The open day ───────────────────────────────────────────────── */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={day.n}
          initial={{ opacity: 0, y: reduced ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.35, ease: EASE }}
          className="mt-3 border-t border-border pt-5"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-soft-foreground">
            <span className={cn("chip", CHIP[day.status])}>{isToday && day.status === "done" ? "Done for today" : CHIP_TEXT[day.status]}</span>
            {!isToday && <span>Day {day.n}, {shortDate(day.date)}</span>}
            <span>{day.area}</span>
            {day.minutes > 0 && <span>about {studyTime(day.minutes)}</span>}
          </div>
          <div className="mt-2 flex items-center justify-between gap-4">
            <h3 className="min-w-0 font-serif text-xl font-bold leading-tight">{day.title}</h3>
            {day.score != null && <ScoreRing score={day.score} label="right at the first try" />}
          </div>

          {day.topics.length > 1 ? (
            <Topics day={day} isToday={isToday} onGuide={(step) => openGuide(step, day.n)} onCheck={() => setChecking(true)} />
          ) : day.status === "moved" ? null : day.steps.length ? (
            <Steps steps={day.steps} next={isToday ? day.steps.find((st) => !st.done) : undefined}
                   onGuide={(step) => openGuide(step, day.n)} onCheck={() => setChecking(true)} />
          ) : (
            <p className="mt-3 text-sm text-soft-foreground">
              {isToday && day.type === "review"
                ? "Nothing to revise yet. A good day to start tomorrow's topic early."
                : EMPTY_TEXT[day.type]}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            {isToday && nextLate && (
              <Button variant="outline" size="sm" onClick={() => setOpenDay(nextLate)}>
                <History className="mr-1.5 h-3.5 w-3.5" />
                Catch up: {path.days[nextLate - 1].title}
              </Button>
            )}
            {isToday && day.status === "done" && path.today < path.total && (
              <Button size="sm" onClick={() => setOpenDay(path.today + 1)}>
                <Sparkles className="mr-1.5 h-3.5 w-3.5" />Start tomorrow early
              </Button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {(path.left_out > 0 || path.known > 0) && (
        <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
          {path.left_out > 0 && (path.goal === "role" || path.goal === "skill"
            ? "There isn't time for every topic, so your path covers the basics first. A longer goal covers more. "
            : "There isn't time for every topic before your date, so these are the most important ones. ")}
          {path.known > 0 && `Skipped ${path.known} topic${path.known === 1 ? "" : "s"} you already know well.`}
        </p>
      )}

      <LevelCheckDialog open={checking} onClose={closeCheck} before={path.check.last} onDone={checked} />
      <TopicGuideSheet topic={guide?.topic ?? null} open={!!guide} onClose={closeGuide} />
    </GlassCard>
    </div>
  )
}

const CHIP: Record<PathDayShort["status"], string> = {
  done: "chip-success", today: "chip-primary", upcoming: "chip-neutral", open: "chip-warning",
  moved: "chip-neutral", skipped: "chip-neutral", partly: "chip-success",
}
const CHIP_TEXT: Record<PathDayShort["status"], string> = {
  done: "Done", today: "Today", upcoming: "Coming up", open: "To catch up", moved: "Moved", skipped: "Skipped",
  partly: "Partly done",
}

type StepActions = { onGuide: (step: PathStep) => void; onCheck: () => void }

/** The steps in order, on a line from one to the next. */
function Steps({ steps, next, ...actions }: { steps: PathStep[]; next: PathStep | undefined } & StepActions) {
  const reduced = useReducedMotion()
  return (
    <ol className="mt-4">
      {steps.map((step, i) => (
        <motion.li
          key={`${step.kind}-${step.detail}-${i}`} className="relative pb-5 last:pb-0"
          initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE, delay: 0.06 + Math.min(i, 8) * 0.07 }}
        >
          {i < steps.length - 1 && (
            <span aria-hidden className="absolute bottom-1 left-[21px] top-12 w-0.5 bg-border">
              <motion.span className="block h-full origin-top bg-success" initial={reduced ? false : { scaleY: 0 }} animate={{ scaleY: step.done ? 1 : 0 }}
                           transition={{ duration: reduced ? 0 : 0.5, ease: EASE, delay: reduced ? 0 : 0.25 + i * 0.12 }} />
            </span>
          )}
          <StepRow step={step} next={step === next} {...actions} />
        </motion.li>
      ))}
    </ol>
  )
}

function StepRow({ step, next, onGuide, onCheck }: { step: PathStep; next: boolean } & StepActions) {
  const agent = AGENTS[step.kind]
  const className = "group flex w-full items-center gap-3.5 rounded-full text-left transition-transform duration-200 motion-safe:active:scale-[0.99]"
  const inside = (
    <>
      <Dot colour={agent.colour} size={44} progress={step.progress / step.target} done={step.done} strong={next}>
        <agent.icon className="h-[18px] w-[18px]" />
      </Dot>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm font-medium leading-snug", step.done && "text-soft-foreground")}>{step.label}</span>
        <span className="mt-0.5 block text-xs text-soft-foreground">
          {agent.name}, {step.detail}
          {step.target > 1 && !step.done && step.progress > 0 && <span className="tabular-nums"> ({step.progress} of {step.target})</span>}
        </span>
      </span>
      <span className={cn("inline-flex shrink-0 items-center gap-1 text-xs font-medium transition-colors",
        next ? "rounded-md bg-primary px-3 py-1.5 text-primary-foreground" : "pr-1 text-muted-foreground group-hover:text-foreground")}>
        {next ? "Start" : step.done ? "Open again" : "Open"}
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
      </span>
    </>
  )
  if (step.kind === "check") return <button type="button" className={className} onClick={onCheck}>{inside}</button>
  return step.guide
    ? <button type="button" className={className} onClick={() => onGuide(step)}>{inside}</button>
    : <Link href={step.link ?? "/my-plan"} className={className}>{inside}</Link>
}

/** A day with several topics: a circle each, the steps of the chosen one below. */
function Topics({ day, isToday, ...actions }: { day: PathDay; isToday: boolean } & StepActions) {
  const reduced = useReducedMotion()
  const first = Math.max(0, day.topics.findIndex((t) => t.status !== "done" && t.status !== "moved"))
  const [open, setOpen] = useState(first)
  useEffect(() => { setOpen(first) }, [first])        // finished one: on to the next
  const next = isToday ? day.steps.find((st) => !st.done) : undefined
  const topic = day.topics[open]
  return (
    <div className="mt-5">
      <ul className="flex flex-wrap gap-x-2 gap-y-4">
        {day.topics.map((t, i) => {
          const steps = day.steps.filter((st) => st.topic === i)
          const moved = t.status === "moved"
          const on = i === open
          const colour = PALETTE[i % PALETTE.length]
          return (
            <li key={`${t.title}-${i}`} className="w-[5.75rem] sm:w-28">
              <button
                type="button" disabled={moved} aria-pressed={on} onClick={() => setOpen(i)}
                className={cn("group flex w-full flex-col items-center rounded-2xl text-center", moved && "opacity-50")}
              >
                <span className="relative grid h-[52px] w-[52px] place-items-center">
                  {on && (
                    <motion.span aria-hidden layoutId="path-topic" className="absolute inset-0 rounded-full border-2 border-primary"
                                 transition={{ duration: reduced ? 0 : 0.45, ease: EASE }} />
                  )}
                  <Dot colour={colour} size={40} done={t.status === "done"}
                       progress={steps.length ? steps.filter((st) => st.done).length / steps.length : 0}>
                    {moved ? <CornerDownRight className="h-4 w-4" /> : <span className="text-sm font-semibold tabular-nums">{i + 1}</span>}
                  </Dot>
                </span>
                <span className={cn("mt-1 line-clamp-2 text-xs leading-snug transition-colors", on ? "font-medium" : "text-soft-foreground group-hover:text-foreground")}>{t.title}</span>
                {(moved || t.score != null) && (
                  <span className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                    {!moved ? `${t.score}%` : t.moved_to ? `Now day ${t.moved_to}` : "No room left"}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {topic && topic.status !== "moved" && (
        <div key={open} className="mt-6">
          <p className="text-sm text-soft-foreground">
            <span className="font-semibold text-foreground">{topic.title}</span>, {topic.area}{topic.minutes > 0 && `, about ${studyTime(topic.minutes)}`}
          </p>
          <Steps steps={day.steps.filter((st) => st.topic === open)} next={next} {...actions} />
        </div>
      )}
    </div>
  )
}

/** Today's topic in one row, for the side panel. */
export function PathTodayText({ day }: { day: PathToday }) {
  const next = day.steps.find((s) => !s.done)
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold leading-snug">{day.title}</span>
      <span className="mt-0.5 block text-xs text-soft-foreground">
        {next?.label ?? day.area}
      </span>
    </span>
  )
}
