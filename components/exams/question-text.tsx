import { RichText } from "@/components/rich-text"
import { imageSrc, type Passage } from "@/lib/exams"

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
