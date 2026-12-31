import { youtubeId } from "@/lib/youtube"

/** YouTube player for a lesson; nothing when the lesson has no valid video link. */
export function LessonVideo({ url, title }: { url?: string | null; title: string }) {
  const id = youtubeId(url)
  if (!id) return null
  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
      <iframe
        key={id}
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`}
        title={`Video: ${title}`}
        className="h-full w-full"
        loading="lazy"
        // YouTube refuses to play (error 153) when it is not told which site embeds it
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  )
}
