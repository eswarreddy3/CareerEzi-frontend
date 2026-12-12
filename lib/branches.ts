"use client"

// A college's branches come from its students (backend app/services/branches.py):
// there is no fixed platform list. Every admin form reads them from here.
import { useCallback, useEffect, useState } from "react"
import api from "@/lib/api"

export interface BranchInfo {
  name: string
  students: number
}

/** Same spelling rule as the backend's clean_branch — used to compare and to preview. */
export function cleanBranch(value: string | null | undefined): string {
  return (value ?? "")
    .toUpperCase()
    .replace(/\./g, "")
    .replace(/\s*([&/+-])\s*/g, "$1")
    .split(/\s+/).filter(Boolean).join(" ")
}

const cache = new Map<string, Promise<BranchInfo[]>>()

/**
 * College admins / HODs: their own college (pass nothing).
 * Super admin: `collegeId`, or every college's branches together when it is null (global jobs).
 */
export function fetchBranches(collegeId?: number | null, fresh = false): Promise<BranchInfo[]> {
  const key = collegeId == null ? "all" : String(collegeId)
  if (fresh || !cache.has(key)) {
    const p = api
      .get("/branches", { params: collegeId == null ? {} : { college_id: collegeId } })
      .then((r) => (r.data.branches ?? []) as BranchInfo[])
    p.catch(() => cache.delete(key))
    cache.set(key, p)
  }
  return cache.get(key)!
}

/** Forget cached lists — after an upload, a new student or a rename adds/changes branches. */
export function invalidateBranches() {
  cache.clear()
}

export function useBranches(collegeId?: number | null, enabled = true) {
  const [branches, setBranches] = useState<BranchInfo[]>([])
  const [loading, setLoading] = useState(enabled)

  const load = useCallback((fresh = false) => {
    if (!enabled) { setBranches([]); setLoading(false); return }
    setLoading(true)
    fetchBranches(collegeId, fresh)
      .then(setBranches)
      .catch(() => setBranches([]))
      .finally(() => setLoading(false))
  }, [collegeId, enabled])

  useEffect(() => { load() }, [load])

  return { branches, names: branches.map((b) => b.name), loading, reload: () => load(true) }
}

/** Keep a value that is saved but not in the list (old spelling) selectable. */
export function withCurrent(list: string[], current?: string | null): string[] {
  return current && !list.includes(current) ? [current, ...list] : list
}

/** Rename a branch, or merge it into another by naming an existing one. Super admin only. */
export async function renameBranch(collegeId: number, from: string, to: string, dryRun = false) {
  const res = await api.post("/branches/rename", { college_id: collegeId, from, to, dry_run: dryRun })
  if (!dryRun) invalidateBranches()
  return res.data as { from: string; to: string; students: number; branch_admins: number; drives: number; jobs: number; access: "moved" | "dropped" | null }
}
