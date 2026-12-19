"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { ArrowLeft, ArrowRight, ChevronDown, Clock, Eye, FileText, Layers, Loader2, Lock, NotebookPen } from "lucide-react"
import { toast } from "sonner"
import { AdminStatCard } from "@/components/admin-stat-card"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Num, plural, StatusPills } from "@/components/exams/card-parts"
import { GroupLogo } from "@/components/exams/group-logo"
import { PaperPreview } from "@/components/exams/paper-preview"
import { SearchBox } from "@/components/exams/question-filters"
import {
  DIFFICULTIES, errorText, useConductMeta, useExamBase, useGet,
  type ConductMeta, type Library, type LibraryGroup, type PaperOutline,
} from "@/lib/exams"
import api from "@/lib/api"
import { cn } from "@/lib/utils"

type Open = LibraryGroup | "own"

const Go = () => <ArrowRight aria-hidden className="h-4 w-4 flex-shrink-0 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-primary motion-reduce:transition-none" />

/** One paper: what is in it. The questions are in the view. */
function PaperCard({ paper, conduct, onView }: { paper: PaperOutline; conduct: ReactNode; onView: () => void }) {
  const [details, setDetails] = useState(false)
  const t = paper.totals
  return (
    <GlassCard className="card-hover relative space-y-4 overflow-hidden p-4 sm:p-5">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-coding to-success" aria-hidden />
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground">{paper.title}</h3>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft-foreground">
            <span className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" />{plural(t.questions, "question")}</span>
            <span>{plural(t.marks, "mark")}</span>
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{t.minutes} minutes</span>
          </p>
        </div>
        <div className="flex flex-shrink-0 flex-wrap gap-2">
          <Button variant="outline" className="border-border" onClick={onView}><Eye className="mr-2 h-4 w-4" />View paper</Button>
          {conduct}
        </div>
      </div>
      {paper.blocked.map((b) => <p key={b} className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-foreground">{b}.</p>)}
      <ul className="divide-y divide-border rounded-lg border border-border">
        {paper.sections.map((s, i) => (
          <li key={i} className="px-3 py-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
              <span className="text-sm font-medium text-foreground">{s.name}</span>
              <span className="text-xs tabular-nums text-soft-foreground">
                {plural(s.questions, "question")} · {plural(s.marks, "mark")}{s.minutes && ` · ${s.minutes} min`}{s.negative && " · negative marking"}
              </span>
            </div>
            {/* How much of the paper's marks this section is */}
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden>
              <motion.span className="block h-full rounded-full bg-primary" initial={{ width: 0 }} animate={{ width: `${t.marks ? (100 * s.marks) / t.marks : 0}%` }} transition={{ delay: 0.1 + i * 0.05, duration: 0.7, ease: "easeOut" }} />
            </span>
            {details && (
              <div className="mt-2 space-y-2">
                <p className="text-sm text-soft-foreground">{s.topics.map((x) => `${x.topic} (${x.questions})`).join(", ")}</p>
                <p className="text-xs text-muted-foreground">
                  {DIFFICULTIES.filter((d) => s.levels[d]).map((d) => `${s.levels[d]} ${d.toLowerCase()}`).join(", ")}
                  {s.out_of > s.questions && `. Each student gets ${s.questions} of ${s.out_of}, picked at random.`}
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>
      {details && paper.instructions && (
        <div className="text-sm text-soft-foreground">
          <p className="font-medium text-foreground">Instructions students read</p>
          <p className="whitespace-pre-line">{paper.instructions}</p>
        </div>
      )}
      <Button variant="ghost" size="sm" className="-ml-2 text-soft-foreground" aria-expanded={details} onClick={() => setDetails(!details)}>
        <ChevronDown className={cn("mr-1 h-4 w-4 transition-transform", details && "rotate-180")} />{details ? "Hide topics" : "See topics and levels"}
      </Button>
    </GlassCard>
  )
}

function GroupPapers({ open, collegeId, onBack }: { open: Open; collegeId: string; onBack: () => void }) {
  const router = useRouter()
  const base = useExamBase()
  const { data: papers, failed, reload } = useGet<PaperOutline[]>(
    `/exam-manage/papers?college_id=${collegeId}&${open === "own" ? "own=1" : `group_id=${open.id}`}`)
  const [busy, setBusy] = useState<number | null>(null)
  const [viewing, setViewing] = useState<PaperOutline | null>(null)
  const conduct = async (p: PaperOutline) => {
    setBusy(p.id)
    try {
      const { data } = await api.post("/exam-manage/exams", { paper_id: p.id, college_id: Number(collegeId), type_id: null })
      router.push(`${base}/conduct/${data.id}`)
    } catch (err) {
      toast.error(errorText(err, "Could not create the exam"))
      setBusy(null)
    }
  }
  const view = (p: PaperOutline | null) => { setViewing(p); window.scrollTo(0, 0) }
  const conductButton = (p: PaperOutline) => (
    <Button disabled={busy !== null || p.blocked.length > 0} title={p.blocked[0]} onClick={() => conduct(p)}>
      {busy === p.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Conduct this exam
    </Button>
  )
  if (viewing) {
    return <PaperPreview url={`/exam-manage/papers/${viewing.id}/preview?college_id=${collegeId}`} back={() => view(null)} action={conductButton(viewing)} />
  }
  return (
    <div className="space-y-4">
      <div>
        <Button variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground" onClick={onBack}><ArrowLeft className="mr-1.5 h-4 w-4" />All papers</Button>
        <div className="flex items-center gap-3">
          {open !== "own" && <GroupLogo group={open} />}
          <div>
            <h2 className="text-lg font-semibold text-foreground">{open === "own" ? "My papers" : open.name}</h2>
            {open !== "own" && open.description && <p className="text-sm text-muted-foreground">{open.description}</p>}
          </div>
        </div>
      </div>
      {failed ? (
        <GlassCard className="space-y-3 py-12 text-center text-sm text-muted-foreground"><p>Could not load the papers.</p><Button onClick={reload}>Try again</Button></GlassCard>
      ) : !papers ? [0, 1].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)
        : papers.length === 0 ? <GlassCard className="py-12 text-center text-sm text-muted-foreground">No papers here right now</GlassCard>
        : papers.map((p) => <PaperCard key={p.id} paper={p} conduct={conductButton(p)} onView={() => view(p)} />)}
    </div>
  )
}

/** The papers someone may conduct an exam with, by group. Groups they don't have are shown locked.
 *  `figures`: with the figures on top, for the tab; a new exam only needs the choice. */
export function PaperLibrary({ meta, figures = false }: { meta: ConductMeta; figures?: boolean }) {
  const [college, setCollege] = useState(meta.colleges.length === 1 ? String(meta.colleges[0].id) : "")
  const [open, setOpen] = useState<Open | null>(null)
  const [search, setSearch] = useState("")
  const [show, setShow] = useState("")
  const { data, failed, reload } = useGet<Library>(college ? `/exam-manage/library?college_id=${college}` : null)
  const groups = data?.groups.filter((g) => g.name.toLowerCase().includes(search.trim().toLowerCase()) && (!show || g.open === (show === "open")))
  const yours = data?.groups.filter((g) => g.open) ?? [], locked = (data?.groups.length ?? 0) - yours.length

  if (!meta.colleges.length) return <GlassCard className="py-12 text-center text-sm text-muted-foreground">You can&apos;t conduct exams right now. Ask CareerEzi to allow it.</GlassCard>
  return (
    <div className="space-y-5">
      {meta.colleges.length > 1 && (
        <GlassCard className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <Label htmlFor="library-college" className="flex-shrink-0">Which college is the exam for?</Label>
          <Select value={college} onValueChange={(v) => { setCollege(v); setOpen(null) }}>
            <SelectTrigger id="library-college" className="w-full sm:w-96"><SelectValue placeholder="Choose a college" /></SelectTrigger>
            <SelectContent>{meta.colleges.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </GlassCard>
      )}
      {!college ? <p className="py-8 text-center text-sm text-muted-foreground">Choose a college to see its papers.</p>
        : open ? <GroupPapers key={`${college}-${open === "own" ? open : open.id}`} open={open} collegeId={college} onBack={() => setOpen(null)} />
        : failed ? <GlassCard className="space-y-3 py-12 text-center text-sm text-muted-foreground"><p>Could not load the papers.</p><Button onClick={reload}>Try again</Button></GlassCard>
        : (
          <>
            {figures && data && (
              <div className={cn("grid grid-cols-2 gap-4", meta.own_papers ? "xl:grid-cols-4" : "xl:grid-cols-3")}>
                <AdminStatCard index={0} icon={FileText} label="Papers you can use" value={<Num value={yours.reduce((sum, g) => sum + g.papers, 0) + data.own} />} sub="Ready for an exam" />
                <AdminStatCard index={2} icon={Layers} label="Groups you have" value={<Num value={yours.length} />} sub={`of ${plural(data.groups.length, "group")}`} delay={0.07} />
                {meta.own_papers && <AdminStatCard index={1} icon={NotebookPen} label="My papers" value={<Num value={data.own} />} sub="Your own, marked ready" delay={0.14} />}
                <AdminStatCard index={3} icon={Lock} label="Locked groups" value={<Num value={locked} />} sub={locked ? "Ask CareerEzi to open them" : "You have every group"} delay={0.21} />
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <StatusPills label="Groups" value={show} onChange={setShow} options={[{ value: "", label: "All", count: data?.groups.length ?? 0 }, { value: "open", label: "You can use", count: yours.length }, { value: "locked", label: "Locked", count: locked }]} />
              {(data?.groups.length ?? 0) > 6 && <SearchBox value={search} onChange={setSearch} placeholder="Search groups..." />}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {!groups ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />) : (
                <>
                  {data!.own > 0 && !search && show !== "locked" && (
                    <button type="button" onClick={() => setOpen("own")} className="rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      <GlassCard hover className="group flex h-full items-center gap-3 p-4">
                        <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary"><NotebookPen className="h-5 w-5" /></span>
                        <span className="flex-1"><span className="block font-semibold text-foreground">My papers</span><span className="block text-sm text-soft-foreground">{plural(data!.own, "paper")}</span></span>
                        <Go />
                      </GlassCard>
                    </button>
                  )}
                  {groups.map((g) => g.open ? (
                    <button key={g.id} type="button" onClick={() => setOpen(g)} className="rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      <GlassCard hover className="group flex h-full items-center gap-3 p-4">
                        <GroupLogo group={g} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-foreground transition-colors group-hover:text-primary">{g.name}</span>
                          <span className="block text-sm text-soft-foreground">{plural(g.papers, "paper")}</span>
                          {g.description && <span className="line-clamp-1 text-xs text-muted-foreground">{g.description}</span>}
                        </span>
                        <Go />
                      </GlassCard>
                    </button>
                  ) : (
                    <GlassCard key={g.id} className="flex items-center gap-3 border-dashed bg-transparent p-4">
                      <GroupLogo group={g} className="opacity-50 grayscale" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-soft-foreground">{g.name}</span>
                        <span className="block text-sm text-muted-foreground">{plural(g.papers, "paper")} · Ask CareerEzi</span>
                      </span>
                      <Lock aria-label="Locked" className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                    </GlassCard>
                  ))}
                </>
              )}
            </div>
            {groups?.length === 0 && (search || show === "locked" || !data!.own) && <GlassCard className="py-12 text-center text-sm text-muted-foreground">{search ? "Nothing with this name" : show === "locked" ? "Nothing is locked: you have every group" : show === "open" ? "You have no groups yet. Ask CareerEzi to open one." : "There are no papers yet"}</GlassCard>}
          </>
        )}
    </div>
  )
}

/** Step 1 of a new exam: the paper. The rest is on the exam's own page. */
export function NewExamPage() {
  const { meta, failed, reload } = useConductMeta()
  const base = useExamBase()
  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground"><Link href={`${base}?tab=exams`}><ArrowLeft className="mr-1.5 h-4 w-4" />Exams</Link></Button>
        <h1 className="font-serif text-2xl font-bold text-foreground">New exam: choose a paper</h1>
        <p className="mt-1 text-sm text-muted-foreground">Next you choose the students, the time and the rules. Students see nothing until you schedule it.</p>
      </div>
      {failed ? <GlassCard className="space-y-3 py-12 text-center text-sm text-muted-foreground"><p>Could not load this page.</p><Button onClick={reload}>Try again</Button></GlassCard>
        : !meta ? <Skeleton className="h-64 rounded-xl" /> : <PaperLibrary meta={meta} />}
    </div>
  )
}
