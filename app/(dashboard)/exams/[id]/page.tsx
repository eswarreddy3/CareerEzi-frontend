"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Camera, CheckCircle2, Loader2, Mic, XCircle } from "lucide-react"
import { toast } from "sonner"
import { EditorLoadError, EditorLoading } from "@/components/admin/editor-page"
import { GlassCard } from "@/components/glass-card"
import { RichText } from "@/components/rich-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useExamMedia, type Device } from "@/hooks/use-exam-media"
import { errorText, formatWhen, type ExamSettings, type StudentExamDetail } from "@/lib/exams"
import { detectSpeechSupport } from "@/lib/speech"
import api from "@/lib/api"

const DEVICE = { camera: { name: "camera", Icon: Camera }, mic: { name: "microphone", Icon: Mic } }

/** The rules that apply to this exam, in plain words. */
function rules(exam: StudentExamDetail): string[] {
  const s: ExamSettings = exam.settings
  const negative = "Check the marks shown on each question: some may take marks away for a wrong answer."
  return [
    `You have ${(exam.totals.minutes ?? 0) + exam.extra_mins} minutes${exam.extra_mins ? `, including ${exam.extra_mins} extra for you,` : ""} from the moment you start. The timer doesn't stop if you close the page or lose internet.`,
    exam.timer_mode === "section" ? "Each section has its own time. You can't go back to a section you have left." : "You can move between questions and sections freely.",
    "Every answer is saved as you choose it. If something goes wrong, open the exam again and continue.",
    negative,
    ...(s.full_screen ? ["The exam opens in full screen. Leaving it is noted."] : []),
    ...(s.tab_switch === "count" ? ["Opening another tab or app is noted."] : []),
    ...(s.tab_switch === "submit" ? [`You may leave the exam tab ${s.tab_limit} time${s.tab_limit === 1 ? "" : "s"}. If you leave once more, your exam is submitted.`] : []),
    ...(s.block_copy ? ["Copying the questions is blocked."] : []),
    ...(exam.sections.some((x) => x.type === "coding") ? [
      "Coding: your last submitted code counts. Code you wrote but never submitted is submitted for you at the end.",
      ...(s.paste === "own" ? ["You can paste only code you copied inside the exam's editor. Other pastes are blocked and noted."]
        : s.paste === "block" ? ["Pasting code is blocked and noted."] : []),
    ] : []),
    ...(exam.sections.some((x) => x.type === "essay") ? [
      "Essays are marked by AI after the exam, and your college may change a mark. Write in your own words.",
      ...(s.paste !== "allow" ? ["You can't paste text from outside your answer. Trying is noted."] : []),
    ] : []),
    ...(exam.sections.some((x) => x.type === "speaking") ? [
      "Spoken answers: you answer each one once, out loud, with your microphone. Only the words the browser hears are kept and marked by AI; no sound is recorded.",
    ] : []),
    exam.can_retake ? "This is a new attempt. Once you start it, only this one counts, and your earlier marks no longer do." : "You get one attempt.",
  ]
}

export default function ExamStartPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [exam, setExam] = useState<StudentExamDetail | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)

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
      await api.post(`/exams/${id}/start`, { ...media.on, events: missing.map((d) => ({ id: `no_${d}`, kind: `no_${d}` })) })
      router.push(`/exam/${id}`)
    } catch (err) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      toast.error(errorText(err, "Could not start the exam. Check your internet and try again."))
      setStarting(false)
      load()
    }
  }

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

      <GlassCard className="space-y-4 text-sm text-foreground">
        {exam.instructions && <RichText text={exam.instructions} />}
        <ul className="list-disc space-y-1.5 pl-5">{rules(exam).map((r) => <li key={r}>{r}</li>)}</ul>
      </GlassCard>

      {devices.length > 0 && exam.state !== "missed" && (
        <GlassCard className="space-y-4">
          <div>
            <h2 className="font-semibold text-foreground">Your {devices.map((d) => DEVICE[d].name).join(" and ")} must stay on</h2>
            <p className="text-sm text-muted-foreground">Nothing is recorded or sent. {devices.includes("camera") && "Only you see the picture. "}The exam only notes if it stops.</p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {media.on.camera && <video ref={media.preview} autoPlay muted playsInline aria-label="Your camera" className="aspect-[4/3] w-40 -scale-x-100 rounded-lg border border-border bg-secondary object-cover" />}
            <ul className="space-y-2 text-sm text-foreground">
              {devices.map((d) => {
                const { name, Icon } = DEVICE[d]
                return (
                  <li key={d} className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-muted-foreground" /><span className="capitalize">{name}</span>
                    {media.on[d] ? <span className="flex items-center gap-1 text-success"><CheckCircle2 className="h-4 w-4" />On</span>
                      : <span className="flex items-center gap-1 text-muted-foreground"><XCircle className="h-4 w-4" />Off</span>}
                  </li>
                )
              })}
            </ul>
            {missing.length > 0 && (
              <Button type="button" variant="outline" className="border-border sm:ml-auto" disabled={media.asking} onClick={media.ask}>
                {media.asking && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Turn on
              </Button>
            )}
          </div>
          {media.refused && missing.length > 0 && (
            <p className="text-sm text-warning">
              The browser didn&apos;t give access to your {missing.map((d) => DEVICE[d].name).join(" and ")}. Allow it using the icon next to the web address, then press Turn on again.
              {!blocked && " You can also start without it; that will be noted."}
            </p>
          )}
        </GlassCard>
      )}

      <div className="flex flex-col items-center gap-2">
        {exam.state === "missed" ? <p className="text-sm text-muted-foreground">This exam has closed, and you didn&apos;t take it.</p>
          : exam.state === "upcoming" ? <p className="text-sm text-muted-foreground">You can start at {formatWhen(exam.starts_at)}. This page will open by itself.</p>
          : (
            <>
              <Button size="lg" className="w-full sm:w-72" disabled={starting || blocked} onClick={start}>
                {starting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {resuming ? "Continue exam" : missing.length ? `Start without ${missing.map((d) => DEVICE[d].name).join(" and ")}` : exam.can_retake ? "Start again" : "Start exam"}
              </Button>
              {noSpeech ? <p className="max-w-md text-center text-sm text-warning">This exam has spoken answers, and this browser can&apos;t turn speech into text. Open the exam in Chrome or Edge on a computer.</p>
                : blocked && <p className="text-sm text-muted-foreground">Turn on your {missing.map((d) => DEVICE[d].name).join(" and ")} to start.</p>}
              {resuming && <p className="text-sm text-muted-foreground">You have started. The timer is running.</p>}
            </>
          )}
      </div>
    </div>
  )
}
