import api from "@/lib/api"

// ─── Types ───────────────────────────────────────────────────────────────────
export type PackKey = "ai_coach" | "mock_interview" | "job_assist"

export interface PackCapability {
  enabled: boolean
  label: string
  reason?: "disabled" | "unconfigured" | "not_licensed" | "paused"
  quota?: { used: number; limit: number; remaining: number | null; resets_at: string }
}

export interface Capabilities {
  enabled: boolean
  assistant: { name: string }
  features: Record<PackKey, PackCapability>
}

export type ItemKind = "lesson" | "practice" | "aptitude" | "coding" | "drive" | "profile"

export interface PlanItem {
  kind: ItemKind
  label: string
  detail: string
  target_id: string | null
  target_count: number
  deep_link: string
  reason: string
  points: number
  progress: number
  done: boolean
}

export interface ReadinessComponent {
  key: "academic" | "skills" | "practice" | "profile"
  label: string
  max: number
  earned: number
  detail: string
}

export interface ReadinessGap {
  label: string
  action: string
  worth: number
  why: string
  component: string
  target_id?: string
}

/** Free, SQL-derived insights — the things a generic chatbot can't know. */
export interface PlanInsights {
  peer?: {
    scope: string
    cohort_size: number
    areas: Record<string, number>
    strongest: { area: string; percentile: number }
    weakest: { area: string; percentile: number }
    notable: boolean
  } | null
  rhythm?: {
    peak_hour: number; label: string; window: string
    confident: boolean; sessions_30d: number; weekend_share: number
  } | null
  projection?: {
    company: string; days_away: number; eligible_now: boolean
    blockers: string[]; current: number; projected: number
    per_day: number; has_trend: boolean
  } | null
  momentum?: {
    this_week: number; last_week: number
    change_pct: number; direction: "up" | "down" | "steady"
  } | null
}

export interface PlanHighlights {
  name?: string
  streak?: number
  longest_streak?: number
  points?: number
  days_since_active?: number | null
  weak_topics?: { topic: string; kind: string; accuracy: number; attempts: number }[]
  nearly_done?: { course_id: string; title: string; percentage: number }[]
  next_drive?: {
    drive_id: number; company: string; role: string
    days_away: number | null; eligible: boolean; blockers: string[]
  } | null
}

export interface TopicGuide {
  topic: string
  kind: string
  summary: string
  why_it_matters: string
  approach: string[]
  common_mistakes: string[]
  quick_tips: string[]
  status: string
}

export interface StudyPlan {
  period: "daily" | "weekly"
  plan_mode: "daily" | "weekly"
  period_start: string
  period_end: string
  readiness: {
    score: number
    band: string
    components: ReadinessComponent[]
    gaps: ReadinessGap[]
  }
  items: PlanItem[]
  narration: {
    greeting?: string
    focus?: string
    nudge?: string
    weakness_note?: string
    next_best?: string | null
    generated_by?: string
  }
  progress: { done: number; total: number; percentage: number }
  generated_at: string
  source: string
  insights?: PlanInsights
  highlights?: PlanHighlights
  quota?: { used: number; limit: number; remaining: number | null; resets_at: string }
}

// ─── Calls ───────────────────────────────────────────────────────────────────
export async function fetchCapabilities(): Promise<Capabilities> {
  const { data } = await api.get("/ai/capabilities")
  return data
}

export async function fetchPlan(): Promise<StudyPlan> {
  const { data } = await api.get("/ai/coach/plan")
  return data
}

export async function refreshPlan(): Promise<StudyPlan> {
  const { data } = await api.post("/ai/coach/refresh")
  return data
}

export async function setPlanMode(mode: "daily" | "weekly"): Promise<StudyPlan> {
  const { data } = await api.patch("/ai/coach/mode", { mode })
  return data
}

/**
 * A study guide for one topic.
 *
 * Generated ONCE platform-wide, then served from MySQL to every student, so
 * this is free to call after the first student anywhere triggers it.
 */
export async function fetchTopicGuide(topic: string, kind = "aptitude"): Promise<TopicGuide> {
  const { data } = await api.get(`/ai/topic-guide/${encodeURIComponent(topic)}?kind=${kind}`)
  return data
}


// ─── Mock interview ──────────────────────────────────────────────────────────
export type InterviewTrack = "company" | "domain" | "skill" | "job" | "jd"
export type InterviewLevel = "internship" | "fresher" | "1-2" | "2-5"
export type InterviewRound = "hr" | "technical" | "mixed" | "communication" | "group_discussion"
export type InterviewPersona = "friendly" | "neutral" | "strict"
export type InterviewTaskKind =
  | "coding" | "candidate_qa"
  | "intro" | "read_aloud" | "repeat" | "jam" | "situational"

/** How the room presents one turn. Absent fields = an ordinary spoken question. */
export interface InterviewTask {
  turn?: number
  kind?: InterviewTaskKind
  caption?: string        // shown instead of the question (e.g. "Repeat the sentence you heard")
  display?: string        // passage / topic shown on screen
  spoken?: string         // what is read aloud, when it differs from the question
  prep_seconds?: number
  speak_seconds?: number
  coding?: boolean
}

export interface InterviewTurn extends InterviewTask {
  turn: number
  question: string
  answer: string | null
  code?: string
  words?: number
  filler_words?: number
  wpm?: number
  accuracy?: number
}

/** Browser-measured timing for one spoken answer (communication round). */
export interface AnswerMeta {
  voice: boolean
  speaking_ms: number
  long_pauses: number
  longest_pause_ms: number
  response_delay_ms: number
}

export interface InterviewReport {
  overall_score: number
  summary: string
  communication: number
  technical_depth: number
  structure: number
  confidence: number
  strengths: string[]
  improvements: string[]
  per_question: { turn: number; score: number; note: string }[]
  next_steps: string[]
  measured?: Record<string, number | boolean | null>
  dimensions?: { key: string; label: string; score: number }[]
  /** Camera feedback measured on the device (never sent to the model). */
  presence?: Presence
  generated_by?: string
}

/** On-device camera numbers for the whole session (percent of sampled time). */
export interface Presence {
  seconds: number
  face_pct: number
  looking_pct: number
  centered_pct: number
  low_light_pct: number
  multi_face_pct: number
  tab_switches: number
}

export interface GdLine {
  turn: number
  speaker: "moderator" | "p1" | "p2" | "p3" | "you"
  name: string
  text: string
  interrupted?: boolean
}

export interface GdState {
  phase: "prep" | "discussion" | "summary" | "done"
  topic: string
  seconds_left: number | null
  prep_seconds: number
  participants: { id: "p1" | "p2" | "p3"; name: string }[]
}

export interface InterviewSession {
  session_uid: string
  track: InterviewTrack
  track_ref: string | null
  track_label: string
  level: InterviewLevel
  level_label: string
  round_type: InterviewRound
  round_label: string
  input_mode: string
  turn_count: number
  total_turns: number
  status: "in_progress" | "completed" | "abandoned"
  overall_score: number | null
  report: InterviewReport | null
  transcript?: InterviewTurn[]
  started_at: string
  completed_at: string | null
  settings?: {
    persona: InterviewPersona; persona_label: string; code_pane: boolean
    resume_label: string | null; phase: "questions" | "candidate_qa" | "closed"
  }
  closing?: string | null
  gd?: GdState
  quota?: { used: number; limit: number; remaining: number | null; resets_at: string }
}

export interface InterviewOptions {
  tracks: {
    company: { ref: string; label: string; logo?: string }[]
    domain: { ref: string; label: string; icon?: string }[]
    skill: { ref: string; label: string; group?: string }[]
  }
  levels: { value: InterviewLevel; label: string }[]
  rounds: { value: InterviewRound; label: string }[]
  personas?: { value: InterviewPersona; label: string }[]
  resumes?: { items: { ref: string; label: string; hint: string }[]; default: string } | null
  neural_voice?: boolean
  quota?: { used: number; limit: number; remaining: number | null; resets_at: string }
}

export async function fetchInterviewOptions(): Promise<InterviewOptions> {
  // v=2: this client can run the communication round and pick a resume.
  const { data } = await api.get("/ai/interview/options", { params: { v: 2 } })
  return data
}

export async function startInterview(body: {
  track: InterviewTrack; track_ref?: string; level: InterviewLevel
  round: InterviewRound; input_mode: string; total_turns?: number
  persona?: InterviewPersona; resume_ref?: string; code_pane?: boolean
  jd?: { text: string; title?: string; company?: string }
}): Promise<InterviewSession> {
  // This room can run the "any questions for me?" close.
  const { data } = await api.post("/ai/interview/start", { candidate_qa: true, ...body })
  return data
}

export async function fetchInterview(uid: string): Promise<InterviewSession> {
  const { data } = await api.get(`/ai/interview/${uid}`)
  return data
}

export async function answerInterview(uid: string, answer: string, extra: {
  code?: string; meta?: AnswerMeta; presence?: Presence | null
} = {}): Promise<{
  done: boolean; question?: string; turn?: number; total_turns?: number
  task?: InterviewTask; clarified?: boolean; closing?: string
  report?: InterviewReport; session?: InterviewSession
}> {
  const { data } = await api.post(`/ai/interview/${uid}/answer`, { answer, ...extra })
  return data
}

/**
 * The interviewer's line as neural-voice audio, or null → use browser speech.
 * The server only speaks text it already holds for this session.
 */
export async function fetchInterviewVoice(
  uid: string,
  params: ({ what: "question"; turn: number } | { what: "closing" } | { what: "ack"; i: number }) & { k?: string },
): Promise<Blob | null> {
  try {
    const res = await api.get(`/ai/interview/${uid}/voice`, { params, responseType: "blob", timeout: 15000 })
    return res.status === 200 && res.data?.size ? (res.data as Blob) : null
  } catch {
    return null
  }
}

export async function endInterview(uid: string, presence?: Presence | null): Promise<{
  report: InterviewReport | null; session: InterviewSession
}> {
  const { data } = await api.post(`/ai/interview/${uid}/end`, { presence: presence ?? undefined })
  return data
}

/** Group discussion: send the student's line (or nothing) → the next participant lines. */
export async function gdStep(uid: string, body: {
  text?: string; skip?: boolean; interrupted?: boolean; presence?: Presence | null
}): Promise<{
  lines: GdLine[]; done: boolean; gd: GdState
  report?: InterviewReport | null; session?: InterviewSession
}> {
  const { data } = await api.post(`/ai/interview/${uid}/gd`, body)
  return data
}

// ─── Opening the room BEFORE a session exists ────────────────────────────────
// The session (and the day's quota) is only created after the camera/mic check
// in the room, so backing out of the check costs nothing. The setup travels to
// the new tab through localStorage (a noopener tab gets no sessionStorage copy).

export type StartBody = Parameters<typeof startInterview>[0]
const DRAFT_PREFIX = "careerezi-interview-draft:"
const DRAFT_TTL_MS = 6 * 60 * 60 * 1000

export function openInterviewRoom(body: StartBody, summary: { title: string; minutes: number }) {
  const key = Math.random().toString(36).slice(2, 10)
  try {
    // Drop stale drafts from rooms that were never joined.
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i)
      if (!k?.startsWith(DRAFT_PREFIX)) continue
      const at = JSON.parse(localStorage.getItem(k) || "{}").at ?? 0
      if (Date.now() - at > DRAFT_TTL_MS) localStorage.removeItem(k)
    }
    localStorage.setItem(DRAFT_PREFIX + key, JSON.stringify({ body, summary, at: Date.now() }))
  } catch { /* storage full / blocked — the room will say the setup is missing */ }
  window.open(`/interview/new?d=${key}`, "_blank", "noopener")
}

export function readInterviewDraft(key: string): { body: StartBody; summary: { title: string; minutes: number } } | null {
  try {
    const raw = localStorage.getItem(DRAFT_PREFIX + key)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function clearInterviewDraft(key: string) {
  try { localStorage.removeItem(DRAFT_PREFIX + key) } catch { /* ignore */ }
}

export async function fetchInterviewHistory(): Promise<InterviewSession[]> {
  const { data } = await api.get("/ai/interview/history")
  return data
}
