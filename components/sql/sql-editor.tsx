"use client"

import { forwardRef, useImperativeHandle, useRef } from "react"
import dynamic from "next/dynamic"
import { useTheme } from "next-themes"
import type { OnMount } from "@monaco-editor/react"
import { toast } from "sonner"

type Editor = Parameters<OnMount>[0]

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false })

export interface SqlEditorHandle {
  /** Put text at the cursor (a table or column name from the schema). */
  insert: (text: string) => void
  /** Replace the whole query in one step that Ctrl+Z undoes. Says whether there was a query before. */
  setQuery: (text: string) => boolean
  focus: () => void
}

/** A query from the diagram into the editor, saying how to get the old one back. */
export function putQuery(editor: SqlEditorHandle | null, query: string) {
  if (!editor) return
  if (editor.setQuery(query)) toast.success("Join query is in the editor", { description: "Ctrl + Z brings your own query back." })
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
    setQuery(text) {
      const e = ed.current
      const had = (e ? e.getValue() : value).trim() !== ""
      const model = e?.getModel()
      if (!e || !model) { onChange(text); return had }
      e.pushUndoStop()
      e.executeEdits("join", [{ range: model.getFullModelRange(), text, forceMoveMarkers: true }])
      e.pushUndoStop()
      e.focus()
      return had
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
