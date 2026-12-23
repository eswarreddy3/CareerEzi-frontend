"use client"

/**
 * Public landing page — one fixed "ink" theme (see .landing-ink in globals.css).
 *
 * Each section lives in components/landing/ink/* and has its own motion and
 * something the visitor can do. Order tells the story: promise → problem →
 * try it → exams → AI → mission → full inventory → how it works → colleges →
 * gamification → proof → call to action → FAQ → contact.
 *
 * Logged-in visitors are sent to their home page.
 */

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { AnimatePresence, motion, useScroll } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { useAuthStore } from "@/store/authStore"
import { homeFor } from "@/lib/permissions"
import { TopNav } from "@/components/top-nav"
import { SiteFooter } from "@/components/landing/site-footer"
import { CapabilityGrid } from "@/components/landing/capability-grid"
import { InkHero } from "@/components/landing/ink/hero"
import { InkProblem } from "@/components/landing/ink/problem"
import { FeatureTabs } from "@/components/landing/ink/feature-tabs"
import { InkExams } from "@/components/landing/ink/exams"
import { InkAICoach } from "@/components/landing/ink/ai-coach"
import { MissionBand, HowItWorks } from "@/components/landing/ink/story"
import { InkColleges } from "@/components/landing/ink/colleges"
import { InkGamification } from "@/components/landing/ink/gamification"
import { InkTestimonials, InkFinalCTA, InkFAQ, InkContact } from "@/components/landing/ink/closing"

function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  return (
    <motion.div className="pointer-events-none fixed left-0 right-0 top-0 z-[70] h-[3px] origin-left bg-ink-orange"
      style={{ scaleX: scrollYProgress }} />
  )
}

function MobileBottomCTA() {
  const { scrollY } = useScroll()
  const [visible, setVisible] = useState(false)
  useEffect(() => scrollY.on("change", (v) => setVisible(v > 480)), [scrollY])
  return (
    <AnimatePresence>
      {visible && (
        <motion.div initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}
          className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background px-4 py-3 pb-safe md:hidden">
          <Link href="/login" className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink-orange py-3 text-sm font-bold text-background">
            Log In <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function LandingPage() {
  const router = useRouter()
  const { token, user } = useAuthStore()

  useEffect(() => {
    if (!token || !user) return
    if (user.first_login) { router.replace("/onboarding"); return }
    router.replace(homeFor(user))
  }, [token, user, router])

  const scrollTo = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY - 64
    window.scrollTo({ top, behavior: "smooth" })
  }

  return (
    <div className="landing-ink dark min-h-screen overflow-x-hidden bg-background text-foreground">
      <ScrollProgress />
      <TopNav onScrollTo={scrollTo} ink />
      <MobileBottomCTA />

      <InkHero onExplore={() => scrollTo("features")} />
      <InkProblem />
      <FeatureTabs />
      <InkExams />
      <InkAICoach />
      <MissionBand />
      <CapabilityGrid />
      <HowItWorks />
      <InkColleges />
      <InkGamification />
      <InkTestimonials />
      <InkFinalCTA onContact={() => scrollTo("contact")} />
      <InkFAQ />
      <InkContact />

      <SiteFooter onScrollTo={scrollTo} ink />
      <div className="h-20 md:hidden" />
    </div>
  )
}
