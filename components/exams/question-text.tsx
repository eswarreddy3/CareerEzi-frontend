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

/** A question's options as the student picks them. */
export function OptionList({ options, selected, onSelect, disabled }: {
  options: StudentQuestion["options"]
  selected: number | null | undefined
  onSelect: (option: number) => void
  disabled?: boolean
}) {
  return (
    <div role="radiogroup" aria-label="Options" className="space-y-2">
      {options.map((o, n) => (
        <button key={o.id} type="button" role="radio" aria-checked={selected === o.id} disabled={disabled} onClick={() => onSelect(o.id)}
          className={cn("flex w-full gap-3 rounded-lg border px-4 py-3 text-left text-sm text-foreground transition-colors",
            selected === o.id ? "border-primary bg-primary/10" : "border-border hover:bg-secondary/40")}>
          <span className="font-medium text-muted-foreground">{String.fromCharCode(65 + n)}</span>
          <span className="min-w-0 break-words">{o.text}</span>
        </button>
      ))}
    </div>
  )
}
