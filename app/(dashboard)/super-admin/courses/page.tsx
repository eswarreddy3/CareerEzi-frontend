"use client"

import React, { useState, useEffect, useCallback } from "react"
import {
  Plus, Pencil, Trash2, ChevronDown, ChevronRight,
  BookOpen, Loader2, GripVertical, Layers, FileText,
  Clock, Star, Code2, Database, Globe, Brain, Zap,
  AlertTriangle, X, Check, Upload, Search, Download,
  CheckCircle2, AlertCircle, SkipForward,
} from "lucide-react"
import { toast } from "sonner"
import { motion, AnimatePresence } from "framer-motion"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import { can, CONTENT_DELETE } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"
import { youtubeId } from "@/lib/youtube"
import { LessonVideo } from "@/components/lesson-video"
import { CourseQuestionsPanel, type QuestionSource } from "@/components/admin/course-questions"

// ── Types ─────────────────────────────────────────────────────────────────────

interface LessonRow {
  id: number
  course_id: string
  level_id: number | null
  title: string
  video_url: string | null
  duration_mins: number
  order: number
  points: number
  is_active: boolean
  mcq_count: number
}

interface LessonForm {
  title: string
  video_url: string
  duration_mins: string
  points: string
  order: string
}

interface UploadResult {
  imported: number
  skipped: number
  errors: number
  skipped_questions: { row: number; question: string; reason: string }[]
  error_details: { row: number; question?: string; reason: string }[]
  lessons?: { id: number; title: string; imported: number }[]
}

interface LevelRow {
  id: number
  course_id: string
  name: string
  description: string
  order: number
  lesson_count: number
  assignment_count?: number
  lessons: LessonRow[]
}

interface CourseRow {
  id: string
  title: string
  description: string
  skills?: string[]
  category: string
  difficulty: string
  icon: string
  icon_color: string
  prerequisite_id: string | null
  points_per_lesson: number
  is_active: boolean
  order: number
  level_count: number
  lesson_count: number
  levels: LevelRow[]
}

// ── Constants ─────────────────────────────────────────────────────────────────

const DIFFICULTY_OPTIONS = ["Beginner", "Intermediate", "Advanced"]
const CATEGORY_OPTIONS   = ["programming", "aptitude", "domain"]

const ICON_OPTIONS = [
  { value: "Code",     label: "Code" },
  { value: "Database", label: "Database" },
  { value: "Globe",    label: "Globe" },
  { value: "BookOpen", label: "BookOpen" },
  { value: "Brain",    label: "Brain" },
  { value: "Zap",      label: "Zap" },
  { value: "Layers",   label: "Layers" },
  { value: "FileText", label: "FileText" },
  { value: "Braces",   label: "Braces" },
  { value: "Server",   label: "Server" },
  { value: "Terminal", label: "Terminal" },
]

const COLOR_OPTIONS = [
  { value: "text-blue-400",   label: "Blue"   },
  { value: "text-cyan-400",   label: "Cyan"   },
  { value: "text-green-400",  label: "Green"  },
  { value: "text-yellow-400", label: "Yellow" },
  { value: "text-orange-400", label: "Orange" },
  { value: "text-pink-400",   label: "Pink"   },
  { value: "text-purple-400", label: "Purple" },
  { value: "text-red-400",    label: "Red"    },
  { value: "text-teal-400",   label: "Teal"   },
]

const difficultyColor: Record<string, string> = {
  Beginner:     "chip chip-success",
  Intermediate: "chip chip-warning",
  Advanced:     "chip chip-danger",
}

// ── Small helpers ─────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm text-foreground">{label}</Label>
      {children}
    </div>
  )
}

// ── Modal ─────────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: {
  title: string; onClose: () => void; children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/60 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="w-full max-w-lg bg-popover border border-border rounded-2xl shadow-2xl my-auto flex flex-col max-h-[calc(100vh-1.5rem)] sm:max-h-[90vh]"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border flex-shrink-0">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-4 sm:px-6 py-5 overflow-y-auto">{children}</div>
      </motion.div>
    </div>
  )
}

// ── Course Form ───────────────────────────────────────────────────────────────

interface CourseFormState {
  id: string; title: string; description: string; skills: string; category: string
  difficulty: string; icon: string; icon_color: string
  points_per_lesson: string; order: string; prerequisite_id: string
}

const emptyCourse: CourseFormState = {
  id: "", title: "", description: "", skills: "", category: "programming",
  difficulty: "Beginner", icon: "BookOpen", icon_color: "text-blue-400",
  points_per_lesson: "10", order: "0", prerequisite_id: "",
}

const splitSkills = (text: string) => text.split(",").map(s => s.trim()).filter(Boolean)

function CourseModal({ initial, isEdit, courses, onSave, onClose }: {
  initial?: CourseFormState
  isEdit: boolean
  courses: CourseRow[]
  onSave: (data: CourseFormState) => Promise<void>
  onClose: () => void
}) {
  const [form, setForm] = useState<CourseFormState>(initial ?? emptyCourse)
  const [saving, setSaving] = useState(false)

  const set = (k: keyof CourseFormState) => (v: string) =>
    setForm(prev => ({ ...prev, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try { await onSave(form) } finally { setSaving(false) }
  }

  return (
    <Modal title={isEdit ? "Edit Course" : "New Course"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isEdit && (
          <Field label="Course ID *">
            <Input
              placeholder="e.g. python, data-science"
              className="bg-secondary/50 text-xs font-mono"
              value={form.id}
              onChange={e => set("id")(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
              required
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Used as content file key: <code className="text-primary">content/courses/{form.id || "..."}.ts</code>
            </p>
          </Field>
        )}
        <Field label="Title *">
          <Input placeholder="Python" className="bg-secondary/50" value={form.title}
            onChange={e => set("title")(e.target.value)} required />
        </Field>
        <Field label="Description">
          <Input placeholder="Short description..." className="bg-secondary/50" value={form.description}
            onChange={e => set("description")(e.target.value)} />
        </Field>
        <Field label="Skills (comma-separated)">
          <Input placeholder="Python, Data Structures, Functions" className="bg-secondary/50" value={form.skills}
            onChange={e => set("skills")(e.target.value)} />
          <p className="text-[11px] text-muted-foreground mt-1">Shown to students on the course page.</p>
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Category">
            <Select value={form.category} onValueChange={set("category")}>
              <SelectTrigger className="bg-secondary/50"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORY_OPTIONS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Difficulty">
            <Select value={form.difficulty} onValueChange={set("difficulty")}>
              <SelectTrigger className="bg-secondary/50"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DIFFICULTY_OPTIONS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Icon">
            <Select value={form.icon} onValueChange={set("icon")}>
              <SelectTrigger className="bg-secondary/50"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ICON_OPTIONS.map(i => <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Icon Color">
            <Select value={form.icon_color} onValueChange={set("icon_color")}>
              <SelectTrigger className="bg-secondary/50"><SelectValue /></SelectTrigger>
              <SelectContent>
                {COLOR_OPTIONS.map(c => (
                  <SelectItem key={c.value} value={c.value}>
                    <span className={cn("font-medium", c.value)}>{c.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Points / Lesson">
            <Input type="number" min={1} className="bg-secondary/50" value={form.points_per_lesson}
              onChange={e => set("points_per_lesson")(e.target.value)} />
          </Field>
          <Field label="Display Order">
            <Input type="number" min={0} className="bg-secondary/50" value={form.order}
              onChange={e => set("order")(e.target.value)} />
          </Field>
        </div>
        {courses.length > 0 && (
          <Field label="Prerequisite Course">
            <Select value={form.prerequisite_id || "__none__"} onValueChange={v => set("prerequisite_id")(v === "__none__" ? "" : v)}>
              <SelectTrigger className="bg-secondary/50"><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None</SelectItem>
                {courses.filter(c => c.id !== (initial?.id ?? "")).map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="outline" className="flex-1 border-border" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving} className="flex-1 bg-primary text-primary-foreground">
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {isEdit ? "Save Changes" : "Create Course"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ── Level Form ────────────────────────────────────────────────────────────────

function LevelModal({ initial, onSave, onClose }: {
  initial?: { name: string; description: string; order: string }
  onSave: (data: { name: string; description: string; order: string }) => Promise<void>
  onClose: () => void
}) {
  const [form, setForm] = useState(initial ?? { name: "", description: "", order: "1" })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) { toast.error("Level name is required"); return }
    setSaving(true)
    try { await onSave({ ...form, name }) } finally { setSaving(false) }
  }

  return (
    <Modal title={initial ? "Edit Level" : "Add Level"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Level Name *">
          <Input required maxLength={100} list="level-name-suggestions"
            placeholder="e.g. Basics, Intermediate, Advanced, Expert…"
            className="bg-secondary/50" value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          <datalist id="level-name-suggestions">
            <option value="Basics" />
            <option value="Intermediate" />
            <option value="Advanced" />
          </datalist>
          <p className="text-xs text-muted-foreground mt-1">
            Pick a suggestion or type any custom level name.
          </p>
        </Field>
        <Field label="Description">
          <Input placeholder="Optional description"
            className="bg-secondary/50" value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
        </Field>
        <Field label="Order">
          <Input type="number" min={1} className="bg-secondary/50" value={form.order}
            onChange={e => setForm(p => ({ ...p, order: e.target.value }))} />
        </Field>
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="outline" className="flex-1 border-border" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving} className="flex-1 bg-primary text-primary-foreground">
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {initial ? "Save" : "Add Level"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ── Lesson Form ───────────────────────────────────────────────────────────────

function LessonModal({ initial, courseId, onSave, onClose }: {
  initial?: LessonForm
  courseId: string
  onSave: (data: LessonForm) => Promise<void>
  onClose: () => void
}) {
  const [form, setForm] = useState(initial ?? { title: "", video_url: "", duration_mins: "10", points: "10", order: "1" })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave(form)
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Could not save the lesson")
    } finally { setSaving(false) }
  }

  const badVideo = !!form.video_url.trim() && !youtubeId(form.video_url)

  return (
    <Modal title={initial ? "Edit Lesson" : "Add Lesson"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Lesson Title *">
          <Input placeholder="Introduction to Python" className="bg-secondary/50" value={form.title}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
        </Field>
        <Field label="YouTube Video Link (optional)">
          <Input placeholder="https://youtu.be/..." className="bg-secondary/50" value={form.video_url}
            onChange={e => setForm(p => ({ ...p, video_url: e.target.value }))} />
          {badVideo
            ? <p className="text-[11px] text-danger">Enter a link to one YouTube video.</p>
            : <p className="text-[11px] text-muted-foreground">Set the video to Unlisted on YouTube. Private videos do not play here.</p>}
          <LessonVideo url={form.video_url} title={form.title} />
        </Field>
        <div className="grid grid-cols-3 sm:grid-cols-3 gap-3">
          <Field label="Duration (min)">
            <Input type="number" min={1} className="bg-secondary/50" value={form.duration_mins}
              onChange={e => setForm(p => ({ ...p, duration_mins: e.target.value }))} />
          </Field>
          <Field label="Points">
            <Input type="number" min={1} className="bg-secondary/50" value={form.points}
              onChange={e => setForm(p => ({ ...p, points: e.target.value }))} />
          </Field>
          <Field label="Order">
            <Input type="number" min={1} className="bg-secondary/50" value={form.order}
              onChange={e => setForm(p => ({ ...p, order: e.target.value }))} />
          </Field>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Content file: <code className="text-primary">content/courses/{courseId}.ts</code> — keyed by lesson order
        </p>
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="outline" className="flex-1 border-border" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving || badVideo} className="flex-1 bg-primary text-primary-foreground">
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {initial ? "Save" : "Add Lesson"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ── MCQ Upload Modal ──────────────────────────────────────────────────────────

const CSV_HEADERS = [
  "question", "option_a", "option_b", "option_c", "option_d", "option_e",
  "correct_option", "correct_answer", "explanation", "difficulty", "points",
  "image_url", "tag",
]

// Two filled sample rows so the user sees exactly what every column expects
const CSV_SAMPLE_ROWS = [
  [
    "What is a variable in Python?",
    "A named memory location",
    "A loop construct",
    "A function definition",
    "A class object",
    "",                                    // option_e — leave blank if unused
    "A",
    "A named memory location",
    "Variables store data values that can be referenced and manipulated in a program.",
    "Easy",
    "2",
    "",                                    // image_url — URL or blank
    "",                                    // tag — e.g. TCS, Infosys, or blank
  ],
  [
    "Which keyword defines a function in Python?",
    "func",
    "def",
    "define",
    "function",
    "",
    "B",
    "def",
    "The def keyword is used to define a function in Python.",
    "Easy",
    "2",
    "",
    "TCS",
  ],
]

function downloadCSV(filename: string, headers: string[], rows: string[][]) {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
  const lines = [headers.join(","), ...rows.map(row => row.map(escape).join(","))]
  // The BOM makes Excel read the file as UTF-8, so symbols such as → and ≤ survive
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** One row per lesson with only the lesson filled in: copy a row for each further question. */
function downloadCourseTemplate(course: CourseRow) {
  const lessons = courseLessons(course)
  const rows = lessons.map(l => {
    // A title used twice cannot tell which lesson is meant, so those rows get the number
    const repeated = lessons.filter(x => x.title.trim().toLowerCase() === l.title.trim().toLowerCase()).length > 1
    return [repeated ? String(l.order) : l.title, ...CSV_HEADERS.map(() => "")]
  })
  downloadCSV(`${course.id}_mcq_template.csv`, ["lesson", ...CSV_HEADERS], rows)
}

const courseLessons = (course: CourseRow) =>
  course.levels.flatMap(l => l.lessons).filter(l => l.is_active).sort((a, b) => a.order - b.order)

/** Upload practice questions for one lesson, or for many lessons of a course in one file. */
function MCQUploadModal({ target, onClose, onSuccess }: {
  target: { lesson: LessonRow } | { course: CourseRow }
  onClose: () => void
  onSuccess: (result: UploadResult) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const course = "course" in target ? target.course : null
  const title = "course" in target ? target.course.title : target.lesson.title
  const url = "course" in target
    ? `/super-admin/courses/${target.course.id}/mcq/upload`
    : `/super-admin/lessons/${target.lesson.id}/mcq/upload`

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f?.name.toLowerCase().endsWith(".csv")) setFile(f)
    else toast.error("Only CSV files are supported")
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await api.post(url, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      setResult(res.data)
      onSuccess(res.data)
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Upload failed")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/60 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="w-full max-w-xl bg-popover border border-border rounded-2xl shadow-2xl my-auto flex flex-col max-h-[calc(100vh-1.5rem)] sm:max-h-[90vh]"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h3 className="text-base font-semibold text-foreground">{course ? "Upload MCQs for the whole course" : "Upload MCQ"}</h3>
            <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px] sm:max-w-sm">{title}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-5 space-y-4 overflow-y-auto">
          {/* Sample CSV download */}
          <button
            onClick={() => course ? downloadCourseTemplate(course) : downloadCSV("mcq_sample.csv", CSV_HEADERS, CSV_SAMPLE_ROWS)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-primary/25 bg-primary/5 hover:bg-primary/10 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
                <Download className="h-4 w-4 text-primary" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-foreground">{course ? "Download template" : "Download Sample CSV"}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {course ? `${courseLessons(course).length} lessons already filled in` : "13 columns · 2 filled rows"} · open in Excel or Sheets
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-primary/60 group-hover:text-primary transition-colors" />
          </button>

          {course && !result && (
            <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
              <li>Fill in one question per row, and copy the lesson name to each further row for that lesson.</li>
              <li>The <code className="text-primary">lesson</code> column takes the lesson name or its number. Lessons left empty are ignored.</li>
              <li>In Excel, save as <span className="text-foreground">CSV UTF-8</span>, or symbols such as → and ≤ turn into question marks.</li>
            </ul>
          )}

          {/* Upload result */}
          {result ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="info-box info-box-success p-3 text-center">
                  <p className="text-2xl font-bold text-success">{result.imported}</p>
                  <p className="text-xs text-success/70 mt-0.5">Imported</p>
                </div>
                <div className="info-box info-box-warning p-3 text-center">
                  <p className="text-2xl font-bold text-warning">{result.skipped}</p>
                  <p className="text-xs text-warning/70 mt-0.5">Skipped</p>
                </div>
                <div className="info-box info-box-danger p-3 text-center">
                  <p className="text-2xl font-bold text-danger">{result.errors}</p>
                  <p className="text-xs text-danger/70 mt-0.5">Errors</p>
                </div>
              </div>

              {course && !!result.lessons?.length && (
                <div className="info-box info-box-success p-3 space-y-1.5 max-h-40 overflow-y-auto">
                  <p className="text-xs font-medium text-success">Added to {result.lessons.length} lesson{result.lessons.length === 1 ? "" : "s"}</p>
                  {result.lessons.map(l => (
                    <p key={l.id} className="flex justify-between gap-3 text-xs text-muted-foreground">
                      <span className="min-w-0 truncate">{l.title}</span>
                      <span className="tabular-nums text-foreground">{l.imported}</span>
                    </p>
                  ))}
                </div>
              )}

              {result.skipped_questions.length > 0 && (
                <div className="info-box info-box-warning p-3 space-y-1.5 max-h-32 overflow-y-auto">
                  <p className="text-xs font-medium text-warning flex items-center gap-1.5">
                    <SkipForward className="h-3.5 w-3.5" />Skipped (duplicates)
                  </p>
                  {result.skipped_questions.map((s, i) => (
                    <p key={i} className="text-xs text-muted-foreground">
                      Row {s.row}: <span className="text-foreground/80">{s.question}</span>
                    </p>
                  ))}
                </div>
              )}

              {result.error_details.length > 0 && (
                <div className="info-box info-box-danger p-3 space-y-1.5 max-h-32 overflow-y-auto">
                  <p className="text-xs font-medium text-danger flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5" />Errors
                  </p>
                  {result.error_details.map((e, i) => (
                    <p key={i} className="text-xs text-muted-foreground">
                      Row {e.row}: <span className="text-danger">{e.reason}</span>
                      {e.question && <> — <span className="text-foreground/80">{e.question}</span></>}
                    </p>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <Button variant="outline" className="flex-1 border-border text-sm" onClick={() => { setResult(null); setFile(null) }}>
                  Upload More
                </Button>
                <Button className="flex-1 bg-primary text-primary-foreground text-sm" onClick={onClose}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Drop zone */}
              <div
                onDragOver={e => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className={cn(
                  "relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all",
                  dragging
                    ? "border-primary bg-primary/10"
                    : file
                    ? "border-success/50 bg-success/5"
                    : "border-border hover:border-border/70 hover:bg-white/[0.02]"
                )}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0]
                    if (f) setFile(f)
                  }}
                />
                {file ? (
                  <div className="flex flex-col items-center gap-2">
                    <CheckCircle2 className="h-8 w-8 text-success" />
                    <p className="text-sm font-medium text-foreground">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                    <button
                      onClick={e => { e.stopPropagation(); setFile(null) }}
                      className="text-xs text-muted-foreground hover:text-danger transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="h-8 w-8 text-muted-foreground" />
                    <p className="text-sm text-foreground">Drop your CSV here or click to browse</p>
                    <p className="text-xs text-muted-foreground">Only .csv files are supported</p>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 border-border" onClick={onClose}>Cancel</Button>
                <Button
                  className="flex-1 bg-primary text-primary-foreground"
                  disabled={!file || uploading}
                  onClick={handleUpload}
                >
                  {uploading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  {uploading ? "Uploading…" : "Upload"}
                </Button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}

// ── Assignment Upload Modal ────────────────────────────────────────────────────

const ASSIGNMENT_SAMPLE_CSV = [
  "question,option_a,option_b,option_c,option_d,correct_option,topic,subtopic,explanation,difficulty,points,tag",
  "What is the output of print(2**3)?,6,8,9,4,B,Python,Operators,2**3 is 2 to the power 3 which equals 8,Easy,5,",
  "Which keyword is used to define a function in Python?,func,def,function,lambda,B,Python,Functions,The 'def' keyword is used to define a function.,Easy,5,",
].join("\n")

function AssignmentUploadModal({ level, onClose, onSuccess }: {
  level: LevelRow
  onClose: () => void
  onSuccess: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)

  const handleFile = (f: File) => {
    if (!f.name.toLowerCase().endsWith(".csv")) {
      toast.error("Only CSV files are supported")
      return
    }
    setFile(f)
    setResult(null)
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await api.post(`/super-admin/levels/${level.id}/assignments/upload`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      setResult(res.data)
      if (res.data.imported > 0) onSuccess()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Upload failed")
    } finally {
      setUploading(false)
    }
  }

  const downloadSample = () => {
    const blob = new Blob([ASSIGNMENT_SAMPLE_CSV], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "assignment_questions_sample.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/60 p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-popover border border-border rounded-2xl w-full max-w-lg shadow-2xl my-auto flex flex-col max-h-[calc(100vh-1.5rem)] sm:max-h-[90vh]"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h3 className="text-base font-semibold text-foreground">Upload Assignments</h3>
            <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px] sm:max-w-sm">{level.name}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <Button size="sm" variant="outline" className="border-border text-xs gap-1.5 w-full" onClick={downloadSample}>
            <Download className="h-3.5 w-3.5" />
            Download Sample CSV
          </Button>

          {!result ? (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
                onClick={() => document.getElementById("assignment-csv-input")?.click()}
                className={cn(
                  "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
                  dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-white/[0.02]"
                )}
              >
                <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                {file ? (
                  <p className="text-sm font-medium text-foreground">{file.name}</p>
                ) : (
                  <>
                    <p className="text-sm text-foreground font-medium">Drop CSV here or click to browse</p>
                    <p className="text-xs text-muted-foreground mt-1">Required: question, option_a–d, correct_option, topic, subtopic</p>
                  </>
                )}
                <input
                  id="assignment-csv-input"
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" className="border-border" onClick={onClose}>Cancel</Button>
                <Button
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5"
                  disabled={!file || uploading}
                  onClick={handleUpload}
                >
                  {uploading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  {uploading ? "Uploading…" : "Upload"}
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="info-box info-box-success p-3">
                  <p className="text-2xl font-bold text-success">{result.imported}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Imported</p>
                </div>
                <div className="info-box info-box-warning p-3">
                  <p className="text-2xl font-bold text-warning">{result.skipped}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Skipped</p>
                </div>
                <div className="info-box info-box-danger p-3">
                  <p className="text-2xl font-bold text-danger">{result.errors}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Errors</p>
                </div>
              </div>

              {result.error_details.length > 0 && (
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  <p className="text-xs font-semibold text-danger">Errors:</p>
                  {result.error_details.map((e, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <AlertCircle className="h-3 w-3 text-danger flex-shrink-0 mt-0.5" />
                      <span>Row {e.row}: {e.reason}{e.question ? ` — "${e.question}"` : ""}</span>
                    </div>
                  ))}
                </div>
              )}

              {result.skipped_questions.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  <p className="text-xs font-semibold text-warning">Skipped (duplicates):</p>
                  {result.skipped_questions.map((s, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <SkipForward className="h-3 w-3 text-warning flex-shrink-0 mt-0.5" />
                      <span>Row {s.row}: {s.question}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline" className="border-border" onClick={() => { setFile(null); setResult(null) }}>
                  Upload More
                </Button>
                <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={onClose}>
                  Done
                </Button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}

/** Opens the questions of a lesson or level; says how many there are, or that there are none. */
function QuestionsButton({ icon: Icon, label, count, onClick }: {
  icon: React.ElementType; label: string; count: number; onClick: () => void
}) {
  return (
    <Button size="sm" variant="ghost" onClick={onClick}
      title={count ? `View and edit (${count})` : "None yet: open to upload"}
      className={cn(
        "h-7 px-2 text-xs gap-1.5 border",
        count ? "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
              : "border-dashed border-border text-muted-foreground hover:text-foreground"
      )}>
      <Icon className="h-3 w-3" />{label}<span className="tabular-nums">{count}</span>
    </Button>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function CoursesPage() {
  const canDelete = can(useAuthStore((s) => s.user), CONTENT_DELETE)
  const [courses, setCourses]             = useState<CourseRow[]>([])
  const [loading, setLoading]             = useState(true)
  const [selectedId, setSelectedId]       = useState<string | null>(null)
  const [search, setSearch]               = useState("")
  const [expandedLevels, setExpandedLevels] = useState<Set<number>>(new Set())

  // Modals
  const [courseModal, setCourseModal]     = useState<"create" | CourseRow | null>(null)
  const [levelModal, setLevelModal]       = useState<{ courseId: string; level?: LevelRow } | null>(null)
  const [lessonModal, setLessonModal]     = useState<{ courseId: string; levelId: number; lesson?: LessonRow } | null>(null)

  // Delete confirmations
  const [deleteCourse, setDeleteCourse]   = useState<CourseRow | null>(null)
  const [deleteLevel, setDeleteLevel]     = useState<{ courseId: string; level: LevelRow } | null>(null)
  const [deleteLesson, setDeleteLesson]   = useState<{ courseId: string; lesson: LessonRow } | null>(null)

  const [deleting, setDeleting]           = useState(false)

  // Question list (MCQs of a lesson, assignment of a level) and the uploads opened from it
  const [questions, setQuestions]         = useState<QuestionSource | null>(null)
  const [mcqUpload, setMcqUpload]         = useState<LessonRow | null>(null)
  const [courseUpload, setCourseUpload]   = useState<CourseRow | null>(null)

  const [assignmentUpload, setAssignmentUpload] = useState<LevelRow | null>(null)

  const fetchCourses = useCallback(async () => {
    try {
      const res = await api.get("/super-admin/courses?manage=true")
      setCourses(res.data)
      return res.data as CourseRow[]
    } catch {
      toast.error("Failed to load courses")
    } finally {
      setLoading(false)
    }
  }, [])

  const selectCourse = (course: CourseRow) => {
    setSelectedId(course.id)
    setExpandedLevels(new Set(course.levels.slice(0, 1).map(l => l.id)))
  }

  useEffect(() => {
    fetchCourses().then(list => {
      // Small screens show the list first, then one course at a time
      if (list?.length && window.matchMedia("(min-width: 1024px)").matches) selectCourse(list[0])
    })
  }, [fetchCourses])

  const selected = courses.find(c => c.id === selectedId) ?? null
  const needle = search.trim().toLowerCase()
  const shownCourses = courses.filter(c => `${c.title} ${c.id}`.toLowerCase().includes(needle))

  const toggleLevel = (id: number) => setExpandedLevels(prev => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleCreateCourse = async (form: CourseFormState) => {
    await api.post("/super-admin/courses", {
      id: form.id,
      title: form.title,
      description: form.description,
      skills: splitSkills(form.skills),
      category: form.category,
      difficulty: form.difficulty,
      icon: form.icon,
      icon_color: form.icon_color,
      points_per_lesson: parseInt(form.points_per_lesson),
      order: parseInt(form.order),
      prerequisite_id: form.prerequisite_id || null,
    })
    toast.success("Course created")
    setCourseModal(null)
    await fetchCourses()
  }

  const handleEditCourse = async (form: CourseFormState) => {
    await api.patch(`/super-admin/courses/${(courseModal as CourseRow).id}`, {
      title: form.title,
      description: form.description,
      skills: splitSkills(form.skills),
      category: form.category,
      difficulty: form.difficulty,
      icon: form.icon,
      icon_color: form.icon_color,
      points_per_lesson: parseInt(form.points_per_lesson),
      order: parseInt(form.order),
      prerequisite_id: form.prerequisite_id || null,
    })
    toast.success("Course updated")
    setCourseModal(null)
    await fetchCourses()
  }

  const handleDeleteCourse = async () => {
    if (!deleteCourse) return
    setDeleting(true)
    try {
      await api.delete(`/super-admin/courses/${deleteCourse.id}`)
      toast.success(`Course "${deleteCourse.title}" deleted`)
      if (selectedId === deleteCourse.id) setSelectedId(null)
      setDeleteCourse(null)
      await fetchCourses()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Delete failed")
    } finally {
      setDeleting(false)
    }
  }

  const handleCreateLevel = async (form: { name: string; description: string; order: string }) => {
    if (!levelModal) return
    await api.post(`/super-admin/courses/${levelModal.courseId}/levels`, {
      name: form.name, description: form.description, order: parseInt(form.order),
    })
    toast.success("Level added")
    setLevelModal(null)
    await fetchCourses()
  }

  const handleEditLevel = async (form: { name: string; description: string; order: string }) => {
    if (!levelModal?.level) return
    await api.patch(`/super-admin/courses/${levelModal.courseId}/levels/${levelModal.level.id}`, {
      name: form.name, description: form.description, order: parseInt(form.order),
    })
    toast.success("Level updated")
    setLevelModal(null)
    await fetchCourses()
  }

  const handleDeleteLevel = async () => {
    if (!deleteLevel) return
    setDeleting(true)
    try {
      await api.delete(`/super-admin/courses/${deleteLevel.courseId}/levels/${deleteLevel.level.id}`)
      toast.success(`Level "${deleteLevel.level.name}" deleted`)
      setDeleteLevel(null)
      await fetchCourses()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Delete failed")
    } finally {
      setDeleting(false)
    }
  }

  const handleCreateLesson = async (form: LessonForm) => {
    if (!lessonModal) return
    await api.post(`/super-admin/courses/${lessonModal.courseId}/levels/${lessonModal.levelId}/lessons`, {
      title: form.title,
      video_url: form.video_url.trim(),
      duration_mins: parseInt(form.duration_mins),
      points: parseInt(form.points),
      order: parseInt(form.order),
    })
    toast.success("Lesson added")
    setLessonModal(null)
    await fetchCourses()
  }

  const handleEditLesson = async (form: LessonForm) => {
    if (!lessonModal?.lesson) return
    await api.patch(`/super-admin/courses/${lessonModal.courseId}/lessons/${lessonModal.lesson.id}`, {
      title: form.title,
      video_url: form.video_url.trim(),
      duration_mins: parseInt(form.duration_mins),
      points: parseInt(form.points),
      order: parseInt(form.order),
    })
    toast.success("Lesson updated")
    setLessonModal(null)
    await fetchCourses()
  }

  const handleDeleteLesson = async () => {
    if (!deleteLesson) return
    setDeleting(true)
    try {
      await api.delete(`/super-admin/courses/${deleteLesson.courseId}/lessons/${deleteLesson.lesson.id}`)
      toast.success("Lesson deleted")
      setDeleteLesson(null)
      await fetchCourses()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Delete failed")
    } finally {
      setDeleting(false)
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    // From lg up the page is exactly one screen high (the layout pads it by 4rem):
    // the course list and the open course scroll on their own.
    <div className="flex flex-col gap-4 lg:h-[calc(100dvh-4rem)]">
      {/* Header */}
      <div className={cn("items-center justify-between gap-4 flex-shrink-0", selected ? "hidden lg:flex" : "flex")}>
        <div>
          <h1 className="text-2xl font-bold font-serif text-foreground">Courses</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">Levels, lessons, MCQs and assignments</p>
        </div>
        <Button onClick={() => setCourseModal("create")} className="bg-primary text-primary-foreground">
          <Plus className="h-4 w-4 mr-2" />New Course
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-4 flex-1 min-h-0">
          <Skeleton className="h-64 lg:h-full rounded-xl" />
          <Skeleton className="h-64 lg:h-full rounded-xl" />
        </div>
      ) : courses.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No courses yet. Create your first course.</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] gap-4 flex-1 min-h-0">

          {/* ── Course list ─────────────────────────────────────── */}
          <GlassCard className={cn("p-0 flex-col overflow-hidden min-h-0", selected ? "hidden lg:flex" : "flex")}>
            <div className="p-3 border-b border-border flex-shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder={`Search ${courses.length} courses…`} aria-label="Search courses"
                  className="pl-9 h-9 bg-secondary/50" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-0.5">
              {shownCourses.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">No course matches your search</p>
              )}
              {shownCourses.map(course => (
                <button
                  key={course.id}
                  type="button"
                  aria-current={selectedId === course.id}
                  onClick={() => selectCourse(course)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors",
                    selectedId === course.id ? "bg-primary/10" : "hover:bg-secondary/60"
                  )}
                >
                  <BookOpen className={cn("h-4 w-4 flex-shrink-0", course.icon_color)} />
                  <span className="flex-1 min-w-0">
                    <span className={cn("block text-sm font-medium truncate", selectedId === course.id ? "text-primary" : "text-foreground")}>
                      {course.title}
                    </span>
                    <span className="block text-xs text-muted-foreground mt-0.5">
                      {course.difficulty} · {course.level_count} levels · {course.lesson_count} lessons
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0 lg:hidden" />
                </button>
              ))}
            </div>
          </GlassCard>

          {/* ── Course detail ────────────────────────────────────── */}
          {selected ? (
            <GlassCard className="p-0 flex flex-col overflow-hidden min-h-0">
              {/* Course header: stays in place while the levels scroll */}
              <div className="px-4 sm:px-5 py-4 border-b border-border flex-shrink-0">
                <button type="button" onClick={() => setSelectedId(null)}
                  className="lg:hidden flex items-center gap-1 text-xs text-muted-foreground mb-3">
                  <ChevronRight className="h-3.5 w-3.5 rotate-180" />All courses
                </button>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold font-serif text-foreground">{selected.title}</h2>
                    {selected.description && (
                      <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2" title={selected.description}>{selected.description}</p>
                    )}
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button size="sm" variant="outline" className="border-border h-8"
                      onClick={() => setLevelModal({ courseId: selected.id })}>
                      <Plus className="h-3.5 w-3.5 sm:mr-1.5" /><span className="sr-only sm:not-sr-only">Add Level</span>
                    </Button>
                    {selected.levels.some(l => l.lessons.some(x => x.is_active)) && (
                      <Button size="sm" variant="outline" className="border-border h-8" title="Upload practice questions for the whole course"
                        onClick={() => setCourseUpload(selected)}>
                        <Upload className="h-3.5 w-3.5 sm:mr-1.5" /><span className="sr-only sm:not-sr-only">Upload MCQs</span>
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="border-border h-8"
                      onClick={() => setCourseModal(selected)}>
                      <Pencil className="h-3.5 w-3.5 sm:mr-1.5" /><span className="sr-only sm:not-sr-only">Edit</span>
                    </Button>
                    {canDelete && (
                      <Button size="sm" variant="outline" aria-label="Delete course" title="Delete course"
                        className="border-danger/30 text-danger hover:bg-danger/10 h-8"
                        onClick={() => setDeleteCourse(selected)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <Badge variant="outline" className={cn("text-xs", difficultyColor[selected.difficulty])}>{selected.difficulty}</Badge>
                  <Badge variant="outline" className="text-xs border-border text-muted-foreground">{selected.category}</Badge>
                  <Badge variant="outline" className="text-xs border-border text-muted-foreground">
                    <Star className="h-3 w-3 mr-1" />{selected.points_per_lesson} pts/lesson
                  </Badge>
                  {selected.prerequisite_id && (
                    <Badge variant="outline" className="text-xs border-warning/30 text-warning">Requires: {selected.prerequisite_id}</Badge>
                  )}
                  <code className="text-[11px] text-muted-foreground break-all" title="Content file">content/courses/{selected.id}.ts</code>
                </div>
              </div>

              {/* Levels & lessons */}
              <div key={selected.id} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-3">
                {selected.levels.length === 0 ? (
                  <div className="py-12 text-center">
                    <Layers className="h-7 w-7 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No levels yet. Add the first one to start.</p>
                  </div>
                ) : selected.levels.map(level => {
                  const open = expandedLevels.has(level.id)
                  return (
                    <div key={level.id} className="rounded-lg border border-border overflow-hidden">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 bg-secondary/40">
                        <button type="button" aria-expanded={open} onClick={() => toggleLevel(level.id)}
                          className="flex items-center gap-2 flex-1 min-w-40 text-left py-1">
                          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform flex-shrink-0", !open && "-rotate-90")} />
                          <span className="min-w-0">
                            <span className="text-sm font-semibold text-foreground">{level.name}</span>
                            <span className="text-xs text-muted-foreground ml-2 whitespace-nowrap">
                              {level.lesson_count} lesson{level.lesson_count !== 1 ? "s" : ""}
                            </span>
                            {level.description && (
                              <span className="block text-xs text-muted-foreground truncate">{level.description}</span>
                            )}
                          </span>
                        </button>
                        <div className="flex items-center gap-1 ml-auto">
                          <QuestionsButton icon={FileText} label="Assignment" count={level.assignment_count ?? 0}
                            onClick={() => setQuestions({ kind: "assignment", id: level.id, title: `${selected.title} · ${level.name}` })} />
                          <Button size="sm" variant="ghost" aria-label={`Edit ${level.name}`} title="Edit level"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                            onClick={() => setLevelModal({ courseId: selected.id, level })}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {canDelete && (
                            <Button size="sm" variant="ghost" aria-label={`Delete ${level.name}`} title="Delete level"
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-danger"
                              onClick={() => setDeleteLevel({ courseId: selected.id, level })}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>

                      {open && (
                        <div className="border-t border-border divide-y divide-border/50">
                          {level.lessons.length === 0 && (
                            <p className="px-4 py-3 text-xs text-muted-foreground">No lessons yet.</p>
                          )}
                          {level.lessons.map(lesson => (
                            <div key={lesson.id} className="flex items-center gap-2 sm:gap-3 pl-3 sm:pl-4 pr-3 py-1.5 hover:bg-secondary/30">
                              <span className="text-xs text-muted-foreground w-5 text-right flex-shrink-0">{lesson.order}</span>
                              <span className="flex-1 min-w-0 text-sm text-foreground sm:truncate" title={lesson.title}>{lesson.title}</span>
                              <span className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground flex-shrink-0">
                                <span className="flex items-center gap-1" title="Duration"><Clock className="h-3 w-3" />{lesson.duration_mins}m</span>
                                <span className="flex items-center gap-1" title="Points"><Star className="h-3 w-3" />{lesson.points}</span>
                              </span>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <QuestionsButton icon={Brain} label="MCQ" count={lesson.mcq_count}
                                  onClick={() => setQuestions({ kind: "mcq", id: lesson.id, title: lesson.title })} />
                                <Button size="sm" variant="ghost" aria-label={`Edit ${lesson.title}`} title="Edit lesson"
                                  className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                  onClick={() => setLessonModal({ courseId: selected.id, levelId: level.id, lesson })}>
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                {canDelete && (
                                  <Button size="sm" variant="ghost" aria-label={`Delete ${lesson.title}`} title="Delete lesson"
                                    className="h-7 w-7 p-0 text-muted-foreground hover:text-danger"
                                    onClick={() => setDeleteLesson({ courseId: selected.id, lesson })}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                          <div className="px-3 py-1.5">
                            <Button size="sm" variant="ghost"
                              className="h-7 text-xs text-primary hover:text-primary hover:bg-primary/10"
                              onClick={() => setLessonModal({ courseId: selected.id, levelId: level.id })}>
                              <Plus className="h-3 w-3 mr-1" />Add Lesson
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </GlassCard>
          ) : (
            <GlassCard className="hidden lg:flex items-center justify-center">
              <p className="text-sm text-muted-foreground">Select a course to manage it</p>
            </GlassCard>
          )}
        </div>
      )}

      {/* ── Modals ────────────────────────────────────────────────────────── */}
      {/* ── Questions ── */}
      <AnimatePresence>
        {questions && (
          <CourseQuestionsPanel
            key="questions"
            source={questions}
            onClose={() => setQuestions(null)}
            onUploadClick={() => {
              if (questions.kind === "mcq") {
                setMcqUpload(selected?.levels.flatMap(l => l.lessons).find(l => l.id === questions.id) ?? null)
              } else {
                setAssignmentUpload(selected?.levels.find(l => l.id === questions.id) ?? null)
              }
              setQuestions(null)
            }}
            onChanged={fetchCourses}
          />
        )}
        {mcqUpload && (
          <MCQUploadModal
            key="mcq-upload"
            target={{ lesson: mcqUpload }}
            onClose={() => { setQuestions({ kind: "mcq", id: mcqUpload.id, title: mcqUpload.title }); setMcqUpload(null) }}
            onSuccess={() => fetchCourses()}
          />
        )}
        {courseUpload && (
          <MCQUploadModal
            key="course-mcq-upload"
            target={{ course: courseUpload }}
            onClose={() => setCourseUpload(null)}
            onSuccess={() => fetchCourses()}
          />
        )}
        {assignmentUpload && (
          <AssignmentUploadModal
            key="assignment-upload"
            level={assignmentUpload}
            onClose={() => { setQuestions({ kind: "assignment", id: assignmentUpload.id, title: assignmentUpload.name }); setAssignmentUpload(null) }}
            onSuccess={() => fetchCourses()}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {courseModal === "create" && (
          <CourseModal
            isEdit={false}
            courses={courses}
            onSave={handleCreateCourse}
            onClose={() => setCourseModal(null)}
          />
        )}
        {courseModal && courseModal !== "create" && (
          <CourseModal
            isEdit
            initial={{
              id: courseModal.id,
              title: courseModal.title,
              description: courseModal.description || "",
              skills: (courseModal.skills ?? []).join(", "),
              category: courseModal.category,
              difficulty: courseModal.difficulty,
              icon: courseModal.icon,
              icon_color: courseModal.icon_color,
              points_per_lesson: String(courseModal.points_per_lesson),
              order: String(courseModal.order),
              prerequisite_id: courseModal.prerequisite_id || "",
            }}
            courses={courses}
            onSave={handleEditCourse}
            onClose={() => setCourseModal(null)}
          />
        )}
        {levelModal && !levelModal.level && (
          <LevelModal
            onSave={handleCreateLevel}
            onClose={() => setLevelModal(null)}
          />
        )}
        {levelModal?.level && (
          <LevelModal
            initial={{
              name: levelModal.level.name,
              description: levelModal.level.description || "",
              order: String(levelModal.level.order),
            }}
            onSave={handleEditLevel}
            onClose={() => setLevelModal(null)}
          />
        )}
        {lessonModal && !lessonModal.lesson && (
          <LessonModal
            courseId={lessonModal.courseId}
            onSave={handleCreateLesson}
            onClose={() => setLessonModal(null)}
          />
        )}
        {lessonModal?.lesson && (
          <LessonModal
            courseId={lessonModal.courseId}
            initial={{
              title: lessonModal.lesson.title,
              video_url: lessonModal.lesson.video_url ?? "",
              duration_mins: String(lessonModal.lesson.duration_mins),
              points: String(lessonModal.lesson.points),
              order: String(lessonModal.lesson.order),
            }}
            onSave={handleEditLesson}
            onClose={() => setLessonModal(null)}
          />
        )}
      </AnimatePresence>

      {/* ── Delete confirmations ──────────────────────────────────────────── */}
      <AlertDialog open={!!deleteCourse} onOpenChange={o => !o && setDeleteCourse(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-danger" />
              Delete Course
            </AlertDialogTitle>
            <AlertDialogDescription>
              Delete <strong>{deleteCourse?.title}</strong>? This also deletes its levels, lessons, questions and assignments,
              and all student progress in it. Certificates already issued stay valid. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCourse}
              disabled={deleting}
              className="bg-danger hover:bg-danger/90 text-white"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteLevel} onOpenChange={o => !o && setDeleteLevel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Level</AlertDialogTitle>
            <AlertDialogDescription>
              Delete level <strong>{deleteLevel?.level.name}</strong>?
              Its lessons stay in the course but become unassigned. Its assignment and the students&apos; results in it are deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteLevel}
              disabled={deleting}
              className="bg-danger hover:bg-danger/90 text-white"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Delete Level
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteLesson} onOpenChange={o => !o && setDeleteLesson(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lesson</AlertDialogTitle>
            <AlertDialogDescription>
              Delete lesson <strong>{deleteLesson?.lesson.title}</strong>?
              Its questions and all student progress in it are deleted too.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteLesson}
              disabled={deleting}
              className="bg-danger hover:bg-danger/90 text-white"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Delete Lesson
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
