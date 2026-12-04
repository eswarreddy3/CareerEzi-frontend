"use client"

import { motion } from "framer-motion"
import {
  ArrowLeft, Camera, CheckCircle2, Lightbulb, MessageSquare, Target, TrendingUp,
} from "lucide-react"

import { GlassCard } from "@/components/glass-card"
import { SaarthiOrb } from "@/components/saarthi/orb"
import { ReadinessRing, bandTone } from "@/components/saarthi/readiness-ring"
import { Button } from "@/components/ui/button"
import type { InterviewReport, InterviewSession } from "@/lib/ai"
import { cn } from "@/lib/utils"

const VERDICT = (s: number) =>
  s >= 80 ? "Would clear this round"
  : s >= 60 ? "Borderline — could go either way"
  : s >= 40 ? "Not yet, but the gaps are specific"
  : "Needs more preparation first"

export function InterviewReportView({
  report, session, onClose,
}: {
  report: InterviewReport
  session: InterviewSession | null
  onClose: () => void
}) {
  // The communication round reports its own five dimensions.
  const dims = report.dimensions?.length
    ? report.dimensions.map((d) => ({ label: d.label, value: d.score }))
    : [
        { label: "Communication", value: report.communication },
        { label: "Technical depth", value: report.technical_depth },
        { label: "Structure", value: report.structure },
        { label: "Confidence", value: report.confidence },
      ]
  const m = report.measured ?? {}
  const facts = [
    m.answered != null && `${m.answered} answered`,
    m.total_words != null && `${m.total_words} words`,
    m.avg_wpm != null && `~${m.avg_wpm} words/min`,
    m.long_pauses != null && `${m.long_pauses} long pauses`,
    m.read_accuracy != null && `reading ${m.read_accuracy}%`,
    m.repeat_accuracy != null && `repeat ${m.repeat_accuracy}%`,
    m.filler_words != null && `${m.filler_words} filler words`,
    m.contributions != null && `${m.contributions} contributions`,
    m.share_pct != null && `${m.share_pct}% of the talking`,
    m.initiated != null && (m.initiated ? "you opened" : "didn't open"),
    m.summarised != null && (m.summarised ? "you summarised" : "no summary"),
  ].filter(Boolean) as string[]
  const isGD = session?.round_type === "group_discussion"

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Button variant="ghost" size="sm" onClick={onClose}>
        <ArrowLeft className="mr-1.5 h-4 w-4" />Back to interviews
      </Button>

      {/* Verdict */}
      <GlassCard className="p-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <ReadinessRing score={report.overall_score} size={150}>
            <div className="grid place-items-center text-center">
              <span className={cn("font-mono text-3xl font-bold tabular-nums",
                                  bandTone(report.overall_score))}>
                {report.overall_score}
              </span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                out of 100
              </span>
            </div>
          </ReadinessRing>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex items-center justify-center gap-2 sm:justify-start">
              <SaarthiOrb mood={report.overall_score >= 60 ? "celebrating" : "concerned"}
                          size={34} gaze={false} />
              <span className={cn("chip", report.overall_score >= 60 ? "chip-success" : "chip-warning")}>
                {VERDICT(report.overall_score)}
              </span>
            </div>
            <h1 className="mt-2 font-serif text-xl font-bold">
              {session?.track_label} · {session?.round_label}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{report.summary}</p>
            {!!facts.length && (
              <p className="mt-2 font-mono text-[11px] text-muted-foreground">{facts.join(" · ")}</p>
            )}
            {m.avg_wpm != null && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Measured by your browser&apos;s speech recognition — a guide, not an exact score.
                A comfortable pace is about 120–160 words a minute.
              </p>
            )}
          </div>
        </div>

        <div className={cn("mt-6 grid grid-cols-2 gap-4", dims.length > 4 ? "sm:grid-cols-5" : "sm:grid-cols-4")}>
          {dims.map((d, i) => (
            <div key={d.label}>
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-muted-foreground">{d.label}</span>
                <span className="font-mono text-xs font-semibold tabular-nums">{d.value}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border">
                <motion.div
                  className={cn("h-full rounded-full",
                    d.value >= 70 ? "bg-success" : d.value >= 45 ? "bg-primary" : "bg-warning")}
                  initial={{ width: 0 }} animate={{ width: `${d.value}%` }}
                  transition={{ duration: 0.7, delay: i * 0.08 }}
                />
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-2">
        <GlassCard className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-success">
            <CheckCircle2 className="h-4 w-4" />What worked
          </h2>
          <ul className="mt-3 space-y-2">
            {report.strengths.map((s, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-success" />{s}
              </li>
            ))}
            {!report.strengths.length && (
              <li className="text-sm text-muted-foreground">Nothing stood out this time.</li>
            )}
          </ul>
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-warning">
            <Target className="h-4 w-4" />Fix before the next one
          </h2>
          <ul className="mt-3 space-y-2">
            {report.improvements.map((s, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-warning" />{s}
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      {report.presence && <PresenceCard p={report.presence} />}

      {!!report.per_question?.length && (
        <GlassCard className="p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <MessageSquare className="h-4 w-4 text-primary" />
            {isGD ? "Contribution by contribution" : session?.round_type === "communication" ? "Task by task" : "Question by question"}
          </h2>
          <div className="mt-3 divide-y divide-border/60">
            {report.per_question.map((q) => (
              <div key={q.turn} className="flex items-start gap-3 py-2.5">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {session?.round_type === "communication" ? "T" : isGD ? "C" : "Q"}{q.turn}
                </span>
                <span className="min-w-0 flex-1 text-sm">{q.note}</span>
                <span className={cn("shrink-0 font-mono text-xs font-semibold tabular-nums",
                                    bandTone(q.score))}>
                  {q.score}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {!!report.next_steps?.length && (
        <GlassCard className="p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <Lightbulb className="h-4 w-4 text-coding" />Do this week
          </h2>
          <ol className="mt-3 space-y-2">
            {report.next_steps.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-sm">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-coding/15 font-mono text-[11px] text-coding">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </GlassCard>
      )}

      <div className="flex justify-center gap-2 pb-6">
        <Button onClick={onClose}>
          <TrendingUp className="mr-1.5 h-4 w-4" />Practise again
        </Button>
      </div>
    </div>
  )
}


/** On-device camera numbers — shown as-is, never scored by the model. */
function PresenceCard({ p }: { p: NonNullable<InterviewReport["presence"]> }) {
  const rows = [
    { label: "In frame", value: p.face_pct, good: 90, tip: "Sit so your head and shoulders stay in the frame." },
    { label: "Facing the screen", value: p.looking_pct, good: 70, tip: "Look at the camera when you make a point — it reads as eye contact." },
    { label: "Centred", value: p.centered_pct, good: 75, tip: "Put the camera at eye level and sit centred." },
  ]
  const tips = rows.filter((r) => r.value < r.good).map((r) => r.tip)
  if (p.low_light_pct >= 25) tips.push("Your face was often in shadow — face a window or lamp.")
  if (p.multi_face_pct >= 10) tips.push("Someone else was in frame at times — find a quiet, private spot.")
  if (p.tab_switches > 0) tips.push(`You left the interview tab ${p.tab_switches} time${p.tab_switches > 1 ? "s" : ""} — in a real call, stay on screen.`)
  return (
    <GlassCard className="p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Camera className="h-4 w-4 text-coding" />On camera
        <span className="ml-auto text-[11px] font-normal text-muted-foreground">
          measured on your device · {Math.round(p.seconds / 60)} min
        </span>
      </h2>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {rows.map((r) => (
          <div key={r.label} className="rounded-xl border border-border p-3 text-center">
            <p className={cn("font-mono text-xl font-bold tabular-nums",
                             r.value >= r.good ? "text-success" : r.value >= r.good - 25 ? "text-primary" : "text-warning")}>
              {r.value}%
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{r.label}</p>
          </div>
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {(tips.length ? tips : ["Good camera presence — keep it the same in the real interview."]).map((t) => (
          <li key={t} className="flex gap-2 text-sm">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-coding" />{t}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10px] text-muted-foreground">
        No video or image ever left your device — only these percentages were saved.
      </p>
    </GlassCard>
  )
}
