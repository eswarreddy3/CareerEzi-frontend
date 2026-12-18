import { Layers } from "lucide-react"
import { companyGradient, companyLetter, companyLogoSrc } from "@/lib/company-logos"
import type { PaperGroup } from "@/lib/exams"
import { cn } from "@/lib/utils"

/** The logo of the group's company, or a plain sign when it has none. */
export function GroupLogo({ group, className }: { group: PaperGroup; className?: string }) {
  const box = cn("flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg", className)
  const src = group.company && companyLogoSrc(group.company)
  if (src) return <span className={cn(box, "border border-border bg-white p-1")}><img src={src} alt="" className="h-full w-full object-contain" /></span>
  if (group.company) {
    return <span aria-hidden className={cn(box, "bg-gradient-to-br text-lg font-bold text-white", companyGradient(group.company))}>{companyLetter({ ...group.company, name: group.name })}</span>
  }
  return <span aria-hidden className={cn(box, "bg-primary/10 text-primary")}><Layers className="h-5 w-5" /></span>
}
