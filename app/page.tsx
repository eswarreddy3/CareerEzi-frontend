"use client"

/**
 * Public landing page — white by default, with a sun/moon button for a dark
 * navy look (see .landing-home in globals.css). Its own setting, apart from
 * the app's light/dark theme.
 *
 * Each section lives in components/landing/home/* and has its own motion and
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
import { HomeHero } from "@/components/landing/home/hero"
import { HomeProblem } from "@/components/landing/home/problem"
import { FeatureTabs } from "@/components/landing/home/feature-tabs"
import { HomeExams } from "@/components/landing/home/exams"
import { HomeAICoach } from "@/components/landing/home/ai-coach"
import { MissionBand, HowItWorks } from "@/components/landing/home/story"
import { HomeColleges } from "@/components/landing/home/colleges"
import { HomeGamification } from "@/components/landing/home/gamification"
import { HomeTestimonials, HomeFinalCTA, HomeFAQ, HomeContact } from "@/components/landing/home/closing"

const LOOK_KEY = "careerezi-home-look"

function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  return (
    <motion.div className="pointer-events-none fixed left-0 right-0 top-0 z-[70] h-[3px] origin-left bg-brand-orange"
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
          <Link href="/login" className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-orange py-3 text-sm font-bold text-background">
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
  // White unless the visitor switched this page to dark before
  const [look, setLook] = useState<"light" | "dark">("light")
  useEffect(() => {
    if (localStorage.getItem(LOOK_KEY) === "dark") setLook("dark")
  }, [])
  const toggleLook = () => setLook((l) => {
    const next = l === "dark" ? "light" : "dark"
    localStorage.setItem(LOOK_KEY, next)
    return next
  })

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
    <div className={`landing-home ${look === "dark" ? "landing-dark dark" : "pf-force-light"} min-h-screen overflow-x-hidden bg-background text-foreground`}>
      <ScrollProgress />
      <TopNav onScrollTo={scrollTo} landing={look} onToggleLook={toggleLook} />
      <MobileBottomCTA />

      <HomeHero onExplore={() => scrollTo("features")} />
      <HomeProblem />
      <FeatureTabs />
      <HomeExams />
      <HomeAICoach />
      <MissionBand />
      <CapabilityGrid />
      <HowItWorks />
      <HomeColleges />
      <HomeGamification />
      <HomeTestimonials />
      <HomeFinalCTA onContact={() => scrollTo("contact")} />
      <HomeFAQ />
      <HomeContact />

      <SiteFooter onScrollTo={scrollTo} landing={look} />
      <div className="h-20 md:hidden" />
    </div>
  )
}
