"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell } from "lucide-react"
import { toast } from "sonner"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { NotificationItem } from "@/components/notification-item"
import { hasBell, markAllRead, useLatest, useUnread } from "@/lib/notifications"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"

/** The bell with its latest few. Not during an exam or assessment. */
export function NotificationBell({ className, side = "bottom", align = "end" }: {
  className?: string; side?: "bottom" | "right"; align?: "start" | "end"
}) {
  const role = useAuthStore((s) => s.user?.role)
  const pathname = usePathname()
  if (!hasBell(role) || /^\/(exams|assignments)\/[^/]+$/.test(pathname)) return null
  return <TheBell className={className} side={side} align={align} />
}

function TheBell({ className, side, align }: { className?: string; side: "bottom" | "right"; align: "start" | "end" }) {
  const [open, setOpen] = useState(false)
  const unread = useUnread()
  const count = unread > 99 ? "99+" : String(unread)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={unread ? `Notifications, ${count} unread` : "Notifications"}
        title="Notifications"
        className={cn("relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors", className)}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span aria-hidden className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
            {count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent side={side} align={align} sideOffset={8} collisionPadding={12} className="w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-xl p-0">
        <Latest close={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}

function Latest({ close }: { close: () => void }) {
  const { data, isError, refetch } = useLatest()
  const items = data?.items
  return (
    <>
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">Notifications</h2>
        {items?.some((n) => !n.is_read) && (
          <button type="button" onClick={() => markAllRead(items[0].id).catch(() => toast.error("Could not mark them as read"))}
            className="text-xs font-medium text-primary hover:underline">
            Mark all as read
          </button>
        )}
      </div>
      <div className="max-h-[min(420px,60vh)] divide-y divide-border overflow-y-auto">
        {items ? items.map((n) => <NotificationItem key={n.id} item={n} compact onOpen={close} />)
          : isError ? (
            <div className="space-y-2 px-4 py-8 text-center text-sm text-muted-foreground">
              <p>Could not load your notifications.</p>
              <button type="button" onClick={() => refetch()} className="font-medium text-primary hover:underline">Try again</button>
            </div>
          ) : [0, 1, 2].map((i) => <div key={i} className="p-4"><Skeleton className="h-12 w-full" /></div>)}
        {items?.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing yet. New updates show up here.</p>}
      </div>
      <Link href="/notifications" onClick={close} className="block border-t border-border px-4 py-3 text-center text-sm font-medium text-primary hover:bg-secondary/60">
        See all notifications
      </Link>
    </>
  )
}
