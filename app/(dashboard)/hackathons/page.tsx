"use client"

import { useCallback, useEffect, useState } from "react"
import { Calendar, Clock, ExternalLink, IndianRupee, MapPin, Search, Trophy, Users } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { PaginationBar } from "@/components/pagination-bar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  confirmRegistration, fetchHackathons, fetchMyHackathons, formatDay, openRegistration,
  type Hackathon, type HackathonApplication, type HackathonPage,
} from "@/lib/hackathons"
import { cn } from "@/lib/utils"

const MODE = { online: "Online", offline: "In person", hybrid: "Hybrid" }
const NO_FILTERS = { mode: "all", city: "all", fee: "all", closing: "all", sort: "closing" }

function daysLeft(iso: string) {
  const days = Math.floor((new Date(iso).getTime() - Date.now()) / 86_400_000)
  return days < 1 ? "closes within 24 hours" : `${days} day${days === 1 ? "" : "s"} left`
}

function teamSize(h: Hackathon) {
  if (!h.team_max) return null
  if (h.team_max === 1) return "Individual"
  return h.team_min && h.team_min !== h.team_max ? `Team of ${h.team_min}–${h.team_max}` : `Team of ${h.team_max}`
}

function DidYouRegister({ onAnswer }: { onAnswer: (yes: boolean) => void }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-soft-foreground flex-1">Did you register?</span>
      <Button size="sm" variant="outline" onClick={() => onAnswer(true)}>Yes</Button>
      <Button size="sm" variant="ghost" onClick={() => onAnswer(false)}>No</Button>
    </div>
  )
}

function HackathonCard({ h, onRegister, onAnswer }: {
  h: Hackathon; onRegister: () => void; onAnswer: (yes: boolean) => void
}) {
  const place = h.mode === "online" ? null : [h.city, h.state].filter(Boolean).join(", ") || "Place on the event page"
  const team = teamSize(h)
  return (
    <GlassCard className="flex flex-col gap-3 h-full">
      <div>
        <h2 className="font-semibold text-foreground leading-snug break-words">{h.title}</h2>
        {h.organiser && <p className="text-sm text-soft-foreground mt-0.5">{h.organiser}</p>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="chip chip-primary text-[11px]">{MODE[h.mode]}</span>
        {h.is_paid != null && (
          <span className={cn("chip text-[11px]", h.is_paid ? "chip-warning" : "chip-success")}>{h.is_paid ? "Entry fee" : "Free"}</span>
        )}
      </div>
      <div className="space-y-1.5 text-xs text-soft-foreground">
        {place && <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0" /> {place}</p>}
        <p className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0" /> Register by {formatDay(h.registration_ends_at)} · {daysLeft(h.registration_ends_at)}
        </p>
        {h.starts_at && <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 shrink-0" /> Starts {formatDay(h.starts_at)}</p>}
        {team && <p className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 shrink-0" /> {team}</p>}
        {h.prize_inr && (
          <p className="flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5 shrink-0" /> {h.prize_inr.toLocaleString("en-IN")} in cash prizes</p>
        )}
      </div>
      <div className="mt-auto pt-2 space-y-2">
        {h.application && !h.application.confirmed && <DidYouRegister onAnswer={onAnswer} />}
        <Button className="w-full gap-2" variant={h.application ? "outline" : "default"} onClick={onRegister}>
          {h.application?.confirmed ? "Registered · open again" : h.application ? "Open again" : "Register"} <ExternalLink className="h-4 w-4" />
        </Button>
        <p className="text-[11px] text-muted-foreground text-center">Source: {h.source_label}</p>
      </div>
    </GlassCard>
  )
}

export default function HackathonsPage() {
  const [view, setView] = useState<"browse" | "mine">("browse")
  const [data, setData] = useState<HackathonPage | null>(null)
  const [mine, setMine] = useState<HackathonApplication[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [q, setQ] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  // Radix gives each select a generated id, which can differ between server and browser: draw them in the browser only
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const t = setTimeout(() => { setQuery(q.trim()); setPage(1) }, 350)
    return () => clearTimeout(t)
  }, [q])

  const load = useCallback(() => {
    let live = true
    setLoading(true)
    setFailed(false)
    const picked = Object.fromEntries(Object.entries(filters).map(([k, v]) => [k, v === "all" ? "" : v]))
    const request = view === "browse"
      ? fetchHackathons({ ...picked, q: query, page, per_page: 12 }).then((d) => { if (live) setData(d) })
      : fetchMyHackathons().then((d) => { if (live) setMine(d) })
    request.catch(() => { if (live) setFailed(true) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [view, filters, query, page])
  useEffect(() => load(), [load])

  const setFilter = (key: keyof typeof NO_FILTERS, value: string) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1) }
  const setApplication = (hackathonId: number | null, application: HackathonApplication | null) =>
    setData((d) => d && { ...d, hackathons: d.hackathons.map((h) => (h.id === hackathonId ? { ...h, application } : h)) })

  const register = async (h: Hackathon) => {
    window.open(h.url, "_blank", "noopener,noreferrer")       // before the request: browsers block a later pop-up
    try {
      setApplication(h.id, await openRegistration(h.id))
    } catch {
      toast.error("The page opened, but it couldn't be saved to My hackathons")
    }
  }

  const answer = async (a: HackathonApplication, yes: boolean) => {
    try {
      const saved = await confirmRegistration(a.id, yes)
      setApplication(a.hackathon_id, saved)
      setMine((rows) => rows && (saved ? rows.map((r) => (r.id === a.id ? saved : r)) : rows.filter((r) => r.id !== a.id)))
    } catch {
      toast.error("Couldn't save your answer. Please try again.")
    }
  }

  const filtered = query !== "" || JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)
  const pick = (key: keyof typeof NO_FILTERS, label: string, options: [string, string][]) => !mounted ? <Skeleton className="h-9 w-full" /> : (
    <Select value={filters[key]} onValueChange={(v) => setFilter(key, v)}>
      <SelectTrigger aria-label={label} className="w-full bg-secondary/50"><SelectValue /></SelectTrigger>
      <SelectContent>{options.map(([value, text]) => <SelectItem key={value} value={value}>{text}</SelectItem>)}</SelectContent>
    </Select>
  )

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-serif font-bold text-foreground flex items-center gap-2"><Trophy className="h-6 w-6 text-primary" /> Hackathons</h1>
        <p className="text-sm text-soft-foreground mt-1">
          Hackathons in India and online. You register on the organiser&apos;s page, so check the details there.
        </p>
        <p className="text-xs text-muted-foreground mt-1">Your college&apos;s admins can see the hackathons you open or register for here.</p>
      </div>

      <div className="flex gap-2">
        {([["browse", "Browse"], ["mine", "My hackathons"]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setView(key)} aria-pressed={view === key}
            className={cn("px-4 py-2 rounded-lg text-sm font-medium border transition-all",
              view === key ? "bg-primary/15 border-primary/40 text-primary" : "bg-secondary/30 border-border text-muted-foreground hover:text-foreground")}>
            {label}
          </button>
        ))}
      </div>

      {view === "browse" && (
        <GlassCard className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input aria-label="Search hackathons" placeholder="Search hackathon or organiser…" className="pl-9 bg-secondary/50" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
            {pick("mode", "Mode", [["all", "Online and in person"], ["online", "Online"], ["offline", "In person"], ["hybrid", "Hybrid"]])}
            {pick("city", "City", [["all", "All cities"], ...(data?.cities ?? []).map((c): [string, string] => [c, c])])}
            {pick("fee", "Entry fee", [["all", "Free and paid"], ["free", "Free"], ["paid", "Entry fee"]])}
            {pick("closing", "Closing", [["all", "Any deadline"], ["3", "Closing in 3 days"], ["7", "Closing in 7 days"], ["30", "Closing in 30 days"]])}
            {pick("sort", "Sort by", [["closing", "Closing soonest"], ["newest", "Newest first"]])}
          </div>
        </GlassCard>
      )}

      {failed ? (
        <div className="py-16 text-center space-y-3">
          <p className="text-sm text-soft-foreground">Hackathons couldn&apos;t be loaded.</p>
          <Button variant="outline" onClick={() => load()}>Try again</Button>
        </div>
      ) : view === "mine" ? (
        loading && !mine ? <Skeleton className="h-40 w-full" /> : !mine?.length ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Hackathons you open from Browse are kept here.</p>
        ) : (
          <div className="space-y-3">
            {mine.map((a) => (
              <GlassCard key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground hover:underline break-words">{a.title}</a>
                  <p className="text-xs text-soft-foreground mt-0.5">
                    {[a.organiser, `via ${a.source_label}`, `opened ${formatDay(a.opened_at)}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {a.confirmed ? <span className="chip chip-success text-xs self-start sm:self-center">Registered</span>
                  : <DidYouRegister onAnswer={(yes) => answer(a, yes)} />}
              </GlassCard>
            ))}
          </div>
        )
      ) : loading && !data ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64 w-full" />)}</div>
      ) : !data?.hackathons.length ? (
        <div className="py-16 text-center space-y-3">
          <p className="text-sm text-soft-foreground">{filtered ? "No hackathons match these filters." : "No open hackathons right now. Check back soon."}</p>
          {filtered && <Button variant="outline" onClick={() => { setQ(""); setQuery(""); setFilters(NO_FILTERS); setPage(1) }}>Clear filters</Button>}
        </div>
      ) : (
        <>
          <div className={cn("grid sm:grid-cols-2 xl:grid-cols-3 gap-4", loading && "opacity-60")}>
            {data.hackathons.map((h) => (
              <HackathonCard key={h.id} h={h} onRegister={() => register(h)} onAnswer={(yes) => h.application && answer(h.application, yes)} />
            ))}
          </div>
          <PaginationBar page={data.page} pages={data.pages} total={data.total} pageSize={data.per_page} onPageChange={setPage} itemLabel="hackathons" disabled={loading} />
        </>
      )}
    </div>
  )
}
