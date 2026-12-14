"use client"

/**
 * Keeps the camera and microphone ON during an exam that asks for it.
 *
 * Nothing is recorded, sent or analysed: the picture is only the student's own
 * small preview, and the sound goes nowhere. The exam notes only whether each
 * device was on, and when it stopped.
 */

import { useCallback, useEffect, useRef, useState } from "react"

export type Device = "camera" | "mic"

// Outside React, so the devices turned on before the exam stay on in the exam room
const tracks: Partial<Record<Device, MediaStreamTrack>> = {}
const isOn = (d: Device) => tracks[d]?.readyState === "live"

export function closeExamMedia() {
  for (const d of ["camera", "mic"] as Device[]) {
    tracks[d]?.stop()
    delete tracks[d]
  }
}

function keep(stream: MediaStream) {
  for (const t of stream.getTracks()) {
    const d: Device = t.kind === "video" ? "camera" : "mic"
    tracks[d]?.stop()
    tracks[d] = t
  }
}

export function useExamMedia(wanted: Device[], onStopped?: (d: Device) => void) {
  const [on, setOn] = useState<Record<Device, boolean>>({ camera: isOn("camera"), mic: isOn("mic") })
  const [asking, setAsking] = useState(false)
  const [refused, setRefused] = useState(false)
  const stopped = useRef(onStopped)
  useEffect(() => { stopped.current = onStopped })

  const refresh = useCallback(() => setOn({ camera: isOn("camera"), mic: isOn("mic") }), [])

  /** Ask the browser for whatever is wanted and not on yet. */
  const ask = useCallback(async (): Promise<Record<Device, boolean>> => {
    const missing = wanted.filter((d) => !isOn(d))
    if (missing.length) {
      setAsking(true)
      const get = (devices: Device[]) => navigator.mediaDevices
        .getUserMedia({ video: devices.includes("camera") ? { facingMode: "user", width: 320, height: 240 } : false, audio: devices.includes("mic") })
        .then(keep)
      try {
        await get(missing)
      } catch {
        // One of two may be missing: try them one by one
        if (missing.length > 1) for (const d of missing) await get([d]).catch(() => {})
      }
      setAsking(false)
      setRefused(wanted.some((d) => !isOn(d)))
    }
    refresh()
    return { camera: isOn("camera"), mic: isOn("mic") }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted.join(), refresh])

  // "ended" fires when it is unplugged or the permission is taken away, not when we stop it
  useEffect(() => {
    const undo = wanted.filter(isOn).map((d) => {
      const track = tracks[d]!
      const ended = () => { refresh(); stopped.current?.(d) }
      track.addEventListener("ended", ended)
      return () => track.removeEventListener("ended", ended)
    })
    return () => undo.forEach((f) => f())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, wanted.join(), refresh])

  /** Put the student's own picture in a <video>. */
  const preview = useCallback((el: HTMLVideoElement | null) => {
    if (el && on.camera && tracks.camera) el.srcObject = new MediaStream([tracks.camera])
  }, [on.camera])

  return { on, ask, asking, refused, preview }
}
