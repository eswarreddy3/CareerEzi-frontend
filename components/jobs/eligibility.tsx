"use client"

// Eligibility chip (job cards) + reason list (match dialog). The verdict comes
// from backend rules (app/services/job_eligibility.py): HARD reasons are the
// college's own rules and block Apply; the rest is what the AI read in the job
// description and is only a hint.

import { AlertTriangle, CheckCircle2, HelpCircle, Info, ShieldCheck, ShieldX, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Eligibility, EligibilityStatus } from "@/lib/jobs"

const META: Record<Exclude<EligibilityStatus, null>, { label: string; chip: string; icon: typeof ShieldCheck; title: string }> = {
  eligible:            { label: "Eligible",          chip: "chip chip-success", icon: ShieldCheck,
                         title: "You meet every eligibility rule on this job" },
  not_eligible:        { label: "Not eligible",      chip: "chip chip-danger",  icon: ShieldX,
                         title: "You don't meet this job's eligibility rules" },
  likely_not_eligible: { label: "Likely ineligible", chip: "chip chip-warning", icon: AlertTriangle,
                         title: "The job description asks for something you may not have — check before applying" },
  check:               { label: "Check eligibility", chip: "chip",              icon: HelpCircle,
                         title: "Some requirements couldn't be checked against your record" },
}

export function EligibilityBadge({ eligibility, className }: { eligibility?: Eligibility | null; className?: string }) {
  const status = eligibility?.status
  if (!status) return null
  const m = META[status]
  const Icon = m.icon
  const firstProblem = eligibility.reasons.find((r) => r.kind === "fail" || r.kind === "unknown")
  return (
    <span className={cn(m.chip, "inline-flex items-center gap-1", className)}
      title={firstProblem ? `${m.title}: ${firstProblem.message}` : m.title}>
      <Icon className="h-3 w-3" />{m.label}
    </span>
  )
}

const REASON_ICON = {
  pass: { icon: CheckCircle2, tone: "text-success" },
  fail: { icon: XCircle, tone: "text-danger" },
  unknown: { icon: HelpCircle, tone: "text-warning" },
  info: { icon: Info, tone: "text-muted-foreground" },
} as const

export function EligibilityPanel({ eligibility }: { eligibility?: Eligibility | null }) {
  if (!eligibility?.status) return null
  const m = META[eligibility.status]
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-foreground">Eligibility</div>
        <EligibilityBadge eligibility={eligibility} />
      </div>
      {eligibility.reasons.length > 0 ? (
        <ul className="space-y-1">
          {eligibility.reasons.map((r, i) => {
            const ic = REASON_ICON[r.kind]
            const Icon = ic.icon
            return (
              <li key={i} className="text-xs text-muted-foreground flex gap-1.5">
                <Icon className={cn("h-3.5 w-3.5 flex-shrink-0 mt-0.5", ic.tone)} />
                <span>
                  {r.message}
                  {r.hard && r.kind !== "pass" && <span className="text-foreground"> · college rule</span>}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">{m.title}.</p>
      )}
      {eligibility.source !== "college" && eligibility.reasons.some((r) => !r.hard) && (
        <p className="text-[11px] text-muted-foreground">
          Non-college checks are read from the job description by AI — confirm on the company&apos;s page.
        </p>
      )}
    </div>
  )
}
