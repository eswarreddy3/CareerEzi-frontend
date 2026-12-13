"use client"

import { useState, useEffect } from "react"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DataTable, type Column } from "@/components/data-table"
import { Plus, Pencil, Trash2, UserX, UserCheck, Loader2, Copy, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import api from "@/lib/api"
import { CONTENT_AREAS, CONTENT_DELETE } from "@/lib/permissions"

interface Staff {
  id: number
  name: string
  email: string
  permissions: string[]
  is_active: boolean
  created_at: string | null
}

const MIN_PASSWORD = 8

// No look-alike characters (0/O, 1/l/I): these get read out or typed from a message.
function generatePassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
  const limit = 256 - (256 % chars.length)   // drop the rest so every character is equally likely
  let out = ""
  while (out.length < 12) {
    const [n] = crypto.getRandomValues(new Uint8Array(1))
    if (n < limit) out += chars[n % chars.length]
  }
  return out
}

const errorText = (err: any, fallback: string) => err?.response?.data?.error || fallback

function PermissionRow({ id, label, hint, checked, onChange }: {
  id: string; label: string; hint: string; checked: boolean; onChange: (on: boolean) => void
}) {
  return (
    <label htmlFor={id} className="flex items-start gap-3 px-3 py-2.5 cursor-pointer hover:bg-secondary/40 transition-colors">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5" />
      <span>
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </label>
  )
}

/** Create when `staff` is null, otherwise edit. Mounted only while open. */
function StaffDialog({ staff, onClose, onSaved }: {
  staff: Staff | null
  onClose: () => void
  onSaved: (s: Staff) => void
}) {
  const [name, setName] = useState(staff?.name ?? "")
  const [email, setEmail] = useState(staff?.email ?? "")
  const [permissions, setPermissions] = useState<string[]>(
    staff?.permissions ?? CONTENT_AREAS.map((a) => a.key),
  )
  const [password, setPassword] = useState("")
  const [saving, setSaving] = useState(false)
  // Set once a password was saved: the login to hand over (it can't be shown again later)
  const [login, setLogin] = useState<{ email: string; password: string } | null>(null)

  const toggle = (key: string, on: boolean) =>
    setPermissions((prev) => (on ? [...prev, key] : prev.filter((p) => p !== key)))

  const hasArea = CONTENT_AREAS.some((a) => permissions.includes(a.key))
  const passwordOk = password.length >= MIN_PASSWORD || (!!staff && !password)
  const ready = name.trim() && email.trim() && passwordOk && hasArea

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = staff
        ? await api.patch(`/super-admin/staff/${staff.id}`, { name, permissions, ...(password && { password }) })
        : await api.post("/super-admin/staff", { name, email, password, permissions })
      onSaved(res.data)
      toast.success(staff ? "Changes saved" : "Account created")
      if (password) setLogin({ email: res.data.email, password })
      else onClose()
    } catch (err) {
      toast.error(errorText(err, "Could not save"))
    } finally {
      setSaving(false)
    }
  }

  const copyLogin = async () => {
    if (!login) return
    try {
      await navigator.clipboard.writeText(
        `CareerEzi login\n${window.location.origin}/login\nEmail: ${login.email}\nPassword: ${login.password}`)
      toast.success("Login details copied")
    } catch {
      toast.error("Could not copy. Select the text and copy it yourself.")
    }
  }

  if (login) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="bg-popover border-border text-foreground max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">Login details</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Share these with {name}. The password won&apos;t be shown again, but you can set a new one any time.
          </p>
          <dl className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2 text-sm">
            <div><dt className="text-xs text-muted-foreground">Email</dt><dd className="font-mono break-all">{login.email}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Password</dt><dd className="font-mono break-all">{login.password}</dd></div>
          </dl>
          <DialogFooter className="gap-2 flex-row justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="border-border">Done</Button>
            <Button type="button" onClick={copyLogin} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              <Copy className="h-4 w-4 mr-2" />Copy login details
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-popover border-border text-foreground max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{staff ? "Edit Content Creator" : "Add Content Creator"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="staff-name">Full Name</Label>
            <Input id="staff-name" value={name} onChange={(e) => setName(e.target.value)} className="bg-secondary/50" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staff-email">Email</Label>
            <Input id="staff-email" type="email" value={email} disabled={!!staff}
              onChange={(e) => setEmail(e.target.value)} className="bg-secondary/50" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staff-password">{staff ? "New password" : "Password"}</Label>
            <div className="flex gap-2">
              <Input id="staff-password" value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete="off" spellCheck={false} maxLength={72}
                placeholder={staff ? "Leave empty to keep the current one" : `At least ${MIN_PASSWORD} characters`}
                className="bg-secondary/50 font-mono" />
              <Button type="button" variant="outline" onClick={() => setPassword(generatePassword())} className="border-border">
                <RefreshCw className="h-4 w-4 mr-2" />Generate
              </Button>
            </div>
            {password && !passwordOk && (
              <p className="text-xs text-destructive">Use at least {MIN_PASSWORD} characters.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Can manage</Label>
            <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
              {CONTENT_AREAS.map((a) => (
                <PermissionRow key={a.key} id={a.key} label={a.label} hint={a.hint}
                  checked={permissions.includes(a.key)} onChange={(on) => toggle(a.key, on)} />
              ))}
            </div>
            {!hasArea && <p className="text-xs text-destructive">Choose at least one area.</p>}
          </div>

          <div className="rounded-lg border border-danger/30 overflow-hidden">
            <PermissionRow id={CONTENT_DELETE} label="Can delete content"
              hint="Delete whole courses, levels, lessons, topics, modules, problems and domains. This can erase student progress. Single questions can be deleted without it."
              checked={permissions.includes(CONTENT_DELETE)} onChange={(on) => toggle(CONTENT_DELETE, on)} />
          </div>

          <DialogFooter className="gap-2 flex-row justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="border-border">Cancel</Button>
            <Button type="submit" disabled={saving || !ready} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {staff ? "Save" : "Create account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type ActionType = "activate" | "deactivate" | "delete"

const ACTIONS: Record<ActionType, { title: string; label: string; className: string; text: (s: Staff) => string }> = {
  activate: {
    title: "Activate account?", label: "Activate", className: "bg-success hover:bg-success/90 text-white",
    text: (s) => `${s.name} will be able to sign in again.`,
  },
  deactivate: {
    title: "Deactivate account?", label: "Deactivate", className: "bg-warning hover:bg-warning/90 text-white",
    text: (s) => `${s.name} will be signed out and blocked until you activate the account again.`,
  },
  delete: {
    title: "Delete account?", label: "Delete", className: "bg-danger hover:bg-danger/90 text-white",
    text: (s) => `This permanently deletes ${s.name} (${s.email}). The content they added stays.`,
  },
}

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([])
  const [loading, setLoading] = useState(true)
  const [dialog, setDialog] = useState<"new" | Staff | null>(null)
  const [confirm, setConfirm] = useState<{ type: ActionType; staff: Staff } | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => {
    api.get("/super-admin/staff")
      .then((r) => setStaff(r.data))
      .catch(() => toast.error("Failed to load the content team"))
      .finally(() => setLoading(false))
  }, [])

  const upsert = (s: Staff) =>
    setStaff((prev) => (prev.some((x) => x.id === s.id) ? prev.map((x) => (x.id === s.id ? s : x)) : [s, ...prev]))

  const runAction = async () => {
    if (!confirm) return
    const { type, staff: s } = confirm
    setConfirm(null)
    setBusyId(s.id)
    try {
      if (type === "delete") {
        await api.delete(`/super-admin/staff/${s.id}`)
        setStaff((prev) => prev.filter((x) => x.id !== s.id))
        toast.success(`${s.name} deleted`)
      } else {
        const res = await api.patch(`/super-admin/staff/${s.id}`, { is_active: type === "activate" })
        upsert(res.data)
        toast.success(`${s.name} ${type}d`)
      }
    } catch (err) {
      toast.error(errorText(err, "Something went wrong. Please try again."))
    } finally {
      setBusyId(null)
    }
  }

  const columns: Column<Staff>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
              {row.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium text-foreground">{row.name}</p>
            <p className="text-xs text-muted-foreground">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "permissions",
      header: "Can manage",
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {CONTENT_AREAS.filter((a) => row.permissions.includes(a.key)).map((a) => (
            <Badge key={a.key} variant="outline" className="text-xs border-primary/30 text-primary bg-primary/10">{a.label}</Badge>
          ))}
          {row.permissions.includes(CONTENT_DELETE) && (
            <Badge variant="outline" className="text-xs border-danger/30 text-danger bg-danger/10">Delete</Badge>
          )}
        </div>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      render: (row) => (
        <Badge variant="outline" className={cn("text-xs",
          row.is_active ? "bg-success/20 text-success border-success/30" : "bg-danger/20 text-danger border-danger/30")}>
          {row.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ]

  const action = confirm && ACTIONS[confirm.type]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Content Team</h1>
          <p className="text-muted-foreground mt-1">
            People who manage content. They can&apos;t see colleges, students, plans or backups.
          </p>
        </div>
        <Button className="bg-primary hover:brightness-110 text-primary-foreground" onClick={() => setDialog("new")}>
          <Plus className="h-4 w-4 mr-2" />
          Add Content Creator
        </Button>
      </div>

      <GlassCard>
        <DataTable
          columns={columns}
          data={staff}
          keyField="id"
          searchPlaceholder="Search by name or email..."
          searchKeys={["name", "email"]}
          pageSize={10}
          isLoading={loading}
          emptyMessage="No content creators yet"
          actions={(row) => {
            const button = (title: string, icon: React.ReactNode, hover: string, onClick: () => void) => (
              <Button size="sm" variant="ghost" title={title} aria-label={`${title}: ${row.name}`}
                disabled={busyId === row.id} onClick={onClick}
                className={cn("h-7 px-2 text-muted-foreground", hover)}>
                {icon}
              </Button>
            )
            const ask = (type: ActionType) => () => setConfirm({ type, staff: row })
            return (
              <div className="flex items-center gap-1">
                {button("Edit", <Pencil className="h-3.5 w-3.5" />, "hover:text-primary", () => setDialog(row))}
                {row.is_active
                  ? button("Deactivate", <UserX className="h-3.5 w-3.5" />, "hover:text-warning", ask("deactivate"))
                  : button("Activate", <UserCheck className="h-3.5 w-3.5" />, "hover:text-success", ask("activate"))}
                {button("Delete", <Trash2 className="h-3.5 w-3.5" />, "hover:text-danger", ask("delete"))}
              </div>
            )
          }}
        />
      </GlassCard>

      {dialog && (
        <StaffDialog staff={dialog === "new" ? null : dialog} onClose={() => setDialog(null)} onSaved={upsert} />
      )}

      <AlertDialog open={!!confirm} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent className="bg-secondary border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">{action?.title}</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              {confirm && action?.text(confirm.staff)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-border text-foreground hover:bg-secondary/80">Cancel</AlertDialogCancel>
            <AlertDialogAction className={action?.className} onClick={runAction}>{action?.label}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
