const HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"]

/** Video id of a link to one YouTube video, else null. Same rules as the backend (app/utils/youtube.py). */
export function youtubeId(value?: string | null): string | null {
  const text = value?.trim()
  if (!text) return null
  let url: URL
  try {
    url = new URL(text.includes("://") ? text : `https://${text}`)
  } catch {
    return null
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null
  const path = url.pathname.split("/").filter(Boolean)
  let id: string | null = null
  if (url.hostname === "youtu.be" || url.hostname === "www.youtu.be") id = path[0] ?? null
  else if (HOSTS.includes(url.hostname)) {
    if (path.length === 1 && path[0] === "watch") id = url.searchParams.get("v")
    else if (path.length === 2 && ["embed", "shorts", "live"].includes(path[0])) id = path[1]
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
}
