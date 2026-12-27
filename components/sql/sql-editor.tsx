"use client"

import { forwardRef, useImperativeHandle, useRef } from "react"
import dynamic from "next/dynamic"
import { useTheme } from "next-themes"
import type { OnMount } from "@monaco-editor/react"

type Editor = Parameters<OnMount>[0]

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false })

export interface SqlEditorHandle {
  /** Put text at the cursor (a table or column name from the schema). */
  insert: (text: string) => void
  focus: () => void
}

/** Monaco in SQL mode. Ctrl/Cmd + Enter runs. */
export const SqlEditor = forwardRef<SqlEditorHandle, {
  value: string
  onChange: (v: string) => void
  onRun?: () => void
}>(function SqlEditor({ value, onChange, onRun }, ref) {
  const { resolvedTheme } = useTheme()
  const ed = useRef<Editor | null>(null)
  const run = useRef(onRun)
  run.current = onRun

  useImperativeHandle(ref, () => ({
    insert(text) {
      const e = ed.current
      if (!e) { onChange((value ? value + " " : "") + text); return }
      const sel = e.getSelection()
      if (sel) e.executeEdits("schema", [{ range: sel, text, forceMoveMarkers: true }])
      e.focus()
    },
    focus() { ed.current?.focus() },
  }))

  return (
    <MonacoEditor
      height="100%"
      language="sql"
      theme={resolvedTheme === "light" ? "vs" : "vs-dark"}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      onMount={(e, monaco) => {
        ed.current = e
        e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => run.current?.())
      }}
      options={{
        minimap: { enabled: false }, fontSize: 14, lineNumbers: "on", scrollBeyondLastLine: false,
        wordWrap: "on", tabSize: 2, automaticLayout: true, padding: { top: 10 },
        fontFamily: "var(--font-mono), JetBrains Mono, monospace",
      }}
      loading={<div className="p-4 text-xs text-muted-foreground">Loading editor…</div>}
    />
  )
})
