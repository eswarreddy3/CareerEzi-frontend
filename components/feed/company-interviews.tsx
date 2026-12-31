"use client"

import Link from "next/link"
import { PostCard, PostSkeleton } from "@/components/feed/post-card"
import { Button } from "@/components/ui/button"
import { useInfiniteQuery } from "@tanstack/react-query"
import api from "@/lib/api"
import type { FeedPart } from "@/lib/feed"
import { useAuthStore } from "@/store/authStore"

/** On a company's page in Company Prep: what people of the student's college wrote about its interviews. */
export function CompanyInterviews({ slug, name }: { slug: string; name: string }) {
  const uid = useAuthStore(s => s.user?.id)
  const { data, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: [uid, "feed", "company", slug],        // "feed": a reaction or an edit changes these copies too
    enabled: uid != null,
    queryFn: async ({ pageParam }) => (await api.get<FeedPart>("/feed/posts", { params: { after: pageParam, company: slug } })).data,
    initialPageParam: 0,
    getNextPageParam: last => last.next,
    meta: { ownUpdates: true },
  })
  const posts = data?.pages.flatMap(p => p.posts) ?? []

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Written by students of your college.</p>
        <Button size="sm" variant="outline" asChild>
          <Link href={`/feed?write=interview&company=${encodeURIComponent(name)}`}>Share your experience</Link>
        </Button>
      </div>
      {posts.map(p => <PostCard key={p.id} post={p} />)}
      {!data && !isError && <PostSkeleton />}
      {data && !posts.length && (
        <p className="rounded-xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
          Nobody has written about a {name} interview yet.
        </p>
      )}
      {isError && <Button variant="outline" size="sm" onClick={() => (data ? fetchNextPage() : refetch())}>Couldn&apos;t load them. Try again</Button>}
      {hasNextPage && !isError && <Button variant="outline" size="sm" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>Show more</Button>}
    </div>
  )
}
