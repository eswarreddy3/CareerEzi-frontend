"use client"

import { useCallback, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { GlassCard } from "@/components/glass-card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { PaginationBar } from "@/components/pagination-bar"
import { FilterSelect } from "@/components/admin/filter-select"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { MessageSquare, Search, Star, Loader2, Building2, GraduationCap, Download, X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import { useBranches } from "@/lib/branches"

interface FeedbackItem {
  id: number
  title: string
  message: string
  category: string
  rating: number | null
  created_at: string
  student: {
    id: number
    name: string
    email: string
    roll_number: string
    branch: string
    section: string
    college: string
  }
}

interface FeedbackStats { avg_rating: number | null; bug: number; feature: number }

const NO_FILTERS = {
  search: "", category: "all", rating: "all", college_id: "all", branch: "all", date_from: "", date_to: "",
}
type Filters = typeof NO_FILTERS

/** Only the filters that are set, as the API takes them. */
function queryOf(filters: Filters): Record<string, string> {
  return Object.fromEntries(Object.entries(filters).filter(([, v]) => v && v !== "all"))
}

const RATING_OPTIONS = [
  ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? "s" : ""}` })),
  { value: "none", label: "No rating" },
]

const CATEGORY_COLORS: Record<string, string> = {
  general:  "bg-primary/15 text-primary border-primary/30",
  bug:      "bg-danger/15 text-danger border-danger/30",
  feature:  "bg-coding/15 text-coding border-coding/30",
  content:  "bg-success/15 text-success border-success/30",
  ui:       "bg-coral/15 text-coral border-coral/30",
  other:    "bg-secondary text-muted-foreground border-border",
}

const CATEGORY_LABELS: Record<string, string> = {
  general: "General", bug: "Bug Report", feature: "Feature Request",
  content: "Content", ui: "UI / Design", other: "Other",
}

function StarRating({ rating }: { rating: number | null }) {
  if (!rating) return <span className="text-xs text-muted-foreground/50">No rating</span>
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(n => (
        <Star key={n} className={cn("h-3.5 w-3.5", n <= rating ? "fill-warning text-warning" : "text-muted-foreground/20")} />
      ))}
    </div>
  )
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

export default function SuperAdminFeedbackPage() {
  const [items,    setItems]    = useState<FeedbackItem[]>([])
  const [total,    setTotal]    = useState(0)
  const [pages,    setPages]    = useState(1)
  const [stats,    setStats]    = useState<FeedbackStats>({ avg_rating: null, bug: 0, feature: 0 })
  const [colleges, setColleges] = useState<{ id: number; name: string }[]>([])
  const [loading,  setLoading]  = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [searchInput, setSearchInput] = useState("")
  const [filters,  setFilters]  = useState<Filters>(NO_FILTERS)
  const [page,     setPage]     = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [expanded, setExpanded] = useState<number | null>(null)
  const { names: branchNames } = useBranches(filters.college_id === "all" ? null : Number(filters.college_id))

  // Any filter change goes back to page 1
  const change = useCallback((next: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...next }))
    setPage(1)
  }, [])

  useEffect(() => {
    const search = searchInput.trim()
    if (search === filters.search) return
    const t = setTimeout(() => change({ search }), 300)
    return () => clearTimeout(t)
  }, [searchInput, filters.search, change])

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    api.get("/super-admin/feedback", { params: { ...queryOf(filters), page, per_page: pageSize }, signal: ctrl.signal })
      .then(({ data }) => {
        setItems(data.feedback)
        setTotal(data.total)
        setPages(data.pages)
        setStats(data.stats)
        setExpanded(null)
        setLoading(false)
      })
      .catch(() => {
        if (ctrl.signal.aborted) return
        toast.error("Failed to load feedback")
        setLoading(false)
      })
    return () => ctrl.abort()
  }, [filters, page, pageSize])

  useEffect(() => {
    api.get("/super-admin/colleges", { params: { per_page: 100 } })
      .then((r) => setColleges(r.data.colleges))
      .catch(() => {})
  }, [])

  const hasFilters = searchInput !== "" || Object.keys(queryOf(filters)).length > 0

  const download = async () => {
    setDownloading(true)
    try {
      const params = queryOf({ ...filters, search: searchInput.trim() })
      const { data } = await api.get("/super-admin/feedback/export", { params, responseType: "blob" })
      const url = URL.createObjectURL(data as Blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "student_feedback.csv"
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Could not download the feedback. Please try again.")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Student Feedback</h1>
          <p className="text-muted-foreground mt-1">All feedback submitted by students across colleges</p>
        </div>
        <Button
          variant="outline"
          className="border-primary/30 text-primary hover:bg-primary/10"
          onClick={download}
          disabled={downloading || loading || total === 0}
          title={hasFilters ? "Download all feedback matching the filters" : "Download all feedback"}
        >
          {downloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
          Download CSV
        </Button>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total",      value: total,      color: "text-primary",   bg: "bg-primary/10 border-primary/20" },
          { label: "Avg Rating", value: stats.avg_rating ? `★ ${stats.avg_rating.toFixed(1)}` : "—", color: "text-warning", bg: "bg-warning/10 border-warning/20" },
          { label: "Bug Reports",   value: stats.bug,     color: "text-danger",    bg: "bg-danger/10 border-danger/20" },
          { label: "Feature Reqs", value: stats.feature, color: "text-coding", bg: "bg-coding/10 border-coding/20" },
        ].map(s => (
          <motion.div key={s.label}
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className={`flex items-center gap-3 p-3 rounded-xl border ${s.bg}`}
          >
            <div>
              <p className={`text-lg font-bold leading-tight ${s.color}`}>{loading ? "—" : s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <GlassCard>
        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-5">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search name, email, roll no, title, message..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              className="pl-10 bg-secondary/50 border-border text-foreground"
            />
          </div>
          <FilterSelect
            label="Categories" value={filters.category} onChange={(category) => change({ category })}
            options={Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }))}
          />
          <FilterSelect
            label="Ratings" value={filters.rating} onChange={(rating) => change({ rating })} className="w-36"
            options={RATING_OPTIONS}
          />
          <FilterSelect
            label="Colleges" value={filters.college_id} onChange={(college_id) => change({ college_id, branch: "all" })} className="w-56"
            options={colleges.map((c) => ({ value: String(c.id), label: c.name }))}
          />
          <FilterSelect
            label="Branches" value={filters.branch} onChange={(branch) => change({ branch })}
            options={branchNames.map((b) => ({ value: b, label: b }))}
          />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Input
              type="date" aria-label="From date" value={filters.date_from} max={filters.date_to || undefined}
              onChange={(e) => change({ date_from: e.target.value })}
              className="w-[150px] bg-secondary/50 border-border text-foreground"
            />
            to
            <Input
              type="date" aria-label="To date" value={filters.date_to} min={filters.date_from || undefined}
              onChange={(e) => change({ date_to: e.target.value })}
              className="w-[150px] bg-secondary/50 border-border text-foreground"
            />
          </div>
          {hasFilters && (
            <Button variant="ghost" className="text-muted-foreground" onClick={() => { setSearchInput(""); change(NO_FILTERS) }}>
              <X className="h-4 w-4 mr-1" /> Clear filters
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 text-primary animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <MessageSquare className="h-12 w-12 text-muted-foreground/20 mb-3" />
            <p className="text-muted-foreground text-sm">{hasFilters ? "No feedback matches these filters" : "No feedback yet"}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="border border-border/60 rounded-xl overflow-hidden"
              >
                {/* Header row */}
                <button
                  className="w-full p-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-secondary/30 transition-colors text-left"
                  onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                >
                  <Avatar className="h-9 w-9 flex-shrink-0">
                    <AvatarFallback className="bg-secondary text-xs">
                      {item.student.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <span className="text-sm font-semibold text-foreground">{item.student.name}</span>
                      <span className="text-xs text-muted-foreground">{item.student.roll_number}</span>
                      <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0 border", CATEGORY_COLORS[item.category])}>
                        {CATEGORY_LABELS[item.category] || item.category}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1">
                      <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Building2 className="h-3 w-3" /> {item.student.college}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <GraduationCap className="h-3 w-3" />
                        {item.student.branch}
                        {item.student.section !== "—" ? ` / ${item.student.section}` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <StarRating rating={item.rating} />
                    <span className="text-[10px] text-muted-foreground">{fmtDate(item.created_at)}</span>
                  </div>
                </button>

                {/* Expanded message */}
                {expanded === item.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="px-4 pb-4 pt-0"
                  >
                    <div className="bg-secondary/40 rounded-lg p-3 border border-border/40">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 font-medium">Message</p>
                      <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{item.message}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      {item.student.email}
                    </p>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        )}

        <PaginationBar
          className="mt-4"
          page={page}
          pages={pages}
          total={total}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(n) => { setPageSize(n); setPage(1) }}
          disabled={loading}
          itemLabel="feedback entries"
        />
      </GlassCard>
    </div>
  )
}
