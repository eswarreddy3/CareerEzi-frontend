import { CheckCircle2 } from "lucide-react"
import { RichText } from "@/components/rich-text"
import { imageSrc, type Passage, type StudentQuestion } from "@/lib/exams"
import { cn } from "@/lib/utils"

/** Text with simple formatting, and its picture. Used for questions and passages. */
export function QuestionText({ text, image }: { text: string | null; image: string | null }) {
  return (
    <div className="space-y-3 text-foreground">
      {text && <RichText text={text} />}
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageSrc(image)} alt="Picture for this question" className="max-h-96 max-w-full rounded-lg border border-border bg-white" />
      )}
    </div>
  )
}

export function PassageBox({ passage }: { passage: Passage }) {
  return (
    <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm">
      <QuestionText text={passage.passage} image={passage.image_url} />
    </div>
  )
}

/** A question's options as the student picks them. The up and down keys move the choice, as in any radio group. */
export function OptionList({ options, selected, onSelect, disabled }: {
  options: StudentQuestion["options"]
  selected: number | null | undefined
  onSelect: (option: number) => void
  disabled?: boolean
}) {
  const chosen = options.findIndex((o) => o.id === selected)
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
    e.preventDefault()
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")]
    const from = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const to = (from + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length
    buttons[to]?.focus()
    onSelect(options[to].id)
  }
  return (
    <div role="radiogroup" aria-label="Options" className="space-y-3" onKeyDown={disabled ? undefined : move}>
      {options.map((o, n) => {
        const on = n === chosen
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => onSelect(o.id)}
            tabIndex={on || (chosen < 0 && n === 0) ? 0 : -1}
            className={cn("group flex w-full items-center gap-3.5 rounded-xl border-2 px-4 py-3.5 text-left text-[15px] text-foreground transition-all duration-150",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card enabled:active:scale-[0.99] motion-reduce:transform-none",
              on ? "border-primary bg-primary/10" : "border-border bg-background enabled:hover:border-primary/50 enabled:hover:bg-primary/5")}>
            <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors",
              on ? "border-primary bg-primary text-primary-foreground" : "border-border text-soft-foreground group-enabled:group-hover:border-primary/50 group-enabled:group-hover:text-primary")}>
              {String.fromCharCode(65 + n)}
            </span>
            <span className="min-w-0 flex-1 break-words">{o.text}</span>
            {on && <CheckCircle2 aria-hidden className="h-5 w-5 shrink-0 text-primary animate-in zoom-in-50 duration-200 motion-reduce:animate-none" />}
          </button>
        )
      })}
    </div>
  )
}
