"use client"

/**
 * Study-time reminders — one push a day, at the hour this student studies.
 *
 * "Auto" follows the hour Saarthi learns from their own activity
 * (services/ai/coach/reminders.py). Reminders are push-only, so a student with
 * no phone signed in is told so plainly instead of seeing a toggle that does
 * nothing.
 */

import { useState } from "react"
import { BellRing, Smartphone } from "lucide-react"
import { toast } from "sonner"

import { GlassCard } from "@/components/glass-card"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { formatHour, updateReminders, type ReminderSettings } from "@/lib/ai"

const AUTO = "auto"

export function ReminderCard({ settings }: { settings: ReminderSettings }) {
  const [state, setState] = useState(settings)
  const [saving, setSaving] = useState(false)

  async function save(patch: { enabled?: boolean; hour?: number | null }) {
    const before = state
    setState({ ...state, ...patch })            // optimistic
    setSaving(true)
    try {
      setState(await updateReminders(patch))
    } catch (e: any) {
      setState(before)
      toast.error(e?.response?.data?.message ?? "Could not save your reminder")
    } finally { setSaving(false) }
  }

  const hours: number[] = []
  for (let h = state.min_hour; h <= state.max_hour; h++) hours.push(h)

  const autoLabel = state.auto_hour != null
    ? `Auto — when you usually study (${formatHour(state.auto_hour)})`
    : `Auto — ${formatHour(state.default_hour)} until I learn your habit`

  return (
    <GlassCard className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <BellRing className="h-4 w-4 text-primary" />Study reminders
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            One nudge a day with your next step — never if you&apos;ve already studied today.
          </p>
        </div>
        <Switch
          checked={state.enabled}
          disabled={saving}
          onCheckedChange={(v) => save({ enabled: v })}
          aria-label="Study reminders"
        />
      </div>

      {state.enabled && (
        <div className="mt-3">
          <Select
            value={state.hour == null ? AUTO : String(state.hour)}
            onValueChange={(v) => save({ hour: v === AUTO ? null : Number(v) })}
            disabled={saving}
          >
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value={AUTO}>{autoLabel}</SelectItem>
              {hours.map((h) => (
                <SelectItem key={h} value={String(h)}>Every day at {formatHour(h)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-1.5 text-[11px] text-muted-foreground">Times are India time (IST).</p>
        </div>
      )}

      {state.enabled && !state.has_device && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs">
          <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
          <span>
            Reminders arrive on your phone. Sign in to the CareerEzi app and allow
            notifications to get them.
          </span>
        </div>
      )}
    </GlassCard>
  )
}
