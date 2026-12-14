import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react"
import type { PaperDetail } from "@/lib/exams"

/** What is missing from a paper or exam. */
export function CheckList({ check }: { check: PaperDetail["check"] }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {check.errors.map((e) => (
        <li key={e} className="flex gap-2 text-foreground"><XCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-danger" />{e}</li>
      ))}
      {check.warnings.map((w) => (
        <li key={w} className="flex gap-2 text-foreground"><AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-warning" />{w}</li>
      ))}
      {!check.errors.length && (
        <li className="flex gap-2 text-foreground"><CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0 text-success" />Nothing is missing</li>
      )}
    </ul>
  )
}
