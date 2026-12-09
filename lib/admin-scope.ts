"use client"

import { useAuthStore } from "@/store/authStore"

/**
 * Pages shared by college admins and branch admins (HODs) — placements, analytics.
 * `base` is the route prefix to link to; API calls stay under /admin, where the
 * backend limits a branch admin to their own branch.
 */
export function useAdminScope() {
  const user = useAuthStore((s) => s.user)
  const isBranchAdmin = user?.role === "branch_admin"
  return {
    isBranchAdmin,
    branch: isBranchAdmin ? (user?.branch ?? null) : null,
    base: isBranchAdmin ? "/branch-admin" : "/admin",
  } as const
}
