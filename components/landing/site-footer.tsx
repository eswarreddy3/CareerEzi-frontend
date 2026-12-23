"use client"

/**
 * Site-wide public footer, shared by the landing page and /about.
 *
 * Uses only the shared tokens (primary, card, border…), never the home page's
 * brand-* colours, because /about has no `.landing-home` wrapper.
 */

import Link from "next/link"
import { ArrowUpRight, Mail, MapPin, Twitter, Linkedin, Github } from "lucide-react"
import { Logo } from "@/components/logo"
import { LEGAL, LEGAL_LINKS } from "@/lib/legal"

const DEVELOPER_URL = "https://www.fynityinnovations.com/"

// Shown only once they have a real address; "#" links went nowhere.
const SOCIALS: { icon: React.ElementType; href: string; label: string }[] = [
  { icon: Linkedin, href: "", label: "LinkedIn" },
  { icon: Twitter,  href: "", label: "Twitter" },
  { icon: Github,   href: "", label: "GitHub" },
].filter((s) => s.href)

const LINK = "group inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"

function Arrow() {
  return <ArrowUpRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
}

// On the landing page a section link scrolls in place; on any other page it
// navigates to the landing page's section anchor.
function SectionLink({ id, onScrollTo, children }: {
  id: string; onScrollTo?: (id: string) => void; children: React.ReactNode
}) {
  if (onScrollTo) {
    return <button onClick={() => onScrollTo(id)} className={LINK}>{children}<Arrow /></button>
  }
  return <Link href={`/#${id}`} className={LINK}>{children}<Arrow /></Link>
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-foreground">{title}</h4>
      <ul className="space-y-3">{children}</ul>
    </div>
  )
}

export function SiteFooter({ onScrollTo, landing }: { onScrollTo?: (id: string) => void; landing?: "light" | "dark" }) {
  const ink = landing === "dark"
  const toTop = (e: React.MouseEvent) => {
    if (!onScrollTo) return // other pages: plain link to /
    e.preventDefault()
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <footer className="relative overflow-hidden border-t border-border bg-background px-4 pt-16 sm:px-6">
      <div className="relative mx-auto max-w-7xl">

        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          {/* Brand */}
          <div>
            <Link href="/" onClick={toTop} aria-label={`${LEGAL.product} home`} className="inline-block transition-opacity hover:opacity-80">
              {/* the PNG has ~25% empty space above and below the wordmark */}
              <Logo size={56} variant={ink ? "ink" : "default"} className="-my-3" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
              India&apos;s campus placement preparation platform. Learn, practise, sit exams and get hired, all in one place.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5 text-soft-foreground">
                <MapPin className="h-4 w-4 flex-shrink-0 text-primary" /> {LEGAL.address}
              </li>
              <li>
                <a href={`mailto:${LEGAL.supportEmail}`} className="flex items-center gap-2.5 text-soft-foreground transition-colors hover:text-primary">
                  <Mail className="h-4 w-4 flex-shrink-0 text-primary" /> {LEGAL.supportEmail}
                </a>
              </li>
            </ul>
            {SOCIALS.length > 0 && (
              <div className="mt-6 flex gap-2.5">
                {SOCIALS.map(({ icon: Icon, href, label }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary">
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <Column title="Platform">
              {[
                { label: "Features",     id: "features" },
                { label: "Online Exams", id: "exams" },
                { label: "AI Coach",     id: "ai" },
                { label: "For Colleges", id: "how-it-works" },
                { label: "Gamification", id: "gamification" },
              ].map(({ label, id }) => (
                <li key={id}><SectionLink id={id} onScrollTo={onScrollTo}>{label}</SectionLink></li>
              ))}
            </Column>
            <Column title="Company">
              <li><Link href="/about" className={LINK}>About us<Arrow /></Link></li>
              <li><SectionLink id="faq" onScrollTo={onScrollTo}>FAQs</SectionLink></li>
              <li><SectionLink id="contact" onScrollTo={onScrollTo}>Contact</SectionLink></li>
              <li><a href={`mailto:${LEGAL.supportEmail}`} className={LINK}>Help &amp; support<Arrow /></a></li>
            </Column>
            <Column title="Legal">
              {LEGAL_LINKS.map(({ href, label }) => (
                <li key={href}><Link href={href} className={LINK}>{label}<Arrow /></Link></li>
              ))}
            </Column>
          </div>
        </div>

        {/* Developer */}
        <a href={DEVELOPER_URL} target="_blank" rel="noopener noreferrer"
          className="group mt-14 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <span className="flex items-center gap-4">
            <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/fynity-mark.png" alt="Fynity Innovations logo" width={40} height={40} className="h-10 w-10 object-contain" />
            </span>
            <span>
              <span className="block text-xs text-muted-foreground">Designed &amp; developed by</span>
              <span className="block text-base font-bold text-foreground group-hover:text-primary sm:text-lg">{LEGAL.entity}</span>
            </span>
          </span>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold text-soft-foreground transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
            fynityinnovations.com <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </a>

        {/* Bottom bar */}
        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border py-6 text-xs text-muted-foreground sm:flex-row">
          <p>© 2026 {LEGAL.product}. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link href="/login" className="transition-colors hover:text-primary">Student login</Link>
            <span aria-hidden>·</span>
            <Link href="/login" className="transition-colors hover:text-primary">College admin login</Link>
            <span aria-hidden>·</span>
            <span>Made with ❤️ in India</span>
          </div>
        </div>
      </div>

      {/* Wordmark, cut off by the page edge */}
      <p aria-hidden className="pointer-events-none mx-auto -mb-[3vw] max-w-7xl select-none text-center font-serif text-[19vw] font-bold leading-[0.8] tracking-tighter text-foreground/[0.04] xl:text-[15rem]">
        {LEGAL.product}
      </p>
    </footer>
  )
}
