// Autofill extension — client for /api/autofill/* (backend app/routes/autofill.py)
// and the bridge to the CareerEzi Autofill browser extension (repo
// careerezi-extension). The page signs the extension in by asking the API for
// a separate session and handing it over with chrome.runtime.sendMessage —
// allowed only from origins in the extension's externally_connectable list.

import api from "@/lib/api"

export type YesNoDecline = "yes" | "no" | "prefer_not"

export interface AutofillPrefs {
  address_line: string | null
  state: string | null
  /** 6-digit PIN */
  pincode: string | null
  /** empty = India */
  country: string | null
  /** only when different from the current address */
  permanent_address: string | null
  preferred_name: string | null
  pronouns: string | null
  father_name: string | null
  alternate_phone: string | null
  nationality: string | null
  bond_ok: boolean | null
  shifts_ok: boolean | null
  /** voluntary questions — filled only when share_demographics */
  disability: YesNoDecline | null
  veteran: YesNoDecline | null
  ethnicity: string | null
  notice_period_days: number | null
  current_ctc_lpa: number | null
  expected_ctc_lpa: number | null
  work_authorized: boolean | null
  needs_sponsorship: boolean | null
  willing_to_relocate: boolean | null
  /** YYYY-MM-DD */
  earliest_start_date: string | null
  preferred_locations: string[]
  heard_about: string | null
  share_demographics: boolean
}

/** How many of the questions most forms ask can be filled, and where to fix each gap. */
export interface Readiness {
  ready: number
  total: number
  missing: { label: string; fix: "resume" | "profile" | "answers" }[]
}

export interface PrefsPayload {
  prefs: AutofillPrefs
  readiness: Readiness
}

export async function fetchAutofillPrefs(): Promise<PrefsPayload> {
  return (await api.get("/autofill/prefs")).data
}

export async function saveAutofillPrefs(prefs: Partial<AutofillPrefs>): Promise<PrefsPayload> {
  const data = (await api.put("/autofill/prefs", prefs)).data
  refreshExtension()
  return data
}

// ─── Saved answers ────────────────────────────────────────────────────────────
// Answers the student typed on a form and chose to save from the extension;
// filled into similarly worded questions later (backend app/services/autofill_answers.py).

export interface SavedAnswer {
  id: number
  question: string
  answer: string
  updated_at: string | null
}

export async function fetchSavedAnswers(): Promise<SavedAnswer[]> {
  return (await api.get("/autofill/answers")).data.answers
}

export async function updateSavedAnswer(id: number, body: { question?: string; answer?: string }): Promise<SavedAnswer> {
  const answer = (await api.patch(`/autofill/answers/${id}`, body)).data.answer
  refreshExtension()
  return answer
}

export async function deleteSavedAnswer(id: number): Promise<void> {
  await api.delete(`/autofill/answers/${id}`)
  refreshExtension()
}

// ─── Extension bridge ─────────────────────────────────────────────────────────

/**
 * Extension ids this page may talk to, comma-separated: the Chrome Web Store id
 * and, in development, the unpacked id from chrome://extensions.
 */
const EXTENSION_IDS = (process.env.NEXT_PUBLIC_CAREEREZI_EXTENSION_IDS ?? "")
  .split(",").map((s) => s.trim()).filter(Boolean)

export const EXTENSION_STORE_URL = process.env.NEXT_PUBLIC_CAREEREZI_EXTENSION_URL || null

type ExtReply<T> = { ok: true; data: T } | { ok: false; error: string }

interface ChromeRuntime {
  sendMessage(id: string, msg: unknown, cb: (reply: unknown) => void): void
  lastError?: { message?: string }
}

function runtime(): ChromeRuntime | null {
  const c = (globalThis as { chrome?: { runtime?: ChromeRuntime } }).chrome
  return c?.runtime?.sendMessage ? c.runtime : null
}

function send<T>(id: string, msg: unknown, timeoutMs = 1500): Promise<ExtReply<T> | null> {
  const rt = runtime()
  if (!rt) return Promise.resolve(null)
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs)
    try {
      rt.sendMessage(id, msg, (reply) => {
        clearTimeout(timer)
        // lastError = no extension with this id (not installed / disabled)
        resolve(rt.lastError ? null : (reply as ExtReply<T>) ?? null)
      })
    } catch {
      clearTimeout(timer)
      resolve(null)
    }
  })
}

export interface ExtensionStatus {
  id: string
  version: string
  connectedAs: string | null
}

/** The first installed CareerEzi extension, or null (not installed, or not a Chromium browser). */
export async function detectExtension(): Promise<ExtensionStatus | null> {
  for (const id of EXTENSION_IDS) {
    const r = await send<{ version: string; connectedAs: string | null }>(id, { type: "careerezi:ping" })
    if (r?.ok) return { id, version: r.data.version, connectedAs: r.data.connectedAs }
  }
  return null
}

export function canTalkToExtensions(): boolean {
  return runtime() !== null && EXTENSION_IDS.length > 0
}

/** New extension session from the API → handed to the extension. */
export async function connectExtension(extensionId: string): Promise<void> {
  const { token, refreshToken, user } = (await api.post("/autofill/session")).data
  const r = await send<true>(extensionId, { type: "careerezi:connect", token, refreshToken, user }, 5000)
  if (!r?.ok) throw new Error(r && !r.ok ? r.error : "The extension did not answer. Reload this page and try again.")
}

export async function disconnectExtension(extensionId: string): Promise<void> {
  await send(extensionId, { type: "careerezi:disconnect" }, 5000)
}

/**
 * The job the extension's "Improve my resume for this job" handed over (once):
 * `job_id` ("ext-34") when the posting is in our feed, else the posting's text.
 * The resume page opens with ?tab=ats&from=extension and collects it here.
 */
export async function takeExtensionJob(): Promise<{ job_id: string | null; text: string } | null> {
  for (const id of EXTENSION_IDS) {
    const r = await send<{ job_id: string | null; text: string } | null>(id, { type: "careerezi:takeJob" })
    if (r?.ok) return r.data
  }
  return null
}

/**
 * Apply on a CareerEzi job just opened its employer page in a new tab: tell the
 * extension which job it is, so that tab's application form is scored against the
 * job (its stored requirements) and the fill joins this Apply's tracker row.
 * Fire and forget — nothing happens without the extension.
 */
export function notifyExtensionApply(job: { ref: string; url: string; title: string; company: string }): void {
  for (const id of EXTENSION_IDS) void send(id, { type: "careerezi:applyClicked", job })
}

/** The resumes or answers changed: the extension drops its cached copy (fire and forget). */
export function refreshExtension(): void {
  for (const id of EXTENSION_IDS) void send(id, { type: "careerezi:refresh" })
}

// ─── "This page didn't fill" reports (super admin) ────────────────────────────

export interface ReportedSite {
  host: string
  ats_name: string | null
  reports: number
  students: number
  last_at: string
  questions: { label: string; kind: string; count: number }[]
  /** the newest ten */
  pages: { id: number; page_url: string; ext_version: string | null; filled: number; created_at: string }[]
}

export async function fetchAutofillReports(resolved: boolean): Promise<ReportedSite[]> {
  return (await api.get("/autofill/reports", { params: resolved ? { resolved: 1 } : {} })).data.sites
}

export async function resolveAutofillReports(host: string, resolved: boolean): Promise<void> {
  await api.put("/autofill/reports", { host, resolved })
}
