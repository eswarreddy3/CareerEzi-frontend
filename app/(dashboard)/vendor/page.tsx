"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Building2, Clock, KeyRound, MapPin, Users, Zap } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { AdminHero, AdminStatCard } from "@/components/admin-stat-card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import api from "@/lib/api"
import { useAuthStore } from "@/store/authStore"
import { placesLeft, type MyCollege, type StudentCounts } from "@/lib/vendors"

function CollegeCard({ college: c }: { college: MyCollege }) {
  return (
    <Link href={`/vendor/colleges/${c.id}`} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <GlassCard className="p-5 h-full hover:border-primary/40 transition-colors">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">{c.name}</h2>
          {!c.is_active && <Badge variant="outline" className="chip chip-danger">Not active</Badge>}
        </div>
        {c.location && <p className="flex items-center gap-1 text-xs text-muted-foreground mt-1"><MapPin className="h-3 w-3" />{c.location}</p>}
        <dl className="grid grid-cols-3 gap-2 mt-4 text-center">
          {([["Students", c.students.total], ["Active", c.students.active], ["Not logged in", c.students.not_logged_in]] as const).map(([label, n]) => (
            <div key={label} className="rounded-lg bg-secondary/50 py-2">
              <dd className="text-lg font-bold font-serif text-foreground">{n.toLocaleString()}</dd>
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
        {c.can_upload && (
          <p className="text-xs text-soft-foreground mt-3">
            You can add {placesLeft(c).toLocaleString()} of {c.student_limit.toLocaleString()} students
          </p>
        )}
      </GlassCard>
    </Link>
  )
}

export default function VendorHome() {
  const vendorName = useAuthStore((s) => s.user?.vendor_name)
  const [data, setData] = useState<{ colleges: MyCollege[]; students: StudentCounts } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api.get("/vendor/overview").then((r) => setData(r.data)).catch(() => setFailed(true))
  }, [])

  return (
    <div className="space-y-6">
      <AdminHero icon={Building2} eyebrow={vendorName} title="My Colleges" subtitle="Students and learning activity in your colleges" />
      {failed ? (
        <p className="text-muted-foreground">Your colleges could not be loaded. Please refresh the page.</p>
      ) : !data ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
          <Skeleton className="h-48 w-full rounded-2xl" />
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatCard index={0} icon={Building2} label="Colleges" value={data.colleges.length} />
            <AdminStatCard index={1} icon={Users} label="Students" value={data.students.total.toLocaleString()} />
            <AdminStatCard index={2} icon={Zap} label="Active" value={data.students.active.toLocaleString()} />
            <AdminStatCard index={3} icon={KeyRound} label="Not logged in yet" value={data.students.not_logged_in.toLocaleString()} />
          </div>
          {data.colleges.length === 0 ? (
            <GlassCard className="p-10 text-center">
              <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No colleges have been assigned to you yet.</p>
            </GlassCard>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.colleges.map((c) => <CollegeCard key={c.id} college={c} />)}
            </div>
          )}
        </>
      )}
    </div>
  )
}
