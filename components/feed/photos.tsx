"use client"

import { useRef, useState } from "react"
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { MAX_PHOTOS, failed, uploadPhoto, type FeedPhoto } from "@/lib/feed"
import { media } from "@/lib/public-profile"
import { cn } from "@/lib/utils"

/** Photos of a post: one in its own shape, more as tiles. A click shows them large. */
export function PhotoGrid({ photos, author }: { photos: FeedPhoto[]; author: string }) {
  const [at, setAt] = useState<number | null>(null)
  if (!photos.length) return null
  const one = photos.length === 1
  const step = (by: number) => setAt(i => (i === null ? i : (i + by + photos.length) % photos.length))
  return (
    <>
      <div className={cn("grid gap-1 overflow-hidden rounded-lg", !one && "grid-cols-2")}>
        {photos.map((p, i) => (
          <button key={p.url} type="button" onClick={() => setAt(i)} aria-label={`Open photo ${i + 1} of ${photos.length}`}
            className={cn("block overflow-hidden bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
              !one && "aspect-square", photos.length === 3 && i === 0 && "col-span-2 aspect-[2/1]")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={media(p.url)} alt={`Photo by ${author}`} width={p.width} height={p.height} loading="lazy"
              className={one ? "mx-auto h-auto max-h-[32rem] w-full object-contain" : "h-full w-full object-cover"} />
          </button>
        ))}
      </div>
      <Dialog open={at !== null} onOpenChange={o => !o && setAt(null)}>
        <DialogContent aria-describedby={undefined} className="max-w-[calc(100vw-1rem)] gap-2 p-2 pt-12 sm:max-w-5xl"
          onKeyDown={e => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1) }}>
          <DialogTitle className="absolute left-4 top-4 text-sm font-medium">
            Photo by {author}{!one && at !== null && `, ${at + 1} of ${photos.length}`}
          </DialogTitle>
          {at !== null && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media(photos[at].url)} alt={`Photo by ${author}`} className="mx-auto max-h-[80vh] max-w-full rounded-md object-contain" />
          )}
          {!one && (
            <div className="flex justify-center gap-2">
              <Button size="icon" variant="outline" onClick={() => step(-1)} aria-label="Photo before"><ChevronLeft className="h-4 w-4" /></Button>
              <Button size="icon" variant="outline" onClick={() => step(1)} aria-label="Next photo"><ChevronRight className="h-4 w-4" /></Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Add and remove photos while writing. `busy`: one is being sent, so the post can't be saved yet. */
export function PhotoField({ photos, onChange, busy, setBusy }: {
  photos: FeedPhoto[]; onChange: (change: (photos: FeedPhoto[]) => FeedPhoto[]) => void
  busy: boolean; setBusy: (busy: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const left = MAX_PHOTOS - photos.length

  const add = async (files: File[]) => {
    if (files.length > left) toast.error(`A post can have ${MAX_PHOTOS} photos`)
    setBusy(true)
    for (const file of files.slice(0, left)) {
      try {
        const photo = await uploadPhoto(file)
        onChange(all => [...all, photo])
      } catch (e) { failed(e, `Couldn't add ${file.name}. Choose a JPG, PNG or WebP photo`) }
    }
    setBusy(false)
  }

  return (
    <div className="space-y-2">
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {photos.map((p, i) => (
            <li key={p.url} className="relative h-20 w-20 overflow-hidden rounded-lg border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={media(p.url)} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => onChange(all => all.filter(x => x.url !== p.url))} aria-label={`Remove photo ${i + 1}`}
                className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-black">
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
        onChange={e => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) add(files) }} />
      {left > 0 && (
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {busy ? "Adding" : "Add photos"}
        </Button>
      )}
    </div>
  )
}
