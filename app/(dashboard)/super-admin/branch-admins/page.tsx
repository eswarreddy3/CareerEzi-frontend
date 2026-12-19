"use client"

import { useState, useEffect, useCallback, type FormEvent } from "react"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DataTable, type Column } from "@/components/data-table"
import {
  Plus, Pencil, Trash2, UserX, UserCheck, Loader2, GitBranch, Mail, FileCheck2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import api from "@/lib/api"
import { LoginChoice, LoginDetailsDialog, PasswordField, loginFields, type LoginDetails } from "@/components/admin/login-fields"
import { ModalForm } from "@/components/modal-form"
import { ExamAccessForm, examAccessPayload, toExamAccess, type ExamAccess } from "@/components/exams/exam-access-form"
import { BranchSelect } from "@/components/admin/branch-select"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

interface BranchAdmin {
  id: number
  name: string
  email: string
  branch: string | null
  college_id: number | null
  college_name: string | null
  is_active: boolean
  /** What they may do with exams; null = nothing */
  exam_access: ExamAccess | null
  created_at: string | null
}

interface College {
  id: number
  name: string
}

const createSchema = z.object({
  name:       z.string().min(1, "Name is required"),
  email:      z.string().email("Enter a valid email"),
  branch:     z.string().min(1, "Branch is required"),
  college_id: z.string().min(1, "College is required"),
  by_hand:    z.boolean(),
  password:   z.string(),
}).superRefine((v, ctx) => {
  const checked = v.by_hand ? loginFields(false).password.safeParse(v.password) : null
  if (checked && !checked.success) ctx.addIssue({ code: "custom", path: ["password"], message: checked.error.issues[0].message })
})
type CreateForm = z.infer<typeof createSchema>

const editSchema = z.object({
  name:   z.string().min(1, "Name is required"),
  branch: z.string().min(1, "Branch is required"),
  password: loginFields(true).password,
})
type EditForm = z.infer<typeof editSchema>

function CreateDialog({
  open, onClose, colleges, onCreated,
}: {
  open: boolean
  onClose: () => void
  colleges: College[]
  /** `login` when the super admin chose the password: shown once, to share */
  onCreated: (a: BranchAdmin, login?: LoginDetails) => void
}) {
  const [saving, setSaving] = useState(false)
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: "", email: "", branch: "", college_id: "", by_hand: false, password: "" },
  })
  const byHand = watch("by_hand")

  useEffect(() => { if (open) reset() }, [open, reset])

  const onSubmit = async ({ by_hand, password, ...data }: CreateForm) => {
    setSaving(true)
    try {
      const res = await api.post("/super-admin/branch-admins", {
        ...data,
        college_id: Number(data.college_id),
        ...(by_hand && { password }),
      })
      toast.success(by_hand ? "Branch admin created. No email was sent." : "Branch admin created! Welcome email sent.")
      onCreated(res.data, by_hand ? { name: res.data.name, email: res.data.email, password } : undefined)
      onClose()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to create branch admin")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-popover border-border text-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif">Create Branch Admin</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Full Name</Label>
            <Input placeholder="Dr. Ramesh Kumar" className="bg-secondary/50" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input placeholder="ramesh@college.edu" className="bg-secondary/50" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>College</Label>
            <Select
              value={watch("college_id")}
              onValueChange={(v) => {
                setValue("college_id", v, { shouldValidate: true })
                setValue("branch", "")          // branches belong to a college
              }}
            >
              <SelectTrigger className="bg-secondary/50">
                <SelectValue placeholder="Select college..." />
              </SelectTrigger>
              <SelectContent>
                {colleges.map(c => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.college_id && <p className="text-xs text-destructive">{errors.college_id.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Branch</Label>
            {/* Only branches the college has students in — upload the students first */}
            <BranchSelect
              key={watch("college_id") || "none"}
              value={watch("branch") ?? ""}
              onChange={(v) => setValue("branch", v, { shouldValidate: true })}
              collegeId={watch("college_id") ? Number(watch("college_id")) : null}
              needsCollege
              className="bg-secondary/50"
            />
            {errors.branch && <p className="text-xs text-destructive">{errors.branch.message}</p>}
          </div>

          <LoginChoice byHand={byHand} onChange={(v) => setValue("by_hand", v)} emailHint="We make a password and email it" />
          {byHand && <PasswordField id="hod-password" editing={false} value={watch("password")} error={errors.password?.message}
            onChange={(v) => setValue("password", v, { shouldValidate: !!errors.password })} />}

          <DialogFooter className="gap-2 flex-row justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="border-white/10">
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {byHand ? "Create login" : "Create & Send Email"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditDialog({
  open, onClose, admin, onSaved,
}: {
  open: boolean
  onClose: () => void
  admin: BranchAdmin | null
  onSaved: (a: BranchAdmin, login?: LoginDetails) => void
}) {
  const [saving, setSaving] = useState(false)
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<EditForm>({
    resolver: zodResolver(editSchema),
  })

  useEffect(() => {
    if (open && admin) reset({ name: admin.name, branch: admin.branch ?? "", password: "" })
  }, [open, admin, reset])

  const onSubmit = async ({ password, ...data }: EditForm) => {
    if (!admin) return
    setSaving(true)
    try {
      const res = await api.patch(`/super-admin/branch-admins/${admin.id}`, { ...data, ...(password && { password }) })
      toast.success("Branch admin updated")
      onSaved(res.data, password ? { name: res.data.name, email: res.data.email, password } : undefined)
      onClose()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-popover border-border text-foreground max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif">Edit Branch Admin</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input className="bg-secondary/50" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Branch</Label>
            <BranchSelect
              value={watch("branch") ?? ""}
              onChange={(v) => setValue("branch", v, { shouldValidate: true })}
              collegeId={admin?.college_id ?? null}
              needsCollege
              className="bg-secondary/50"
            />
            {errors.branch && <p className="text-xs text-destructive">{errors.branch.message}</p>}
            {!!admin?.exam_access && !!watch("branch") && watch("branch") !== admin.branch && <p className="text-xs text-warning">Exams they already gave to {admin.branch} will belong to the college admin. Their drafts change to the new branch.</p>}
          </div>
          <div className="space-y-1.5">
            <PasswordField id="hod-new-password" editing value={watch("password") ?? ""} error={errors.password?.message}
              onChange={(v) => setValue("password", v, { shouldValidate: !!errors.password })} />
            <p className="text-xs text-muted-foreground">Only if you want to change it and share it yourself. No email is sent, and they are signed out.</p>
          </div>
          <DialogFooter className="gap-2 flex-row justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="border-white/10">Cancel</Button>
            <Button type="submit" disabled={saving} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** What one HOD may do with exams, always for students of their own branch. Mounted only while open. */
function ExamAccessDialog({ admin, onClose, onSaved }: { admin: BranchAdmin; onClose: () => void; onSaved: (a: BranchAdmin) => void }) {
  const [access, setAccess] = useState(() => toExamAccess(admin.exam_access))
  const [saving, setSaving] = useState(false)
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.patch(`/super-admin/branch-admins/${admin.id}`, { exam_access: examAccessPayload(access) })
      toast.success("Exam access saved")
      onSaved(res.data)
      onClose()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Could not save the exam access")
      setSaving(false)
    }
  }
  return (
    <ModalForm title="Exam access" isOpen onClose={onClose} onSubmit={save} isLoading={saving} submitLabel="Save" keepOpenOnOutsideClick
      description={`${admin.name} can give exams only to ${admin.branch ?? "their branch"} students of ${admin.college_name ?? "their college"}.`}>
      <ExamAccessForm value={access} onChange={setAccess} />
    </ModalForm>
  )
}

type ConfirmAction = { type: "activate" | "deactivate" | "delete"; admin: BranchAdmin }

export default function BranchAdminsPage() {
  const [admins, setAdmins] = useState<BranchAdmin[]>([])
  const [colleges, setColleges] = useState<College[]>([])
  const [loading, setLoading] = useState(true)
  const [collegeFilter, setCollegeFilter] = useState("all")
  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<BranchAdmin | null>(null)
  const [handOver, setHandOver] = useState<LoginDetails | null>(null)
  const [examTarget, setExamTarget] = useState<BranchAdmin | null>(null)
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const [actionLoading, setActionLoading] = useState<number | null>(null)
  const [resendingId, setResendingId] = useState<number | null>(null)

  const fetchAdmins = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (collegeFilter !== "all") params.college_id = collegeFilter
      const res = await api.get("/super-admin/branch-admins", { params })
      setAdmins(res.data)
    } catch {
      toast.error("Failed to load branch admins")
    } finally {
      setLoading(false)
    }
  }, [collegeFilter])

  useEffect(() => { fetchAdmins() }, [fetchAdmins])

  useEffect(() => {
    api.get("/super-admin/colleges", { params: { per_page: 200 } })
      .then(r => setColleges(r.data.colleges))
      .catch(() => {})
  }, [])

  function handleCreated(a: BranchAdmin, login?: LoginDetails) {
    setHandOver(login ?? null)
    setAdmins(prev => [a, ...prev])
  }

  function handleSaved(a: BranchAdmin, login?: LoginDetails) {
    if (login) setHandOver(login)
    setAdmins(prev => prev.map(x => x.id === a.id ? a : x))
  }

  async function handleResend(id: number, name: string) {
    setResendingId(id)
    try {
      await api.post(`/super-admin/branch-admins/${id}/resend-credentials`)
      toast.success(`New credentials sent to ${name}`)
    } catch {
      toast.error("Failed to resend credentials")
    } finally {
      setResendingId(null)
    }
  }

  const handleConfirmedAction = async () => {
    if (!confirm) return
    const { type, admin } = confirm
    setConfirm(null)
    setActionLoading(admin.id)
    try {
      if (type === "activate") {
        const res = await api.patch(`/super-admin/branch-admins/${admin.id}`, { is_active: true })
        handleSaved(res.data)
        toast.success(`${admin.name} activated`)
      } else if (type === "deactivate") {
        const res = await api.patch(`/super-admin/branch-admins/${admin.id}`, { is_active: false })
        handleSaved(res.data)
        toast.success(`${admin.name} deactivated`)
      } else if (type === "delete") {
        await api.delete(`/super-admin/branch-admins/${admin.id}`)
        setAdmins(prev => prev.filter(x => x.id !== admin.id))
        toast.success(`${admin.name} deleted`)
      }
    } catch {
      toast.error(`Failed to ${type}`)
    } finally {
      setActionLoading(null)
    }
  }

  const confirmConfig = confirm ? {
    activate: {
      title: "Activate Branch Admin?",
      description: `"${confirm.admin.name}" will regain access to the platform.`,
      actionLabel: "Activate",
      actionClass: "bg-success hover:bg-success/90 text-white",
    },
    deactivate: {
      title: "Deactivate Branch Admin?",
      description: `"${confirm.admin.name}" will be blocked from logging in until reactivated.`,
      actionLabel: "Deactivate",
      actionClass: "bg-warning hover:bg-warning/90 text-white",
    },
    delete: {
      title: "Delete Branch Admin?",
      description: `This will permanently delete "${confirm.admin.name}" (${confirm.admin.email}) with their own papers and draft exams. Exams already given to students stay with the college. This cannot be undone.`,
      actionLabel: "Delete",
      actionClass: "bg-danger hover:bg-danger/90 text-white",
    },
  }[confirm.type] : null

  const columns: Column<BranchAdmin>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
              {row.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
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
      key: "college_name",
      header: "College",
      render: (row) => <span className="text-sm text-muted-foreground">{row.college_name || "—"}</span>,
    },
    {
      key: "branch",
      header: "Branch",
      render: (row) => (
        <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-xs">
          <GitBranch className="h-3 w-3 mr-1" />{row.branch || "—"}
        </Badge>
      ),
    },
    {
      key: "exam_access",
      header: "Exams",
      render: (row) => <Badge variant="outline" className={cn("chip", row.exam_access?.conduct ? "chip-success" : "chip-neutral")}>{row.exam_access?.conduct ? "Can conduct" : "Results only"}</Badge>,
    },
    {
      key: "is_active",
      header: "Status",
      render: (row) => (
        <Badge variant="outline" className={cn(
          "text-xs",
          row.is_active
            ? "bg-success/20 text-success border-success/30"
            : "bg-danger/20 text-danger border-danger/30"
        )}>
          {row.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Branch Admins</h1>
          <p className="text-muted-foreground mt-1">Manage branch-level administrators across colleges</p>
        </div>
        <Button
          className="bg-primary hover:brightness-110 text-primary-foreground"
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Branch Admin
        </Button>
      </div>

      {/* College filter */}
      <GlassCard className="p-4">
        <Select value={collegeFilter} onValueChange={setCollegeFilter}>
          <SelectTrigger className="w-64 bg-secondary/50 border-border text-foreground">
            <SelectValue placeholder="All Colleges" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Colleges</SelectItem>
            {colleges.map(c => (
              <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </GlassCard>

      {/* Table */}
      <GlassCard>
        <DataTable
          columns={columns}
          data={admins}
          keyField="id"
          searchPlaceholder="Search by name or email..."
          searchKeys={["name", "email", "branch", "college_name"]}
          pageSize={10}
          isLoading={loading}
          emptyMessage="No branch admins found"
          actions={(row) => (
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-muted-foreground hover:text-primary"
                onClick={() => setEditTarget(row)}
                title="Edit"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-muted-foreground hover:text-primary"
                onClick={() => setExamTarget(row)}
                title="Exam access"
                aria-label={`Exam access: ${row.name}`}
              >
                <FileCheck2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={resendingId === row.id}
                className="h-7 px-2 text-muted-foreground hover:text-warning"
                onClick={() => handleResend(row.id, row.name)}
                title="Email a new password"
              >
                {resendingId === row.id
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <Mail className="h-3.5 w-3.5" />
                }
              </Button>
              {row.is_active ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={actionLoading === row.id}
                  className="h-7 px-2 text-muted-foreground hover:text-warning"
                  onClick={() => setConfirm({ type: "deactivate", admin: row })}
                  title="Deactivate"
                >
                  <UserX className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={actionLoading === row.id}
                  className="h-7 px-2 text-muted-foreground hover:text-success"
                  onClick={() => setConfirm({ type: "activate", admin: row })}
                  title="Activate"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                disabled={actionLoading === row.id}
                className="h-7 px-2 text-muted-foreground hover:text-danger"
                onClick={() => setConfirm({ type: "delete", admin: row })}
                title="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        />
      </GlassCard>

      {/* Dialogs */}
      <CreateDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        colleges={colleges}
        onCreated={handleCreated}
      />
      <EditDialog
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        admin={editTarget}
        onSaved={handleSaved}
      />

      {handOver && <LoginDetailsDialog {...handOver} onClose={() => setHandOver(null)} />}
      {examTarget && <ExamAccessDialog admin={examTarget} onClose={() => setExamTarget(null)} onSaved={handleSaved} />}

      {/* Confirm dialog */}
      <AlertDialog open={!!confirm} onOpenChange={(open) => { if (!open) setConfirm(null) }}>
        <AlertDialogContent className="bg-secondary border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">{confirmConfig?.title}</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              {confirmConfig?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-border text-foreground hover:bg-secondary/80">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction className={confirmConfig?.actionClass} onClick={handleConfirmedAction}>
              {confirmConfig?.actionLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
