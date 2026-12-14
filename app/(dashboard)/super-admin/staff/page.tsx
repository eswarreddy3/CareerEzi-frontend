"use client"

import { useState, useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DataTable, type Column } from "@/components/data-table"
import { Plus, Pencil, Trash2, UserX, UserCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import api from "@/lib/api"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { LoginDetailsDialog, PasswordField, loginFields } from "@/components/admin/login-fields"
import { CONTENT_AREAS, CONTENT_DELETE } from "@/lib/permissions"

type TeamRole = "staff" | "exam_manager"

const ROLES: Record<TeamRole, { label: string; hint: string }> = {
  staff: { label: "Content Creator", hint: "Adds content in the areas you tick" },
  exam_manager: { label: "Exam Manager", hint: "Creates exam questions and papers, and makes papers ready" },
}

interface Staff {
  id: number
  name: string
  email: string
  role: TeamRole
  permissions: string[]
  is_active: boolean
  created_at: string | null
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

const staffSchema = (editing: boolean) => z.object({
  ...loginFields(editing),
  role: z.enum(["staff", "exam_manager"]),
  permissions: z.array(z.string()),
}).refine((v) => v.role !== "staff" || CONTENT_AREAS.some((a) => v.permissions.includes(a.key)),
  { path: ["permissions"], message: "Choose at least one area" })
type StaffValues = z.infer<ReturnType<typeof staffSchema>>

/** Create when `staff` is null, otherwise edit. Mounted only while open. */
function StaffDialog({ staff, onClose, onSaved }: {
  staff: Staff | null
  onClose: () => void
  onSaved: (s: Staff) => void
}) {
  const { register, control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<StaffValues>({
    resolver: zodResolver(staffSchema(!!staff)),
    defaultValues: {
      name: staff?.name ?? "", email: staff?.email ?? "", password: "", role: staff?.role ?? "staff",
      permissions: staff?.permissions ?? CONTENT_AREAS.map((a) => a.key),
    },
  })
  const role = watch("role")
  // Set once a password was saved: the login to hand over (it can't be shown again later)
  const [login, setLogin] = useState<{ name: string; email: string; password: string } | null>(null)

  const save = handleSubmit(async ({ name, email, password, role, permissions }) => {
    try {
      const res = staff
        ? await api.patch(`/super-admin/staff/${staff.id}`, { name, permissions, ...(password && { password }) })
        : await api.post("/super-admin/staff", { name, email, password, role, permissions })
      onSaved(res.data)
      toast.success(staff ? "Changes saved" : "Account created")
      if (password) setLogin({ name, email: res.data.email, password })
      else onClose()
    } catch (err) {
      toast.error(errorText(err, "Could not save"))
    }
  })

  if (login) return <LoginDetailsDialog {...login} onClose={onClose} />

  return (
    <ModalForm title={staff ? `Edit ${ROLES[staff.role].label}` : "Add Team Member"} isOpen onClose={onClose} onSubmit={save}
      isLoading={isSubmitting} submitLabel={staff ? "Save" : "Create account"}>
      {!staff && (
        <Controller control={control} name="role" render={({ field }) => (
          <RadioGroup value={field.value} onValueChange={field.onChange} aria-label="Role" className="gap-2">
            {(Object.keys(ROLES) as TeamRole[]).map((r) => (
              <label key={r} htmlFor={`role-${r}`}
                className="flex items-start gap-3 rounded-lg border border-border px-3 py-2.5 cursor-pointer hover:bg-secondary/40 transition-colors">
                <RadioGroupItem value={r} id={`role-${r}`} className="mt-0.5" />
                <span>
                  <span className="block text-sm font-medium text-foreground">{ROLES[r].label}</span>
                  <span className="block text-xs text-muted-foreground">{ROLES[r].hint}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        )} />
      )}
      <TextField id="staff-name" label="Full Name" error={errors.name?.message} {...register("name")} />
      <TextField id="staff-email" label="Email" type="email" error={errors.email?.message}
        {...(staff ? { value: staff.email, disabled: true } : register("email"))} />
      <Controller control={control} name="password" render={({ field }) => (
        <PasswordField id="staff-password" value={field.value} onChange={field.onChange} editing={!!staff} error={errors.password?.message} />
      )} />

      {role === "staff" && <Controller control={control} name="permissions" render={({ field }) => {
        const toggle = (key: string) => (on: boolean) =>
          field.onChange(on ? [...field.value, key] : field.value.filter((p) => p !== key))
        return (
          <>
            <div className="space-y-1.5">
              <Label>Can manage</Label>
              <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
                {CONTENT_AREAS.map((a) => (
                  <PermissionRow key={a.key} id={a.key} label={a.label} hint={a.hint}
                    checked={field.value.includes(a.key)} onChange={toggle(a.key)} />
                ))}
              </div>
              {errors.permissions && <p className="text-xs text-destructive">{errors.permissions.message}</p>}
            </div>
            <div className="rounded-lg border border-danger/30 overflow-hidden">
              <PermissionRow id={CONTENT_DELETE} label="Can delete content"
                hint="Delete whole courses, levels, lessons, topics, modules, problems and domains. This can erase student progress. Single questions can be deleted without it."
                checked={field.value.includes(CONTENT_DELETE)} onChange={toggle(CONTENT_DELETE)} />
            </div>
          </>
        )
      }} />}
    </ModalForm>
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
      .catch(() => toast.error("Failed to load the team"))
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
      key: "role",
      header: "Role",
      render: (row) => <span className="text-sm text-foreground">{ROLES[row.role].label}</span>,
    },
    {
      key: "permissions",
      header: "Can manage",
      render: (row) => row.role === "exam_manager" ? (
        <Badge variant="outline" className="text-xs border-primary/30 text-primary bg-primary/10">Exam papers</Badge>
      ) : (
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
          <h1 className="text-3xl font-bold font-serif text-foreground">Team</h1>
          <p className="text-muted-foreground mt-1">
            Content creators and exam managers. They can&apos;t see colleges, students, plans or backups.
          </p>
        </div>
        <Button className="bg-primary hover:brightness-110 text-primary-foreground" onClick={() => setDialog("new")}>
          <Plus className="h-4 w-4 mr-2" />
          Add Team Member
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
          emptyMessage="No team members yet"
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
