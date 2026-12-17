"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Camera, CheckCircle2, CloudOff, Expand, Flag, LayoutGrid, Loader2, Megaphone, Mic, MonitorSmartphone, Timer } from "lucide-react"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { GlassCard } from "@/components/glass-card"
import { CodingEditor, ProblemText } from "@/components/exams/coding-question"
import { OptionList, PassageBox, QuestionText } from "@/components/exams/question-text"
import { EssayBox, SpeakingTask } from "@/components/exams/written-question"
import { closeExamMedia, useExamMedia, type Device } from "@/hooks/use-exam-media"
import { useExamRoom, type Answer, type Programs, type Room } from "@/hooks/use-exam-room"
import { useAuthStore } from "@/store/authStore"
import type { StudentQuestion } from "@/lib/exams"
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

/** A problem counts as answered when its code was submitted or changed: what is left is submitted at the end. */
function isAnswered(q: StudentQuestion, a: Answer | undefined, p: Programs | undefined) {
  if (q.task) return !!a?.text?.trim() || !!a?.meta?.done
  if (!q.coding) return a?.selected != null
  return !!p?.submit || (!!a?.code?.trim() && a.code !== q.coding.languages.find((l) => l.key === a.language)?.starter)
}
/** The editor holds something else than what was submitted. */
const isChanged = (a: Answer | undefined, p: Programs | undefined) => !!p?.sent && !!a?.code && (a.code !== p.sent.code || a.language !== p.sent.language)

/** Numbers of every question, coloured by what the student has done with it. */
function Palette({ room, answers, programs, at, onGo }: {
  room: Room; answers: Record<string, Answer>; programs: Record<string, Programs>; at: number; onGo: (index: number) => void
}) {
  let index = -1
  return (
    <div className="space-y-5">
      {room.sections.map((s, i) => (
        <div key={i} className="space-y-2">
          <p className="text-sm font-medium text-foreground">{s.name}</p>
          {s.questions.length === 0 ? (
            <p className="text-xs text-muted-foreground">{s.count} questions · {i < room.section_index ? "finished" : "opens later"}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {s.questions.map((q, n) => {
                const target = ++index, a = answers[q.id]
                const done = isAnswered(q, a, programs[q.id])
                return (
                  <button key={q.id} type="button" onClick={() => onGo(target)} aria-current={target === at}
                    aria-label={`${s.name}, question ${n + 1}${done ? ", answered" : ""}${a?.marked ? ", marked for review" : ""}`}
                    className={cn("relative h-9 w-9 rounded-md border text-xs tabular-nums transition-colors",
                      done ? "border-success/40 bg-success/10 text-success" : "border-border text-muted-foreground hover:text-foreground",
                      target === at && "ring-2 ring-primary")}>
                    {n + 1}
                    {a?.marked && <span aria-hidden className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-warning" />}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ))}
      <ul className="space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-success/40 bg-success/10" />Answered</li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-border" />Not answered</li>
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-warning" />Marked for review</li>
      </ul>
    </div>
  )
}

export default function ExamRoomPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const exam = useExamRoom(id, useAuthStore((s) => s.user?.id))
  const { stage, room, announcements, answers, programs, left, timeUp, link, note, send } = exam
  const settings = room?.settings

  const [at, setAt] = useState(0)
  const [palette, setPalette] = useState(false)
  const [asking, setAsking] = useState<"submit" | "next" | null>(null)
  const [leaving, setLeaving] = useState(false)         // submit or next section was pressed
  const [warning, setWarning] = useState<string | null>(null)
  const [read, setRead] = useState(0)                   // announcements already closed
  const unread = announcements.slice(read)
  const writing = stage === "writing"
  useEffect(() => { setAt(0); setLeaving(false); setAsking(null) }, [room?.section_index])

  // ── Camera and mic: they only have to stay on ───────────────────────────────
  const wanted = settings ? (["camera", "mic"] as Device[]).filter((d) => settings[d]) : []
  const wasOn = useRef<Set<Device>>(new Set())
  const media = useExamMedia(wanted, (d) => note(`${d}_stopped`))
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
  // Counted when the student comes back, so a refresh isn't counted
  const switches = useRef<number | null>(null)
  if (room && switches.current === null) switches.current = room.tab_switches
  const tabRule = settings?.tab_switch, tabLimit = settings?.tab_limit ?? 0
  useEffect(() => {
    if (!writing || !tabRule || tabRule === "ignore") return
    let away = false
    const changed = () => {
      if (document.hidden) { away = true; return }
      if (!away) return
      away = false
      switches.current = (switches.current ?? 0) + 1
      note("tab_switch")
      if (tabRule === "submit") {
        const rest = tabLimit - switches.current
        setWarning(rest > 0 ? `You left the exam tab. You may leave ${rest} more time${rest === 1 ? "" : "s"}.`
          : rest === 0 ? "You left the exam tab. If you leave once more, your exam is submitted."
          : "You left the exam tab too many times. Your exam is being submitted.")
      } else setWarning("You left the exam tab. This was noted.")
    }
    document.addEventListener("visibilitychange", changed)
    return () => document.removeEventListener("visibilitychange", changed)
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

  const all = room.sections.flatMap((section) => section.questions.map((q, n) => ({ section, q, number: n + 1 })))
  const shown = all[Math.min(at, all.length - 1)]
  const mine = answers[shown.q.id]
  const answered = all.filter((x) => isAnswered(x.q, answers[x.q.id], programs[x.q.id])).length
  const changed = all.filter((x) => isChanged(answers[x.q.id], programs[x.q.id])).map((x) => x.q.title)
  const problem = shown.q.coding
  const language = problem?.languages.find((l) => l.key === mine?.language) ?? problem?.languages[0]
  const code = language ? (mine?.language === language.key && mine.code !== null ? mine.code : language.starter) : ""
  const marked = all.filter((x) => answers[x.q.id]?.marked).length
  const go = (index: number) => { setAt(index); setPalette(false); window.scrollTo({ top: 0 }) }
  const askFull = settings.full_screen && !full
  const waiting = timeUp || leaving
  const finalWord = exam.isLast ? "submit" : "next"

  return (
    <div className={cn("flex min-h-screen flex-col print:hidden", blockCopy && "select-none")}>
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-foreground">{room.title}</p>
            <p className="flex items-center gap-1.5 text-xs" role="status">
              {link === "offline" ? <span className="flex items-center gap-1 font-medium text-warning"><CloudOff className="h-3.5 w-3.5" />No internet. Answers are kept here and sent when it is back</span>
                : link === "saving" ? <span className="text-muted-foreground">Saving...</span>
                : <span className="flex items-center gap-1 text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5 text-success" />All answers saved</span>}
            </p>
          </div>
          <div role="timer" aria-label={room.timer_mode === "section" ? "Time left in this section" : "Time left"}
            className={cn("flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-lg font-semibold tabular-nums",
              left <= 60 ? "border-danger/40 bg-danger/10 text-danger" : left <= 300 ? "border-warning/40 bg-warning/10 text-warning" : "border-border text-foreground")}>
            <Timer className="h-4 w-4" />{clock(left)}
          </div>
          {announcements.length > 0 && unread.length === 0 && (
            <Button variant="outline" size="icon" className="border-border" aria-label="Read the announcements again" title="Announcements" onClick={() => setRead(0)}><Megaphone className="h-4 w-4" /></Button>
          )}
          <Button variant="outline" size="icon" className={cn("border-border", !problem && "lg:hidden")} aria-label="All questions" title="All questions" onClick={() => setPalette(true)}><LayoutGrid className="h-4 w-4" /></Button>
          <Button disabled={waiting} onClick={() => setAsking(finalWord)}>{exam.isLast ? "Submit" : "Next section"}</Button>
        </div>
      </header>

      {warning && (
        <div role="alert" className="border-b border-warning/40 bg-warning/10 px-4 py-2.5 text-sm text-foreground">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">{warning}<Button size="sm" variant="ghost" onClick={() => setWarning(null)}>OK</Button></div>
        </div>
      )}

      {unread.length > 0 && (
        <div role="alert" className="border-b border-primary/40 bg-primary/10 px-4 py-2.5 text-sm text-foreground">
          <div className="mx-auto flex max-w-7xl items-start gap-3">
            <Megaphone aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <ul className="min-w-0 flex-1 space-y-1 break-words">{unread.map((a, i) => <li key={i}>{a.text}</li>)}</ul>
            <Button size="sm" variant="ghost" onClick={() => setRead(announcements.length)}>OK</Button>
          </div>
        </div>
      )}

      {waiting ? (
        <Notice icon={<Loader2 className="h-10 w-10 animate-spin" />} title={timeUp ? "Time is up" : exam.isLast ? "Submitting" : "Opening the next section"}
          text={link === "offline" ? "There is no internet. Keep this page open: your answers are sent as soon as it is back." : "Sending your last answers..."} />
      ) : askFull ? (
        <Notice icon={<Expand className="h-10 w-10" />} title="Go to full screen" text="This exam is taken in full screen. The timer is running.">
          <Button className="w-full" onClick={goFull}>Continue in full screen</Button>
        </Notice>
      ) : hiddenFor.length > 0 ? (
        <Notice icon={hiddenFor.includes("camera") ? <Camera className="h-10 w-10" /> : <Mic className="h-10 w-10" />} title={`Your ${names(hiddenFor)} is off`.replace(/(and \w+) is/, "$1 are")}
          text="Turn it on to see the questions again. The timer is running. Nothing is recorded.">
          <Button className="w-full" disabled={media.asking} onClick={() => turnOn()}>{media.asking && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Turn on</Button>
          {media.refused && <p className="text-xs text-warning">The browser didn&apos;t allow it. Use the icon next to the web address to allow it, then try again.</p>}
        </Notice>
      ) : (
        <main className={cn("mx-auto grid w-full max-w-7xl flex-1 items-start gap-6 p-4", problem ? "max-w-none lg:grid-cols-2" : "lg:grid-cols-[1fr_18rem]", media.on.camera && "pb-32")}>
          <GlassCard className="min-w-0 space-y-5">
            <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
              <span>{shown.section.name} · Question {shown.number} of {shown.section.questions.length}</span>
              <span>+{shown.q.marks}{shown.q.negative_marks > 0 && ` / −${shown.q.negative_marks}`} marks</span>
            </div>
            {shown.q.passage && <PassageBox passage={shown.q.passage} />}
            {problem ? <ProblemText q={shown.q} /> : shown.q.task ? <>
              <QuestionText text={shown.q.question} image={shown.q.image_url} />
              {shown.q.task.mode ? (
                <SpeakingTask key={shown.q.id} q={shown.q} text={mine?.text ?? null} meta={mine?.meta ?? null} disabled={timeUp}
                  onAnswer={(text, meta) => exam.answer(shown.q.id, { text, meta })} />
              ) : (
                <EssayBox key={shown.q.id} task={shown.q.task} text={mine?.text ?? ""} settings={settings} disabled={timeUp}
                  onChange={(text) => exam.answer(shown.q.id, { text })}
                  onPasteBlocked={() => { note("paste_blocked"); setWarning("Pasting text from outside your answer is not allowed in this exam. This was noted.") }} />
              )}
            </> : <>
              <QuestionText text={shown.q.question} image={shown.q.image_url} />
              <OptionList key={shown.q.id} options={shown.q.options} selected={mine?.selected} onSelect={(selected) => exam.answer(shown.q.id, { selected })} />
            </>}
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" className={mine?.marked ? "text-warning" : "text-muted-foreground"} aria-pressed={!!mine?.marked}
                onClick={() => exam.answer(shown.q.id, { marked: !mine?.marked })}>
                <Flag className={cn("h-4 w-4 mr-1.5", mine?.marked && "fill-current")} />{mine?.marked ? "Marked for review" : "Mark for review"}
              </Button>
              {mine?.selected != null && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => exam.answer(shown.q.id, { selected: null })}>Clear answer</Button>}
            </div>
            <div className="flex justify-between border-t border-border pt-4">
              <Button variant="outline" className="border-border" disabled={at === 0} onClick={() => go(at - 1)}>Previous</Button>
              {at < all.length - 1 ? <Button onClick={() => go(at + 1)}>Next</Button>
                : <Button onClick={() => setAsking(finalWord)}>{exam.isLast ? "Submit" : "Next section"}</Button>}
            </div>
          </GlassCard>
          {language ? (
            <div className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
              <CodingEditor q={shown.q} language={language.key} code={code} settings={settings}
                state={{ ...programs[shown.q.id], changed: isChanged(mine, programs[shown.q.id]) }}
                onLanguage={(l) => exam.answer(shown.q.id, { language: l, code: exam.codeIn(shown.q.id, l) ?? problem!.languages.find((x) => x.key === l)!.starter })}
                onCode={(text) => exam.answer(shown.q.id, { language: language.key, code: text })}
                onRun={(action) => exam.runCode(shown.q.id, language.key, code, action)} onPasteBlocked={() => { note("paste_blocked"); setWarning("Pasting code from outside this editor is not allowed in this exam. This was noted.") }} />
            </div>
          ) : (
            <div className="sticky top-24 hidden space-y-4 lg:block">
              <GlassCard className="max-h-[70vh] overflow-y-auto p-5"><Palette room={room} answers={answers} programs={programs} at={at} onGo={go} /></GlassCard>
            </div>
          )}
        </main>
      )}

      {media.on.camera && settings.camera && (
        <video ref={media.preview} autoPlay muted playsInline aria-label="Your camera. Nothing is recorded"
          className="pointer-events-none fixed bottom-4 right-4 z-30 aspect-[4/3] w-24 -scale-x-100 rounded-lg border border-border bg-secondary object-cover shadow-lg sm:w-32" />
      )}

      <Sheet open={palette} onOpenChange={setPalette}>
        <SheetContent className="overflow-y-auto p-5">
          <SheetHeader className="p-0"><SheetTitle>Questions</SheetTitle></SheetHeader>
          <Palette room={room} answers={answers} programs={programs} at={at} onGo={go} />
        </SheetContent>
      </Sheet>

      <AlertDialog open={asking !== null && !waiting} onOpenChange={(open) => !open && setAsking(null)}>
        <AlertDialogContent className="border-border bg-popover">
          <AlertDialogHeader>
            <AlertDialogTitle>{exam.isLast ? "Submit your exam?" : "Go to the next section?"}</AlertDialogTitle>
            <AlertDialogDescription>
              You answered {answered} of {all.length} questions{marked > 0 && ` and marked ${marked} for review`}.{" "}
              {changed.length > 0 && <span className="text-warning">You changed your code for {changed.join(", ")} after submitting it. Only the submitted code counts. </span>}
              {exam.isLast ? "You can't change anything after you submit." : "You can't come back to this section, and its remaining time is lost."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep working</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setLeaving(true); send(finalWord) }}>{exam.isLast ? "Submit" : "Next section"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
