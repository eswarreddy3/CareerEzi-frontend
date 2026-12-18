"use client"

/**
 * Keeps the camera and microphone ON during an exam that asks for it.
 *
 * Nothing is recorded or sent: the picture is only the student's own small preview,
 * and the sound never leaves the browser. Before the exam its loudness moves a bar
 * (`useMicLevel`), so the student sees that the microphone works. The exam notes only
 * whether each device was on, and when it stopped.
 */

import { useCallback, useEffect, useRef, useState } from "react"

export type Device = "camera" | "mic"

// Outside React, so the devices turned on before the exam stay on in the exam room
const tracks: Partial<Record<Device, MediaStreamTrack>> = {}
/** Still connected, but the browser says nothing comes from them: a privacy switch, or another app took them */
const silent = new Set<Device>()
const SILENT_MS = 3_000
const isOn = (d: Device) => tracks[d]?.readyState === "live" && !silent.has(d)

export function closeExamMedia() {
  for (const d of ["camera", "mic"] as Device[]) {
    tracks[d]?.stop()
    delete tracks[d]
    silent.delete(d)
  }
}

function keep(stream: MediaStream) {
  for (const t of stream.getTracks()) {
    const d: Device = t.kind === "video" ? "camera" : "mic"
    tracks[d]?.stop()
    tracks[d] = t
    silent.delete(d)
  }
}

export function useExamMedia(wanted: Device[], onStopped?: (d: Device) => void, onBack?: (d: Device) => void) {
  const [on, setOn] = useState<Record<Device, boolean>>({ camera: isOn("camera"), mic: isOn("mic") })
  const [asking, setAsking] = useState(false)
  const [refused, setRefused] = useState(false)
  const stopped = useRef(onStopped), back = useRef(onBack)
  useEffect(() => { stopped.current = onStopped; back.current = onBack })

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
    const undo = wanted.filter((d) => tracks[d]?.readyState === "live").map((d) => {
      const track = tracks[d]!
      let timer: ReturnType<typeof setTimeout> | undefined
      const ended = () => {
        clearTimeout(timer)
        const noted = silent.delete(d)
        refresh()
        if (!noted) stopped.current?.(d)
      }
      // Phones mute both while the page is in the background: that is leaving the tab, not stopping the camera
      const check = () => {
        if (!track.muted || silent.has(d) || tracks[d] !== track) return
        if (document.hidden) { timer = setTimeout(check, SILENT_MS); return }
        silent.add(d)
        refresh()
        stopped.current?.(d)
      }
      const muted = () => { clearTimeout(timer); timer = setTimeout(check, SILENT_MS) }
      const unmuted = () => {
        clearTimeout(timer)
        if (silent.delete(d)) { refresh(); back.current?.(d) }
      }
      track.addEventListener("ended", ended)
      track.addEventListener("mute", muted)
      track.addEventListener("unmute", unmuted)
      if (track.muted) muted()
      return () => {
        clearTimeout(timer)
        track.removeEventListener("ended", ended)
        track.removeEventListener("mute", muted)
        track.removeEventListener("unmute", unmuted)
      }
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

/** How loud the microphone is now, 0 to 1, and whether it has heard anything yet. Only for the check before the exam. */
export function useMicLevel(on: boolean) {
  const [level, setLevel] = useState(0)
  const [heard, setHeard] = useState(false)
  useEffect(() => {
    if (!on || !tracks.mic) return
    let sound: AudioContext
    try { sound = new AudioContext() } catch { return }          // no bar: the microphone itself is still on
    sound.resume().catch(() => {})
    const meter = sound.createAnalyser()
    meter.fftSize = 1024
    sound.createMediaStreamSource(new MediaStream([tracks.mic])).connect(meter)
    const wave = new Float32Array(meter.fftSize)
    const timer = setInterval(() => {
      meter.getFloatTimeDomainData(wave)
      const loud = Math.min(1, Math.sqrt(wave.reduce((sum, x) => sum + x * x, 0) / wave.length) * 6)
      setLevel(loud)
      if (loud > 0.12) setHeard(true)
    }, 100)
    return () => { clearInterval(timer); sound.close().catch(() => {}); setLevel(0); setHeard(false) }
  }, [on])
  return { level, heard }
}
