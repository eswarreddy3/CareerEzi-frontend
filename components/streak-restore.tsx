"use client"

import { useState } from "react"
import Link from "next/link"
import { CheckCircle2, Circle, Flame, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import api from "@/lib/api"
import { getQueryClient, pageKey, usePageData } from "@/lib/page-data"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"

// Rules: backend app/services/streaks.py

interface StreakStatus {
  streak: number
  longest_streak: number
  points: number
  practised_today: boolean
  offer: {
    streak: number
    missed: string[]
    /** Points; 0 = free */
    cost: number
    can_pay: boolean
    /** null when it is free */
    task: { done: boolean; questions: number; questions_needed: number; lessons_or_problems: number } | null
  } | null
}

// Loaded again after every practice, so the extra task ticks itself off
const useStreak = () => usePageData<StreakStatus>(["streak"], () => api.get("/student/streak").then((r) => r.data))

/** In the sidebar on every page, only while there is a streak to win back. */
export function StreakRestoreLink({ collapsed, onClick }: { collapsed?: boolean; onClick?: () => void }) {
  const offer = useStreak().data?.offer
  if (!offer) return null
  const text = `Restore your ${offer.streak}-day streak`
  return (
    <Link href="/dashboard" onClick={onClick} title={text}
      className={cn("flex items-center justify-center gap-2 rounded-xl border border-orange-500/40 bg-orange-500/15 text-xs font-semibold text-orange-400 transition-colors hover:bg-orange-500/25",
        collapsed ? "h-9 w-9" : "px-3 py-2")}>
      <Flame className="h-4 w-4 shrink-0" />{collapsed ? <span className="sr-only">{text}</span> : text}
    </Link>
  )
}

/** On the dashboard, only while there is a streak to win back. */
export function StreakRestoreCard() {
  const { data } = useStreak()
  const updateUser = useAuthStore((s) => s.updateUser)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const offer = data?.offer
  if (!data || !offer) return null
  const { task, cost } = offer

  async function restore(method: "free" | "task" | "points") {
    setBusy(true)
    try {
      const { data: now } = await api.post<StreakStatus>("/student/streak/restore", { method })
      getQueryClient().setQueryData(pageKey("streak"), now)
      updateUser({ streak: now.streak, points: now.points })
      toast.success(`Your ${now.streak}-day streak is back 🔥`, {
        description: now.practised_today ? undefined : "Practise today to keep it going.",
      })
    } catch (e) {
      toast.error((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Could not restore your streak. Try again.")
    } finally {
      setBusy(false)
    }
  }

  const days = offer.missed.map((d) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long" })).join(" and ")
  return (
    <section aria-labelledby="streak-restore" className="rounded-xl border border-streak/40 bg-streak/10 px-5 py-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="icon-box icon-box-streak h-10 w-10 shrink-0 rounded-lg"><Flame className="h-5 w-5" /></span>
          <div>
            <h2 id="streak-restore" className="font-semibold text-foreground">Restore your {offer.streak}-day streak</h2>
            <p className="mt-0.5 text-sm text-soft-foreground">
              You missed {days}. {!task
                ? "This restore is free. Use it before midnight."
                : `${offer.missed.length > 1 ? "The first day is free. For the second," : "Your free restore is used, so"} do one extra task or use ${cost} points before midnight.`}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {!task ? (
            <Button onClick={() => restore("free")} disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Restore for free</Button>
          ) : task.done ? (
            <Button onClick={() => restore("task")} disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Restore streak</Button>
          ) : (
            <Button variant="outline" onClick={() => setConfirm(true)} disabled={busy || !offer.can_pay}
              title={offer.can_pay ? undefined : `You have ${data.points} points`}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Use {cost} points
            </Button>
          )}
        </div>
      </div>

      {task && (
        <ul className="mt-4 space-y-2 border-t border-streak/25 pt-3 text-sm">
          <Step done={data.practised_today}>Your practice for today</Step>
          <Step done={task.done}>
            One extra task: a <Link href="/learn" className="font-medium text-primary hover:underline">lesson</Link>, a
            new <Link href="/coding" className="font-medium text-primary hover:underline">coding problem</Link>,
            or <Link href="/practice-mcq" className="font-medium text-primary hover:underline">10 new questions</Link>
            {!task.done && task.questions > 0 && !task.lessons_or_problems && ` (${Math.min(task.questions, task.questions_needed)} of ${task.questions_needed} answered today)`}
          </Step>
        </ul>
      )}

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Use {cost} points?</AlertDialogTitle>
            <AlertDialogDescription>
              This takes {cost} of your {data.points} points and may lower your rank on the leaderboard. An extra task brings your streak back without losing points.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => restore("points")}>Use {cost} points</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

function Step({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      {done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label="Done" />
        : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-label="Not done yet" />}
      <span className={done ? "text-muted-foreground" : "text-foreground"}>{children}</span>
    </li>
  )
}
