"use client"

// "Finalize" in the resume builder's top bar. Freezes the resume on screen as
// the student's final resume (backend app/services/final_resume.py): the copy
// shown on their public portfolio and scored against every job on /jobs.
// There is ONE final resume. When the builder has several (e.g. a copy tailored
// to a job), "changed since finalized" only compares the resume it came from;
// any other resume offers "Make this final", which says what it replaces.

import { useEffect, useState } from "react"
import Link from "next/link"
import { BadgeCheck, ExternalLink, Loader2, RefreshCw, Stamp } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { useAuthStore } from "@/store/authStore"
import { apiError } from "@/lib/career-profile"
import type { ResumeData, ResumeDoc } from "@/lib/resume"
import {
  fetchFinal, finalizeResume, setFinalVisibility, unfinalize, contentKey, type FinalResume,
} from "@/lib/final-resume"
import { templateLabel } from "@/components/resume/templates"
import { cn } from "@/lib/utils"

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

export function FinalizeControl({ data, doc, nameOf, onFinal, openRequest }: {
  data: ResumeData; doc: ResumeDoc
  /** current name of a builder resume (the final keeps the name it had when finalized) */
  nameOf?: (id: string) => string | undefined
  /** tells the builder which resume is final (for the switcher's badge) */
  onFinal?: (resumeId: string | null) => void
  /** bump to open the dialog from elsewhere (e.g. "Update final" on a toast) */
  openRequest?: number
}) {
  const { user } = useAuthStore()
  const [final, setFinal] = useState<FinalResume | null | undefined>(undefined)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [isPublic, setIsPublic] = useState(true)
  const [showContact, setShowContact] = useState(false)

  useEffect(() => {
    fetchFinal().then(setFinal).catch(() => setFinal(null))
  }, [])
  useEffect(() => { if (final !== undefined) onFinal?.(final?.resume_id ?? null) }, [final, onFinal])

  /** The final came from another resume than the one open. */
  const other = !!final && final.resume_id !== doc.id
  const finalName = final ? (nameOf?.(final.resume_id) ?? final.resume_name) : ""
  const changed = !!final && !other && final.content_key !== contentKey(data, doc.template)
  /** Highlight the button: this resume IS the final one but has unsaved-to-final edits, or nothing is final yet. */
  const nudge = final === null || changed

  const openDialog = () => {
    setIsPublic(final?.public ?? true)
    setShowContact(final?.show_contact ?? false)
    setOpen(true)
  }
  useEffect(() => { if (openRequest) openDialog() }, [openRequest])   // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    setBusy(true)
    try {
      const f = await finalizeResume({
        data, template: doc.template, resume_id: doc.id, resume_name: doc.name,
        public: isPublic, show_contact: showContact,
      })
      setFinal(f)
      setOpen(false)
      toast.success(other ? `“${doc.name}” is now your final resume` : final ? "Final resume updated" : "Resume finalized — it's ready for job applications")
    } catch (err) {
      toast.error(apiError(err, "Couldn't finalize your resume"))
    } finally { setBusy(false) }
  }

  const toggle = async (patch: { public?: boolean; show_contact?: boolean }) => {
    if (!final) return
    try { setFinal(await setFinalVisibility(patch)) }
    catch (err) { toast.error(apiError(err, "Couldn't update your final resume")) }
  }

  const remove = async () => {
    if (!confirm("Remove your final resume? It disappears from your portfolio and job match scores. Your resume builder is not changed.")) return
    try {
      await unfinalize()
      setFinal(null); setOpen(false)
      toast.success("Final resume removed")
    } catch (err) { toast.error(apiError(err, "Couldn't remove it")) }
  }

  if (final === undefined) return null
  const portfolioLive = !!(user?.username && user?.is_public)

  return (
    <>
      <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
        <span className="relative inline-flex">
        <Button size="sm" variant={other || (final && !changed) ? "outline" : "default"}
          className={cn(final && !other && !changed && "border-success/40 text-success hover:text-success",
            nudge && "ring-2 ring-warning/70 ring-offset-2 ring-offset-background shadow-lg shadow-warning/20")}
          title={changed ? "Your final resume (portfolio + job scores) doesn't have these changes yet — update it"
            : final === null ? "Finalize to use this resume on your portfolio and for job matching" : undefined}
          onClick={openDialog}>
          {other ? <Stamp className="h-4 w-4 mr-1.5" />
            : final && !changed ? <BadgeCheck className="h-4 w-4 mr-1.5" />
            : final ? <RefreshCw className="h-4 w-4 mr-1.5" /> : <Stamp className="h-4 w-4 mr-1.5" />}
          {other ? "Make this final" : final && !changed ? "Finalized" : final ? "Update final" : "Finalize"}
        </Button>
        {nudge && (
          <span className="pointer-events-none absolute -top-1 -right-1 flex h-3 w-3" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-warning opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-warning" />
          </span>
        )}
        </span>
        <span className={cn("text-[10px] max-w-[180px] truncate", final && changed ? "text-warning" : "text-muted-foreground")}
          title={other ? `Your final resume is “${finalName}”` : undefined}>
          {!final ? "Use for portfolio + jobs" : other ? `Final: ${finalName}` : changed ? "Changed since finalized" : `ATS ${final.ats.ats_template} · ${fmtDate(final.finalized_at)}`}
        </span>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{other ? `Make “${doc.name}” your final resume?` : final ? "Your final resume" : "Finalize this resume"}</DialogTitle>
            <DialogDescription>
              Freezes the resume on screen ({templateLabel(doc.template)} design). Later edits to your Career Profile
              won't change it until you update it again.
            </DialogDescription>
          </DialogHeader>

          {other && (
            <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
              Your final resume is now <b>{finalName}</b> (finalized {fmtDate(final!.finalized_at)}). Making <b>{doc.name}</b> final
              replaces it on your portfolio and in job match scores. Both stay in your resume builder.
            </p>
          )}
          {final && (
            <div className="rounded-lg border border-border bg-secondary/40 p-3 text-sm space-y-1">
              <div className="flex justify-between gap-2"><span className="text-muted-foreground">Final resume</span><span className="truncate">{finalName}</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted-foreground">Finalized</span><span>{fmtDate(final.finalized_at)}</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted-foreground">Design</span><span>{templateLabel(final.template)}</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted-foreground">ATS score (job applications)</span><span className="font-semibold">{final.ats.ats_template}/100</span></div>
              {changed && <p className="text-xs text-warning pt-1">Your resume has changed since then. Update to freeze the new version.</p>}
            </div>
          )}

          <ul className="text-xs text-muted-foreground space-y-1 list-disc pl-4">
            <li>Job applications use the ATS-safe text PDF of it, and the Jobs page scores it against each job.</li>
            <li>Your portfolio shows it in the {templateLabel(doc.template)} design.</li>
          </ul>

          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <Label htmlFor="final-public" className="text-sm font-normal leading-snug">
                Show on my public portfolio
                {!portfolioLive && <span className="block text-xs text-muted-foreground">Your portfolio is private — turn it on in Profile settings for this to be visible.</span>}
              </Label>
              <Switch id="final-public" checked={isPublic}
                onCheckedChange={(v) => { setIsPublic(v); if (final) toggle({ public: v }) }} />
            </div>
            <div className="flex items-start justify-between gap-3">
              <Label htmlFor="final-contact" className="text-sm font-normal leading-snug">
                Include email and phone on the public copy
                <span className="block text-xs text-muted-foreground">Off: visitors see LinkedIn/GitHub only. The PDF you download is always complete.</span>
              </Label>
              <Switch id="final-contact" checked={showContact} disabled={!isPublic}
                onCheckedChange={(v) => { setShowContact(v); if (final) toggle({ show_contact: v }) }} />
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2 sm:justify-between">
            <div className="flex gap-2">
              {final && <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={remove}>Remove</Button>}
              {final?.public && portfolioLive && (
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/u/${user!.username}/resume`} target="_blank">View public <ExternalLink className="h-3.5 w-3.5 ml-1" /></Link>
                </Button>
              )}
            </div>
            <Button onClick={submit} disabled={busy || (!!final && !other && !changed)}>
              {busy && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              {other ? "Make this my final resume" : final ? "Update final resume" : "Finalize resume"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
