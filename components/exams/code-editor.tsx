"use client"

import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import type { OnMount } from "@monaco-editor/react"
import { Loader2 } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import type { ExamSettings } from "@/lib/exams"
import { MAX_CODE, type Language } from "@/lib/exam-code"
import { cn } from "@/lib/utils"

const Monaco = dynamic(() => import("@monaco-editor/react"), { ssr: false })

/** The editor comes from another website. If that is blocked or slow, a plain box is used instead. */
const WAIT_MS = 12_000

/** What was last copied inside an editor of this page: the only thing "own" lets in. */
let ownCopy: string | null = null
const plain = (text: string) => text.replace(/\r\n?/g, "\n")

/** A code box. With `paste`, the rules of an exam apply to what can be pasted. */
export function CodeEditor({ value, onChange, language, label, height = 320, readOnly = false, suggestions = true, paste = "allow", onBlocked, className }: {
  value: string
  onChange?: (code: string) => void
  language: Language
  /** Read to people who can't see the box */
  label: string
  height?: number | string
  readOnly?: boolean
  suggestions?: boolean
  paste?: ExamSettings["paste"]
  /** A paste (or a drop) was refused */
  onBlocked?: () => void
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [simple, setSimple] = useState(false)
  useEffect(() => {
    if (ready) return
    const timer = setTimeout(() => setSimple(true), WAIT_MS)
    return () => clearTimeout(timer)
  }, [ready])

  // In the capture phase: before the editor itself sees the event
  const blocked = useRef(onBlocked)
  blocked.current = onBlocked
  useEffect(() => {
    const el = box.current
    if (!el) return
    const selected = () => {
      const s = editor.current
      if (s) return s.getModel()?.getValueInRange(s.getSelection()!) ?? ""
      const t = el.querySelector("textarea")
      return t ? t.value.slice(t.selectionStart, t.selectionEnd) : ""
    }
    const refuse = (e: Event) => { e.preventDefault(); e.stopPropagation(); blocked.current?.() }
    const copied = () => { const text = selected(); if (text) ownCopy = plain(text) }
    const pasted = (e: ClipboardEvent) => {
      const text = plain(e.clipboardData?.getData("text") ?? "")
      if (paste === "block" || (paste === "own" && text !== ownCopy)) refuse(e)
    }
    const dropped = (e: Event) => { if (paste !== "allow") refuse(e) }
    el.addEventListener("copy", copied, true)
    el.addEventListener("cut", copied, true)
    el.addEventListener("paste", pasted, true)
    el.addEventListener("drop", dropped, true)
    return () => {
      el.removeEventListener("copy", copied, true)
      el.removeEventListener("cut", copied, true)
      el.removeEventListener("paste", pasted, true)
      el.removeEventListener("drop", dropped, true)
    }
  }, [paste])

  const editor = useRef<Parameters<OnMount>[0] | null>(null)
  const change = (code: string) => onChange?.(code.slice(0, MAX_CODE))

  return (
    // `data-code`: the exam page's own copy rules leave this box alone
    <div ref={box} data-code="" className={cn("overflow-hidden rounded-lg border border-border select-text", className)} style={{ height }}>
      {simple && !ready ? (
        <Textarea aria-label={label} value={value} readOnly={readOnly} spellCheck={false} autoCapitalize="off" autoCorrect="off"
          className="h-full resize-none rounded-none border-0 font-mono text-sm" onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Tab" || e.shiftKey || readOnly) return
            e.preventDefault()
            const t = e.currentTarget, at = t.selectionStart
            change(value.slice(0, at) + "    " + value.slice(t.selectionEnd))
            requestAnimationFrame(() => t.setSelectionRange(at + 4, at + 4))
          }} />
      ) : (
        <Monaco height="100%" theme="vs-dark" language={language} value={value} onChange={(code) => change(code ?? "")}
          loading={<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading the editor" />}
          onMount={(e, monaco) => {
            editor.current = e
            setReady(true)
            // F1 lists every command, also one that pastes without the rules above
            if (paste !== "allow") e.addCommand(monaco.KeyCode.F1, () => {})
          }}
          options={{
            ariaLabel: label, readOnly, fontSize: 14, minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true, tabSize: 4,
            // Its own menu and drag and drop would go around the paste rules
            contextmenu: paste === "allow", dragAndDrop: paste === "allow", dropIntoEditor: { enabled: paste === "allow" },
            emptySelectionClipboard: false, wordWrap: "on", fixedOverflowWidgets: true,
            quickSuggestions: suggestions, suggestOnTriggerCharacters: suggestions, parameterHints: { enabled: suggestions }, snippetSuggestions: suggestions ? "inline" : "none",
            wordBasedSuggestions: suggestions ? "currentDocument" : "off", hover: { enabled: suggestions }, tabCompletion: suggestions ? "on" : "off", inlineSuggest: { enabled: false },
          }} />
      )}
    </div>
  )
}
