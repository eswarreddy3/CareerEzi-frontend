"use client"

import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { PostCard, PostSkeleton } from "@/components/feed/post-card"
import api from "@/lib/api"
import type { FeedComment, FeedPost } from "@/lib/feed"
import { getQueryClient, pageKey, usePageData } from "@/lib/page-data"

export default function FeedPostPage() {
  const { postId } = useParams<{ postId: string }>()
  const router = useRouter()
  const id = Number(postId)
  const { data: post, failed } = usePageData<FeedPost>(
    ["feed-post", id], async () => {
      const { comments, ...rest } = (await api.get<FeedPost & { comments: FeedComment[] }>(`/feed/posts/${id}`)).data
      getQueryClient().setQueryData(pageKey("feed-comments", id), comments)      // so <Comments> doesn't ask again
      return rest
    }, { ownUpdates: true })

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-16">
      <Link href="/feed" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> College Feed
      </Link>
      {post ? <PostCard key={post.id} post={post} full onDeleted={() => router.replace("/feed")} />
        : failed ? (
          <p className="rounded-xl border border-dashed border-border px-6 py-16 text-center text-sm text-muted-foreground">
            This post isn&apos;t here. It may have been deleted.
          </p>
        ) : <PostSkeleton />}
    </div>
  )
}
