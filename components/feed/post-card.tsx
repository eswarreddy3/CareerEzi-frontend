"use client"

import { useState } from "react"
import Link from "next/link"
import { Link2, MessageCircle, MoreHorizontal, Pencil, Pin, PinOff, Share2, ShieldCheck, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Comments } from "@/components/feed/comments"
import { PostForm } from "@/components/feed/composer"
import { ConfirmDelete } from "@/components/feed/confirm-delete"
import { PersonDialogs, PersonItems, type Asking } from "@/components/feed/person-menu"
import { InterviewFacts } from "@/components/feed/interview"
import { PhotoGrid } from "@/components/feed/photos"
import { PostText, shorten } from "@/components/feed/post-text"
import { ReactionButton, ReactionSummary } from "@/components/feed/reactions"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent,
  DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { UserAvatar } from "@/components/user-avatar"
import { copyLink, deletePost, failed, isAdminRole, pinPost, timeAgo, type FeedPost } from "@/lib/feed"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/authStore"

const PIN_FOR = [[1, "1 day"], [3, "3 days"], [7, "1 week"], [14, "2 weeks"], [30, "1 month"]] as const

/** A post or blog. `full`: on its own page, with the whole text and the comments open. */
export function PostCard({ post, full, onDeleted }: { post: FeedPost; full?: boolean; onDeleted?: () => void }) {
  const [asking, setAsking] = useState<"edit" | "delete" | Asking | null>(null)
  const [comments, setComments] = useState(!!full)
  const [whole, setWhole] = useState(!!full)
  const [noCover, setNoCover] = useState(false)

  const student = useAuthStore(s => s.user?.role === "student")

  const { author } = post
  const admin = isAdminRole(author.role)
  const blog = post.type === "blog"
  const long = blog || post.type === "interview"
  const question = post.type === "question"
  const answers = question ? ["answer", "answers", "Answer"] : ["comment", "comments", "Comment"]
  const draft = !post.is_published
  const page = `/feed/post/${post.id}`
  const short = whole ? null : shorten(post.content)
  const edited = new Date(post.updated_at).getTime() - new Date(post.created_at).getTime() > 60_000
  const close = (open: boolean) => { if (!open) setAsking(null) }

  const remove = async () => {
    try {
      await deletePost(post)
      toast.success(draft ? "Draft deleted" : "Post deleted")
      onDeleted?.()
    } catch (e) { failed(e, "Couldn't delete it") }
  }
  const pin = async (days: number) => {
    try {
      await pinPost(post, days)
      toast.success(days ? "Pinned to the top" : "Unpinned")
    } catch (e) { failed(e, "Couldn't change the pin") }
  }

  const Title = full ? "h1" : "h2"
  return (
    <article className={cn("rounded-xl border bg-card", post.pinned_until ? "border-primary/40" : "border-border")}>
      <div className="space-y-3 p-4 sm:p-5">
        {post.pinned_until && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <Pin className="h-3.5 w-3.5" /> Pinned until {new Date(post.pinned_until).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </p>
        )}

        <header className="flex items-start gap-3">
          <UserAvatar name={author.name} photoUrl={author.avatar} size="md" points={author.points} />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-foreground">
              {author.name}
              {admin && (
                <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                  <ShieldCheck className="h-3 w-3" /> {author.role === "branch_admin" ? "Branch admin" : "College admin"}
                </span>
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              {author.branch && `${author.branch} · `}
              <Link href={page} className="hover:underline" title={new Date(post.created_at).toLocaleString("en-IN")}>
                {timeAgo(post.created_at)}
              </Link>
              {edited && !draft && " · edited"}
              {blog && ` · Blog, ${post.reading_time} min read`}
              {post.type === "interview" && " · Interview experience"}
            </p>
          </div>
          {question && !draft && (
            <span className={cn("rounded-md px-2 py-1 text-xs font-medium", post.answered ? "bg-success/15 text-success" : "bg-primary/10 text-primary")}>
              {post.answered ? "Answered" : "Question"}
            </span>
          )}
          {draft && <span className="rounded-md bg-warning/15 px-2 py-1 text-xs font-medium text-warning">Draft</span>}
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="More about this post" className="-mr-2 -mt-1 rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground">
              <MoreHorizontal className="h-5 w-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              {post.can_edit && <DropdownMenuItem onSelect={() => setAsking("edit")}><Pencil className="h-4 w-4" /> Edit</DropdownMenuItem>}
              {post.can_pin && !post.pinned_until && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger><Pin className="mr-2 h-4 w-4 text-muted-foreground" /> Pin to the top</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {PIN_FOR.map(([days, label]) => <DropdownMenuItem key={days} onSelect={() => pin(days)}>For {label}</DropdownMenuItem>)}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}
              {post.can_pin && post.pinned_until && <DropdownMenuItem onSelect={() => pin(0)}><PinOff className="h-4 w-4" /> Unpin</DropdownMenuItem>}
              {!draft && <DropdownMenuItem onSelect={() => copyLink(post.id)}><Link2 className="h-4 w-4" /> Copy link</DropdownMenuItem>}
              <PersonItems author={author} ask={setAsking} />
              {post.can_delete && (
                <DropdownMenuItem variant="destructive" onSelect={() => setAsking("delete")}><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {post.title && (
          <Title className={cn("break-words font-serif font-bold leading-snug text-foreground", full ? "text-2xl" : "text-lg")}>
            {full ? post.title : <Link href={page} className="hover:text-primary">{post.title}</Link>}
          </Title>
        )}
        {post.interview && <InterviewFacts interview={post.interview} prep={student} />}
        {post.cover_image_url && !noCover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover_image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setNoCover(true)}
            className="max-h-72 w-full rounded-lg object-cover" />
        )}
        <div>
          <PostText text={short ?? post.content} className="text-sm leading-relaxed text-foreground/90 sm:text-[15px]" />
          {short && (long && !draft
            ? <Link href={page} className="mt-1 inline-block text-sm font-medium text-primary hover:underline">{blog ? "Read the blog" : "Read all of it"}</Link>
            : <button type="button" onClick={() => setWhole(true)} className="mt-1 text-sm font-medium text-primary hover:underline">See more</button>)}
        </div>
        <PhotoGrid photos={post.photos} author={author.name} />
        {post.tags.length > 0 && (
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {post.tags.map(t => (
              <Link key={t} href={`/feed?topic=${encodeURIComponent(t.toLowerCase())}`} className="text-primary hover:underline">#{t}</Link>
            ))}
          </p>
        )}
      </div>

      {draft ? (
        <div className="flex justify-end border-t border-border p-2 sm:px-3">
          <Button size="sm" onClick={() => setAsking("edit")}>Edit and publish</Button>
        </div>
      ) : (
        <div className="flex items-center gap-1 border-t border-border p-1.5 sm:px-3">
          <ReactionButton post={post} />
          <button type="button" onClick={() => setComments(o => full || !o)} aria-expanded={comments}
            className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
            <MessageCircle className="h-4 w-4" />
            {post.comment_count ? <>{post.comment_count}<span className="sr-only sm:not-sr-only">{post.comment_count === 1 ? answers[0] : answers[1]}</span></> : answers[2]}
          </button>
          <button type="button" onClick={() => copyLink(post.id)} aria-label="Copy the link to this post"
            className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
            <Share2 className="h-4 w-4" /> <span className="hidden sm:inline">Share</span>
          </button>
          <span className="ml-auto px-2 text-sm text-muted-foreground"><ReactionSummary post={post} /></span>
        </div>
      )}
      {comments && !draft && (
        <div className="border-t border-border p-4 sm:p-5"><Comments post={post} autoFocus={!full} /></div>
      )}

      <Dialog open={asking === "edit"} onOpenChange={close}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl" onInteractOutside={e => e.preventDefault()}>
          <DialogHeader><DialogTitle>{draft ? "Your draft" : `Edit ${{ post: "post", blog: "blog", question: "question", interview: "interview experience" }[post.type]}`}</DialogTitle></DialogHeader>
          <PostForm post={post} onDone={() => setAsking(null)} onCancel={() => setAsking(null)} />
        </DialogContent>
      </Dialog>
      <ConfirmDelete open={asking === "delete"} onOpenChange={close} onConfirm={remove}
        title={draft ? "Delete this draft?" : post.can_edit ? "Delete your post?" : `Delete ${author.name}'s post?`}
        text={draft ? "This can't be undone." : "Its comments and reactions are deleted too, and points earned with it are taken back."} />
      <PersonDialogs kind="post" id={post.id} author={author} asking={asking} close={() => setAsking(null)} />
    </article>
  )
}

export function PostSkeleton() {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-24" /></div>
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  )
}
