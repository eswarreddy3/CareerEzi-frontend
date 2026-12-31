"use client"

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useInfiniteQuery } from "@tanstack/react-query"
import { Loader2, Newspaper, X } from "lucide-react"
import { AdminHero } from "@/components/admin-stat-card"
import { BlockedPeople } from "@/components/feed/blocked"
import { Composer, type Start } from "@/components/feed/composer"
import { PostCard, PostSkeleton } from "@/components/feed/post-card"
import { Reports } from "@/components/feed/reports"
import { CollegeSocials, type CollegeInfo } from "@/components/feed/socials"
import { EditSocials } from "@/components/feed/socials-form"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import api from "@/lib/api"
import { isAdminRole, loadFeed, type FeedTab, type FeedTopic } from "@/lib/feed"
import { usePageData } from "@/lib/page-data"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/authStore"

const TABS: { id: FeedTab; label: string; empty: string }[] = [
  { id: "all",    label: "All",       empty: "No posts yet. Be the first to share something." },
  { id: "post",   label: "Posts",     empty: "No posts yet." },
  { id: "question", label: "Questions", empty: "No questions yet. Ask your seniors and classmates." },
  { id: "interview", label: "Interviews", empty: "No interview experiences yet. Tell others what you were asked." },
  { id: "blog",   label: "Blogs",     empty: "No blogs yet. Write about a project or something you learned." },
  { id: "mine",   label: "My posts",  empty: "You haven't posted anything yet." },
  { id: "drafts", label: "My drafts", empty: "No drafts. Use Save draft to finish a post later." },
]

const WIDE = "(min-width: 1024px)"
const useWide = () => useSyncExternalStore(
  notify => {
    const query = window.matchMedia(WIDE)
    query.addEventListener("change", notify)
    return () => query.removeEventListener("change", notify)
  },
  () => window.matchMedia(WIDE).matches,
  () => false,
)

const address = (tab: FeedTab, topic: string) => {
  const q = new URLSearchParams()
  if (tab !== "all") q.set("tab", tab)
  if (topic) q.set("topic", topic)
  return q.size ? `/feed?${q}` : "/feed"
}

function Topics({ topics, tab, current, wide }: { topics?: FeedTopic[]; tab: FeedTab; current: string; wide: boolean }) {
  if (!wide && !topics?.length) return null        // the side column always has this box, so it is never blank
  return (
    <section aria-labelledby="topics" className={cn(wide && "rounded-xl border border-border bg-card p-4")}>
      <h2 id="topics" className={wide ? "mb-2 text-sm font-semibold text-foreground" : "sr-only"}>Topics this month</h2>
      {topics?.length === 0 && (
        <p className="text-sm text-muted-foreground">No topics yet. Add one to your post, like placement or events, and it shows here.</p>
      )}
      <div className={wide ? "space-y-0.5" : "flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"}>
        {topics?.map(t => {
          const on = t.tag === current
          return (
            <Link
              key={t.tag} href={address(tab, on ? "" : t.tag)} replace scroll={false} aria-current={on || undefined}
              className={cn("flex items-center gap-2 text-sm transition-colors",
                wide ? "justify-between rounded-lg px-2 py-1.5" : "flex-shrink-0 rounded-full border border-border px-3 py-1.5",
                on ? "bg-primary/10 font-medium text-primary" : "text-foreground hover:bg-secondary")}
            >
              <span className="truncate">#{t.tag}</span>
              <span className="text-xs text-muted-foreground">{t.count}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

function Feed() {
  const user = useAuthStore(s => s.user)
  const router = useRouter()
  const params = useSearchParams()
  const wide = useWide()
  const tab = TABS.find(t => t.id === params.get("tab")) ?? TABS[0]
  const topic = params.get("topic") ?? ""
  const [open, setOpen] = useState(false)         // questions: only those without an answer
  // /feed?write=interview&company=TCS opens the form (from Company Prep)
  const [start] = useState<Start | undefined>(() => (params.get("write") === "interview"
    ? { type: "interview", company: params.get("company") ?? "" } : undefined))

  const { data: college } = usePageData<CollegeInfo>(["college-info"], async () => (await api.get("/student/college-info")).data, { ownUpdates: true })
  const { data: topics } = usePageData<FeedTopic[]>(["feed-topics"], async () => (await api.get("/feed/topics")).data, { ownUpdates: true })
  const feed = useInfiniteQuery({
    queryKey: [user?.id, "feed", tab.id, topic, open && tab.id === "question"],
    enabled: user != null,
    queryFn: ({ pageParam }) => loadFeed(tab.id, topic, open, pageParam),
    initialPageParam: 0,
    getNextPageParam: last => last.next,
    meta: { ownUpdates: true },         // lib/feed.ts changes the copies after a write
  })
  const { data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = feed

  // Reaching the end loads more; after an error only the button does
  const end = useRef<HTMLDivElement>(null)
  const more = hasNextPage && !isFetchingNextPage && !isFetchNextPageError
  useEffect(() => {
    if (!more || !end.current) return
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) fetchNextPage() }, { rootMargin: "600px" })
    seen.observe(end.current)
    return () => seen.disconnect()
  }, [more, fetchNextPage])

  const editSocials = user?.role === "college_admin" && college?.id ? <EditSocials college={college} /> : null

  // A post that moved while more was loading must not be there twice
  const seen = new Set<number>()
  const posts = (data?.pages ?? []).flatMap(p => [...p.pinned, ...p.posts]).filter(p => !seen.has(p.id) && seen.add(p.id))

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <AdminHero icon={Newspaper} title="College Feed" subtitle={college?.name ?? "News and posts from your college"} />

      <div className="flex items-start gap-6">
        <div className="min-w-0 flex-1 space-y-4">
          <Composer start={start} />
          {isAdminRole(user?.role) && <Reports />}

          <div role="group" aria-label="Show" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
            {TABS.map(t => (
              <button
                key={t.id} type="button" aria-pressed={t.id === tab.id}
                onClick={() => router.replace(address(t.id, topic), { scroll: false })}
                className={cn("flex-shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  t.id === tab.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}
              >
                {t.label}
              </button>
            ))}
          </div>

          {!wide && <Topics topics={topics} tab={tab.id} current={topic} wide={false} />}
          {!wide && editSocials}
          {!wide && <CollegeSocials college={college} wide={false} />}
          {!wide && <BlockedPeople />}

          {tab.id === "question" && (
            <Label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-normal text-foreground">
              <Switch checked={open} onCheckedChange={setOpen} /> Only without an answer
            </Label>
          )}

          {topic && (
            <p className="flex items-center gap-2 text-sm text-foreground">
              Posts about <strong>#{topic}</strong>
              <Link href={address(tab.id, "")} replace scroll={false} className="flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:bg-secondary">
                <X className="h-3.5 w-3.5" /> Clear
              </Link>
            </p>
          )}

          {data ? posts.map(p => <PostCard key={p.id} post={p} />)
            : feed.isError ? null
            : <><PostSkeleton /><PostSkeleton /><PostSkeleton /></>}

          {data && !posts.length && !hasNextPage && (
            <p className="rounded-xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
              {topic ? `Nothing about #${topic} here.` : open && tab.id === "question" ? "Every question has an answer." : tab.empty}
            </p>
          )}
          {((feed.isError && !data) || isFetchNextPageError) && (
            <div className="space-y-3 rounded-xl border border-border bg-card px-6 py-8 text-center">
              <p className="text-sm text-muted-foreground">Couldn&apos;t load the posts. Check your connection.</p>
              <Button variant="outline" size="sm" onClick={() => (data ? fetchNextPage() : feed.refetch())}>Try again</Button>
            </div>
          )}
          <div ref={end} className="flex h-10 items-center justify-center">
            {isFetchingNextPage && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading more" />}
          </div>
        </div>

        {wide && (
          <aside className="w-80 flex-shrink-0 space-y-4 xl:w-96">
            <Topics topics={topics} tab={tab.id} current={topic} wide />
            {editSocials}
            <CollegeSocials college={college} wide />
            <BlockedPeople />
          </aside>
        )}
      </div>
    </div>
  )
}

export default function FeedPage() {
  return <Suspense><Feed /></Suspense>
}
