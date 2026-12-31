"use client"

import { useState } from "react"
import { ExternalLink, Globe } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import api from "@/lib/api"
import { usePageData } from "@/lib/page-data"

// ── Social panel types & helpers ──────────────────────────────────────────────
export interface CollegeInfo {
  id: number; name: string; location: string | null
  linkedin_url: string | null; linkedin_post_embeds: string[]
  instagram_url: string | null; instagram_post_embeds: string[]
  logo_url?: string | null
}
export interface IgPost {
  shortcode: string; url: string; thumbnail: string
  caption: string; likes: number; is_video: boolean; timestamp: number
}
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"

function igProxy(src: string) {
  return `${API_URL}/student/ig-image?url=${encodeURIComponent(src)}`
}
function fmtNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

// ── Instagram tile ────────────────────────────────────────────────────────────
function IgTile({ post }: { post: IgPost }) {
  const [broken, setBroken] = useState(false)
  return (
    <a href={post.url} target="_blank" rel="noopener noreferrer"
      className="relative aspect-square overflow-hidden group block bg-secondary/20 rounded-sm">
      {!broken ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={igProxy(post.thumbnail)} alt={post.caption || "Post"}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
            onError={() => setBroken(true)} />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-colors duration-200 flex flex-col items-center justify-center gap-1 p-2">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity text-center">
              {post.is_video && <div className="text-white text-lg mb-1">▶</div>}
              {post.likes > 0 && <span className="text-white text-xs font-bold drop-shadow">❤ {fmtNum(post.likes)}</span>}
              {post.caption && <p className="text-white text-[10px] leading-tight mt-1 line-clamp-2 drop-shadow">{post.caption}</p>}
            </div>
          </div>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-2"
          style={{ background: "linear-gradient(135deg,rgba(240,148,51,0.18),rgba(188,24,136,0.18))" }}>
          <span className="text-xl mb-1">{post.is_video ? "▶" : "🖼"}</span>
          {post.likes > 0 && <span className="text-[10px] font-bold text-foreground/60">❤ {fmtNum(post.likes)}</span>}
        </div>
      )}
    </a>
  )
}

function toIgEmbedUrl(url: string): string {
  const code = url.match(/instagram\.com\/(?:p|reels?|tv)\/([A-Za-z0-9_-]+)/)?.[1]
  return code ? `https://www.instagram.com/p/${code}/embed/` : url
}

// ── Instagram panel ───────────────────────────────────────────────────────────
function InstagramPanel({
  collegeInfo, igPosts, loading, height,
}: { collegeInfo: CollegeInfo; igPosts: IgPost[]; loading: boolean; height: number }) {
  const profileUrl = collegeInfo.instagram_url
  const embeds = collegeInfo.instagram_post_embeds ?? []
  return (
    <div className="flex flex-col rounded-xl overflow-hidden border border-border bg-card" style={{ height }}>
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-[#E1306C]/15"
        style={{ background: "linear-gradient(90deg,rgba(240,148,51,0.12),rgba(188,24,136,0.12))" }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl flex items-center justify-center shadow"
            style={{ background: "linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)" }}>
            <span className="text-white text-xs font-bold leading-none">◉</span>
          </div>
          <span className="text-sm font-bold" style={{ color: "#E1306C" }}>Instagram</span>
          {collegeInfo.name && (
            <span className="hidden text-[11px] text-muted-foreground sm:inline">· {collegeInfo.name}</span>
          )}
        </div>
        {profileUrl && <a href={profileUrl} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full text-white hover:opacity-80 transition-opacity"
          style={{ background: "linear-gradient(135deg,#f09433,#dc2743,#bc1888)" }}>
          Follow <ExternalLink className="h-3 w-3" />
        </a>}
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="grid grid-cols-3 gap-0.5 p-0.5">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="aspect-square bg-secondary/40 animate-pulse rounded-sm" />
            ))}
          </div>
        ) : embeds.length > 0 ? (
          <>
            <div className="flex flex-col gap-2 p-2">
              {embeds.map((url, i) => (
                <iframe key={i} src={toIgEmbedUrl(url)} className="w-full rounded-xl border-0"
                  style={{ minHeight: 480 }} title={`Instagram post ${i + 1}`} loading="lazy" allowFullScreen />
              ))}
            </div>
            {profileUrl && <a href={profileUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 py-3 text-xs font-semibold border-t border-[#E1306C]/15 hover:bg-[#E1306C]/8 transition-colors"
              style={{ color: "#E1306C" }}>
              View all on Instagram <ExternalLink className="h-3 w-3" />
            </a>}
          </>
        ) : igPosts.length > 0 ? (
          <>
            <div className="grid grid-cols-3 gap-0.5 p-0.5">
              {igPosts.map(p => <IgTile key={p.shortcode} post={p} />)}
            </div>
            <a href={profileUrl ?? undefined} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 py-3 text-xs font-semibold border-t border-[#E1306C]/15 hover:bg-[#E1306C]/8 transition-colors"
              style={{ color: "#E1306C" }}>
              View all on Instagram <ExternalLink className="h-3 w-3" />
            </a>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-3 p-6">
            <div className="text-4xl">📷</div>
            <p className="text-xs text-muted-foreground text-center">See the latest posts on Instagram.</p>
            <a href={profileUrl ?? undefined} target="_blank" rel="noopener noreferrer"
              className="text-xs font-semibold px-4 py-2 rounded-full text-white"
              style={{ background: "linear-gradient(135deg,#f09433,#dc2743,#bc1888)" }}>
              Open on Instagram
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

// ── LinkedIn panel ────────────────────────────────────────────────────────────
function LinkedInPanel({ collegeInfo, height }: { collegeInfo: CollegeInfo; height: number }) {
  const embeds = collegeInfo.linkedin_post_embeds ?? []
  return (
    <div className="flex flex-col rounded-xl overflow-hidden border border-border bg-card" style={{ height }}>
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-[#0A66C2]/15 bg-[#0A66C2]/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#0A66C2] flex items-center justify-center shadow">
            <span className="text-white text-xs font-extrabold leading-none">in</span>
          </div>
          <span className="text-sm font-bold text-[#0A66C2]">LinkedIn</span>
        </div>
        {collegeInfo.linkedin_url && (
          <a href={collegeInfo.linkedin_url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] border border-[#0A66C2]/40 px-3 py-1.5 rounded-full hover:bg-[#0A66C2]/15 transition-colors">
            View Profile <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      <div className="flex-1 overflow-y-auto">
        {embeds.length > 0 ? (
          <div className="flex flex-col gap-0 divide-y divide-[#0A66C2]/10">
            {embeds.map((src, i) => (
              <div key={i} className="flex-shrink-0">
                <div className="flex items-center gap-2 px-3 py-2 bg-[#0A66C2]/6">
                  <span className="text-[10px] font-semibold text-[#0A66C2]/70">Post #{i + 1}</span>
                </div>
                <iframe src={src} className="w-full border-0 block" style={{ height: 460 }}
                  allowFullScreen title={`LinkedIn post ${i + 1}`} />
              </div>
            ))}
          </div>
        ) : collegeInfo.linkedin_url ? (
          <div className="flex flex-col items-center justify-center h-full gap-4 p-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#0A66C2] flex items-center justify-center shadow-lg">
              <span className="text-white text-2xl font-extrabold">in</span>
            </div>
            <div>
              <p className="text-sm font-bold text-foreground mb-1">LinkedIn Profile</p>
              <p className="text-xs text-muted-foreground">See the latest updates on LinkedIn.</p>
            </div>
            <a href={collegeInfo.linkedin_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm font-semibold text-white bg-[#0A66C2] px-5 py-2.5 rounded-full hover:bg-[#0A66C2]/90 transition-colors">
              Open LinkedIn <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-xs text-muted-foreground">No LinkedIn content configured.</p>
          </div>
        )}
      </div>
    </div>
  )
}

/** The college's Instagram and LinkedIn: beside the feed on a wide screen, behind a button on a phone. */
export function CollegeSocials({ college, wide }: { college?: CollegeInfo; wide: boolean }) {
  const [open, setOpen] = useState(false)
  const instagram = !!college?.instagram_url || !!college?.instagram_post_embeds?.length
  const linkedin = !!college?.linkedin_url || !!college?.linkedin_post_embeds?.length
  if (!college || (!instagram && !linkedin)) return null

  const panels = <Panels college={college} instagram={instagram} linkedin={linkedin} />
  if (wide) return panels
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-left text-sm font-medium text-foreground">
        <Globe className="h-4 w-4 text-primary" />
        College on {[instagram && "Instagram", linkedin && "LinkedIn"].filter(Boolean).join(" and ")}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{college.name}</DialogTitle></DialogHeader>
          {panels}
        </DialogContent>
      </Dialog>
    </>
  )
}

function Panels({ college, instagram, linkedin }: { college: CollegeInfo; instagram: boolean; linkedin: boolean }) {
  // Instagram often refuses to give its posts, so the ones an admin chose are shown instead
  const load = !!college.instagram_url && !college.instagram_post_embeds?.length
  const { data, loading } = usePageData<IgPost[]>(
    ["college-instagram", load && college.instagram_url], async () => (load ? (await api.get("/student/college-social-posts")).data.instagram ?? [] : []),
    { ownUpdates: true })
  const both = instagram && linkedin
  return (
    <div className="min-w-0 space-y-4">
      {instagram && <InstagramPanel collegeInfo={college} igPosts={data ?? []} loading={loading} height={both ? 420 : 600} />}
      {linkedin && <LinkedInPanel collegeInfo={college} height={both ? 380 : 600} />}
    </div>
  )
}
