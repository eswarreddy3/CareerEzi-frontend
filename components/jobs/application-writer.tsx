"use client"

// AI Job Assist writer — cover letter / referral ask / recruiter email for one
// job, drafted from the student's FINALIZED resume (backend job_ai.write_message).
// The model must not invent facts; gaps come back as [placeholders].

import { useState } from "react"
import { Check, Copy, Loader2, PenLine, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { apiError } from "@/lib/career-profile"
import { MESSAGE_KINDS, writeMessage, type AssistQuota, type MessageKind } from "@/lib/jobs"
import { cn } from "@/lib/utils"

export function ApplicationWriter({ jobId, quota: initialQuota }: { jobId: string; quota?: AssistQuota }) {
  const [kind, setKind] = useState<MessageKind>("cover_letter")
  const [drafts, setDrafts] = useState<Partial<Record<MessageKind, { text: string; note: string }>>>({})
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [quota, setQuota] = useState<AssistQuota | undefined>(initialQuota)

  const draft = drafts[kind]
  const outOfQuota = !!quota?.limit && quota.remaining === 0

  const generate = async () => {
    setBusy(true)
    try {
      const r = await writeMessage(jobId, kind)
      setDrafts((d) => ({ ...d, [kind]: { text: r.text, note: r.note } }))
      setQuota(r.quota)
    } catch (err) {
      // AI errors carry a machine code in `error` and the readable text in `message`.
      toast.error((err as any)?.response?.data?.message || apiError(err, "Couldn't write that right now"))
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    if (!draft) return
    try {
      await navigator.clipboard.writeText(draft.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Couldn't copy — select the text and copy it instead")
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-coding/25 bg-coding/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-coding" /> Write with AI
        </div>
        {quota?.limit ? (
          <span className="text-[11px] text-muted-foreground tabular-nums">{quota.remaining ?? 0}/{quota.limit} left today</span>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {MESSAGE_KINDS.map((k) => (
          <button key={k.value} type="button" title={k.hint} onClick={() => setKind(k.value)}
            className={cn(
              "px-2.5 py-1 rounded-lg text-xs font-medium border transition-all",
              kind === k.value ? "bg-coding/15 border-coding/40 text-coding"
                               : "border-border text-muted-foreground hover:text-foreground",
            )}>
            {k.label}
          </button>
        ))}
      </div>

      {draft ? (
        <>
          <Textarea value={draft.text} rows={8} className="bg-background/60 text-sm"
            onChange={(e) => setDrafts((d) => ({ ...d, [kind]: { ...draft, text: e.target.value } }))} />
          {draft.note && <p className="text-[11px] text-muted-foreground">{draft.note}</p>}
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" onClick={copy}>
              {copied ? <Check className="h-4 w-4 mr-1.5" /> : <Copy className="h-4 w-4 mr-1.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button size="sm" variant="ghost" className="flex-1" onClick={generate} disabled={busy || outOfQuota}>
              {busy ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <PenLine className="h-4 w-4 mr-1.5" />}
              Rewrite
            </Button>
          </div>
        </>
      ) : (
        <Button size="sm" variant="outline" className="w-full" onClick={generate} disabled={busy || outOfQuota}>
          {busy ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <PenLine className="h-4 w-4 mr-1.5" />}
          {outOfQuota ? "Daily limit reached — back tomorrow" : `Draft a ${MESSAGE_KINDS.find((k) => k.value === kind)?.label.toLowerCase()}`}
        </Button>
      )}
      <p className="text-[11px] text-muted-foreground">
        Written only from your final resume — fill in any [placeholders] and check every line before sending.
      </p>
    </div>
  )
}
