"use client"

// /extension — connect the CareerEzi Autofill browser extension and edit the
// answers it fills that live nowhere else (notice period, CTC, …), and the
// answers saved from forms through the extension.
// Extension bridge + API: lib/autofill.ts. Backend: app/routes/autofill.py.

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { toast } from "sonner"
import { CheckCircle2, FileText, Loader2, PlugZap, Puzzle, Zap } from "lucide-react"
import { AdminHero } from "@/components/admin-stat-card"
import { GlassCard } from "@/components/glass-card"
import { AnswersForm } from "@/components/extension/answers-form"
import { ReadinessCard } from "@/components/extension/readiness-card"
import { SavedAnswers } from "@/components/extension/saved-answers"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  EXTENSION_STORE_URL, canTalkToExtensions, connectExtension, detectExtension, disconnectExtension,
  fetchAutofillPrefs, type ExtensionStatus, type PrefsPayload,
} from "@/lib/autofill"
import { fetchFinal, type FinalResume } from "@/lib/final-resume"
import { syncResumeCopies } from "@/lib/resume-copies"
import { useAuthStore } from "@/store/authStore"

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ExtensionPage() {
  const [ext, setExt] = useState<ExtensionStatus | null | undefined>(undefined)   // undefined = checking
  const [final, setFinal] = useState<FinalResume | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [answers, setAnswers] = useState<PrefsPayload | null>(null)

  const user = useAuthStore((s) => s.user)
  const checkExtension = useCallback(async () => setExt(await detectExtension()), [])

  // Every builder resume on the server, so the extension's resume picker lists them all
  // even when the builder hasn't been opened since a resume was copied (silent).
  useEffect(() => {
    if (!user) return
    syncResumeCopies({
      name: user.name, email: user.email, phone: user.phone, linkedin: user.linkedin, github: user.github, avatar: user.avatar,
    }).catch(() => undefined)
  }, [user])

  useEffect(() => {
    void checkExtension()
    fetchFinal().then(setFinal, () => setFinal(null))
    fetchAutofillPrefs().then(setAnswers, () => toast.error("Couldn't load your autofill answers"))
    // Installed in another tab? Check again when the student comes back.
    const onFocus = () => { void checkExtension() }
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [checkExtension])

  async function connect() {
    if (!ext) return
    setBusy(true)
    try {
      await connectExtension(ext.id)
      toast.success("Extension connected. Open a job application and click Autofill.")
      await checkExtension()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't connect the extension")
    } finally {
      setBusy(false)
    }
  }

  async function disconnect() {
    if (!ext) return
    setBusy(true)
    await disconnectExtension(ext.id)
    await checkExtension()
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      <AdminHero
        eyebrow="Apply faster"
        title="Autofill Extension"
        subtitle="Fill job applications on company career sites in one click, using your CareerEzi resume, and keep track of every one you send."
        icon={Zap}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard className="h-full space-y-4">
            <div className="flex items-center gap-2 font-semibold"><Puzzle className="h-5 w-5 text-primary" /> Browser extension</div>
            {ext === undefined ? (
              <Skeleton className="h-16 w-full" />
            ) : ext === null ? (
              <div className="space-y-3">
                <p className="text-sm text-soft-foreground">
                  {canTalkToExtensions()
                    ? "The extension isn't installed in this browser yet."
                    : "Use Chrome, Edge or Brave on a computer to install the extension."}
                </p>
                {EXTENSION_STORE_URL && (
                  <Button asChild>
                    <a href={EXTENSION_STORE_URL} target="_blank" rel="noopener noreferrer">Add to browser</a>
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">Installed it already? Come back to this tab and it will be found.</p>
              </div>
            ) : ext.connectedAs ? (
              <div className="space-y-3">
                <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="h-4 w-4" /> Connected as {ext.connectedAs}</p>
                <p className="text-sm text-soft-foreground">
                  Open any job application. When the extension spots the form, click <strong>Autofill with CareerEzi</strong>, check the highlighted fields, then submit.
                </p>
                <p className="text-sm text-soft-foreground">
                  If your college has AI Job Assist, AI can also answer leftover questions from your resume and draft longer answers for you to edit. You turn it on in the extension, and it marks everything it fills.
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={connect} disabled={busy}>Reconnect</Button>
                  <Button variant="ghost" onClick={disconnect} disabled={busy}>Disconnect</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-soft-foreground">The extension is installed (v{ext.version}). Connect it to your account to start autofilling.</p>
                <Button onClick={connect} disabled={busy}>
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlugZap className="mr-2 h-4 w-4" />}
                  Connect extension
                </Button>
              </div>
            )}
          </GlassCard>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <GlassCard className="h-full space-y-4">
            <div className="flex items-center gap-2 font-semibold"><FileText className="h-5 w-5 text-primary" /> What gets filled</div>
            {final === undefined ? (
              <Skeleton className="h-16 w-full" />
            ) : final ? (
              <p className="text-sm text-soft-foreground">
                Your <strong>finalized resume</strong> ({new Date(final.finalized_at).toLocaleDateString()}): name, contact details, links, education and experience. Its PDF is attached wherever a form asks for a resume.
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-warning">You haven't finalized a resume yet. Forms will be filled from your Career Profile, but no resume file can be attached.</p>
                <Button asChild variant="outline"><Link href="/resume">Finalize my resume</Link></Button>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Nothing is ever submitted for you. Questions the extension can't answer are listed so you can fill them yourself. LinkedIn and Naukri are skipped because their terms forbid automation.
            </p>
          </GlassCard>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <GlassCard>
          {answers ? <ReadinessCard readiness={answers.readiness} /> : <Skeleton className="h-20 w-full" />}
        </GlassCard>
      </motion.div>

      <motion.div id="answers" className="scroll-mt-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <GlassCard className="space-y-6">
          <div>
            <h2 className="font-semibold">Answers for common questions</h2>
            <p className="text-sm text-soft-foreground">Job forms ask these often, and they aren&apos;t on your resume. Leave any empty to answer it yourself on each form.</p>
          </div>
          {answers ? (
            <AnswersForm prefs={answers.prefs} onSaved={setAnswers} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
          )}
        </GlassCard>
      </motion.div>

      <motion.div id="saved-answers" className="scroll-mt-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <GlassCard className="space-y-4">
          <div>
            <h2 className="font-semibold">Saved answers</h2>
            <p className="text-sm text-soft-foreground">
              Answers you chose to save from a job form. The extension fills them into similarly worded questions. ID numbers, bank details and &ldquo;why this company&rdquo; answers are never saved.
            </p>
          </div>
          <SavedAnswers />
        </GlassCard>
      </motion.div>
    </div>
  )
}
