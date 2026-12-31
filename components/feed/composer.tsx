"use client"

import { useState } from "react"
import Link from "next/link"
import { Loader2, Tag } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { UserAvatar } from "@/components/user-avatar"
import { cn } from "@/lib/utils"
import { InterviewFields, emptyInterview, isComplete, type InterviewDraft } from "@/components/feed/interview"
import { PhotoField } from "@/components/feed/photos"
import { MAX_LENGTH, failed, isAdminRole, savePost, type FeedPhoto, type FeedPost, type PostType } from "@/lib/feed"
import { useAuthStore } from "@/store/authStore"

const KINDS: Record<PostType, { label: string; hint: string; name: string; rows: number }> = {
  post:      { label: "Post", hint: "Share something with your college", name: "Post text", rows: 4 },
  question:  { label: "Question", hint: "What do you want to know? Say what you tried already", name: "Question", rows: 4 },
  interview: { label: "Interview", hint: "What did they ask in each round, and what would you tell someone going there?", name: "Your experience", rows: 8 },
  blog:      { label: "Blog", hint: "Write your blog", name: "Blog text", rows: 10 },
}

export interface Start { type: PostType; company?: string }

/** Write a post, question, interview experience or blog, or change `post`. `start`: what is chosen at first. */
export function PostForm({ post, start, onDone, onCancel }: { post?: FeedPost; start?: Start; onDone: () => void; onCancel: () => void }) {
  const role = useAuthStore(s => s.user?.role)
  const [type, setType] = useState<PostType>(post?.type ?? start?.type ?? "post")
  const [title, setTitle] = useState(post?.title ?? "")
  const [content, setContent] = useState(post?.content ?? "")
  const [tags, setTags] = useState(post?.tags.join(", ") ?? "")
  const [photos, setPhotos] = useState<FeedPhoto[]>(post?.photos ?? [])
  const [adding, setAdding] = useState(false)
  const [interview, setInterview] = useState<InterviewDraft>(() => post?.interview
    ? { ...post.interview, rounds: post.interview.rounds ? String(post.interview.rounds) : "" } : emptyInterview(start?.company))
  const [email, setEmail] = useState(false)
  const [saving, setSaving] = useState<"publish" | "draft" | null>(null)

  const blog = type === "blog"
  const live = post?.is_published ?? false          // already published: this only saves the changes
  const limit = MAX_LENGTH[type]
  const tooLong = content.trim().length > limit
  const kind = KINDS[type]
  const ready = !!content.trim() && !tooLong && (!blog || !!title.trim()) && (type !== "interview" || isComplete(interview)) && !adding && !saving

  const save = async (publish: boolean) => {
    setSaving(publish ? "publish" : "draft")
    try {
      const points = await savePost({
        type, title: title.trim(), content: content.trim(), tags: tags.split(",").map(t => t.trim()).filter(Boolean),
        photos: photos.map(p => p.url),
        ...(type === "interview" && { interview: {
          company: interview.company, role: interview.role, result: interview.result, level: interview.level,
          rounds: interview.rounds ? Number(interview.rounds) : null,
        } }),
        is_published: publish, notify_students: publish && !live && email,
      }, post)
      toast.success(live ? "Changes saved" : !publish ? "Draft saved. Find it in My drafts" : points ? `Published. +${points} points` : "Published")
      onDone()
    } catch (e) {
      failed(e, "Couldn't save it. Please try again")
      setSaving(null)
    }
  }

  return (
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (ready) save(true) }}>
      {!post && (
        <div role="group" aria-label="Kind" className="flex w-fit max-w-full overflow-x-auto rounded-lg bg-secondary p-1 [scrollbar-width:none]">
          {(Object.keys(KINDS) as PostType[]).map(t => (
            <button
              key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}
              className={cn("rounded-md px-3 py-1 text-sm font-medium transition-colors",
                type === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              {KINDS[t].label}
            </button>
          ))}
        </div>
      )}
      {blog && (
        <Input value={title} onChange={e => setTitle(e.target.value)} maxLength={255} placeholder="Title of the blog" aria-label="Title"
          className="h-11 font-serif text-lg font-semibold" />
      )}
      {type === "interview" && <InterviewFields value={interview} onChange={setInterview} />}
      <Textarea
        autoFocus value={content} onChange={e => setContent(e.target.value)} rows={kind.rows}
        placeholder={kind.hint} aria-label={kind.name}
        className="max-h-[50vh] text-base md:text-sm"
      />
      {content.length > limit * 0.9 && (
        <p className={cn("text-right text-xs", tooLong ? "text-danger" : "text-muted-foreground")}>
          {content.trim().length.toLocaleString("en-IN")} of {limit.toLocaleString("en-IN")} characters
        </p>
      )}
      <PhotoField photos={photos} onChange={setPhotos} busy={adding} setBusy={setAdding} />
      <div className="relative">
        <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="Topics, with commas: placement, events" aria-label="Topics" className="pl-9" />
      </div>
      {isAdminRole(role) && !live && (
        <div className="space-y-1.5 rounded-lg bg-secondary/60 px-3 py-2.5">
          <Label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
            {role === "branch_admin" ? "Also email the students of my branch" : "Also email all students"}
            <Switch checked={email} onCheckedChange={setEmail} />
          </Label>
          <p className="text-xs text-muted-foreground">Students with the app always get a phone notification when you publish.</p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {!live && (
          <p className="mr-auto text-xs text-muted-foreground">
            By posting you agree to the <Link href="/terms#content" target="_blank" className="text-primary hover:underline">Terms</Link>.
          </p>
        )}
        <Button type="button" variant="ghost" onClick={onCancel} disabled={!!saving}>Cancel</Button>
        {!live && (
          <Button type="button" variant="outline" disabled={!ready} onClick={() => save(false)}>
            {saving === "draft" && <Loader2 className="h-4 w-4 animate-spin" />} Save draft
          </Button>
        )}
        <Button type="submit" disabled={!ready}>
          {saving === "publish" && <Loader2 className="h-4 w-4 animate-spin" />} {live ? "Save changes" : "Publish"}
        </Button>
      </div>
    </form>
  )
}

/** The box above the feed. Closing it keeps what was written until the page is left. */
export function Composer({ start }: { start?: Start }) {
  const user = useAuthStore(s => s.user)
  const [open, setOpen] = useState(!!start)
  const [round, setRound] = useState(0)        // a new one after publishing: empty again
  const [used, setUsed] = useState(!!start)

  return (
    <section aria-label="New post" className="rounded-xl border border-border bg-card p-4">
      {!open && (
        <button type="button" onClick={() => { setOpen(true); setUsed(true) }} className="flex w-full items-center gap-3 text-left">
          <UserAvatar name={user?.name ?? "U"} photoUrl={user?.avatar} size="md" points={user?.points} />
          <span className="flex-1 rounded-full border border-border bg-secondary/50 px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/40">
            What&apos;s on your mind, {user?.name?.split(" ")[0] ?? "there"}?
          </span>
        </button>
      )}
      {used && (
        <div hidden={!open}>
          <PostForm key={round} start={round ? undefined : start} onCancel={() => setOpen(false)}
            onDone={() => { setOpen(false); setUsed(false); setRound(r => r + 1) }} />
        </div>
      )}
    </section>
  )
}
