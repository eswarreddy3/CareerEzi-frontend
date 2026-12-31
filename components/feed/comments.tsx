"use client"

import { useState } from "react"
import { Check, Loader2, MoreHorizontal, Send, ThumbsUp, Trash2 } from "lucide-react"
import { ConfirmDelete } from "@/components/feed/confirm-delete"
import { PersonDialogs, PersonItems, type Asking } from "@/components/feed/person-menu"
import { PostText } from "@/components/feed/post-text"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { UserAvatar } from "@/components/user-avatar"
import api from "@/lib/api"
import { MAX_LENGTH, changePost, chooseAnswer, failed, isAdminRole, timeAgo, type FeedComment, type FeedPost } from "@/lib/feed"
import { getQueryClient, pageKey, usePageData } from "@/lib/page-data"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/authStore"

type Change = (comments: FeedComment[]) => FeedComment[]

const change = (id: number, by: (c: FeedComment) => FeedComment | null): Change => comments =>
  comments.flatMap(c => {
    if (c.id === id) return by(c) ?? []
    return { ...c, replies: change(id, by)(c.replies) }
  })
const count = (comments: FeedComment[]): number => comments.reduce((n, c) => n + 1 + count(c.replies), 0)

/** All replies under a comment in one list, oldest first, each with whom it answers. */
function thread(comment: FeedComment): { reply: FeedComment; to: string | null }[] {
  const all = (parent: FeedComment, to: string | null): { reply: FeedComment; to: string | null }[] =>
    parent.replies.flatMap(reply => [{ reply, to }, ...all(reply, reply.author.name)])
  return all(comment, null).sort((a, b) => a.reply.id - b.reply.id)
}

function Write({ label, autoFocus, onSend }: { label: string; autoFocus?: boolean; onSend: (text: string) => Promise<boolean> }) {
  const user = useAuthStore(s => s.user)
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const send = async () => {
    if (!text.trim() || sending) return
    setSending(true)
    if (await onSend(text.trim())) setText("")
    setSending(false)
  }
  return (
    <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); send() }}>
      <UserAvatar name={user?.name ?? "U"} photoUrl={user?.avatar} size="sm" className="mb-0.5" />
      <Textarea
        value={text} onChange={e => setText(e.target.value)} rows={1} maxLength={MAX_LENGTH.comment} autoFocus={autoFocus}
        placeholder={label} aria-label={label}
        onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send() } }}
        className="max-h-40 min-h-9 flex-1 resize-none py-1.5 text-base md:text-sm"
      />
      <Button type="submit" size="icon" disabled={!text.trim() || sending} aria-label="Send">
        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
      </Button>
    </form>
  )
}

function Item({ comment, to, reply, update, answer }: {
  comment: FeedComment; to?: string | null; reply: () => void; update: (by: Change) => void
  /** Only for the author of a question: choose this comment as the answer, or take it back */
  answer?: () => void
}) {
  const me = useAuthStore(s => s.user?.id)
  const [asking, setAsking] = useState<"delete" | Asking | null>(null)
  const [liking, setLiking] = useState(false)
  const own = comment.author.id === me

  const like = async () => {
    if (liking) return
    setLiking(true)
    try {
      const { data } = await api.post(`/feed/comments/${comment.id}/like`)
      update(change(comment.id, c => ({ ...c, liked_by_me: data.liked, like_count: data.like_count })))
    } catch (e) { failed(e, "Couldn't save your like") }
    setLiking(false)
  }
  const remove = async () => {
    try {
      await api.delete(`/feed/comments/${comment.id}`)
      update(change(comment.id, () => null))
    } catch (e) { failed(e, "Couldn't delete the comment") }
  }

  return (
    <div className="flex gap-2">
      <UserAvatar name={comment.author.name} photoUrl={comment.author.avatar} size="sm" points={comment.author.points} />
      <div className="min-w-0 flex-1">
        <div className={cn("rounded-xl px-3 py-2", comment.is_answer ? "border border-success/40 bg-success/10" : "bg-secondary/60")}>
          {comment.is_answer && <p className="mb-1 flex items-center gap-1 text-xs font-medium text-success"><Check className="h-3.5 w-3.5" /> Answer</p>}
          <p className="text-sm font-semibold text-foreground">
            {comment.author.name}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              {isAdminRole(comment.author.role) ? "Admin" : comment.author.branch}
            </span>
          </p>
          {to && <p className="text-xs text-muted-foreground">to {to}</p>}
          <PostText text={comment.content} className="mt-0.5 text-sm text-foreground/90" />
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <span className="px-1">{timeAgo(comment.created_at)}</span>
          <button type="button" onClick={like} aria-pressed={comment.liked_by_me} aria-label={`Like, ${comment.like_count}`}
            className={cn("flex items-center gap-1 rounded-md px-2 py-1.5 font-medium hover:bg-secondary", comment.liked_by_me && "text-primary")}>
            <ThumbsUp className={cn("h-3.5 w-3.5", comment.liked_by_me && "fill-current")} /> {comment.like_count || "Like"}
          </button>
          <button type="button" onClick={reply} className="rounded-md px-2 py-1.5 font-medium hover:bg-secondary">Reply</button>
          {answer && (
            <button type="button" onClick={answer} className="rounded-md px-2 py-1.5 font-medium hover:bg-secondary">
              {comment.is_answer ? "Not the answer" : "Mark as answer"}
            </button>
          )}
          {(comment.can_delete || !own) && (
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="More about this comment" className="ml-auto rounded-md p-1.5 hover:bg-secondary">
                <MoreHorizontal className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <PersonItems author={comment.author} ask={setAsking} />
                {comment.can_delete && (
                  <DropdownMenuItem variant="destructive" onSelect={() => setAsking("delete")}><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
      <ConfirmDelete open={asking === "delete"} onOpenChange={o => !o && setAsking(null)} onConfirm={remove}
        title="Delete this comment?" text={count(comment.replies) ? "Its replies are deleted too." : "This can't be undone."} />
      <PersonDialogs kind="comment" id={comment.id} author={comment.author} asking={asking} close={() => setAsking(null)} />
    </div>
  )
}

/** Comments of a post, under it in the feed and on its own page. */
export function Comments({ post, autoFocus }: { post: FeedPost; autoFocus?: boolean }) {
  const { data, failed: broken } = usePageData<FeedComment[]>(
    ["feed-comments", post.id], async () => (await api.get(`/feed/posts/${post.id}/comments`)).data, { ownUpdates: true })
  const [replyTo, setReplyTo] = useState<{ under: number; comment: FeedComment } | null>(null)

  const update = (by: Change) => {
    const client = getQueryClient(), key = pageKey("feed-comments", post.id)
    client.setQueryData<FeedComment[]>(key, old => old && by(old))
    const now = client.getQueryData<FeedComment[]>(key)
    if (now) changePost(post.id, { comment_count: count(now) })
  }

  const send = async (text: string, parent?: FeedComment) => {
    try {
      const { data: made } = await api.post<FeedComment>(
        parent ? `/feed/comments/${parent.id}/reply` : `/feed/posts/${post.id}/comments`, { content: text })
      update(parent ? change(parent.id, c => ({ ...c, replies: [...c.replies, made] })) : all => [...all, made])
      setReplyTo(null)
      return true
    } catch (e) {
      failed(e, "Couldn't send it. Please try again")
      return false
    }
  }

  const answer = async (comment: FeedComment) => {
    const chosen = comment.is_answer ? null : comment.id
    try {
      await chooseAnswer(post.id, chosen)
      update(all => all.map(c => ({ ...c, is_answer: c.id === chosen })))
    } catch (e) { failed(e, "Couldn't save it") }
  }
  const mine = post.type === "question" && post.can_edit

  if (broken) return <p className="text-sm text-muted-foreground">Couldn&apos;t load the comments.</p>
  if (!data) return <div className="space-y-3">{Array.from({ length: Math.min(post.comment_count, 3) || 1 }, (_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>

  return (
    <div className="space-y-3">
      {/* The answer first */}
      {[...data].sort((a, b) => Number(b.is_answer) - Number(a.is_answer)).map(c => (
        <div key={c.id} className="space-y-2">
          <Item comment={c} update={update} reply={() => setReplyTo({ under: c.id, comment: c })} answer={mine ? () => answer(c) : undefined} />
          <div className="space-y-2 pl-6 empty:hidden sm:pl-10">
            {thread(c).map(({ reply, to }) => (
              <Item key={reply.id} comment={reply} to={to} update={update} reply={() => setReplyTo({ under: c.id, comment: reply })} />
            ))}
            {replyTo?.under === c.id && (
              <Write key={replyTo.comment.id} autoFocus label={`Reply to ${replyTo.comment.author.name}`} onSend={t => send(t, replyTo.comment)} />
            )}
          </div>
        </div>
      ))}
      <Write label={post.type === "question" ? "Write an answer" : "Write a comment"} autoFocus={autoFocus} onSend={t => send(t)} />
    </div>
  )
}
