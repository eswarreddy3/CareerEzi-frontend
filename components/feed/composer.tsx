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
import { MAX_LENGTH, failed, isAdminRole, savePost, type FeedPost } from "@/lib/feed"
import { useAuthStore } from "@/store/authStore"

/** Write a post or blog, or change `post`. */
export function PostForm({ post, onDone, onCancel }: { post?: FeedPost; onDone: () => void; onCancel: () => void }) {
  const role = useAuthStore(s => s.user?.role)
  const [type, setType] = useState<"post" | "blog">(post?.type ?? "post")
  const [title, setTitle] = useState(post?.title ?? "")
  const [content, setContent] = useState(post?.content ?? "")
  const [tags, setTags] = useState(post?.tags.join(", ") ?? "")
  const [email, setEmail] = useState(false)
  const [saving, setSaving] = useState<"publish" | "draft" | null>(null)

  const blog = type === "blog"
  const live = post?.is_published ?? false          // already published: this only saves the changes
  const limit = MAX_LENGTH[type]
  const tooLong = content.trim().length > limit
  const ready = !!content.trim() && !tooLong && (!blog || !!title.trim()) && !saving

  const save = async (publish: boolean) => {
    setSaving(publish ? "publish" : "draft")
    try {
      const points = await savePost({
        type, title: title.trim(), content: content.trim(), tags: tags.split(",").map(t => t.trim()).filter(Boolean),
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
        <div role="group" aria-label="Kind" className="inline-flex rounded-lg bg-secondary p-1">
          {(["post", "blog"] as const).map(t => (
            <button
              key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}
              className={cn("rounded-md px-3 py-1 text-sm font-medium transition-colors",
                type === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              {t === "post" ? "Post" : "Blog"}
            </button>
          ))}
        </div>
      )}
      {blog && (
        <Input value={title} onChange={e => setTitle(e.target.value)} maxLength={255} placeholder="Title of the blog" aria-label="Title"
          className="h-11 font-serif text-lg font-semibold" />
      )}
      <Textarea
        autoFocus value={content} onChange={e => setContent(e.target.value)} rows={blog ? 10 : 4}
        placeholder={blog ? "Write your blog" : "Share something with your college"} aria-label={blog ? "Blog text" : "Post text"}
        className="max-h-[50vh] text-base md:text-sm"
      />
      {content.length > limit * 0.9 && (
        <p className={cn("text-right text-xs", tooLong ? "text-danger" : "text-muted-foreground")}>
          {content.trim().length.toLocaleString("en-IN")} of {limit.toLocaleString("en-IN")} characters
        </p>
      )}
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
export function Composer() {
  const user = useAuthStore(s => s.user)
  const [open, setOpen] = useState(false)
  const [round, setRound] = useState(0)        // a new one after publishing: empty again
  const [used, setUsed] = useState(false)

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
          <PostForm key={round} onCancel={() => setOpen(false)}
            onDone={() => { setOpen(false); setUsed(false); setRound(r => r + 1) }} />
        </div>
      )}
    </section>
  )
}
