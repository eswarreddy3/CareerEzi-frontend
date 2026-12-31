"use client"

import { useState, type FormEvent } from "react"
import { ChevronDown, CircleHelp, Link2, Loader2 } from "lucide-react"
import { toast } from "sonner"
import type { CollegeInfo } from "@/components/feed/socials"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import api from "@/lib/api"
import { failed } from "@/lib/feed"
import { getQueryClient, pageKey } from "@/lib/page-data"

export type SocialLinks = Pick<CollegeInfo, "linkedin_url" | "linkedin_post_embeds" | "instagram_url" | "instagram_post_embeds">

export const socialLinks = (c: SocialLinks): SocialLinks => ({
  linkedin_url: c.linkedin_url, linkedin_post_embeds: c.linkedin_post_embeds ?? [],
  instagram_url: c.instagram_url, instagram_post_embeds: c.instagram_post_embeds ?? [],
})

const three = (posts?: string[]) => [0, 1, 2].map(i => posts?.[i] ?? "")

interface Guide { page: string[]; post: string[]; note: string }

const GUIDES: Record<"LinkedIn" | "Instagram", Guide> = {
  LinkedIn: {
    page: [
      "Open linkedin.com and search for your college.",
      "Open its page. The top of the page shows the college's name and logo.",
      "Copy the address from the top of the browser and paste it in Page link.",
    ],
    post: [
      "On the college's page, open Posts and find the post you want to show.",
      "Click the ··· at the top right of the post.",
      "Choose Copy link to post, then paste it in one of the three boxes.",
    ],
    note: "Only posts that anyone can see will show here, not posts for connections or a group.",
  },
  Instagram: {
    page: [
      "On a computer: open instagram.com, open your college's profile and copy the address from the top of the browser.",
      "On a phone: open the profile in the Instagram app, tap Share profile, then Copy link.",
      "Paste it in Page link.",
    ],
    post: [
      "Open the post or reel you want to show.",
      "On a computer: click the ··· and choose Copy link. On a phone: tap the share icon (paper plane) and choose Copy link.",
      "Paste it in one of the three boxes.",
    ],
    note: "The account must be public. If it is private, open Instagram's settings, then Account privacy, and turn off Private account.",
  },
}

function Steps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div>
      <p className="font-medium text-foreground">{title}</p>
      <ol className="mt-1 list-decimal space-y-1 pl-5">{steps.map(s => <li key={s}>{s}</li>)}</ol>
    </div>
  )
}

function Site({ site, example, postExample, page, setPage, posts, setPosts }: {
  site: keyof typeof GUIDES; example: string; postExample: string
  page: string; setPage: (v: string) => void; posts: string[]; setPosts: (v: string[]) => void
}) {
  const id = site.toLowerCase()
  const guide = GUIDES[site]
  return (
    <fieldset className="space-y-3 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-semibold text-foreground">{site}</legend>
      <details className="group rounded-lg bg-secondary/60 text-sm text-muted-foreground">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 font-medium text-foreground [&::-webkit-details-marker]:hidden">
          <CircleHelp className="h-4 w-4 text-primary" /> How to get the {site} links
          <ChevronDown className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-3 px-3 pb-3">
          <Steps title="Page link" steps={guide.page} />
          <Steps title="Post links" steps={guide.post} />
          <p>{guide.note}</p>
        </div>
      </details>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-page`}>Page link</Label>
        <Input id={`${id}-page`} value={page} onChange={e => setPage(e.target.value)} placeholder={example} />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-foreground">Posts to show (up to 3)</p>
        {posts.map((post, i) => (
          <Input
            key={i} aria-label={`${site} post ${i + 1}`} value={post} placeholder={postExample}
            onChange={e => setPosts(posts.map((p, at) => (at === i ? e.target.value : p)))}
          />
        ))}
      </div>
    </fieldset>
  )
}

/** Mount it to open it. `save` sends the links; the server checks them and says which one is wrong. */
export function SocialLinksDialog({ name, links, save, onClose }: {
  name: string; links: SocialLinks; save: (links: SocialLinks) => Promise<void>; onClose: () => void
}) {
  const [linkedin, setLinkedin] = useState(links.linkedin_url ?? "")
  const [linkedinPosts, setLinkedinPosts] = useState(three(links.linkedin_post_embeds))
  const [instagram, setInstagram] = useState(links.instagram_url ?? "")
  const [instagramPosts, setInstagramPosts] = useState(three(links.instagram_post_embeds))
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await save({
        linkedin_url: linkedin.trim() || null, linkedin_post_embeds: linkedinPosts.filter(p => p.trim()),
        instagram_url: instagram.trim() || null, instagram_post_embeds: instagramPosts.filter(p => p.trim()),
      })
      toast.success("Social links saved")
      onClose()
    } catch (err) { failed(err, "Couldn't save the links") }
    finally { setSaving(false) }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !saving) onClose() }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Social links</DialogTitle>
          <DialogDescription>Shown beside the College Feed to everyone at {name}. You only paste links: no login or password is needed.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <Site
            site="LinkedIn" example="linkedin.com/school/your-college" postExample="linkedin.com/posts/…"
            page={linkedin} setPage={setLinkedin} posts={linkedinPosts} setPosts={setLinkedinPosts}
          />
          <Site
            site="Instagram" example="instagram.com/your_college" postExample="instagram.com/p/… or /reel/…"
            page={instagram} setPage={setInstagram} posts={instagramPosts} setPosts={setInstagramPosts}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin" />} Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** The college admin's button on the feed. */
export function EditSocials({ college }: { college: CollegeInfo }) {
  const [open, setOpen] = useState(false)
  const any = college.linkedin_url || college.instagram_url || college.linkedin_post_embeds?.length || college.instagram_post_embeds?.length

  const save = async (links: SocialLinks) => {
    const { data } = await api.patch<SocialLinks>("/admin/college-social", links)
    getQueryClient().setQueryData<CollegeInfo>(pageKey("college-info"), old => old && { ...old, ...socialLinks(data) })
  }

  return (
    <>
      {any ? (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Link2 className="h-4 w-4" /> Edit social links</Button>
      ) : (
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-sm font-semibold text-foreground">College on LinkedIn and Instagram</h2>
          <p className="text-sm text-muted-foreground">Show your college&apos;s pages and up to 3 posts from each here to all students. Paste the links; the form shows how to get them.</p>
          <Button size="sm" onClick={() => setOpen(true)}><Link2 className="h-4 w-4" /> Add social links</Button>
        </section>
      )}
      {open && <SocialLinksDialog name={college.name} links={college} save={save} onClose={() => setOpen(false)} />}
    </>
  )
}
