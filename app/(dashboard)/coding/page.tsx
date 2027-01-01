"use client"

import { useMemo } from "react"
import { Code2, BookOpen } from "lucide-react"

import { AdminHero } from "@/components/admin-stat-card"
import { ProblemFilters, ProblemList, useProblemFilter } from "@/components/coding/problem-list"
import { StartCard } from "@/components/coding/start-card"
import { TopicCard } from "@/components/coding/topic-card"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchTopics, inOrder, nextUp, type CodingTopic } from "@/lib/coding-topics"
import { usePageData } from "@/lib/page-data"

const NONE: CodingTopic[] = []

export default function CodingPage() {
  const { data = NONE, loading } = usePageData<CodingTopic[]>(["coding-topics"], fetchTopics, { error: "Failed to load coding topics" })

  // Topics without problems have nothing to show yet
  const topics = useMemo(() => inOrder(data.filter((t) => t.total_problems > 0)), [data])
  const problems = useMemo(() => topics.flatMap((t) => t.problems.map((p) => ({ ...p, topic: t.slug, topicName: t.name }))), [topics])
  const next = useMemo(() => nextUp(topics), [topics])
  const filter = useProblemFilter(problems)
  const solved = topics.reduce((n, t) => n + t.solved_count, 0)
  const total = topics.reduce((n, t) => n + t.total_problems, 0)

  return (
    <div className="space-y-6">
      <AdminHero
        icon={Code2}
        title="Coding Practice"
        subtitle="Topic by topic, from the basics to the hard ones"
        right={total > 0 ? (
          <span className="rounded-xl border border-white/25 bg-white/15 px-3 py-1.5 text-sm font-semibold tabular-nums text-white">
            {solved} of {total} solved
          </span>
        ) : undefined}
      />

      {loading ? (
        <>
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-[32rem] w-full rounded-xl" />
        </>
      ) : topics.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20">
          <BookOpen className="h-12 w-12 text-muted-foreground/25" />
          <p className="text-sm text-muted-foreground">No coding topics available yet</p>
        </div>
      ) : (
        <>
          {next && <StartCard topics={topics} next={next} />}
          {problems.length > 0 && <ProblemFilters filter={filter} placeholder="Search all problems" />}
          {filter.active ? (
            <ProblemList filter={filter} />
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {topics.map((t, i) => <TopicCard key={t.slug} topic={t} i={i} current={t.slug === next?.topic.slug} />)}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
