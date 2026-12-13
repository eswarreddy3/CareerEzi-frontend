"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Plus } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { VendorNameDialog } from "@/components/admin/vendor-name-dialog"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import api from "@/lib/api"
import type { Vendor } from "@/lib/vendors"

const studentsAdded = (v: Vendor) => v.colleges.reduce((n, c) => n + c.used, 0)

const columns: Column<Vendor>[] = [
  {
    key: "name", header: "Vendor", sortable: true,
    render: (v) => (
      <Link href={`/super-admin/vendors/${v.id}`} className="text-sm font-medium text-foreground hover:text-primary">{v.name}</Link>
    ),
  },
  {
    key: "colleges", header: "Colleges", sortable: true, firstDir: "desc", sortValue: (v) => v.colleges.length,
    render: (v) => (
      <div>
        <p className="text-sm text-foreground">{v.colleges.length}</p>
        {v.colleges.length > 0 && (
          <p className="text-xs text-muted-foreground max-w-xs truncate">{v.colleges.map((c) => c.name).join(", ")}</p>
        )}
      </div>
    ),
  },
  {
    key: "logins", header: "Logins", sortable: true, firstDir: "desc", sortValue: (v) => v.logins.length,
    render: (v) => <span className="text-sm text-muted-foreground">{v.logins.length}</span>,
  },
  {
    key: "added", header: "Students added", sortable: true, firstDir: "desc", sortValue: studentsAdded,
    render: (v) => <span className="text-sm text-muted-foreground">{studentsAdded(v).toLocaleString()}</span>,
  },
  {
    key: "is_active", header: "Status",
    render: (v) => (
      <Badge variant="outline" className={v.is_active ? "chip chip-success" : "chip chip-danger"}>
        {v.is_active ? "Active" : "Inactive"}
      </Badge>
    ),
  },
]

export default function VendorsPage() {
  const router = useRouter()
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    api.get("/super-admin/vendors")
      .then((r) => setVendors(r.data))
      .catch(() => toast.error("Failed to load vendors"))
      .finally(() => setLoading(false))
  }, [])

  const create = async (name: string) => {
    const res = await api.post("/super-admin/vendors", { name })
    router.push(`/super-admin/vendors/${res.data.id}`)   // next: logins and colleges
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Vendors</h1>
          <p className="text-muted-foreground mt-1">
            Partners who look after a group of colleges. Colleges are never told about them.
          </p>
        </div>
        <Button className="bg-primary hover:brightness-110 text-primary-foreground" onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4 mr-2" />Add Vendor
        </Button>
      </div>

      <GlassCard>
        <DataTable
          columns={columns}
          data={vendors}
          keyField="id"
          searchPlaceholder="Search by name..."
          searchKeys={["name"]}
          isLoading={loading}
          emptyMessage="No vendors yet"
          actions={(v) => (
            <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-primary">
              <Link href={`/super-admin/vendors/${v.id}`} aria-label={`Manage ${v.name}`}>Manage<ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
            </Button>
          )}
        />
      </GlassCard>

      {creating && (
        <VendorNameDialog title="Add Vendor" description="Next you add their colleges and logins." submitLabel="Continue"
          onSave={create} onClose={() => setCreating(false)} />
      )}
    </div>
  )
}
