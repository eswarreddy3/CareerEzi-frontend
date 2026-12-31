import type { InfiniteData } from "@tanstack/react-query"
import { toast } from "sonner"
import api from "@/lib/api"
import { getQueryClient, pageKey } from "@/lib/page-data"
import { useAuthStore } from "@/store/authStore"

/** College feed: types, API calls, and the copies of posts kept on this device. */

export interface FeedAuthor {
  id: number; name: string; role: string; branch: string | null
  passout_year: number | null; avatar: string | null; points: number
}

// The same list as REACTIONS in the backend's services/feed.py
export const REACTIONS = [
  { id: "like",       emoji: "👍", label: "Like" },
  { id: "love",       emoji: "❤️", label: "Love" },
  { id: "celebrate",  emoji: "🎉", label: "Celebrate" },
  { id: "insightful", emoji: "💡", label: "Insightful" },
  { id: "support",    emoji: "🤝", label: "Support" },
] as const
export type ReactionId = (typeof REACTIONS)[number]["id"]

export const REPORT_REASONS = [
  "Spam or a scam", "Harassment or bullying", "Hate speech", "Sexual content", "False information", "Something else",
] as const

// Limits of the server
export const MAX_LENGTH = { post: 5000, question: 5000, blog: 15000, interview: 15000, comment: 2000 }
export const MAX_PHOTOS = 4

export type PostType = "post" | "question" | "interview" | "blog"
export interface FeedPhoto { url: string; width: number; height: number }

export const INTERVIEW_RESULTS = { selected: "Selected", rejected: "Not selected", waiting: "Waiting for the result" } as const
export const INTERVIEW_LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard" } as const
export interface FeedInterview {
  company: string; role: string; result: keyof typeof INTERVIEW_RESULTS; level: keyof typeof INTERVIEW_LEVELS; rounds: number | null
  /** When Company Prep has this company */
  slug: string | null
}

export interface FeedPost {
  id: number; type: PostType; title: string | null; content: string
  photos: FeedPhoto[]
  /** Of an interview experience */
  interview: FeedInterview | null
  /** The author of a question chose an answer */
  answered: boolean
  cover_image_url: string | null; reading_time: number; is_published: boolean; tags: string[]
  like_count: number; reactions: Partial<Record<ReactionId, number>>; my_reaction: ReactionId | null; liked_by_me: boolean
  comment_count: number
  /** Set while the post is pinned */
  pinned_until: string | null
  can_edit: boolean; can_delete: boolean; can_pin: boolean
  author: FeedAuthor; created_at: string; updated_at: string
  /** Only when one post is loaded: the reader blocked its author */
  author_blocked?: boolean
}

export interface FeedComment {
  id: number; post_id: number; parent_id: number | null; content: string
  like_count: number; liked_by_me: boolean; can_delete: boolean
  is_answer: boolean
  replies: FeedComment[]; author: FeedAuthor; created_at: string
}

export interface FeedPart { pinned: FeedPost[]; posts: FeedPost[]; next: number | null }
export interface FeedTopic { tag: string; count: number }
export type ReportKind = "post" | "comment" | "person"
export interface FeedReport {
  kind: ReportKind; id: number; post_id: number | null; text: string; photos: FeedPhoto[]; author: FeedAuthor
  /** The student may not post any more */
  muted: boolean
  /** For the super admin */
  college: string | null
  count: number; reasons: Record<string, number>; reported_at: string
}
export type FeedTab = "all" | PostType | "mine" | "drafts"

export const isAdminRole = (role?: string) => role === "college_admin" || role === "branch_admin"

export function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return "Just now"
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`
  const date = new Date(iso)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) })
}

/** The server's reason when it gave one */
export function failed(error: unknown, fallback: string) {
  const reason = (error as { response?: { data?: { error?: string } } })?.response?.data?.error
  toast.error(reason ?? fallback)
}

// ── Reading ───────────────────────────────────────────────────────────────────

export async function loadFeed(tab: FeedTab, topic: string, open: boolean, after: number): Promise<FeedPart> {
  const params: Record<string, string | number> = { after }
  if (tab !== "all" && tab !== "mine" && tab !== "drafts") params.type = tab
  if (open && tab === "question") params.open = 1
  if (tab === "mine") params.mine = 1
  if (tab === "drafts") params.draft = "true"
  if (topic) params.topic = topic
  return (await api.get<FeedPart>("/feed/posts", { params })).data
}

// ── Kept copies ───────────────────────────────────────────────────────────────
// A post can be in several lists (All, My posts, a topic) and on its own page.

/** Change a post everywhere it is kept; null takes it away. */
export function changePost(id: number, change: Partial<FeedPost> | null) {
  const client = getQueryClient()
  const apply = (posts: FeedPost[]) =>
    change ? posts.map(p => (p.id === id ? { ...p, ...change } : p)) : posts.filter(p => p.id !== id)
  client.setQueriesData<InfiniteData<FeedPart>>({ queryKey: pageKey("feed") }, data => data && {
    ...data,
    pages: data.pages.map(part => ({ ...part, pinned: apply(part.pinned), posts: apply(part.posts) })),
  })
  if (change) client.setQueryData<FeedPost>(pageKey("feed-post", id), post => post && { ...post, ...change })
}

/** Load the lists again: a post was added or moved. */
export function reloadFeed() {
  const client = getQueryClient()
  client.invalidateQueries({ queryKey: pageKey("feed") })
  client.invalidateQueries({ queryKey: pageKey("feed-topics") })
}

// ── Changing ──────────────────────────────────────────────────────────────────

export interface PostFields {
  type: PostType; title: string; content: string; tags: string[]
  photos: string[]; interview?: Omit<FeedInterview, "slug" | "result" | "level"> & { result: string; level: string }
  is_published: boolean; notify_students: boolean
}

/** Made small here first: a phone photo of 5 MB takes long on a slow connection. The server checks it again. */
export async function uploadPhoto(file: File): Promise<FeedPhoto> {
  const form = new FormData()
  form.append("file", await smaller(file), "photo.jpg")
  return (await api.post<FeedPhoto>("/feed/photos", form)).data
}

async function smaller(file: File, side = 1600): Promise<Blob> {
  try {
    const picture = await createImageBitmap(file)
    const scale = Math.min(1, side / Math.max(picture.width, picture.height))
    if (scale === 1 && file.size < 500_000) return file
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(picture.width * scale)
    canvas.height = Math.round(picture.height * scale)
    const draw = canvas.getContext("2d")!
    draw.fillStyle = "white"
    draw.fillRect(0, 0, canvas.width, canvas.height)
    draw.drawImage(picture, 0, 0, canvas.width, canvas.height)
    picture.close()
    return (await new Promise<Blob | null>(done => canvas.toBlob(done, "image/jpeg", 0.88))) ?? file
  } catch { return file }       // the server says what is wrong with it
}

/** Choose the comment that answered your question, or take that back with null. */
export async function chooseAnswer(postId: number, commentId: number | null) {
  await api.post(`/feed/posts/${postId}/answer`, { comment_id: commentId })
  changePost(postId, { answered: commentId !== null })
}

/** Create a post, or change `post`. Returns the points it earned. */
export async function savePost(fields: PostFields, post?: FeedPost): Promise<number> {
  const { type, ...rest } = fields
  const { points_earned, ...saved } = (post
    ? await api.patch<FeedPost & { points_earned: number }>(`/feed/posts/${post.id}`, rest)
    : await api.post<FeedPost & { points_earned: number }>("/feed/posts", { type, ...rest })).data
  const { user, updateUser } = useAuthStore.getState()
  if (user && points_earned) updateUser({ points: user.points + points_earned })
  if (post && post.is_published === saved.is_published) changePost(post.id, saved)
  else reloadFeed()
  return points_earned
}

export async function deletePost(post: FeedPost) {
  const { data } = await api.delete<{ total_points: number | null }>(`/feed/posts/${post.id}`)
  if (data.total_points != null) useAuthStore.getState().updateUser({ points: data.total_points })
  changePost(post.id, null)
  getQueryClient().invalidateQueries({ queryKey: pageKey("feed-topics") })
}

export async function pinPost(post: FeedPost, days: number) {
  await api.post(`/feed/posts/${post.id}/pin`, { days })
  reloadFeed()
  getQueryClient().invalidateQueries({ queryKey: pageKey("feed-post", post.id) })
}

/** Shown at once, corrected with the server's counts, put back when it fails. */
export async function react(post: FeedPost, reaction: ReactionId | null) {
  const reactions = { ...post.reactions }
  if (post.my_reaction) reactions[post.my_reaction] = Math.max(0, (reactions[post.my_reaction] ?? 1) - 1)
  if (reaction) reactions[reaction] = (reactions[reaction] ?? 0) + 1
  changePost(post.id, {
    reactions, my_reaction: reaction, liked_by_me: !!reaction,
    like_count: post.like_count - (post.my_reaction ? 1 : 0) + (reaction ? 1 : 0),
  })
  try {
    const { data } = await api.post(`/feed/posts/${post.id}/like`, { reaction })
    changePost(post.id, { reactions: data.reactions, my_reaction: data.reaction, liked_by_me: data.liked, like_count: data.like_count })
  } catch (e) {
    const { reactions, my_reaction, liked_by_me, like_count } = post
    changePost(post.id, { reactions, my_reaction, liked_by_me, like_count })
    failed(e, "Couldn't save your reaction")
  }
}

/** Hide a student's posts and comments from yourself, or show them again. */
export async function setBlocked(person: { id: number; name: string }, blocked: boolean) {
  try {
    await (blocked ? api.post(`/feed/users/${person.id}/block`) : api.delete(`/feed/users/${person.id}/block`))
    const client = getQueryClient()
    for (const key of ["feed", "feed-post", "feed-comments", "feed-blocks"]) client.invalidateQueries({ queryKey: pageKey(key) })
    toast.success(blocked ? `You won't see ${person.name}'s posts and comments` : `${person.name} is unblocked`)
  } catch (e) { failed(e, "Couldn't save it") }
}

export async function copyLink(postId: number) {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}/feed/post/${postId}`)
    toast.success("Link copied")
  } catch { toast.error("Couldn't copy the link") }
}
