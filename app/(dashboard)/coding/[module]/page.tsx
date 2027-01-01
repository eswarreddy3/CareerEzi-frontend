"use client"

import { use, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"

import { ProblemFilters, ProblemList, useProblemFilter } from "@/components/coding/problem-list"
import { TopicHeader } from "@/components/coding/topic-header"
import { Skeleton } from "@/components/ui/skeleton"
import api from "@/lib/api"
import { easiestFirst, nextUp, type CodingProblem, type CodingTopic } from "@/lib/coding-topics"
import { usePageData } from "@/lib/page-data"

interface Answer {
  module: Pick<CodingTopic, "id" | "name" | "slug" | "description" | "total_problems">
  /** `state` is missing from an older backend */
  problems: (Omit<CodingProblem, "state"> & { is_solved: boolean; state?: CodingProblem["state"] })[]
}

export default function TopicPage({ params }: { params: Promise<{ module: string }> }) {
  const { module: slug } = use(params)
  const router = useRouter()
  const { data, loading, failed } = usePageData<Answer>(
    ["coding", slug], () => api.get(`/coding/modules/${slug}/problems`).then((r) => r.data), { error: "Topic not found" })
  useEffect(() => { if (failed) router.push("/coding") }, [failed, router])

  const problems = useMemo(() => (data?.problems ?? []).map((p) => ({ ...p, topic: slug, state: p.state ?? (p.is_solved ? "solved" as const : null) })), [data, slug])
  const filter = useProblemFilter(problems)
  /** As the coding page has it */
  const topics = useMemo<CodingTopic[]>(() => (data ? [{
    ...data.module, problems: easiestFirst(problems), solved_count: problems.filter((p) => p.state === "solved").length,
    last_submitted_at: problems.some((p) => p.state) ? "before" : null,
  }] : []), [data, problems])

  if (loading || !data) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }
  return (
    <div className="space-y-5">
      <TopicHeader topic={topics[0]} next={nextUp(topics)?.problem} />
      <ProblemFilters filter={filter} placeholder="Search by title or tag" />
      <ProblemList filter={filter} />
    </div>
  )
}
