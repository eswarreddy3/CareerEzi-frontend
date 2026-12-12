import { NextResponse, type NextRequest } from "next/server"
import { getLessonContent } from "@/content"

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
const PRIVATE = { "Cache-Control": "private, no-store" }

/**
 * Lesson text of one course, keyed by lesson order.
 *
 * The text lives in content/courses/*.ts and must only leave the server through
 * here: the backend decides, with the student's own token, whether their college
 * has the course. Its refusal (401/403/404) is passed on unchanged, so the axios
 * client refreshes an expired token exactly as it does for backend calls.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params
  const authorization = request.headers.get("authorization")
  if (!authorization) {
    return NextResponse.json({ error: "Missing or invalid authorization header" }, { status: 401, headers: PRIVATE })
  }

  try {
    const res = await fetch(`${API}/learn/courses/${encodeURIComponent(courseId)}`, {
      headers: { Authorization: authorization },
      cache: "no-store",
    })
    const data = await res.json()
    if (!res.ok) return NextResponse.json(data, { status: res.status, headers: PRIVATE })

    const lessons: Record<number, string> = {}
    for (const { order } of data.lessons as { order: number }[]) {
      const text = getLessonContent(courseId, order)
      if (text) lessons[order] = text
    }
    return NextResponse.json({ lessons }, { headers: PRIVATE })
  } catch {
    return NextResponse.json({ error: "Could not check course access" }, { status: 502, headers: PRIVATE })
  }
}
