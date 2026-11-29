"use client"

// Review of an AI tailor plan (backend resume_ai.tailor — one AI request for the
// whole resume). Every change is shown before → after and can be turned off or
// edited; the score re-runs live (rules, free) on the resume as it would be.
// "Apply" hands ONE change to the builder, so a single Undo reverts all of it.
// Missing job keywords are never added unless the student ticks "I have this".

import { useEffect, useMemo, useRef, useState } from "react"
import { AlertTriangle, ArrowRight, CopyPlus, FilePen, Loader2, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { runAtsCheck, type AtsReport, type TailorPlan } from "@/lib/resume-ats"
import {
  applyTailor, countChanges, defaultChoices, entryKey, placeholders, type TailorChoices,
} from "@/lib/resume-tailor"
import type { CareerProfile } from "@/lib/career-profile"
import type { ResumeData, ResumeDoc, TemplateId } from "@/lib/resume"
import { cn } from "@/lib/utils"

export type ApplyTarget = "copy" | "this"

interface Props {
  plan: TailorPlan | null
  doc: ResumeDoc
  profile: CareerProfile
  template: TemplateId
  /** the resume as it is now, scored the same way */
  before: AtsReport | null
  buildData: (doc: ResumeDoc) => ResumeData
  canCopy: boolean
  onApply: (next: (doc: ResumeDoc) => ResumeDoc, target: ApplyTarget, copyName: string, changes: number) => void
  onClose: () => void
}

const scoreOf = (r: AtsReport | null) => (r ? (r.match ? r.match.percent : r.score) : null)

export function TailorReview({ plan, doc, profile, template, before, buildData, canCopy, onApply, onClose }: Props) {
  const [c, setC] = useState<TailorChoices | null>(null)
  const [after, setAfter] = useState<AtsReport | null>(null)
  const [scoring, setScoring] = useState(false)
  const jobName = plan?.job_meta ? `${plan.job_meta.company} – ${plan.job_meta.title}` : plan?.job?.role || ""
  const [target, setTarget] = useState<ApplyTarget>("this")
  const [copyName, setCopyName] = useState("")
  const seq = useRef(0)

  useEffect(() => {
    if (!plan) return
    setC(defaultChoices(plan))
    setAfter(null)
    setTarget(plan.job && canCopy ? "copy" : "this")
    setCopyName((plan.job_meta ? `${plan.job_meta.company} – ${plan.job_meta.title}` : plan.job?.role || "Tailored resume").slice(0, 60))
  }, [plan, canCopy])

  const nextDoc = useMemo(() => (plan && c ? applyTailor(doc, profile, plan, c) : null), [plan, c, doc, profile])

  // Live score of the resume as it would be — rules only, no AI.
  useEffect(() => {
    if (!nextDoc || !plan) return
    const n = ++seq.current
    setScoring(true)
    const t = setTimeout(() => {
      runAtsCheck(buildData(nextDoc), template, { jobAnalysis: plan.job })
        .then((r) => n === seq.current && setAfter(r))
        .catch(() => {})
        .finally(() => n === seq.current && setScoring(false))
    }, 500)
    return () => clearTimeout(t)
  }, [nextDoc, plan, template, buildData])

  if (!plan || !c) return null
  const set = (fn: (x: TailorChoices) => TailorChoices) => setC((x) => (x ? fn(x) : x))
  const changes = countChanges(plan, c)
  const gaps = [
    ...(c.summary.use ? placeholders(c.summary.text) : []),
    ...plan.entries.flatMap((e) => (c.entries[entryKey(e.section, e.id)]?.use ? placeholders(c.entries[entryKey(e.section, e.id)].text) : [])),
  ]
  const b = scoreOf(before), a = scoreOf(after)
  const titleOf = (section: string, id: string) => {
    const rows = section === "projects" ? profile.projects : profile.experience
    const p = rows.find((x) => String(x.id) === id) as { title?: string; role?: string; company?: string } | undefined
    const extra = (doc.extras[section as "projects"] ?? []).find((x) => x.id === id) as { title?: string; role?: string } | undefined
    const it = p ?? extra
    return it ? (it.title ?? `${it.role} — ${(it as { company?: string }).company ?? ""}`) : "Entry"
  }

  return (
    <Dialog open={!!plan} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl max-h-[92vh] flex flex-col gap-0 p-0">
        <DialogHeader className="flex-shrink-0 border-b border-border p-5 pb-4">
          <DialogTitle className="flex items-center gap-2 pr-6">
            <Sparkles className="h-4 w-4 text-primary" />
            {plan.job ? <>Tailored for {jobName}</> : "AI improvements for your resume"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Review each change. Untick anything you don&apos;t want, and edit the text freely. Nothing is saved until you apply.
          </DialogDescription>
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-secondary/40 px-4 py-2.5">
            <span className="text-xs text-muted-foreground">{plan.job ? "Job match" : "Resume score"}</span>
            <span className="text-lg font-bold font-serif tabular-nums text-muted-foreground">{b ?? "–"}{plan.job ? "%" : ""}</span>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <span className={cn("text-lg font-bold font-serif tabular-nums", a != null && b != null && a > b ? "text-success" : "text-foreground")}>
              {a ?? "…"}{plan.job ? "%" : ""}
            </span>
            {scoring && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
            {plan.match_error && <span className="text-[11px] text-warning">{plan.match_error.message} Improved in general instead.</span>}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {plan.summary && (
            <Section title="Professional summary" checked={c.summary.use}
              onCheck={(v) => set((x) => ({ ...x, summary: { ...x.summary, use: v } }))}>
              {plan.summary.before && <Before text={plan.summary.before} />}
              <Textarea value={c.summary.text} rows={3} disabled={!c.summary.use} aria-label="New summary"
                onChange={(e) => set((x) => ({ ...x, summary: { ...x.summary, text: e.target.value } }))}
                className="bg-secondary/40 border-border text-xs" />
            </Section>
          )}

          {plan.entries.map((e) => {
            const k = entryKey(e.section, e.id)
            const ch = c.entries[k]
            const pick = (version: "concise" | "detailed") =>
              set((x) => ({ ...x, entries: { ...x.entries, [k]: { ...ch, version, text: e[version].join("\n") } } }))
            return (
              <Section key={k} title={e.title} checked={ch.use}
                onCheck={(v) => set((x) => ({ ...x, entries: { ...x.entries, [k]: { ...ch, use: v } } }))}
                right={e.detailed.join("\n") !== e.concise.join("\n") && (
                  <div className="flex rounded-lg border border-border p-0.5 text-[11px]" role="group" aria-label="Version">
                    {(["concise", "detailed"] as const).map((v) => (
                      <button key={v} type="button" onClick={() => pick(v)} disabled={!ch.use}
                        className={cn("rounded-md px-2 py-0.5 capitalize", ch.version === v ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground")}>
                        {v}
                      </button>
                    ))}
                  </div>
                )}>
                {e.before && <Before text={e.before} />}
                <Textarea value={ch.text} rows={Math.max(3, ch.text.split("\n").length + 1)} disabled={!ch.use}
                  aria-label={`New bullets for ${e.title}`}
                  onChange={(ev) => set((x) => ({ ...x, entries: { ...x.entries, [k]: { ...ch, text: ev.target.value } } }))}
                  className="bg-secondary/40 border-border text-xs leading-relaxed" />
                <p className="text-[10px] text-muted-foreground">One bullet per line.
                  {e.keywords_used.length > 0 && <> Job keywords used: {e.keywords_used.join(", ")}.</>}</p>
              </Section>
            )
          })}

          {(plan.skills_first.length > 0 || plan.order.projects.length + plan.order.experience.length > 1) && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-foreground">Order</p>
              {plan.skills_first.length > 0 && (
                <Toggle checked={c.skillsFirst} onCheck={(v) => set((x) => ({ ...x, skillsFirst: v }))}
                  label="Put the most relevant skills first" detail={plan.skills_first.join(", ")} />
              )}
              {plan.order.projects.length + plan.order.experience.length > 1 && (
                <Toggle checked={c.reorder} onCheck={(v) => set((x) => ({ ...x, reorder: v }))}
                  label="Put the most relevant projects and experience first"
                  detail={[...plan.order.projects.map((id) => titleOf("projects", id)), ...plan.order.experience.map((id) => titleOf("experience", id))].join(" → ")} />
              )}
            </div>
          )}

          {plan.less_relevant.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-foreground">Less relevant for this job</p>
              <p className="text-[11px] text-muted-foreground">Leaving them off keeps the resume to one page. Your Career Profile keeps them.</p>
              {plan.less_relevant.map((h) => (
                <Toggle key={entryKey(h.section, h.id)} checked={!!c.hide[entryKey(h.section, h.id)]}
                  onCheck={(v) => set((x) => ({ ...x, hide: { ...x.hide, [entryKey(h.section, h.id)]: v } }))}
                  label={`Leave off: ${titleOf(h.section, h.id)}`} />
              ))}
            </div>
          )}

          {plan.missing_skills.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-foreground">The job asks for these. Do you have them?</p>
              <p className="text-[11px] text-muted-foreground">Tick only skills you really have. Interviews will test them. Ticked skills go on this resume only.</p>
              <div className="flex flex-wrap gap-2">
                {plan.missing_skills.map((m) => (
                  <label key={m.keyword} className={cn("inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-xs",
                    c.addSkills[m.keyword] ? "border-primary/50 bg-primary/10 text-foreground" : "border-dashed border-border text-soft-foreground")}>
                    <Checkbox checked={!!c.addSkills[m.keyword]} className="h-3.5 w-3.5"
                      onCheckedChange={(v) => set((x) => ({ ...x, addSkills: { ...x.addSkills, [m.keyword]: v === true } }))} />
                    {m.keyword}{m.must && <span className="text-[10px] text-warning">required</span>}
                  </label>
                ))}
              </div>
            </div>
          )}

          {plan.note && <p className="text-[11px] text-muted-foreground">{plan.note}</p>}
          {plan.entries.length === 0 && !plan.summary && (
            <p className="text-sm text-muted-foreground">No rewrites this time. Add more detail to your project descriptions in your Career Profile and try again.</p>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-border p-4 space-y-3">
          {gaps.length > 0 && (
            <p className="flex items-start gap-1.5 text-[11px] text-warning">
              <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 mt-px" />
              Fill in {gaps.length} placeholder{gaps.length > 1 ? "s" : ""} like {gaps[0]} with real numbers, or remove {gaps.length > 1 ? "them" : "it"}.
            </p>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 space-y-1.5 text-xs">
              {canCopy && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="tailor-target" checked={target === "copy"} onChange={() => setTarget("copy")} className="accent-[var(--primary)]" />
                  <CopyPlus className="h-3.5 w-3.5 text-muted-foreground" /> Save as a new resume:
                  <input value={copyName} onChange={(e) => setCopyName(e.target.value)} maxLength={60} aria-label="New resume name"
                    onFocus={() => setTarget("copy")}
                    className="min-w-0 flex-1 rounded-md border border-border bg-secondary/40 px-2 py-1 text-xs text-foreground" />
                </label>
              )}
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="tailor-target" checked={target === "this" || !canCopy} onChange={() => setTarget("this")} className="accent-[var(--primary)]" />
                <FilePen className="h-3.5 w-3.5 text-muted-foreground" /> Change &ldquo;{doc.name}&rdquo;
              </label>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button disabled={!changes} className="bg-primary text-primary-foreground hover:brightness-110"
                onClick={() => onApply((d) => applyTailor(d, profile, plan, c), canCopy ? target : "this", copyName.trim() || "Tailored resume", changes)}>
                Apply {changes} change{changes === 1 ? "" : "s"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Section({ title, checked, onCheck, right, children }: {
  title: string; checked: boolean; onCheck: (v: boolean) => void; right?: React.ReactNode; children: React.ReactNode
}) {
  return (
    <section className={cn("space-y-2 rounded-xl border p-3 transition-opacity", checked ? "border-primary/30" : "border-border opacity-60")}>
      <div className="flex items-center gap-2">
        <Checkbox checked={checked} onCheckedChange={(v) => onCheck(v === true)} aria-label={`Use the change to ${title}`} />
        <p className="flex-1 min-w-0 truncate text-sm font-medium text-foreground">{title}</p>
        {right}
      </div>
      {children}
    </section>
  )
}

function Before({ text }: { text: string }) {
  return (
    <details className="text-[11px] text-muted-foreground">
      <summary className="cursor-pointer select-none hover:text-foreground">Before</summary>
      <p className="mt-1 whitespace-pre-line rounded-lg bg-secondary/30 p-2">{text}</p>
    </details>
  )
}

function Toggle({ checked, onCheck, label, detail }: { checked: boolean; onCheck: (v: boolean) => void; label: string; detail?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-xs">
      <Checkbox checked={checked} onCheckedChange={(v) => onCheck(v === true)} className="mt-0.5" />
      <span className="min-w-0">
        <span className="text-foreground">{label}</span>
        {detail && <span className="block text-[11px] text-muted-foreground truncate">{detail}</span>}
      </span>
    </label>
  )
}
