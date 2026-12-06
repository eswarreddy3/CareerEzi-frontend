"use client"

// "12 of 16 common fields ready": what the autofill extension can answer on a
// typical application, and where each gap is fixed (backend autofill.readiness).

import Link from "next/link"
import { CheckCircle2, CircleDashed } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import type { Readiness } from "@/lib/autofill"

const FIX: Record<Readiness["missing"][number]["fix"], { href: string; label: string }> = {
  resume: { href: "/resume", label: "Resume" },
  profile: { href: "/career-profile", label: "Career Profile" },
  answers: { href: "#answers", label: "Answers below" },
}

export function ReadinessCard({ readiness }: { readiness: Readiness }) {
  const { ready, total, missing } = readiness
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-semibold">{ready} of {total} common fields ready</p>
        {missing.length === 0 && <span className="flex items-center gap-1 text-sm text-success"><CheckCircle2 className="h-4 w-4" /> All set</span>}
      </div>
      <Progress value={(ready / total) * 100} aria-label="Autofill readiness" />
      {missing.length > 0 && (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {missing.map((m) => (
            <li key={m.label} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 text-soft-foreground"><CircleDashed className="h-3.5 w-3.5 text-warning" /> {m.label}</span>
              <Link href={FIX[m.fix].href} className="text-xs text-primary hover:underline">{FIX[m.fix].label}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
