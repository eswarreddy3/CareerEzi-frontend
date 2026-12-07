"use client"

// Keeps the server's rendered copy of every builder resume current while the
// student edits (lib/resume-copies.ts), a few seconds after edits settle. Silent:
// a failed sync just tries again on the next change.

import { useEffect, useRef } from "react"
import type { CareerProfile } from "@/lib/career-profile"
import { fetchCopyKeys, pushResumeCopies, type ResumeAccount } from "@/lib/resume-copies"
import type { ResumeDoc } from "@/lib/resume"

const SYNC_DELAY_MS = 3000

export function useResumeCopies(resumes: ResumeDoc[] | undefined, profile: CareerProfile | null, account: ResumeAccount) {
  /** content_key the server has per resume; null until read */
  const serverKeys = useRef<Record<string, string> | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fetchCopyKeys().then((k) => { serverKeys.current = k }, () => { serverKeys.current = {} })
  }, [])

  useEffect(() => {
    if (!resumes?.length || !profile) return
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const known = serverKeys.current
      if (!known) return                                  // not read yet: the next change syncs
      pushResumeCopies(resumes, profile, account, known)
        .then((k) => { serverKeys.current = k })
        .catch(() => { /* try again on the next change */ })
    }, SYNC_DELAY_MS)
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [resumes, profile, account])
}
