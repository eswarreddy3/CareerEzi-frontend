"use client"

// Connect Gmail — students keep applying with their own email and set ONE Gmail
// filter that forwards job emails ("thank you for applying", "interview",
// "assessment"…) to their CareerEzi job email. Gmail picks the emails, so we
// never see the rest of their mail and need no Google API access. Those emails
// confirm applications and move their status automatically and show up in the
// Job inbox tab (backend app/services/job_email.py).
//
// Setup is once, on a computer (the Gmail app can't create filters):
//   1. Settings → Forwarding → Add a forwarding address → the job email.
//      Gmail emails it a confirmation; the backend confirms it automatically
//      (if that fails we show Gmail's code here to type in).
//   2. Create a filter with `filter_query` → "Forward it to" the job email.
// Status: none → code → verified → connected (first forwarded email arrived).

import { useEffect, useState } from "react"
import { CheckCircle2, ChevronDown, Copy, ExternalLink, Laptop, Mail, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { apiError } from "@/lib/career-profile"
import { fetchJobEmail, regenerateJobEmail, type JobEmail } from "@/lib/jobs"
import { cn } from "@/lib/utils"

const GMAIL_FORWARDING = "https://mail.google.com/mail/u/0/#settings/fwdandpop"
const GMAIL_FILTERS = "https://mail.google.com/mail/u/0/#settings/filters"

// One fetch shared by every card on the page; refetched when the student comes
// back from Gmail so the status moves on its own.
let cache: Promise<JobEmail | null> | null = null
let loadedAt = 0
const listeners = new Set<(e: JobEmail | null) => void>()

function load(force = false) {
  if (!cache || force) {
    loadedAt = Date.now()
    cache = fetchJobEmail().catch(() => null)
    cache.then((e) => listeners.forEach((l) => l(e)))
  }
  return cache
}

export function useJobEmail() {
  const [email, setEmail] = useState<JobEmail | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    load().then((e) => live && setEmail(e))
    const on = (e: JobEmail | null) => live && setEmail(e)
    listeners.add(on)
    const refresh = () => {
      if (document.visibilityState === "visible" && Date.now() - loadedAt > 10_000) load(true)
    }
    window.addEventListener("focus", refresh)
    return () => { live = false; listeners.delete(on); window.removeEventListener("focus", refresh) }
  }, [])
  return email
}

function publish(e: JobEmail) {
  cache = Promise.resolve(e)
  loadedAt = Date.now()
  listeners.forEach((l) => l(e))
}

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  } catch {
    toast.error("Couldn't copy. Select it and copy it yourself.")
  }
}

function CopyField({ value, label, mono = true }: { value: string; label: string; mono?: boolean }) {
  return (
    <div className="flex items-stretch gap-2">
      <code className={cn("flex-1 min-w-0 rounded-lg border border-border bg-secondary/30 px-3 py-2 text-xs text-foreground break-all select-all",
        !mono && "font-sans")}>{value}</code>
      <Button size="sm" variant="outline" className="gap-1.5 h-auto flex-shrink-0" onClick={() => copy(value, label)}>
        <Copy className="h-3.5 w-3.5" /> Copy
      </Button>
    </div>
  )
}

function Step({ n, done, title, children }: { n: number; done?: boolean; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className={cn("mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold",
        done ? "bg-success/15 text-success" : "bg-primary/15 text-primary")}>
        {done ? <CheckCircle2 className="h-4 w-4" /> : n}
      </span>
      <div className="flex-1 min-w-0 space-y-2">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {children}
      </div>
    </li>
  )
}

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : ""

/** The Gmail setup guide + status. `compact` starts collapsed once Gmail is connected. */
export function GmailForwardingCard({ className, compact = false }: { className?: string; compact?: boolean }) {
  const email = useJobEmail()
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState<boolean | null>(null)
  if (!email?.enabled) return null

  const { status, code, address: gmail, last_forward_at } = email.gmail
  const connected = status === "connected"
  const verified = connected || status === "verified"
  const expanded = open ?? !(connected && compact)

  const regenerate = async () => {
    if (!confirm("Get a new job email? The current one stops working right away, and you'll have to set up Gmail forwarding again with the new address.")) return
    setBusy(true)
    try {
      publish(await regenerateJobEmail())
      toast.success("New job email ready. Set up Gmail forwarding again.")
    } catch (err) {
      toast.error(apiError(err, "Couldn't change it"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <GlassCard className={cn("space-y-4", className)}>
      <div className="flex items-start gap-3">
        <div className={cn("p-2.5 rounded-xl flex-shrink-0", connected ? "bg-success/10" : "bg-primary/10")}>
          {connected ? <CheckCircle2 className="h-5 w-5 text-success" /> : <Mail className="h-5 w-5 text-primary" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">
            {connected ? "Gmail connected" : "Track applications automatically with Gmail"}
          </p>
          <p className="text-xs text-soft-foreground mt-0.5">
            {connected
              ? <>Job emails from <span className="text-foreground">{gmail || email.forwards_to}</span> update your tracker on their own. Last one {when(last_forward_at)}.</>
              : <>Keep applying with your own email. Set up one Gmail filter (about 3 minutes, once) and employer emails confirm your applications and update their status: applied, online test, interview, offer.</>}
          </p>
        </div>
        <Button size="sm" variant="ghost" className="gap-1 flex-shrink-0" onClick={() => setOpen(!expanded)}>
          {connected ? "Setup" : expanded ? "Hide" : "Show steps"}
          <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
        </Button>
      </div>

      {expanded && (
        <>
          <p className="flex items-center gap-2 rounded-lg bg-secondary/30 px-3 py-2 text-xs text-soft-foreground">
            <Laptop className="h-4 w-4 flex-shrink-0" />
            Do this on a computer. The Gmail phone app can&apos;t create filters.
          </p>
          <ol className="space-y-5">
            <Step n={1} done={verified} title="Let Gmail forward to your CareerEzi job email">
              <p className="text-xs text-soft-foreground">
                In Gmail settings → <b>Forwarding and POP/IMAP</b> → <b>Add a forwarding address</b>, paste this, then Next → Proceed → OK.
                Don&apos;t turn on &ldquo;Forward a copy of incoming mail&rdquo;: the filter in step 2 sends only job emails.
              </p>
              <CopyField value={email.address} label="Job email" />
              <Button size="sm" variant="outline" className="gap-1.5" asChild>
                <a href={GMAIL_FORWARDING} target="_blank" rel="noopener noreferrer">Open Gmail forwarding settings <ExternalLink className="h-3.5 w-3.5" /></a>
              </Button>
              {status === "code" && code && (
                <div className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-foreground space-y-1">
                  <p>Gmail sent a confirmation code. In the same Gmail settings page, type it next to your job email and click <b>Verify</b>:</p>
                  <p className="font-mono text-base tracking-wider">{code}</p>
                </div>
              )}
              {status === "verified" && (
                <p className="text-xs text-success">Gmail can now forward to your job email.</p>
              )}
            </Step>
            <Step n={2} done={connected} title="Create the job-email filter">
              <p className="text-xs text-soft-foreground">
                Gmail settings → <b>Filters and Blocked Addresses</b> → <b>Create a new filter</b>. Paste this in <b>Has the words</b>, click
                <b> Create filter</b>, tick <b>Forward it to</b>, choose your job email, then <b>Create filter</b>.
              </p>
              <CopyField value={email.filter_query} label="Filter" />
              <Button size="sm" variant="outline" className="gap-1.5" asChild>
                <a href={GMAIL_FILTERS} target="_blank" rel="noopener noreferrer">Open Gmail filters <ExternalLink className="h-3.5 w-3.5" /></a>
              </Button>
              {!connected && verified && (
                <p className="text-xs text-soft-foreground">This turns green when the first job email comes through.</p>
              )}
            </Step>
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <span>Gmail shows a &ldquo;forwarding&rdquo; banner for about a week. That&apos;s normal. Only matching emails are forwarded.</span>
            <Button size="sm" variant="ghost" className="gap-1.5 h-7 text-xs" onClick={regenerate} disabled={busy}>
              <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} /> New address
            </Button>
          </div>
        </>
      )}
    </GlassCard>
  )
}
