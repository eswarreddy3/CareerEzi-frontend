"use client"

/**
 * Mock interview setup — round × what for × how, then the room opens in a NEW TAB.
 *
 * New tab is deliberate: the room goes full screen and drops all app chrome,
 * and a stray Back would otherwise abandon the session.
 *
 * Nothing is created here. "Start" explains what happens (full screen, time,
 * camera/mic check first) and opens /interview/new with the choices; the room
 * creates the session — and uses the day's quota — only when the student
 * presses Join after the device check. Backing out of the check is free.
 */

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import {
  BookOpenText, Briefcase, Building2, Camera, CheckCircle2, ClipboardList, Clock, Code2, FileText,
  HeartHandshake, Layers, Lightbulb, Lock, Maximize, Mic, Scale, ShieldCheck, Sparkles, Users,
  Volume2, Wrench, X,
} from "lucide-react"
import { toast } from "sonner"

import { GlassCard } from "@/components/glass-card"
import { SaarthiOrb } from "@/components/saarthi/orb"
import { CUSTOM_PREFIX, RolePicker } from "@/components/saarthi/role-picker"
import { bandTone } from "@/components/saarthi/readiness-ring"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  fetchInterviewHistory, fetchInterviewOptions, openInterviewRoom,
  type InterviewLevel, type InterviewOptions, type InterviewPersona, type InterviewRound,
  type InterviewSession, type InterviewTrack, type StartBody,
} from "@/lib/ai"
import { fetchJob, interviewLevelFor, type JobView } from "@/lib/jobs"
import { detectSpeechSupport } from "@/lib/speech"
import { cn } from "@/lib/utils"

type PickerTrack = Exclude<InterviewTrack, "job">

const TRACK_META: { key: PickerTrack; label: string; hint: string; icon: typeof Building2 }[] = [
  { key: "skill",   label: "Role",            hint: "Pick or type any role",      icon: Wrench },
  { key: "company", label: "Company",         hint: "Their real hiring rounds",   icon: Building2 },
  { key: "domain",  label: "Domain",          hint: "Data Science, Web Dev…",     icon: Layers },
  { key: "jd",      label: "Job description", hint: "Paste one you're applying to", icon: ClipboardList },
]

const ROUND_META: Record<InterviewRound, { icon: typeof Building2; hint: string; minutes: number; voiceOnly?: boolean }> = {
  technical:        { icon: Code2,          hint: "Fundamentals, your projects, problem solving", minutes: 15 },
  mixed:            { icon: Scale,          hint: "Behavioural first, technical in the middle",   minutes: 15 },
  hr:               { icon: HeartHandshake, hint: "Motivation, teamwork, real situations",        minutes: 12 },
  communication:    { icon: BookOpenText,   hint: "Intro, read aloud, repeat, just-a-minute",     minutes: 8, voiceOnly: true },
  group_discussion: { icon: Users,          hint: "You + 3 AI participants on a topic",           minutes: 12, voiceOnly: true },
}
const ROUND_TIPS: Record<InterviewRound, string[]> = {
  technical: [
    "Think out loud — the approach matters as much as the answer",
    "Tie answers to a project you actually built",
    "Say \"I'm not sure, but I'd try…\" instead of going silent",
  ],
  mixed: [
    "Answer behavioural questions as Situation → Action → Result",
    "Keep each answer to 1–2 minutes",
    "Back technical claims with a real example",
  ],
  hr: [
    "Use STAR: Situation, Task, Action, Result",
    "Know why this role and company, in two lines",
    "Be honest about a weakness and what you're doing about it",
  ],
  communication: [
    "Speak at a steady pace — about 120–150 words a minute",
    "Pause at commas and full stops when reading aloud",
    "In just-a-minute, keep talking: a short pause beats a filler",
  ],
  group_discussion: [
    "Open with a clear point if you can — initiating counts",
    "Build on others: \"Adding to Rohit's point…\"",
    "Bring in a quiet member and summarise at the end",
  ],
}
const ROUND_ORDER: InterviewRound[] = ["technical", "mixed", "hr", "communication", "group_discussion"]

const PERSONA_META: Record<InterviewPersona, { hint: string; emoji: string }> = {
  friendly: { hint: "Warm, encouraging", emoji: "🙂" },
  neutral:  { hint: "Professional, even", emoji: "😐" },
  strict:   { hint: "Brisk, pushes for detail", emoji: "🧐" },
}

const CODE_DEFAULT = ["dsa", "python", "java", "cpp", "backend-node", "fullstack"]
const MIN_JD = 80

export default function MockInterviewPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <MockInterviewSetup />
    </Suspense>
  )
}

function MockInterviewSetup() {
  const params = useSearchParams()
  const router = useRouter()
  const jobParam = params.get("job")

  const [options, setOptions] = useState<InterviewOptions | null>(null)
  const [history, setHistory] = useState<InterviewSession[]>([])
  const [loading, setLoading] = useState(true)
  const [denied, setDenied] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const [round, setRound] = useState<InterviewRound>("technical")
  const [track, setTrack] = useState<PickerTrack>("skill")
  const [trackRef, setTrackRef] = useState<string>("python")
  const [level, setLevel] = useState<InterviewLevel>("fresher")
  const [persona, setPersona] = useState<InterviewPersona>("neutral")
  const [resumeRef, setResumeRef] = useState<string>("none")
  const [codeOverride, setCodeOverride] = useState<boolean | null>(null)
  const [jdText, setJdText] = useState("")
  const [jdTitle, setJdTitle] = useState("")
  const [jdCompany, setJdCompany] = useState("")

  const [job, setJob] = useState<JobView | null>(null)
  const [jobLoading, setJobLoading] = useState(!!jobParam)
  const [support] = useState(() => detectSpeechSupport())

  const load = useCallback(async () => {
    try {
      const [o, h] = await Promise.all([fetchInterviewOptions(), fetchInterviewHistory()])
      setOptions(o); setHistory(h)
      if (o.resumes) setResumeRef((cur) => (cur === "none" ? o.resumes!.default : cur))
    } catch (e: any) {
      if (e?.response?.status === 403) setDenied(true)
      else toast.error("Could not load interview options")
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])
  // The room tab may have used an interview — refresh history/quota when coming back.
  useEffect(() => {
    const onFocus = () => { fetchInterviewHistory().then(setHistory).catch(() => {}); fetchInterviewOptions().then(setOptions).catch(() => {}) }
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [])

  // Saarthi's plan links here as ?round=hr|technical|group_discussion&company=<slug>
  // for a student preparing for that company, or &role=<name> for a job role. Applied once options arrive, and
  // only with values the options actually offer.
  const roundParam = params.get("round")
  const companyParam = params.get("company")
  const roleParam = params.get("role")
  const appliedParams = useRef(false)
  useEffect(() => {
    if (!options || appliedParams.current || jobParam) return
    appliedParams.current = true
    if (roundParam && options.rounds.some((r) => r.value === roundParam)) {
      setRound(roundParam as InterviewRound)
    }
    if (companyParam && options.tracks.company.some((c) => c.ref === companyParam)) {
      setTrack("company")
      setTrackRef(companyParam)
    } else if (roleParam) {
      setTrack("skill")
      setTrackRef(options.tracks.skill.find((s) => s.label.toLowerCase() === roleParam.toLowerCase())?.ref
        ?? CUSTOM_PREFIX + roleParam.slice(0, 60))
    }
  }, [options, roundParam, companyParam, roleParam, jobParam])

  useEffect(() => {
    if (!jobParam) { setJob(null); setJobLoading(false); return }
    setJobLoading(true)
    fetchJob(jobParam)
      .then((j) => { setJob(j); setLevel(interviewLevelFor(j)) })
      .catch(() => { toast.error("That job is no longer listed"); setJob(null) })
      .finally(() => setJobLoading(false))
  }, [jobParam])

  const scripted = round === "communication" || round === "group_discussion"
  const codeDefault = track === "skill" && !job && CODE_DEFAULT.includes(trackRef) && round === "technical"
  const codeOn = codeOverride ?? codeDefault
  const jdTooShort = !job && track === "jd" && jdText.trim().length < MIN_JD
  const voiceBlocked = !!ROUND_META[round].voiceOnly && !support.recognition

  const roleLabel = useMemo(() => {
    if (!options) return ""
    if (trackRef.startsWith(CUSTOM_PREFIX)) return trackRef.slice(CUSTOM_PREFIX.length)
    if (track === "skill") return options.tracks.skill.find((o) => o.ref === trackRef)?.label ?? ""
    if (track === "company" || track === "domain") return options.tracks[track].find((o) => o.ref === trackRef)?.label ?? ""
    return jdTitle || "Pasted job description"
  }, [options, track, trackRef, jdTitle])

  const title = round === "communication" ? "Communication round"
    : round === "group_discussion" ? "Group discussion"
    : job ? `${job.title} · ${job.company}` : roleLabel
  const minutes = job && !scripted ? 12 : ROUND_META[round].minutes
  const resumeLabel = options?.resumes?.items.find((r) => r.ref === resumeRef)?.label

  const ready = !voiceBlocked && (scripted || !!job || (track === "jd" ? !jdTooShort : !!trackRef))

  function startBody(): StartBody {
    const common = {
      level, round, persona,
      input_mode: support.recognition ? "voice" : "text",
      resume_ref: scripted ? undefined : resumeRef,
      code_pane: scripted || round === "hr" ? false : codeOn,
    }
    if (scripted) return { ...common, track: "skill", track_ref: track === "skill" ? trackRef : "python" }
    if (job) return { ...common, track: "job", track_ref: String(job.id), total_turns: 8 }
    if (track === "jd") {
      return { ...common, track: "jd",
               jd: { text: jdText, title: jdTitle.trim() || undefined, company: jdCompany.trim() || undefined } }
    }
    return { ...common, track, track_ref: trackRef }
  }

  function launch() {
    setConfirmOpen(false)
    openInterviewRoom(startBody(), { title, minutes })
  }

  if (loading) {
    return (
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Skeleton className="h-[560px] rounded-2xl" /><Skeleton className="hidden h-80 rounded-2xl xl:block" />
      </div>
    )
  }

  if (denied || !options) {
    return (
      <GlassCard className="p-10 text-center">
        <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-3 font-serif text-xl font-semibold">Not available</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your college doesn&apos;t have mock interviews enabled.</p>
      </GlassCard>
    )
  }

  const quota = options.quota
  const left = quota && quota.limit > 0 ? (quota.remaining ?? quota.limit - quota.used) : null
  const out = left !== null && left <= 0
  const resumes = options.resumes?.items ?? []
  const rounds = ROUND_ORDER.filter((r) => options.rounds.some((x) => x.value === r))
  const roundLabel = (r: InterviewRound) => options.rounds.find((x) => x.value === r)?.label ?? r
  const list = track === "company" || track === "domain" ? options.tracks[track] ?? [] : []
  let n = 1

  const summaryCard = (
    <GlassCard className="p-5">
      <p className="font-mono text-[10px] tracking-widest text-muted-foreground">YOUR SESSION</p>
      <p className="mt-1 truncate font-serif text-lg font-semibold">{title || "Choose what to practise"}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="chip chip-primary">{roundLabel(round)}</span>
        <span className="chip chip-neutral inline-flex items-center gap-1"><Clock className="h-3 w-3" />~{minutes} min</span>
        {!scripted && <span className="chip chip-neutral">{options.levels.find((l) => l.value === level)?.label}</span>}
        {!scripted && <span className="chip chip-neutral">{PERSONA_META[persona].emoji} {options.personas?.find((p) => p.value === persona)?.label}</span>}
        {!scripted && resumeRef !== "none" && resumeLabel && (
          <span className="chip chip-neutral inline-flex max-w-full items-center gap-1"><FileText className="h-3 w-3 shrink-0" /><span className="truncate">{resumeLabel}</span></span>
        )}
        {!scripted && round !== "hr" && codeOn && <span className="chip chip-coding">Coding</span>}
      </div>

      <ol className="mt-4 space-y-2.5 text-sm text-soft-foreground">
        <li className="flex gap-2"><Camera className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Camera &amp; mic check first — free, nothing is used up</li>
        <li className="flex gap-2"><Maximize className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Join → opens full screen in a new tab</li>
        <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Scored report with what to fix</li>
      </ol>

      <Button size="lg" className="mt-4 w-full" onClick={() => setConfirmOpen(true)} disabled={!ready || out}>
        <Sparkles className="mr-2 h-4 w-4" />Start
      </Button>
      <p className={cn("mt-2 text-center text-xs tabular-nums", out ? "text-warning" : "text-soft-foreground")}>
        {left === null ? "" : out ? "No interviews left today" : `${left} left today · counted only when you join`}
      </p>
      {voiceBlocked && (
        <p className="mt-2 text-center text-xs text-warning">This round needs speech recognition — use Chrome or Edge.</p>
      )}
    </GlassCard>
  )

  return (
    <div className="space-y-5 pb-24 xl:pb-0">
      {/* Hero */}
      <GlassCard className="overflow-hidden p-5 md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <SaarthiOrb mood="idle" size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-2xl font-bold md:text-3xl">Mock Interview</h1>
            <p className="mt-1 max-w-2xl text-sm text-soft-foreground">
              Practise the real thing — Saarthi interviews you out loud, reads your resume, and scores you
              honestly. Or try a communication round or a group discussion.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className={cn("chip inline-flex items-center gap-1", support.recognition ? "chip-success" : "chip-warning")}>
                <Mic className="h-3 w-3" />{support.recognition ? "Voice ready · hands-free" : "Voice unsupported — typing works"}
              </span>
              {options.neural_voice && (
                <span className="chip chip-coding inline-flex items-center gap-1"><Volume2 className="h-3 w-3" />Natural voice</span>
              )}
              <span className="chip chip-neutral inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" />Camera never leaves your device</span>
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px] xl:items-start">
        <div className="min-w-0 space-y-5">
          {/* 1. Round */}
          <GlassCard className="p-5">
            <Step n={n++} title="Choose a round" />
            <div className="mt-3 flex flex-wrap gap-2">
              {rounds.map((r) => {
                const m = ROUND_META[r]
                const blocked = !!m.voiceOnly && !support.recognition
                const on = round === r
                return (
                  <button key={r} onClick={() => setRound(r)} aria-pressed={on}
                    className={cn("group inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-all",
                      on ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-card/40 text-soft-foreground hover:border-primary/40 hover:text-foreground",
                      blocked && "opacity-60")}>
                    <m.icon className={cn("h-4 w-4", on ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
                    {roundLabel(r)}
                    {(r === "communication" || r === "group_discussion") && (
                      <span className="chip chip-coding px-1.5 py-0 text-[9px]">New</span>
                    )}
                  </button>
                )
              })}
            </div>
            <p className="mt-3 flex items-start gap-2 text-sm text-soft-foreground">
              <span className="chip chip-neutral inline-flex shrink-0 items-center gap-1"><Clock className="h-3 w-3" />~{ROUND_META[round].minutes} min</span>
              <span>
                {round === "group_discussion"
                  ? "A topic and a minute to think, then discuss with Ananya, Rohit and Meera (AI). Cut in when you have a point — observers mark initiation, content, listening and summarising."
                  : round === "communication"
                    ? "Six short speaking tasks like company verbal rounds — intro, read aloud, repeat, just-a-minute. Pace, pauses and reading accuracy are measured; accent is never judged."
                    : ROUND_META[round].hint}
              </span>
            </p>
          </GlassCard>

          {/* 2. What for — interview rounds only */}
          {!scripted && (
            <GlassCard className="p-5">
              <Step n={n++} title="What are you interviewing for?" />
              {jobParam ? (
                <div className="mt-3 flex items-start gap-3 rounded-xl border border-primary/40 bg-primary/5 p-3">
                  <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  {jobLoading ? <Skeleton className="h-10 flex-1" /> : job ? (
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{job.title}</p>
                      <p className="truncate text-xs text-soft-foreground">{job.company}</p>
                      {!!job.skills?.length && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {job.skills.slice(0, 6).map((s) => <span key={s} className="chip chip-neutral text-[10px]">{s}</span>)}
                        </div>
                      )}
                    </div>
                  ) : <p className="flex-1 text-sm text-muted-foreground">That job is no longer listed.</p>}
                  <Button variant="ghost" size="icon" onClick={() => router.replace("/mock-interview")} aria-label="Choose something else">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {TRACK_META.map((t) => (
                      <button key={t.key}
                        onClick={() => {
                          setTrack(t.key)
                          if (t.key === "company" || t.key === "domain") setTrackRef(options.tracks[t.key]?.[0]?.ref ?? "")
                          else if (t.key === "skill") setTrackRef(options.tracks.skill[0]?.ref ?? "")
                        }}
                        aria-pressed={track === t.key}
                        className={optionCls(track === t.key, "flex h-full flex-col p-3")}>
                        <Tick on={track === t.key} />
                        <t.icon className={cn("h-5 w-5", track === t.key ? "text-primary" : "text-muted-foreground")} />
                        <p className="mt-2 text-sm font-semibold leading-tight">{t.label}</p>
                        <p className="mt-1 text-xs leading-snug text-soft-foreground">{t.hint}</p>
                      </button>
                    ))}
                  </div>

                  <div className="mt-3">
                    {track === "skill" && (
                      <RolePicker options={options.tracks.skill} value={trackRef} onChange={setTrackRef} />
                    )}
                    {(track === "company" || track === "domain") && (
                      <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
                        {list.length ? list.map((o) => (
                          <button key={o.ref} onClick={() => setTrackRef(o.ref)}
                            aria-pressed={trackRef === o.ref}
                            className={cn("chip transition-all", trackRef === o.ref
                              ? "border-primary bg-primary text-primary-foreground" : "chip-neutral hover:border-primary/40")}>
                            {o.label}
                          </button>
                        )) : <p className="text-xs text-muted-foreground">Nothing set up for this yet — try another.</p>}
                      </div>
                    )}
                    {track === "jd" && (
                      <div className="space-y-2">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Input placeholder="Job title (optional)" value={jdTitle} onChange={(e) => setJdTitle(e.target.value)} maxLength={100} />
                          <Input placeholder="Company (optional)" value={jdCompany} onChange={(e) => setJdCompany(e.target.value)} maxLength={100} />
                        </div>
                        <Textarea placeholder="Paste the full job description — responsibilities, skills, qualifications…"
                          value={jdText} onChange={(e) => setJdText(e.target.value.slice(0, 8000))} className="min-h-[140px] text-sm" />
                        <p className={cn("text-xs", jdTooShort && jdText ? "text-warning" : "text-soft-foreground")}>
                          {jdTooShort
                            ? `Paste at least a few lines (${jdText.trim().length}/${MIN_JD} characters).`
                            : "Saarthi picks out the skills this job asks for and probes those. The text itself isn't stored."}
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </GlassCard>
          )}

          {/* 3. How — interview rounds only */}
          {!scripted && (
            <GlassCard className="p-5">
              <Step n={n++} title="Make it yours" />
              <div className="mt-3 grid gap-5 lg:grid-cols-2">
                <div>
                  <Label>Experience level</Label>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/40 p-1 sm:grid-cols-4">
                    {options.levels.map((l) => (
                      <button key={l.value} onClick={() => setLevel(l.value)}
                        aria-pressed={level === l.value}
                        className={cn("rounded-lg px-2 py-2 text-xs font-medium transition-colors",
                          level === l.value ? "bg-primary text-primary-foreground shadow-sm" : "text-soft-foreground hover:bg-background/60 hover:text-foreground")}>
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label>Resume on the interviewer&apos;s desk</Label>
                  {resumes.length > 0 && (
                    <Select value={resumeRef} onValueChange={setResumeRef}>
                      <SelectTrigger className="mt-1.5 w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {resumes.map((r) => (
                          <SelectItem key={r.ref} value={r.ref}>
                            <span className="flex items-center gap-2"><FileText className="h-3.5 w-3.5" />{r.label}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <p className="mt-1.5 text-xs text-soft-foreground">
                    {resumeRef === "none"
                      ? <>General questions only. Add projects on your <Link href="/career-profile" className="text-primary hover:underline">Career Profile</Link> to be asked about your own work.</>
                      : "Questions name your projects and skills. Contact details are never shared."}
                  </p>
                </div>

                <div className="lg:col-span-2">
                  <Label>Interviewer style</Label>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                    {(options.personas ?? []).map((p) => (
                      <button key={p.value} onClick={() => setPersona(p.value)}
                        aria-pressed={persona === p.value}
                        className={optionCls(persona === p.value, "p-3 pr-8")}>
                        <Tick on={persona === p.value} />
                        <p className="text-sm font-semibold">{PERSONA_META[p.value].emoji} {p.label}</p>
                        <p className="mt-0.5 text-xs leading-snug text-soft-foreground">{PERSONA_META[p.value].hint}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {round !== "hr" && (
                  <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors lg:col-span-2",
                    codeOn ? "border-coding/40 bg-coding/5" : "border-border")}>
                    <Switch checked={codeOn} onCheckedChange={(v) => setCodeOverride(v)} className="mt-0.5" />
                    <span>
                      <span className="flex items-center gap-1.5 text-sm font-semibold"><Code2 className="h-4 w-4 text-coding" />Coding questions</span>
                      <span className="mt-0.5 block text-xs text-soft-foreground">A code editor opens on those turns — write it and explain your approach out loud.</span>
                    </span>
                  </label>
                )}
              </div>
            </GlassCard>
          )}
        </div>

        {/* Summary: sticky on desktop */}
        <div className="hidden space-y-5 xl:sticky xl:top-4 xl:block">
          {summaryCard}
          <GlassCard className="p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="h-4 w-4 text-warning" />What interviewers look for
            </p>
            <ul className="mt-3 space-y-2.5">
              {ROUND_TIPS[round].map((t) => (
                <li key={t} className="flex gap-2 text-sm leading-snug text-soft-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{t}
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>
        <div className="xl:hidden">{summaryCard}</div>
      </div>

      {/* Mobile: Start always within reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur xl:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{title || "Choose what to practise"}</p>
            <p className="font-mono text-[10px] text-muted-foreground">
              {roundLabel(round)} · ~{minutes} min{left !== null ? ` · ${left} left today` : ""}
            </p>
          </div>
          <Button onClick={() => setConfirmOpen(true)} disabled={!ready || out}>
            <Sparkles className="mr-1.5 h-4 w-4" />Start
          </Button>
        </div>
      </div>

      {/* Before the room opens */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ready for your {round === "group_discussion" ? "group discussion" : "interview"}?</DialogTitle>
            <DialogDescription className="truncate">{title}</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2.5 text-sm">
            <li className="flex gap-2.5"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>It takes about <b>{minutes} minutes</b>. Find a quiet place where you won&apos;t be interrupted.</span></li>
            <li className="flex gap-2.5"><Maximize className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>Opens in a <b>new tab, full screen</b> — like a real video call.</span></li>
            <li className="flex gap-2.5"><Camera className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>A <b>camera &amp; mic check</b> comes first. Close it there and nothing is used up.</span></li>
            <li className="flex gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>Pressing <b>Join</b> uses 1 of today&apos;s interviews{left !== null ? ` (${left} left)` : ""}. Leaving midway ends it, like walking out of a real one.</span></li>
          </ul>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Not yet</Button>
            <Button onClick={launch}><Sparkles className="mr-1.5 h-4 w-4" />Open interview room</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History */}
      {!!history.length && (
        <GlassCard className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Past sessions</h2>
            <span className="font-mono text-[11px] text-muted-foreground">{history.length} recent</span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {history.map((h) => (
              <motion.div key={h.session_uid} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="flex items-center gap-3 rounded-xl border border-border p-3">
                <div className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full border font-mono text-sm font-bold tabular-nums",
                  h.status === "completed" && h.overall_score != null ? bandTone(h.overall_score) : "text-muted-foreground")}>
                  {h.status === "completed" && h.overall_score != null ? h.overall_score : "–"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {h.round_type === "group_discussion" ? `GD · ${h.gd?.topic ?? "Group discussion"}` : h.track_label}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {h.round_label} · {new Date(h.started_at).toLocaleDateString()}
                  </p>
                </div>
                {h.status === "completed" ? (
                  <Link href={`/interview/${h.session_uid}`} target="_blank" className="text-xs font-medium text-primary hover:underline">View</Link>
                ) : h.status === "in_progress" ? (
                  <Link href={`/interview/${h.session_uid}`} target="_blank" className="chip chip-warning">Resume</Link>
                ) : <span className="chip chip-neutral">Ended</span>}
              </motion.div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  )
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/15 font-mono text-sm font-semibold text-primary">{n}</span>
      <span className="text-lg font-semibold">{title}</span>
    </div>
  )
}

/** Selectable card: the selected one gets a solid border, ring, tint and a tick. */
const optionCls = (on: boolean, extra = "") => cn(
  "group relative rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
  on ? "border-primary bg-primary/10 ring-2 ring-primary/25 shadow-sm"
     : "border-border bg-card/40 hover:border-primary/40 hover:bg-secondary/50",
  extra,
)
function Tick({ on }: { on: boolean }) {
  return on ? <CheckCircle2 className="absolute right-2 top-2 h-4 w-4 text-primary" /> : null
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-semibold text-foreground">{children}</p>
}
