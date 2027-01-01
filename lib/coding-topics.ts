import api from "@/lib/api"

/** The coding page's topics, in the order to learn them. The order is advice: nothing is locked. */

export type Difficulty = "Easy" | "Medium" | "Hard"
export const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard"]
export const DIFFICULTY_TEXT: Record<Difficulty, string> = { Easy: "text-success", Medium: "text-warning", Hard: "text-danger" }

export interface CodingProblem {
  id: number
  title: string
  slug: string
  difficulty: Difficulty
  tags: string[]
  points: number
  /** tried = submitted, never accepted */
  state: "solved" | "tried" | null
}

export interface CodingTopic {
  id: number
  name: string
  slug: string
  description: string | null
  total_problems: number
  solved_count: number
  /** Easiest first */
  problems: CodingProblem[]
  last_submitted_at: string | null
}

/** A backend from before `?problems=1` sends only the counts: the cards still work, without next problems and search. */
export const fetchTopics = () => api.get<(Omit<CodingTopic, "problems"> & { problems?: CodingProblem[] })[]>("/coding/modules", { params: { problems: 1 } })
  .then((r): CodingTopic[] => r.data.map((t) => ({ ...t, problems: t.problems ?? [] })))

/** In learning order. The drawings on the cards are in components/coding/topic-art.tsx. */
const ORDER = [
  "basics", "numbers", "searching", "patterns", "strings", "lists-arrays", "sets-dictionaries", "sorting",
  "two-pointers", "sliding-window", "prefix-sums", "matrix", "recursion", "stack-queue", "linked-list", "bit-manipulation", "greedy",
  "trees", "heaps", "graphs", "backtracking", "tries", "dp-dynamic-programing",
]

/** Each topic's own soft colour, the same on every page. Seven, so neighbours differ with one, two or three cards in a row. */
const COLOURS = ["--primary", "--topic-teal", "--topic-pink", "--topic-blue", "--streak", "--coding", "--topic-green"].map((c) => `var(${c})`)
export const topicColour = (slug: string) => COLOURS[Math.max(0, ORDER.indexOf(slug)) % COLOURS.length]

/** A topic that is not in the list (new, or renamed by the super admin) comes last. */
export function inOrder(topics: CodingTopic[]) {
  const place = (t: CodingTopic) => (ORDER.indexOf(t.slug) + 1 || ORDER.length + 1)
  return [...topics].sort((a, b) => place(a) - place(b))
}

export const easiestFirst = <T extends CodingProblem>(problems: T[]) =>
  [...problems].sort((a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty))

const unsolved = (t: CodingTopic) => t.problems.filter((p) => p.state !== "solved")

/** Where to go on: the topic worked on last, or the next one with something left. `topics` in learning order. */
export function nextUp(topics: CodingTopic[]): { topic: CodingTopic; problem: CodingProblem } | null {
  const last = topics.reduce((best, t, i) => (t.last_submitted_at && (best < 0 || t.last_submitted_at > topics[best].last_submitted_at!) ? i : best), -1)
  const from = Math.max(0, last)
  const topic = [...topics.slice(from), ...topics.slice(0, from)].find((t) => unsolved(t).length)
  if (!topic) return null
  return { topic, problem: unsolved(topic).find((p) => p.state === "tried") ?? unsolved(topic)[0] }
}

/** The next problems of a topic: tried ones first, then the easiest. */
export const upcoming = (topic: CodingTopic, count: number) =>
  unsolved(topic).sort((a, b) => Number(b.state === "tried") - Number(a.state === "tried")).slice(0, count)

/**
 * A random problem at the student's level: from the topics up to the current one, at the first
 * difficulty of which they have solved under 60% of the current topic.
 */
export function pickOne(topics: CodingTopic[], current: CodingTopic, not?: number) {
  const level = DIFFICULTIES.find((d) => {
    const all = current.problems.filter((p) => p.difficulty === d)
    return all.length && all.filter((p) => p.state === "solved").length / all.length < 0.6
  })
  const open = (list: CodingTopic[]) => list.flatMap((topic) => unsolved(topic).filter((p) => p.id !== not).map((problem) => ({ topic, problem })))
  const near = open(topics.slice(0, topics.indexOf(current) + 1))
  const pool = [near.filter((c) => c.problem.difficulty === level), near, open(topics)].find((list) => list.length)
  return pool ? pool[Math.floor(Math.random() * pool.length)] : null
}
