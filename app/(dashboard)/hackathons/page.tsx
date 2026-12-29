"use client"

import { useCallback, useEffect, useState } from "react"
import {
  ArrowDownUp, Calendar, CheckCircle2, ExternalLink, ListChecks, MapPin, Search, SearchX, Trophy, Users, Wifi,
} from "lucide-react"
import { toast } from "sonner"
import { AdminHero } from "@/components/admin-stat-card"
import { GlassCard } from "@/components/glass-card"
import { HackathonBadge, HackathonBanner } from "@/components/hackathon-art"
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

function timeLeft(iso: string) {
  const days = Math.floor((new Date(iso).getTime() - Date.now()) / 86_400_000)
  return {
    text: days < 1 ? "Last 24 hours" : `${days} day${days === 1 ? "" : "s"} left`,
    chip: days < 3 ? "bg-red-600 text-white" : days < 7 ? "bg-amber-400 text-black" : "bg-black/45 text-white",
  }
}

function teamSize(h: Hackathon) {
  if (!h.team_max) return null
  if (h.team_max === 1) return "Individual"
  return h.team_min && h.team_min !== h.team_max ? `Team of ${h.team_min}–${h.team_max}` : `Team of ${h.team_max}`
}

function DidYouRegister({ onAnswer, className }: { onAnswer: (yes: boolean) => void; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 rounded-lg bg-warning/10 border border-warning/25 pl-3 pr-1.5 py-1.5 text-xs", className)}>
      <span className="text-foreground font-medium flex-1">Did you register?</span>
      <Button size="sm" variant="outline" className="h-7" onClick={() => onAnswer(true)}>Yes</Button>
      <Button size="sm" variant="ghost" className="h-7" onClick={() => onAnswer(false)}>No</Button>
    </div>
  )
}

function HackathonCard({ h, onRegister, onAnswer }: {
  h: Hackathon; onRegister: () => void; onAnswer: (yes: boolean) => void
}) {
  const left = timeLeft(h.registration_ends_at)
  const team = teamSize(h)
  const place = [h.city, h.state].filter(Boolean).join(", ") || "Place on the event page"
  const PlaceIcon = h.mode === "online" ? Wifi : MapPin
  return (
    <GlassCard className="group flex flex-col h-full p-0 overflow-hidden transition duration-300 hover:border-primary/40 hover:shadow-lg motion-safe:hover:-translate-y-1">
      <HackathonBanner title={h.title} organiser={h.organiser}>
        <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", left.chip)}>{left.text}</span>
        {h.is_paid != null && <span className="rounded-full px-2.5 py-1 text-[11px] font-medium bg-black/45 text-white">{h.is_paid ? "Entry fee" : "Free entry"}</span>}
      </HackathonBanner>
      <div className="flex flex-col gap-4 flex-1 p-5">
      <div>
        <h2 className="font-semibold text-foreground leading-snug break-words line-clamp-2" title={h.title}>{h.title}</h2>
        {h.organiser && <p className="text-sm text-soft-foreground mt-1 line-clamp-1" title={h.organiser}>{h.organiser}</p>}
      </div>

      <div className="space-y-2 text-xs text-soft-foreground">
        <p className="flex items-center gap-2">
          <PlaceIcon className="h-3.5 w-3.5 shrink-0" /> {h.mode === "online" ? "Online" : `${MODE[h.mode]} · ${place}`}
        </p>
        <p className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          Register by {formatDay(h.registration_ends_at)}{h.starts_at && ` · starts ${formatDay(h.starts_at)}`}
        </p>
        {team && <p className="flex items-center gap-2"><Users className="h-3.5 w-3.5 shrink-0" /> {team}</p>}
        {h.prize_inr && (
          <p className="flex items-center gap-2 text-foreground font-medium">
            <Trophy className="h-3.5 w-3.5 shrink-0 text-warning" /> ₹{h.prize_inr.toLocaleString("en-IN")} in cash prizes
          </p>
        )}
      </div>

      <div className="mt-auto space-y-3">
        {h.application && !h.application.confirmed && <DidYouRegister onAnswer={onAnswer} />}
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="text-xs text-muted-foreground">via {h.source_label}</span>
          <Button size="sm" className="gap-1.5" variant={h.application ? "outline" : "default"} onClick={onRegister}
            title={h.application ? "Open the organiser's page again" : "Opens the organiser's page"}>
            {h.application?.confirmed ? <><CheckCircle2 className="h-4 w-4 text-success" /> Registered</>
              : <>{h.application ? "Open again" : "Register"} <ExternalLink className="h-3.5 w-3.5" /></>}
          </Button>
        </div>
      </div>
      </div>
    </GlassCard>
  )
}

function Empty({ icon: Icon, title, children }: { icon: typeof Trophy; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
      <Icon className="h-12 w-12 text-muted-foreground/30" />
      <p className="text-lg font-medium text-foreground">{title}</p>
      {children}
    </div>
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
  const clear = () => { setQ(""); setQuery(""); setFilters(NO_FILTERS); setPage(1) }
  const pill = (label: string, on: boolean, onClick: () => void) => (
    <button key={label} onClick={onClick} aria-pressed={on}
      className={cn("px-3 py-1.5 rounded-lg text-xs font-medium border transition-all whitespace-nowrap",
        on ? "bg-primary/15 border-primary/40 text-primary" : "bg-secondary/40 border-border text-soft-foreground hover:text-foreground")}>
      {label}
    </button>
  )
  const pick = (key: "city" | "sort", label: string, icon: React.ReactNode, options: [string, string][]) => !mounted ? <Skeleton className="h-9 w-full sm:w-[180px]" /> : (
    <Select value={filters[key]} onValueChange={(v) => setFilter(key, v)}>
      <SelectTrigger aria-label={label} className="w-full sm:w-[180px] bg-secondary/50">{icon}<SelectValue /></SelectTrigger>
      <SelectContent>{options.map(([value, text]) => <SelectItem key={value} value={value}>{text}</SelectItem>)}</SelectContent>
    </Select>
  )

  return (
    <div className="space-y-6">
      <AdminHero icon={Trophy} title="Hackathons" subtitle="Find hackathons across India and online, and register on the organiser's page" />

      <div className="flex gap-2">
        {([["browse", "Browse", Trophy], ["mine", "My hackathons", ListChecks]] as const).map(([key, label, Icon]) => (
          <button key={key} onClick={() => setView(key)} aria-pressed={view === key}
            className={cn("px-4 py-2 rounded-xl text-sm font-medium border transition-all flex items-center gap-2",
              view === key ? "bg-primary/15 border-primary/40 text-primary" : "bg-secondary/40 border-border text-soft-foreground hover:text-foreground")}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {view === "browse" && (
        <GlassCard className="space-y-3 p-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input aria-label="Search hackathons" placeholder="Search hackathon or organiser…" className="pl-9 bg-secondary/50" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              {pick("city", "City", <MapPin className="h-3.5 w-3.5 text-muted-foreground" />, [["all", "All cities"], ...(data?.cities ?? []).map((c): [string, string] => [c, c])])}
              {pick("sort", "Sort by", <ArrowDownUp className="h-3.5 w-3.5 text-muted-foreground" />, [["closing", "Closing first"], ["newest", "Newest first"]])}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pill("All", filters.mode === "all", () => setFilter("mode", "all"))}
            {(["online", "offline", "hybrid"] as const).map((m) => pill(MODE[m], filters.mode === m, () => setFilter("mode", m)))}
            <span className="hidden sm:block w-px h-5 bg-border mx-1" aria-hidden />
            {pill("Free entry", filters.fee === "free", () => setFilter("fee", filters.fee === "free" ? "all" : "free"))}
            {pill("Closing this week", filters.closing === "7", () => setFilter("closing", filters.closing === "7" ? "all" : "7"))}
          </div>
        </GlassCard>
      )}

      {view === "browse" && !failed && !!data?.total && (
        <div className="flex items-center gap-3 text-sm text-soft-foreground">
          {data.total} hackathon{data.total === 1 ? "" : "s"} open
          {filtered && <button onClick={clear} className="text-primary hover:underline text-xs">Clear filters</button>}
        </div>
      )}

      {failed ? (
        <div className="py-16 text-center space-y-3">
          <p className="text-sm text-soft-foreground">Hackathons couldn&apos;t be loaded.</p>
          <Button variant="outline" onClick={() => load()}>Try again</Button>
        </div>
      ) : view === "mine" ? (
        loading && !mine ? <Skeleton className="h-40 w-full" /> : !mine?.length ? (
          <Empty icon={ListChecks} title="No hackathons yet">
            <p className="text-sm text-soft-foreground">The ones you open from Browse are kept here.</p>
            <Button variant="outline" onClick={() => setView("browse")}>Browse hackathons</Button>
          </Empty>
        ) : (
          <div className="space-y-3">
            {mine.map((a) => (
              <GlassCard key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4">
                <HackathonBadge title={a.title} organiser={a.organiser} className="self-start sm:self-center" />
                <div className="flex-1 min-w-0">
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground hover:underline break-words">{a.title}</a>
                  <p className="text-xs text-soft-foreground mt-0.5">
                    {[a.organiser, `via ${a.source_label}`, `opened ${formatDay(a.opened_at)}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {a.confirmed ? <span className="chip chip-success text-xs self-start sm:self-center">Registered</span>
                  : <DidYouRegister className="sm:w-64" onAnswer={(yes) => answer(a, yes)} />}
              </GlassCard>
            ))}
          </div>
        )
      ) : loading && !data ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64 w-full" />)}</div>
      ) : !data?.hackathons.length ? (
        <Empty icon={filtered ? SearchX : Trophy} title={filtered ? "No hackathons match these filters" : "No open hackathons right now"}>
          {filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : <p className="text-sm text-soft-foreground">New ones are added through the day, so check back soon.</p>}
        </Empty>
      ) : (
        <>
          <div className={cn("grid sm:grid-cols-2 xl:grid-cols-3 gap-4", loading && "opacity-60")}>
            {data.hackathons.map((h) => (
              <HackathonCard key={h.id} h={h} onRegister={() => register(h)} onAnswer={(yes) => h.application && answer(h.application, yes)} />
            ))}
          </div>
          <PaginationBar page={data.page} pages={data.pages} total={data.total} pageSize={data.per_page} onPageChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }) }} itemLabel="hackathons" disabled={loading} />
        </>
      )}

      <p className="text-xs text-muted-foreground">Your college&apos;s admins can see the hackathons you open or register for here.</p>
    </div>
  )
}
