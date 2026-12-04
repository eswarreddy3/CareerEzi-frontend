"use client"

/**
 * Camera feedback, computed ON THE DEVICE.
 *
 * Interviewers notice whether you are in frame, looking at the screen and lit
 * well enough to be seen. This hook samples the self-view twice a second with
 * MediaPipe's face landmarker (WebAssembly, in the browser) and keeps only
 * running COUNTS — no frame, image or landmark ever leaves the device or is
 * stored. The room sends the final percentages with the answers so the report
 * can show an "On camera" card; the model never sees them.
 *
 * The library code (WASM) and the face model are downloaded from public CDNs
 * the first time (jsDelivr, Google storage) — nothing is uploaded to them.
 * Any failure (old browser, blocked CDN, no camera) just turns the feature off.
 */

import { useCallback, useEffect, useRef, useState } from "react"

import type { Presence } from "@/lib/ai"

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm"
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
const SAMPLE_MS = 500
const HINT_STREAK = 4          // ~2 s of the same problem before a hint shows

export type PresenceHint = "no_face" | "look" | "center" | "dark" | "many" | null

const HINT_TEXT: Record<Exclude<PresenceHint, null>, string> = {
  no_face: "We can't see you — move back into the frame",
  look: "Look towards the screen — it reads as eye contact",
  center: "Centre yourself in the frame",
  dark: "Your face is in shadow — face a light or window",
  many: "Someone else is in frame",
}
export const presenceHintText = (h: PresenceHint) => (h ? HINT_TEXT[h] : "")

interface Counts {
  samples: number; face: number; looking: number; centered: number; dark: number; many: number
}

export function useCameraPresence(videoRef: React.RefObject<HTMLVideoElement | null>, enabled: boolean) {
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [hint, setHint] = useState<PresenceHint>(null)
  const landmarker = useRef<any>(null)
  const counts = useRef<Counts>({ samples: 0, face: 0, looking: 0, centered: 0, dark: 0, many: 0 })
  const streak = useRef<{ h: PresenceHint; n: number }>({ h: null, n: 0 })
  const canvas = useRef<HTMLCanvasElement | null>(null)

  // Load once, lazily — only when the camera is actually on.
  useEffect(() => {
    if (!enabled || landmarker.current || failed) return
    let cancelled = false
    ;(async () => {
      try {
        const vision = await import("@mediapipe/tasks-vision")
        const files = await vision.FilesetResolver.forVisionTasks(WASM_URL)
        const make = (delegate: "GPU" | "CPU") => vision.FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO", numFaces: 2,
        })
        let lm
        try { lm = await make("GPU") } catch { lm = await make("CPU") }
        if (cancelled) { lm.close?.(); return }
        landmarker.current = lm
        setReady(true)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()
    return () => { cancelled = true }
  }, [enabled, failed])

  useEffect(() => () => { landmarker.current?.close?.(); landmarker.current = null }, [])

  // Sample.
  useEffect(() => {
    if (!enabled || !ready) { setHint(null); return }
    const id = setInterval(() => {
      const video = videoRef.current
      const lm = landmarker.current
      if (!video || !lm || video.readyState < 2 || !video.videoWidth) return
      let res
      try { res = lm.detectForVideo(video, performance.now()) } catch { return }
      const faces: { x: number; y: number }[][] = res?.faceLandmarks ?? []
      const c = counts.current
      c.samples += 1

      let problem: PresenceHint = null
      const dark = isDark(video, canvas)
      if (dark) c.dark += 1
      if (faces.length >= 2) c.many += 1
      if (!faces.length) {
        problem = "no_face"
      } else {
        c.face += 1
        const f = faces[0]
        const nose = f[1], le = f[33], re = f[263], chin = f[152]
        const mid = { x: (le.x + re.x) / 2, y: (le.y + re.y) / 2 }
        const eyeDist = Math.hypot(re.x - le.x, re.y - le.y) || 1
        const yaw = (nose.x - mid.x) / eyeDist                       // ~0 facing the camera
        const pitch = (nose.y - mid.y) / ((chin.y - mid.y) || 1)     // ~0.35–0.6 level
        const looking = Math.abs(yaw) < 0.22 && pitch > 0.25 && pitch < 0.68
        const centered = nose.x > 0.28 && nose.x < 0.72 && nose.y > 0.22 && nose.y < 0.78
        if (looking) c.looking += 1
        if (centered) c.centered += 1
        problem = faces.length >= 2 ? "many" : dark ? "dark" : !centered ? "center" : !looking ? "look" : null
      }
      // Only show a hint once the same problem has lasted a couple of seconds.
      if (problem === streak.current.h) streak.current.n += 1
      else streak.current = { h: problem, n: 1 }
      setHint(streak.current.n >= HINT_STREAK ? problem : null)
    }, SAMPLE_MS)
    return () => clearInterval(id)
  }, [enabled, ready, videoRef])

  /** Session totals so far, or null if nothing was measured. */
  const summary = useCallback((tabSwitches = 0): Presence | null => {
    const c = counts.current
    if (c.samples < 10) return null
    const pct = (n: number) => Math.round((100 * n) / c.samples)
    const face = c.face || 1
    return {
      seconds: Math.round((c.samples * SAMPLE_MS) / 1000),
      face_pct: pct(c.face),
      // Of the time a face was visible:
      looking_pct: Math.round((100 * c.looking) / face),
      centered_pct: Math.round((100 * c.centered) / face),
      low_light_pct: pct(c.dark),
      multi_face_pct: pct(c.many),
      tab_switches: tabSwitches,
    }
  }, [])

  return { ready, failed, hint, summary }
}

/** Average brightness of a tiny downscaled frame. */
function isDark(video: HTMLVideoElement, ref: React.MutableRefObject<HTMLCanvasElement | null>): boolean {
  try {
    if (!ref.current) { ref.current = document.createElement("canvas"); ref.current.width = 32; ref.current.height = 18 }
    const ctx = ref.current.getContext("2d", { willReadFrequently: true })
    if (!ctx) return false
    ctx.drawImage(video, 0, 0, 32, 18)
    const d = ctx.getImageData(0, 0, 32, 18).data
    let sum = 0
    for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    return sum / (d.length / 4) < 55
  } catch { return false }
}
