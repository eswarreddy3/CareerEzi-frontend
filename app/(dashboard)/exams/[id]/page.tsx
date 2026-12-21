"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  AppWindow, ArrowLeft, Camera, CameraOff, Check, CheckCircle2, CircleAlert, CopyX, Expand, Loader2, Mic, MicOff, RotateCcw, Timer, TriangleAlert, XCircle, type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { EditorLoadError, EditorLoading } from "@/components/admin/editor-page"
import { GlassCard } from "@/components/glass-card"
import { RichText } from "@/components/rich-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { closeExamMedia, useExamMedia, useMicLevel, type Device } from "@/hooks/use-exam-media"
import { errorText, formatWhen, type ExamSettings, type StudentExamDetail } from "@/lib/exams"
import { detectSpeechSupport } from "@/lib/speech"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

const DEVICE = { camera: { name: "camera", Icon: Camera }, mic: { name: "microphone", Icon: Mic } }

/** `serious`: can end the exam or cost it. `text` may have **bold** words. */
interface Rule { Icon: LucideIcon; title: string; text: string; serious?: boolean }

/** What can cost the student marks or the exam itself. Shown first, each with its own sign. */
function cautions(exam: StudentExamDetail): Rule[] {
  const s: ExamSettings = exam.settings
  const minutes = (exam.totals.minutes ?? 0) + exam.extra_mins
  return [
    { Icon: Timer, title: "The timer never stops", serious: true,
      text: `You have **${minutes} minutes**${exam.extra_mins ? `, including ${exam.extra_mins} extra for you,` : ""} from the moment you start, **even if you close the page or lose internet**.` },
    ...(s.tab_switch === "submit" ? [{ Icon: AppWindow, title: "Do not leave the exam tab", serious: true,
      text: `You may leave it **${s.tab_limit} time${s.tab_limit === 1 ? "" : "s"}**. If you leave once more, **your exam is submitted**. Using another window or app, or closing the page, is also noted.` }] : []),
    ...(s.tab_switch === "count" ? [{ Icon: AppWindow, title: "Do not leave the exam tab", text: "Opening another tab, window or app, or closing the page, **is noted**." }] : []),
    ...(s.full_screen ? [{ Icon: Expand, title: "Stay in full screen", text: "The exam opens in full screen. **Leaving it is noted**." }] : []),
    ...(s.camera || s.mic ? [{ Icon: s.camera ? Camera : Mic, title: `Keep your ${[s.camera && "camera", s.mic && "microphone"].filter(Boolean).join(" and ")} on`,
      text: `Nothing is recorded or sent. The exam only notes if it stops${s.device_lost === "hide" ? ", and **hides the questions** until it is back on" : ""}.` }] : []),
    ...(s.block_copy ? [{ Icon: CopyX, title: "No copying", text: "Copying the questions is blocked, and **trying is noted**." }] : []),
  ]
}

/** What the student agrees to, with this exam's own limits. */
function agreement(exam: StudentExamDetail): string[] {
  const s = exam.settings
  return [
    exam.can_retake ? "This is my retake. Once I start, **my earlier marks no longer count**." : "I have **only one attempt**, and there is **no retake**.",
    "Once I start, **the timer does not stop** for any reason.",
    ...(s.tab_switch === "submit" ? [`If I leave the exam tab **more than ${s.tab_limit} time${s.tab_limit === 1 ? "" : "s"}**, my exam **is submitted**.`] : []),
  ]
}

/** How the exam works, in plain words. */
function rules(exam: StudentExamDetail): string[] {
  const s: ExamSettings = exam.settings
  const has = (type: string) => exam.sections.some((x) => x.type === type)
  return [
    exam.timer_mode === "section" ? "Each section has its own time. You can't go back to a section you have left." : "You can move between questions and sections freely.",
    "Every answer is saved as you choose it. If something goes wrong, open the exam again and continue.",
    "Check the marks shown on each question: some may take marks away for a wrong answer.",
    ...(has("coding") ? [
      "Coding: your last submitted code counts. Code you wrote but never submitted is submitted for you at the end.",
      ...(s.paste === "own" ? ["You can paste only code you copied inside the exam's editor. Other pastes are blocked and noted."]
        : s.paste === "block" ? ["Pasting code is blocked and noted."] : []),
    ] : []),
    ...(has("essay") ? [
      "Essays are marked by AI after the exam, and your college may change a mark. Write in your own words.",
      ...(s.paste !== "allow" ? ["You can't paste text from outside your answer. Trying is noted."] : []),
    ] : []),
    ...(has("speaking") ? [
      "Spoken answers: you answer each one once, out loud, with your microphone. Only the words the browser hears are kept and marked by AI; no sound is recorded.",
    ] : []),
  ]
}

/** Where the student is on the way into the exam. */
function Steps({ names, at }: { names: string[]; at: number }) {
  return (
    <ol className="flex items-center gap-2 text-sm">
      {names.map((name, n) => (
        <li key={name} aria-current={n === at ? "step" : undefined} className={cn("flex items-center gap-2", n < names.length - 1 && "flex-1")}>
          <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
            n < at ? "border-success bg-success text-background" : n === at ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}>
            {n < at ? <Check aria-label="Done" className="h-4 w-4" /> : n + 1}
          </span>
          <span className={cn(n === at ? "font-medium text-foreground" : "hidden text-muted-foreground sm:inline")}>{name}</span>
          {n < names.length - 1 && <span aria-hidden className={cn("h-px flex-1", n < at ? "bg-success" : "bg-border")} />}
        </li>
      ))}
    </ol>
  )
}

export default function ExamStartPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [exam, setExam] = useState<StudentExamDetail | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [checking, setChecking] = useState(false)       // at the camera and microphone step

  const load = useCallback(() => {
    setFailed(null)
    api.get(`/exams/${id}`)
      .then((r) => (r.data.state === "submitted" && !r.data.can_retake ? router.replace(`/exams/${id}/result`) : setExam(r.data)))
      .catch((err) => setFailed(err?.response?.status === 404 ? "This exam isn't available to you." : "Could not load the exam."))
  }, [id, router])
  useEffect(load, [load])

  // Open the page by itself when the time comes (by the server's clock)
  useEffect(() => {
    if (exam?.state !== "upcoming") return
    const wait = new Date(exam.starts_at).getTime() - new Date(exam.now).getTime() + 1000
    const t = setTimeout(load, Math.min(Math.max(wait, 5000), 10 * 60_000))
    return () => clearTimeout(t)
  }, [exam, load])

  const speaking = !!exam?.sections.some((x) => x.type === "speaking")
  // Spoken answers need the microphone whatever the exam's own setting
  const devices = exam ? (["camera", "mic"] as Device[]).filter((d) => exam.settings[d] || (d === "mic" && speaking)) : []
  const media = useExamMedia(devices)
  const mic = useMicLevel(checking && media.on.mic)
  useEffect(() => {
    // Leaving without starting turns the devices off; going into the exam keeps them on
    const here = window.location.pathname
    return () => { const now = window.location.pathname; if (now !== here && !now.startsWith("/exam/")) closeExamMedia() }
  }, [])

  if (failed) return <EditorLoadError message={failed} onBack={() => router.push("/exams")} onRetry={load} />
  if (!exam) return <EditorLoading />

  const missing = devices.filter((d) => !media.on[d])
  const noSpeech = speaking && !detectSpeechSupport().recognition
  const blocked = noSpeech || (missing.length > 0 && (exam.settings.no_device === "block" || (speaking && missing.includes("mic"))))
  const resuming = exam.state === "in_progress"

  const start = async () => {
    // Full screen must be asked for in the click itself, before anything that waits
    if (exam.settings.full_screen) document.documentElement.requestFullscreen?.().catch(() => {})
    setStarting(true)
    try {
      await api.post(`/exams/${id}/start`, { ...media.on, agreed, events: missing.map((d) => ({ id: `no_${d}`, kind: `no_${d}` })) })
      router.push(`/exam/${id}`)
    } catch (err) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      toast.error(errorText(err, "Could not start the exam. Check your internet and try again."))
      setStarting(false)
      load()
    }
  }

  const canStart = exam.state === "open" || resuming || exam.can_retake
  const needsCheck = devices.length > 0 && exam.state !== "missed"
  const steps = ["Read the rules", ...(needsCheck ? [`Check your ${devices.map((d) => DEVICE[d].name).join(" and ")}`] : []), "Exam"]
  const toCheck = () => { setChecking(true); window.scrollTo({ top: 0 }); if (missing.length) media.ask() }

  const startButton = (
    <Button size="lg" className="w-full sm:w-72" disabled={starting || blocked || media.asking || (!resuming && !agreed)} onClick={start}>
      {starting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
      {resuming ? "Continue exam" : missing.length && !blocked ? `Start without ${missing.map((d) => DEVICE[d].name).join(" and ")}` : exam.can_retake ? "Start again" : "Start exam"}
    </Button>
  )
  const notes = <>
    {noSpeech && <p className="max-w-md text-center text-sm text-warning">This exam has spoken answers, and this browser can&apos;t turn speech into text. Open the exam in Chrome or Edge on a computer.</p>}
    {exam.state === "upcoming" && <p className="text-center text-sm text-muted-foreground">You can start at {formatWhen(exam.starts_at)}. This page will open by itself.</p>}
    {resuming && <p className="text-sm font-medium text-warning">You have started. The timer is running.</p>}
  </>

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground" onClick={() => router.push("/exams")}><ArrowLeft className="h-4 w-4 mr-1.5" />Exams</Button>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold font-serif text-foreground">{exam.title}</h1>
          {exam.type && <Badge variant="outline" className="chip chip-primary">{exam.type.name}</Badge>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Open from {formatWhen(exam.starts_at)} to {formatWhen(exam.ends_at)}</p>
      </div>

      {exam.state !== "missed" && <Steps names={steps} at={checking ? 1 : 0} />}

      {checking && needsCheck ? <>
        <GlassCard className="space-y-5">
          <div>
            <h2 className="font-semibold text-foreground">Check your {devices.map((d) => DEVICE[d].name).join(" and ")}</h2>
            <p className="text-sm text-muted-foreground">Nothing is recorded or sent.{devices.includes("camera") && " Only you see the picture."}</p>
          </div>
          <div className={cn("grid gap-4", devices.length > 1 && "sm:grid-cols-2")}>
            {devices.includes("camera") && (
              <div className="space-y-3 rounded-xl border border-border bg-background p-4">
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-secondary">
                  {media.on.camera ? <video ref={media.preview} autoPlay muted playsInline aria-label="Your camera" className="h-full w-full -scale-x-100 object-cover" />
                    : <CameraOff aria-hidden className="h-10 w-10 text-muted-foreground" />}
                </div>
                <DeviceState on={media.on.camera} name="Camera" text={media.on.camera ? "Make sure your face is clear and well lit." : "Turn it on to see yourself here."} />
              </div>
            )}
            {devices.includes("mic") && (
              <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
                <div className={cn("flex flex-1 flex-col items-center justify-center gap-5 rounded-lg bg-secondary p-6", devices.length === 1 && "py-10")}>
                  {media.on.mic ? <Mic aria-hidden className={cn("h-10 w-10", mic.heard ? "text-success" : "text-foreground")} /> : <MicOff aria-hidden className="h-10 w-10 text-muted-foreground" />}
                  <div aria-hidden className="flex h-8 items-center gap-1">
                    {Array.from({ length: 16 }, (_, n) => (
                      <span key={n} className={cn("w-1.5 rounded-full transition-all duration-100", mic.level * 16 > n ? "h-8 bg-success" : "h-3 bg-muted-foreground/30")} />
                    ))}
                  </div>
                </div>
                <DeviceState on={media.on.mic} name="Microphone"
                  text={!media.on.mic ? "Turn it on, then say something." : mic.heard ? "Your microphone works." : "Say something: the bars should move. If they don't, check that it isn't muted."} />
              </div>
            )}
          </div>
          {missing.length > 0 && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="button" disabled={media.asking} onClick={media.ask}>
                {media.asking && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Turn on {missing.map((d) => DEVICE[d].name).join(" and ")}
              </Button>
              <p className={cn("text-sm", media.refused ? "text-warning" : "text-muted-foreground")}>
                {media.refused ? "The browser didn't allow it. Use the icon next to the web address to allow it, then press the button again." : "When the browser asks, choose Allow."}
                {!blocked && canStart && " You can also start without it; that will be noted."}
              </p>
            </div>
          )}
        </GlassCard>
        <div className="flex flex-col items-center gap-2">
          {canStart && startButton}
          {canStart && !noSpeech && blocked && <p className="text-sm text-muted-foreground">Turn on your {missing.map((d) => DEVICE[d].name).join(" and ")} to start.</p>}
          {canStart && !blocked && !resuming && <p className="text-sm text-muted-foreground">The timer starts when you press this.</p>}
          {notes}
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setChecking(false)}>Back to the rules</Button>
        </div>
      </> : <>
        <GlassCard className="space-y-4">
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[["Questions", exam.totals.questions], ["Marks", exam.totals.marks], ["Minutes", (exam.totals.minutes ?? 0) + exam.extra_mins]].map(([label, value]) => (
              <div key={label}>
                <dd className="text-2xl font-bold tabular-nums text-foreground">{value}</dd>
                <dt className="text-xs text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>
          <ul className="divide-y divide-border border-t border-border text-sm">
            {exam.sections.map((s, i) => (
              <li key={i} className="flex justify-between gap-4 py-2 text-foreground">
                {s.name}
                <span className="text-muted-foreground">{s.questions} questions{exam.timer_mode === "section" && `, ${s.minutes} minutes`}</span>
              </li>
            ))}
          </ul>
        </GlassCard>

        {exam.state !== "missed" && <div className="flex items-start gap-4 rounded-xl border-2 border-danger/50 bg-danger/10 p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-danger text-background">{exam.can_retake ? <RotateCcw aria-hidden className="h-5 w-5" /> : <CircleAlert aria-hidden className="h-6 w-6" />}</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-danger">{exam.can_retake ? "This is your retake" : "Only one attempt. No retake"}</h2>
            <p className="text-sm text-foreground">
              {exam.can_retake ? <>You were given one more attempt. <strong>Once you start, your earlier marks no longer count</strong>, even if you score less this time.</>
                : resuming ? <>You are using your only attempt now. <strong>After you submit, you can&apos;t take this exam again.</strong></>
                : <>Starting uses your only attempt. <strong>After you submit, or the time is over, you can&apos;t take this exam again.</strong></>}
            </p>
          </div>
        </div>}

        <section aria-labelledby="caution" className="space-y-4 rounded-xl border border-warning/40 bg-warning/5 p-6">
          <h2 id="caution" className="flex items-center gap-2 font-semibold text-foreground"><TriangleAlert aria-hidden className="h-5 w-5 text-warning" />Read this before you start</h2>
          <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {cautions(exam).map(({ Icon, title, text, serious }) => (
              <li key={title} className="flex gap-3">
                <Icon aria-hidden className={cn("mt-0.5 h-5 w-5 shrink-0", serious ? "text-danger" : "text-warning")} />
                <div className="min-w-0 text-sm"><p className={cn("font-semibold", serious ? "text-danger" : "text-foreground")}>{title}</p><div className="text-soft-foreground"><RichText text={text} /></div></div>
              </li>
            ))}
          </ul>
        </section>

        <GlassCard className="space-y-4 text-sm text-foreground">
          {exam.instructions && <RichText text={exam.instructions} />}
          <h2 className="font-semibold">How the exam works</h2>
          <ul className="list-disc space-y-1.5 pl-5">{rules(exam).map((r) => <li key={r}>{r}</li>)}</ul>
        </GlassCard>

        {exam.state === "missed" ? <p className="text-center text-sm text-muted-foreground">This exam has closed, and you didn&apos;t take it.</p> : (
          <div className="flex flex-col items-center gap-3">
            {!resuming && (
              <div className={cn("w-full space-y-4 rounded-xl border-2 p-5 text-sm text-foreground transition-colors", agreed ? "border-success/50 bg-success/5" : "border-primary/50 bg-primary/5")}>
                <div id="agreement" className="space-y-2">
                  <p className="font-semibold">By starting, I agree that:</p>
                  <RichText text={agreement(exam).map((x) => `- ${x}`).join("\n")} />
                </div>
                <label className="flex cursor-pointer items-center gap-3 border-t border-border pt-4 font-medium">
                  <Checkbox className="h-5 w-5 border-primary" aria-describedby="agreement" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} />I have read the rules and I agree
                </label>
              </div>
            )}
            {/* Coming back with everything on: the timer runs, so straight in */}
            {needsCheck && !(resuming && !missing.length)
              ? <Button size="lg" className="w-full sm:w-72" disabled={!resuming && !agreed} onClick={toCheck}>Next: check {devices.map((d) => DEVICE[d].name).join(" and ")}</Button>
              : canStart && startButton}
            {!resuming && !agreed && <p className="text-sm text-muted-foreground">Tick the box above to continue.</p>}
            {notes}
          </div>
        )}
      </>}
    </div>
  )
}

function DeviceState({ on, name, text }: { on: boolean; name: string; text: string }) {
  return (
    <div className="text-sm" role="status">
      <p className="flex items-center justify-between font-medium text-foreground">{name}
        {on ? <span className="flex items-center gap-1 text-success"><CheckCircle2 aria-hidden className="h-4 w-4" />On</span>
          : <span className="flex items-center gap-1 text-muted-foreground"><XCircle aria-hidden className="h-4 w-4" />Off</span>}
      </p>
      <p className="mt-1 text-muted-foreground">{text}</p>
    </div>
  )
}
