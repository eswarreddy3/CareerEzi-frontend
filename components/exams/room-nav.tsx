"use client"

/** Finding your way in the exam room: section tabs, the question numbers, and the summary before submitting. */

import { CheckCircle2, Lock } from "lucide-react"
import type { Answer, Programs, Room } from "@/hooks/use-exam-room"
import type { StudentQuestion } from "@/lib/exams"
import { cn } from "@/lib/utils"

/** A problem counts as answered when its code was submitted or changed: what is left is submitted at the end. */
function isAnswered(q: StudentQuestion, a: Answer | undefined, p: Programs | undefined) {
  if (q.task) return !!a?.text?.trim() || !!a?.meta?.done
  if (!q.coding) return a?.selected != null
  return !!p?.submit || (!!a?.code?.trim() && a.code !== q.coding.languages.find((l) => l.key === a.language)?.starter)
}
/** The editor holds something else than what was submitted. */
export const isChanged = (a: Answer | undefined, p: Programs | undefined) =>
  !!p?.sent && !!a?.code && (a.code !== p.sent.code || a.language !== p.sent.language)

/** One open question, with what the student has done with it. */
export interface RoomItem {
  q: StudentQuestion
  /** Place in the list of all open questions */
  index: number
  number: number
  section: number
  state: "answered" | "skipped" | "unseen"
  marked: boolean
}

export function roomItems(room: Room, answers: Record<string, Answer>, programs: Record<string, Programs>, seen: Set<number>): RoomItem[] {
  let index = 0
  return room.sections.flatMap((s, section) => s.questions.map((q, n) => ({
    q, index: index++, number: n + 1, section,
    state: isAnswered(q, answers[q.id], programs[q.id]) ? "answered" as const : seen.has(q.id) ? "skipped" as const : "unseen" as const,
    marked: !!answers[q.id]?.marked,
  })))
}

const answeredIn = (items: RoomItem[]) => items.filter((x) => x.state === "answered").length

/** The sections with how far each one is. With a timer per section only the current one is open. */
export function SectionTabs({ room, items, current, onGo }: { room: Room; items: RoomItem[]; current: number; onGo: (index: number) => void }) {
  return (
    <nav aria-label="Sections" className="flex gap-2 overflow-x-auto px-4 pb-3">
      {room.sections.map((s, i) => {
        const mine = items.filter((x) => x.section === i)
        const open = mine.length > 0, finished = !open && i < room.section_index
        return (
          <button key={i} type="button" disabled={!open} aria-current={i === current || undefined} onClick={() => onGo(mine[0].index)}
            className={cn("flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              i === current ? "border-primary bg-primary text-primary-foreground"
                : open ? "border-border text-soft-foreground hover:border-primary/50 hover:text-foreground"
                : "cursor-not-allowed border-border text-muted-foreground")}>
            {finished ? <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-success" /> : !open && <Lock aria-hidden className="h-3.5 w-3.5" />}
            <span className="max-w-[14rem] truncate font-medium">{s.name}</span>
            <span className="text-xs tabular-nums">{open ? `${answeredIn(mine)}/${mine.length}` : finished ? "finished" : "opens later"}</span>
          </button>
        )
      })}
    </nav>
  )
}

const LOOK: Record<RoomItem["state"], string> = {
  answered: "border-success bg-success text-background",
  skipped: "border-danger/50 bg-danger/10 text-danger",
  unseen: "border-border bg-background text-soft-foreground hover:border-primary/50 hover:text-foreground",
}
const SAID: Record<RoomItem["state"], string> = { answered: "answered", skipped: "not answered", unseen: "not opened yet" }
const Mark = ({ className }: { className?: string }) => <span aria-hidden className={cn("h-2.5 w-2.5 rounded-full bg-warning ring-2 ring-card", className)} />

/** Numbers of every question, coloured by what the student has done with it. The counts jump to the next one of their kind. */
export function Palette({ room, items, at, onGo }: { room: Room; items: RoomItem[]; at: number; onGo: (index: number) => void }) {
  const kinds: { label: string; test: (x: RoomItem) => boolean; sign: React.ReactNode }[] = [
    { label: "Answered", test: (x) => x.state === "answered", sign: <span className={cn("h-3 w-3 rounded border", LOOK.answered)} /> },
    { label: "Not answered", test: (x) => x.state === "skipped", sign: <span className={cn("h-3 w-3 rounded border", LOOK.skipped)} /> },
    { label: "Not opened", test: (x) => x.state === "unseen", sign: <span className="h-3 w-3 rounded border border-border bg-background" /> },
    { label: "For review", test: (x) => x.marked, sign: <Mark /> },
  ]
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2">
        {kinds.map(({ label, test, sign }) => {
          const those = items.filter(test)
          const next = those.find((x) => x.index > at) ?? those[0]
          return (
            <button key={label} type="button" disabled={!next} title={next && "Go to the next one"} onClick={() => next && onGo(next.index)}
              className="rounded-lg border border-border bg-background p-2.5 text-left transition-colors enabled:hover:border-primary/50 disabled:cursor-default">
              <span className="flex items-center justify-between"><span className="text-lg font-bold leading-none tabular-nums text-foreground">{those.length}</span>{sign}</span>
              <span className="mt-1.5 block text-xs text-soft-foreground">{label}</span>
            </button>
          )
        })}
      </div>
      {room.sections.map((s, i) => {
        const mine = items.filter((x) => x.section === i)
        return (
          <div key={i} className="space-y-2">
            <p className="flex justify-between gap-2 text-sm font-medium text-foreground">
              <span className="min-w-0 truncate">{s.name}</span>
              {mine.length > 0 && <span className="text-xs font-normal tabular-nums text-muted-foreground">{answeredIn(mine)}/{mine.length}</span>}
            </p>
            {mine.length === 0 ? (
              <p className="text-xs text-muted-foreground">{s.count} questions · {i < room.section_index ? "finished" : "opens later"}</p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
                {mine.map((x) => (
                  <button key={x.q.id} type="button" onClick={() => onGo(x.index)} aria-current={x.index === at || undefined}
                    aria-label={`${s.name}, question ${x.number}, ${SAID[x.state]}${x.marked ? ", marked for review" : ""}`}
                    className={cn("relative h-10 rounded-lg border text-sm font-medium tabular-nums transition-all active:scale-95 motion-reduce:transform-none",
                      LOOK[x.state], x.index === at && "ring-2 ring-primary ring-offset-2 ring-offset-card")}>
                    {x.number}
                    {x.marked && <Mark className="absolute -right-1 -top-1" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** What is done and what is left in each open section, before submitting. */
export function SubmitSummary({ room, items }: { room: Room; items: RoomItem[] }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border text-sm">
      {room.sections.map((s, i) => {
        const mine = items.filter((x) => x.section === i)
        if (!mine.length) return null
        const done = answeredIn(mine), marked = mine.filter((x) => x.marked).length
        return (
          <li key={i} className="space-y-2 p-3">
            <div className="flex justify-between gap-3 text-foreground">
              <span className="min-w-0 truncate font-medium">{s.name}</span>
              <span className="shrink-0 tabular-nums">{done} of {mine.length} answered</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted-foreground/20"><div className="h-full rounded-full bg-success" style={{ width: `${(done / mine.length) * 100}%` }} /></div>
            {marked > 0 && <p className="text-xs text-warning">{marked} marked for review</p>}
          </li>
        )
      })}
    </ul>
  )
}
