import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { API, type PublicResume } from "@/lib/public-profile"
import { PublicResumeView } from "@/components/public-resume-view"

// The finalized resume a student shares from their portfolio. 404 unless they
// chose to share it (backend final_resume.public_copy strips email/phone unless
// they opted in).
export const dynamic = "force-dynamic"

async function getResume(username: string): Promise<PublicResume | null> {
  try {
    const res = await fetch(`${API}/public/profile/${encodeURIComponent(username)}/resume`, { cache: "no-store" })
    if (!res.ok) return null
    return (await res.json()) as PublicResume
  } catch {
    return null
  }
}

export async function generateMetadata(
  { params }: { params: Promise<{ username: string }> }
): Promise<Metadata> {
  const { username } = await params
  const r = await getResume(username)
  if (!r) return { title: "Resume not found · CareerEzi" }
  return {
    title: `${r.name} — Resume · CareerEzi`,
    description: `${r.name}'s resume on CareerEzi.`,
    // A resume is a document to share by link, not a page for search engines.
    robots: { index: false, follow: false },
  }
}

export default async function PublicResumePage(
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params
  const r = await getResume(username)
  if (!r) notFound()
  return <PublicResumeView r={r} />
}
