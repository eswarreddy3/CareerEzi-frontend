"use client"

/** Small shared pieces for the ink landing sections. Keep it tiny: each section owns its own motion. */

import { motion } from "framer-motion"

export function Eyebrow({ children, tone = "orange" }: { children: React.ReactNode; tone?: "orange" | "teal" | "gold" | "ink" }) {
  const cls = { orange: "text-brand-orange", teal: "text-brand-teal", gold: "text-brand-gold", ink: "text-background" }[tone]
  return <p className={`mb-4 text-xs font-bold uppercase tracking-[0.2em] ${cls}`}>{children}</p>
}

export function SectionTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl ${className}`}>{children}</h2>
}

/** Plain rise-in on first view (used sparingly — sections add their own motion). */
export function Rise({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  )
}
