import axios from "axios"
import { toast } from "sonner"
import api, { announceMutation } from "@/lib/api"

/**
 * Run and Submit in coding practice and the Lab.
 *
 * The program runs in a background worker: the POST answers with a job id at once,
 * and the result is asked for until it is there. A POST that answers with the result
 * itself (an older backend) works too.
 */
type RunState = { status: "queued" | "running" | "done" | "error"; result?: any; error?: string }

const GIVE_UP_MS = 9 * 60_000        // the backend gives up earlier and says why
const SAY_QUEUED_MS = 8_000          // still waiting for its turn: tell the student
const MAX_MISSES = 6                 // checks in a row that may fail, e.g. while the internet drops

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The same shape as an API error, so callers read `err.response.data.error` for both. */
const failed = (error: string) => Object.assign(new Error(error), { response: { data: { error } } })

export async function runPractice(kind: "run" | "submit", body: Record<string, unknown>): Promise<any> {
  try {
    return await waitForResult(kind, body)
  } finally {
    // Points, streak and "solved" may have changed, also when the answer was lost on the way
    if (kind === "submit") announceMutation("post", "/coding/submit/result")
  }
}

async function waitForResult(kind: "run" | "submit", body: Record<string, unknown>): Promise<any> {
  const { data } = await api.post(`/coding/${kind}`, { ...body, background: true })
  if (!data?.job_id) return data

  const start = Date.now()
  let misses = 0
  let told = false
  for (let delay = 250; Date.now() - start < GIVE_UP_MS; delay = Math.min(delay * 1.4, 1500)) {
    await wait(delay)
    let now: RunState
    try {
      now = (await api.get<RunState>(`/coding/runs/${data.job_id}`)).data
      misses = 0
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined
      // No answer or a server hiccup: the program still runs, so ask again
      if ((status === undefined || status >= 500) && ++misses < MAX_MISSES) continue
      throw err
    }
    if (now.status === "queued" && !told && Date.now() - start > SAY_QUEUED_MS) {
      told = true
      toast.info("Many programs are running right now", { description: "Yours is in the queue and will start soon." })
    }
    if (now.status === "done") return now.result
    if (now.status === "error") throw failed(now.error || "Your code could not be run. Please try again.")
  }
  throw failed("This took too long. Please try again.")
}
