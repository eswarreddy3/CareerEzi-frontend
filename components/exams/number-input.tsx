"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"

/** A number box that can be empty (null). Keeps what is typed, so "1." and "0.5" can be entered. */
export function NumberInput({ value, onChange, decimals = false, ...input }: {
  value: number | null
  onChange: (n: number | null) => void
  decimals?: boolean
} & Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type">) {
  const [text, setText] = useState(value === null ? "" : String(value))
  const parse = (t: string) => (t === "" || t === "." ? null : Number(t))
  // Changed from outside (reset, reload): show the new value
  if (parse(text) !== value) setText(value === null ? "" : String(value))

  return (
    <Input {...input} inputMode={decimals ? "decimal" : "numeric"} value={text}
      onChange={(e) => {
        const t = e.target.value.trim()
        if (!(decimals ? /^\d{0,3}(\.\d{0,2})?$/ : /^\d{0,3}$/).test(t)) return
        setText(t)
        onChange(parse(t))
      }} />
  )
}
