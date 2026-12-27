"use client"

/**
 * The interview room — a video call with Saarthi (or a group discussion).
 *
 * Flow: device check → call → (closing) → report.
 *
 * /interview/new?d=<key> is a room with NO session yet: the setup page left the
 * choices in localStorage (openInterviewRoom). The session — and the day's
 * quota — is created only when the student presses Join after the camera/mic
 * check, so backing out of the check costs nothing. Join also takes the room
 * full screen (it needs that click). The URL then becomes /interview/<uid>.
 *
 * What makes it feel like a call rather than a form:
 *  - Hands-free turn-taking: the mic opens when Saarthi finishes speaking, and
 *    after ~3 s of silence a 2-second "sending" countdown starts — any sound
 *    cancels it. "Need a moment" pauses it for the turn; Submit always works.
 *  - A short spoken acknowledgement ("Okay.") while the next question loads.
 *  - "Repeat"; saying "can you repeat that?" gets it reworded by the server.
 *  - The close: "Do you have any questions for me?", answer, goodbye, report.
 *  - Leaving is guarded like a real call: Back / closing the tab / End ask
 *    first, and switching tabs or leaving full screen shows a caution.
 *  - Camera feedback (on-device, hooks/use-camera-presence.ts): gentle hints
 *    while it runs, an "On camera" card in the report.
 *
 * Group discussion (round_type group_discussion): three AI participants and a
 * moderator; each server step returns the next participant lines, which are
 * spoken in turn. The student speaks when the floor opens, or cuts in.
 *
 * Cost: the model only ever sees TEXT. Speech→text happens in the browser.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useParams, useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import {
  AlertTriangle, ArrowRight, Camera, Clock, Code2, Coffee, Hand, Loader2, Maximize, Maximize2,
  Mic, MicOff, Minimize2, PhoneOff, RotateCcw, Send, SkipForward, Timer, Users, Video, VideoOff,
  Volume2,
} from "lucide-react"
import { toast } from "sonner"

import { SaarthiOrb, type SaarthiMood } from "@/components/saarthi/orb"
import { SaarthiTile, CandidateTile } from "@/components/saarthi/saarthi-tile"
import { DeviceCheck, type DeviceResult } from "@/components/saarthi/device-check"
import { InterviewReportView } from "@/components/saarthi/interview-report"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useAuthStore } from "@/store/authStore"
import { presenceHintText, useCameraPresence } from "@/hooks/use-camera-presence"
import {
  answerInterview, clearInterviewDraft, endInterview, fetchInterview, fetchInterviewVoice,
  gdStep, readInterviewDraft, startInterview,
  type AnswerMeta, type GdLine, type GdState, type InterviewReport, type InterviewSession,
  type InterviewTask, type StartBody,
} from "@/lib/ai"
import {
  detectSpeechSupport, listen, playAudio, speak, stopSpeaking, warmVoices, type Listener,
} from "@/lib/speech"
import { cn } from "@/lib/utils"

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false })

type Phase = "loading" | "missing" | "check" | "joining" | "call" | "closing" | "report"

const SILENCE_MS = 3000          // quiet this long → the send countdown starts
const COUNTDOWN_MS = 2000        // …and sends after this, unless any sound comes
const LONG_PAUSE_MS = 2000       // a mid-answer gap this long counts as a long pause
const LOUD = 0.25                // mic meter level that counts as "still talking"
const FLOOR_MS = 5000            // GD: the floor stays open this long for the student
const ACK_TEXT = ["Okay.", "Alright.", "Mm-hmm, okay.", "Got it.", "Right.", "Okay, thank you.", "I see.", "Alright, thanks."]

const CODE_LANGS = [
  { id: "python", label: "Python" }, { id: "java", label: "Java" },
  { id: "cpp", label: "C++" }, { id: "c", label: "C" }, { id: "javascript", label: "JavaScript" },
]

// Group discussion participants: colour + browser-voice pitch (neural voices differ server-side).
const GD_META: Record<string, { tone: string; ring: string; pitch: number; rate: number }> = {
  p1: { tone: "bg-primary/15 text-primary", ring: "border-primary", pitch: 1.15, rate: 1.0 },
  p2: { tone: "bg-streak/15 text-streak", ring: "border-streak", pitch: 0.8, rate: 1.06 },
  p3: { tone: "bg-success/15 text-success", ring: "border-success", pitch: 1.0, rate: 0.95 },
  moderator: { tone: "bg-coding/15 text-coding", ring: "border-coding", pitch: 1.0, rate: 0.98 },
}

function textKey(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return String(h >>> 0)
}

const fmt = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.max(0, sec) % 60).padStart(2, "0")}`

export default function InterviewRoomPage() {
  const { uid } = useParams<{ uid: string }>()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const firstName = (user?.name ?? "You").split(" ")[0]

  const [sid, setSid] = useState(uid === "new" ? "" : uid)
  const [draftKey, setDraftKey] = useState<string | null>(null)
  const [draft, setDraftSetup] = useState<{ body: StartBody; summary: { title: string; minutes: number } } | null>(null)
  const [startError, setStartError] = useState<string | null>(null)

  const [phase, setPhase] = useState<Phase>("loading")
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [question, setQuestion] = useState("")
  const [task, setTask] = useState<InterviewTask>({})
  const [turn, setTurn] = useState(1)
  const [totalTurns, setTotalTurns] = useState(10)
  const [speakNonce, setSpeakNonce] = useState(0)
  const [draftText, setDraftText] = useState("")
  const [interim, setInterim] = useState("")
  const [code, setCode] = useState("")
  const [codeLang, setCodeLang] = useState("python")
  const [speaking, setSpeaking] = useState(false)
  const [thinking, setThinking] = useState(false)
  const [report, setReport] = useState<InterviewReport | null>(null)
  const [closing, setClosing] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const [handsFree, setHandsFree] = useState(true)
  const [holdAuto, setHoldAuto] = useState(false)
  const [sendIn, setSendIn] = useState<number | null>(null)
  const [prepLeft, setPrepLeft] = useState<number | null>(null)
  const [speakLeft, setSpeakLeft] = useState<number | null>(null)
  const [replays, setReplays] = useState(0)
  const [elapsed, setElapsed] = useState(0)

  // Group discussion
  const [gdLines, setGdLines] = useState<GdLine[]>([])
  const [gd, setGd] = useState<GdState | null>(null)
  const [activeSpeaker, setActiveSpeaker] = useState<string | null>(null)
  const [floorOpen, setFloorOpen] = useState(false)
  const [gdLeft, setGdLeft] = useState<number | null>(null)

  // Leaving / attention
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [endOpen, setEndOpen] = useState(false)
  const [tabSwitches, setTabSwitches] = useState(0)
  const [awayNotice, setAwayNotice] = useState(false)

  const [cameraOn, setCameraOn] = useState(false)
  const [camError, setCamError] = useState<string | null>(null)
  const [micOn, setMicOn] = useState(false)
  const [level, setLevel] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const [support] = useState(() => detectSpeechSupport())

  const listener = useRef<Listener | null>(null)
  const draining = useRef<Listener | null>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const camStream = useRef<MediaStream | null>(null)
  const meterStream = useRef<MediaStream | null>(null)
  const audioCtx = useRef<AudioContext | null>(null)
  const raf = useRef(0)

  // Refs read from timers (state in those closures would be stale).
  const liveRef = useRef("")
  const codeRef = useRef("")
  const submittingRef = useRef(false)
  const lastSound = useRef(0)
  const firstSpeech = useRef(0)
  const lastSpeech = useRef(0)
  const longPauses = useRef(0)
  const longestPause = useRef(0)
  const questionEnd = useRef(0)
  const neuralOk = useRef<boolean | null>(null)
  const sayToken = useRef(0)
  const cancelSay = useRef<() => void>(() => {})
  const ackIdx = useRef(Math.floor(Math.random() * ACK_TEXT.length))
  const tabRef = useRef(0)
  const floorDeadline = useRef(0)
  const gdSpeaking = useRef(false)
  const cutIn = useRef(false)            // GD: the student started while someone was talking

  const liveText = (draftText + (interim ? ` ${interim}` : "")).trim()
  useEffect(() => { liveRef.current = liveText }, [liveText])
  useEffect(() => { codeRef.current = code }, [code])
  useEffect(() => { tabRef.current = tabSwitches }, [tabSwitches])

  const isGD = session?.round_type === "group_discussion"
  const isComm = session?.round_type === "communication"
  const isQA = task.kind === "candidate_qa"
  const isCoding = !!task.coding
  const live = phase === "call" || phase === "closing"

  const presence = useCameraPresence(videoRef, cameraOn && phase === "call")
  const presenceSummary = presence.summary          // stable (useCallback in the hook)
  const presenceNow = useCallback(() => presenceSummary(tabRef.current), [presenceSummary])

  // ── Load ──────────────────────────────────────────────────────────────────
  const applySession = useCallback((s: InterviewSession) => {
    setSession(s); setTotalTurns(s.total_turns)
    if (s.status === "completed") { setReport(s.report); setPhase("report"); return false }
    if (s.round_type === "group_discussion") {
      const lines = (s.transcript ?? []).map((t: any) => ({
        turn: t.turn, speaker: t.speaker, name: t.name, text: t.text, interrupted: t.interrupted,
      })) as GdLine[]
      setGdLines(lines); setGd(s.gd ?? null)
      setGdLeft(s.gd?.seconds_left ?? null)
      return true
    }
    const pending = (s.transcript ?? []).find((t) => t.answer === null)
    if (pending) { setQuestion(pending.question); setTurn(pending.turn); setTask(pending) }
    return true
  }, [])

  useEffect(() => {
    warmVoices()
    if (uid === "new") {
      const key = new URLSearchParams(window.location.search).get("d") ?? ""
      const d = key ? readInterviewDraft(key) : null
      if (!d) { setPhase("missing"); return }
      setDraftKey(key); setDraftSetup(d); setPhase("check")
      return
    }
    fetchInterview(uid)
      .then((s) => { if (applySession(s)) setPhase("check") })
      .catch(() => { toast.error("Could not load this interview"); setPhase("missing") })
  }, [uid, applySession])

  // Call clock.
  useEffect(() => {
    if (!live || !session?.started_at) return
    const t0 = new Date(session.started_at).getTime()
    const id = setInterval(() => setElapsed(Math.max(0, Math.floor((Date.now() - t0) / 1000))), 1000)
    return () => clearInterval(id)
  }, [live, session?.started_at])

  // GD clock (server gives seconds left; count down locally between steps).
  useEffect(() => {
    if (!isGD || gdLeft === null || gd?.phase !== "discussion") return
    const id = setInterval(() => setGdLeft((s) => (s === null ? null : Math.max(0, s - 1))), 1000)
    return () => clearInterval(id)
  }, [isGD, gdLeft === null, gd?.phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Media ─────────────────────────────────────────────────────────────────
  const openCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
      })
      camStream.current = s
      setCameraOn(true); setCamError(null)
    } catch (e: any) {
      setCameraOn(false)
      setCamError(e?.name === "NotAllowedError" ? "Camera blocked" : "No camera")
    }
  }, [])

  const closeCamera = useCallback(() => {
    camStream.current?.getTracks().forEach((t) => t.stop())
    camStream.current = null
    setCameraOn(false)
  }, [])

  const startMeter = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      meterStream.current = s
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      audioCtx.current = ctx
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      ctx.createMediaStreamSource(s).connect(analyser)
      const buf = new Uint8Array(analyser.frequencyBinCount)
      const tick = () => {
        analyser.getByteTimeDomainData(buf)
        let p = 0
        for (let i = 0; i < buf.length; i++) p = Math.max(p, Math.abs(buf[i] - 128))
        const lvl = Math.min(1, p / 55)
        if (lvl > LOUD) lastSound.current = Date.now()
        setLevel(lvl)
        raf.current = requestAnimationFrame(tick)
      }
      tick()
    } catch { /* no mic — bars stay flat, typing still works */ }
  }, [])

  useEffect(() => {
    if (!cameraOn || !camStream.current || !videoRef.current) return
    videoRef.current.srcObject = camStream.current
    videoRef.current.play?.().catch(() => { /* muted autoplay, rarely blocked */ })
  }, [cameraOn, phase, isGD])

  useEffect(() => () => {
    cancelAnimationFrame(raf.current)
    camStream.current?.getTracks().forEach((t) => t.stop())
    meterStream.current?.getTracks().forEach((t) => t.stop())
    audioCtx.current?.close().catch(() => {})
    stopSpeaking(); listener.current?.abort()
  }, [])

  // ── Voice ─────────────────────────────────────────────────────────────────
  const say = useCallback(async (
    text: string,
    params: Parameters<typeof fetchInterviewVoice>[1] | null,
    onDone?: () => void,
    voice?: { pitch?: number; rate?: number },
  ) => {
    cancelSay.current(); stopSpeaking()
    const token = ++sayToken.current
    const finish = () => { if (token !== sayToken.current) return; setSpeaking(false); onDone?.() }
    setSpeaking(true)
    if (params && sid && neuralOk.current !== false) {
      const blob = await fetchInterviewVoice(sid, params)
      if (token !== sayToken.current) return
      if (blob) {
        neuralOk.current = true
        cancelSay.current = playAudio(blob, { onEnd: finish })
        return
      }
      if (neuralOk.current === null) neuralOk.current = false   // server has it off
    }
    if (!support.synthesis || !text) { finish(); return }
    cancelSay.current = speak(text, { onEnd: finish, pitch: voice?.pitch, rate: voice?.rate })
  }, [sid, support.synthesis])

  const silence = useCallback(() => {
    sayToken.current++; cancelSay.current(); stopSpeaking(); setSpeaking(false)
    gdSpeaking.current = false; setActiveSpeaker(null)
  }, [])

  // ── Mic ───────────────────────────────────────────────────────────────────
  const startListening = useCallback(() => {
    if (listener.current) return
    silence()
    if (!support.recognition) {
      toast.error("Speech recognition isn't available here — type instead.")
      return
    }
    let me: Listener | null = null
    const mine = () => !!me && (listener.current === me || draining.current === me)
    me = listen({
      onInterim: (t) => { if (mine()) setInterim(t) },
      onActivity: (at) => {
        if (!mine()) return
        if (!firstSpeech.current) firstSpeech.current = at
        else if (lastSpeech.current) {
          const gap = at - lastSpeech.current
          if (gap > LONG_PAUSE_MS) {
            longPauses.current += 1
            longestPause.current = Math.max(longestPause.current, gap)
          }
        }
        lastSpeech.current = at
        lastSound.current = at
      },
      onFinal: (t) => {
        if (mine() && t) setDraftText((d) => (d ? `${d} ${t}` : t))
        if (mine()) setInterim("")
        if (draining.current === me) draining.current = null
      },
      onError: (codeErr) => {
        if (!mine()) return
        listener.current = null
        setMicOn(false)
        toast.error(codeErr === "not-allowed" ? "Microphone blocked. Type instead."
          : codeErr === "audio-capture" ? "No microphone found. Type instead."
          : "Couldn't hear you. Type instead.")
      },
      onEnd: () => { if (listener.current === me) { listener.current = null; setMicOn(false) } },
    })
    if (!me) { toast.error("Couldn't start the microphone."); return }
    listener.current = me
    lastSound.current = Date.now()
    setMicOn(true)
  }, [silence, support.recognition])

  const stopListening = useCallback(() => {
    const l = listener.current
    if (!l) return
    draining.current = l
    listener.current = null
    l.stop()
    setMicOn(false)
  }, [])

  const dropListening = useCallback(() => {
    const l = listener.current ?? draining.current
    listener.current = null; draining.current = null
    l?.abort()
    setMicOn(false)
  }, [])

  const resetTiming = () => {
    firstSpeech.current = 0; lastSpeech.current = 0; longPauses.current = 0; longestPause.current = 0
  }

  // ── Join: full screen, then (for a new room) create the session ───────────
  async function onDevicesReady(_r: DeviceResult) {
    // Must run inside the Join click — browsers only allow full screen on a gesture.
    // The whole document, not a phase's wrapper div — that div is replaced when
    // the phase changes, and removing the full-screen element exits full screen.
    try { await document.documentElement.requestFullscreen?.(); setFullscreen(true) } catch { /* refused */ }
    setHandsFree(support.recognition)
    openCamera()
    startMeter()

    if (uid === "new" && draft) {
      setPhase("joining")
      try {
        const s = await startInterview(draft.body)
        if (draftKey) clearInterviewDraft(draftKey)
        // Swap the URL without navigating (a reload must resume THIS session).
        window.history.replaceState(null, "", `/interview/${s.session_uid}`)
        setSid(s.session_uid)
        applySession(s)
      } catch (e: any) {
        const st = e?.response?.status
        setStartError(st === 429 || st === 400 || st === 404
          ? e.response.data?.message ?? "Could not start the interview."
          : "Could not start the interview. Please try again.")
        setPhase("missing")
        return
      }
    }
    setPhase("call")
  }

  // ── Leaving guards ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!live) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", onBeforeUnload)
    // Back button: keep a guard entry on the stack and ask instead of leaving.
    window.history.pushState({ interviewGuard: true }, "")
    const onPop = () => {
      window.history.pushState({ interviewGuard: true }, "")
      setLeaveOpen(true)
    }
    window.addEventListener("popstate", onPop)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      window.removeEventListener("popstate", onPop)
    }
  }, [live])

  useEffect(() => {
    if (phase !== "call") return
    const onVis = () => {
      if (document.hidden) setTabSwitches((n) => n + 1)
      else setAwayNotice(true)
    }
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [phase])

  useEffect(() => {
    if (!awayNotice) return
    const id = setTimeout(() => setAwayNotice(false), 9000)
    return () => clearTimeout(id)
  }, [awayNotice])

  // ── Interview: after Saarthi finishes a line ──────────────────────────────
  const afterSpoken = useCallback(() => {
    questionEnd.current = Date.now()
    if (task.prep_seconds) { setPrepLeft(task.prep_seconds); return }
    if (handsFree && support.recognition && !task.coding) {
      startListening()
      if (task.speak_seconds) setSpeakLeft(task.speak_seconds)
    }
  }, [task, handsFree, support.recognition, startListening])

  useEffect(() => {
    if (phase !== "call" || isGD || !question || report) return
    const line = task.spoken ?? question
    say(line, { what: "question", turn, k: textKey(line) }, afterSpoken)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, turn, phase, speakNonce, isGD])

  // Prep countdown — communication "just a minute" and the GD's opening minute.
  useEffect(() => {
    if (prepLeft === null) return
    if (prepLeft <= 0) {
      setPrepLeft(null)
      questionEnd.current = Date.now()
      if (isGD) { gdAfterPrep(); return }
      if (support.recognition) startListening()
      if (task.speak_seconds) setSpeakLeft(task.speak_seconds)
      return
    }
    const id = setTimeout(() => setPrepLeft((p) => (p === null ? null : p - 1)), 1000)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prepLeft, task.speak_seconds, support.recognition, startListening, isGD])

  // ── Interview: submit ─────────────────────────────────────────────────────
  const submitAnswer = useCallback(async () => {
    const text = liveRef.current.trim()
    const codeNow = codeRef.current.trim()
    if ((!text && !codeNow) || submittingRef.current || !sid) return
    submittingRef.current = true
    dropListening()
    setSendIn(null); setSpeakLeft(null); setPrepLeft(null)

    const meta: AnswerMeta = {
      voice: !!firstSpeech.current,
      speaking_ms: firstSpeech.current && lastSpeech.current ? lastSpeech.current - firstSpeech.current : 0,
      long_pauses: longPauses.current,
      longest_pause_ms: longestPause.current,
      response_delay_ms: firstSpeech.current && questionEnd.current
        ? Math.max(0, firstSpeech.current - questionEnd.current) : 0,
    }
    if (!isComm) {
      const i = ackIdx.current++ % ACK_TEXT.length
      say(ACK_TEXT[i], { what: "ack", i })
    }

    setSubmitting(true); setThinking(true)
    try {
      const res = await answerInterview(sid, text || "(My answer is in the code editor.)", {
        code: codeNow || undefined, meta, presence: presenceNow(),
      })
      setDraftText(""); setInterim(""); resetTiming()
      if (res.done) {
        setReport(res.report ?? null)
        if (res.closing) {
          setClosing(res.closing)
          setPhase("closing")
          say(res.closing, { what: "closing" }, () => setTimeout(() => setPhase("report"), 900))
        } else {
          silence(); setPhase("report")
        }
      } else {
        if (!res.clarified) { setCode(""); setReplays(0) }
        setHoldAuto(false)
        setTask(res.task ?? {})
        setTurn(res.turn ?? turn + 1)
        setQuestion(res.question ?? "")
        setSpeakNonce((n) => n + 1)
      }
    } catch {
      toast.error("Couldn't send your answer. Try again.")
    } finally {
      submittingRef.current = false
      setSubmitting(false); setThinking(false)
    }
  }, [sid, turn, isComm, say, silence, dropListening, presenceNow])

  // ── Group discussion ──────────────────────────────────────────────────────
  const playLines = useCallback((lines: GdLine[], then: () => void) => {
    const queue = lines.filter((l) => l.speaker !== "you")
    gdSpeaking.current = true
    const next = (i: number) => {
      if (!gdSpeaking.current) return
      if (i >= queue.length) { gdSpeaking.current = false; setActiveSpeaker(null); then(); return }
      const l = queue[i]
      setActiveSpeaker(l.speaker)
      const m = GD_META[l.speaker] ?? GD_META.moderator
      say(l.text, { what: "question", turn: l.turn, k: textKey(l.text) },
          () => setTimeout(() => next(i + 1), 350), { pitch: m.pitch, rate: m.rate })
    }
    next(0)
  }, [say])

  const openFloor = useCallback(() => {
    setFloorOpen(true)
    floorDeadline.current = Date.now() + FLOOR_MS
    if (handsFree && support.recognition) startListening()
  }, [handsFree, support.recognition, startListening])

  const gdSend = useCallback(async (body: { text?: string; skip?: boolean; interrupted?: boolean }) => {
    if (submittingRef.current || !sid) return
    submittingRef.current = true
    dropListening(); setSendIn(null); setFloorOpen(false)
    setSubmitting(true); setThinking(!body.text)
    try {
      const res = await gdStep(sid, { ...body, presence: presenceNow() })
      setDraftText(""); setInterim(""); resetTiming(); setHoldAuto(false)
      setGdLines((cur) => [...cur, ...res.lines])
      setGd(res.gd); if (res.gd.seconds_left !== null) setGdLeft(res.gd.seconds_left)
      if (res.done) setReport(res.report ?? null)
      setThinking(false)
      playLines(res.lines, () => {
        if (res.done) { setPhase("closing"); setTimeout(() => setPhase("report"), 900); return }
        openFloor()
      })
    } catch {
      toast.error("Couldn't reach the discussion. Try again.")
      openFloor()
    } finally {
      submittingRef.current = false
      setSubmitting(false); setThinking(false)
    }
  }, [sid, dropListening, presenceNow, playLines, openFloor])

  function gdAfterPrep() {
    // Prep over: if the student already started talking, let them finish; else others begin.
    if (liveRef.current.trim() || listener.current) return
    gdSend({})
  }

  // GD: start with the moderator's intro, then the prep minute.
  useEffect(() => {
    if (phase !== "call" || !isGD || !gd) return
    if (gd.phase === "prep") {
      const intro = gdLines[gdLines.length - 1]
      if (intro) playLines([intro], () => setPrepLeft(gd.prep_seconds))
      else setPrepLeft(gd.prep_seconds)
    } else {
      openFloor()   // resumed mid-discussion
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, isGD])

  // GD: if the floor is open and the student stays silent, the others carry on.
  useEffect(() => {
    if (!isGD || !floorOpen || submitting) return
    const id = setInterval(() => {
      if (liveRef.current.trim() || holdAuto) return
      if (Date.now() > floorDeadline.current) {
        if (gd?.phase === "summary") return   // waiting for the student to summarise or pass
        gdSend({})
      }
    }, 300)
    return () => clearInterval(id)
  }, [isGD, floorOpen, submitting, holdAuto, gd?.phase, gdSend])

  function gdCutIn() {
    const interrupted = gdSpeaking.current
    cutIn.current = interrupted
    silence()
    setFloorOpen(true)
    floorDeadline.current = Date.now() + 60_000
    startListening()
    if (interrupted) toast("You cut in — that's fine in a GD, but let them finish a sentence first.")
  }

  // ── Shared: one send for whichever mode ───────────────────────────────────
  const send = useCallback(() => {
    if (isGD) {
      const t = liveRef.current.trim()
      if (t) { gdSend({ text: t, interrupted: cutIn.current }); cutIn.current = false }
    } else submitAnswer()
  }, [isGD, gdSend, submitAnswer])

  // Speaking clock for timed tasks — at zero the answer is sent as it stands.
  useEffect(() => {
    if (speakLeft === null || !micOn) return
    if (speakLeft <= 0) { setSpeakLeft(null); send(); return }
    const id = setTimeout(() => setSpeakLeft((s) => (s === null ? null : s - 1)), 1000)
    return () => clearTimeout(id)
  }, [speakLeft, micOn, send])

  // Hands-free: silence → visible countdown → send. Any sound resets it.
  useEffect(() => {
    if (!micOn || !handsFree || holdAuto || isCoding || submitting) { setSendIn(null); return }
    const id = setInterval(() => {
      if (!liveRef.current.trim()) { setSendIn(null); return }
      const quiet = Date.now() - lastSound.current
      if (quiet < SILENCE_MS) { setSendIn(null); return }
      const left = SILENCE_MS + COUNTDOWN_MS - quiet
      if (left <= 0) { setSendIn(null); send() }
      else setSendIn(Math.ceil(left / 1000))
    }, 200)
    return () => clearInterval(id)
  }, [micOn, handsFree, holdAuto, isCoding, submitting, send])

  // ── End / leave ───────────────────────────────────────────────────────────
  async function endNow() {
    setEndOpen(false); setLeaveOpen(false)
    dropListening(); silence()
    if (!sid) { router.push("/mock-interview"); return }
    setSubmitting(true)
    try { const r = await endInterview(sid, presenceNow()); setReport(r.report); setPhase("report") }
    catch { toast.error("Couldn't end the interview") }
    finally { setSubmitting(false) }
  }

  function replay() {
    if (task.kind === "repeat" && replays >= 1) return
    dropListening(); setDraftText(""); setInterim("")
    setReplays((r) => r + 1)
    const line = task.spoken ?? question
    say(line, { what: "question", turn, k: textKey(line) }, afterSpoken)
  }

  function takeAMoment() {
    setHoldAuto(true)
    setSendIn(null)
    toast("Take your time — auto-send is paused. Tap Send when you're ready.")
  }

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) { await document.documentElement.requestFullscreen(); setFullscreen(true) }
      else { await document.exitFullscreen(); setFullscreen(false) }
    } catch { /* browser refused */ }
  }, [])

  useEffect(() => {
    const h = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", h)
    return () => document.removeEventListener("fullscreenchange", h)
  }, [])

  // ── Render ────────────────────────────────────────────────────────────────
  if (phase === "loading" || phase === "joining") {
    return (
      <div ref={shellRef} className="grid min-h-screen place-items-center bg-background">
        <div className="text-center">
          <SaarthiOrb mood="thinking" size={80} />
          <p className="mt-3 font-mono text-xs tracking-widest text-muted-foreground">
            {phase === "joining" ? "JOINING YOUR INTERVIEW" : "PREPARING YOUR INTERVIEW"}
          </p>
        </div>
      </div>
    )
  }

  if (phase === "missing") {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div className="max-w-sm">
          <SaarthiOrb mood="concerned" size={72} />
          <h1 className="mt-3 font-serif text-xl font-semibold">
            {startError ? "Couldn't start" : "This interview link has expired"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {startError ?? "Start a new interview from the Mock Interview page."}
          </p>
          <Button className="mt-4" onClick={() => router.push("/mock-interview")}>Back to Mock Interview</Button>
        </div>
      </div>
    )
  }

  if (phase === "report" && report) {
    return (
      <div ref={shellRef} className="min-h-screen overflow-y-auto p-4 sm:p-8">
        <InterviewReportView report={report} session={session}
                             onClose={() => router.push("/mock-interview")} />
      </div>
    )
  }

  if (phase === "report") {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <SaarthiOrb mood="idle" size={72} />
          <h1 className="mt-3 font-serif text-xl font-semibold">Interview ended</h1>
          <p className="mt-1 text-sm text-muted-foreground">No answers were recorded, so there&apos;s no report this time.</p>
          <Button className="mt-4" onClick={() => router.push("/mock-interview")}>Back to interviews</Button>
        </div>
      </div>
    )
  }

  if (phase === "check") {
    const title = draft?.summary.title ?? session?.track_label ?? "Your interview"
    const minutes = draft?.summary.minutes ?? Math.max(8, (session?.total_turns ?? 8) * 1.5)
    return (
      <div ref={shellRef} className="min-h-screen overflow-y-auto bg-background py-6">
        <div className="mx-auto mb-4 max-w-2xl px-4">
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
            <p className="font-mono text-[10px] tracking-widest text-primary">BEFORE YOU JOIN</p>
            <p className="mt-1 font-semibold">{title}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              <span className="chip chip-neutral inline-flex items-center gap-1"><Clock className="h-3 w-3" />About {Math.round(minutes)} minutes</span>
              <span className="chip chip-neutral inline-flex items-center gap-1"><Maximize className="h-3 w-3" />Opens full screen</span>
              {draft
                ? <span className="chip chip-warning">Uses 1 of today&apos;s interviews when you join</span>
                : <span className="chip chip-success">Resuming — no new interview used</span>}
            </div>
            <p className="mt-2 text-xs text-soft-foreground">
              Check your camera and mic below. Nothing is used up until you press Join — close this tab now and it costs nothing.
            </p>
          </div>
        </div>
        <DeviceCheck onReady={onDevicesReady} />
      </div>
    )
  }

  // ── Call ──────────────────────────────────────────────────────────────────
  const mood: SaarthiMood = speaking ? "speaking" : thinking ? "thinking" : micOn ? "listening" : "idle"
  const hint = cameraOn ? presence.hint : null

  const banners = (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-40 flex flex-col items-center gap-2 px-3">
      <AnimatePresence>
        {awayNotice && (
          <motion.div key="away" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="pointer-events-auto flex max-w-lg items-start gap-2 rounded-xl border border-warning/40 bg-popover px-4 py-2.5 text-sm shadow-lg">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>
              You switched away from the interview{tabSwitches > 1 ? ` (${tabSwitches} times)` : ""}. In a real video
              interview the panel notices — stay on this screen.
            </span>
          </motion.div>
        )}
        {!fullscreen && phase === "call" && (
          <motion.div key="fs" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-border bg-popover px-3 py-1.5 text-xs shadow">
            <span className="text-soft-foreground">You&apos;re out of full screen.</span>
            <Button size="sm" variant="outline" className="h-7" onClick={toggleFullscreen}>
              <Maximize className="mr-1 h-3.5 w-3.5" />Back to full screen
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )

  const dialogs = (
    <>
      <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave the interview?</AlertDialogTitle>
            <AlertDialogDescription>
              Walking out of a real interview ends it. If you leave, we&apos;ll end this one and build your
              report from the answers so far. Your interview for today is already used.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay in the interview</AlertDialogCancel>
            <AlertDialogAction onClick={endNow} className="bg-danger text-white hover:bg-danger/90">
              End &amp; see report
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={endOpen} onOpenChange={setEndOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End the interview now?</AlertDialogTitle>
            <AlertDialogDescription>
              {isGD
                ? "The discussion will stop and you'll be scored on what you've said so far."
                : `You've answered ${Math.max(0, turn - 1)} of ${totalTurns}. The report will cover only those — fewer answers mean a less reliable score.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction onClick={endNow} className="bg-danger text-white hover:bg-danger/90">End now</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  const header = (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-3 py-2 sm:px-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold leading-tight">
          {isGD ? `Group discussion · ${gd?.topic ?? ""}` : session?.track_label}
        </p>
        <p className="truncate font-mono text-[10px] tracking-wide text-muted-foreground">
          {session?.round_label}
          {!isGD && ` · ${session?.level_label}`}
          {session?.settings?.persona_label && !isComm && !isGD ? ` · ${session.settings.persona_label} interviewer` : ""}
          {session?.settings?.resume_label ? ` · ${session.settings.resume_label}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1 font-mono text-xs tabular-nums text-muted-foreground">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-danger" />
          {isGD && gdLeft !== null && gd?.phase === "discussion" ? `${fmt(gdLeft)} left` : fmt(elapsed)}
        </span>
        {!isGD && (
          <>
            <div className="hidden items-center gap-1 md:flex">
              {Array.from({ length: totalTurns }).map((_, i) => (
                <span key={i} className={cn("h-1 w-4 rounded-full",
                  i < turn - 1 ? "bg-success" : i === turn - 1 ? "bg-primary" : "bg-border")} />
              ))}
            </div>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {isQA || phase === "closing" ? "Q&A" : `${turn}/${totalTurns}`}
            </span>
          </>
        )}
        <Button variant="ghost" size="icon" onClick={toggleFullscreen} aria-label="Toggle full screen">
          {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </Button>
      </div>
    </header>
  )

  const candidate = (
    <div className="relative min-h-0">
      <CandidateTile videoRef={videoRef} cameraOn={cameraOn} camError={camError}
                     micOn={micOn} level={level} name={firstName} className="h-full min-h-[150px]" />
      <AnimatePresence>
        {hint && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-x-2 bottom-2 flex items-center gap-1.5 rounded-lg bg-background/85 px-2 py-1 text-[11px] text-foreground backdrop-blur">
            <Camera className="h-3.5 w-3.5 shrink-0 text-warning" />{presenceHintText(hint)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )

  const answerBox = (placeholder: string) => (
    <>
      {/* Always editable — speech recognition mangles technical words. */}
      <Textarea
        value={liveText}
        onChange={(e) => {
          setDraftText(e.target.value); setInterim("")
          if (!holdAuto) setHoldAuto(true)   // typing = manual turn: never auto-send half-typed text
        }}
        disabled={phase === "closing"}
        placeholder={placeholder}
        className="min-h-[90px] flex-1 resize-none border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
      />
      <AnimatePresence>
        {sendIn !== null && (
          <motion.button initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            onClick={takeAMoment}
            className="mb-2 flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs text-primary">
            <Send className="h-3.5 w-3.5" />Sending in {sendIn}… <span className="underline">keep talking or tap to wait</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  )

  const handsFreeToggle = support.recognition && (
    <label className="flex cursor-pointer items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
      <span>Hands-free — mic opens on your turn, sends after a pause</span>
      <Switch checked={handsFree} onCheckedChange={setHandsFree} />
    </label>
  )

  const footerNote = (
    <p className="text-center text-[10px] leading-relaxed text-muted-foreground">
      Camera and mic stay on your device. Nothing is recorded.
    </p>
  )

  // ── Group discussion layout ───────────────────────────────────────────────
  if (isGD) {
    const parts = gd?.participants ?? []
    const youSpeaking = micOn && !!interim
    return (
      <div ref={shellRef} className="flex h-[100dvh] flex-col overflow-hidden bg-background">
        {header}{banners}{dialogs}
        <main className="grid min-h-0 flex-1 gap-3 overflow-y-auto p-3 lg:grid-cols-[1fr_380px] lg:overflow-hidden">
          <div className="flex min-h-0 flex-col gap-3">
            {/* Moderator + topic */}
            <div className={cn("shrink-0 rounded-2xl border-2 bg-card p-3 transition-colors sm:p-4",
                               activeSpeaker === "moderator" ? "border-coding" : "border-border")}>
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-coding">
                <Users className="h-3.5 w-3.5" />TOPIC · MODERATOR SAARTHI
                {gd?.phase === "summary" && <span className="chip chip-warning ml-auto">Summary time</span>}
              </div>
              <p className="mt-1 font-serif text-base font-semibold leading-snug sm:text-lg">{gd?.topic}</p>
              {prepLeft !== null && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="chip chip-warning inline-flex items-center gap-1 font-mono tabular-nums">
                    <Timer className="h-3 w-3" />Think: {fmt(prepLeft)}
                  </span>
                  <Button size="sm" onClick={() => { setPrepLeft(null); gdCutIn() }} disabled={!support.recognition}>
                    <Hand className="mr-1 h-3.5 w-3.5" />Start the discussion
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setPrepLeft(null); gdSend({}) }}>
                    Let others begin
                  </Button>
                  <span className="w-full text-[11px] text-muted-foreground">Opening the GD well is one of the things observers mark.</span>
                </div>
              )}
            </div>

            {/* Tiles */}
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-3">
              {parts.map((p) => {
                const m = GD_META[p.id]
                const talking = activeSpeaker === p.id
                return (
                  <div key={p.id} className={cn(
                    "relative flex min-h-[120px] flex-col items-center justify-center rounded-2xl border-2 bg-card transition-colors",
                    talking ? m.ring : "border-border")}>
                    <motion.div animate={talking ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                      transition={{ duration: 1.2, repeat: talking ? Infinity : 0 }}
                      className={cn("grid h-14 w-14 place-items-center rounded-full font-serif text-xl font-bold sm:h-16 sm:w-16", m.tone)}>
                      {p.name[0]}
                    </motion.div>
                    <p className="mt-2 text-sm font-semibold">{p.name}</p>
                    {talking && <p className="text-[10px] text-muted-foreground">speaking…</p>}
                  </div>
                )
              })}
              <div className={cn("rounded-2xl border-2", youSpeaking ? "border-primary" : "border-transparent")}>
                {candidate}
              </div>
            </div>
          </div>

          {/* Transcript + your turn */}
          <div className="flex min-h-[420px] flex-col rounded-2xl border border-border bg-card p-3 lg:min-h-0">
            <div className="mb-2 font-mono text-[10px] tracking-widest text-muted-foreground">DISCUSSION</div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
              {gdLines.map((l) => (
                <div key={l.turn} className={cn("rounded-xl px-3 py-2 text-sm",
                  l.speaker === "you" ? "ml-6 bg-primary/10" : "mr-6 bg-secondary/60")}>
                  <span className={cn("mr-1.5 text-[11px] font-semibold",
                    l.speaker === "you" ? "text-primary" : (GD_META[l.speaker]?.tone.split(" ")[1] ?? ""))}>
                    {l.speaker === "you" ? "You" : l.name}
                  </span>
                  {l.text}
                </div>
              ))}
              {thinking && <p className="text-xs text-muted-foreground">…</p>}
            </div>

            <div className="mt-2 flex min-h-[110px] flex-col border-t border-border pt-2">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-widest text-muted-foreground">
                  {gd?.phase === "summary" ? "YOUR SUMMARY" : floorOpen ? "THE FLOOR IS OPEN" : "YOUR POINT"}
                </span>
                {floorOpen && !liveText && gd?.phase !== "summary" && (
                  <span className="text-[10px] text-muted-foreground">Speak now, or they&apos;ll continue</span>
                )}
              </div>
              {answerBox(gd?.phase === "summary"
                ? "Summarise both sides and where the group landed…"
                : "Make your point, build on someone, or disagree politely…")}
            </div>

            <div className="mt-2 space-y-2 border-t border-border pt-2">
              {phase === "closing" ? (
                <Button className="w-full" onClick={() => { silence(); setPhase("report") }} disabled={!report}>
                  See my feedback <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              ) : (
                <>
                  <div className="flex gap-2">
                    <Button className={cn("flex-1", micOn && "bg-success text-white hover:bg-success/90")}
                            variant={micOn ? "default" : "outline"}
                            onClick={micOn ? stopListening : gdCutIn}
                            disabled={submitting || !support.recognition || prepLeft !== null}>
                      {micOn ? <MicOff className="mr-1.5 h-4 w-4" /> : <Hand className="mr-1.5 h-4 w-4" />}
                      {micOn ? "Pause mic" : speaking ? "Cut in" : "Speak"}
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => (cameraOn ? closeCamera() : openCamera())}
                            aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}>
                      {cameraOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button className="flex-1" onClick={send} disabled={!liveText || submitting}>
                      {submitting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />}
                      {gd?.phase === "summary" ? "Give summary" : "Say it"}
                    </Button>
                    {gd?.phase === "summary" ? (
                      <Button variant="outline" onClick={() => gdSend({ skip: true })} disabled={submitting}>Pass</Button>
                    ) : (
                      <Button variant="outline" size="icon" title="Let the others continue"
                              onClick={() => gdSend({})} disabled={submitting || speaking || prepLeft !== null}>
                        <SkipForward className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {handsFreeToggle}
                  <Button variant="ghost" size="sm" onClick={() => setEndOpen(true)} disabled={submitting}
                          className="w-full text-danger hover:bg-danger/10 hover:text-danger">
                    <PhoneOff className="mr-1.5 h-4 w-4" />Leave discussion
                  </Button>
                </>
              )}
              {footerNote}
            </div>
          </div>
        </main>
      </div>
    )
  }

  // ── Interview layout ──────────────────────────────────────────────────────
  const caption = phase === "closing" ? closing : task.caption ?? question
  const showDisplay = !!task.display && task.kind !== "repeat"
  const label = phase === "closing" ? "SAARTHI"
    : isQA ? "YOUR QUESTIONS FOR SAARTHI"
    : isComm ? `TASK ${turn} OF ${totalTurns}`
    : `QUESTION ${turn}`

  return (
    <div ref={shellRef} className="flex h-[100dvh] flex-col overflow-hidden bg-background">
      {header}{banners}{dialogs}
      <main className="grid min-h-0 flex-1 gap-3 overflow-y-auto p-3 lg:grid-cols-[1fr_380px] lg:overflow-hidden">
        <div className="flex min-h-0 flex-col gap-3">
          <div className={cn("grid min-h-0 grid-cols-2 gap-3", isCoding ? "h-32 shrink-0" : "flex-1")}>
            <SaarthiTile mood={mood} speaking={speaking} thinking={thinking}
                         className={isCoding ? "min-h-0" : "min-h-[150px]"} />
            {candidate}
          </div>

          <div className="shrink-0 rounded-2xl border border-primary/25 bg-primary/5 p-3 sm:p-4">
            <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] tracking-widest text-primary">
              {label}
              {speaking && <span className="animate-pulse">· speaking</span>}
              {phase === "call" && !speaking && question && (task.kind !== "repeat" || replays < 1) && (
                <button onClick={replay} disabled={submitting}
                        className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] tracking-normal text-primary hover:bg-primary/10">
                  <RotateCcw className="h-3 w-3" />{task.kind === "repeat" ? "Play once more" : "Repeat"}
                </button>
              )}
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={caption} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }} className="font-serif text-base leading-snug sm:text-lg">
                {task.kind === "repeat" && phase === "call"
                  ? <span className="inline-flex items-center gap-2"><Volume2 className="h-4 w-4 text-primary" />{caption}</span>
                  : caption}
              </motion.p>
            </AnimatePresence>
            {showDisplay && phase === "call" && (
              <p className={cn("mt-3 rounded-xl border border-border bg-card p-3 leading-relaxed",
                               task.kind === "read_aloud" ? "text-base sm:text-lg" : "font-semibold")}>
                {task.display}
              </p>
            )}
            {prepLeft !== null && (
              <div className="mt-3 flex items-center gap-3">
                <span className="chip chip-warning inline-flex items-center gap-1 font-mono tabular-nums">
                  <Timer className="h-3 w-3" />Think: {fmt(prepLeft)}
                </span>
                <Button size="sm" variant="outline" onClick={() => setPrepLeft(0)}>Start speaking now</Button>
              </div>
            )}
          </div>

          {isCoding && phase === "call" && (
            <div className="flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-2xl border border-border">
              <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-1.5">
                <Code2 className="h-4 w-4 text-coding" />
                <span className="text-xs font-semibold">Your code</span>
                <div className="ml-auto flex flex-wrap gap-1">
                  {CODE_LANGS.map((l) => (
                    <button key={l.id} onClick={() => setCodeLang(l.id)}
                            className={cn("chip text-[10px]", codeLang === l.id ? "chip-coding" : "chip-neutral")}>
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <MonacoEditor
                  language={codeLang} theme="vs-dark" value={code}
                  onChange={(v) => setCode((v ?? "").slice(0, 4000))}
                  options={{ minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false,
                             wordWrap: "on", automaticLayout: true, tabSize: 4 }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex min-h-[300px] flex-col rounded-2xl border border-border bg-card p-3 lg:min-h-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-widest text-muted-foreground">
              {isQA ? "ASK SAARTHI" : isCoding ? "EXPLAIN YOUR APPROACH" : "YOUR ANSWER"}
            </span>
            <span className="flex items-center gap-2 font-mono text-[10px] tabular-nums text-muted-foreground">
              {speakLeft !== null && micOn && (
                <span className={cn("chip inline-flex items-center gap-1", speakLeft <= 10 ? "chip-warning" : "chip-neutral")}>
                  <Timer className="h-3 w-3" />{fmt(speakLeft)}
                </span>
              )}
              {liveText ? `${liveText.split(/\s+/).length} words` : "—"}
            </span>
          </div>

          {answerBox(isQA
            ? "Ask about the role, the team or what comes next — or say you have no questions."
            : support.recognition
              ? (handsFree ? "Speak when Saarthi finishes — or type here…" : "Tap Speak and answer out loud, or type here…")
              : "Type your answer here…")}

          <div className="mt-2 space-y-2 border-t border-border pt-2">
            {phase === "closing" ? (
              <Button className="w-full" onClick={() => { silence(); setPhase("report") }} disabled={!report}>
                See my report <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : (
              <>
                <div className="flex gap-2">
                  <Button variant={micOn ? "default" : "outline"}
                          className={cn("flex-1", micOn && "bg-success text-white hover:bg-success/90")}
                          onClick={micOn ? stopListening : startListening}
                          disabled={submitting || !support.recognition}>
                    {micOn ? <MicOff className="mr-1.5 h-4 w-4" /> : <Mic className="mr-1.5 h-4 w-4" />}
                    {micOn ? "Pause mic" : "Speak"}
                  </Button>
                  <Button variant="outline" size="icon" onClick={takeAMoment}
                          disabled={submitting || holdAuto || !handsFree} title="Need a moment to think">
                    <Coffee className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => (cameraOn ? closeCamera() : openCamera())}
                          aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}>
                    {cameraOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                  </Button>
                </div>

                {isQA && (
                  <Button variant="outline" className="w-full" disabled={submitting}
                          onClick={() => { liveRef.current = "No, I don't have any questions. Thank you."; submitAnswer() }}>
                    <Hand className="mr-1.5 h-4 w-4" />No questions — finish
                  </Button>
                )}

                <Button className="w-full" onClick={submitAnswer}
                        disabled={(!liveText && !(isCoding && code.trim())) || submitting}>
                  {submitting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />}
                  {isQA ? "Ask & finish" : turn >= totalTurns && isComm ? "Finish" : "Submit"}
                  {!isQA && <ArrowRight className="ml-1.5 h-4 w-4" />}
                </Button>

                {handsFreeToggle}

                <Button variant="ghost" size="sm" onClick={() => setEndOpen(true)} disabled={submitting}
                        className="w-full text-danger hover:bg-danger/10 hover:text-danger">
                  <PhoneOff className="mr-1.5 h-4 w-4" />End interview
                </Button>
              </>
            )}
            {footerNote}
          </div>
        </div>
      </main>
    </div>
  )
}
