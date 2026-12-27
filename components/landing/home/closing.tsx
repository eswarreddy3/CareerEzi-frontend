"use client"

/**
 * Closing sections: testimonials (two rows scrolling in opposite directions,
 * paused on hover), the final call to action (an expanding ring behind the
 * button), the FAQ (two columns, one answer open at a time) and contact.
 */

import { useEffect, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, Check, Mail, MapPin, Phone, Plus, Star } from "lucide-react"
import { CONTACT_PREFILL } from "@/components/landing/capability-grid"
import { LEGAL } from "@/lib/legal"
import { Eyebrow, SectionTitle } from "./parts"

const testimonials: { name: string; role: string; avatar: string; text: string; stars: number; color: string }[] = [
  {
    name: "Kavitha M.", role: "Student · SRMIST Chennai", avatar: "K",
    text: "CareerEzi's company prep section is insanely detailed. I knew exactly what to expect in Zoho rounds before I even walked in. Cleared all 5 rounds on my first attempt!",
    stars: 5, color: "from-violet-500 to-purple-600",
  },
  {
    name: "Prof. Anand Raj", role: "Placement Officer · KEC Erode", avatar: "A",
    text: "The admin dashboard gives me a live view of every student's progress. I can see who's slacking and send reminders in one click. Placement rates went up 23% this year.",
    stars: 5, color: "from-cyan-500 to-blue-600",
  },
  {
    name: "Rohan P.", role: "Student · Anna University", avatar: "R",
    text: "The streak system got me. Literally couldn't stop my 30-day streak. Ended up solving 80+ coding problems without realising it. Got placed at Infosys!",
    stars: 5, color: "from-pink-500 to-rose-600",
  },
  {
    name: "Deepa S.", role: "Student · PSG Tech", avatar: "D",
    text: "I love the college feed. My friends hyped me up when I posted about clearing TCS NQT. That community energy is something no YouTube course gives you.",
    stars: 5, color: "from-amber-500 to-orange-600",
  },
  {
    name: "Vikram N.", role: "Student · Coimbatore Institute of Technology", avatar: "V",
    text: "The MCQ bank is massive. 15,000+ questions with instant explanations — I practiced every day for 3 months and my aptitude scores jumped by 40%.",
    stars: 5, color: "from-emerald-500 to-green-600",
  },
  {
    name: "Dr. Meena Devi", role: "Principal · Kongu Engineering College", avatar: "M",
    text: "We saw a measurable jump in our placement percentage within one semester. The structured approach and admin controls are exactly what we needed.",
    stars: 5, color: "from-teal-600 to-teal-400",
  },
]

const faqs = [
  { q: "How do students access the platform?", a: "Students register using their college email address. Once the college is activated, they get instant access to all features under their plan — no manual approval needed." },
  { q: "Can we control which courses students see?", a: "Absolutely. The admin dashboard lets you configure exactly which courses and domain programs are accessible. Lock everything except free-tier, or unlock specific courses for different batches." },
  { q: "Is there a mobile app?", a: "CareerEzi is fully responsive and works on any mobile browser. A dedicated CareerEzi mobile app is on its way." },
  { q: "How does the coding IDE work?", a: "We use Monaco Editor (same as VS Code) embedded in the browser. Students write code, click Run, and it executes against real test cases. Supported: Python, JavaScript, Java, C++ and C." },
  { q: "What does the admin dashboard show?", a: "Admins get analytics on lesson completion, MCQ performance, coding submissions, and student activity. You can also send 1-click email reminders to students who've been inactive." },
  { q: "Which courses and domains are included?", a: "50+ courses across career domains such as Agentic AI, Generative AI, Data Science, Full Stack (MERN), Data Analysis, Forward Deployed Engineering (FDE) and Professional Skills, along with programming, aptitude and more. The college chooses which domains and courses each batch can open." },
  { q: "Can we conduct online exams on CareerEzi?", a: "Yes. Pick a ready company-pattern paper (TCS NQT, Infosys, Wipro, Accenture, Zoho and more) or build your own with MCQ, coding, essay and spoken-English sections. Assign it to a branch or section, set the window and rules, and get a section-wise report with a college PDF once it closes. Essays and spoken answers are marked by AI, and staff can change any mark." },
  { q: "How is CareerEzi different from LeetCode or HackerRank?", a: "CareerEzi is built for colleges, not individuals. It bundles structured courses, MCQ practice, a coding IDE, online exams, company prep, a campus social feed, and admin analytics — all under one institutional subscription." },
]

// ─── Testimonials ─────────────────────────────────────────────────────────────
function Quote({ t }: { t: (typeof testimonials)[number] }) {
  return (
    <figure className="mx-2.5 flex w-[340px] flex-shrink-0 flex-col rounded-3xl border border-border bg-card p-6 sm:w-[380px]">
      <div className="mb-3 flex gap-0.5">
        {Array.from({ length: t.stars }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-brand-gold text-brand-gold" />)}
      </div>
      <blockquote className="flex-1 text-sm leading-relaxed text-soft-foreground">&ldquo;{t.text}&rdquo;</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-raised text-sm font-bold text-brand-teal">{t.avatar}</span>
        <span>
          <span className="block text-sm font-bold">{t.name}</span>
          <span className="block text-xs text-muted-foreground">{t.role}</span>
        </span>
      </figcaption>
    </figure>
  )
}

export function HomeTestimonials() {
  const rows = [testimonials.slice(0, 3), testimonials.slice(3)]
  return (
    <section className="overflow-hidden py-20 sm:py-28">
      <div className="mx-auto mb-12 max-w-7xl px-4 sm:px-6">
        <Eyebrow>Student &amp; admin stories</Eyebrow>
        <SectionTitle>They said it. <span className="text-muted-foreground">We didn&rsquo;t make it up.</span></SectionTitle>
      </div>
      <div className="group space-y-5 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
        {rows.map((row, r) => (
          <div key={r} className="flex">
            <div className={`flex shrink-0 group-hover:[animation-play-state:paused] ${r ? "animate-marquee-rev" : "animate-marquee"}`}>
              {[...row, ...row, ...row, ...row].map((t, i) => <Quote key={i} t={t} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// ─── Final call to action ─────────────────────────────────────────────────────
export function HomeFinalCTA({ onContact }: { onContact: () => void }) {
  return (
    <section className="relative overflow-hidden px-4 py-24 sm:px-6 sm:py-32">
      {/* team photo under a wash of the page colour, clearer at the edges */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img aria-hidden src="/landing/cta-team.jpg" alt="" loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40 [.landing-dark_&]:opacity-30" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--background)_35%,color-mix(in_srgb,var(--background)_55%,transparent)_100%)]" />
      <div className="relative mx-auto max-w-4xl text-center">
        <Eyebrow tone="teal">Get started today</Eyebrow>
        <h2 className="font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          {["Your", "next", "batch’s", "placement", "record", "starts"].map((w, i) => (
            <motion.span key={i} className="mr-[0.25em] inline-block" initial={{ opacity: 0, y: 30, rotate: 4 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>{w}</motion.span>
          ))}
          <motion.span className="inline-block text-brand-orange" initial={{ opacity: 0, scale: 0.6 }} whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }} transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 14 }}>today.</motion.span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-base text-muted-foreground sm:text-lg">
          Every strong placement record started with one decision. Make yours today — your students are waiting.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <span className="relative inline-flex">
            {[0, 1].map((k) => (
              <motion.span key={k} className="absolute inset-0 rounded-xl border-2 border-brand-orange"
                animate={{ scale: [1, 1.35], opacity: [0.6, 0] }} transition={{ duration: 2, repeat: Infinity, delay: k, ease: "easeOut" }} />
            ))}
            <Link href="/login" className="relative inline-flex items-center gap-2 rounded-xl bg-brand-orange px-8 py-4 text-base font-bold text-background transition-transform hover:-translate-y-0.5">
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </span>
          <button onClick={onContact} className="inline-flex items-center gap-2 rounded-xl border border-border px-8 py-4 text-base font-semibold transition-colors hover:border-brand-teal hover:text-brand-teal">
            Contact us <Mail className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  )
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────
export function HomeFAQ() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="scroll-mt-20 border-t border-border px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Eyebrow tone="teal">FAQ</Eyebrow>
          <SectionTitle>Questions colleges ask us.</SectionTitle>
          <p className="mt-5 text-base text-muted-foreground">Something else? The contact form below reaches the team directly.</p>
        </div>
        <div className="divide-y divide-border border-y border-border">
          {faqs.map((f, i) => {
            const isOpen = open === i
            return (
              <div key={f.q}>
                <button onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}
                  className="flex w-full items-center gap-4 py-5 text-left">
                  <span className="font-mono text-xs font-bold text-brand-orange">{String(i + 1).padStart(2, "0")}</span>
                  <span className={`flex-1 text-base font-semibold transition-colors ${isOpen ? "text-foreground" : "text-soft-foreground"}`}>{f.q}</span>
                  <motion.span animate={{ rotate: isOpen ? 45 : 0 }} className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${isOpen ? "bg-brand-teal text-background" : "bg-brand-raised"}`}>
                    <Plus className="h-4 w-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                      <p className="pb-6 pl-9 pr-12 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ─── Contact ──────────────────────────────────────────────────────────────────
function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // The capability shortlist ("Ask us about these") fills in the message.
  useEffect(() => {
    const fill = (e: Event) => setForm((p) => ({ ...p, message: (e as CustomEvent<string>).detail }))
    window.addEventListener(CONTACT_PREFILL, fill)
    return () => window.removeEventListener(CONTACT_PREFILL, fill)
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/contact/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.")
      } else {
        setSubmitted(true)
        setForm({ name: "", email: "", phone: "", message: "" })
        setTimeout(() => setSubmitted(false), 5000)
      }
    } catch {
      setError("Network error. Please check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  const field = "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus:border-brand-teal focus:outline-none transition-colors"
  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-border bg-card p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-medium text-soft-foreground">Your name</span>
          <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Rahul Sharma" className={field} />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-soft-foreground">Email address</span>
          <input required type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="rahul@college.edu" className={field} />
        </label>
      </div>
      <label className="block space-y-2">
        <span className="text-sm font-medium text-soft-foreground">Phone number <span className="text-muted-foreground">(optional)</span></span>
        <input type="tel" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" className={field} />
      </label>
      <label className="block space-y-2">
        <span className="text-sm font-medium text-soft-foreground">Message</span>
        <textarea required rows={4} value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
          placeholder="Tell us about your college and how we can help…" className={`${field} resize-none`} />
      </label>
      {error && <p className="text-center text-sm text-brand-orange">{error}</p>}
      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.p key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-teal/15 py-3 text-sm font-semibold text-brand-teal">
            <Check className="h-4 w-4" /> Message sent! We&rsquo;ll get back to you soon.
          </motion.p>
        ) : (
          <motion.button key="btn" type="submit" disabled={loading} whileTap={{ scale: loading ? 1 : 0.98 }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-orange py-3.5 font-bold text-background transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70">
            {loading ? "Sending…" : <>Send message <ArrowRight className="h-4 w-4" /></>}
          </motion.button>
        )}
      </AnimatePresence>
      <p className="text-center text-xs text-muted-foreground">
        We use these details only to reply to your enquiry. See our{" "}
        <Link href="/privacy" className="text-brand-teal hover:underline">Privacy Policy</Link>.
      </p>
    </form>
  )
}

export function HomeContact() {
  return (
    <section id="contact" className="scroll-mt-20 border-t border-border bg-card/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <Eyebrow>Contact</Eyebrow>
          <SectionTitle>Let&rsquo;s talk about<br /><span className="text-brand-orange">your college.</span></SectionTitle>
          <p className="mt-5 max-w-md text-base text-muted-foreground">Interested in onboarding your college? Reach out — we reply within 24 hours.</p>
          <ul className="mt-9 space-y-5">
            {[
              { icon: Mail,   label: "Email",    value: LEGAL.supportEmail },
              { icon: Phone,  label: "Phone",    value: "+91 98765 43210" },
              { icon: MapPin, label: "Location", value: LEGAL.address },
            ].map((it) => (
              <li key={it.label} className="flex items-center gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-raised text-brand-teal"><it.icon className="h-5 w-5" /></span>
                <span>
                  <span className="block text-xs text-muted-foreground">{it.label}</span>
                  <span className="block text-sm font-semibold">{it.value}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <ContactForm />
      </div>
    </section>
  )
}
