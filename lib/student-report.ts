import { toast } from "sonner"
import { media } from "@/lib/public-profile"

// ─── Shared types ─────────────────────────────────────────────────────────────

export interface StudentProfile {
  id: number; name: string; email: string; roll_number: string
  branch: string; section: string; passout_year: number
  phone: string; linkedin: string; github: string
  points: number; avatar: string | null; streak: number; longest_streak: number; last_active: string | null; created_at: string | null
}

export interface MCQData {
  total: number; correct: number; accuracy: number
  topics: { topic: string; total: number; correct: number; accuracy: number }[]
}

export interface CodingData {
  total_submissions: number; problems_solved: number
  difficulty_breakdown: { difficulty: string; solved: number; attempted: number }[]
  recent: { problem_title: string; difficulty: string; status: string; language: string; submitted_at: string }[]
}

export interface AssignmentData {
  total: number; avg_percentage: number
  list: { level_id: number; title?: string; score: number; correct_count: number; total_questions: number; percentage: number; completed_at: string }[]
}

export interface LessonData {
  completed: number
  courses: { course_id: string; course_title: string; completed: number; total: number; percentage: number }[]
}

export interface StudentPerformance {
  student: StudentProfile
  mcq: MCQData
  coding: CodingData
  assignments: AssignmentData
  lessons: LessonData
}

// ─── PDF generator ────────────────────────────────────────────────────────────

function fmtDate(iso: string | null): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
}

/** Anything typed by a student or an admin must be escaped before it goes into the report's HTML. */
function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

const GREEN = "#059669", AMBER = "#D97706", RED = "#DC2626", BLUE = "#2563EB", PURPLE = "#7C3AED"

const diffColor = (d: string) => d === "Easy" ? GREEN : d === "Medium" ? AMBER : RED
const statusColor = (s: string) => s === "accepted" ? GREEN : s === "wrong_answer" ? RED : AMBER
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`

const CSS = `
  .header { display: flex; align-items: center; background: #18181b; color: #fff; padding: 20px 24px; border-radius: 10px; margin-bottom: 24px; }
  .photo { flex: 0 0 68px; width: 68px; height: 68px; margin-right: 18px; }
  .photo img { display: block; width: 68px; height: 68px; }
  .initials { width: 68px; height: 68px; border-radius: 34px; background: #3f3f46; text-align: center; font-size: 24px; font-weight: 700; line-height: 68px; }
  .who { flex: 1 1 0; min-width: 0; }
  .name { font-size: 22px; font-weight: 700; line-height: 1.25; overflow-wrap: anywhere; }
  .name.long { font-size: 17px; }
  .meta { font-size: 12px; color: #d4d4d8; margin-top: 4px; line-height: 1.6; overflow-wrap: anywhere; }
  .when { flex: 0 0 150px; margin-left: 18px; text-align: right; font-size: 11px; line-height: 1.5; color: #a1a1aa; }
  .when b { display: block; color: #fff; font-size: 12px; margin-bottom: 6px; }
  h2 { font-size: 15px; font-weight: 700; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 2px solid #e5e7eb; }
  h3 { font-size: 13px; font-weight: 600; color: #374151; margin: 12px 0 8px; }
  section { margin-bottom: 28px; }
  .grid { display: flex; flex-wrap: wrap; margin: 0 -6px -12px; width: calc(100% + 12px); }
  .cell { flex: 0 0 33.3333%; padding: 0 6px 12px; }
  .box { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 8px; text-align: center; }
  .val { font-size: 22px; font-weight: 700; line-height: 1.3; }
  .lbl { font-size: 11px; color: #6b7280; }
  .facts { font-size: 12px; color: #6b7280; }
  .facts span { margin-right: 24px; }
  .facts b { color: #111827; font-weight: 600; }
  .empty { font-size: 12px; color: #6b7280; }
  table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 0; font-size: 12px; }
  th { text-align: left; padding: 8px; background: #f3f4f6; color: #374151; font-size: 11px; font-weight: 600; }
  td { padding: 8px; border-bottom: 1px solid #f3f4f6; vertical-align: middle; overflow-wrap: anywhere; }
  .c { text-align: center; }
  .muted { color: #6b7280; }
  .bar { display: flex; align-items: center; }
  .track { flex: 1 1 0; height: 8px; border-radius: 4px; background: #e5e7eb; }
  .fill { height: 8px; border-radius: 4px; }
  .pct { flex: 0 0 46px; text-align: right; font-size: 11px; color: #374151; }
`

const box = (value: string | number, label: string, color = "#111827") =>
  `<div class="cell"><div class="box"><div class="val" style="color:${color}">${esc(value)}</div><div class="lbl">${esc(label)}</div></div></div>`

const bar = (pct: number, color: string) =>
  `<div class="bar"><div class="track"><div class="fill" style="width:${Math.max(0, Math.min(pct, 100))}%;background:${color}"></div></div><div class="pct">${esc(pct)}%</div></div>`

const facts = (items: [string, string | number][]) =>
  `<p class="facts">${items.map(([k, v]) => `<span>${k}: <b>${esc(v)}</b></span>`).join("")}</p>`

/** `cols`: [heading, width %, centred?]; rows hold ready-made (escaped) cell HTML. */
function table(cols: [string, number, boolean?][], rows: string[][]) {
  const cls = (i: number) => cols[i][2] ? ' class="c"' : ""
  return `<table><thead><tr>${cols.map(([h, w], i) => `<th${cls(i)} style="width:${w}%">${h}</th>`).join("")}</tr></thead><tbody>${
    rows.map((r) => `<tr>${r.map((c, i) => `<td${cls(i)}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`
}

const colored = (text: string, color: string) => `<span style="color:${color}">${esc(text)}</span>`

/** Builds the report and downloads it as a PDF file. Never rejects: problems are shown as a toast. */
export async function generateStudentPDF(perf: StudentPerformance): Promise<void> {
  const toastId = toast.loading("Preparing the PDF…")
  try {
    const { student, mcq, coding, assignments, lessons } = perf
    const { downloadHtmlPdf, roundPhoto } = await import("@/lib/html-pdf")
    const photo = await roundPhoto(media(student.avatar))

    const generatedOn = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    const initials = student.name.trim().split(/\s+/).map((n) => Array.from(n)[0] ?? "").slice(0, 2).join("").toUpperCase()
    const meta = [
      student.roll_number && `Roll No: ${student.roll_number}`,
      student.branch && `${student.branch}${student.section ? ` / ${student.section}` : ""}`,
      student.passout_year && `Batch ${student.passout_year}`,
    ].filter(Boolean).map(esc).join(" · ")

    const body = `
      <div class="header keep">
        <div class="photo">${photo ? `<img src="${photo}" alt="">` : `<div class="initials">${esc(initials)}</div>`}</div>
        <div class="who">
          <div class="name${student.name.length > 30 ? " long" : ""}">${esc(student.name)}</div>
          <div class="meta">${meta ? `${meta}<br>` : ""}${esc(student.email)}${student.phone ? `<br>${esc(student.phone)}` : ""}</div>
        </div>
        <div class="when">Generated on<b>${esc(generatedOn)}</b>${student.last_active ? `Last active<b>${esc(fmtDate(student.last_active))}</b>` : ""}</div>
      </div>

      <section class="keep">
        <h2>Performance Summary</h2>
        <div class="grid">
          ${box(student.points.toLocaleString("en-IN"), "Points")}
          ${box(days(student.streak), "Current Streak", AMBER)}
          ${box(days(student.longest_streak ?? 0), "Best Streak", AMBER)}
          ${box(`${mcq.accuracy}%`, "MCQ Accuracy", PURPLE)}
          ${box(mcq.total, "MCQ Attempts", PURPLE)}
          ${box(coding.problems_solved, "Problems Solved", GREEN)}
          ${box(lessons.completed, "Lessons Completed", BLUE)}
          ${box(assignments.total, "Assignments Done", BLUE)}
          ${box(`${assignments.avg_percentage}%`, "Avg Assignment Score", BLUE)}
        </div>
      </section>

      <section>
        <div class="lead">
          <h2>MCQ Performance</h2>
          ${mcq.total ? facts([["Total attempts", mcq.total], ["Correct", mcq.correct], ["Wrong", mcq.total - mcq.correct]]) : `<p class="empty">No MCQ attempts yet.</p>`}
          ${mcq.topics.length ? "<h3>Topic-wise breakdown</h3>" : ""}
        </div>
        ${mcq.topics.length ? table(
          [["Topic", 34], ["Attempts", 12, true], ["Correct", 12, true], ["Wrong", 12, true], ["Accuracy", 30]],
          mcq.topics.slice(0, 12).map((t) => [
            esc(t.topic), esc(t.total), colored(String(t.correct), GREEN), colored(String(t.total - t.correct), RED),
            bar(t.accuracy, t.accuracy >= 70 ? GREEN : t.accuracy >= 40 ? AMBER : RED),
          ])) : ""}
      </section>

      <section>
        <div class="keep">
          <h2>Coding Performance</h2>
          <div class="grid">${coding.difficulty_breakdown.map((d) => `<div class="cell"><div class="box">
            <div class="val" style="color:${diffColor(d.difficulty)}">${esc(d.solved)}</div>
            <div class="lbl">${esc(d.difficulty)} solved · ${esc(d.attempted)} attempted</div></div></div>`).join("")}</div>
        </div>
        <div class="lead" style="padding-top:12px">
          ${coding.recent.length
            ? `${facts([["Total submissions", coding.total_submissions], ["Problems solved", coding.problems_solved]])}<h3>Recent submissions</h3>`
            : `<p class="empty">No submissions yet.</p>`}
        </div>
        ${coding.recent.length ? table(
          [["Problem", 40], ["Difficulty", 14, true], ["Status", 18, true], ["Language", 13, true], ["Date", 15, true]],
          coding.recent.map((s) => [
            esc(s.problem_title), colored(s.difficulty, diffColor(s.difficulty)),
            colored(s.status.replace(/_/g, " "), statusColor(s.status)), esc(s.language),
            `<span class="muted">${esc(fmtDate(s.submitted_at))}</span>`,
          ])) : ""}
      </section>

      <section>
        <div class="lead">
          <h2>Assignments</h2>
          ${assignments.list.length
            ? `${facts([["Total attempted", assignments.total], ["Average score", `${assignments.avg_percentage}%`]])}<div style="height:10px"></div>`
            : `<p class="empty">No assignments attempted.</p>`}
        </div>
        ${assignments.list.length ? table(
          [["Module", 41], ["Score", 14, true], ["Progress", 30], ["Date", 15, true]],
          assignments.list.map((a) => [
            esc(a.title ?? `Level ${a.level_id}`), `${esc(a.correct_count)}/${esc(a.total_questions)}`,
            bar(a.percentage, a.percentage >= 80 ? GREEN : a.percentage >= 50 ? AMBER : RED),
            `<span class="muted">${esc(fmtDate(a.completed_at))}</span>`,
          ])) : ""}
      </section>

      <section>
        <div class="lead">
          <h2>Course Progress</h2>
          ${lessons.courses.length
            ? `${facts([["Lessons completed", lessons.completed]])}<div style="height:10px"></div>`
            : `<p class="empty">No courses started.</p>`}
        </div>
        ${lessons.courses.length ? table(
          [["Course", 56], ["Lessons", 14, true], ["Progress", 30]],
          lessons.courses.map((c) => [esc(c.course_title), `${esc(c.completed)}/${esc(c.total)}`, bar(c.percentage, BLUE)])) : ""}
      </section>`

    // Letters and digits of any script; everything else is unsafe in some file systems
    const filename = `Student_Report_${student.roll_number || student.id}_${student.name}`
      .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, "_").slice(0, 120)
    await downloadHtmlPdf(filename, CSS, body, "CareerEzi · Student Performance Report · Developed by Finity Innovations")
    toast.success("Report downloaded", { id: toastId })
  } catch (e) {
    console.error(e)
    toast.error("Couldn't create the PDF. Please try again.", { id: toastId })
  }
}
