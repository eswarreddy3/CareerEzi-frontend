"use client"

import { useState, type ReactNode } from "react"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { NumberInput } from "@/components/exams/number-input"
import type { ConductMeta, ExamSettings } from "@/lib/exams"
import { cn } from "@/lib/utils"

function Row({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <Label htmlFor={id}>{label}</Label>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

const CHOICES = {
  no_device: { allow: "Can start, and it is noted", block: "Can't start" },
  device_lost: { hide: "Hide the questions until it is back", note: "Only note it" },
  paste: { allow: "Allowed", own: "Only code from this editor", block: "Not allowed" },
  tab_switch: { ignore: "Ignore", count: "Count", submit: "Count, then submit the exam" },
  results_open: { after_end: "After everyone has finished", on_submit: "As soon as each student submits", manual: "When you open them" },
} as const

/** Same keys as PRESETS in the backend's services/exams.py */
const PRESET_HINT: Record<string, string> = {
  practice: "Relaxed. Nothing is watched, and students see their result as soon as they submit.",
  lab: "For a supervised lab. Full screen, and leaving the exam tab is counted. Results open after everyone has finished.",
  strict: "Camera and microphone must stay on. Leaving the tab too often submits the exam. Answers are not shown afterwards.",
}

/** The rules that matter most, in one line. */
function inWords(s: ExamSettings): string {
  const media = s.camera && s.mic ? "camera and microphone on" : s.camera ? "camera on" : s.mic ? "microphone on" : "no camera or microphone"
  return [
    media, s.full_screen ? "full screen" : "no full screen",
    s.tab_switch === "ignore" ? "leaving the tab is ignored" : s.tab_switch === "count" ? "leaving the tab is counted" : `leaving the tab more than ${s.tab_limit} times submits the exam`,
    s.results_open === "after_end" ? "results after everyone has finished" : s.results_open === "on_submit" ? "results right after submitting" : "results when you open them",
    s.show_answers ? "with answers" : "without answers", s.pass_percent ? `pass mark ${s.pass_percent}%` : "no pass mark",
  ].join(", ") + "."
}

/** Everything the conductor can switch on or off for one exam. */
export function ExamSettingsForm({ value, presets, onChange }: {
  value: ExamSettings; presets: ConductMeta["presets"]; onChange: (s: ExamSettings) => void
}) {
  const set = (patch: Partial<ExamSettings>) => onChange({ ...value, ...patch })
  const toggle = (key: "camera" | "mic" | "block_copy" | "full_screen" | "show_answers" | "suggestions" | "test_results", label: string, hint?: string) => (
    <Row id={`set-${key}`} label={label} hint={hint}>
      <Switch id={`set-${key}`} checked={value[key]} onCheckedChange={(on) => set({ [key]: on })} />
    </Row>
  )
  const choice = (key: keyof typeof CHOICES, label: string, hint?: string) => (
    <Row id={`set-${key}`} label={label} hint={hint}>
      <Select value={value[key]} onValueChange={(v) => set({ [key]: v } as Partial<ExamSettings>)}>
        <SelectTrigger id={`set-${key}`} className="w-full sm:w-72"><SelectValue /></SelectTrigger>
        <SelectContent>{Object.entries(CHOICES[key]).map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}</SelectContent>
      </Select>
    </Row>
  )
  // The pass mark is not part of a ready-made set, and choosing one keeps it
  const same = (s: ExamSettings) => (Object.keys(s) as (keyof ExamSettings)[]).every((k) => k === "pass_percent" || s[k] === value[k])

  const chosen = presets.find((p) => same(p.settings))
  const [details, setDetails] = useState(false)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {presets.map((p) => (
          <button key={p.key} type="button" aria-pressed={same(p.settings)} onClick={() => onChange({ ...p.settings, pass_percent: value.pass_percent ?? null })}
            className={cn("flex flex-col rounded-lg border p-4 text-left transition-colors", same(p.settings) ? "border-primary bg-primary/5" : "border-border hover:border-primary/40")}>
            <span className="block text-sm font-semibold text-foreground">{p.name}</span>
            <span className="mt-1 block text-xs text-soft-foreground">{PRESET_HINT[p.key]}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-4">
        <p className="min-w-0 flex-1 basis-64 text-sm text-soft-foreground"><span className="font-medium text-foreground">{chosen ? chosen.name : "Your own choice"}: </span>{inWords(value)}</p>
        {/* Not a form control, so the rules of an exam that can't be changed can still be read */}
        <a role="button" tabIndex={0} aria-expanded={details} className="cursor-pointer text-sm font-medium text-primary hover:underline" onClick={() => setDetails(!details)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDetails(!details) } }}>{details ? "Hide the single rules" : "See or change single rules"}</a>
      </div>

      {details && <>
      <div>
        <h3 className="text-sm font-semibold text-foreground">Camera and microphone</h3>
        <p className="text-xs text-muted-foreground">They only have to stay on. Nobody watches, and nothing is recorded or sent. Students are told this.</p>
        <div className="divide-y divide-border">
          {toggle("camera", "Camera on")}
          {toggle("mic", "Microphone on")}
          {(value.camera || value.mic) && choice("no_device", "Student has none, or refuses")}
          {(value.camera || value.mic) && choice("device_lost", "It stops during the exam", "The timer keeps running either way")}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground">During the exam</h3>
        <p className="text-xs text-muted-foreground">These make cheating harder. They can&apos;t stop a second phone.</p>
        <div className="divide-y divide-border">
          {toggle("block_copy", "Block copying question text")}
          {toggle("full_screen", "Ask for full screen", "iPhones don't support it, so there it is skipped and noted")}
          {choice("tab_switch", "Leaving the exam tab", "Using another window or closing the page is also noted, but never submits the exam")}
          {value.tab_switch === "submit" && (
            <Row id="set-tab-limit" label="Times a student may leave" hint="Leaving once more submits the exam (1 to 20)">
              <NumberInput id="set-tab-limit" className="w-20 bg-secondary/50" value={value.tab_limit} onChange={(n) => set({ tab_limit: Math.min(n ?? 0, 20) })} />
            </Row>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground">Coding sections</h3>
        <p className="text-xs text-muted-foreground">Only matter when the exam has a coding section.</p>
        <div className="divide-y divide-border">
          {choice("paste", "Pasting code", "A blocked paste is counted in the results")}
          {toggle("suggestions", "Code suggestions", "The editor completes names and shows help")}
          {toggle("test_results", "Tell how many tests passed", "After each submit. Hidden tests themselves are never shown")}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground">Results</h3>
        <div className="divide-y divide-border">
          {choice("results_open", "Students see their result")}
          {toggle("show_answers", "Show correct answers and explanations", value.results_open === "on_submit" && value.show_answers
            ? "Early finishers could pass the answers to students who are still writing" : undefined)}
          <Row id="set-pass" label="Pass mark (optional)" hint="Percent of the total marks. Reports show who reached it. Leave empty for none. You can change it later.">
            <div className="flex items-center gap-2">
              <NumberInput id="set-pass" className="w-20 bg-secondary/50" placeholder="None" value={value.pass_percent ?? null}
                onChange={(n) => set({ pass_percent: n === null || n === 0 ? null : Math.min(n, 100) })} />
              <span className="text-sm text-muted-foreground">%</span>
            </div>
          </Row>
        </div>
      </div>
      </>}
    </div>
  )
}
