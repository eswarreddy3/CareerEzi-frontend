"use client"

// Job inbox — employer emails that reached the student's CareerEzi job email,
// mostly through the Gmail filter they set up (GmailForwardingCard).
// Each is classified (application received / online test / interview / offer /
// not selected) and matched to an application by the backend; unmatched ones
// can be linked here. The employer's HTML is shown in a sandboxed iframe with
// scripts disabled — never inject it into the page.

import { useCallback, useEffect, useState } from "react"
import { ArrowRight, Inbox, Link2, MailWarning, ShieldAlert } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { GmailForwardingCard } from "@/components/jobs/job-email"
import { apiError } from "@/lib/career-profile"
import {
  INBOX_KIND_CHIP, fetchInbox, fetchInboxMessage, statusMeta, updateInboxMessage,
  type InboxMessage, type InboxPage, type JobApplication,
} from "@/lib/jobs"
import { cn } from "@/lib/utils"

const when = (iso: string) => {
  const d = new Date(iso)
  const today = new Date().toDateString() === d.toDateString()
  return today ? d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
               : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}

function LinkPicker({ msg, apps, onLinked }: {
  msg: InboxMessage; apps: JobApplication[]; onLinked: (m: InboxMessage) => void
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Select value={msg.application ? String(msg.application.id) : ""} disabled={busy}
      onValueChange={async (v) => {
        setBusy(true)
        try {
          const m = await updateInboxMessage(msg.id, { application_id: v === "none" ? null : Number(v) })
          onLinked(m)
          toast.success(m.application ? `Linked to ${m.application.company}` : "Unlinked")
        } catch (err) {
          toast.error(apiError(err, "Couldn't link it"))
        } finally {
          setBusy(false)
        }
      }}>
      <SelectTrigger className="h-8 w-full sm:w-[240px] text-xs">
        <SelectValue placeholder="Link to an application…" />
      </SelectTrigger>
      <SelectContent>
        {msg.application && <SelectItem value="none">Not about any application</SelectItem>}
        {apps.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.company} · {a.title}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function MessageDialog({ id, apps, onClose, onChanged }: {
  id: number | null; apps: JobApplication[]; onClose: () => void; onChanged: (m: InboxMessage) => void
}) {
  const [msg, setMsg] = useState<InboxMessage | null>(null)
  useEffect(() => {
    setMsg(null)
    if (id == null) return
    fetchInboxMessage(id).then((m) => { setMsg(m); onChanged({ ...m, body_html: undefined, body_text: undefined }) })
      .catch(() => { toast.error("Couldn't open the email"); onClose() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return (
    <Dialog open={id != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
        {!msg ? (
          <div className="space-y-3 py-6"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-64 w-full" /></div>
        ) : (<>
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="pr-6 leading-snug">{msg.subject || "(no subject)"}</DialogTitle>
          </DialogHeader>
          <div className="flex-shrink-0 space-y-2 text-xs text-soft-foreground">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={cn("text-xs border", INBOX_KIND_CHIP[msg.kind])}>{msg.kind_label}</Badge>
              <span>From <span className="text-foreground">{msg.from_name ? `${msg.from_name} <${msg.from_email}>` : msg.from_email}</span></span>
              <span>· {new Date(msg.received_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span>Application:</span>
              <LinkPicker msg={msg} apps={apps} onLinked={(m) => { setMsg({ ...msg, ...m }); onChanged(m) }} />
            </div>
          </div>
          <div className="flex-1 min-h-[300px] rounded-xl border border-border overflow-hidden bg-white">
            {msg.body_html ? (
              // sandbox="" = no scripts, no forms, no same-origin; links open in a new tab
              <iframe title="Email" sandbox="allow-popups allow-popups-to-escape-sandbox"
                srcDoc={`<base target="_blank"><meta name="referrer" content="no-referrer">${msg.body_html}`}
                className="w-full h-[60vh] bg-white" />
            ) : (
              <pre className="p-4 whitespace-pre-wrap text-sm text-zinc-800 font-sans h-[60vh] overflow-y-auto">{msg.body_text}</pre>
            )}
          </div>
          <div className="flex-shrink-0 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {msg.via_gmail ? "From your Gmail." : msg.forwarded ? "Also forwarded to your email."
                : msg.forward_error ? `Not forwarded: ${msg.forward_error}` : ""}
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" asChild>
                <a href={`mailto:${msg.from_email}?subject=${encodeURIComponent(`Re: ${msg.subject ?? ""}`)}`}>Reply</a>
              </Button>
              <Button size="sm" variant="ghost" className="gap-1.5"
                onClick={async () => {
                  const m = await updateInboxMessage(msg.id, { is_spam: !msg.is_spam }).catch(() => null)
                  if (m) { onChanged(m); toast(m.is_spam ? "Moved to spam" : "Moved to inbox"); onClose() }
                }}>
                <ShieldAlert className="h-3.5 w-3.5" /> {msg.is_spam ? "Not spam" : "Spam"}
              </Button>
            </div>
          </div>
        </>)}
      </DialogContent>
    </Dialog>
  )
}

export function JobInbox({ apps, onChanged }: {
  apps: JobApplication[]
  /** an email changed an application's status/link — reload the tracker */
  onChanged: () => void
}) {
  const [data, setData] = useState<InboxPage | null>(null)
  const [page, setPage] = useState(1)
  const [view, setView] = useState<"all" | "unlinked" | "spam">("all")
  const [open, setOpen] = useState<number | null>(null)

  const load = useCallback(() => {
    fetchInbox({ page, unlinked: view === "unlinked", spam: view === "spam" })
      .then(setData).catch(() => setData({ messages: [], total: 0, page: 1, pages: 1, unread: 0 }))
  }, [page, view])
  useEffect(() => { load() }, [load])

  const changed = (m: InboxMessage) => {
    setData((d) => d && { ...d, messages: d.messages.map((x) => (x.id === m.id ? { ...x, ...m } : x)) })
    onChanged()
  }

  return (
    <div className="space-y-5">
      <GmailForwardingCard />

      <div className="flex gap-2 flex-wrap">
        {([["all", "All"], ["unlinked", "Not linked"], ["spam", "Spam"]] as const).map(([k, label]) => (
          <button key={k} onClick={() => { setView(k); setPage(1) }}
            className={cn("px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
              view === k ? "bg-primary/20 border-primary/40 text-primary"
                         : "bg-secondary/30 border-border text-muted-foreground hover:text-foreground")}>
            {label}
          </button>
        ))}
      </div>

      {data === null ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <GlassCard key={i} className="space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-3/4" /></GlassCard>
          ))}
        </div>
      ) : data.messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Inbox className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-lg font-medium text-foreground">
            {view === "all" ? "No employer emails yet" : view === "unlinked" ? "Every email is linked" : "No spam"}
          </p>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            {view === "all" && "Connect your Gmail above. Application confirmations, test links and interview invites will show up here."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {data.messages.map((m) => (
            <GlassCard key={m.id} className={cn("p-4 cursor-pointer hover:border-primary/40 transition-colors",
              !m.is_read && "border-primary/30")} onClick={() => setOpen(m.id)}>
              <div className="flex items-start gap-3">
                <span className={cn("mt-1.5 h-2 w-2 rounded-full flex-shrink-0", m.is_read ? "bg-transparent" : "bg-primary")} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={cn("text-sm truncate", m.is_read ? "text-soft-foreground" : "text-foreground font-semibold")}>
                      {m.from_name || m.from_email}
                    </span>
                    <Badge variant="outline" className={cn("text-[11px] border", INBOX_KIND_CHIP[m.kind])}>{m.kind_label}</Badge>
                    <span className="ml-auto text-xs text-muted-foreground tabular-nums">{when(m.received_at)}</span>
                  </div>
                  <p className="text-sm text-foreground truncate mt-0.5">{m.subject || "(no subject)"}</p>
                  {m.snippet && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{m.snippet}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs" onClick={(e) => e.stopPropagation()}>
                    {m.application ? (
                      <span className="flex items-center gap-1 text-soft-foreground">
                        <Link2 className="h-3 w-3" /> {m.application.company} · {m.application.title}
                        {m.status_applied && (
                          <span className="flex items-center gap-1 text-foreground">
                            <ArrowRight className="h-3 w-3" /> {statusMeta(m.status_applied).label}
                          </span>
                        )}
                      </span>
                    ) : m.kind !== "other" && !m.is_spam ? (
                      <>
                        <span className="flex items-center gap-1 text-warning"><MailWarning className="h-3 w-3" /> Not linked to an application</span>
                        <LinkPicker msg={m} apps={apps} onLinked={changed} />
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            </GlassCard>
          ))}
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-xs text-muted-foreground tabular-nums">{page} / {data.pages}</span>
              <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          )}
        </div>
      )}

      <MessageDialog id={open} apps={apps} onClose={() => { setOpen(null); load() }} onChanged={changed} />
    </div>
  )
}
