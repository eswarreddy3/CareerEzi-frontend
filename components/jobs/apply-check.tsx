"use client"

// "Did you apply?" — an Apply click only opens the employer's page, so when the
// student comes back to this tab we ask what happened (Naukri-style):
//   Yes, I applied → confirmed · Not yet → asked again tomorrow · Not interested → removed.
// Employer emails that reach us through the student's Gmail filter confirm
// applications on their own (backend app/services/job_email.py), so those are
// never asked about.
//
// The pending click lives in sessionStorage (`careerezi-apply-check`) — it must
// survive the page re-rendering while the student is on the other tab, and it
// is per-tab on purpose.

import { useCallback, useEffect, useState } from "react"
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { apiError } from "@/lib/career-profile"
import { confirmApplication, type ConfirmAnswer, type JobApplication } from "@/lib/jobs"

const KEY = "careerezi-apply-check"
// Coming back sooner than this was a mis-click or a tab flick, not an application.
const MIN_AWAY_MS = 8_000

interface Pending { id: number; title: string; company: string; at: number }

export function markApplyOpened(app: Pick<JobApplication, "id" | "title" | "company" | "confirmed">) {
  if (app.confirmed) return
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ id: app.id, title: app.title, company: app.company, at: Date.now() }))
  } catch { /* storage blocked — the tracker still asks */ }
}

export function clearApplyOpened() {
  try { sessionStorage.removeItem(KEY) } catch { /* ignore */ }
}

function takePending(): Pending | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Pending
    if (Date.now() - p.at < MIN_AWAY_MS) return null
    sessionStorage.removeItem(KEY)
    return Date.now() - p.at > 12 * 3600_000 ? null : p      // stale tab — the tracker asks instead
  } catch {
    return null
  }
}

/** Answer buttons, shared by the dialog and the tracker rows. */
export function ConfirmButtons({ appId, onDone, size = "default", compact = false }: {
  appId: number
  onDone: (answer: ConfirmAnswer, result: { removed: boolean; application: JobApplication | null }) => void
  size?: "default" | "sm"
  compact?: boolean
}) {
  const [busy, setBusy] = useState<ConfirmAnswer | null>(null)
  const answer = async (a: ConfirmAnswer) => {
    setBusy(a)
    try {
      onDone(a, await confirmApplication(appId, a))
    } catch (err) {
      toast.error(apiError(err, "Couldn't save your answer"))
    } finally {
      setBusy(null)
    }
  }
  const icon = (a: ConfirmAnswer, I: typeof CheckCircle2) =>
    busy === a ? <Loader2 className="h-4 w-4 animate-spin" /> : <I className="h-4 w-4" />
  return (
    <div className={compact ? "flex flex-wrap gap-1.5" : "flex flex-col sm:flex-row gap-2"}>
      <Button size={size} className="gap-1.5" disabled={!!busy} onClick={() => answer("yes")}>
        {icon("yes", CheckCircle2)} Yes, I applied
      </Button>
      <Button size={size} variant="outline" className="gap-1.5" disabled={!!busy} onClick={() => answer("not_yet")}>
        {icon("not_yet", Clock)} Not yet
      </Button>
      <Button size={size} variant="ghost" className="gap-1.5 text-soft-foreground" disabled={!!busy} onClick={() => answer("no")}>
        {icon("no", XCircle)} Not interested
      </Button>
    </div>
  )
}

export function answerToast(answer: ConfirmAnswer, company: string) {
  if (answer === "yes") toast.success(`Marked as applied at ${company}`, { description: "We'll remind you to update it if you don't hear back." })
  else if (answer === "not_yet") toast(`We'll ask about ${company} again tomorrow`)
  else toast(`Removed ${company} from your applications`)
}

/** Mount once on a page with Apply buttons. Opens when the student returns to the tab. */
export function ApplyCheckDialog({ onAnswered }: {
  onAnswered: (id: number, removed: boolean, application: JobApplication | null) => void
}) {
  const [pending, setPending] = useState<Pending | null>(null)

  const check = useCallback(() => {
    if (document.visibilityState !== "visible") return
    const p = takePending()
    if (p) setPending(p)
  }, [])

  useEffect(() => {
    window.addEventListener("focus", check)
    document.addEventListener("visibilitychange", check)
    return () => {
      window.removeEventListener("focus", check)
      document.removeEventListener("visibilitychange", check)
    }
  }, [check])

  return (
    <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Did you apply?</DialogTitle>
          <DialogDescription>
            {pending && <>You opened <span className="text-foreground font-medium">{pending.title}</span> at{" "}
              <span className="text-foreground font-medium">{pending.company}</span>.</>}
          </DialogDescription>
        </DialogHeader>
        {pending && (
          <ConfirmButtons appId={pending.id} onDone={(a, r) => {
            answerToast(a, pending.company)
            onAnswered(pending.id, r.removed, r.application)
            setPending(null)
          }} />
        )}
        <p className="text-xs text-muted-foreground">
          Connected your Gmail? Then the employer&apos;s confirmation email confirms it for you.
        </p>
      </DialogContent>
    </Dialog>
  )
}
