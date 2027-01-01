import Link from "next/link"
import { timeAgo } from "@/lib/feed"
import { linkOf, markRead, TOPICS, type Notification } from "@/lib/notifications"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"

export function NotificationItem({ item, compact, onOpen }: { item: Notification; compact?: boolean; onOpen?: () => void }) {
  const role = useAuthStore((s) => s.user?.role)
  const { icon: Icon, color, label } = TOPICS[item.topic] ?? TOPICS.feed
  return (
    <Link
      href={linkOf(item, role)}
      onClick={() => { markRead(item); onOpen?.() }}
      className={cn(
        "flex items-start gap-3 transition-colors hover:bg-secondary/60 focus-visible:bg-secondary/60 focus-visible:outline-none",
        compact ? "px-4 py-3" : "px-4 py-4 sm:px-5",
        !item.is_read && "bg-primary/5",
      )}
    >
      <span className={cn("icon-box h-9 w-9 shrink-0 rounded-lg", color)} title={label}><Icon className="h-4 w-4" /></span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm break-words", compact && "line-clamp-2", item.is_read ? "text-foreground" : "font-semibold text-foreground")}>
          {item.title}
        </span>
        {item.body && (
          <span className={cn("mt-0.5 block text-sm text-muted-foreground break-words", compact ? "line-clamp-2" : "whitespace-pre-line")}>{item.body}</span>
        )}
        <span className="mt-1 block text-xs text-muted-foreground">{timeAgo(item.created_at)}</span>
      </span>
      {!item.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"><span className="sr-only">Unread</span></span>}
    </Link>
  )
}
