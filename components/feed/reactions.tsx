"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { ThumbsUp } from "lucide-react"
import { cn } from "@/lib/utils"
import { REACTIONS, react, type FeedPost, type ReactionId } from "@/lib/feed"

/**
 * Like button with the other reactions: rest the mouse on it, press and hold on a
 * phone, or press the up arrow on a keyboard. A plain click likes, or takes the reaction back.
 */
export function ReactionButton({ post }: { post: FeedPost }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const held = useRef(false)

  const later = (show: boolean, ms: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(show), ms)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  // A tap anywhere else closes it
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  const choose = async (reaction: ReactionId | null) => {
    clearTimeout(timer.current)
    setOpen(false)
    if (saving) return
    setSaving(true)
    await react(post, reaction)
    setSaving(false)
  }

  const onPointerDown = (e: PointerEvent) => {
    held.current = false
    if (e.pointerType === "mouse") return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { held.current = true; setOpen(true) }, 400)
  }
  const onPointerEnd = (e: PointerEvent) => { if (e.pointerType !== "mouse") clearTimeout(timer.current) }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp") {
      e.preventDefault()
      setOpen(true)
      requestAnimationFrame(() => box.current?.querySelector<HTMLButtonElement>("[data-reaction]")?.focus())
    }
    if (e.key === "Escape" && open) { setOpen(false); main.current?.focus() }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && open) {
      const all = [...(box.current?.querySelectorAll<HTMLButtonElement>("[data-reaction]") ?? [])]
      const at = all.indexOf(document.activeElement as HTMLButtonElement)
      if (at >= 0) all[(at + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length].focus()
    }
  }

  const mine = REACTIONS.find(r => r.id === post.my_reaction)

  return (
    <div
      ref={box}
      className="relative"
      onPointerEnter={e => { if (e.pointerType === "mouse") later(true, 400) }}
      onPointerLeave={e => { if (e.pointerType === "mouse") later(false, 250) }}
      onKeyDown={onKeyDown}
      onBlur={e => { if (open && !e.currentTarget.contains(e.relatedTarget)) later(false, 150) }}
    >
      {open && (
        <div
          role="group"
          aria-label="Reactions"
          className="absolute bottom-full left-0 z-30 mb-1 flex gap-0.5 rounded-full border border-border bg-popover p-1 shadow-lg animate-in fade-in zoom-in-95 duration-150"
        >
          {REACTIONS.map(r => (
            <button
              key={r.id}
              type="button"
              data-reaction={r.id}
              title={r.label}
              aria-label={r.label}
              aria-pressed={r.id === post.my_reaction}
              onClick={() => choose(r.id === post.my_reaction ? null : r.id)}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full text-xl transition-transform hover:scale-110 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-2 focus-visible:outline-primary",
                r.id === post.my_reaction && "bg-primary/15",
              )}
            >
              {r.emoji}
            </button>
          ))}
        </div>
      )}
      <button
        ref={main}
        type="button"
        aria-pressed={!!mine}
        aria-label={`${mine ? `Remove your reaction: ${mine.label}` : "Like"}. Up arrow for more reactions`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onContextMenu={e => { if (held.current) e.preventDefault() }}
        onClick={() => {
          if (held.current) { held.current = false; return }
          choose(mine ? null : "like")
        }}
        className={cn(
          "flex h-9 select-none items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors [-webkit-touch-callout:none]",
          mine ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
        )}
      >
        {mine ? <span className="text-base leading-none">{mine.emoji}</span> : <ThumbsUp className="h-4 w-4" />}
        {mine?.label ?? "Like"}
      </button>
    </div>
  )
}

/** The reactions a post really has, most used first, with their number. */
export function ReactionSummary({ post }: { post: FeedPost }) {
  if (!post.like_count) return null
  const used = REACTIONS.map(r => ({ ...r, n: post.reactions[r.id] ?? 0 })).filter(r => r.n).sort((a, b) => b.n - a.n)
  const all = used.map(r => `${r.label} ${r.n}`).join(", ")
  return (
    <span className="flex items-center gap-1.5" title={all}>
      <span aria-hidden className="text-sm leading-none">{used.slice(0, 3).map(r => r.emoji).join("")}</span>
      <span aria-hidden>{post.like_count}</span>
      <span className="sr-only">{all}</span>
    </span>
  )
}
