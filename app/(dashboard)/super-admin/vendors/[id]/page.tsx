"use client"

import { useCallback, useEffect, useState, type ReactNode } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Pencil, Plus, Trash2, UserCheck, UserX } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ModalForm } from "@/components/modal-form"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { LoginDetailsDialog, PasswordField, loginFields } from "@/components/admin/login-fields"
import { TextField } from "@/components/admin/text-field"
import { ExamAccessForm, examAccessPayload, toExamAccess } from "@/components/exams/exam-access-form"
import { VendorNameDialog } from "@/components/admin/vendor-name-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import api from "@/lib/api"
import { apiMessage } from "@/lib/admin-students"
import type { Vendor, VendorCollege, VendorLogin } from "@/lib/vendors"
import { cn } from "@/lib/utils"

type VendorDetail = Vendor & { available_colleges: { id: number; name: string }[] }

function IconButton({ label, icon, hover, onClick }: { label: string; icon: ReactNode; hover: string; onClick: () => void }) {
  return (
    <Button size="sm" variant="ghost" title={label} aria-label={label} onClick={onClick}
      className={cn("h-8 px-2 text-muted-foreground", hover)}>{icon}</Button>
  )
}

const collegeSchema = z.object({
  college_id: z.string().min(1, "Select a college"),
  can_upload: z.boolean(),
  limit: z.string().trim(),
}).refine((v) => !v.can_upload || (/^\d+$/.test(v.limit) && Number(v.limit) > 0), {   // hidden while unticked
  path: ["limit"], message: "Enter how many students this vendor can add, as a whole number",
})

/** Give a college (`college` null) or change what the vendor may do there. Mounted only while open. */
function CollegeDialog({ vendor, college, onClose, onSaved }: {
  vendor: VendorDetail; college: VendorCollege | null; onClose: () => void; onSaved: () => void
}) {
  const { register, control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<z.infer<typeof collegeSchema>>({
    resolver: zodResolver(collegeSchema),
    defaultValues: {
      college_id: college ? String(college.id) : "",
      can_upload: college?.can_upload ?? false,
      limit: college?.student_limit ? String(college.student_limit) : "",
    },
  })
  const canUpload = watch("can_upload")
  const limit = watch("limit")
  const used = college?.used ?? 0
  const [savedExams] = useState(() => toExamAccess(college?.exam_access))
  const [exams, setExams] = useState(savedExams)

  const save = handleSubmit(async (v) => {
    const access = examAccessPayload(exams)
    // Only when changed here: the paper groups are also given on the group's own page
    const changed = JSON.stringify(access) !== JSON.stringify(examAccessPayload(savedExams))
    try {
      await api.put(`/super-admin/vendors/${vendor.id}/colleges/${v.college_id}`,
        { can_upload: v.can_upload, student_limit: Number(v.limit) || 0, ...(changed && { exam_access: access }) })
      toast.success(college ? "Changes saved" : "College added")
      onSaved()
      onClose()
    } catch (err) {
      toast.error(apiMessage(err, "Could not save"))
    }
  })

  return (
    <ModalForm title={college ? college.name : "Add College"}
      description={college ? undefined : "A college can be with one vendor at a time, so taken ones aren't listed."}
      isOpen onClose={onClose} onSubmit={save} isLoading={isSubmitting} submitLabel={college ? "Save" : "Add college"}>
      {!college && (
        <div className="space-y-1.5">
          <Label>College</Label>
          <Controller control={control} name="college_id" render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger className="w-full bg-secondary/50 border-border" aria-label="College"><SelectValue placeholder="Select college" /></SelectTrigger>
              <SelectContent>
                {vendor.available_colleges.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )} />
          {errors.college_id && <p className="text-xs text-destructive">{errors.college_id.message}</p>}
        </div>
      )}
      <label htmlFor="can-upload" className="flex items-start gap-3 rounded-lg border border-border px-3 py-2.5 cursor-pointer hover:bg-secondary/40">
        <Controller control={control} name="can_upload" render={({ field }) => (
          <Checkbox id="can-upload" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-0.5" />
        )} />
        <span>
          <span className="block text-sm font-medium text-foreground">Can upload students</span>
          <span className="block text-xs text-muted-foreground">Without this they only see the college&apos;s students and progress.</span>
        </span>
      </label>
      {canUpload && (
        <div className="space-y-1.5">
          <TextField id="student-limit" label="Student limit for this college" inputMode="numeric" placeholder="e.g. 500" maxLength={6}
            error={errors.limit?.message} {...register("limit")}
            hint={`Counts only students this vendor added${used > 0 ? ` (${used.toLocaleString()} so far)` : ""}.`} />
          {limit !== "" && Number(limit) < used && (
            <p className="text-xs text-warning">Below what they already added: those students stay, but they can&apos;t add more.</p>
          )}
        </div>
      )}
      <ExamAccessForm value={exams} onChange={setExams} />
    </ModalForm>
  )
}

const loginSchema = (editing: boolean) => z.object(loginFields(editing))
type LoginValues = z.infer<ReturnType<typeof loginSchema>>

/** Create (`login` null) or edit a login. Mounted only while open. */
function LoginDialog({ vendorId, login, onClose, onSaved }: {
  vendorId: number; login: VendorLogin | null; onClose: () => void; onSaved: () => void
}) {
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema(!!login)),
    defaultValues: { name: login?.name ?? "", email: login?.email ?? "", password: "" },
  })
  const [handOver, setHandOver] = useState<LoginValues | null>(null)

  const save = handleSubmit(async (v) => {
    try {
      const base = `/super-admin/vendors/${vendorId}/logins`
      if (login) await api.patch(`${base}/${login.id}`, { name: v.name, ...(v.password && { password: v.password }) })
      else await api.post(base, v)
      toast.success(login ? "Changes saved" : "Login created")
      onSaved()
      if (v.password) setHandOver(v)
      else onClose()
    } catch (err) {
      toast.error(apiMessage(err, "Could not save"))
    }
  })

  if (handOver) return <LoginDetailsDialog {...handOver} onClose={onClose} />
  return (
    <ModalForm title={login ? "Edit Login" : "Add Login"} description="You set the password and share it yourself. No email is sent."
      isOpen onClose={onClose} onSubmit={save} isLoading={isSubmitting} submitLabel={login ? "Save" : "Create login"}>
      <TextField id="login-name" label="Full Name" error={errors.name?.message} {...register("name")} />
      <TextField id="login-email" label="Email" type="email" error={errors.email?.message}
        {...(login ? { value: login.email, disabled: true } : register("email"))} />
      <Controller control={control} name="password" render={({ field }) => (
        <PasswordField id="login-password" value={field.value} onChange={field.onChange} editing={!!login} error={errors.password?.message} />
      )} />
    </ModalForm>
  )
}

export default function VendorDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const url = `/super-admin/vendors/${id}`
  const [vendor, setVendor] = useState<VendorDetail | null>(null)
  const [failed, setFailed] = useState(false)
  const [collegeDialog, setCollegeDialog] = useState<"new" | VendorCollege | null>(null)
  const [loginDialog, setLoginDialog] = useState<"new" | VendorLogin | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)

  const load = useCallback(() => {
    api.get(url).then((r) => setVendor(r.data)).catch(() => setFailed(true))
  }, [url])
  useEffect(() => { load() }, [load])

  const run = async (request: () => Promise<unknown>, done: string) => {
    setConfirm(null)
    try {
      await request()
      toast.success(done)
      load()
    } catch (err) {
      toast.error(apiMessage(err, "Something went wrong. Please try again."))
    }
  }

  const back = (
    <Link href="/super-admin/vendors" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="h-4 w-4 mr-1" />Vendors
    </Link>
  )
  if (!vendor) {
    return (
      <div className="space-y-6">
        {back}
        {failed ? <p className="text-muted-foreground">This vendor could not be loaded.</p>
          : <><Skeleton className="h-10 w-64" /><Skeleton className="h-48 w-full" /><Skeleton className="h-48 w-full" /></>}
      </div>
    )
  }

  const askVendorActive = () => setConfirm(vendor.is_active ? {
    title: "Deactivate vendor?", label: "Deactivate", tone: "warning",
    text: `All logins of ${vendor.name} stop working until you activate it again. Its colleges and students are not affected.`,
    run: () => run(() => api.patch(url, { is_active: false }), "Vendor deactivated"),
  } : {
    title: "Activate vendor?", label: "Activate", tone: "success",
    text: `The logins of ${vendor.name} will work again.`,
    run: () => run(() => api.patch(url, { is_active: true }), "Vendor activated"),
  })

  const askDelete = () => setConfirm({
    title: "Delete vendor?", label: "Delete", tone: "danger",
    text: `This permanently deletes ${vendor.name} and its logins. Its colleges, every student it added, and the exams it gave them with their results stay. You will no longer see which students it added. Its own exam papers and drafts are deleted.`,
    run: async () => {
      setConfirm(null)
      try {
        await api.delete(url)
        toast.success("Vendor deleted")
        router.replace("/super-admin/vendors")
      } catch (err) {
        toast.error(apiMessage(err, "Could not delete the vendor"))
      }
    },
  })

  const saveName = async (name: string) => {
    await api.patch(url, { name })
    toast.success("Name changed")
    setRenaming(false)
    load()
  }

  return (
    <div className="space-y-6">
      {back}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-3xl font-bold font-serif text-foreground break-words min-w-0">{vendor.name}</h1>
          <Badge variant="outline" className={vendor.is_active ? "chip chip-success" : "chip chip-danger"}>
            {vendor.is_active ? "Active" : "Inactive"}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="border-border" onClick={() => setRenaming(true)}>Rename</Button>
          <Button variant="outline" className="border-border" onClick={askVendorActive}>{vendor.is_active ? "Deactivate" : "Activate"}</Button>
          <Button variant="outline" className="border-danger/30 text-danger hover:bg-danger/10" onClick={askDelete}>Delete</Button>
        </div>
      </div>

      <GlassCard className="p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-lg font-bold font-serif text-foreground">Colleges</h2>
          <Button size="sm" onClick={() => setCollegeDialog("new")}><Plus className="h-4 w-4 mr-1" />Add college</Button>
        </div>
        {vendor.colleges.length === 0 && <p className="text-sm text-muted-foreground py-4">No colleges yet. The vendor sees nothing until you add one.</p>}
        <ul className="divide-y divide-border">
          {vendor.colleges.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{c.name}</p>
                <p className="text-xs text-muted-foreground">
                  {c.can_upload
                    ? `Can upload students: ${c.used.toLocaleString()} of ${c.student_limit.toLocaleString()} added`
                    : `View only${c.used ? ` (${c.used.toLocaleString()} students added earlier)` : ""}`}
                  {c.exam_access && " · Can conduct exams"}
                </p>
              </div>
              <div className="flex flex-shrink-0">
                <IconButton label={`Edit ${c.name}`} icon={<Pencil className="h-4 w-4" />} hover="hover:text-primary" onClick={() => setCollegeDialog(c)} />
                <IconButton label={`Remove ${c.name}`} icon={<Trash2 className="h-4 w-4" />} hover="hover:text-danger" onClick={() => setConfirm({
                  title: "Remove college?", label: "Remove", tone: "danger",
                  text: `${vendor.name} will no longer see ${c.name}. The college and all its students stay as they are. Exams this vendor scheduled there, with their results, now belong to the college.`,
                  run: () => run(() => api.delete(`${url}/colleges/${c.id}`), "College removed"),
                })} />
              </div>
            </li>
          ))}
        </ul>
      </GlassCard>

      <GlassCard className="p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-lg font-bold font-serif text-foreground">Logins</h2>
          <Button size="sm" onClick={() => setLoginDialog("new")}><Plus className="h-4 w-4 mr-1" />Add login</Button>
        </div>
        {vendor.logins.length === 0 && <p className="text-sm text-muted-foreground py-4">No logins yet.</p>}
        <ul className="divide-y divide-border">
          {vendor.logins.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {l.name}{!l.is_active && <span className="ml-2 text-xs text-danger">Inactive</span>}
                </p>
                <p className="text-xs text-muted-foreground truncate">{l.email}</p>
              </div>
              <div className="flex flex-shrink-0">
                <IconButton label={`Edit ${l.name}`} icon={<Pencil className="h-4 w-4" />} hover="hover:text-primary" onClick={() => setLoginDialog(l)} />
                {l.is_active ? (
                  <IconButton label={`Deactivate ${l.name}`} icon={<UserX className="h-4 w-4" />} hover="hover:text-warning" onClick={() => setConfirm({
                    title: "Deactivate login?", label: "Deactivate", tone: "warning",
                    text: `${l.name} will be signed out and blocked until you activate the login again.`,
                    run: () => run(() => api.patch(`${url}/logins/${l.id}`, { is_active: false }), "Login deactivated"),
                  })} />
                ) : (
                  <IconButton label={`Activate ${l.name}`} icon={<UserCheck className="h-4 w-4" />} hover="hover:text-success"
                    onClick={() => run(() => api.patch(`${url}/logins/${l.id}`, { is_active: true }), "Login activated")} />
                )}
                <IconButton label={`Delete ${l.name}`} icon={<Trash2 className="h-4 w-4" />} hover="hover:text-danger" onClick={() => setConfirm({
                  title: "Delete login?", label: "Delete", tone: "danger",
                  text: `This permanently deletes the login ${l.email}. Students added with it stay.`,
                  run: () => run(() => api.delete(`${url}/logins/${l.id}`), "Login deleted"),
                })} />
              </div>
            </li>
          ))}
        </ul>
      </GlassCard>

      {collegeDialog && (
        <CollegeDialog vendor={vendor} college={collegeDialog === "new" ? null : collegeDialog}
          onClose={() => setCollegeDialog(null)} onSaved={load} />
      )}
      {loginDialog && (
        <LoginDialog vendorId={vendor.id} login={loginDialog === "new" ? null : loginDialog}
          onClose={() => setLoginDialog(null)} onSaved={load} />
      )}
      {renaming && (
        <VendorNameDialog title="Rename Vendor" name={vendor.name} submitLabel="Save" onSave={saveName} onClose={() => setRenaming(false)} />
      )}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
