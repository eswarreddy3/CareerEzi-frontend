"use client"

import { useCallback, useEffect, useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { DataTable, type Column } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { PassageDialog } from "@/components/exams/passage-dialog"
import { errorText, type Passage } from "@/lib/exams"
import api from "@/lib/api"

type PassageRow = Passage & { questions: number }

const columns: Column<PassageRow>[] = [
  {
    key: "title", header: "Passage", sortable: true, className: "whitespace-normal min-w-64",
    render: (p) => (
      <div className="max-w-xl">
        <p className="text-sm font-medium text-foreground">{p.title}</p>
        <p className="text-xs text-muted-foreground line-clamp-2">{p.passage ?? "Picture only"}</p>
      </div>
    ),
  },
  { key: "questions", header: "Questions", sortable: true, firstDir: "desc" },
]

export function PassagesTab() {
  const [rows, setRows] = useState<PassageRow[]>([])
  const [loading, setLoading] = useState(true)
  const [dialog, setDialog] = useState<"new" | PassageRow | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)

  const load = useCallback(() => {
    api.get("/exam-bank/sets")
      .then((r) => setRows(r.data))
      .catch(() => toast.error("Could not load the passages"))
      .finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  const remove = async (p: PassageRow) => {
    setConfirm(null)
    try {
      await api.delete(`/exam-bank/sets/${p.id}`)
      toast.success("Passage deleted")
      load()
    } catch (err) {
      toast.error(errorText(err, "Could not delete the passage"))
    }
  }

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Text, tables and pictures that several questions share.</p>
        <Button onClick={() => setDialog("new")}><Plus className="h-4 w-4 mr-2" />Add passage</Button>
      </div>
      <DataTable columns={columns} data={rows} keyField="id" isLoading={loading} searchKeys={["title", "passage"]}
        searchPlaceholder="Search passages..." emptyMessage="No passages found" itemLabel="passages"
        actions={(p) => (
          <div className="flex justify-end gap-1">
            <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Edit" aria-label={`Edit: ${p.title}`}
              onClick={() => setDialog(p)}><Pencil className="h-3.5 w-3.5" /></Button>
            {p.questions === 0 && (
              <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Delete" aria-label={`Delete: ${p.title}`}
                onClick={() => setConfirm({ title: "Delete passage?", text: "This can't be undone.", label: "Delete", tone: "danger", run: () => remove(p) })}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )} />
      {dialog && <PassageDialog passage={dialog === "new" ? null : dialog} onClose={() => setDialog(null)} onSaved={load} />}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </GlassCard>
  )
}
