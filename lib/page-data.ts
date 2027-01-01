import { useEffect } from "react"
import { QueryClient, isServer, keepPreviousData, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { onApiMutation } from "@/lib/api"
import { useAuthStore } from "@/store/authStore"

/**
 * Data of student pages, kept in this tab's memory while the student moves around.
 *
 * Coming back to a page shows it at once. A copy older than FRESH_FOR is shown and
 * refreshed in the background. A browser refresh or a logout empties it.
 *
 * Nothing has to be cleared by hand: every successful write through `api` drops all
 * kept pages (see `afterWrite`), so points and progress are never shown from before
 * the student's own action. Only writes in HARMLESS leave them alone.
 *
 * Not for exam pages: those always ask the server.
 */
const FRESH_FOR = 60_000
const KEEP_FOR = 10 * 60_000

// Writes that change nothing a kept page shows. When unsure, leave it out.
const HARMLESS = [
  /^\/student\/heartbeat$/,
  /^\/student\/feedback$/,
  /^\/(coding|sql)\/run$/,
  /^\/coding\/submit$/,                                  // only queued: runPractice announces the result
  /^\/student\/resume\/(ats-check|ats-tailor|ats-suggest|pdf)$/,
  /^\/student\/resume\/final\/job-match(es)?$/,
  /^\/feed\/photos$/,
  /^\/notifications\/read$/,
  /^\/feed\/(posts|comments|users)\/\d+\/(like|report)$/,
]

let writes = 0

function afterWrite(client: QueryClient, url: string) {
  const path = url.replace(/^https?:\/\/[^/]+/, "").replace(/^\/api(?=\/)/, "").split("?")[0]
  if (HARMLESS.some((re) => re.test(path))) return
  writes++
  client.removeQueries({ type: "inactive" })
  // The page on screen: ask again, or (`ownUpdates`) only remember that the copy is old
  client.invalidateQueries({ type: "active", refetchType: "none" })
  client.refetchQueries({ type: "active", predicate: (q) => !q.meta?.ownUpdates })
}

let browserClient: QueryClient | null = null

export function getQueryClient(): QueryClient {
  if (!isServer && browserClient) return browserClient
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: FRESH_FOR,
        gcTime: KEEP_FOR,
        retry: false,
        networkMode: "always",          // offline: fail and say so, don't wait silently
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  })
  if (isServer) return client
  browserClient = client

  onApiMutation((_method, url) => afterWrite(client, url))
  useAuthStore.subscribe((now, before) => {
    if (now.user?.id !== before.user?.id) client.clear()
  })
  // Someone else signed in from another tab
  window.addEventListener("storage", (e) => {
    if (e.key !== "careerezi-auth") return
    try {
      const id = e.newValue ? JSON.parse(e.newValue)?.state?.user?.id : null
      if (id !== useAuthStore.getState().user?.id) client.clear()
    } catch { client.clear() }
  })
  return client
}

/** The full key of a page's data, for setQueryData */
export const pageKey = (...key: unknown[]) => [useAuthStore.getState().user?.id, ...key]

interface Options {
  /** Shown as a toast when there is nothing to show */
  error?: string
  /** While a new key loads, keep showing the data of the last one (`switching` is true) */
  previous?: boolean
  /** The page changes its own copy after a write (setQueryData), so don't load it again */
  ownUpdates?: boolean
}

/**
 * `load` gets `{ signal }`. Reading it means: stop the request when the page is left. Only for
 * requests that are replaced often (filters); the others finish and are kept for the next visit.
 *
 * Every key starts with the student's id, so one student can never get another's data.
 */
export function usePageData<T>(key: unknown[], load: (context: { readonly signal: AbortSignal }) => Promise<T>, options: Options = {}) {
  const uid = useAuthStore((s) => s.user?.id)
  const { data, isError, isPlaceholderData, errorUpdatedAt } = useQuery<T>({
    queryKey: [uid, ...key],
    enabled: uid != null,
    queryFn: async (context) => {
      const before = writes
      const result = await load(context)
      // Something was saved while this was loading: the answer may be from before it
      if (writes !== before) setTimeout(() => context.client.invalidateQueries({ queryKey: context.queryKey, exact: true }), 0)
      return result
    },
    placeholderData: options.previous ? keepPreviousData : undefined,
    meta: { ownUpdates: options.ownUpdates },
  })

  const failed = isError && data === undefined
  const message = options.error
  useEffect(() => { if (failed && message) toast.error(message) }, [failed, message, errorUpdatedAt])

  return { data, failed, loading: data === undefined && !failed, switching: isPlaceholderData }
}
