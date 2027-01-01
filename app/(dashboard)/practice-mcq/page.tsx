"use client"

import { Suspense, useState, useEffect, useCallback, useRef } from "react"
import { useSearchParams } from "next/navigation"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { FeedbackModal } from "@/components/feedback-modal"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import {
  ChevronDown,
  ChevronRight,
  CheckCircle,
  XCircle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Code2,
  Brain,
  RotateCcw,
  Database,
  GitBranch,
  Table2,
  Cpu,
  Network,
  FileCode2,
  Terminal,
  Layers,
  Lock,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import api from "@/lib/api"
import { ShowAnswerButton } from "@/components/show-answer-button"
import { saarthi } from "@/lib/saarthi-events"
import { useAuthStore } from "@/store/authStore"
import { motion } from "framer-motion"
import { AdminHero, adminCardColor, adminCardGradient, SurfaceTexture } from "@/components/admin-stat-card"

// ── Programming MCQ types ─────────────────────────────────────────────────────

interface Subtopic {
  name: string
  total: number
  attempted: number
}
interface Topic {
  topic: string
  is_locked?: boolean // its course is not in the college plan
  subtopics: Subtopic[]
}
interface Question {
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
interface ProgQState {
  selected: number | null
  submitting: boolean
  result: { correct: boolean; correct_answer: number; explanation: string | null; points_earned: number; total_points: number } | null
  locked: boolean
  wrongTries: number
  revealed: boolean // asked for the answer after a few wrong tries
}

const difficultyColors = {
  Easy: "chip chip-success",
  Medium: "chip chip-warning",
  Hard: "chip chip-danger",
}

// ── Aptitude types ────────────────────────────────────────────────────────────

interface AptSubtopic {
  name: string
  total: number
  answered: number
}
interface AptTopic {
  topic: string
  is_locked?: boolean // not in the college plan
  total: number
  answered: number
  subtopics: AptSubtopic[]
}
interface AptQuestion {
  id: number
  topic: string
  sub_topic: string | null
  image_url: string | null
  question: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  option_e?: string | null
  correct_option?: string   // 'A'|'B'|'C'|'D'|'E' — present when already_correct
  correct_answer?: string   // answer text — present when already_correct
  explanation: string | null
  selected_answer?: string | null // the last try, also a wrong one
  difficulty?: string
  points?: number
  already_correct: boolean
}
interface AptQState {
  selected: AptKey | null
  submitting: boolean
  result: { correct: boolean; correct_option: string; correct_answer: string; explanation: string | null; points_earned: number } | null
  locked: boolean
  wrongTries: number
  revealed: boolean // asked for the answer after a few wrong tries
}

type AptKey = "A" | "B" | "C" | "D" | "E"

const APT_OPTIONS: { key: AptKey; field: keyof AptQuestion }[] = [
  { key: "A", field: "option_a" },
  { key: "B", field: "option_b" },
  { key: "C", field: "option_c" },
  { key: "D", field: "option_d" },
  { key: "E", field: "option_e" },
]

// ── Main content ──────────────────────────────────────────────────────────────

function PracticeMCQContent() {
  const searchParams = useSearchParams()
  const [view, setView] = useState<"home" | "programming" | "aptitude">("home")

  // ── Programming state ──────────────────────────────────────────────────────
  const [topics, setTopics] = useState<Topic[]>([])
  const [expandedTopics, setExpandedTopics] = useState<string[]>([])
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null)
  const [selectedSubtopic, setSelectedSubtopic] = useState<{ topic: string; subtopic: string } | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [loadingTopics, setLoadingTopics] = useState(false)
  const [loadingQuestions, setLoadingQuestions] = useState(false)
  const [progPage, setProgPage] = useState(1)
  const PROG_PAGE_SIZE = 5
  const [progStates, setProgStates] = useState<ProgQState[]>([])

  // ── Aptitude state ─────────────────────────────────────────────────────────
  const [aptTopics, setAptTopics] = useState<AptTopic[]>([])
  const [loadingAptTopics, setLoadingAptTopics] = useState(false)
  const [selectedAptTopic, setSelectedAptTopic] = useState<string | null>(null)
  const [selectedAptSubtopic, setSelectedAptSubtopic] = useState<string | null>(null)
  const [aptPage, setAptPage] = useState(1)
  const [aptTotalPages, setAptTotalPages] = useState(1)
  const [aptTotal, setAptTotal] = useState(0)
  const [aptQuestions, setAptQuestions] = useState<AptQuestion[]>([])
  const [aptStates, setAptStates] = useState<AptQState[]>([])
  const [loadingAptQ, setLoadingAptQ] = useState(false)
  const [aptSidebarOpen, setAptSidebarOpen] = useState(true)

  // Consecutive correct answers, for Saarthi's streak reaction. A ref, not
  // state — it must never trigger a re-render of the question list.
  const correctRun = useRef(0)

  const { updateUser } = useAuthStore()

  // ── Programming: load topics ───────────────────────────────────────────────
  useEffect(() => {
    if (view !== "programming") return
    setLoadingTopics(true)
    api.get("/mcq/topics?include_locked=1")
      .then((res) => {
        setTopics(res.data)
        const first = res.data.find((t: Topic) => !t.is_locked)?.topic
        if (first) setExpandedTopics([first])
      })
      .catch(() => toast.error("Failed to load topics"))
      .finally(() => setLoadingTopics(false))
  }, [view])

  // Open the view a deep link asks for (?view=programming|aptitude) — Saarthi's
  // plan links straight to a weak topic.
  useEffect(() => {
    const v = searchParams.get("view")
    if (v === "programming" || v === "aptitude") setView(v)
  }, [searchParams])

  // The link that was already opened: the topics are fetched again after an
  // answer, and that must not reload the questions or jump back a page.
  const openedLink = useRef<string | null>(null)

  // Auto-select from URL params. A topic alone opens its subtopic list; a
  // topic the bank doesn't have (renamed, removed) or that is locked is ignored.
  useEffect(() => {
    if (view !== "programming" || loadingTopics || topics.length === 0) return
    const topicParam = searchParams.get("topic")
    const subtopicParam = searchParams.get("subtopic")
    if (openedLink.current === searchParams.toString()) return
    if (!topicParam || !topics.some((t) => t.topic === topicParam && !t.is_locked)) return
    openedLink.current = searchParams.toString()
    setSelectedTopic(topicParam)
    setExpandedTopics((prev) => (prev.includes(topicParam) ? prev : [...prev, topicParam]))
    if (subtopicParam) loadSubtopic(topicParam, subtopicParam, Number(searchParams.get("page")) || 1)
  }, [view, loadingTopics, topics, searchParams]) // eslint-disable-line

  useEffect(() => {
    if (view !== "aptitude" || loadingAptTopics || aptTopics.length === 0) return
    const topicParam = searchParams.get("topic")
    const subtopicParam = searchParams.get("subtopic")
    if (openedLink.current === searchParams.toString()) return
    const found = aptTopics.find((t) => t.topic === topicParam && !t.is_locked)
    if (!found) return
    openedLink.current = searchParams.toString()
    if (found.subtopics.some((s) => s.name === subtopicParam)) {
      selectAptSubtopic(found.topic, subtopicParam!, Number(searchParams.get("page")) || 1)
    } else {
      setSelectedAptTopic(found.topic)
      setSelectedAptSubtopic(null)
    }
  }, [view, loadingAptTopics, aptTopics, searchParams]) // eslint-disable-line

  const loadSubtopic = useCallback((topic: string, subtopic: string, page = 1) => {
    setSelectedSubtopic({ topic, subtopic })
    setLoadingQuestions(true)
    setProgPage(page)
    setProgStates([])
    api.get(`/mcq/questions?topic=${encodeURIComponent(topic)}&subtopic=${encodeURIComponent(subtopic)}`)
      .then((res) => {
        const OPT_LETTERS = ["A", "B", "C", "D", "E"]
        const qs: Question[] = res.data.map((q: any) => ({
          ...q,
          options: [q.option_a, q.option_b, q.option_c, q.option_d, q.option_e].filter(Boolean),
          selected_answer: q.selected_answer != null ? OPT_LETTERS.indexOf(q.selected_answer) : undefined,
          correct_answer: q.correct_option != null ? OPT_LETTERS.indexOf(q.correct_option) : undefined,
        }))
        setQuestions(qs)
        setProgStates(qs.map((q) => ({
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
      })
      .catch(() => toast.error("Failed to load questions"))
      .finally(() => setLoadingQuestions(false))
  }, [])

  function toggleTopic(topicName: string) {
    setExpandedTopics((prev) =>
      prev.includes(topicName) ? prev.filter((t) => t !== topicName) : [...prev, topicName]
    )
  }

  function updateProgState(index: number, patch: Partial<ProgQState>) {
    setProgStates((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  async function handleProgAnswer(qIndex: number, optionIndex: number) {
    const state = progStates[qIndex]
    if (!state || state.locked || state.submitting) return
    updateProgState(qIndex, { selected: optionIndex, submitting: true })
    const q = questions[qIndex]
    const OPT_LETTERS = ["A", "B", "C", "D", "E"]
    try {
      const res = await api.post("/mcq/answer", {
        question_id: q.id,
        selected_answer: OPT_LETTERS[optionIndex],
      })
      const result = res.data
      const correctIndex = OPT_LETTERS.indexOf(result.correct_option)
      updateProgState(qIndex, {
        submitting: false,
        result: { ...result, correct_answer: correctIndex },
        locked: result.correct,
        wrongTries: state.wrongTries + (result.correct ? 0 : 1),
      })
      setQuestions((prev) => prev.map((qq, i) =>
        i === qIndex ? { ...qq, attempted: true, selected_answer: optionIndex, is_correct: result.correct, correct_answer: correctIndex } : qq
      ))
      updateUser({ points: result.total_points })
      if (result.correct) {
        toast.success(`Correct!${result.points_earned > 0 ? ` +${result.points_earned} pts` : ""}`)
        // Saarthi reacts. A run of correct answers is worth more than each one
        // individually, so she only calls out the streak from 3 up.
        const run = correctRun.current + 1
        correctRun.current = run
        if (run >= 3) saarthi.emit("mcq_streak", { count: run, nonce: run })
        else saarthi.emit("mcq_correct", { nonce: run })
      } else {
        correctRun.current = 0
        toast.error("Incorrect — try again")
        saarthi.emit("mcq_wrong")
      }
      api.get("/mcq/topics?include_locked=1").then((res) => setTopics(res.data)).catch(() => {})
    } catch {
      updateProgState(qIndex, { submitting: false, selected: null })
      toast.error("Failed to submit answer")
    }
  }

  function progTryAgain(qIndex: number) {
    updateProgState(qIndex, { selected: null, result: null, locked: false })
  }

  // ── Aptitude helpers ───────────────────────────────────────────────────────
  const loadAptTopics = useCallback(() => {
    setLoadingAptTopics(true)
    api.get("/mcq/aptitude/topics?include_locked=1&pictures=1")
      .then((res) => setAptTopics(res.data))
      .catch(() => toast.error("Failed to load aptitude topics"))
      .finally(() => setLoadingAptTopics(false))
  }, [])

  useEffect(() => {
    if (view === "aptitude") loadAptTopics()
  }, [view]) // eslint-disable-line

  const loadAptQuestions = useCallback((topic: string, subtopic: string | null, page: number) => {
    setLoadingAptQ(true)
    let url = `/mcq/aptitude/questions?topic=${encodeURIComponent(topic)}&page=${page}&pictures=1`
    if (subtopic) url += `&subtopic=${encodeURIComponent(subtopic)}`
    api.get(url)
      .then((res) => {
        const qs: AptQuestion[] = res.data.questions
        setAptQuestions(qs)
        setAptTotalPages(res.data.total_pages)
        setAptTotal(res.data.total)
        setAptStates(qs.map((q) => ({
          selected: q.already_correct ? (q.correct_option as "A"|"B"|"C"|"D" ?? null) : null,
          submitting: false,
          result: null,
          locked: q.already_correct,
          wrongTries: q.selected_answer && !q.already_correct ? 1 : 0,
          revealed: false,
        })))
      })
      .catch(() => toast.error("Failed to load questions"))
      .finally(() => setLoadingAptQ(false))
  }, [])

  function selectAptSubtopic(topic: string, subtopic: string, page = 1) {
    setSelectedAptTopic(topic)
    setSelectedAptSubtopic(subtopic)
    setAptPage(page)
    loadAptQuestions(topic, subtopic, page)
  }

  function aptChangePage(newPage: number) {
    if (!selectedAptTopic) return
    setAptPage(newPage)
    loadAptQuestions(selectedAptTopic, selectedAptSubtopic, newPage)
  }

  function updateAptState(index: number, patch: Partial<AptQState>) {
    setAptStates((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  async function handleAptAnswer(qIndex: number, answer: AptKey) {
    const state = aptStates[qIndex]
    if (state.locked || state.submitting) return
    updateAptState(qIndex, { selected: answer, submitting: true })
    try {
      const res = await api.post("/mcq/aptitude/answer", {
        question_id: aptQuestions[qIndex].id,
        selected_answer: answer,
      })
      const result = res.data
      updateAptState(qIndex, {
        submitting: false, result, locked: result.correct,
        wrongTries: state.wrongTries + (result.correct ? 0 : 1),
      })
      if (result.correct) {
        if (result.points_earned > 0) {
          updateUser({ points: result.total_points })
          toast.success(`+${result.points_earned} pt`)
        }
        loadAptTopics()
      }
    } catch {
      updateAptState(qIndex, { submitting: false, selected: null })
      toast.error("Failed to submit answer")
    }
  }

  function handleAptTryAgain(qIndex: number) {
    updateAptState(qIndex, { selected: null, result: null, locked: false })
  }

  // ── Topic meta ────────────────────────────────────────────────────────────
  const TOPIC_META: Record<string, { icon: React.ElementType }> = {
    "Python":            { icon: FileCode2  },
    "Java":              { icon: Code2      },
    "C":                 { icon: Terminal   },
    "C++":               { icon: Terminal   },
    "SQL":               { icon: Database   },
    "DBMS":              { icon: Database   },
    "DSA":               { icon: Layers     },
    "Data Structures":   { icon: Layers     },
    "Algorithms":        { icon: Cpu        },
    "OS":                { icon: Cpu        },
    "Operating Systems": { icon: Cpu        },
    "Networks":          { icon: Network    },
    "Computer Networks": { icon: Network    },
    "Git":               { icon: GitBranch  },
    "Excel":             { icon: Table2     },
    "JavaScript":        { icon: FileCode2  },
    "Web":               { icon: Network    },
  }
  const getTopicMeta = (name: string) =>
    TOPIC_META[name] ?? { icon: Code2 }

  // ── Render: Home ───────────────────────────────────────────────────────────
  if (view === "home") {
    return (
      <div className="space-y-8">
        {/* Page header */}
        <AdminHero icon={Brain} title="Practice MCQ" subtitle="Sharpen your skills across two categories" />

        <motion.div
          className="flex flex-col gap-10 max-w-4xl mx-auto"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* Two cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Programming card */}
            <motion.button
              onClick={() => setView("programming")}
              className="text-left"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <div className="relative overflow-hidden rounded-2xl p-8 h-full flex flex-col cursor-pointer text-white ring-1 ring-inset ring-white/10 shadow-lg shadow-black/10 transition-all duration-200 hover:shadow-xl"
                style={{ background: adminCardGradient(0) }}
              >
                <SurfaceTexture />
                <div className="relative flex flex-col gap-5 h-full">
                  <div className="w-14 h-14 rounded-2xl bg-white/20 ring-1 ring-inset ring-white/15 flex items-center justify-center">
                    <Code2 className="w-7 h-7 text-white" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h2 className="text-xl font-bold font-serif text-white">Programming MCQ</h2>
                    <p className="text-sm text-white/75 leading-relaxed">
                      Topic-based questions on DSA, Python, Java, DBMS, OS, Networks, and more. Perfect for technical interview prep.
                    </p>
                  </div>
                  <div className="flex items-center justify-end">
                    <span className="text-sm font-medium text-white flex items-center gap-1.5">
                      Start Practice
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>
            </motion.button>

            {/* Aptitude card */}
            <motion.button
              onClick={() => setView("aptitude")}
              className="text-left"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <div className="relative overflow-hidden rounded-2xl p-8 h-full flex flex-col cursor-pointer text-white ring-1 ring-inset ring-white/10 shadow-lg shadow-black/10 transition-all duration-200 hover:shadow-xl"
                style={{ background: adminCardGradient(1) }}
              >
                <SurfaceTexture />
                <div className="relative flex flex-col gap-5 h-full">
                  <div className="w-14 h-14 rounded-2xl bg-white/20 ring-1 ring-inset ring-white/15 flex items-center justify-center">
                    <Brain className="w-7 h-7 text-white" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h2 className="text-xl font-bold font-serif text-white">Aptitude &amp; Reasoning</h2>
                    <p className="text-sm text-white/75 leading-relaxed">
                      Quantitative aptitude, logical reasoning, and data interpretation. Boost your placement test scores.
                    </p>
                  </div>
                  <div className="flex items-center justify-end">
                    <span className="text-sm font-medium text-white flex items-center gap-1.5">
                      Start Practice
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>
            </motion.button>
          </div>

          {/* Tip pills */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {[
              { icon: "💡", label: "Instant feedback" },
              { icon: "📊", label: "Progress tracking" },
              { icon: "🏆", label: "Earn points" },
            ].map((tip) => (
              <div
                key={tip.label}
                className="flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-card text-sm text-muted-foreground"
              >
                <span>{tip.icon}</span>
                <span>{tip.label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    )
  }

  // ── Render: Programming MCQ ────────────────────────────────────────────────
  if (view === "programming") {
    const totalAttempted = topics.reduce(
      (acc, t) => acc + t.subtopics.reduce((a, s) => a + s.attempted, 0),
      0
    )

    return (
      <div className="flex flex-col gap-4 h-full">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 flex-shrink-0">
          <button
            onClick={() => { setView("home"); setSelectedTopic(null); setSelectedSubtopic(null) }}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Code2 className="h-4 w-4 text-primary" />
            Programming MCQ
          </div>
          <FeedbackModal compact triggerClassName="text-muted-foreground hover:text-primary" />
        </div>

        {/* ── Step 1: Full-width topic card grid (no topic selected) ── */}
        {!selectedTopic && (
          <div className="flex-1">
            {loadingTopics ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold font-serif text-foreground">Choose a Topic</h2>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {totalAttempted > 0
                        ? `${totalAttempted} questions answered across all topics`
                        : "Pick a topic to start practising"}
                    </p>
                  </div>
                  {totalAttempted > 0 && (
                    <Badge variant="outline" className="text-primary border-primary/30 bg-primary/5">
                      {totalAttempted} done
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {topics.map((t, i) => {
                    const meta = getTopicMeta(t.topic)
                    const total = t.subtopics.reduce((a, s) => a + s.total, 0)
                    const attempted = t.subtopics.reduce((a, s) => a + s.attempted, 0)
                    const pct = total > 0 ? Math.round((attempted / total) * 100) : 0
                    const Icon = meta.icon
                    return (
                      <motion.button
                        key={t.topic}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05, duration: 0.3 }}
                        whileHover={t.is_locked ? undefined : { y: -4, scale: 1.02 }}
                        whileTap={t.is_locked ? undefined : { scale: 0.97 }}
                        disabled={t.is_locked}
                        onClick={() => { setSelectedTopic(t.topic); setExpandedTopics([t.topic]) }}
                        className="text-left group disabled:cursor-not-allowed"
                      >
                        <div className={cn(
                          "glass-card rounded-2xl p-5 flex flex-col gap-4 h-full border border-border transition-all duration-200",
                          !t.is_locked && "hover:border-primary/40"
                        )}>
                          {/* Top row: icon + chevron */}
                          <div className="flex items-start justify-between">
                            <div
                              className={cn("w-12 h-12 rounded-2xl flex items-center justify-center ring-1 ring-inset ring-white/15 shadow-sm", t.is_locked && "grayscale")}
                              style={{ background: adminCardColor(i) }}
                            >
                              {t.is_locked ? <Lock className="h-6 w-6 text-white" /> : <Icon className="h-6 w-6 text-white" />}
                            </div>
                            {!t.is_locked && (
                              <ChevronRight className="h-4 w-4 mt-1 text-muted-foreground group-hover:text-primary transition-colors group-hover:translate-x-0.5" />
                            )}
                          </div>

                          {/* Topic name + subtopics */}
                          <div className="flex-1">
                            <p className="font-bold text-base leading-tight text-foreground">{t.topic}</p>
                            <p className="text-xs text-muted-foreground mt-1">{t.subtopics.length} subtopics · {total} questions</p>
                          </div>

                          {/* Progress — a locked topic says why instead */}
                          {t.is_locked ? (
                            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                              <Lock className="h-3.5 w-3.5 shrink-0" /> Not in your college plan
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{ width: `${pct}%`, background: adminCardColor(i) }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-xs">
                                {pct === 100 ? (
                                  <span className="font-semibold text-success">✓ Complete</span>
                                ) : attempted > 0 ? (
                                  <span className="text-primary font-medium">In Progress</span>
                                ) : (
                                  <span className="text-muted-foreground">Not started</span>
                                )}
                                <span className="text-muted-foreground">{attempted}/{total}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.button>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* ── Step 2: Split view (topic selected) ── */}
        {selectedTopic && (
        <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0" style={{ height: "calc(100vh - 10rem)" }}>
          {/* Left sidebar — subtopic list */}
          <div className="w-full lg:w-72 flex-shrink-0 flex flex-col min-h-0">
            <GlassCard className="h-full flex flex-col gap-0 p-0 overflow-hidden">
              {/* Pinned header */}
              <div className="p-4 flex-shrink-0">
                <button
                  onClick={() => { setSelectedTopic(null); setSelectedSubtopic(null) }}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-3"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> All Topics
                </button>
                {(() => {
                  const t = topics.find(t => t.topic === selectedTopic)!
                  const meta = getTopicMeta(selectedTopic)
                  const Icon = meta.icon
                  const total = t?.subtopics.reduce((a, s) => a + s.total, 0) ?? 0
                  const attempted = t?.subtopics.reduce((a, s) => a + s.attempted, 0) ?? 0
                  return (
                    <div className="rounded-xl p-3 border border-primary/20 bg-primary/5">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="h-4 w-4 text-primary" />
                        <span className="text-sm font-bold text-primary">{selectedTopic}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5 relative z-10">
                        <span>{attempted} of {total} answered</span>
                        <span className="font-semibold">{total > 0 ? Math.round((attempted/total)*100) : 0}%</span>
                      </div>
                      <Progress value={total > 0 ? (attempted/total)*100 : 0} className="h-1.5 relative z-10" />
                    </div>
                  )
                })()}
              </div>
              {/* Scrollable subtopics */}
              <div className="flex-1 overflow-y-auto px-4 pb-4">
                <div className="space-y-1">
                  {topics.find(t => t.topic === selectedTopic)?.subtopics.map((sub) => {
                    const isActive = selectedSubtopic?.topic === selectedTopic && selectedSubtopic?.subtopic === sub.name
                    const pct = sub.total > 0 ? (sub.attempted / sub.total) * 100 : 0
                    return (
                      <button
                        key={sub.name}
                        onClick={() => loadSubtopic(selectedTopic, sub.name)}
                        className={cn(
                          "w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors border",
                          isActive
                            ? "bg-primary/10 text-primary border-primary/30"
                            : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground border-transparent hover:border-border"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">{sub.name}</span>
                          <span className="text-xs opacity-70">{sub.attempted}/{sub.total}</span>
                        </div>
                        <Progress value={pct} className="h-0.5 opacity-50" />
                      </button>
                    )
                  })}
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Right panel */}
          <div className="flex-1 flex flex-col min-h-0 gap-3">
            {!selectedSubtopic ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                <GlassCard className="text-center max-w-sm">
                  <ChevronRight className="h-12 w-12 text-primary/30 mx-auto mb-4" />
                  <h3 className="font-semibold font-serif text-foreground mb-2">Choose a Subtopic</h3>
                  <p className="text-sm text-muted-foreground">Pick a subtopic from the left panel to start practising</p>
                </GlassCard>
              </div>
            ) : loadingQuestions ? (
              <div className="flex-1 flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-primary animate-spin" />
              </div>
            ) : questions.length === 0 ? (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-muted-foreground text-sm">No questions available for this subtopic.</p>
              </div>
            ) : (
              <>
                {/* Top strip */}
                <div className="flex items-center justify-between gap-3 flex-shrink-0 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm text-muted-foreground truncate">
                      <span className="text-foreground font-medium">{selectedSubtopic.topic}</span>
                      {" › "}
                      <span className="text-foreground">{selectedSubtopic.subtopic}</span>
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      — Page {progPage}/{Math.ceil(questions.length / PROG_PAGE_SIZE)} ({questions.length} Qs)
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
                  {questions.slice((progPage - 1) * PROG_PAGE_SIZE, progPage * PROG_PAGE_SIZE).map((q, localIdx) => {
                    const qIndex = (progPage - 1) * PROG_PAGE_SIZE + localIdx
                    const state = progStates[qIndex]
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
                          <p className="text-sm font-medium text-foreground leading-relaxed flex-1 whitespace-pre-line">{q.question}</p>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Badge variant="outline" className={cn("text-xs", difficultyColors[q.difficulty])}>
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
                                onClick={() => !isLocked && !result && !state.submitting && handleProgAnswer(qIndex, idx)}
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
                                  <span className="flex-1">{opt}</span>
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
                                onClick={() => progTryAgain(qIndex)}
                                className="border-primary/30 text-primary hover:bg-primary/10 flex-shrink-0"
                              >
                                <RotateCcw className="h-3 w-3 mr-1" />
                                Try Again
                              </Button>
                              <ShowAnswerButton wrongTries={state.wrongTries} onShow={() => updateProgState(qIndex, { revealed: true })} />
                              </div>
                            )}
                          </div>
                        )}
                      </GlassCard>
                    )
                  })}
                </div>

                {/* Pagination */}
                {Math.ceil(questions.length / PROG_PAGE_SIZE) > 1 && (
                  <div className="flex items-center justify-between pt-2 flex-shrink-0">
                    <Button
                      variant="outline" size="sm"
                      onClick={() => setProgPage((p) => Math.max(1, p - 1))}
                      disabled={progPage <= 1}
                      className="text-foreground"
                    >
                      <ArrowLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.ceil(questions.length / PROG_PAGE_SIZE) }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          onClick={() => setProgPage(p)}
                          className={cn(
                            "w-8 h-8 rounded-lg text-xs font-medium transition-all",
                            p === progPage
                              ? "bg-primary/20 text-primary border border-primary/30"
                              : "bg-secondary/50 text-muted-foreground border border-border hover:border-primary/40 hover:text-primary"
                          )}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <Button
                      variant="outline" size="sm"
                      onClick={() => setProgPage((p) => Math.min(Math.ceil(questions.length / PROG_PAGE_SIZE), p + 1))}
                      disabled={progPage >= Math.ceil(questions.length / PROG_PAGE_SIZE)}
                      className="text-foreground"
                    >
                      Next
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        )}
      </div>
    )
  }

  // ── Render: Aptitude ───────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      {/* Back button + header */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <button
          onClick={() => setView("home")}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Brain className="h-4 w-4 text-primary" />
          Aptitude &amp; Reasoning
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 lg:items-start">
        {/* Left sidebar */}
        <div className="w-full lg:w-64 flex-shrink-0 lg:sticky lg:top-4">
          {/* Mobile collapse toggle */}
          <button
            onClick={() => setAptSidebarOpen((o) => !o)}
            className="lg:hidden w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border bg-card mb-2 transition-colors hover:border-primary/40"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Brain className="h-4 w-4 text-primary" />
              Topics
              {selectedAptTopic && (
                <span className="text-primary text-xs font-normal truncate max-w-[120px]">· {selectedAptTopic}{selectedAptSubtopic ? ` › ${selectedAptSubtopic}` : ""}</span>
              )}
            </div>
            <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-200", aptSidebarOpen && "rotate-180")} />
          </button>

          {/* Panel — hidden on mobile when collapsed */}
          <div className={cn("lg:block", aptSidebarOpen ? "block" : "hidden")}>
            <GlassCard className="p-0 overflow-hidden">
              {/* Desktop header */}
              <div className="hidden lg:flex items-center gap-2 px-4 pt-4 pb-3 border-b border-border">
                <Brain className="h-4 w-4 text-primary flex-shrink-0" />
                <span className="font-semibold font-serif text-foreground text-sm">Topics</span>
              </div>

              {/* Scrollable topic list */}
              <div className="max-h-[45vh] lg:max-h-[calc(100vh-14rem)] overflow-y-auto p-2">
                {loadingAptTopics ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-5 w-5 text-primary animate-spin" />
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {aptTopics.map((t) => {
                      const isTopicSelected = selectedAptTopic === t.topic
                      const pct = t.total > 0 ? Math.round((t.answered / t.total) * 100) : 0
                      return (
                        <div key={t.topic}>
                          {/* Topic row */}
                          <button
                            disabled={t.is_locked}
                            onClick={() => {
                              if (isTopicSelected) { setSelectedAptTopic(null); setSelectedAptSubtopic(null) }
                              else { setSelectedAptTopic(t.topic); setSelectedAptSubtopic(null) }
                            }}
                            className={cn(
                              "w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors",
                              t.is_locked
                                ? "text-muted-foreground cursor-not-allowed"
                                : isTopicSelected
                                ? "bg-primary/10 text-primary"
                                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium truncate flex-1">{t.topic}</span>
                              {t.is_locked ? (
                                <Lock className="h-3.5 w-3.5 flex-shrink-0" />
                              ) : <div className="flex items-center gap-1.5 flex-shrink-0">
                                <span className="text-xs opacity-60 tabular-nums">{t.answered}/{t.total}</span>
                                <ChevronDown className={cn(
                                  "h-3.5 w-3.5 transition-transform duration-200",
                                  isTopicSelected ? "rotate-180 text-primary" : "text-muted-foreground"
                                )} />
                              </div>}
                            </div>
                            {t.is_locked
                              ? <span className="block text-xs opacity-80">Not in your college plan</span>
                              : <Progress value={pct} className="h-0.5 mt-1.5 opacity-40" />}
                          </button>

                          {/* Subtopics (only when topic expanded) */}
                          {isTopicSelected && (
                            <div className="ml-3 mt-0.5 space-y-0.5 border-l border-border pl-2">
                              {t.subtopics.map((sub) => {
                                const isActiveSub = selectedAptSubtopic === sub.name
                                const subPct = sub.total > 0 ? Math.round((sub.answered / sub.total) * 100) : 0
                                return (
                                  <button
                                    key={sub.name}
                                    onClick={() => {
                                      selectAptSubtopic(t.topic, sub.name)
                                      if (window.innerWidth < 1024) setAptSidebarOpen(false)
                                    }}
                                    className={cn(
                                      "w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors",
                                      isActiveSub
                                        ? "bg-primary/15 text-primary"
                                        : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                                    )}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-medium truncate flex-1">{sub.name}</span>
                                      <span className="opacity-50 tabular-nums flex-shrink-0">{sub.answered}/{sub.total}</span>
                                    </div>
                                    <Progress value={subPct} className="h-0.5 mt-1 opacity-30" />
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </GlassCard>
          </div>
        </div>

        {/* Right panel */}
        <div className="flex-1 flex flex-col gap-4">
          {!selectedAptSubtopic ? (
            <div className="flex-1 flex items-center justify-center">
              <GlassCard className="text-center max-w-sm">
                <Brain className="h-12 w-12 text-primary/30 mx-auto mb-4" />
                <h3 className="font-semibold font-serif text-foreground mb-2">
                  {selectedAptTopic ? "Select a Subtopic" : "Select a Topic"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {selectedAptTopic ? "Pick a subtopic from the left to start practising" : "Choose an aptitude topic from the left panel"}
                </p>
              </GlassCard>
            </div>
          ) : loadingAptQ ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
            </div>
          ) : (
            <>
              {/* Header row */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">{selectedAptTopic}</span>
                    {selectedAptSubtopic && <> <span className="opacity-50">›</span> <span className="text-foreground">{selectedAptSubtopic}</span></>}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    — Page {aptPage}/{aptTotalPages} ({aptTotal} Qs)
                  </span>
                </div>
                {/* Legend pills */}
                <div className="flex items-center gap-2">
                  <span className="chip chip-success">
                    <span className="w-1.5 h-1.5 rounded-full bg-success" />
                    Correct
                  </span>
                  <span className="chip chip-danger">
                    <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                    Wrong
                  </span>
                  {/* .chip is unlayered, so its `border: 1px solid` shorthand (currentColor)
                      beats Tailwind's layered border-* utilities — set the token inline. */}
                  <span className="chip bg-secondary/30 text-muted-foreground" style={{ borderColor: "var(--border)" }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary border border-border" />
                    Unattempted
                  </span>
                </div>
              </div>

              {/* Question cards */}
              <div className="space-y-3">
                {aptQuestions.map((q, qIdx) => {
                  const state = aptStates[qIdx]
                  if (!state) return null
                  const result = state.result
                  // Use correct_option (letter) — NOT correct_answer (text)
                  const correctKey: string | undefined =
                    result?.correct_option ?? (state.locked ? q.correct_option : undefined)
                  const isAnswered = !!result || state.locked
                  const qNum = (aptPage - 1) * 5 + qIdx + 1

                  return (
                    <GlassCard
                      key={q.id}
                      className="transition-colors duration-200 p-4 sm:p-5"
                    >
                      {/* Question row */}
                      <div className="flex items-start gap-3 mb-3">
                        {/* Number badge */}
                        <span className={cn(
                          "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold border mt-0.5",
                          state.locked && !result ? "opt-correct-fill"
                            : result?.correct ? "opt-correct-fill"
                            : result && !result.correct ? "opt-wrong"
                            : "bg-secondary border-border text-muted-foreground"
                        )}>
                          {result?.correct || (state.locked && !result) ? <CheckCircle className="h-3.5 w-3.5" />
                            : result && !result.correct ? <XCircle className="h-3.5 w-3.5" />
                            : qNum}
                        </span>
                        <p className="text-sm font-medium text-foreground leading-relaxed flex-1 whitespace-pre-line">{q.question}</p>
                      </div>

                      {/* Image */}
                      {q.image_url && (
                        <img src={q.image_url} alt="Figure for this question"
                          className="mb-3 max-h-[26rem] max-w-full rounded-lg border border-border bg-white object-contain"
                        />
                      )}

                      {/* Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {APT_OPTIONS.filter(({ field }) => q[field]).map(({ key, field }) => {
                          const optText = q[field] as string
                          const isSelected = state.selected === key
                          const isCorrectOpt = correctKey ? key === correctKey : false
                          const isWrongSelected = isAnswered && isSelected && !isCorrectOpt
                          // Hold the answer back after a wrong attempt — Retry is still available.
                          const revealCorrect = isCorrectOpt && (state.locked || !!result?.correct || state.revealed)

                          return (
                            <button
                              key={key}
                              onClick={() => !isAnswered && !state.submitting && handleAptAnswer(qIdx, key)}
                              disabled={isAnswered || state.submitting}
                              className={cn(
                                "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-sm border transition-colors duration-150",
                                // Unanswered idle
                                !isAnswered && !isSelected && "border-border text-foreground hover:border-primary/40 hover:bg-primary/5",
                                // Unanswered selected (pre-submit highlight)
                                !isAnswered && isSelected && "opt-selected text-foreground",
                                // Correct option — only once actually solved
                                revealCorrect && "opt-correct",
                                // Wrong selected
                                isAnswered && isWrongSelected && "opt-wrong text-foreground",
                                // Neutral unchosen after answer
                                isAnswered && !revealCorrect && !isWrongSelected && "border-border text-muted-foreground opacity-60",
                              )}
                            >
                              {/* Letter badge */}
                              <span className={cn(
                                "w-5 h-5 rounded-full flex items-center justify-center text-xs font-semibold border flex-shrink-0",
                                revealCorrect ? "opt-correct-fill"
                                  : isAnswered && isWrongSelected ? "opt-wrong-fill"
                                  : !isAnswered && isSelected ? "border-primary text-primary"
                                  : "border-border text-muted-foreground"
                              )}>
                                {key}
                              </span>
                              <span className="flex-1 leading-snug">{optText}</span>
                              {state.submitting && isSelected && <Loader2 className="h-3.5 w-3.5 animate-spin flex-shrink-0 text-primary" />}
                              {revealCorrect && <CheckCircle className="h-3.5 w-3.5 flex-shrink-0 text-success" />}
                              {isAnswered && isWrongSelected && <XCircle className="h-3.5 w-3.5 flex-shrink-0 text-danger" />}
                            </button>
                          )
                        })}
                      </div>

                      {/* Feedback bar */}
                      {isAnswered && (
                        <div className={cn(
                          "info-box mt-3 text-xs text-foreground flex items-start justify-between gap-3",
                          state.locked && !result ? "info-box-success"
                            : result?.correct ? "info-box-success"
                            : "info-box-danger"
                        )}>
                          <div className="flex-1 min-w-0">
                            <p className={cn(
                              "font-medium mb-0.5",
                              (state.locked && !result) || result?.correct ? "text-success" : "text-danger"
                            )}>
                              {state.locked && !result
                                ? "Already answered correctly"
                                : result?.correct
                                ? `Correct${result.points_earned > 0 ? ` — +${result.points_earned} pt` : ""}`
                                : state.revealed
                                ? `The answer is ${result?.correct_option}: ${result?.correct_answer}`
                                : "Incorrect — give it another try"}
                            </p>
                            {/* Explanation names the answer, so keep it hidden until solved or asked for */}
                            {((state.locked && q.explanation) || ((result?.correct || state.revealed) && result?.explanation)) && (
                              <p className="text-muted-foreground leading-relaxed">
                                {result?.explanation ?? q.explanation}
                              </p>
                            )}
                          </div>
                          {result && !result.correct && !state.revealed && (
                            <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
                            <button
                              onClick={() => handleAptTryAgain(qIdx)}
                              className="flex items-center gap-1 text-xs text-primary hover:text-primary border border-primary/30 rounded-lg px-2 py-1 flex-shrink-0 transition-colors"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Retry
                            </button>
                            <ShowAnswerButton wrongTries={state.wrongTries} onShow={() => updateAptState(qIdx, { revealed: true })} />
                            </div>
                          )}
                        </div>
                      )}
                    </GlassCard>
                  )
                })}
              </div>

              {/* Windowed pagination — safe for 2000+ pages */}
              {aptTotalPages > 1 && (() => {
                const delta = 2
                const pages: (number | "…")[] = []
                const addPage = (p: number) => { if (p >= 1 && p <= aptTotalPages) pages.push(p) }
                addPage(1)
                if (aptPage - delta > 2) pages.push("…")
                for (let p = Math.max(2, aptPage - delta); p <= Math.min(aptTotalPages - 1, aptPage + delta); p++) pages.push(p)
                if (aptPage + delta < aptTotalPages - 1) pages.push("…")
                if (aptTotalPages > 1) addPage(aptTotalPages)

                return (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Button variant="outline" size="sm" onClick={() => aptChangePage(aptPage - 1)} disabled={aptPage <= 1} className="text-foreground">
                      <ArrowLeft className="h-4 w-4 mr-1" /> Prev
                    </Button>
                    <div className="flex items-center gap-1 flex-wrap justify-center">
                      {pages.map((p, i) =>
                        p === "…" ? (
                          <span key={`e${i}`} className="w-8 text-center text-xs text-muted-foreground">…</span>
                        ) : (
                          <button
                            key={p}
                            onClick={() => aptChangePage(p as number)}
                            className={cn(
                              "w-8 h-8 rounded-lg text-xs font-medium transition-all border",
                              p === aptPage
                                ? "bg-primary/20 text-primary border-primary/30"
                                : "bg-secondary/50 text-muted-foreground border-border hover:border-primary/40 hover:text-primary"
                            )}
                          >
                            {p}
                          </button>
                        )
                      )}
                    </div>
                    <Button variant="outline" size="sm" onClick={() => aptChangePage(aptPage + 1)} disabled={aptPage >= aptTotalPages} className="text-foreground">
                      Next <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                )
              })()}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default function PracticeMCQPage() {
  return (
    <Suspense>
      <PracticeMCQContent />
    </Suspense>
  )
}
