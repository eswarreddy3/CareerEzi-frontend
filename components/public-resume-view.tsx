"use client"

// Public resume page (/u/<username>/resume): the student's finalized resume in
// the design they chose. Pure imports only (no logged-in API client) — see the
// Career Profile rules in CLAUDE.md.

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ArrowLeft, Download, Printer } from "lucide-react"
import { API, media, type PublicResume } from "@/lib/public-profile"
import type { ResumeData } from "@/lib/resume"
import { RENDERERS } from "@/components/resume/templates"
import { AtsTemplate } from "@/components/resume/ats-template"
import { PagedResume, PRINT_AREA_STYLE } from "@/components/resume/paged"

const PAGE_W = 794

export function PublicResumeView({ r }: { r: PublicResume }) {
  const data: ResumeData = { ...r.data, photo: r.avatar ? media(r.avatar)! : null }
  const Template = RENDERERS[r.template] ?? AtsTemplate
  const [mounted, setMounted] = useState(false)
  const [scale, setScale] = useState(1)
  const frame = useRef<HTMLDivElement>(null)
  useEffect(() => setMounted(true), [])

  // Fit the A4-width page into the screen (phones included) without horizontal scroll.
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const fit = () => setScale(Math.min(1, el.clientWidth / PAGE_W))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const print = () => {
    const prev = document.title
    document.title = `${r.name.replace(/[^A-Za-z0-9]+/g, "_")}_Resume`
    const restore = () => { document.title = prev; window.removeEventListener("afterprint", restore) }
    window.addEventListener("afterprint", restore)
    window.print()
  }

  return (
    <>
      {mounted && createPortal(
        <div id="resume-print-area" aria-hidden style={PRINT_AREA_STYLE}><PagedResume><Template data={data} /></PagedResume></div>,
        document.body,
      )}
      <main className="min-h-screen bg-secondary/40">
        <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
          <div className="max-w-[860px] mx-auto px-4 py-3 flex items-center gap-2">
            <a href={`/u/${r.username}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground min-w-0">
              <ArrowLeft className="h-4 w-4 flex-shrink-0" /> <span className="truncate">{r.name}&apos;s portfolio</span>
            </a>
            <div className="ml-auto flex gap-2 flex-shrink-0">
              <button onClick={print} title="Print, or save this design as a PDF"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm text-foreground hover:bg-secondary transition-colors">
                <Printer className="h-4 w-4" /> Print
              </button>
              <a href={`${API}/public/profile/${encodeURIComponent(r.username)}/resume.pdf`} target="_blank" rel="noopener noreferrer"
                title="Plain text PDF — the version applicant tracking systems read best"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:brightness-110 transition">
                <Download className="h-4 w-4" /> PDF
              </a>
            </div>
          </div>
        </header>
        <div className="max-w-[860px] mx-auto px-4 py-6">
          <div ref={frame} className="w-full">
            <div className="mx-auto shadow-xl rounded-sm overflow-hidden bg-white" style={{ width: PAGE_W * scale }}>
              <div style={{ width: PAGE_W, zoom: scale }}>
                <PagedResume showBreaks gapColor="#e4e4e7"><Template data={data} /></PagedResume>
              </div>
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Finalized {new Date(r.finalized_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · shared via CareerEzi
          </p>
        </div>
      </main>
    </>
  )
}
