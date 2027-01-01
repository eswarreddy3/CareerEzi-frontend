"use client"

/** Choosing the study time a day, from half an hour to seven hours. */

import { useState } from "react"
import { Clock, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Slider } from "@/components/ui/slider"
import { STUDY_MAX, STUDY_MIN, STUDY_PRESETS, STUDY_STEP, studyTime } from "@/lib/study-time"

export function StudyTimeSlider({ minutes, onChange, label, disabled }: {
  minutes: number
  onChange: (minutes: number) => void
  label: string
  disabled?: boolean
}) {
  return (
    <div className="space-y-3" role="group" aria-label={label}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-primary" aria-live="polite">{studyTime(minutes)}</span>
      </div>
      {/* The slider itself can't be named from outside ui/slider: the group carries the label */}
      <Slider min={STUDY_MIN} max={STUDY_MAX} step={STUDY_STEP} value={[minutes]} disabled={disabled}
              onValueChange={([m]) => onChange(m)} className="py-2" />
      <div className="grid grid-cols-5 gap-1.5">
        {STUDY_PRESETS.map((m) => (
          <Button key={m} type="button" size="sm" variant={m === minutes ? "default" : "outline"} className="px-1 text-xs"
                  aria-pressed={m === minutes} disabled={disabled} onClick={() => onChange(m)}>
            {studyTime(m)}
          </Button>
        ))}
      </div>
      <p className="text-xs text-soft-foreground">
        {minutes <= 60 ? "One topic a day." : "Several topics a day."}
        {minutes > 240 && " That is a lot for every day: pick what you can keep up."}
      </p>
    </div>
  )
}

/** The button on the daily path: change the time, then save it. */
export function StudyTimeButton({ minutes, saving, onSave }: {
  minutes: number
  saving: boolean
  onSave: (minutes: number) => Promise<boolean>
}) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState(minutes)
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) setPicked(minutes) }}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" disabled={saving}>
          {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Clock className="mr-1.5 h-3.5 w-3.5" />}
          {studyTime(minutes)} a day
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] space-y-4">
        <StudyTimeSlider label="Study time each day" minutes={picked} onChange={setPicked} disabled={saving} />
        <p className="text-xs text-soft-foreground">Your end date stays the same.</p>
        <Button size="sm" className="w-full" disabled={saving || picked === minutes}
                onClick={async () => { if (await onSave(picked)) setOpen(false) }}>
          Save
        </Button>
      </PopoverContent>
    </Popover>
  )
}
