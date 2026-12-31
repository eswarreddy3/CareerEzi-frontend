"use client"

import { useState, type FormEvent } from "react"
import { Link2, Loader2 } from "lucide-react"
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

function Site({ site, example, hint, postExample, page, setPage, posts, setPosts }: {
  site: string; example: string; hint: string; postExample: string
  page: string; setPage: (v: string) => void; posts: string[]; setPosts: (v: string[]) => void
}) {
  const id = site.toLowerCase()
  return (
    <fieldset className="space-y-3 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-semibold text-foreground">{site}</legend>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-page`}>Page link</Label>
        <Input id={`${id}-page`} value={page} onChange={e => setPage(e.target.value)} placeholder={example} />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-foreground">Posts to show (up to 3)</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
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
          <DialogDescription>Shown beside the College Feed to everyone at {name}.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <Site
            site="LinkedIn" example="linkedin.com/school/your-college" postExample="linkedin.com/posts/…"
            hint="On the post, open the ··· menu and choose Copy link to post. The post must be public."
            page={linkedin} setPage={setLinkedin} posts={linkedinPosts} setPosts={setLinkedinPosts}
          />
          <Site
            site="Instagram" example="instagram.com/your_college" postExample="instagram.com/p/… or /reel/…"
            hint="Open a post or reel and copy its link. The account must be public."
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
          <p className="text-sm text-muted-foreground">Show your college&apos;s pages and posts here to all students.</p>
          <Button size="sm" onClick={() => setOpen(true)}><Link2 className="h-4 w-4" /> Add social links</Button>
        </section>
      )}
      {open && <SocialLinksDialog name={college.name} links={college} save={save} onClose={() => setOpen(false)} />}
    </>
  )
}
