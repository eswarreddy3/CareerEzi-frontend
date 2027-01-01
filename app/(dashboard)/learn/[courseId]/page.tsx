"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  CheckCircle,
  CheckCircle2,
  XCircle,
  PlayCircle,
  Clock,
  ArrowRight,
  Loader2,
  BookOpen,
  Brain,
  ClipboardList,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  Star,
  Timer,
  FileText,
  RotateCcw,
  Copy,
  Check,
  ZoomIn,
  X,
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { saarthi } from "@/lib/saarthi-events"
import { fireStars, fireSchoolPride } from "@/lib/effects"
import { PointsBurst } from "@/components/points-burst"
import { GlassCard } from "@/components/glass-card"
import { ProgressRing } from "@/components/progress-ring"
import { Button } from "@/components/ui/button"
import { FeedbackModal } from "@/components/feedback-modal"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { lessonImage } from "@/lib/lesson-image"
import { youtubeId } from "@/lib/youtube"
import { LessonVideo } from "@/components/lesson-video"
import { toast } from "sonner"
import api from "@/lib/api"
import { useAuthStore } from "@/store/authStore"
import { DiceRoller } from "@/components/dice-roller"
import { COURSE_THEMES, getCourseTheme, type ThemeVariant } from "@/lib/course-themes"
import { CourseMascot } from "@/components/course-mascot"
import { ShowAnswerButton } from "@/components/show-answer-button"

interface McqQState {
  selected: number | null
  submitting: boolean
  result: { correct: boolean; correct_answer: number; explanation: string | null; points_earned: number; total_points: number } | null
  locked: boolean
  wrongTries: number
  revealed: boolean // asked for the answer after a few wrong tries
}

interface ApiMcqQuestion {
  id: number
  topic: string
  subtopic: string
  question: string
  options: string[]
  difficulty: "Easy" | "Medium" | "Hard"
  points: number
  explanation: string | null
  attempted: boolean
  selected_answer?: number
  is_correct?: boolean
  correct_answer?: number
}

interface ModuleAssignment {
  id: number
  level_id: number
  title: string
  course: string
  course_id: string
  icon: string
  duration_mins: number
  total_questions: number
  status: "pending" | "completed"
  max_score: number
  score: number
  is_locked: boolean
}

interface CourseLevel {
  id: number
  name: string
  order: number
  lesson_ids: number[]
}

interface Lesson {
  id: number
  title: string
  content?: string | null
  video_url?: string | null
  duration_mins: number
  order: number
  points: number
  is_completed: boolean
}

interface Course {
  id: string
  title: string
  description: string
  skills?: string[]
  difficulty: "Beginner" | "Intermediate" | "Advanced"
  icon_color: string
  total_lessons: number
  lessons_completed: number
  assessments_total: number
  assessments_done: number
  lessons: Lesson[]
  levels: CourseLevel[]
}

const difficultyColors = {
  Beginner: "chip chip-success",
  Intermediate: "chip chip-warning",
  Advanced: "chip chip-danger",
}

// ─── Copy button for code blocks ─────────────────────────────────────────────
function CopyCodeBlock({ code, lang, isOutput }: { code: string; lang: string; isOutput: boolean }) {
  const [copied, setCopied] = useState(false)
  const dotColor = LANG_DOT_MAP[lang] ?? 'bg-slate-400'
  const label = LANG_LABEL_MAP[lang] ?? (lang || null)

  function copy() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="relative my-5 rounded-2xl overflow-hidden shadow-lg group/code">
      {/* Header bar */}
      <div className={cn(
        'flex items-center justify-between px-4 py-2',
        isOutput ? 'bg-emerald-950/80 border-b border-emerald-900/50' : 'bg-[#161b22] border-b border-white/8'
      )}>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/70" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
          <div className="w-3 h-3 rounded-full bg-green-500/70" />
        </div>
        <div className="flex items-center gap-3">
          {label && (
            <div className="flex items-center gap-1.5">
              <div className={cn('w-2 h-2 rounded-full', dotColor)} />
              <span className={cn('text-[10px] font-mono font-semibold uppercase tracking-wider', isOutput ? 'text-emerald-400' : 'text-slate-400')}>{label}</span>
            </div>
          )}
          {!isOutput && (
            <button
              onClick={copy}
              className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-200 transition-colors opacity-0 group-hover/code:opacity-100"
            >
              {copied
                ? <><Check className="h-3 w-3 text-emerald-400" /><span className="text-emerald-400">Copied!</span></>
                : <><Copy className="h-3 w-3" /><span>Copy</span></>
              }
            </button>
          )}
        </div>
      </div>
      <pre className={cn(
        'p-4 overflow-x-auto text-sm font-mono leading-relaxed',
        isOutput ? 'bg-[#040810] text-emerald-400' : 'bg-[#0d1117] text-slate-200'
      )}>
        <code>{code}</code>
      </pre>
    </div>
  )
}

// ─── Zoomable image ───────────────────────────────────────────────────────────
// Renders at natural size (never upscaled/cropped), centered, height-capped —
// so the layout stays stable when the sidebar collapses and the column widens.
function ZoomableImage({ src: original, alt }: { src: string; alt: string }) {
  const [zoomed, setZoomed] = useState(false)
  const [failed, setFailed] = useState("")          // the picture whose .webp did not load
  const src = failed === original ? original : lessonImage(original)

  // Lightbox: Esc closes, page scroll locked while open
  useEffect(() => {
    if (!zoomed) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setZoomed(false) }
    document.addEventListener("keydown", onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [zoomed])

  return (
    <>
      <figure className="my-6 mx-auto w-fit max-w-full">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          title="Click to enlarge"
          className="group/img relative block rounded-xl overflow-hidden border border-border bg-muted/30 cursor-zoom-in transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(original)}
            className="block w-auto h-auto max-w-full max-h-[480px] object-contain"
          />
          <span className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-full border border-border bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm opacity-0 group-hover/img:opacity-100 transition-opacity">
            <ZoomIn className="h-3 w-3" /> Enlarge
          </span>
        </button>
        {alt && (
          <figcaption className="mt-2 text-center text-xs text-muted-foreground">{alt}</figcaption>
        )}
      </figure>

      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black/85 backdrop-blur-sm p-4 sm:p-8 cursor-zoom-out"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            title="Close (Esc)"
            onClick={() => setZoomed(false)}
            className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={src}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[92vw] rounded-lg object-contain shadow-2xl cursor-default"
          />
          {alt && (
            <p onClick={(e) => e.stopPropagation()} className="max-w-[80vw] text-center text-sm text-white/70 cursor-default">
              {alt}
            </p>
          )}
        </div>
      )}
    </>
  )
}

// ─── Memory Model diagram ─────────────────────────────────────────────────────
// Format per line: "varName | value | type"
function MemoryModelBlock({ content }: { content: string }) {
  const rows = content.trim().split('\n').filter(l => l.includes('|'))
  const TYPE_STYLES: Record<string, string> = {
    int:      'bg-blue-500/20 text-blue-300 border-blue-500/40',
    str:      'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    float:    'bg-amber-500/20 text-amber-300 border-amber-500/40',
    bool:     'bg-violet-500/20 text-violet-300 border-violet-500/40',
    list:     'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    dict:     'bg-pink-500/20 text-pink-300 border-pink-500/40',
    tuple:    'bg-orange-500/20 text-orange-300 border-orange-500/40',
    set:      'bg-rose-500/20 text-rose-300 border-rose-500/40',
    NoneType: 'bg-slate-500/20 text-slate-400 border-slate-500/40',
  }
  return (
    <div className="my-5 rounded-2xl overflow-hidden border border-primary/25 bg-gradient-to-br from-primary/5 to-transparent shadow-lg">
      <div className="bg-primary/10 px-4 py-2.5 flex items-center gap-2 border-b border-primary/20">
        <span className="text-base">🧠</span>
        <span className="text-[11px] font-bold uppercase tracking-widest text-primary">Python Memory Model</span>
        <span className="text-[10px] text-muted-foreground ml-auto font-mono">RAM visualization</span>
      </div>
      <div className="p-4 space-y-2.5">
        <div className="grid grid-cols-[minmax(120px,auto)_28px_1fr_70px] gap-2 text-[9px] font-bold uppercase tracking-widest text-muted-foreground px-1">
          <span>Variable</span><span></span><span>Value stored</span><span>Type</span>
        </div>
        {rows.map((row, idx) => {
          const [name, value, type] = row.split('|').map(p => p.trim())
          const tc = TYPE_STYLES[type] ?? 'bg-secondary text-muted-foreground border-border'
          return (
            <motion.div key={idx}
              initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.06 }}
              className="grid grid-cols-[minmax(120px,auto)_28px_1fr_70px] gap-2 items-center"
            >
              <div className="bg-secondary/70 border border-border rounded-lg px-3 py-2 font-mono text-[13px] font-semibold text-foreground break-all">
                {name}
              </div>
              <div className="flex items-center justify-center text-primary font-bold text-base">→</div>
              <div className="bg-[#0d1117] border border-primary/30 rounded-lg px-3 py-2 font-mono text-[13px] text-primary break-all">
                {value}
              </div>
              <div className={cn('text-center rounded-full px-2 py-1 text-[9px] font-bold border', tc)}>
                {type}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Interactive Quiz ──────────────────────────────────────────────────────────
// Format: first line = question, then "- Option text" (append ✓ to correct one)
function QuizBlock({ content }: { content: string }) {
  const [selected, setSelected] = useState<number | null>(null)
  const lines = content.trim().split('\n').filter(l => l.trim())
  const question = lines[0]
  const options = lines.slice(1).filter(l => l.startsWith('- ')).map(l => {
    const text = l.slice(2)
    const isCorrect = text.trimEnd().endsWith('✓')
    return { text: isCorrect ? text.trimEnd().slice(0, -1).trim() : text.trim(), isCorrect }
  })
  const correctIdx = options.findIndex(o => o.isCorrect)
  const answered = selected !== null
  const isRight = selected === correctIdx
  return (
    <div className="my-5 rounded-2xl overflow-hidden border border-coding/30 bg-coding/5 shadow-lg">
      <div className="bg-coding/10 px-4 py-2.5 flex items-center gap-2 border-b border-coding/20">
        <span className="text-base">🧩</span>
        <span className="text-[11px] font-bold uppercase tracking-widest text-coding">Quick Check</span>
        {answered && (
          <span className={cn('chip ml-auto text-[10px]', isRight ? 'chip-success' : 'chip-danger')}>
            {isRight ? 'Correct' : 'Not quite — correct answer highlighted'}
          </span>
        )}
      </div>
      <div className="px-4 pt-3 pb-4 space-y-3">
        <p className="text-sm font-medium text-foreground leading-relaxed">{renderInline(question)}</p>
        <div className="grid gap-2">
          {options.map((opt, idx) => {
            const alpha = String.fromCharCode(65 + idx)
            let rowCls = 'border border-border bg-secondary/30 hover:bg-secondary/60 hover:border-primary/40 cursor-pointer'
            let dotCls = 'border-border text-muted-foreground bg-transparent'
            if (answered) {
              if (idx === correctIdx)  { rowCls = 'border opt-correct cursor-default'; dotCls = 'opt-correct-fill' }
              else if (idx === selected){ rowCls = 'border opt-wrong cursor-default';   dotCls = 'opt-wrong-fill' }
              else                      { rowCls = 'border border-border bg-transparent opacity-60 cursor-default' }
            }
            return (
              <button key={idx} onClick={() => !answered && setSelected(idx)}
                className={cn('rounded-xl px-4 py-2.5 text-left text-sm text-foreground/90 transition-colors duration-200 flex items-center gap-3 w-full', rowCls)}
              >
                <span className={cn('w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-semibold flex-shrink-0 transition-colors', dotCls)}>
                  {answered && idx === correctIdx ? '✓' : answered && idx === selected && !isRight ? '✗' : alpha}
                </span>
                {opt.text}
              </button>
            )
          })}
        </div>
        {!answered && <p className="text-[10px] text-muted-foreground text-center">↑ Pick an option to test yourself</p>}
      </div>
    </div>
  )
}

// ─── Good vs Bad side-by-side ─────────────────────────────────────────────────
// Lines starting with "✓ " = good, "✗ " = bad
function CompareBlock({ content }: { content: string }) {
  const lines = content.trim().split('\n').filter(l => l.trim())
  const good = lines.filter(l => l.startsWith('✓ ')).map(l => l.slice(2))
  const bad  = lines.filter(l => l.startsWith('✗ ')).map(l => l.slice(2))
  return (
    <div className="my-5 rounded-2xl overflow-hidden border border-border shadow-lg">
      <div className="grid grid-cols-2 divide-x divide-border">
        <div>
          <div className="bg-success/15 px-4 py-2.5 flex items-center gap-2 border-b border-success/20">
            <span className="text-success font-bold text-sm">✓</span>
            <span className="text-[11px] font-bold uppercase tracking-widest text-success">Do This</span>
          </div>
          <div className="p-3 space-y-1.5">
            {good.map((line, i) => (
              <div key={i} className="font-mono text-xs bg-success/10 text-success px-3 py-2 rounded-lg border border-success/20 break-all">
                {line}
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="bg-danger/15 px-4 py-2.5 flex items-center gap-2 border-b border-danger/20">
            <span className="text-danger font-bold text-sm">✗</span>
            <span className="text-[11px] font-bold uppercase tracking-widest text-danger">Avoid This</span>
          </div>
          <div className="p-3 space-y-1.5">
            {bad.map((line, i) => (
              <div key={i} className="font-mono text-xs bg-danger/10 text-danger px-3 py-2 rounded-lg border border-danger/20 break-all">
                {line}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Fun Fact ─────────────────────────────────────────────────────────────────
function FunFactBlock({ content }: { content: string }) {
  return (
    <div className="my-5 rounded-2xl overflow-hidden border border-warning/30 bg-warning/5 shadow-lg">
      <div className="bg-warning/10 px-4 py-2.5 flex items-center gap-2 border-b border-warning/20">
        <span className="text-base">🎉</span>
        <span className="text-[11px] font-bold uppercase tracking-widest text-warning">Did You Know?</span>
      </div>
      <div className="px-4 py-3 space-y-1">
        {content.trim().split('\n').filter(l => l.trim()).map((line, i) => (
          <p key={i} className="text-sm text-foreground/90 leading-relaxed">{renderInline(line)}</p>
        ))}
      </div>
    </div>
  )
}

// These are referenced by components above, defined before renderInline
const LANG_LABEL_MAP: Record<string, string> = {
  python: 'Python', bash: 'Terminal', shell: 'Terminal',
  javascript: 'JavaScript', js: 'JavaScript', ts: 'TypeScript',
  typescript: 'TypeScript', sql: 'SQL', json: 'JSON',
  html: 'HTML', css: 'CSS', output: 'Output',
}
const LANG_DOT_MAP: Record<string, string> = {
  python: 'bg-blue-400', bash: 'bg-gray-400', shell: 'bg-gray-400',
  javascript: 'bg-yellow-400', js: 'bg-yellow-400', typescript: 'bg-blue-500',
  ts: 'bg-blue-500', sql: 'bg-orange-400', json: 'bg-green-400',
  html: 'bg-orange-500', css: 'bg-blue-300', output: 'bg-emerald-400',
}

// ─── Inline renderer: bold + inline-code ─────────────────────────────────────
function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\!\[[^\]]*\]\([^)]+\))/)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
      return (
        <code key={i} className="bg-primary/10 px-1.5 py-0.5 rounded-md text-[11px] font-mono text-primary border border-primary/20">
          {part.slice(1, -1)}
        </code>
      )
    const imgM = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/)
    if (imgM)
      return <img key={i} src={imgM[2]} alt={imgM[1]} className="inline-block h-5 align-middle mx-0.5 rounded" />
    return <span key={i}>{part}</span>
  })
}

// ─── Custom block config ──────────────────────────────────────────────────────
const BLOCK_CFG = {
  scenario: {
    bg: 'bg-gradient-to-br from-[rgba(0,212,200,0.08)] to-[rgba(0,212,200,0.03)]',
    border: 'border border-primary/30 border-l-[4px] border-l-primary',
    icon: '📍',
    label: 'Real Scenario',
    labelClass: 'text-primary',
    headerBg: 'bg-primary/10',
  },
  insight: {
    bg: 'bg-warning/5',
    border: 'border border-warning/30 border-l-[4px] border-l-warning',
    icon: '💡',
    label: 'Real World Insight',
    labelClass: 'text-warning',
    headerBg: 'bg-warning/10',
  },
  challenge: {
    bg: 'bg-coding/5',
    border: 'border border-coding/30 border-l-[4px] border-l-coding',
    icon: '🚀',
    label: 'Challenge',
    labelClass: 'text-coding',
    headerBg: 'bg-coding/10',
  },
  mistake: {
    bg: 'bg-danger/5',
    border: 'border border-danger/30 border-l-[4px] border-l-danger',
    icon: '⚠️',
    label: 'Common Mistake',
    labelClass: 'text-danger',
    headerBg: 'bg-danger/10',
  },
  tip: {
    bg: 'bg-success/5',
    border: 'border border-success/30 border-l-[4px] border-l-success',
    icon: '✨',
    label: 'Pro Tip',
    labelClass: 'text-success',
    headerBg: 'bg-success/10',
  },
  definition: {
    bg: 'bg-coding/5',
    border: 'border border-coding/30 border-l-[4px] border-l-coding',
    icon: '📖',
    label: 'Definition',
    labelClass: 'text-coding',
    headerBg: 'bg-coding/10',
  },
  note: {
    bg: 'bg-warning/5',
    border: 'border border-warning/30 border-l-[4px] border-l-warning',
    icon: '📌',
    label: 'Note',
    labelClass: 'text-warning',
    headerBg: 'bg-warning/10',
  },
} as const

// LANG_LABEL and LANG_DOT are defined above as LANG_LABEL_MAP / LANG_DOT_MAP (used by CopyCodeBlock)
const LANG_LABEL = LANG_LABEL_MAP
const LANG_DOT = LANG_DOT_MAP

// ─── Block content renderer (supports code fences + inline formatting) ────────
function renderBlockLines(lines: string[], baseKey: number): React.ReactNode[] {
  const result: React.ReactNode[] = []
  let k = baseKey * 10000
  let j = 0
  while (j < lines.length) {
    const line = lines[j]
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim().toLowerCase()
      const codeLines: string[] = []
      j++
      while (j < lines.length && !lines[j].startsWith('```')) { codeLines.push(lines[j]); j++ }
      const isOutput = lang === 'output'
      result.push(
        <CopyCodeBlock key={k++} code={codeLines.join('\n')} lang={lang} isOutput={isOutput} />
      )
    } else if (line.trim() === '') {
      result.push(<div key={k++} className="h-1" />)
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      result.push(
        <div key={k++} className="flex items-start gap-2.5 text-sm my-1">
          <span className="text-primary mt-1 flex-shrink-0 text-xs">◆</span>
          <span className="text-foreground/90 leading-relaxed">{renderInline(line.slice(2))}</span>
        </div>
      )
    } else if (/^\d+\.\s/.test(line)) {
      const m = line.match(/^(\d+)\.\s(.+)/)
      if (m) result.push(
        <div key={k++} className="flex items-start gap-2.5 text-sm my-1">
          <span className="bg-primary/20 text-primary font-mono font-bold text-[10px] rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">{m[1]}</span>
          <span className="text-foreground/90 leading-relaxed">{renderInline(m[2])}</span>
        </div>
      )
    } else {
      result.push(
        <p key={k++} className="text-sm text-foreground/90 leading-relaxed">{renderInline(line)}</p>
      )
    }
    j++
  }
  return result
}

// ─── Main content renderer ────────────────────────────────────────────────────
function renderContent(content: string): React.ReactNode[] {
  const lines = content.split('\n')
  const elements: React.ReactNode[] = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i]

    // Custom blocks: :::type … :::
    const blockMatch = line.match(/^:::(\w+)$/)
    if (blockMatch) {
      const type = blockMatch[1]
      const blockLines: string[] = []
      i++
      while (i < lines.length && lines[i].trim() !== ':::') { blockLines.push(lines[i]); i++ }
      const blockContent = blockLines.join('\n')

      // New interactive visual blocks
      if (type === 'memorymodel') { elements.push(<MemoryModelBlock key={key++} content={blockContent} />); i++; continue }
      if (type === 'quiz')        { elements.push(<QuizBlock        key={key++} content={blockContent} />); i++; continue }
      if (type === 'compare')     { elements.push(<CompareBlock     key={key++} content={blockContent} />); i++; continue }
      if (type === 'funfact')     { elements.push(<FunFactBlock     key={key++} content={blockContent} />); i++; continue }

      const cfg = BLOCK_CFG[type as keyof typeof BLOCK_CFG]
      if (cfg) {
        elements.push(
          <div key={key++} className={cn('rounded-2xl my-5 overflow-hidden', cfg.bg, cfg.border)}>
            <div className={cn('flex items-center gap-2 px-4 py-2.5', cfg.headerBg)}>
              <span className="text-base leading-none">{cfg.icon}</span>
              <span className={cn('text-[11px] font-bold uppercase tracking-widest', cfg.labelClass)}>{cfg.label}</span>
            </div>
            <div className="px-4 py-3 space-y-1.5">{renderBlockLines(blockLines, key)}</div>
          </div>
        )
      }
      i++; continue
    }

    // Images: ![alt](url)
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/)
    if (imgMatch) {
      elements.push(<ZoomableImage key={key++} alt={imgMatch[1]} src={imgMatch[2]} />)
      i++; continue
    }

    // Fenced code blocks
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim().toLowerCase()
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) { codeLines.push(lines[i]); i++ }
      const isOutput = lang === 'output'
      elements.push(
        <CopyCodeBlock key={key++} code={codeLines.join('\n')} lang={lang} isOutput={isOutput} />
      )
      i++; continue
    }

    // Headings
    if (line.startsWith('### ')) {
      elements.push(
        <h3 key={key++} className="flex items-center gap-2 text-sm font-bold text-foreground mt-6 mb-2">
          <span className="w-1 h-4 rounded-full bg-primary/60 flex-shrink-0" />
          {renderInline(line.slice(4))}
        </h3>
      )
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2 key={key++} className="text-base font-bold text-foreground mt-8 mb-3 font-serif flex items-center gap-3">
          <span className="w-1 h-5 rounded-full bg-primary flex-shrink-0" />
          <span>{renderInline(line.slice(3))}</span>
        </h2>
      )
    } else if (line.startsWith('# ')) {
      // Skip h1 — the lesson header already renders the title from the DB
    }
    // Blockquote
    else if (line.startsWith('> ')) {
      elements.push(
        <blockquote key={key++} className="flex items-start gap-3 bg-secondary/30 rounded-xl px-4 py-3 my-3 border-l-4 border-primary/50">
          <span className="text-primary/60 text-lg leading-none mt-0.5">"</span>
          <p className="text-sm text-foreground/80 italic leading-relaxed">{renderInline(line.slice(2))}</p>
        </blockquote>
      )
    }
    // Unordered list
    else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <div key={key++} className="flex items-start gap-3 text-sm my-1.5 ml-1">
          <span className="w-5 h-5 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center flex-shrink-0 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
          </span>
          <span className="text-foreground/90 leading-relaxed">{renderInline(line.slice(2))}</span>
        </div>
      )
    }
    // Ordered list
    else if (/^\d+\.\s/.test(line)) {
      const m = line.match(/^(\d+)\.\s(.+)/)
      if (m) elements.push(
        <div key={key++} className="flex items-start gap-3 text-sm my-1.5 ml-1">
          <span className="w-5 h-5 rounded-full bg-primary/20 text-primary font-bold text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5 flex-shrink-0">{m[1]}</span>
          <span className="text-foreground/90 leading-relaxed">{renderInline(m[2])}</span>
        </div>
      )
    }
    // Table
    else if (line.startsWith('| ')) {
      const tableLines: string[] = [line]
      i++
      while (i < lines.length && lines[i].startsWith('|')) { tableLines.push(lines[i]); i++ }
      // Split on cell delimiters, treating a backslash-escaped \| as literal text.
      // Needed for content that documents pipe characters (e.g. DAX's || operator).
      const splitRow = (r: string) =>
        r.split('|')
          .reduce<string[]>((acc, part) => {
            const prev = acc[acc.length - 1]
            if (prev !== undefined && prev.endsWith('\\')) acc[acc.length - 1] = prev.slice(0, -1) + '|' + part
            else acc.push(part)
            return acc
          }, [])
          .filter(Boolean)
          .map(c => c.trim())
      const headers = splitRow(tableLines[0])
      const rows = tableLines.slice(2).map(splitRow)
      elements.push(
        <div key={key++} className="overflow-x-auto my-5 rounded-2xl border border-border shadow-sm">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-primary/10 to-secondary/60">
                {headers.map((h, j) => (
                  <th key={j} className="text-left py-3 px-4 text-primary font-semibold text-xs uppercase tracking-wide border-b border-border">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, j) => (
                <tr key={j} className={cn("border-b border-border transition-colors last:border-0", j % 2 === 0 ? "bg-secondary/10" : "bg-transparent", "hover:bg-primary/5")}>
                  {row.map((cell, k) => (
                    <td key={k} className="py-2.5 px-4 text-foreground/90 text-sm">{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
      continue
    }
    // Empty line
    else if (line.trim() === '') {
      elements.push(<div key={key++} className="h-1.5" />)
    }
    // Paragraph
    else {
      elements.push(
        <p key={key++} className="text-sm text-foreground/85 leading-7 my-0.5">
          {renderInline(line)}
        </p>
      )
    }

    i++
  }
  return elements
}

export default function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const router = useRouter()
  const { user, updateUser } = useAuthStore()

  const contentPanelRef = useRef<HTMLDivElement>(null)
  const lessonCardRef   = useRef<HTMLDivElement>(null)
  const [lessonScrollPct, setLessonScrollPct] = useState(0)

  const [course, setCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null)
  // Lesson text by lesson order, sent only after the server has checked access
  const [lessonTexts, setLessonTexts] = useState<Record<number, string> | null>(null)
  const [lessonTextsFailed, setLessonTextsFailed] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [expandedModules, setExpandedModules] = useState<number[]>([])
  const [lessonCompleteAnim, setLessonCompleteAnim] = useState(false)
  const [earnedPoints, setEarnedPoints] = useState(0)
  const [showPointsBurst, setShowPointsBurst] = useState(false)

  const [activeTab, setActiveTab] = useState<"lessons" | "practice" | "assignment">("lessons")
  const [mcqLessonCounts, setMcqLessonCounts] = useState<Record<string, number>>({})
  const [mascotCollapsed, setMascotCollapsed] = useState(false)

  // Inline MCQ state
  const [mcqTopic, setMcqTopic] = useState<{ lessonId: number; lessonTitle: string } | null>(null)
  const [mcqQuestions, setMcqQuestions] = useState<ApiMcqQuestion[]>([])
  const [mcqLoading, setMcqLoading] = useState(false)
  const [mcqPage, setMcqPage] = useState(1)
  const MCQ_PAGE_SIZE = 5
  const [mcqQStates, setMcqQStates] = useState<McqQState[]>([])
  const [moduleAssignments, setModuleAssignments] = useState<ModuleAssignment[]>([])
  const [assignmentsLoaded, setAssignmentsLoaded] = useState(false)
  const [panelOpen, setPanelOpen] = useState(true)

  // ── Course world theme (dice roller) ────────────────────────────────────────
  const [themeIndex, setThemeIndex] = useState(0)
  const [themeFlash, setThemeFlash] = useState(false)

  const MCQ_LETTERS = ["A", "B", "C", "D", "E"]

  const loadLessonTexts = useCallback(async () => {
    setLessonTexts(null)
    setLessonTextsFailed(false)
    try {
      // Served by this site, not the backend. Going through `api` sends the token
      // and refreshes it when it has expired.
      const { data } = await api.get(`/api/lesson-content/${encodeURIComponent(courseId)}`, { baseURL: "" })
      if (!data?.lessons) throw new Error("no lessons in response")
      setLessonTexts(data.lessons)
    } catch {
      setLessonTextsFailed(true)
    }
  }, [courseId])

  useEffect(() => { loadLessonTexts() }, [loadLessonTexts])

  useEffect(() => {
    if (activeTab !== "practice" || !courseId) return
    api.get(`/mcq/lesson-counts?course_id=${courseId}`)
      .then(res => setMcqLessonCounts(res.data))
      .catch(() => {})
  }, [activeTab, courseId])

  // Load saved theme index from localStorage
  useEffect(() => {
    if (!courseId) return
    try {
      const saved = localStorage.getItem(`careerezi-theme-${courseId}`)
      if (saved !== null) {
        const idx = parseInt(saved, 10)
        const variants = COURSE_THEMES[courseId]?.variants
        if (!isNaN(idx) && variants && idx < variants.length) {
          setThemeIndex(idx)
        }
      }
    } catch {}
  }, [courseId])

  function normalizeMcqQuestions(raw: any[]): ApiMcqQuestion[] {
    return raw.map(q => ({
      ...q,
      options: [q.option_a, q.option_b, q.option_c, q.option_d, q.option_e].filter(Boolean),
      selected_answer: q.selected_answer != null ? MCQ_LETTERS.indexOf(q.selected_answer) : undefined,
      correct_answer: q.correct_option != null ? MCQ_LETTERS.indexOf(q.correct_option) : undefined,
    }))
  }

  async function openMcqTopic(lessonId: number, lessonTitle: string) {
    setMcqTopic({ lessonId, lessonTitle })
    setMcqQuestions([])
    setMcqQStates([])
    setMcqPage(1)
    setMcqLoading(true)
    try {
      const res = await api.get(`/mcq/questions?lesson_id=${lessonId}`)
      const normalized = normalizeMcqQuestions(res.data)
      setMcqQuestions(normalized)
      setMcqQStates(normalized.map((q) => ({
        selected: q.attempted ? (q.selected_answer ?? null) : null,
        submitting: false,
        result: q.attempted ? {
          correct: q.is_correct ?? false,
          correct_answer: q.correct_answer ?? -1,
          explanation: q.explanation ?? null,
          points_earned: 0,
          total_points: 0,
        } : null,
        locked: q.attempted && (q.is_correct ?? false),
        wrongTries: q.attempted && !q.is_correct ? 1 : 0,
        revealed: false,
      })))
    } catch {
      toast.error("Failed to load questions")
      setMcqTopic(null)
    } finally {
      setMcqLoading(false)
    }
  }

  function updateMcqQState(index: number, patch: Partial<McqQState>) {
    setMcqQStates((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  async function handleMcqAnswer(qIndex: number, optionIndex: number) {
    const state = mcqQStates[qIndex]
    if (!state || state.locked || state.submitting) return
    updateMcqQState(qIndex, { selected: optionIndex, submitting: true })
    const q = mcqQuestions[qIndex]
    try {
      const res = await api.post("/mcq/answer", {
        question_id: q.id,
        selected_answer: MCQ_LETTERS[optionIndex],
      })
      const result = res.data
      const correctIndex = MCQ_LETTERS.indexOf(result.correct_option)
      updateMcqQState(qIndex, {
        submitting: false,
        result: { ...result, correct_answer: correctIndex },
        locked: result.correct,
        wrongTries: state.wrongTries + (result.correct ? 0 : 1),
      })
      updateUser({ points: result.total_points })
      if (result.correct) {
        toast.success(`Correct!${result.points_earned > 0 ? ` +${result.points_earned} pts` : ""}`)
      } else {
        toast.error("Incorrect — try again")
      }
    } catch {
      updateMcqQState(qIndex, { submitting: false, selected: null })
      toast.error("Failed to submit answer")
    }
  }

  function mcqTryAgain(qIndex: number) {
    updateMcqQState(qIndex, { selected: null, result: null, locked: false })
  }

  useEffect(() => {
    api.get(`/learn/courses/${courseId}`)
      .then((res) => {
        const data: Course = res.data
        setCourse(data)
        if (data.levels?.length > 0) {
          setExpandedModules(data.levels.map(lv => lv.id))
        }
        // The lesson a link asks for (?lesson=id, from Saarthi's daily path),
        // else the first incomplete lesson, or the first lesson
        const asked = Number(new URLSearchParams(window.location.search).get("lesson"))
        const first = data.lessons.find(l => l.id === asked)
          ?? data.lessons.find(l => !l.is_completed) ?? data.lessons[0]
        setActiveLesson(first ?? null)
      })
      .catch(() => {
        toast.error("Failed to load course")
        router.push("/learn")
      })
      .finally(() => setLoading(false))
  }, [courseId])

  useEffect(() => {
    api.get("/assignments/list")
      .then((res) => {
        const filtered = (res.data as ModuleAssignment[]).filter(a => a.course_id === courseId)
        setModuleAssignments(filtered)
        setAssignmentsLoaded(true)
      })
      .catch(() => {/* silently fail — assignment tab will be empty */})
  }, [courseId])

  // Scroll content panel to top on every lesson change
  useEffect(() => {
    if (activeLesson) {
      contentPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [activeLesson?.id])

  // Lesson scroll progress (drives the thin bar at the top of the lesson card)
  useEffect(() => {
    setLessonScrollPct(0)
    function onScroll() {
      const card = lessonCardRef.current
      if (!card) return
      const rect = card.getBoundingClientRect()
      const scrollable = rect.height - window.innerHeight
      if (scrollable <= 0) { setLessonScrollPct(100); return }
      setLessonScrollPct(Math.round(Math.min(100, Math.max(0, (-rect.top / scrollable) * 100))))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [activeLesson?.id])

  async function markComplete() {
    if (!activeLesson || activeLesson.is_completed) return
    setCompleting(true)
    try {
      const res = await api.post(`/learn/lessons/${activeLesson.id}/complete`)
      const { points_earned, total_points, course_completion_bonus, domain_completion_bonus } = res.data

      // Update local state
      setCourse(prev => {
        if (!prev) return prev
        const updated = prev.lessons.map(l =>
          l.id === activeLesson.id ? { ...l, is_completed: true } : l
        )
        return { ...prev, lessons: updated, lessons_completed: prev.lessons_completed + 1 }
      })
      setActiveLesson(prev => prev ? { ...prev, is_completed: true } : prev)

      updateUser({ points: total_points })

      fireStars()
      // Tell Saarthi. Zero tokens — she reacts from a local line bank.
      saarthi.emit("lesson_complete", { title: activeLesson?.title ?? "" })
      setLessonCompleteAnim(true)
      setEarnedPoints(points_earned > 0 ? points_earned : 10)
      setShowPointsBurst(true)
      setTimeout(() => setLessonCompleteAnim(false), 2000)

      if (points_earned > 0) {
        toast.success(`Lesson complete! +${points_earned} pts`)
      } else {
        toast.success("Lesson marked complete")
      }

      if (course_completion_bonus > 0) {
        setTimeout(() => {
          fireSchoolPride()
          saarthi.emit("course_complete", { title: course?.title ?? "" })
          toast.success(`Course complete! +${course_completion_bonus} bonus pts 🎓`, {
            description: "Fynity is issuing your certificate — it'll be emailed to you shortly.",
            duration: 8000,
            action: { label: "View", onClick: () => router.push("/certificates") },
          })
        }, 1200)
      }
      if (domain_completion_bonus > 0) {
        setTimeout(() => {
          fireSchoolPride()
          toast.success(`Domain mastered! +${domain_completion_bonus} bonus pts 🎓`, {
            description: "Your Fynity domain certificate is on its way to your inbox.",
            duration: 8000,
            action: { label: "View", onClick: () => router.push("/certificates") },
          })
        }, 2400)
      }

      // Auto-advance to next lesson
      const currentIdx = course!.lessons.findIndex(l => l.id === activeLesson.id)
      const next = course!.lessons[currentIdx + 1]
      if (next) {
        setTimeout(() => setActiveLesson(next), 800)
      }
    } catch {
      toast.error("Failed to mark lesson complete")
    } finally {
      setCompleting(false)
    }
  }

  function handleRoll(newIndex: number, variant: ThemeVariant) {
    setThemeFlash(true)
    setTimeout(() => setThemeFlash(false), 600)
    setThemeIndex(newIndex)
    try {
      localStorage.setItem(`careerezi-theme-${courseId}`, String(newIndex))
    } catch {}
  }

  const currentTheme = getCourseTheme(courseId, themeIndex)
  const hasTheme = Boolean(currentTheme && COURSE_THEMES[courseId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    )
  }

  if (!course) return null

  // Progress counts lessons + assignment levels (the certificate criteria),
  // so the page never claims 100% while an assessment is still pending.
  const progressUnitsTotal = course.total_lessons + (course.assessments_total ?? 0)
  const progressUnitsDone = course.lessons_completed + (course.assessments_done ?? 0)
  const progress = progressUnitsTotal > 0
    ? Math.round((progressUnitsDone / progressUnitsTotal) * 100)
    : 0

  const activeIdx = course.lessons.findIndex(l => l.id === activeLesson?.id)

  // ── Module definitions derived from course levels (DB-driven) ────────────
  const MODULE_STYLES = [
    { emoji: "🌱", bar: "bg-success" },
    { emoji: "⚙️",  bar: "bg-warning" },
    { emoji: "🚀", bar: "bg-coding"  },
    { emoji: "🎯", bar: "bg-primary" },
    { emoji: "💡", bar: "bg-coral"   },
  ]
  const ACTIVE_MODULES = (course.levels ?? []).map((lv, idx) => ({
    id: lv.id,
    title: lv.name,
    ...MODULE_STYLES[idx % MODULE_STYLES.length],
    lesson_ids: lv.lesson_ids,
  }))

  function toggleModule(mid: number) {
    setExpandedModules(prev => prev.includes(mid) ? prev.filter(x => x !== mid) : [...prev, mid])
  }

  const isModular = ACTIVE_MODULES.length > 0

  const MASCOT_COURSE_IDS = ["python", "sql", "sql-for-all", "dsa", "excel"]
  const hasMascot = MASCOT_COURSE_IDS.includes(courseId)

  return (
    <div
      className="space-y-6 transition-[padding-right] duration-300"
      style={{
        ...(hasTheme ? { ...(currentTheme!.cssVars as React.CSSProperties), backgroundImage: currentTheme!.bgRadial } : {}),
        ...(hasMascot ? { paddingRight: mascotCollapsed ? 28 : 132 } : {}),
      }}
    >
      {/* Theme-change flash */}
      <AnimatePresence>
        {themeFlash && (
          <motion.div
            key="theme-flash"
            className="fixed inset-0 z-[60] pointer-events-none"
            style={{ background: currentTheme?.glow ?? 'transparent' }}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>

      <PointsBurst points={earnedPoints} show={showPointsBurst} onDone={() => setShowPointsBurst(false)} />

      {/* Course companion mascot — right panel, evolves with progress */}
      <CourseMascot
        courseId={courseId}
        progress={progress}
        onCollapsedChange={setMascotCollapsed}
        themeColor={currentTheme?.primary}
      />

      {/* Dice roller — floats below the header controls, slides with mascot panel */}
      {hasTheme && (
        <DiceRoller
          courseId={courseId}
          currentIndex={themeIndex}
          userPoints={user?.points ?? 0}
          onRoll={handleRoll}
          rightOffset={hasMascot ? (mascotCollapsed ? 36 : 140) : 24}
        />
      )}

      <AnimatePresence>
        {lessonCompleteAnim && (
          <motion.div
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-success/20 border border-success/40 rounded-2xl px-6 py-3"
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <CheckCircle2 className="h-5 w-5 text-success" />
            <span className="text-sm font-semibold text-success">Lesson Complete! Keep going 🔥</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/learn")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold font-serif text-foreground">{course.title}</h1>
          <p className="text-sm text-muted-foreground">{course.description}</p>
          {!!course.skills?.length && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="sr-only">Skills you will learn:</span>
              {course.skills.map(skill => (
                <span key={skill} className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{skill}</span>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className={cn("text-xs border", difficultyColors[course.difficulty])}>
            {course.difficulty}
          </Badge>
          <FeedbackModal compact triggerClassName="text-muted-foreground hover:text-primary" />
          <ProgressRing progress={progress} size={52} strokeWidth={4} />
        </div>
      </div>

      {/* ── Tiered courses: 3-tab nav bar ──────────────────────────────────── */}
      {isModular && (
        <div className="flex gap-1 p-1 rounded-xl bg-secondary/40 border border-border w-fit">
          {(["lessons", "practice", "assignment"] as const).map((tab) => {
            const labels = { lessons: "📖 Lessons", practice: "🧠 MCQ Practice", assignment: "📋 Assignment" }
            return (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setPanelOpen(true) }}
                className={cn(
                  "px-5 py-2 rounded-lg text-sm font-medium transition-all",
                  activeTab === tab
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                )}
              >
                {labels[tab]}
              </button>
            )
          })}
        </div>
      )}

      {/* ── TAB: Lessons (+ non-tiered courses) ────────────────────────────── */}
      {(!isModular || activeTab === "lessons") && (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Module / lesson nav */}
          <AnimatePresence initial={false}>
            {panelOpen && (
              <motion.div
                key="lesson-panel"
                className="w-full lg:w-[272px] lg:flex-shrink-0 lg:sticky lg:top-4"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.22 }}
              >
            <GlassCard className="p-0 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h2 className="font-semibold font-serif text-foreground">
                  {isModular ? "Modules" : "Lessons"}
                </h2>
                <button
                  onClick={() => setPanelOpen(false)}
                  title="Collapse panel"
                  className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-secondary/60 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
              <div className="overflow-y-auto max-h-[55vh] lg:max-h-[62vh]">
                {isModular ? (
                  ACTIVE_MODULES.map((mod) => {
                    const modLessons = course.lessons.filter(l => mod.lesson_ids.includes(l.id))
                    const completed = modLessons.filter(l => l.is_completed).length
                    const total = modLessons.length
                    const modProgress = total > 0 ? Math.round((completed / total) * 100) : 0
                    const isExpanded = expandedModules.includes(mod.id)
                    const hasActive = modLessons.some(l => l.id === activeLesson?.id)

                    return (
                      <div key={mod.id} className="border-b border-border last:border-0">
                        <button
                          onClick={() => toggleModule(mod.id)}
                          className={cn(
                            "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/30",
                            hasActive && "bg-primary/5"
                          )}
                        >
                          <span className="text-xl flex-shrink-0">{mod.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className={cn("text-sm font-semibold", hasActive ? "text-foreground" : "text-foreground/80")}>
                              {mod.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <div className="flex-1 h-1 bg-secondary/30 rounded-full overflow-hidden">
                                <div className={cn("h-full rounded-full transition-all", mod.bar)} style={{ width: `${modProgress}%` }} />
                              </div>
                              <span className="text-[10px] font-medium text-muted-foreground whitespace-nowrap">{completed}/{total}</span>
                            </div>
                          </div>
                          {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                        </button>

                        {isExpanded && (
                          <div className="bg-secondary/10">
                            {modLessons.map((lesson) => {
                              const isActive = activeLesson?.id === lesson.id
                              const lessonNum = mod.lesson_ids.indexOf(lesson.id) + 1
                              return (
                                <button
                                  key={lesson.id}
                                  onClick={() => { setActiveLesson(lesson); if (window.innerWidth < 1024) setPanelOpen(false) }}
                                  className={cn(
                                    "w-full flex items-start gap-3 pl-6 pr-4 py-3 text-left border-t border-border transition-colors hover:bg-secondary/30",
                                    isActive && "bg-primary/10 border-l-2 border-l-primary pl-[22px]"
                                  )}
                                >
                                  <div className="mt-0.5 flex-shrink-0">
                                    {lesson.is_completed
                                      ? <CheckCircle className="h-4 w-4 text-success" />
                                      : <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", isActive ? "border-primary bg-primary/20" : "border-white/20")}>
                                          {isActive && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                                        </div>
                                    }
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className={cn("text-xs font-medium leading-snug", isActive ? "text-foreground" : lesson.is_completed ? "text-muted-foreground" : "text-foreground/80")}>
                                      {lessonNum}. {lesson.title}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Clock className="h-2.5 w-2.5 text-muted-foreground" />
                                      <span className="text-[10px] text-muted-foreground">{lesson.duration_mins} min</span>
                                      <span className="text-[10px] text-warning">+{lesson.points} pts</span>
                                    </div>
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })
                ) : (
                  course.lessons.map((lesson, idx) => (
                    <button
                      key={lesson.id}
                      onClick={() => { setActiveLesson(lesson); if (window.innerWidth < 1024) setPanelOpen(false) }}
                      className={cn(
                        "w-full flex items-start gap-3 p-4 text-left border-b border-border last:border-0 transition-colors hover:bg-secondary/30",
                        activeLesson?.id === lesson.id && "bg-primary/10 border-l-2 border-l-primary"
                      )}
                    >
                      <div className="mt-0.5 flex-shrink-0">
                        {lesson.is_completed
                          ? <CheckCircle className="h-5 w-5 text-success" />
                          : <PlayCircle className={cn("h-5 w-5", activeLesson?.id === lesson.id ? "text-primary" : "text-muted-foreground")} />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-medium truncate", lesson.is_completed ? "text-muted-foreground line-through" : "text-foreground")}>
                          {idx + 1}. {lesson.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{lesson.duration_mins} min</span>
                          <span className="text-xs text-warning">+{lesson.points} pts</span>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lesson content */}
          <div className="flex-1 min-w-0" ref={contentPanelRef}>
            {!panelOpen && (
              <motion.button
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setPanelOpen(true)}
                className="mb-4 flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-secondary/40 hover:bg-secondary/60 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{isModular ? "Show Modules" : "Show Lessons"}</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </motion.button>
            )}
            {activeLesson ? (
              <>
                {/* Lesson scroll progress bar — ABOVE the card */}
                <div className="h-1 w-full rounded-full overflow-hidden bg-border/30 mb-2">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-100 ease-linear"
                    style={{ width: `${lessonScrollPct}%` }}
                  />
                </div>

                <GlassCard className="p-0 overflow-hidden" ref={lessonCardRef}>
                {/* Lesson header */}
                <div className="relative px-6 pt-6 pb-4 border-b border-border bg-gradient-to-r from-primary/5 via-transparent to-transparent">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
                          Lesson {activeIdx + 1} of {course.total_lessons}
                        </span>
                        {activeLesson.is_completed && (
                          <span className="flex items-center gap-1 text-xs font-medium text-success bg-success/10 px-2 py-0.5 rounded-full border border-success/20">
                            <CheckCircle2 className="h-3 w-3" /> Completed
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl font-bold font-serif text-foreground leading-tight">{activeLesson.title}</h2>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />{activeLesson.duration_mins} min read
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-medium text-warning">
                          <Star className="h-3 w-3 fill-warning" />+{activeLesson.points} pts
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Content area */}
                <div className="px-6 py-6 max-w-none">
                  {youtubeId(activeLesson.video_url) && (
                    <div className="mb-6">
                      <LessonVideo url={activeLesson.video_url} title={activeLesson.title} />
                    </div>
                  )}
                  {(() => {
                    const content = activeLesson.content || lessonTexts?.[activeLesson.order]
                    if (!content && lessonTextsFailed) return (
                      <div className="flex flex-col items-start gap-3">
                        <p className="text-muted-foreground text-sm">Could not load this lesson. Check your connection and try again.</p>
                        <Button variant="outline" size="sm" onClick={loadLessonTexts}>Try again</Button>
                      </div>
                    )
                    if (!content && !lessonTexts) return (
                      <div className="flex justify-center py-16">
                        <Loader2 className="h-6 w-6 text-primary animate-spin" />
                      </div>
                    )
                    if (!content && youtubeId(activeLesson.video_url)) return null
                    if (!content) return (
                      <p className="text-muted-foreground text-sm italic">Content coming soon for this lesson.</p>
                    )
                    const elements = renderContent(content) as React.ReactElement[]
                    return (
                      // key on outer div resets whileInView state on lesson change
                      <div key={activeLesson.id} className="space-y-0.5">
                        {elements.map((el, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 18 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-12px" }}
                            transition={{
                              duration: 0.38,
                              ease: [0.25, 0.46, 0.45, 0.94],
                              delay: Math.min(i * 0.038, 0.22),
                            }}
                          >
                            {el}
                          </motion.div>
                        ))}
                      </div>
                    )
                  })()}
                </div>

                {/* Footer nav */}
                <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-secondary/20">
                  <Button variant="outline" size="sm" disabled={activeIdx <= 0} onClick={() => setActiveLesson(course.lessons[activeIdx - 1])}>
                    <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                  </Button>
                  <div className="flex gap-2">
                    {!activeLesson.is_completed && (
                      <Button onClick={markComplete} disabled={completing} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                        {completing && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Mark Complete
                      </Button>
                    )}
                    {activeIdx < course.lessons.length - 1 && (
                      <Button variant="outline" size="sm" onClick={() => setActiveLesson(course.lessons[activeIdx + 1])}>
                        Next <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    )}
                  </div>
                </div>
              </GlassCard>
              </>
            ) : (
              <GlassCard className="flex flex-col items-center justify-center h-64">
                <BookOpen className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground">Select a lesson to start learning</p>
              </GlassCard>
            )}
          </div>
        </div>
      )}

      {/* ── TAB: MCQ Practice ───────────────────────────────────────────────── */}
      {isModular && activeTab === "practice" && (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Topic list by module */}
          <AnimatePresence initial={false}>
            {panelOpen && (
              <motion.div
                key="practice-panel"
                className="w-full lg:w-[272px] lg:flex-shrink-0 lg:sticky lg:top-4"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.22 }}
              >
            <GlassCard className="p-0 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h2 className="font-semibold font-serif text-foreground">Topics</h2>
                <button
                  onClick={() => setPanelOpen(false)}
                  title="Collapse panel"
                  className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-secondary/60 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
              <div className="overflow-y-auto max-h-[55vh] lg:max-h-[62vh]">
                {ACTIVE_MODULES.map((mod) => {
                  const withQuestions = mod.lesson_ids.filter(id => (mcqLessonCounts[String(id)] ?? 0) > 0).length
                  const total = mod.lesson_ids.length
                  const modPct = total > 0 ? Math.round((withQuestions / total) * 100) : 0
                  const isExpanded = expandedModules.includes(mod.id)
                  const hasSelected = mod.lesson_ids.some(id => mcqTopic?.lessonId === id)
                  return (
                    <div key={mod.id} className="border-b border-border last:border-0">
                      <button
                        onClick={() => toggleModule(mod.id)}
                        className={cn(
                          "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/30",
                          hasSelected && "bg-primary/5"
                        )}
                      >
                        <span className="text-xl flex-shrink-0">{mod.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <p className={cn("text-sm font-semibold", hasSelected ? "text-foreground" : "text-foreground/80")}>
                            {mod.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <div className="flex-1 h-1 bg-secondary/30 rounded-full overflow-hidden">
                              <div className={cn("h-full rounded-full transition-all", mod.bar)} style={{ width: `${modPct}%` }} />
                            </div>
                            <span className="text-[10px] font-medium text-muted-foreground whitespace-nowrap">{withQuestions}/{total}</span>
                          </div>
                        </div>
                        {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                      </button>

                      {isExpanded && (
                        <div className="bg-secondary/10">
                          {mod.lesson_ids.map((lessonId) => {
                            const lesson = course.lessons.find(l => l.id === lessonId)
                            if (!lesson) return null
                            const count = mcqLessonCounts[String(lessonId)] ?? 0
                            const isSelected = mcqTopic?.lessonId === lessonId
                            const hasQuestions = count > 0
                            return (
                              <button
                                key={lessonId}
                                onClick={() => { openMcqTopic(lesson.id, lesson.title); if (window.innerWidth < 1024) setPanelOpen(false) }}
                                className={cn(
                                  "w-full flex items-start gap-3 pl-6 pr-4 py-3 text-left border-t border-border transition-colors hover:bg-secondary/30",
                                  isSelected && "bg-primary/10 border-l-2 border-l-primary pl-[22px]"
                                )}
                              >
                                <div className="mt-0.5 flex-shrink-0">
                                  <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center",
                                    isSelected ? "border-primary bg-primary/20"
                                    : hasQuestions ? "border-white/30"
                                    : "border-white/10"
                                  )}>
                                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                                  </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={cn("text-xs font-medium leading-snug", isSelected ? "text-foreground" : hasQuestions ? "text-foreground/80" : "text-muted-foreground/50")}>
                                    {lesson.title}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-[10px] text-muted-foreground">
                                      {hasQuestions ? `${count} question${count !== 1 ? "s" : ""}` : "No questions yet"}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* MCQ question panel */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            {!panelOpen && (
              <motion.button
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setPanelOpen(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-secondary/40 hover:bg-secondary/60 text-sm text-muted-foreground hover:text-foreground transition-colors self-start"
              >
                <Brain className="h-3.5 w-3.5" />
                <span>Show Topics</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </motion.button>
            )}

            {!mcqTopic ? (
              <GlassCard className="flex flex-col items-center justify-center h-64 text-center gap-3">
                <Brain className="h-10 w-10 text-primary/40" />
                <h3 className="font-semibold font-serif text-foreground">Select a Topic</h3>
                <p className="text-sm text-muted-foreground">Pick a topic from the left to start practicing</p>
              </GlassCard>
            ) : mcqLoading ? (
              <GlassCard className="flex flex-col items-center justify-center h-64">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </GlassCard>
            ) : mcqQuestions.length === 0 ? (
              <GlassCard className="flex flex-col items-center justify-center h-64 gap-3">
                <Brain className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-muted-foreground text-sm">No questions uploaded for this topic yet.</p>
              </GlassCard>
            ) : (
              <>
                {/* Top strip */}
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm text-muted-foreground truncate">
                      <span className="text-foreground font-medium">{mcqTopic.lessonTitle}</span>
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      — Page {mcqPage}/{Math.ceil(mcqQuestions.length / MCQ_PAGE_SIZE)} ({mcqQuestions.length} Qs)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="chip chip-success">
                      <span className="w-1.5 h-1.5 rounded-full bg-success" />
                      Correct
                    </span>
                    <span className="chip chip-danger">
                      <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                      Wrong
                    </span>
                  </div>
                </div>

                {/* 5 question cards */}
                <div className="space-y-4">
                  {mcqQuestions.slice((mcqPage - 1) * MCQ_PAGE_SIZE, mcqPage * MCQ_PAGE_SIZE).map((q, localIdx) => {
                    const qIndex = (mcqPage - 1) * MCQ_PAGE_SIZE + localIdx
                    const state = mcqQStates[qIndex]
                    if (!state) return null
                    const result = state.result
                    const isLocked = state.locked

                    return (
                      <GlassCard
                        key={q.id}
                        className="transition-colors duration-200"
                      >
                        {/* Question header */}
                        <div className="flex items-start gap-3 mb-4">
                          <span className={cn(
                            "flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border",
                            isLocked
                              ? "opt-correct-fill"
                              : result && !result.correct
                              ? "opt-wrong"
                              : "bg-secondary border-border text-muted-foreground"
                          )}>
                            {qIndex + 1}
                          </span>
                          <p className="text-sm font-medium text-foreground leading-relaxed flex-1">{q.question}</p>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Badge variant="outline" className={cn(
                              "text-[10px]",
                              q.difficulty === "Easy" ? "chip chip-success"
                              : q.difficulty === "Medium" ? "chip chip-warning"
                              : "chip chip-danger"
                            )}>
                              {q.difficulty}
                            </Badge>
                            <span className="text-xs text-primary whitespace-nowrap">{q.points} pts</span>
                          </div>
                        </div>

                        {/* Options */}
                        <div className="space-y-2">
                          {q.options.map((opt, idx) => {
                            const isSelected = state.selected === idx
                            const correctAnswer = result?.correct_answer ?? -1
                            const isCorrectOpt = result ? idx === correctAnswer : false
                            const wasSelectedWrong = !!(result && isSelected && !isCorrectOpt)
                            const isLockCorrect = isLocked && idx === correctAnswer
                            // Only reveal the correct option once it has actually been
                            // answered correctly — a wrong attempt must not spoil it,
                            // since the student can still Try Again.
                            const revealCorrect = isLockCorrect || (isCorrectOpt && (!!result?.correct || state.revealed))

                            return (
                              <button
                                key={idx}
                                onClick={() => !isLocked && !result && !state.submitting && handleMcqAnswer(qIndex, idx)}
                                disabled={isLocked || !!result || state.submitting}
                                className={cn(
                                  "w-full p-3 rounded-xl text-left transition-colors duration-150 border text-sm",
                                  !result && !isLocked && isSelected && "opt-selected text-foreground",
                                  !result && !isLocked && !isSelected && "border-border hover:border-primary/40 hover:bg-primary/5 text-foreground",
                                  revealCorrect && "opt-correct",
                                  result && wasSelectedWrong && "opt-wrong text-foreground",
                                  result && !revealCorrect && !wasSelectedWrong && "border-border text-muted-foreground opacity-60",
                                  isLocked && !isLockCorrect && "border-border text-muted-foreground opacity-60",
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  <span className={cn(
                                    "w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold border flex-shrink-0",
                                    revealCorrect ? "opt-correct-fill"
                                    : result && wasSelectedWrong ? "opt-wrong-fill"
                                    : "border-border text-muted-foreground"
                                  )}>
                                    {String.fromCharCode(65 + idx)}
                                  </span>
                                  <span className="flex-1 text-sm leading-relaxed">{opt}</span>
                                  {state.submitting && isSelected && <Loader2 className="h-4 w-4 animate-spin ml-auto flex-shrink-0" />}
                                  {revealCorrect && <CheckCircle className="h-4 w-4 ml-auto text-success flex-shrink-0" />}
                                  {result && wasSelectedWrong && <XCircle className="h-4 w-4 ml-auto text-danger flex-shrink-0" />}
                                </div>
                              </button>
                            )
                          })}
                        </div>

                        {/* Feedback strip */}
                        {(result || isLocked) && (
                          <div className="mt-3 flex items-start justify-between gap-3">
                            <div className={cn(
                              "info-box flex-1 text-xs leading-relaxed text-foreground",
                              isLocked || result?.correct ? "info-box-success" : "info-box-danger"
                            )}>
                              {isLocked && !result && (
                                <p className="font-medium mb-1 text-success">Already answered correctly</p>
                              )}
                              {result && (
                                <p className={cn("font-medium mb-1", result.correct ? "text-success" : "text-danger")}>
                                  {result.correct
                                    ? `Correct${result.points_earned > 0 ? ` — +${result.points_earned} pts` : ""}`
                                    : state.revealed
                                    ? `The answer is ${String.fromCharCode(65 + result.correct_answer)}: ${q.options[result.correct_answer] ?? ""}`
                                    : "Incorrect — give it another try"}
                                </p>
                              )}
                              {/* Explanation gives the answer away, so hold it back until solved or asked for */}
                              {(result?.correct || state.revealed) && result?.explanation && (
                                <p className="text-muted-foreground mt-1">{result.explanation}</p>
                              )}
                            </div>
                            {result && !result.correct && !state.revealed && (
                              <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
                              <Button
                                size="sm" variant="outline"
                                onClick={() => mcqTryAgain(qIndex)}
                                className="border-primary/30 text-primary hover:bg-primary/10 flex-shrink-0"
                              >
                                <RotateCcw className="h-3 w-3 mr-1" />
                                Try Again
                              </Button>
                              <ShowAnswerButton wrongTries={state.wrongTries} onShow={() => updateMcqQState(qIndex, { revealed: true })} />
                              </div>
                            )}
                          </div>
                        )}
                      </GlassCard>
                    )
                  })}
                </div>

                {/* Pagination */}
                {Math.ceil(mcqQuestions.length / MCQ_PAGE_SIZE) > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      variant="outline" size="sm"
                      onClick={() => setMcqPage((p) => Math.max(1, p - 1))}
                      disabled={mcqPage <= 1}
                      className="text-foreground"
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.ceil(mcqQuestions.length / MCQ_PAGE_SIZE) }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          onClick={() => setMcqPage(p)}
                          className={cn(
                            "w-8 h-8 rounded-lg text-xs font-medium transition-all",
                            p === mcqPage
                              ? "bg-primary/20 text-primary border border-primary/30"
                              : "bg-secondary/50 text-muted-foreground border border-border hover:border-primary/30 hover:text-primary"
                          )}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <Button
                      variant="outline" size="sm"
                      onClick={() => setMcqPage((p) => Math.min(Math.ceil(mcqQuestions.length / MCQ_PAGE_SIZE), p + 1))}
                      disabled={mcqPage >= Math.ceil(mcqQuestions.length / MCQ_PAGE_SIZE)}
                      className="text-foreground"
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ── TAB: Assignment ─────────────────────────────────────────────────── */}
      {isModular && activeTab === "assignment" && (
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            {moduleAssignments.length > 0 || !assignmentsLoaded
              ? "Complete the timed assessment for each module to earn points and test your understanding."
              : "Coming soon. The assessments for this course haven't been added yet, and you can finish the course without them."}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {moduleAssignments.map((a, i) => {
              const mod = ACTIVE_MODULES.find(m => m.id === a.id)
              const matchingLevel = course.levels?.find(lv => lv.id === a.id)
              const levelLessons = (matchingLevel?.lesson_ids ?? [])
                .map(lid => course.lessons.find(l => l.id === lid))
                .filter(Boolean) as Lesson[]
              const pct = a.status === "completed" ? 100 : 0
              return (
                <GlassCard key={a.id} hover className="flex flex-col gap-4">
                  {/* Module identity */}
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{mod?.emoji ?? "📋"}</span>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Module {i + 1}</p>
                      <h3 className="font-bold font-serif text-foreground text-base">{a.title}</h3>
                    </div>
                  </div>

                  {/* Covered topics */}
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground font-medium">Covers:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {levelLessons.map(lesson => (
                        <span key={lesson.id} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground border border-border">
                          {lesson.title}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Timer className="h-3.5 w-3.5" />{a.duration_mins} min
                    </span>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <FileText className="h-3.5 w-3.5" />{a.total_questions} questions
                    </span>
                    <span className="flex items-center gap-1 text-warning">
                      <Star className="h-3.5 w-3.5 fill-warning" />{a.max_score} pts
                    </span>
                  </div>

                  {/* Progress */}
                  {pct > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progress</span><span>{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                    </div>
                  )}

                  <Button
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground gap-2 mt-auto"
                    onClick={() => router.push(`/assignments/${a.id}`)}
                  >
                    <ClipboardList className="h-4 w-4" />
                    {a.status === "completed" ? "Review" : a.completed_questions > 0 ? "Continue" : "Start Assessment"}
                  </Button>
                </GlassCard>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
