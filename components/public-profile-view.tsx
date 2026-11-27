"use client"

import { Fragment, createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { motion, useInView, useReducedMotion, animate, type Variants } from "framer-motion"
import {
  Github, Linkedin, Code2, Terminal, ExternalLink, Star, Users, FolderGit2,
  Trophy, Target, Award, Flame, GraduationCap, BadgeCheck, MapPin, ShieldCheck,
  Share2, Check, Briefcase, User, Globe, Languages, Sparkles,
  Medal, Megaphone, BookOpen, CalendarDays, School, FileText,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { getLevel } from "@/lib/levels"
import {
  media, type CodingProfile, type PublicProfile, type PublicEducation, type PublicSkill,
} from "@/lib/public-profile"
import { formatRange, formatDuration, formatYM } from "@/lib/ym"
import {
  EDUCATION_LEVEL_SHORT, EMPLOYMENT_TYPES, SKILL_CATEGORIES, ACHIEVEMENT_KINDS, OPEN_TO,
} from "@/lib/career-profile-labels"
import type { Project, Experience, Achievement as CareerAchievement } from "@/lib/career-profile"
import { cn } from "@/lib/utils"
import { CertificateGallery } from "@/components/certificate-gallery"
import { normalizeDesign, designClasses, type Design, type BannerPattern } from "@/lib/portfolio-design"
import type { PublicSection } from "@/lib/career-profile"

// ─── Motion presets ─────────────────────────────────────────────────────────
const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
}
const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
}
const reveal = {
  initial: "hidden" as const,
  whileInView: "visible" as const,
  viewport: { once: true, margin: "-70px" },
  variants: container,
}

// Count-up number that animates when scrolled into view.
function CountUp({ value, suffix }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: "-40px" })
  const reduceMotion = useReducedMotion()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!inView) return
    if (reduceMotion) { setN(value); return }
    const controls = animate(0, value, {
      duration: 1.1, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)),
    })
    return () => controls.stop()
  }, [inView, value, reduceMotion])
  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>
}

// Copy / native-share the profile link.
function ShareButton() {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url }); return } catch { /* cancelled */ }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable */ }
  }
  return (
    <motion.button
      onClick={share}
      whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-sm font-medium text-primary hover:bg-primary/15 transition-colors focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2">
      {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
      {copied ? "Link copied" : "Share"}
    </motion.button>
  )
}

// ─── Main view ──────────────────────────────────────────────────────────────
export function PublicProfileView({ p }: { p: PublicProfile }) {
  const level = getLevel(p.points)
  const connected = p.coding_profiles.filter((c) => c.stats)
  const certificates = p.certificates ?? []
  const initials = p.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()

  // Problems solved — CareerEzi practice + LeetCode, shown combined with a per-source breakdown.
  const czSolved = p.problems_solved ?? 0
  const lcSolved = connected.find((c) => c.platform === "leetcode")?.stats?.total_solved ?? 0
  const totalSolved = czSolved + lcSolved

  // Completions that never got a certificate still deserve a mention.
  const uncertified = [
    ...p.completed_domains.filter((d) => !d.certificate_uid).map((d) => ({ ...d, kind: "domain" as const })),
    ...p.completed_courses.filter((c) => !c.certificate_uid).map((c) => ({ ...c, kind: "course" as const })),
  ]
  const externalCerts = p.external_certifications ?? []
  const hasAchievements = certificates.length > 0 || uncertified.length > 0 || externalCerts.length > 0
  const hasContact = !!(p.linkedin || p.github || p.about?.website)
  const projects = p.projects ?? []
  const experience = p.experience ?? []
  const education = p.education ?? []
  const skills = p.skills ?? []
  const careerAchievements = p.achievements ?? []
  const aboutText = p.about?.about
  const openTo = p.open_to && p.open_to !== "not_looking" ? OPEN_TO.find((o) => o.value === p.open_to)?.label : null
  const hasCareer = !!(aboutText || projects.length || experience.length || education.length || skills.length || careerAchievements.length)

  const stats = [
    { icon: Target, label: "Problems Solved", value: totalSolved },
    { icon: Award, label: "Certificates", value: certificates.length },
    { icon: Trophy, label: "Career Points", value: p.points },
    { icon: Flame, label: "Longest Streak", value: p.longest_streak, suffix: "d" },
  ]
  // Hairline dividers: 2×2 on mobile, 1×4 from sm.
  const statBorders = [
    "",
    "border-l border-border",
    "border-t border-border sm:border-t-0 sm:border-l",
    "border-t border-l border-border sm:border-t-0",
  ]

  const design = normalizeDesign(p.design)
  const minimal = design.layout === "minimal"
  const width = minimal ? "max-w-3xl" : "max-w-4xl"
  const bannerImage = design.banner.kind === "image" ? media(design.banner.value) : undefined

  // Each section as a block so the student's section_order decides the sequence.
  const blocks: Record<PublicSection, ReactNode> = {
    about: (
      (aboutText || p.about?.languages) && (
          <Section eyebrow="Introduction" title="About">
            <motion.div variants={item} className="space-y-3">
              {aboutText && <p className="text-[15px] leading-relaxed text-foreground/90 whitespace-pre-line">{aboutText}</p>}
              {p.about?.languages && (
                <p className="text-sm text-muted-foreground inline-flex items-center gap-1.5">
                  <Languages className="h-4 w-4" /> Speaks {p.about.languages}
                </p>
              )}
            </motion.div>
          </Section>
        )
    ),
    projects: (
      projects.length > 0 && (
          <Section eyebrow="Portfolio" title="Projects" subtitle="Things built — solo and in teams">
            <div className={cn("grid grid-cols-1 gap-4", !minimal && "sm:grid-cols-2")}>
              {projects.map((pr) => <ProjectCard key={pr.id} p={pr} />)}
            </div>
          </Section>
        )
    ),
    experience: (
      experience.length > 0 && (
          <Section eyebrow="Work" title="Experience">
            <Timeline>
              {experience.map((x) => <ExperienceEntry key={x.id} x={x} />)}
            </Timeline>
          </Section>
        )
    ),
    education: (
      education.length > 0 && (
          <Section eyebrow="Academics" title="Education">
            <Timeline>
              {education.map((e) => <EducationEntry key={e.id} e={e} />)}
            </Timeline>
          </Section>
        )
    ),
    skills: (
      skills.length > 0 && (
          <Section eyebrow="Toolkit" title="Skills"
            subtitle={skills.some((sk) => sk.verified_by) ? "✓ marks skills CareerEzi has evidence for — hover or tap to see why" : undefined}>
            <SkillGroups skills={skills} />
          </Section>
        )
    ),
    certifications: (
      hasAchievements && (
          <Section eyebrow={certificates.length ? "Verified by Fynity" : "Learning"} title="Credentials"
            subtitle={certificates.length ? "Tap a certificate to view it — CareerEzi certificates can be verified by anyone" : undefined}>
            {(certificates.length > 0 || externalCerts.length > 0) && (
              <motion.div variants={item}>
                <CertificateGallery certificates={certificates} external={externalCerts} />
              </motion.div>
            )}
            {uncertified.length > 0 && (
              <motion.div variants={item} className={cn("space-y-2", (certificates.length > 0 || externalCerts.length > 0) && "mt-6")}>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Also completed</p>
                <div className="flex flex-wrap gap-2">
                  {uncertified.map((a) => (
                    <Chip key={`${a.kind}-${a.title}`}
                      className={a.kind === "domain" ? "bg-coding/10 border-coding/20" : "bg-secondary/40 border-border"}>
                      {a.kind === "domain"
                        ? <Trophy className="h-3.5 w-3.5 text-coding" />
                        : <BadgeCheck className="h-3.5 w-3.5 text-success" />}
                      {a.title}
                    </Chip>
                  ))}
                </div>
              </motion.div>
            )}
          </Section>
        )
    ),
    achievements: (
      careerAchievements.length > 0 && (
          <Section eyebrow="Recognition" title="Achievements">
            <ul className="space-y-3">
              {careerAchievements.map((a) => <AchievementEntry key={a.id} a={a} />)}
            </ul>
          </Section>
        )
    ),
    coding: (
      (totalSolved > 0 || connected.length > 0) && (
          <Section eyebrow="Practice record" title="Coding" subtitle="CareerEzi practice and synced external platforms">
            {totalSolved > 0 && (
              <motion.div variants={item}
                className="mb-5 rounded-2xl border border-border bg-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold font-serif text-foreground tabular-nums"><CountUp value={totalSolved} /></span>
                  <span className="text-sm text-muted-foreground">problems solved</span>
                </div>
                <div className="flex flex-wrap gap-2 sm:ml-auto">
                  {czSolved > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-medium text-primary">
                      <Code2 className="h-3 w-3" /> CareerEzi · {czSolved.toLocaleString()}
                    </span>
                  )}
                  {lcSolved > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning/15 border border-warning/25 text-xs font-medium text-warning">
                      <Target className="h-3 w-3" /> LeetCode · {lcSolved.toLocaleString()}
                    </span>
                  )}
                </div>
              </motion.div>
            )}
            {connected.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {connected.map((c) => (
                  <motion.div key={c.platform} variants={item}
                    whileHover={{ y: -6, scale: 1.015 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="h-full">
                    {c.platform === "github" ? <GithubCard p={c} />
                    : c.platform === "leetcode" ? <LeetcodeCard p={c} />
                    : c.platform === "hackerrank" ? <HackerrankCard p={c} />
                    : null}
                  </motion.div>
                ))}
              </div>
            )}
          </Section>
        )
    ),
    contact: (
      hasContact && (
          <Section eyebrow="Get in touch" title="Connect">
            <motion.div variants={item} className="flex flex-wrap gap-3">
              {p.linkedin && <ContactLink href={p.linkedin} icon={Linkedin} iconClass="text-primary" label="LinkedIn" />}
              {p.github && <ContactLink href={p.github} icon={Github} label="GitHub" />}
              {p.about?.website && <ContactLink href={p.about.website} icon={Globe} iconClass="text-primary" label="Website" />}
            </motion.div>
          </Section>
        )
    ),
  }

  return (
    <DesignContext.Provider value={design}>
    <main className={cn("min-h-screen bg-background text-foreground", designClasses(design))}>
      {/* Uploaded cover banner — same column as the content, at the upload's 4:1 ratio. It
          fades into the page at the bottom (behind the avatar) and softly at the sides, so it
          blends in rather than sitting as a hard-edged card. */}
      {bannerImage && (
        <div className={cn("mx-auto px-5 sm:px-8 pt-5 sm:pt-8", width)}>
          <div className="relative aspect-[3/1] sm:aspect-[4/1]" style={{
            maskImage: BANNER_FADE, WebkitMaskImage: BANNER_FADE,
            maskComposite: "intersect", WebkitMaskComposite: "source-in",
          }}>
            <img src={bannerImage} alt="" className="absolute inset-0 w-full h-full object-cover rounded-t-2xl" />
          </div>
        </div>
      )}
      {/* ── Hero ── */}
      {/* overflow-hidden clips the backdrop pattern; with a banner the avatar must overlap it instead */}
      <div className={cn("relative border-b border-border", !bannerImage && "overflow-hidden")}>
        {!bannerImage && <HeroBackdrop pattern={design.banner.kind === "pattern" ? design.banner.value : "none"} />}

        <motion.div
          variants={container} initial="hidden" animate="visible"
          className={cn("relative mx-auto px-5 sm:px-8 pb-10", width, bannerImage ? "pt-0" : "pt-12")}>
          {/* With a cover banner the hero stacks (avatar overlapping the banner, LinkedIn-style); otherwise it is one row. */}
          <div className={cn("flex flex-col items-center gap-5 text-center",
            !minimal && (bannerImage ? "sm:items-start sm:text-left gap-3" : "sm:flex-row sm:items-center sm:text-left sm:gap-7"))}>
            {/* Avatar */}
            <motion.div
              variants={item}
              whileHover={{ scale: 1.05 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              className={cn("relative flex-shrink-0", bannerImage && "-mt-14 sm:-mt-16", bannerImage && !minimal && "sm:ml-6")}>
              <div className="absolute inset-0 rounded-full bg-primary/30 blur-xl opacity-50" aria-hidden />
              {/* Sized to balance the name/details block beside it (row layout) or below it */}
              <div className={cn("relative rounded-full bg-primary/10 ring-2 ring-primary/50 ring-offset-4 ring-offset-background flex items-center justify-center overflow-hidden shadow-xl",
                minimal ? "w-28 h-28" : bannerImage ? "w-28 h-28 sm:w-32 sm:h-32" : "w-28 h-28 sm:w-36 sm:h-36")}>
                {p.avatar
                  ? <img src={media(p.avatar)} alt={p.name} className="w-full h-full object-cover" />
                  : <span className={cn("font-bold font-serif text-primary", minimal ? "text-4xl" : "text-4xl sm:text-5xl")}>{initials}</span>}
              </div>
            </motion.div>


            <motion.div variants={item} className="flex-1 min-w-0">
              <h1 className="text-3xl sm:text-4xl font-bold font-serif text-foreground">{p.name}</h1>
              <p className="text-sm text-primary/90 font-medium">@{p.username}</p>
              {p.headline && <p className="text-base text-foreground/90 mt-1.5">{p.headline}</p>}
              <div className={cn("flex flex-wrap items-center gap-x-3", minimal ? "justify-center" : "justify-center sm:justify-start", "gap-y-1 mt-2 text-sm text-muted-foreground")}>
                {p.branch && <span className="inline-flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5" />{p.branch}</span>}
                {p.college_name && (
                  <span className="inline-flex items-center gap-1.5">
                    {p.college_logo_url
                      ? <img src={media(p.college_logo_url)} alt="" className="h-4 w-4 rounded-sm object-contain" />
                      : <School className="h-3.5 w-3.5" />}
                    {p.college_name}
                  </span>
                )}
                {p.passout_year && <span>Batch {p.passout_year}</span>}
                {p.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.location}</span>}
              </div>
              {openTo && (
                <span className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-success/10 border border-success/25 text-xs font-semibold text-success">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden /> Open to {openTo.toLowerCase()}
                </span>
              )}
            </motion.div>

            {/* Level + streak chips + share */}
            <motion.div variants={item} className={cn("flex flex-wrap items-center justify-center gap-2 flex-shrink-0", !minimal && bannerImage && "sm:justify-start")}>
              <motion.span
                whileHover={{ scale: 1.05 }}
                style={{ boxShadow: level.glow }}
                /* level colours are -400 shades tuned for dark backgrounds; text-foreground keeps the chip
                   readable in light/forced-light pages while the coloured glow still marks the level */
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-border text-sm font-medium text-foreground">
                {level.emoji} {level.name}
              </motion.span>
              {p.streak > 0 && (
                <motion.span whileHover={{ scale: 1.05 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-streak/10 border border-streak/20 text-sm font-medium text-streak">
                  <Flame className="h-3.5 w-3.5 flame-pulse" /> {p.streak}d
                </motion.span>
              )}
              {p.resume && (
                <motion.a href={`/u/${p.username}/resume`}
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:brightness-110 transition focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2">
                  <FileText className="h-3.5 w-3.5" /> Resume
                </motion.a>
              )}
              <ShareButton />
            </motion.div>
          </div>

          {minimal ? (
            <motion.p variants={item} className="mt-6 text-center text-sm text-muted-foreground">
              {stats.filter((s) => s.value > 0).map((s, i) => (
                <span key={s.label}>{i > 0 && <span aria-hidden> · </span>}
                  <span className="font-semibold text-foreground tabular-nums">{s.value.toLocaleString()}{s.suffix}</span> {s.label.toLowerCase()}
                </span>
              ))}
            </motion.p>
          ) : (
            <motion.div variants={item}
              className="grid grid-cols-2 sm:grid-cols-4 mt-8 rounded-2xl border border-border bg-card/80 backdrop-blur-sm overflow-hidden shadow-sm">
              {stats.map((s, i) => (
                <div key={s.label} className={cn("px-3 py-4 text-center transition-colors hover:bg-primary/5", statBorders[i])}>
                  <s.icon className="h-4 w-4 mx-auto text-primary mb-1.5" />
                  <p className="text-2xl font-bold font-serif text-foreground leading-none tabular-nums">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1.5 uppercase tracking-wider">{s.label}</p>
                </div>
              ))}
            </motion.div>
          )}
        </motion.div>
      </div>

      <div className={cn("mx-auto px-5 sm:px-8 py-10 space-y-12", width)}>
        {design.section_order.map((section) => <Fragment key={section}>{blocks[section]}</Fragment>)}

        {/* Empty state */}
        {connected.length === 0 && !hasAchievements && !hasContact && totalSolved === 0 && !hasCareer && (
          <div className="text-center py-12 text-muted-foreground">
            <Code2 className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">This portfolio is just getting started.</p>
          </div>
        )}

        {/* Footer */}
        <div className="pt-6 border-t border-border text-center">
          <a href="https://www.careerezi.com" className="text-xs text-muted-foreground hover:text-primary transition-colors">
            Powered by <span className="font-semibold gradient-text">CareerEzi</span>
          </a>
        </div>
      </div>
    </main>
    </DesignContext.Provider>
  )
}

// ─── Presentational helpers ─────────────────────────────────────────────────
// Two masks intersected: soft left/right edges, and a long fade to transparent at the bottom.
const BANNER_FADE = [
  "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
  "linear-gradient(to bottom, black 45%, transparent 100%)",
].join(", ")

const DesignContext = createContext<Design>(normalizeDesign(null))

// Hero backdrop patterns — all drawn from tokens, so they follow the accent and theme.
function HeroBackdrop({ pattern }: { pattern: BannerPattern }) {
  const fade = "radial-gradient(ellipse 85% 75% at 50% 0%, black 25%, transparent 78%)"
  if (pattern === "none") return null
  if (pattern === "aurora") {
    return (
      <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-24 w-[520px] h-[360px] rounded-full blur-3xl opacity-60"
          style={{ background: "color-mix(in oklab, var(--primary) 28%, transparent)" }} />
        <div className="absolute -top-32 right-[-120px] w-[480px] h-[340px] rounded-full blur-3xl opacity-50"
          style={{ background: "color-mix(in oklab, var(--coding) 24%, transparent)" }} />
      </div>
    )
  }
  const backgroundImage = pattern === "dots"
    ? "radial-gradient(color-mix(in oklab, var(--primary) 45%, transparent) 1.2px, transparent 1.6px)"
    : "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)"
  return (
    <>
      <div aria-hidden className={cn("absolute inset-0 pointer-events-none", pattern === "grid" ? "opacity-40 dark:opacity-25" : "opacity-60")}
        style={{ backgroundImage, backgroundSize: pattern === "dots" ? "18px 18px" : "36px 36px", maskImage: fade, WebkitMaskImage: fade }} />
      <div aria-hidden className="absolute -top-36 left-1/2 -translate-x-1/2 w-[580px] h-[320px] rounded-full bg-primary/10 blur-3xl pointer-events-none" />
    </>
  )
}

function Section({ eyebrow, title, subtitle, children }: {
  eyebrow: string; title: string; subtitle?: string; children: ReactNode
}) {
  const { layout } = useContext(DesignContext)
  return (
    <motion.section {...reveal}>
      <motion.div variants={item} className="mb-5">
        <div className="flex items-center gap-4">
          <div>
            {layout === "developer" ? (
              <p className="text-[12px] font-mono text-primary">{"// "}{eyebrow.toLowerCase()}</p>
            ) : layout === "classic" ? (
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
            ) : null}
            <h2 className={cn("font-bold font-serif text-foreground leading-tight", layout === "minimal" ? "text-lg" : "text-xl mt-0.5")}>{title}</h2>
          </div>
          <div className="flex-1 h-px bg-border" aria-hidden />
        </div>
        {subtitle && <p className="text-xs text-muted-foreground mt-1.5">{subtitle}</p>}
      </motion.div>
      {children}
    </motion.section>
  )
}

function Chip({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.span
      whileHover={{ scale: 1.06, y: -2 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
      className={cn("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-medium text-foreground cursor-default", className)}>
      {children}
    </motion.span>
  )
}

function ContactLink({ href, icon: Icon, iconClass, label }: {
  href: string; icon: LucideIcon; iconClass?: string; label: string
}) {
  return (
    <motion.a href={href} target="_blank" rel="noopener noreferrer"
      whileHover={{ y: -3, scale: 1.03 }} whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 350, damping: 18 }}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border border-border hover:border-primary/40 transition-colors text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2">
      <Icon className={cn("h-4 w-4", iconClass)} /> {label} <ExternalLink className="h-3 w-3 opacity-60" />
    </motion.a>
  )
}

const PLATFORM_THEME: Record<string, { gradient: string; icon: LucideIcon; label: string }> = {
  github:     { gradient: "linear-gradient(135deg, #2b3137 0%, #57606a 100%)", icon: Github,   label: "GitHub" },
  leetcode:   { gradient: "linear-gradient(135deg, #ffa116 0%, #e8870b 100%)", icon: Code2,    label: "LeetCode" },
  hackerrank: { gradient: "linear-gradient(135deg, #00b74a 0%, #00892f 100%)", icon: Terminal, label: "HackerRank" },
}

function CardShell({ platform, title, username, profileUrl, subtitle, avatarUrl, children }: {
  platform: string; title: string; username: string; profileUrl: string
  subtitle?: string | null; avatarUrl?: string | null; children: ReactNode
}) {
  const theme = PLATFORM_THEME[platform]
  const Icon = theme?.icon ?? Code2
  return (
    <div className="h-full rounded-2xl border border-border bg-card overflow-hidden flex flex-col shadow-sm hover:shadow-xl transition-shadow">
      <div className="relative px-4 min-h-[88px] flex items-center" style={{ background: theme?.gradient }}>
        <a href={profileUrl} target="_blank" rel="noopener noreferrer"
          className="absolute top-3 right-3 text-white/80 hover:text-white transition-colors">
          <Icon className="h-6 w-6" />
        </a>
        <div className="flex items-center gap-3 pr-9 w-full">
          {avatarUrl
            ? <img src={avatarUrl} alt="" className="w-11 h-11 rounded-full ring-2 ring-white/40 flex-shrink-0" />
            : <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0"><Icon className="h-5 w-5 text-white" /></div>}
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/75 leading-none mb-0.5">
              {theme?.label ?? platform}
            </p>
            <p className="font-semibold text-white truncate leading-tight">{title}</p>
            <a href={profileUrl} target="_blank" rel="noopener noreferrer"
              className="text-white/85 hover:text-white text-xs inline-flex items-center gap-0.5">
              @{username} <ExternalLink className="h-3 w-3" />
            </a>
            {subtitle && <p className="text-[11px] text-white/70 truncate mt-0.5">{subtitle}</p>}
          </div>
        </div>
      </div>
      <div className="p-4 space-y-3 flex-1">{children}</div>
    </div>
  )
}

function Tiles({ tiles }: { tiles: { icon: LucideIcon; label: string; value: number | null }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {tiles.map((m) => (
        <div key={m.label} className="rounded-lg bg-background/50 border border-border/60 px-3 py-2 text-center transition-colors hover:border-primary/30">
          <m.icon className="h-3.5 w-3.5 mx-auto text-primary mb-1" />
          <p className="text-base font-bold font-serif text-foreground leading-none">
            {m.value === null ? "—" : m.value.toLocaleString()}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">{m.label}</p>
        </div>
      ))}
    </div>
  )
}

function GithubCard({ p }: { p: CodingProfile }) {
  const s = p.stats!
  return (
    <CardShell platform="github" title={s.name || p.username} username={p.username}
      profileUrl={p.profile_url || `https://github.com/${p.username}`} subtitle={s.bio} avatarUrl={s.avatar_url}>
      <Tiles tiles={[
        { icon: FolderGit2, label: "Repos", value: s.public_repos ?? 0 },
        { icon: Star, label: "Stars", value: s.total_stars ?? 0 },
        { icon: Users, label: "Followers", value: s.followers ?? 0 },
      ]} />
      {!!s.top_languages?.length && (
        <div className="flex flex-wrap gap-1.5">
          {s.top_languages.map((l) => (
            <span key={l} className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">{l}</span>
          ))}
        </div>
      )}
    </CardShell>
  )
}

function LeetcodeCard({ p }: { p: CodingProfile }) {
  const s = p.stats!
  const diffs = [
    { label: "Easy", solved: s.easy_solved ?? 0, total: s.easy_total ?? 0, color: "bg-success" },
    { label: "Medium", solved: s.medium_solved ?? 0, total: s.medium_total ?? 0, color: "bg-warning" },
    { label: "Hard", solved: s.hard_solved ?? 0, total: s.hard_total ?? 0, color: "bg-danger" },
  ]
  return (
    <CardShell platform="leetcode" title={s.name || p.username} username={p.username}
      profileUrl={p.profile_url || `https://leetcode.com/${p.username}/`} subtitle={s.country} avatarUrl={s.avatar_url}>
      <Tiles tiles={[
        { icon: Target, label: "Solved", value: s.total_solved ?? 0 },
        { icon: Users, label: "Ranking", value: s.ranking ?? 0 },
        { icon: Trophy, label: "Contest", value: s.contest_rating ?? null },
      ]} />
      <div className="space-y-2">
        {diffs.map((d) => (
          <div key={d.label} className="flex items-center gap-2">
            <span className="text-[11px] text-muted-foreground w-14 flex-shrink-0">{d.label}</span>
            <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
              <motion.div className={cn("h-full rounded-full", d.color)}
                initial={{ width: 0 }}
                whileInView={{ width: d.total ? `${Math.min(100, (d.solved / d.total) * 100)}%` : "0%" }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, ease: "easeOut" }} />
            </div>
            <span className="text-[11px] font-medium text-foreground flex-shrink-0 w-16 text-right tabular-nums">{d.solved} / {d.total}</span>
          </div>
        ))}
      </div>
    </CardShell>
  )
}

function HackerrankCard({ p }: { p: CodingProfile }) {
  const s = p.stats!
  const badges = s.badges ?? []
  const subtitle = [s.level ? `Lvl ${s.level}` : null, s.country].filter(Boolean).join(" · ")
  return (
    <CardShell platform="hackerrank" title={s.name || p.username} username={p.username}
      profileUrl={p.profile_url || `https://www.hackerrank.com/profile/${p.username}`} subtitle={subtitle} avatarUrl={s.avatar_url}>
      <Tiles tiles={[
        { icon: Star, label: "Total Stars", value: s.total_stars ?? 0 },
        { icon: Award, label: "Badges", value: badges.length },
        { icon: Users, label: "Followers", value: s.followers ?? 0 },
      ]} />
      {!!badges.length && (
        <div className="space-y-1.5">
          {badges.slice(0, 6).map((b) => (
            <div key={b.name} className="flex items-center gap-2 text-xs rounded-lg px-2.5 py-1.5 bg-secondary/30">
              <span className="text-foreground truncate flex-1 min-w-0">{b.name}</span>
              <span className="flex items-center gap-0.5 text-warning flex-shrink-0">
                {Array.from({ length: Math.min(b.stars, 5) }).map((_, i) => <Star key={i} className="h-3 w-3 fill-warning" />)}
                {b.stars > 5 && <span className="text-[10px] ml-0.5">+{b.stars - 5}</span>}
              </span>
              <span className="text-muted-foreground flex-shrink-0 w-16 text-right tabular-nums">{b.solved}/{b.total}</span>
            </div>
          ))}
        </div>
      )}
    </CardShell>
  )
}

// ─── Career Profile sections ────────────────────────────────────────────────

function ProjectCard({ p }: { p: Omit<Project, "is_public" | "sort_order"> }) {
  const range = formatRange(p.start_date, p.end_date, p.is_ongoing)
  return (
    <motion.article variants={item} whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 280, damping: 20 }}
      className={cn("rounded-2xl border bg-card p-5 flex flex-col hover:shadow-lg transition-shadow",
        p.is_featured ? "sm:col-span-2 border-primary/30" : "border-border")}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif font-bold text-lg text-foreground leading-snug">{p.title}</h3>
        {p.is_featured && (
          <span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning/15 text-warning text-[11px] font-semibold">
            <Star className="h-3 w-3 fill-warning" /> Featured
          </span>
        )}
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
        {p.is_team
          ? <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />Team{p.team_size ? ` of ${p.team_size}` : ""}{p.role ? ` · ${p.role}` : ""}</span>
          : <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" />Solo project</span>}
        {range && <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{range}</span>}
      </p>
      {p.description && (
        <p className={cn("mt-3 text-sm leading-relaxed text-foreground/85 whitespace-pre-line", !p.is_featured && "line-clamp-5")}>
          {p.description}
        </p>
      )}
      {p.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {p.skills.map((sk) => (
            <span key={sk} className="px-2 py-0.5 rounded-md bg-secondary/70 text-xs font-medium text-foreground/80">{sk}</span>
          ))}
        </div>
      )}
      {(p.live_url || p.repo_url) && (
        <div className="mt-auto pt-4 flex flex-wrap gap-2">
          {p.live_url && (
            <a href={p.live_url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2">
              <ExternalLink className="h-3.5 w-3.5" /> Live demo
            </a>
          )}
          {p.repo_url && (
            <a href={p.repo_url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-secondary/60 text-foreground border border-border hover:border-primary/30 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2">
              <Github className="h-3.5 w-3.5" /> Source code
            </a>
          )}
        </div>
      )}
    </motion.article>
  )
}

function Timeline({ children }: { children: ReactNode }) {
  return <ol className="relative border-l border-border ml-2 space-y-6">{children}</ol>
}

function TimelineEntry({ icon: Icon, title, org, badge, meta, range, duration, children }: {
  icon: LucideIcon; title: string; org?: string | null; badge?: ReactNode; meta?: (string | null | undefined)[]
  range?: string; duration?: string; children?: ReactNode
}) {
  const metaText = (meta ?? []).filter(Boolean).join(" · ")
  return (
    <motion.li variants={item} className="pl-7 relative">
      <span className="absolute -left-[13px] top-0.5 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center" aria-hidden>
        <Icon className="h-3.5 w-3.5 text-primary" />
      </span>
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-x-4 gap-y-0.5">
        <h3 className="font-semibold text-foreground">{title}</h3>
        {range && (
          <p className="text-xs text-muted-foreground tabular-nums flex-shrink-0">
            {range}{duration && <span className="text-muted-foreground/70"> · {duration}</span>}
          </p>
        )}
      </div>
      {org && <p className="text-sm text-foreground/80 flex flex-wrap items-center gap-2">{org}{badge}</p>}
      {metaText && <p className="text-xs text-muted-foreground mt-0.5">{metaText}</p>}
      {children}
    </motion.li>
  )
}

function ExperienceEntry({ x }: { x: Omit<Experience, "is_public" | "sort_order"> }) {
  return (
    <TimelineEntry icon={Briefcase} title={x.role} org={x.company}
      meta={[EMPLOYMENT_TYPES.find((t) => t.value === x.employment_type)?.label, x.location]}
      range={formatRange(x.start_date, x.end_date, x.is_current)}
      duration={formatDuration(x.start_date, x.end_date, x.is_current)}>
      {x.description && <p className="mt-2 text-sm leading-relaxed text-foreground/85 whitespace-pre-line">{x.description}</p>}
    </TimelineEntry>
  )
}

function EducationEntry({ e }: { e: PublicEducation }) {
  const score = e.score
    ? e.score_type === "cgpa" ? `CGPA ${e.score}` : e.score_type === "percent" ? `${e.score}%` : e.score
    : null
  return (
    <TimelineEntry icon={GraduationCap}
      title={e.field ? `${e.field}` : EDUCATION_LEVEL_SHORT[e.level]}
      org={e.institution}
      badge={e.college_verified && (
        <span title="This student is enrolled at this college on CareerEzi"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success/10 text-success text-[11px] font-semibold">
          <ShieldCheck className="h-3 w-3" /> Verified college
        </span>
      )}
      meta={[e.field ? EDUCATION_LEVEL_SHORT[e.level] : null, e.board, score]}
      range={formatRange(e.start_date, e.end_date, e.is_current)} />
  )
}

function SkillGroups({ skills }: { skills: PublicSkill[] }) {
  const groups = SKILL_CATEGORIES
    .map((c) => ({ ...c, items: skills.filter((sk) => sk.category === c.value) }))
    .filter((g) => g.items.length)
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <motion.div key={g.value} variants={item}>
          {groups.length > 1 && <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{g.label}</p>}
          <ul className="flex flex-wrap gap-2">
            {g.items.map((sk) => (
              <li key={sk.id}>
                <Chip className={sk.verified_by ? "bg-success/10 border-success/25" : "bg-secondary/40 border-border"}>
                  {sk.verified_by && <BadgeCheck className="h-3.5 w-3.5 text-success" aria-hidden />}
                  <span title={sk.verified_by ?? undefined} tabIndex={sk.verified_by ? 0 : undefined}>{sk.name}</span>
                  {sk.verified_by && <span className="sr-only"> — verified: {sk.verified_by}</span>}
                </Chip>
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </div>
  )
}

const ACHIEVEMENT_ICON: Record<string, LucideIcon> = {
  hackathon: Trophy, award: Medal, leadership: Megaphone, publication: BookOpen,
  extracurricular: Sparkles, other: Star,
}

function AchievementEntry({ a }: { a: Omit<CareerAchievement, "is_public" | "sort_order"> }) {
  const Icon = ACHIEVEMENT_ICON[a.kind] ?? Star
  return (
    <motion.li variants={item} className="rounded-2xl border border-border bg-card p-4 flex gap-3">
      <span className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0" aria-hidden>
        <Icon className="h-4 w-4 text-primary" />
      </span>
      <div className="min-w-0">
        <h3 className="font-semibold text-foreground">{a.title}</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          {[ACHIEVEMENT_KINDS.find((k) => k.value === a.kind)?.label, a.organization, formatYM(a.date)].filter(Boolean).join(" · ")}
        </p>
        {a.description && <p className="mt-1.5 text-sm text-foreground/85 whitespace-pre-line">{a.description}</p>}
        {a.url && (
          <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1.5">
            Learn more <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </motion.li>
  )
}
