"use client"

import { useState } from "react"
import { useInfiniteQuery } from "@tanstack/react-query"
import { Bell, CheckCheck, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { GlassCard } from "@/components/glass-card"
import { Skeleton } from "@/components/ui/skeleton"
import { NotificationItem } from "@/components/notification-item"
import { loadNotifications, markAllRead, TOPICS, topicsFor, useUnread, type Topic } from "@/lib/notifications"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"

export default function NotificationsPage() {
  const user = useAuthStore((s) => s.user)
  const [topic, setTopic] = useState<Topic>()
  const [marking, setMarking] = useState(false)
  const unread = useUnread()
  const { data, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: [user?.id, "bell", "list", topic ?? "all"],
    queryFn: ({ pageParam }) => loadNotifications({ topic, before: pageParam, limit: 20 }),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.next,
    staleTime: 0,
    meta: { ownUpdates: true },
  })
  const items = data?.pages.flatMap((p) => p.items)

  async function readAll() {
    if (!items?.length) return
    setMarking(true)
    try { await markAllRead(items[0].id) } catch { toast.error("Could not mark them as read") } finally { setMarking(false) }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            {unread ? `${unread > 99 ? "99+" : unread} unread` : "You are all caught up"} · kept for 90 days
          </p>
        </div>
        {/* Marks every topic, so only where every topic is shown */}
        {!topic && unread > 0 && !!items?.length && (
          <Button variant="outline" size="sm" onClick={readAll} disabled={marking}>
            {marking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCheck className="mr-2 h-4 w-4" />}Mark all as read
          </Button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide" role="group" aria-label="Show">
        {[undefined, ...topicsFor(user?.role)].map((t) => (
          <button key={t ?? "all"} type="button" aria-pressed={t === topic} onClick={() => setTopic(t)}
            className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
              t === topic ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground")}>
            {t ? TOPICS[t].label : "All"}
          </button>
        ))}
      </div>

      <GlassCard className="overflow-hidden p-0">
        {items ? (
          items.length ? (
            <div className="divide-y divide-border">{items.map((n) => <NotificationItem key={n.id} item={n} />)}</div>
          ) : (
            <div className="px-6 py-16 text-center">
              <Bell className="mx-auto mb-3 h-8 w-8 text-muted-foreground/50" />
              <p className="font-medium">{topic ? `Nothing about ${TOPICS[topic].label.toLowerCase()} yet` : "Nothing yet"}</p>
              <p className="mt-1 text-sm text-muted-foreground">New updates show up here.</p>
            </div>
          )
        ) : isError ? (
          <div className="space-y-3 px-6 py-16 text-center">
            <p className="text-sm text-muted-foreground">Could not load your notifications.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
          </div>
        ) : (
          <div className="space-y-4 p-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        )}
      </GlassCard>

      {hasNextPage && (
        <div className="text-center">
          <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Show older
          </Button>
        </div>
      )}
    </div>
  )
}
