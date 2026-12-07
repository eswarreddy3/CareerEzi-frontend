"use client"

// Resume builder. The facts come from the Career Profile (lib/resume.ts merges
// them with this resume's choices); the templates in components/resume/templates.tsx
// only render. "Finalize" freezes the current resume for the portfolio and job
// applications (components/resume/finalize.tsx).
//
// Undo / redo: every resume change goes through commit(), which keeps snapshots
// of the whole resume store (last HISTORY_LIMIT). Rapid edits (typing) within
// GROUP_MS merge into one step; template switches, resets, AI applies and
// resume switches are their own step. Career Profile edits save straight to the
// profile and are not part of this history.

import { useState, useEffect, useMemo, useRef, useCallback } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { Printer, RotateCcw, Cloud, CloudOff, ZoomIn, ZoomOut, FileCheck2, AlertTriangle, PencilLine, Gauge, Undo2, Redo2 } from "lucide-react"
import { toast } from "sonner"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"
import { fetchCareerProfile, type CareerProfile } from "@/lib/career-profile"
import {
  buildResumeData, loadStore, newResume, pruneDoc, layoutOf, copyResume, MAX_RESUMES,
  type ResumeData, type ResumeDoc, type ResumeStore, type TemplateId,
} from "@/lib/resume"
import { ResumeSwitcher } from "@/components/resume/resume-switcher"
import type { ApplyTarget } from "@/components/resume/tailor-review"
import { ResumeEditor } from "@/components/resume/resume-editor"
import { AtsTemplate } from "@/components/resume/ats-template"
import { AtsPanel } from "@/components/resume/ats-panel"
import { downloadTextPdf, type FixTarget } from "@/lib/resume-ats"
import { TEMPLATES, RENDERERS } from "@/components/resume/templates"
import { PagedResume, PRINT_AREA_STYLE } from "@/components/resume/paged"
import { FinalizeControl } from "@/components/resume/finalize"
import { JOB_HANDOFF_KEY } from "@/lib/final-resume"
import { takeExtensionJob } from "@/lib/autofill"
import { useResumeCopies } from "@/hooks/use-resume-copies"

const HISTORY_LIMIT = 50
const GROUP_MS = 800

/** Typing in a field keeps the browser's own undo for that field. */
const isTextTarget = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ResumePage() {
  const { user } = useAuthStore()
  const [profile, setProfile] = useState<CareerProfile | null>(null)
  const [store, setStore] = useState<ResumeStore | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved")
  const [zoom, setZoom] = useState(0.68)
  const [pageCount, setPageCount] = useState(1)
  const [downloading, setDownloading] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dirty = useRef(false)
  const [tab, setTab] = useState<"edit" | "ats">("edit")
  /** which builder resume the final (portfolio + jobs) was made from */
  const [finalId, setFinalId] = useState<string | null>(null)
  const [finalizeOpen, setFinalizeOpen] = useState(0)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const [openSections, setOpenSections] = useState<string[]>(["personal", "projects"])
  // "Improve for this job" on /jobs → open the ATS tab matched to that job
  // ({job_id, text} — the stored AI read is used; older tabs stored plain text).
  // From the browser extension (?from=extension) the job comes from the extension instead.
  const [handoffJob, setHandoffJob] = useState<{ jobId?: string; text?: string } | undefined>(undefined)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("tab") !== "ats") return
    setTab("ats")
    if (params.get("from") === "extension") {
      takeExtensionJob().then((j) => {
        if (j) setHandoffJob({ jobId: j.job_id ?? undefined, text: j.text })
      }, () => undefined)
      return
    }
    try {
      const raw = sessionStorage.getItem(JOB_HANDOFF_KEY)
      if (!raw) return
      sessionStorage.removeItem(JOB_HANDOFF_KEY)
      try {
        const j = JSON.parse(raw) as { job_id?: string; text?: string }
        setHandoffJob({ jobId: j.job_id, text: j.text })
      } catch { setHandoffJob({ text: raw }) }
    } catch { /* storage unavailable */ }
  }, [])

  const zoomIn  = () => setZoom(z => Math.min(+(z + 0.1).toFixed(1), 1.2))
  const zoomOut = () => setZoom(z => Math.max(+(z - 0.1).toFixed(1), 0.3))

  // Career Profile first: on a student's first visit the backend copies their
  // old resume into it before the resume settings are read.
  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const p = await fetchCareerProfile()
      const res = await api.get("/student/resume")
      const st = loadStore(res.data.resume_data)
      setProfile(p)
      const loaded = { ...st, resumes: st.resumes.map((d) => pruneDoc(d, p)) }
      storeRef.current = loaded
      hist.current = { past: [], future: [], lastAt: 0 }
      setHistTick((n) => n + 1)
      setStore(loaded)
    } catch {
      setLoadError(true)
    }
  }, [])
  useEffect(() => { load() }, [load])

  const doc = store?.resumes.find((d) => d.id === store.active_id) ?? null

  // ── History ──
  const storeRef = useRef<ResumeStore | null>(null)
  const hist = useRef<{ past: ResumeStore[]; future: ResumeStore[]; lastAt: number }>({ past: [], future: [], lastAt: 0 })
  const [, setHistTick] = useState(0)
  const commit = useCallback((fn: (st: ResumeStore) => ResumeStore, step = false) => {
    const prev = storeRef.current
    if (!prev) return
    const next = fn(prev)
    if (next === prev) return
    const h = hist.current, now = Date.now()
    if (step || now - h.lastAt > GROUP_MS || !h.past.length) {
      h.past.push(prev)
      if (h.past.length > HISTORY_LIMIT) h.past.shift()
    }
    h.future = []
    h.lastAt = step ? 0 : now               // the edit right after a step starts a new one
    storeRef.current = next
    dirty.current = true
    setStore(next)
    setHistTick((n) => n + 1)
  }, [])
  const travel = useCallback((dir: "undo" | "redo") => {
    const h = hist.current, cur = storeRef.current
    const from = dir === "undo" ? h.past : h.future
    if (!cur || !from.length) return false
    const target = from.pop()!
    ;(dir === "undo" ? h.future : h.past).push(cur)
    h.lastAt = 0
    storeRef.current = target
    dirty.current = true
    setStore(target)
    setHistTick((n) => n + 1)
    return true
  }, [])
  const undo = useCallback(() => travel("undo"), [travel])
  const redo = useCallback(() => travel("redo"), [travel])
  const canUndo = hist.current.past.length > 0
  const canRedo = hist.current.future.length > 0
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || isTextTarget(e.target)) return
      const k = e.key.toLowerCase()
      if (k === "z" && !e.shiftKey) { if (undo()) e.preventDefault() }
      else if ((k === "z" && e.shiftKey) || k === "y") { if (redo()) e.preventDefault() }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [undo, redo])

  /** Change the active resume. `step` = always its own undo step (not merged with typing). */
  const updateDoc = useCallback((fn: (d: ResumeDoc) => ResumeDoc, step = false) => {
    commit((st) => ({ ...st, resumes: st.resumes.map((d) => (d.id === st.active_id ? fn(d) : d)) }), step)
  }, [commit])
  const updateProfile = useCallback((fn: (p: CareerProfile) => CareerProfile) => setProfile((p) => (p ? fn(p) : p)), [])

  // Debounced auto-save of the resume settings (the facts save themselves via the Career Profile API).
  useEffect(() => {
    if (!store || !dirty.current) return
    setSaveStatus("unsaved")
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      setSaveStatus("saving")
      try {
        await api.put("/student/resume", store)
        setSaveStatus("saved")
      } catch (err: any) {
        setSaveStatus("unsaved")
        toast.error(err?.response?.data?.error || "Couldn't save your resume")
      }
    }, 1200)
  }, [store])

  const account = useMemo(() => ({
    name: user?.name, email: user?.email, phone: user?.phone,
    linkedin: user?.linkedin, github: user?.github, avatar: user?.avatar,
  }), [user])
  const data: ResumeData | null = useMemo(
    () => (profile && doc ? buildResumeData(profile, account, doc) : null), [profile, doc, account])
  const buildData = useCallback((d: ResumeDoc) => buildResumeData(profile!, account, d), [profile, account])
  // Every resume, rendered, for the browser extension's resume picker.
  useResumeCopies(store?.resumes, profile, account)

  /** An AI tailor from the ATS tab: ONE undo step, on this resume or a new copy. */
  const applyTailor = useCallback((next: (d: ResumeDoc) => ResumeDoc, target: ApplyTarget, name: string, changes: number) => {
    const cur = storeRef.current
    const active = cur?.resumes.find((d) => d.id === cur.active_id)
    if (!cur || !active) return
    if (target === "copy" && cur.resumes.length < MAX_RESUMES) {
      const copy = next(copyResume(active, name))
      commit((st) => ({ ...st, active_id: copy.id, resumes: [...st.resumes, copy] }), true)
      toast.success(`Created “${copy.name}” with ${changes} change${changes === 1 ? "" : "s"}`, {
        description: "Download its PDF for this application. Your final resume (portfolio + job scores) is unchanged.",
        action: { label: "Undo", onClick: () => undo() },
      })
    } else {
      updateDoc(next, true)
      const isFinal = active.id === finalId
      toast.success(`Applied ${changes} change${changes === 1 ? "" : "s"} to this resume`, {
        description: isFinal
          ? "This is your final resume — update the final so job scores and your portfolio use the changes."
          : "Your Career Profile is unchanged.",
        duration: isFinal ? 10000 : undefined,
        action: isFinal
          ? { label: "Update final", onClick: () => setFinalizeOpen((n) => n + 1) }
          : { label: "Undo", onClick: () => undo() },
        ...(isFinal ? { cancel: { label: "Undo", onClick: () => undo() } } : {}),
      })
    }
  }, [commit, updateDoc, undo, finalId])

  const downloadPDF = async () => {
    if (!doc || !data || downloading) return
    // ATS template: real-text PDF rendered by the backend, one click.
    if (layoutOf(doc.template) === "ats") {
      setDownloading(true)
      try { await downloadTextPdf(data) } catch { toast.error("Could not generate the PDF. Please try again.") }
      finally { setDownloading(false) }
      return
    }
    // Designed templates: the browser's own "Save as PDF" writes the same design as
    // REAL TEXT (selectable, ATS-readable). The old screenshot export produced an
    // image that ATS software reads as an empty page, so it is gone.
    if (document.fonts?.ready) await document.fonts.ready
    const previousTitle = document.title
    document.title = `${(data.personal.name || "Resume").replace(/[^A-Za-z0-9]+/g, "_")}_Resume`  // default file name
    const restore = () => { document.title = previousTitle; window.removeEventListener("afterprint", restore) }
    window.addEventListener("afterprint", restore)
    toast.info("In the print window, choose “Save as PDF” as the destination.", { duration: 6000 })
    window.print()
  }

  if (loadError) {
    return (
      <div className="text-center py-16">
        <p className="text-foreground font-medium">Couldn't load your resume.</p>
        <Button variant="outline" className="mt-4" onClick={load}>Try again</Button>
      </div>
    )
  }
  if (!profile || !doc || !data) {
    return (
      <div className="flex gap-4" style={{ height: "calc(100vh - 6rem)" }}>
        <Skeleton className="w-[390px] h-full rounded-xl" />
        <Skeleton className="flex-1 h-full rounded-xl" />
      </div>
    )
  }

  const template = doc.template
  const ActiveTemplate = RENDERERS[template] ?? AtsTemplate
  const layout = layoutOf(template)

  /** "Fix this" from the ATS check: switch template, or open + scroll to the editor section. */
  const onFix = (target: FixTarget) => {
    if (target.action === "template" && target.value) {
      updateDoc(d => ({ ...d, template: target.value as TemplateId }), true)
      toast.success("Switched to the ATS template")
      return
    }
    if (!target.section) return
    setTab("edit")
    setOpenSections(s => (s.includes(target.section!) ? s : [...s, target.section!]))
    setTimeout(() => document.getElementById(`resume-section-${target.section}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120)
  }

  return (
    <>
      {/* ── Full-size print target (hidden on screen). Portalled into <body> so the
            print stylesheet can show it alone — see @media print in globals.css. ── */}
      {mounted && createPortal(
        <div id="resume-print-area" aria-hidden style={PRINT_AREA_STYLE}>
          <PagedResume><ActiveTemplate data={data} /></PagedResume>
        </div>,
        document.body,
      )}

      {/* ── Main UI (hidden during print via CSS) ── */}
      <div className="resume-editor flex flex-col" style={{ height: "calc(100vh - 4rem)", margin: "-1.5rem", marginTop: "-0.5rem" }}>

        {/* Top bar */}
        {/* Title and actions keep their size; only the template row scrolls when space runs out. */}
        <div className="flex items-center justify-between gap-4 px-6 py-3 border-b border-border bg-background flex-shrink-0 min-w-0">
          <div className="flex-shrink-0">
            <h1 className="text-xl font-bold font-serif text-foreground whitespace-nowrap">Resume Builder</h1>
            <div className="flex items-center gap-1.5 mt-0.5 whitespace-nowrap">
              {saveStatus === "saved"   && <><Cloud className="h-3 w-3 text-success" /><span className="text-xs text-success">Saved to cloud</span></>}
              {saveStatus === "saving"  && <><Cloud className="h-3 w-3 text-muted-foreground animate-pulse" /><span className="text-xs text-muted-foreground">Saving…</span></>}
              {saveStatus === "unsaved" && <><CloudOff className="h-3 w-3 text-warning" /><span className="text-xs text-warning">Unsaved changes</span></>}
              <span className="text-xs text-muted-foreground">·</span>
              <Link href="/career-profile" className="text-xs text-primary hover:underline">Edit Career Profile</Link>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <ResumeSwitcher store={store!} onChange={(fn) => commit(fn, true)} finalId={finalId} />
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={undo} disabled={!canUndo}
              title="Undo (Ctrl+Z)" aria-label="Undo"><Undo2 className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={redo} disabled={!canRedo}
              title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><Redo2 className="h-4 w-4" /></Button>
          </div>
          <div className="flex items-center gap-3 min-w-0">
            {/* Template switcher */}
            <div className="flex gap-1 overflow-x-auto min-w-0 pb-1" role="group" aria-label="Template">
              {TEMPLATES.map(t => (
                <button
                  key={t.id}
                  onClick={() => updateDoc(d => ({ ...d, template: t.id }), true)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex-shrink-0 whitespace-nowrap",
                    template === t.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: t.accent }} />
                  {t.label}
                </button>
              ))}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive flex-shrink-0"
              title="Include everything again and drop this resume's edits. Your Career Profile is not changed."
              onClick={() => {
                if (!confirm("Reset this resume? Everything from your Career Profile is included again and resume-only edits are removed. Your Career Profile is not changed. (You can undo this.)")) return
                updateDoc(d => ({ ...newResume(d.id, d.name), template: d.template, show_photo: d.show_photo }), true)
                toast.success("Resume reset", { action: { label: "Undo", onClick: () => undo() } })
              }}
            >
              <RotateCcw className="h-4 w-4 mr-1.5" /> Reset
            </Button>
            <FinalizeControl data={data} doc={doc} onFinal={setFinalId} openRequest={finalizeOpen}
              nameOf={(id) => store!.resumes.find((d) => d.id === id)?.name} />
            <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
              <Button
                size="sm"
                className="bg-primary hover:brightness-110 text-primary-foreground"
                onClick={downloadPDF}
                disabled={downloading}
              >
                {layout === "ats" ? <FileCheck2 className="h-4 w-4 mr-1.5" /> : <Printer className="h-4 w-4 mr-1.5" />}
                {downloading ? "Preparing…" : "Download PDF"}
              </Button>
              {layout === "ats" ? (
                <span className="text-[10px] text-success">ATS-safe text PDF</span>
              ) : layout === "single" ? (
                <span className="text-[10px] text-muted-foreground" title="Opens your browser's print window — choose “Save as PDF”">
                  Text PDF · choose “Save as PDF”
                </span>
              ) : (
                <button type="button" onClick={() => onFix({ action: "template", value: "ats" })}
                  title="Two-column layouts can be read out of order by some ATS software. Click to switch to the ATS template."
                  className="text-[10px] text-warning hover:underline inline-flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> 2-column · ATS template is safer
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Split panel */}
        <div className="flex flex-1 overflow-hidden">

          {/* ── Left: choose + override ── */}
          <div className="w-[390px] flex-shrink-0 overflow-y-auto border-r border-border p-4 space-y-2">
            <div className="flex gap-1 p-1 rounded-lg bg-secondary/60 mb-2" role="tablist" aria-label="Resume tools">
              {([["edit", "Edit", PencilLine], ["ats", "ATS check", Gauge]] as const).map(([id, label, Icon]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                  className={cn("flex-1 inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors",
                    tab === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>
            {tab === "edit" ? (
              <ResumeEditor profile={profile} setProfile={updateProfile} doc={doc} updateDoc={updateDoc} account={account}
                openSections={openSections} onOpenSectionsChange={setOpenSections} />
            ) : (
              <AtsPanel data={data} template={template} profile={profile} setProfile={updateProfile}
                doc={doc} updateDoc={updateDoc} onFix={onFix} initialJob={handoffJob}
                buildData={buildData} onApplyTailor={applyTailor} canCopy={store!.resumes.length < MAX_RESUMES} />
            )}
          </div>
          {/* ── Right: Live Preview ── */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Zoom controls bar */}
            <div className="flex items-center justify-center gap-2 py-1.5 border-b border-border bg-background flex-shrink-0">
              <button
                onClick={zoomOut}
                disabled={zoom <= 0.3}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-secondary text-soft-foreground hover:text-foreground disabled:opacity-30 transition-colors"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs text-foreground tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
              <button
                onClick={zoomIn}
                disabled={zoom >= 1.2}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-secondary text-soft-foreground hover:text-foreground disabled:opacity-30 transition-colors"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setZoom(0.68)}
                className="text-[10px] text-soft-foreground hover:text-foreground px-1.5 py-0.5 rounded border border-border hover:border-primary/50 transition-colors"
              >
                Reset
              </button>
              <span className="text-[10px] text-soft-foreground ml-2 tabular-nums">{pageCount} {pageCount === 1 ? "page" : "pages"}</span>
            </div>

            {/* Scrollable canvas */}
            <div className="flex-1 overflow-auto bg-zinc-200 dark:bg-zinc-800 flex items-start justify-center py-8 px-4">
              <div style={{ width: 794 * zoom, flexShrink: 0 }}>
                <div style={{ transform: `scale(${zoom})`, transformOrigin: "top left", width: 794 }}>
                  <PagedResume showBreaks onPages={setPageCount}><ActiveTemplate data={data} /></PagedResume>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  )
}
