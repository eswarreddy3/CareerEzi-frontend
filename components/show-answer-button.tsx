import { Lightbulb } from "lucide-react"
import { SHOW_ANSWER_AFTER } from "@/lib/practice"

/** Offered on a practice question after a few wrong tries, so nobody stays stuck without the explanation. */
export function ShowAnswerButton({ wrongTries, onShow }: { wrongTries: number; onShow: () => void }) {
  if (wrongTries < SHOW_ANSWER_AFTER) return null
  return (
    <button
      type="button"
      onClick={onShow}
      className="flex items-center gap-1 rounded-lg border border-warning/30 px-2 py-1 text-xs text-warning transition-colors hover:bg-warning/10"
    >
      <Lightbulb className="h-3 w-3" /> Show answer
    </button>
  )
}
