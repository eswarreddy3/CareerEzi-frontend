"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ALargeSmall, Camera, CheckCircle2, ChevronLeft, ChevronRight, CloudOff, Expand, Flag, LayoutGrid, Loader2, Megaphone, Mic, MonitorSmartphone, Timer, X } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { GlassCard } from "@/components/glass-card"
import { CodingEditor, ProblemText } from "@/components/exams/coding-question"
import { OptionList, PassageBox, QuestionText } from "@/components/exams/question-text"
import { isChanged, Palette, roomItems, SectionTabs, SubmitSummary } from "@/components/exams/room-nav"
import { EssayBox, SpeakingTask } from "@/components/exams/written-question"
import { closeExamMedia, useExamMedia, type Device } from "@/hooks/use-exam-media"
import { useExamRoom } from "@/hooks/use-exam-room"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"

const DEVICE_NAME: Record<Device, string> = { camera: "camera", mic: "microphone" }
const names = (d: Device[]) => d.map((x) => DEVICE_NAME[x]).join(" and ")

function clock(seconds: number) {
  const two = (n: number) => String(n).padStart(2, "0")
  const h = Math.floor(seconds / 3600)
  return `${h ? `${h}:` : ""}${two(Math.floor((seconds % 3600) / 60))}:${two(seconds % 60)}`
}

/** A full-page message with one thing to do. */
function Notice({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <GlassCard className="max-w-md space-y-4 text-center">
        <div className="flex justify-center text-primary">{icon}</div>
        <h1 className="text-xl font-bold font-serif text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{text}</p>
        {children}
      </GlassCard>
    </div>
  )
}

/** The page must stay hidden this long to be noted at once; coming back sooner is noted then. */
const HIDDEN_MS = 1_000
/** Another window for less than this is not noted: a system message that closes itself. */
const OTHER_WINDOW_MS = 2_000
const TEXT_SIZES = [1, 1.15, 1.3]
const Key = ({ children }: { children: React.ReactNode }) => <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-foreground">{children}</kbd>

export default function ExamRoomPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const exam = useExamRoom(id, useAuthStore((s) => s.user?.id))
  const { stage, room, announcements, answers, programs, seen, see, left, timeUp, link, note, send } = exam
  const settings = room?.settings

  // A place belongs to its section: a new section starts at its first question
  const [place, setPlace] = useState({ section: -1, index: 0 })
  const at = place.section === room?.section_index ? place.index : 0
  const [palette, setPalette] = useState(false)
  const [asking, setAsking] = useState<"submit" | "next" | null>(null)
  const [leaving, setLeaving] = useState(false)         // submit or next section was pressed
  const [warning, setWarning] = useState<string | null>(null)
  const [read, setRead] = useState(0)                   // announcements already closed
  const unread = announcements.slice(read)
  const writing = stage === "writing"
  useEffect(() => { setLeaving(false); setAsking(null) }, [room?.section_index])
  const [size, setSize] = useState(0)                   // of the question's text
  const scroller = useRef<HTMLElement>(null)

  // Say it once when little time is left
  const before = useRef<number | null>(null)
  useEffect(() => {
    const was = before.current
    before.current = left
    if (!writing || was === null || left === null || left === 0) return
    const passed = [60, 300].find((s) => was > s && left <= s)
    if (passed) toast.warning(passed === 60 ? "1 minute left" : "5 minutes left", {
      position: "top-center", description: "Your answers are sent by themselves when the time is over.",      // not over the buttons below
    })
  }, [left, writing])

  // ── Keys ────────────────────────────────────────────────────────────────────
  const onKey = useRef<((e: KeyboardEvent) => void) | null>(null)      // set below, while a question is shown
  useEffect(() => {
    const press = (e: KeyboardEvent) => onKey.current?.(e)
    document.addEventListener("keydown", press)
    return () => document.removeEventListener("keydown", press)
  }, [])

  // ── Camera and mic: they only have to stay on ───────────────────────────────
  const wanted = settings ? (["camera", "mic"] as Device[]).filter((d) => settings[d]) : []
  const wasOn = useRef<Set<Device>>(new Set())
  const media = useExamMedia(wanted, (d) => note(`${d}_stopped`), (d) => note(`${d}_back`))
  const [checked, setChecked] = useState(false)         // the first request for the devices has been answered
  const turnOn = async (first = false) => {
    const before = { ...media.on }
    const on = await media.ask()
    for (const d of wanted) {
      if (on[d]) { if (!before[d] && wasOn.current.has(d)) note(`${d}_back`); wasOn.current.add(d) }
      else if (first) note(`no_${d}`, true)
    }
    setChecked(true)
  }
  useEffect(() => {
    if (writing && !checked) turnOn(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [writing, checked])
  const missing = wanted.filter((d) => !media.on[d])
  const hiddenFor = !settings || !checked ? [] : missing.filter((d) =>
    settings.no_device === "block" || (wasOn.current.has(d) && settings.device_lost === "hide"))

  // ── Full screen ─────────────────────────────────────────────────────────────
  const [full, setFull] = useState(true)
  const done = useRef(false)
  useEffect(() => {
    if (!writing || !settings?.full_screen) return
    if (!document.fullscreenEnabled) { note("no_full_screen", true); return }      // iPhones
    setFull(!!document.fullscreenElement)
    const changed = () => {
      setFull(!!document.fullscreenElement)
      if (!document.fullscreenElement && !done.current) note("left_full_screen")
    }
    document.addEventListener("fullscreenchange", changed)
    return () => document.removeEventListener("fullscreenchange", changed)
  }, [writing, settings?.full_screen, note])
  const goFull = () => document.documentElement.requestFullscreen().catch(() => { note("no_full_screen", true); setFull(true) })

  // ── Leaving the tab ─────────────────────────────────────────────────────────
  // Another tab hides the page. Another window may not: then the page only loses the keyboard,
  // which is noted but never submits the exam, since a system message can take it too.
  const switches = useRef(0)
  useEffect(() => { if (room) switches.current = room.tab_switches }, [room])
  const prompting = useRef(false)
  prompting.current = media.asking                  // the browser's own question takes the keyboard
  const tabRule = settings?.tab_switch, tabLimit = settings?.tab_limit ?? 0
  useEffect(() => {
    if (!writing || !tabRule || tabRule === "ignore") return
    let hiding: ReturnType<typeof setTimeout> | undefined, looking: ReturnType<typeof setTimeout> | undefined
    let away = document.hidden
    const left = () => {
      hiding = undefined
      switches.current += 1
      note("tab_switch")
      if (tabRule === "submit") {
        const rest = tabLimit - switches.current
        setWarning(rest > 0 ? `You left the exam tab. You may leave ${rest} more time${rest === 1 ? "" : "s"}.`
          : rest === 0 ? "You left the exam tab. If you leave once more, your exam is submitted."
          : "You left the exam tab too many times. Your exam is being submitted.")
      } else setWarning("You left the exam tab. This was noted.")
    }
    const changed = () => {
      clearTimeout(looking)
      // Noted while away, so someone who doesn't come back is noted too. The short wait is for a refresh, which hides the page as well
      if (document.hidden) { if (!away) { away = true; hiding = setTimeout(left, HIDDEN_MS) } return }
      away = false
      if (hiding !== undefined) { clearTimeout(hiding); left() }
    }
    const blurred = () => {
      clearTimeout(looking)
      looking = setTimeout(() => {
        if (document.hidden || document.hasFocus() || prompting.current) return
        note("left_window")
        setWarning("You used another window or app. This was noted.")
      }, OTHER_WINDOW_MS)
    }
    const focused = () => clearTimeout(looking)
    document.addEventListener("visibilitychange", changed)
    window.addEventListener("blur", blurred)
    window.addEventListener("focus", focused)
    return () => {
      clearTimeout(hiding)
      clearTimeout(looking)
      document.removeEventListener("visibilitychange", changed)
      window.removeEventListener("blur", blurred)
      window.removeEventListener("focus", focused)
    }
  }, [writing, tabRule, tabLimit, note])

  // ── Copying ─────────────────────────────────────────────────────────────────
  const blockCopy = !!settings?.block_copy
  useEffect(() => {
    if (!writing || !blockCopy) return
    // The code editor has its own rules for pasting; copying your own code is fine
    const stop = (e: Event) => { if (e.target instanceof Element && e.target.closest("[data-code]")) return; e.preventDefault(); if (e.type !== "contextmenu") note("copy_blocked") }
    const kinds = ["copy", "cut", "contextmenu"]
    kinds.forEach((k) => document.addEventListener(k, stop))
    return () => kinds.forEach((k) => document.removeEventListener(k, stop))
  }, [writing, blockCopy, note])

  // ── The end ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (stage !== "finished") return
    done.current = true
    closeExamMedia()
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    router.replace(`/exams/${id}/result`)
  }, [stage, id, router])
  useEffect(() => {
    // Turn the devices off when the page is left. The check skips React's extra unmount in development.
    const here = window.location.pathname
    return () => { if (window.location.pathname !== here) closeExamMedia() }
  }, [])
  useEffect(() => {
    if (link !== "offline") return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [link])

  const openId = room?.sections.flatMap((s) => s.questions)[at]?.id
  useEffect(() => { if (writing && openId !== undefined) see(openId) }, [writing, openId, see])

  onKey.current = null
  if (stage === "moved") {
    return (
      <Notice icon={<MonitorSmartphone className="h-10 w-10" />} title="Opened somewhere else" text="This exam is now open in another tab or device. Only one can be used at a time. Your answers are safe.">
        <Button className="w-full" onClick={exam.start}>Continue here</Button>
      </Notice>
    )
  }
  if (stage === "failed") {
    return (
      <Notice icon={<CloudOff className="h-10 w-10" />} title="Could not open the exam" text="Check your internet and try again. If you had started, your answers are safe and the timer is running.">
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 border-border" onClick={() => router.push(`/exams/${id}`)}>Exam page</Button>
          <Button className="flex-1" onClick={exam.start}>Try again</Button>
        </div>
      </Notice>
    )
  }
  if (!room || !settings || left === null || stage !== "writing") {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" /></div>
  }

  const items = roomItems(room, answers, programs, seen)
  const shown = items[Math.min(at, items.length - 1)]
  const q = shown.q
  const mine = answers[q.id]
  const answered = items.filter((x) => x.state === "answered").length
  const changed = items.filter((x) => isChanged(answers[x.q.id], programs[x.q.id])).map((x) => x.q.title)
  const firstLeft = items.find((x) => x.state !== "answered")
  const problem = q.coding
  const language = problem?.languages.find((l) => l.key === mine?.language) ?? problem?.languages[0]
  const code = language ? (mine?.language === language.key && mine.code !== null ? mine.code : language.starter) : ""
  const choices = !problem && !q.task
  const go = (index: number) => { setPlace({ section: room.section_index, index }); setPalette(false); setAsking(null); scroller.current?.scrollTo({ top: 0 }) }
  const mark = () => exam.answer(q.id, { marked: !mine?.marked })
  const askFull = settings.full_screen && !full
  const waiting = timeUp || leaving
  const finalWord = exam.isLast ? "submit" : "next"
  const finalLabel = exam.isLast ? "Submit" : "Next section"
  const isEnd = shown.index === items.length - 1

  // Only on questions with options: in the others keys belong to the text, and leaving a spoken answer ends it
  if (choices && !waiting && !askFull && !hiddenFor.length && !palette && !asking) {
    onKey.current = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const n = e.key.length === 1 ? e.key.toLowerCase().charCodeAt(0) - 97 : -1
      if (e.key === "ArrowRight" && !isEnd) go(shown.index + 1)
      else if (e.key === "ArrowLeft" && shown.index > 0) go(shown.index - 1)
      else if (e.key.toLowerCase() === "m") mark()
      else if (n >= 0 && n < q.options.length) exam.answer(q.id, { selected: q.options[n].id })
    }
  }

  const picture = (className: string) => media.on.camera && settings.camera && (
    <video ref={media.preview} autoPlay muted playsInline aria-label="Your camera. Nothing is recorded"
      className={cn("pointer-events-none aspect-[4/3] -scale-x-100 rounded-lg border border-border bg-secondary object-cover", className)} />
  )

  const heading = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-primary px-2 font-semibold tabular-nums text-primary-foreground">{shown.number}</span>
      <div className="mr-auto min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{room.sections[shown.section].name}</p>
        <p className="text-xs text-muted-foreground">Question {shown.number} of {room.sections[shown.section].questions.length}</p>
      </div>
      <span className="chip chip-success">+{q.marks} mark{q.marks === 1 ? "" : "s"}</span>
      {q.negative_marks > 0 && <span className="chip chip-danger">−{q.negative_marks} if wrong</span>}
      <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label={`Text size ${size + 1} of ${TEXT_SIZES.length}. Change it`} title="Text size"
        onClick={() => setSize((size + 1) % TEXT_SIZES.length)}><ALargeSmall className="h-5 w-5" /></Button>
    </div>
  )

  // Below the options or the answer; in a bar at the bottom for a coding problem, whose panels fill the screen
  const wide = cn("hidden", !q.passage && "sm:inline")         // beside a passage there is only room for short labels
  const buttons = (
    <>
      <Button variant="outline" className="border-border" aria-label="Previous question" disabled={shown.index === 0} onClick={() => go(shown.index - 1)}>
        <ChevronLeft className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Previous</span>
      </Button>
      <div className="flex flex-1 justify-center gap-1 sm:gap-2">
        <Button variant="ghost" aria-pressed={!!mine?.marked} onClick={mark}
          className={mine?.marked ? "bg-warning/10 text-warning hover:bg-warning/15 hover:text-warning" : "text-soft-foreground"}>
          <Flag className={cn("mr-1.5 h-4 w-4", mine?.marked && "fill-current")} /><span>{mine?.marked ? "Marked" : "Mark"}<span className={wide}> for review</span></span>
        </Button>
        {mine?.selected != null && (
          <Button variant="ghost" className="text-soft-foreground" onClick={() => exam.answer(q.id, { selected: null })}><X className="mr-1.5 h-4 w-4" /><span>Clear<span className={wide}> answer</span></span></Button>
        )}
      </div>
      {isEnd ? <Button onClick={() => setAsking(finalWord)}>{finalLabel}</Button>
        : <Button aria-label="Next question" onClick={() => go(shown.index + 1)}>Next<ChevronRight className="ml-1 h-4 w-4" /></Button>}
    </>
  )

  return (
    <div className={cn("flex h-dvh flex-col overflow-hidden print:hidden", blockCopy && "select-none")}>
      <header className="shrink-0 border-b border-border bg-card">
        <div className="flex items-center gap-2 px-4 py-3 sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-foreground">{room.title}</p>
            <p className="flex items-center gap-1.5 text-xs" role="status">
              {link === "offline" ? <span className="flex items-center gap-1 font-medium text-warning"><CloudOff className="h-3.5 w-3.5 shrink-0" />No internet. Answers are kept here and sent when it is back</span>
                : link === "saving" ? <span className="flex items-center gap-1 text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving...</span>
                : <span className="flex items-center gap-1 text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5 text-success" />All answers saved</span>}
            </p>
          </div>
          {problem && picture("hidden w-14 lg:block")}
          <div role="timer" aria-label={room.timer_mode === "section" ? "Time left in this section" : "Time left"}
            className={cn("flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors sm:px-3",
              left <= 60 ? "border-danger/50 bg-danger/10 text-danger" : left <= 300 ? "border-warning/50 bg-warning/10 text-warning" : "border-border bg-background text-foreground")}>
            <Timer aria-hidden className={cn("h-4 w-4", left <= 60 && "animate-pulse motion-reduce:animate-none")} />
            <span className="font-mono text-lg font-semibold leading-none tabular-nums">{clock(left)}</span>
            <span aria-hidden className="hidden text-xs lg:inline">{room.timer_mode === "section" ? "left in section" : "left"}</span>
          </div>
          {announcements.length > 0 && unread.length === 0 && (
            <Button variant="outline" size="icon" className="border-border" aria-label="Read the announcements again" title="Announcements" onClick={() => setRead(0)}><Megaphone className="h-4 w-4" /></Button>
          )}
          <Button variant="outline" size="icon" className={cn("border-border", !problem && "lg:hidden")} aria-label="All questions" title="All questions" onClick={() => setPalette(true)}><LayoutGrid className="h-4 w-4" /></Button>
          <Button disabled={waiting} className={cn(!isEnd && "hidden sm:inline-flex")} variant={isEnd ? "default" : "outline"} onClick={() => setAsking(finalWord)}>{finalLabel}</Button>
        </div>
        {room.sections.length > 1 && <SectionTabs room={room} items={items} current={shown.section} onGo={go} />}
        <div role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={answered} className="h-1 bg-secondary">
          <div className="h-full bg-success transition-all duration-500 motion-reduce:transition-none" style={{ width: `${(answered / items.length) * 100}%` }} />
        </div>
      </header>

      {warning && (
        <div role="alert" className="shrink-0 border-b border-warning/40 bg-warning/10 px-4 py-2.5 text-sm text-foreground">
          <div className="flex items-center justify-between gap-4">{warning}<Button size="sm" variant="ghost" onClick={() => setWarning(null)}>OK</Button></div>
        </div>
      )}

      {unread.length > 0 && (
        <div role="alert" className="max-h-[30vh] shrink-0 overflow-y-auto border-b border-primary/40 bg-primary/10 px-4 py-2.5 text-sm text-foreground">
          <div className="flex items-start gap-3">
            <Megaphone aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <ul className="min-w-0 flex-1 space-y-1 break-words">{unread.map((a, i) => <li key={i}>{a.text}</li>)}</ul>
            <Button size="sm" variant="ghost" onClick={() => setRead(announcements.length)}>OK</Button>
          </div>
        </div>
      )}

      {waiting ? (
        <div className="flex-1 overflow-y-auto">
          <Notice icon={<Loader2 className="h-10 w-10 animate-spin" />} title={timeUp ? "Time is up" : exam.isLast ? "Submitting" : "Opening the next section"}
            text={link === "offline" ? "There is no internet. Keep this page open: your answers are sent as soon as it is back." : "Sending your last answers..."} />
        </div>
      ) : askFull ? (
        <div className="flex-1 overflow-y-auto">
          <Notice icon={<Expand className="h-10 w-10" />} title="Go to full screen" text="This exam is taken in full screen. The timer is running.">
            <Button className="w-full" onClick={goFull}>Continue in full screen</Button>
          </Notice>
        </div>
      ) : hiddenFor.length > 0 ? (
        <div className="flex-1 overflow-y-auto">
          <Notice icon={hiddenFor.includes("camera") ? <Camera className="h-10 w-10" /> : <Mic className="h-10 w-10" />} title={`Your ${names(hiddenFor)} is off`.replace(/(and \w+) is/, "$1 are")}
            text="Turn it on to see the questions again. The timer is running. Nothing is recorded.">
            <Button className="w-full" disabled={media.asking} onClick={() => turnOn()}>{media.asking && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Turn on</Button>
            {media.refused && <p className="text-xs text-warning">The browser didn&apos;t allow it. Use the icon next to the web address to allow it, then try again.</p>}
          </Notice>
        </div>
      ) : <>
        <div className="flex min-h-0 flex-1">
          {language ? (
            <main ref={scroller} className={cn("min-w-0 flex-1 overflow-y-auto p-4 lg:overflow-hidden lg:p-3", media.on.camera && "pb-32 lg:pb-3")}>
              <CodingEditor q={q} language={language.key} code={code} settings={settings}
                question={<div className="space-y-5">{heading}<div style={{ zoom: TEXT_SIZES[size] }}><ProblemText q={q} /></div></div>}
                  state={{ ...programs[q.id], changed: isChanged(mine, programs[q.id]) }}
                  onLanguage={(l) => exam.answer(q.id, { language: l, code: exam.codeIn(q.id, l) ?? problem!.languages.find((x) => x.key === l)!.starter })}
                  onCode={(text) => exam.answer(q.id, { language: language.key, code: text })}
                  onRun={(action) => exam.runCode(q.id, language.key, code, action)} onPasteBlocked={() => { note("paste_blocked"); setWarning("Pasting code from outside this editor is not allowed in this exam. This was noted.") }} />
            </main>
          ) : (
            <main ref={scroller} className={cn("min-w-0 flex-1 overflow-y-auto p-4 sm:p-6", media.on.camera && "pb-32 sm:pb-32 lg:pb-6")}>
              <div key={q.id} className={cn("mx-auto space-y-6 animate-in fade-in slide-in-from-right-3 duration-200 motion-reduce:animate-none", q.passage ? "max-w-6xl" : "max-w-3xl")}>
                {heading}
                <div style={{ zoom: TEXT_SIZES[size] }} className={cn("grid items-start gap-6", q.passage && "xl:grid-cols-2")}>
                  {q.passage && <div className="min-w-0 xl:sticky xl:top-0 xl:max-h-[60vh] xl:overflow-y-auto"><PassageBox passage={q.passage} /></div>}
                  <div className="min-w-0 space-y-6">
                    <QuestionText text={q.question} image={q.image_url} />
                    {!q.task ? (
                      <OptionList options={q.options} selected={mine?.selected} onSelect={(selected) => exam.answer(q.id, { selected })} />
                    ) : q.task.mode ? (
                      <SpeakingTask q={q} text={mine?.text ?? null} meta={mine?.meta ?? null} disabled={timeUp}
                        onAnswer={(text, meta) => exam.answer(q.id, { text, meta })} />
                    ) : (
                      <EssayBox task={q.task} text={mine?.text ?? ""} settings={settings} disabled={timeUp}
                        onChange={(text) => exam.answer(q.id, { text })}
                        onPasteBlocked={() => { note("paste_blocked"); setWarning("Pasting text from outside your answer is not allowed in this exam. This was noted.") }} />
                    )}
                    <div style={{ zoom: 1 / TEXT_SIZES[size] }} className="flex flex-wrap items-center gap-2 border-t border-border pt-5">{buttons}</div>
                  </div>
                </div>
                {choices && (
                  <p className="hidden flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground lg:flex">
                    <span><Key>A</Key> to <Key>{String.fromCharCode(64 + q.options.length)}</Key> choose</span>
                    <span><Key>←</Key> <Key>→</Key> previous, next</span>
                    <span><Key>M</Key> mark for review</span>
                  </p>
                )}
              </div>
            </main>
          )}
          {!problem && (
            <aside aria-label="All questions" className="hidden w-80 shrink-0 space-y-5 overflow-y-auto border-l border-border bg-card p-5 lg:block">
              {picture("mx-auto w-40")}
              <Palette room={room} items={items} at={shown.index} onGo={go} />
            </aside>
          )}
        </div>

        {problem && <footer className="flex shrink-0 items-center gap-2 border-t border-border bg-card px-4 py-3">{buttons}</footer>}
        {/* On a wide screen it is beside the question numbers, or in the header for a coding problem */}
        {picture(cn("fixed right-4 z-30 w-20 shadow-lg sm:w-28 lg:hidden", problem ? "bottom-20" : "bottom-4"))}
      </>}

      <Sheet open={palette} onOpenChange={setPalette}>
        <SheetContent className="overflow-y-auto p-5">
          <SheetHeader className="p-0"><SheetTitle>Questions</SheetTitle></SheetHeader>
          <Palette room={room} items={items} at={shown.index} onGo={go} />
        </SheetContent>
      </Sheet>

      <AlertDialog open={asking !== null && !waiting} onOpenChange={(open) => !open && setAsking(null)}>
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto border-border bg-popover">
          <AlertDialogHeader>
            <AlertDialogTitle>{exam.isLast ? "Submit your exam?" : "Go to the next section?"}</AlertDialogTitle>
            <AlertDialogDescription>
              You answered {answered} of {items.length} questions, with {clock(left)} left.{" "}
              {changed.length > 0 && <span className="text-warning">You changed your code for {changed.join(", ")} after submitting it. Only the submitted code counts. </span>}
              {exam.isLast ? "You can't change anything after you submit." : "You can't come back to this section, and its remaining time is lost."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <SubmitSummary room={room} items={items} />
          <AlertDialogFooter>
            {firstLeft && <Button variant="ghost" className="text-primary sm:mr-auto" onClick={() => go(firstLeft.index)}>Go to first unanswered</Button>}
            <AlertDialogCancel>Keep working</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setLeaving(true); send(finalWord) }}>{finalLabel}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
