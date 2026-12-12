"use client"

// Super admin: a college's branches (built from its students) with a
// Rename / merge action. Merging = renaming to a branch that already exists;
// students, branch admins and the college's drive / job rules move together.
import { useState } from "react"
import { GitMerge, Loader2, Pencil } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { apiMessage } from "@/lib/admin-students"
import { cleanBranch, renameBranch, useBranches } from "@/lib/branches"

type Preview = Awaited<ReturnType<typeof renameBranch>>

export function CollegeBranchesDialog({
  college, onClose,
}: { college: { id: number; name: string } | null; onClose: () => void }) {
  const { branches, loading, reload } = useBranches(college?.id ?? null, !!college)
  const [from, setFrom] = useState<string | null>(null)
  const [to, setTo] = useState("")
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState(false)

  const target = cleanBranch(to)
  const merging = !!target && branches.some((b) => cleanBranch(b.name) === target && b.name !== from)

  function start(name: string) {
    setFrom(name); setTo(""); setPreview(null)
  }

  async function check() {
    if (!college || !from || !target) return
    setBusy(true)
    try {
      setPreview(await renameBranch(college.id, from, target, true))
    } catch (err) {
      toast.error(apiMessage(err, "Could not check the rename"))
    } finally {
      setBusy(false)
    }
  }

  async function apply() {
    if (!college || !from || !target) return
    setBusy(true)
    try {
      const r = await renameBranch(college.id, from, target)
      toast.success(`${r.from} → ${r.to}`, {
        description: `${r.students} student(s), ${r.branch_admins} branch admin(s), ${r.drives} drive(s), ${r.jobs} job(s) updated`,
      })
      setFrom(null); setPreview(null)
      reload()
    } catch (err) {
      toast.error(apiMessage(err, "Rename failed"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={!!college} onOpenChange={(v) => { if (!v) { setFrom(null); setPreview(null); onClose() } }}>
      <DialogContent className="bg-popover border-border text-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif">Branches · {college?.name}</DialogTitle>
          <DialogDescription>
            Built from the college&apos;s students. Rename a branch, or merge a misspelt one into the right branch.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : branches.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">No students with a branch yet.</p>
        ) : (
          <div className="divide-y divide-border max-h-72 overflow-y-auto">
            {branches.map((b) => (
              <div key={b.name} className="flex items-center justify-between py-2">
                <span className="text-sm">
                  <span className="font-medium">{b.name}</span>
                  {b.name !== cleanBranch(b.name) && <span className="ml-1.5 text-xs text-warning">(old spelling)</span>}
                  <span className="ml-1.5 text-xs text-muted-foreground">{b.students} student{b.students !== 1 ? "s" : ""}</span>
                </span>
                <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => start(b.name)} disabled={busy}>
                  <Pencil className="h-3.5 w-3.5 mr-1" /> Rename / merge
                </Button>
              </div>
            ))}
          </div>
        )}

        {from && (
          <div className="rounded-lg border border-border bg-secondary/30 p-3 space-y-2">
            <Label className="text-xs">Rename <span className="font-semibold">{from}</span> to</Label>
            <Input
              autoFocus value={to} placeholder="e.g. CSE"
              onChange={(e) => { setTo(e.target.value); setPreview(null) }}
              list="college-branch-names"
              className="bg-secondary/50"
            />
            <datalist id="college-branch-names">
              {branches.filter((b) => b.name !== from).map((b) => <option key={b.name} value={b.name} />)}
            </datalist>
            {target && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                {merging ? <><GitMerge className="h-3.5 w-3.5 text-warning" /> Merges into the existing {target}</> : <>Saved as {target}</>}
              </p>
            )}
            {preview && (
              <p className="text-xs text-foreground">
                Will move {preview.students} student(s) and {preview.branch_admins} branch admin(s), and update{" "}
                {preview.drives} drive rule(s) and {preview.jobs} job rule(s).
                {preview.access === "moved" && " Its own domains and courses move with it."}
                {preview.access === "dropped" && (
                  <span className="text-warning">
                    {" "}The domains and courses set for {preview.from} are removed: its students get what {preview.to} has.
                  </span>
                )}
              </p>
            )}
          </div>
        )}

        <DialogFooter className="gap-2 flex-row justify-end">
          {from ? (
            <>
              <Button variant="outline" onClick={() => { setFrom(null); setPreview(null) }} disabled={busy}>Cancel</Button>
              {preview ? (
                <Button onClick={apply} disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Confirm
                </Button>
              ) : (
                <Button onClick={check} disabled={busy || !target}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Check
                </Button>
              )}
            </>
          ) : (
            <Button variant="outline" onClick={onClose}>Close</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
