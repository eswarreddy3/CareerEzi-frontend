"use client"

// Shared pieces of the full-page editors (Manage Access, Plans).

import { useEffect, useState } from "react"
import { ArrowLeft, Loader2, Save } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"

export function EditorLoading() {
  return (
    <div className="flex justify-center py-24">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  )
}

export function EditorLoadError({
  message, onBack, onRetry,
}: {
  message: string; onBack: () => void; onRetry: () => void
}) {
  return (
    <GlassCard className="space-y-4 py-12 text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
      <div className="flex justify-center gap-3">
        <Button variant="outline" className="border-border" onClick={onBack}>Back</Button>
        <Button onClick={onRetry}>Try again</Button>
      </div>
    </GlassCard>
  )
}

/** Back button + "Leave without saving?" for a page with unsaved changes. */
export function useLeaveGuard(dirty: boolean, onLeave: () => void) {
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  return {
    leave: (label: string) => (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 mb-2 text-muted-foreground"
        onClick={() => (dirty ? setAsking(true) : onLeave())}
      >
        <ArrowLeft className="mr-1.5 h-4 w-4" /> {label}
      </Button>
    ),
    dialog: (
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent className="border-border bg-secondary">
          <AlertDialogHeader>
            <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
            <AlertDialogDescription>Your changes will be lost.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction onClick={onLeave}>Leave</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
  }
}

export function SaveBar({
  summary, dirty, saving, saveLabel, onDiscard, onSave,
}: {
  summary: string; dirty: boolean; saving: boolean; saveLabel: string; onDiscard: () => void; onSave: () => void
}) {
  return (
    <div className="sticky bottom-4 z-30 flex flex-col gap-3 rounded-xl border border-border bg-popover p-4 shadow-lg sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{summary}</p>
        <p className={cn("text-xs", dirty ? "text-warning" : "text-muted-foreground")}>
          {dirty ? "You have unsaved changes" : "No unsaved changes"}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" className="border-border" disabled={!dirty || saving} onClick={onDiscard}>Discard</Button>
        <Button disabled={!dirty || saving} onClick={onSave}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          {saveLabel}
        </Button>
      </div>
    </div>
  )
}
