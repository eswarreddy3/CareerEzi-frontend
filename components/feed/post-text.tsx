import { Fragment } from "react"

/** What a person wrote: their line breaks stay, web addresses can be clicked. */
export function PostText({ text, className }: { text: string; className?: string }) {
  return (
    <p className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${className ?? ""}`}>
      {text.split(/(https?:\/\/[^\s<>"']+)/g).map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>
        const url = part.replace(/[.,;:!?)\]}]+$/, "")      // the full stop after an address is not part of it
        return (
          <Fragment key={i}>
            <a href={url} target="_blank" rel="noopener noreferrer nofollow ugc" className="text-primary hover:underline">{url}</a>
            {part.slice(url.length)}
          </Fragment>
        )
      })}
    </p>
  )
}

/** The beginning of a long text, or null when it is short enough to show whole. */
export function shorten(text: string, chars = 400, lines = 8): string | null {
  const first = text.split("\n").slice(0, lines).join("\n")
  if (first.length <= chars) return first.length < text.length ? first.trimEnd() + "…" : null
  if (text.length < chars * 1.25 && first.length === text.length) return null      // not worth a click
  const cut = first.slice(0, chars)
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), chars - 40)).trimEnd() + "…"
}
