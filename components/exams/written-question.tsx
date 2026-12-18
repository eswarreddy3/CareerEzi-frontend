"use client"

/**
 * Essays and spoken answers in the exam room. Both are marked by AI after the exam
 * (backend services/exam_marking.py).
 *
 * Speaking: the browser turns speech into text (lib/speech.ts). No audio is recorded or
 * sent: only the words heard and their timing. Each spoken answer is given once. Once it
 * starts, the server keeps it, and after it ends nothing can change it.
 */

import { useEffect, useRef, useState } from "react"
import { CheckCircle2, Mic, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { detectSpeechSupport, listen, type Listener } from "@/lib/speech"
import type { ExamSettings, StudentQuestion } from "@/lib/exams"
import { cn } from "@/lib/utils"

/** Timing the server measures pace and pauses from (interview_comm.clean_meta) */
export interface SpokenMeta {
  voice: boolean; speaking_ms: number; long_pauses: number; longest_pause_ms: number; response_delay_ms: number
  started: boolean; done: boolean
}

export const countWords = (text: string | null | undefined) => (text?.match(/[\p{L}\p{N}']+/gu) ?? []).length

/** What was last copied inside an essay box of this page: the only thing "own" lets in */
let ownCopy: string | null = null

export function EssayBox({ task, text, settings, disabled, onChange, onPasteBlocked }: {
  task: NonNullable<StudentQuestion["task"]>
  text: string
  settings: ExamSettings
  disabled?: boolean
  onChange: (text: string) => void
  onPasteBlocked: () => void
}) {
  const words = countWords(text)
  const low = task.min_words ?? 0, high = task.max_words ?? Infinity
  return (
    <div className="space-y-2" data-code>
      <Textarea value={text} disabled={disabled} rows={14} spellCheck={false} autoComplete="off" autoCorrect="off"
        aria-label="Your answer" placeholder="Write your answer here."
        className="min-h-[18rem] resize-y bg-background text-[15px] leading-relaxed"
        onChange={(e) => onChange(e.target.value)}
        onCopy={(e) => { const t = e.currentTarget; ownCopy = t.value.slice(t.selectionStart, t.selectionEnd) }}
        onCut={(e) => { const t = e.currentTarget; ownCopy = t.value.slice(t.selectionStart, t.selectionEnd) }}
        onDrop={(e) => { if (settings.paste !== "allow") { e.preventDefault(); onPasteBlocked() } }}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData("text")
          if (settings.paste === "block" || (settings.paste === "own" && pasted !== ownCopy)) { e.preventDefault(); onPasteBlocked() }
        }} />
      {task.max_words && (
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className={cn("h-full rounded-full transition-all", words > high ? "bg-warning" : words >= Math.max(low, 1) ? "bg-success" : "bg-primary")}
            style={{ width: `${Math.min(100, (words / high) * 100)}%` }} />
        </div>
      )}
      <p className={cn("text-xs tabular-nums", words > high ? "text-warning" : "text-muted-foreground")} aria-live="polite">
        {words} word{words === 1 ? "" : "s"} · write {low ? `${low} to ` : "up to "}{high} words
        {words > high && ". That is more than asked"}
      </p>
    </div>
  )
}

type Phase = "ready" | "prep" | "speaking" | "done"
const LONG_PAUSE_MS = 2000

/**
 * One spoken answer: time to prepare, then time to speak, once. `meta.started` without
 * `done` means the page was closed while speaking: what was heard is kept and it ends there.
 */
export function SpeakingTask({ q, text, meta, disabled, onAnswer }: {
  q: StudentQuestion
  text: string | null
  meta: SpokenMeta | null
  disabled?: boolean
  onAnswer: (text: string, meta: SpokenMeta) => void
}) {
  const task = q.task!
  const prep = task.prep_seconds ?? 0, speak = task.speak_seconds ?? 60
  const [phase, setPhase] = useState<Phase>(meta?.started ? "done" : "ready")
  const [left, setLeft] = useState(0)
  const [heard, setHeard] = useState(text ?? "")
  const [error, setError] = useState<string | null>(null)
  const listener = useRef<Listener | null>(null)
  const timing = useRef({ begun: 0, first: 0, last: 0, pauses: 0, longest: 0 })
  const words = useRef(text ?? "")
  const sentAt = useRef(0)
  const live = useRef(false)
  const answer = useRef(onAnswer)
  answer.current = onAnswer
  const supported = detectSpeechSupport().recognition

  const measured = (done: boolean): SpokenMeta => {
    const t = timing.current
    return {
      voice: true, speaking_ms: t.first ? t.last - t.first : 0, long_pauses: t.pauses, longest_pause_ms: t.longest,
      response_delay_ms: t.first ? t.first - t.begun : 0, started: true, done,
    }
  }

  const stop = () => {
    if (!live.current) return
    live.current = false
    listener.current?.stop()
    listener.current = null
    answer.current(words.current, measured(true))
    setPhase("done")
  }

  // Closed while speaking (another question, the section ended): it ends there, with what was heard
  useEffect(() => () => { if (live.current) stop() }, [])          // eslint-disable-line react-hooks/exhaustive-deps

  // The page was closed while speaking: the answer was started, so it is over
  useEffect(() => {
    if (meta?.started && !meta.done && !disabled) answer.current(text ?? "", { ...meta, done: true })
  }, [])                                                          // eslint-disable-line react-hooks/exhaustive-deps

  const begin = () => {
    setError(null)
    timing.current = { begun: Date.now(), first: 0, last: 0, pauses: 0, longest: 0 }
    words.current = ""
    const started = listen({
      onInterim: (said) => {
        words.current = said
        setHeard(said)
        if (Date.now() - sentAt.current > 4000) {       // kept on the server as it goes, in case the page closes
          sentAt.current = Date.now()
          answer.current(said, measured(false))
        }
      },
      onActivity: (at) => {
        const t = timing.current
        if (!t.first) t.first = at
        else if (at - t.last > LONG_PAUSE_MS) { t.pauses += 1; t.longest = Math.max(t.longest, at - t.last) }
        t.last = at
      },
      onError: (code) => setError(code === "not-allowed" || code === "audio-capture"
        ? "The microphone can't be used. Allow it with the icon next to the web address."
        : "Speech could not be heard for a moment. Keep speaking."),
    })
    if (!started) { setError("This browser can't turn speech into text. Use Chrome or Edge."); return }
    listener.current = started
    live.current = true
    answer.current("", measured(false))                     // started: this is the one try
    setPhase("speaking")
    setLeft(speak)
  }

  // The two countdowns
  useEffect(() => {
    if (phase !== "prep" && phase !== "speaking") return
    if (left <= 0) { if (phase === "prep") begin(); else stop(); return }
    const t = setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, left])                                               // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (disabled && live.current) stop() }, [disabled])     // eslint-disable-line react-hooks/exhaustive-deps

  const showPassage = task.mode === "read" && phase !== "ready"
  return (
    <div className="space-y-4">
      {task.mode === "read" && phase === "ready" && (
        <p className="text-sm text-muted-foreground">The passage appears when you press Start. You then have {prep} seconds to read it through, and {speak} seconds to read it aloud.</p>
      )}
      {showPassage && <div className="rounded-lg border border-border bg-secondary/40 p-4 text-[15px] leading-relaxed text-foreground">{task.passage}</div>}

      {phase === "ready" && (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
            {prep > 0 && <li>You get {prep} seconds to prepare, then {speak} seconds to speak.</li>}
            {prep === 0 && <li>You speak for up to {speak} seconds.</li>}
            <li>You can answer this only once. Speak clearly in a quiet place.</li>
            <li>Nothing is recorded: only the words the browser hears are kept.</li>
          </ul>
          {!supported ? <p className="text-sm text-danger">This browser can&apos;t turn speech into text. Open the exam in Chrome or Edge.</p> : (
            <Button disabled={disabled} onClick={() => { if (prep > 0) { setPhase("prep"); setLeft(prep) } else begin() }}>
              <Mic className="h-4 w-4 mr-1.5" />Start
            </Button>
          )}
        </div>
      )}

      {phase === "prep" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/10 p-4">
          <p className="text-sm text-foreground" role="timer">Prepare: speaking starts in <span className="font-semibold tabular-nums">{left}</span> seconds</p>
          <Button size="sm" onClick={() => begin()}><Mic className="h-4 w-4 mr-1.5" />Start speaking now</Button>
        </div>
      )}

      {phase === "speaking" && (
        <div className="space-y-3 rounded-lg border border-danger/40 bg-danger/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium text-foreground" role="timer">
              <span aria-hidden className="h-2.5 w-2.5 animate-pulse rounded-full bg-danger" />Listening: {left} seconds left
            </p>
            <Button size="sm" variant="outline" className="border-border" onClick={stop}><Square className="h-3.5 w-3.5 mr-1.5" />I have finished</Button>
          </div>
          <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-danger transition-all duration-1000 ease-linear" style={{ width: `${(left / speak) * 100}%` }} />
          </div>
          <p className="min-h-[3rem] text-sm text-muted-foreground" aria-live="polite">{heard || "Start speaking..."}</p>
        </div>
      )}

      {phase === "done" && (
        <div className="space-y-2 rounded-lg border border-success/40 bg-success/5 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-foreground"><CheckCircle2 className="h-4 w-4 text-success" />Answered. This is what was heard:</p>
          <p className="text-sm text-muted-foreground">{heard || text || "Nothing was heard."}</p>
        </div>
      )}
      {error && <p className="text-sm text-warning" role="alert">{error}</p>}
    </div>
  )
}
