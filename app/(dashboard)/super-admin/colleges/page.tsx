"use client"

import { useState, useEffect, useCallback, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Plus, Search, RefreshCw, Ban, CheckCircle2, Trash2, Loader2, LayoutGrid, Link2, Pencil, Upload, X, Sparkles, GitBranch, ChevronLeft, ChevronRight } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ModalForm } from "@/components/modal-form"
import { LoginChoice, LoginDetailsDialog, PasswordField, loginFields, type LoginDetails } from "@/components/admin/login-fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import {
  AI_PACKS, accessSummary, planPrice, unlocksEverything,
  type AccessColumns, type AccessDomain, type BranchAccess, type Plan,
} from "@/lib/college-access"
import { CollegeBranchesDialog } from "@/components/admin/college-branches-dialog"

const BACKEND = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, "") ?? "http://localhost:5000"

function resolveLogoUrl(url: string | null): string | null {
  if (!url) return null
  if (url.startsWith("blob:") || url.startsWith("http")) return url
  return `${BACKEND}${url}`
}

interface College extends AccessColumns {
  id: number
  name: string
  location: string
  package: string | null
  package_id: number | null
  follows_plan: boolean
  branch_access: BranchAccess
  student_count: number
  is_active: boolean
  activated_at: string | null
  created_at: string
  linkedin_url: string | null
  linkedin_post_embeds: string[]
  instagram_url: string | null
  instagram_post_embeds: string[]
  logo_url: string | null
  admin_email: string | null
  admin_name: string | null
}

type CollegeAction = { type: "deactivate" | "activate" | "delete"; college: College }

function getStatus(college: College): "active" | "pending" | "inactive" {
  if (college.is_active) return "active"
  if (!college.activated_at) return "pending"
  return "inactive"
}

const statusConfig = {
  active: { label: "Active", className: "chip chip-success" },
  pending: { label: "Pending", className: "chip chip-warning" },
  inactive: { label: "Inactive", className: "chip chip-danger" },
}

/** What is wrong with a chosen password, if anything. While editing, empty keeps the current one. */
function passwordProblem(password: string, editing: boolean): string | null {
  const checked = loginFields(editing).password.safeParse(password)
  return checked.success ? null : checked.error.issues[0].message
}

/** What a plan gives, shown under the plan pickers. */
function PlanAccessNote({ plan }: { plan: Plan }) {
  return (
    <div className="space-y-1 rounded-lg border border-border bg-secondary/30 p-3 text-xs">
      <p className="text-foreground">{accessSummary(plan)}</p>
      {unlocksEverything(plan) && (
        <p className="text-warning">This plan has no limits set, so all content is unlocked. Set its access in Plans.</p>
      )}
    </div>
  )
}

export default function CollegesPage() {
  const router = useRouter()
  const [colleges, setColleges] = useState<College[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [domains, setDomains] = useState<AccessDomain[]>([])
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  // Create modal
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedPackageId, setSelectedPackageId] = useState("")
  // The admin's login: emailed, or a password chosen here and shown once to share
  const [byHand, setByHand] = useState(false)
  const [password, setPassword] = useState("")
  const [handOver, setHandOver] = useState<LoginDetails | null>(null)

  // Social links modal
  const [socialCollege, setSocialCollege] = useState<College | null>(null)
  const [socialLinkedin, setSocialLinkedin] = useState("")
  const [socialLinkedinEmbeds, setSocialLinkedinEmbeds] = useState<string[]>(["", "", ""])
  const [socialInstagram, setSocialInstagram] = useState("")
  const [socialInstagramEmbeds, setSocialInstagramEmbeds] = useState<string[]>(["", "", ""])
  const [isSavingSocial, setIsSavingSocial] = useState(false)

  // Edit college modal
  const [editCollege, setEditCollege] = useState<College | null>(null)
  const [branchesCollege, setBranchesCollege] = useState<College | null>(null)
  const [editName, setEditName] = useState("")
  const [editLocation, setEditLocation] = useState("")
  const [editPackageId, setEditPackageId] = useState("")
  const [editFollowsPlan, setEditFollowsPlan] = useState(false)
  const [editAdminEmail, setEditAdminEmail] = useState("")
  const [editAdminName, setEditAdminName] = useState("")
  const [editPassword, setEditPassword] = useState("")
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null)
  const [editLogoPreview, setEditLogoPreview] = useState<string | null>(null)
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  // Confirm dialog (activate / deactivate)
  const [actionLoading, setActionLoading] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<CollegeAction | null>(null)

  // Delete with password confirmation
  const [deleteCollege, setDeleteCollege] = useState<College | null>(null)
  const [deletePassword, setDeletePassword] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)

  const fetchColleges = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = { page }
      if (search) params.search = search
      if (statusFilter !== "all") params.status = statusFilter
      const res = await api.get("/super-admin/colleges", { params })
      setColleges(res.data.colleges)
      setPages(Math.max(1, res.data.pages))
      setTotal(res.data.total)
      // e.g. the only college on the last page was just deleted
      if (page > 1 && page > res.data.pages) setPage(Math.max(1, res.data.pages))
    } catch {
      toast.error("Failed to load colleges")
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, page])

  useEffect(() => { fetchColleges() }, [fetchColleges])

  useEffect(() => {
    // Hidden plans too: a college already on one must still show it
    api.get("/super-admin/packages?include_inactive=1").then((r) => setPlans(r.data)).catch(() => {})
    api.get("/super-admin/domains").then((r) => setDomains(r.data)).catch(() => {})
  }, [])

  // ── Create college ──────────────────────────────────────────────────────────

  const selectedPlan = plans.find((p) => String(p.id) === selectedPackageId)

  const closeCreate = () => { setIsModalOpen(false); setSelectedPackageId(""); setByHand(false); setPassword("") }

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const problem = byHand ? passwordProblem(password, false) : null
    if (problem) { toast.error(problem); return }
    const form = e.currentTarget
    const data: Record<string, unknown> = Object.fromEntries(new FormData(form)) as Record<string, string>
    if (byHand) data.admin_password = password
    if (selectedPackageId) {
      data.package_id = Number(selectedPackageId)
      data.follows_plan = true
    }
    setIsSubmitting(true)
    try {
      const res = await api.post("/super-admin/colleges", data)
      if (byHand) {
        toast.success("College created. No email was sent.")
        setHandOver({ name: res.data.college.admin_name, email: res.data.college.admin_email, password })
      } else if (res.data.email_warning) {
        toast.warning("College created", { description: res.data.email_warning })
      } else {
        toast.success("College created!", { description: "Activation email sent to admin" })
      }
      closeCreate()
      form.reset()
      fetchColleges()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to create college")
    } finally {
      setIsSubmitting(false)
    }
  }

  // ── Social links ─────────────────────────────────────────────────────────────

  const openSocial = (college: College) => {
    setSocialCollege(college)
    setSocialLinkedin(college.linkedin_url ?? "")
    const embeds = college.linkedin_post_embeds ?? []
    setSocialLinkedinEmbeds([embeds[0] ?? "", embeds[1] ?? "", embeds[2] ?? ""])
    setSocialInstagram(college.instagram_url ?? "")
    const igEmbeds = college.instagram_post_embeds ?? []
    setSocialInstagramEmbeds([igEmbeds[0] ?? "", igEmbeds[1] ?? "", igEmbeds[2] ?? ""])
  }

  const handleSaveSocial = async () => {
    if (!socialCollege) return
    setIsSavingSocial(true)
    try {
      const embedsList = socialLinkedinEmbeds.map(u => u.trim()).filter(Boolean)
      const igEmbedsList = socialInstagramEmbeds.map(u => u.trim()).filter(Boolean)
      await api.patch(`/super-admin/colleges/${socialCollege.id}`, {
        linkedin_url: socialLinkedin.trim() || null,
        linkedin_post_embeds: embedsList,
        instagram_url: socialInstagram.trim() || null,
        instagram_post_embeds: igEmbedsList,
      })
      toast.success("Social links updated")
      setColleges(prev => prev.map(c => c.id === socialCollege.id
        ? { ...c, linkedin_url: socialLinkedin.trim() || null, linkedin_post_embeds: embedsList, instagram_url: socialInstagram.trim() || null, instagram_post_embeds: igEmbedsList }
        : c
      ))
      setSocialCollege(null)
    } catch {
      toast.error("Failed to update social links")
    } finally {
      setIsSavingSocial(false)
    }
  }

  // ── Edit college ─────────────────────────────────────────────────────────────

  const openEditCollege = (college: College) => {
    setEditCollege(college)
    setEditName(college.name)
    setEditLocation(college.location || "")
    setEditPackageId(college.package_id ? String(college.package_id) : "none")
    setEditFollowsPlan(college.follows_plan)
    setEditAdminEmail(college.admin_email || "")
    setEditAdminName(college.admin_name || "")
    setEditPassword("")
    setEditLogoFile(null)
    setEditLogoPreview(college.logo_url || null)
  }

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setEditLogoFile(file)
    setEditLogoPreview(URL.createObjectURL(file))
  }

  const editPlan = plans.find((p) => String(p.id) === editPackageId)

  const handleSaveEdit = async () => {
    if (!editCollege) return
    const problem = passwordProblem(editPassword, true)
    if (problem) { toast.error(problem); return }
    setIsSavingEdit(true)
    try {
      // Upload logo first if changed
      if (editLogoFile) {
        const form = new FormData()
        form.append("logo", editLogoFile)
        const res = await api.post(`/super-admin/colleges/${editCollege.id}/logo`, form, {
          headers: { "Content-Type": "multipart/form-data" },
        })
        setEditLogoPreview(res.data.logo_url)
      }
      // Patch other fields
      const payload: Record<string, unknown> = {
        name: editName.trim(),
        location: editLocation.trim(),
        package_id: editPlan?.id ?? null,
        follows_plan: !!editPlan && editFollowsPlan,
      }
      if (editAdminEmail.trim()) payload.admin_email = editAdminEmail.trim()
      if (editAdminName.trim()) payload.admin_name = editAdminName.trim()
      if (editPassword) payload.admin_password = editPassword
      const res = await api.patch(`/super-admin/colleges/${editCollege.id}`, payload)
      toast.success("College updated successfully")
      if (res.data.email_sent === false) toast.warning("The activation email could not be sent to the new address. Use Resend Activation.")
      else if (res.data.email_sent) toast.info("A new activation email was sent to the new address")
      if (editPassword) setHandOver({ name: res.data.college.admin_name, email: res.data.college.admin_email, password: editPassword })
      setEditCollege(null)
      fetchColleges()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update college")
    } finally {
      setIsSavingEdit(false)
    }
  }

  // ── Resend / Activate / Deactivate / Delete ─────────────────────────────────

  const handleResend = async (college: College) => {
    setActionLoading(college.id)
    try {
      await api.post(`/super-admin/colleges/${college.id}/resend-activation`)
      toast.success(`Activation email resent to ${college.name}`)
    } catch {
      toast.error("Failed to resend activation email")
    } finally {
      setActionLoading(null)
    }
  }

  const handleConfirmedAction = async () => {
    if (!confirm) return
    const { type, college } = confirm
    setConfirm(null)
    setActionLoading(college.id)
    try {
      if (type === "deactivate") {
        await api.patch(`/super-admin/colleges/${college.id}`, { is_active: false })
        toast.success(`${college.name} deactivated`)
        setColleges((prev) => prev.map((c) => c.id === college.id ? { ...c, is_active: false } : c))
      } else if (type === "activate") {
        await api.patch(`/super-admin/colleges/${college.id}`, { is_active: true })
        toast.success(`${college.name} activated`)
        setColleges((prev) => prev.map((c) => c.id === college.id ? { ...c, is_active: true } : c))
      } else if (type === "delete") {
        await api.delete(`/super-admin/colleges/${college.id}`)
        toast.success(`${college.name} deleted`)
        setColleges((prev) => prev.filter((c) => c.id !== college.id))
      }
    } catch {
      toast.error(`Failed to ${type} college`)
    } finally {
      setActionLoading(null)
    }
  }

  const openDeleteConfirm = (college: College) => {
    setDeleteCollege(college)
    setDeletePassword("")
  }

  const handleDelete = async () => {
    if (!deleteCollege || !deletePassword.trim()) return
    setIsDeleting(true)
    try {
      await api.delete(`/super-admin/colleges/${deleteCollege.id}`, {
        data: { password: deletePassword },
      })
      toast.success(`${deleteCollege.name} deleted`)
      setColleges((prev) => prev.filter((c) => c.id !== deleteCollege.id))
      setDeleteCollege(null)
      setDeletePassword("")
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to delete college")
    } finally {
      setIsDeleting(false)
    }
  }

  const confirmConfig = confirm ? {
    deactivate: {
      title: "Deactivate College?",
      description: `All users in "${confirm.college.name}" will be blocked from logging in until reactivated.`,
      actionLabel: "Deactivate",
      actionClass: "bg-warning hover:bg-warning/90 text-white",
    },
    activate: {
      title: "Activate College?",
      description: `"${confirm.college.name}" and its users will regain access to the platform.`,
      actionLabel: "Activate",
      actionClass: "bg-success hover:bg-success/90 text-white",
    },
    delete: {
      title: "Delete College?",
      description: `This will permanently delete "${confirm.college.name}" and all ${confirm.college.student_count} student(s). This cannot be undone.`,
      actionLabel: "Delete",
      actionClass: "bg-danger hover:bg-danger/90 text-white",
    },
  }[confirm.type] : null

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Colleges</h1>
          <p className="text-muted-foreground mt-1">Manage all registered colleges</p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="bg-primary hover:brightness-110 text-primary-foreground self-start"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create College
        </Button>
      </div>

      {/* Filters */}
      <GlassCard className="flex flex-col sm:flex-row gap-4 p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search colleges..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-10 bg-secondary/50 border-border text-foreground"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-40 bg-secondary/50 border-border text-foreground">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </GlassCard>

      {/* Table */}
      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                {["College Name", "Location", "Plan", "Access", "Students", "Status", "Actions"].map((h) => (
                  <th key={h} className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-border/50">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="py-3 px-4">
                        <div className="h-4 bg-secondary/50 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : colleges.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                    No colleges found
                  </td>
                </tr>
              ) : (
                colleges.map((college) => {
                  const status = getStatus(college)
                  const statusStyle = statusConfig[status]
                  const isActioning = actionLoading === college.id
                  const isPending = !college.activated_at
                  const openDomains = domains.filter((d) => college.allowed_domain_ids?.includes(d.id)).length

                  return (
                    <tr key={college.id} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                      <td className="py-3 px-4">
                        <p className="text-sm font-medium text-foreground">{college.name}</p>
                        <p className="text-xs text-muted-foreground">{college.admin_email || "No admin email"}</p>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{college.location || "—"}</td>
                      <td className="py-3 px-4">
                        {college.package ? (
                          <div className="flex flex-col items-start gap-1">
                            <Badge variant="outline" className="text-xs text-primary border-primary/30">
                              {college.package}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {college.follows_plan ? "Plan access" : "Custom access"}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">None</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1">
                          {college.allowed_domain_ids == null ? (
                            <span className="text-xs text-success">All domains</span>
                          ) : college.allowed_domain_ids.length > 0 ? (
                            <span className="text-xs text-success">
                              {openDomains} / {domains.length} domains
                            </span>
                          ) : (
                            <span className="text-xs text-warning">No domains</span>
                          )}
                          {Object.keys(college.branch_access).length > 0 && (
                            <span className="text-xs text-muted-foreground" title={Object.keys(college.branch_access).join(", ")}>
                              {Object.keys(college.branch_access).length} branch(es) differ
                            </span>
                          )}
                          {/* AI is default-deny, so absence is the normal state */}
                          {college.allowed_ai_feature_keys?.length ? (
                            <span className="inline-flex w-fit items-center gap-1 text-xs text-coding">
                              <Sparkles className="h-3 w-3" />
                              AI {college.allowed_ai_feature_keys.length}/{AI_PACKS.length}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">No AI</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-foreground">{college.student_count.toLocaleString()}</td>
                      <td className="py-3 px-4">
                        <Badge variant="outline" className={cn("text-xs", statusStyle.className)}>
                          {statusStyle.label}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          {/* Edit college details */}
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isActioning}
                            className="h-7 px-2 text-muted-foreground hover:text-primary"
                            onClick={() => openEditCollege(college)}
                            title="Edit college"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>

                          {/* Branches (from the students): rename / merge */}
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isActioning}
                            className="h-7 px-2 text-muted-foreground hover:text-primary"
                            onClick={() => setBranchesCollege(college)}
                            title="Branches"
                          >
                            <GitBranch className="h-3.5 w-3.5" />
                          </Button>

                          {/* Edit social links */}
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isActioning}
                            className="h-7 px-2 text-muted-foreground hover:text-sky-400"
                            onClick={() => openSocial(college)}
                            title="Edit social links"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </Button>

                          {/* Manage access: its own page */}
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isActioning}
                            className="h-7 px-2 text-muted-foreground hover:text-primary"
                            onClick={() => router.push(`/super-admin/colleges/${college.id}/access`)}
                            title="Manage access"
                          >
                            <LayoutGrid className="h-3.5 w-3.5" />
                          </Button>

                          {/* Resend activation */}
                          {isPending && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isActioning}
                              className="h-7 px-2 text-muted-foreground hover:text-primary"
                              onClick={() => handleResend(college)}
                              title="Resend activation email"
                            >
                              {isActioning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                            </Button>
                          )}

                          {/* Activate */}
                          {!college.is_active && !isPending && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isActioning}
                              className="h-7 px-2 text-muted-foreground hover:text-success"
                              onClick={() => setConfirm({ type: "activate", college })}
                              title="Activate college"
                            >
                              {isActioning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                            </Button>
                          )}

                          {/* Deactivate */}
                          {college.is_active && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isActioning}
                              className="h-7 px-2 text-muted-foreground hover:text-warning"
                              onClick={() => setConfirm({ type: "deactivate", college })}
                              title="Deactivate college"
                            >
                              {isActioning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ban className="h-3.5 w-3.5" />}
                            </Button>
                          )}

                          {/* Delete */}
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isActioning}
                            className="h-7 px-2 text-muted-foreground hover:text-danger"
                            onClick={() => openDeleteConfirm(college)}
                            title="Delete college"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
            <span className="text-xs text-muted-foreground">
              Page {page} of {pages} · {total} colleges
            </span>
            <div className="flex gap-2">
              <Button
                size="sm" variant="outline" className="border-border" aria-label="Previous page"
                disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="sm" variant="outline" className="border-border" aria-label="Next page"
                disabled={page >= pages || loading} onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Confirmation Dialog */}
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

      {/* Delete College Modal (password required) */}
      <ModalForm
        title="Delete College"
        description={`Permanently delete "${deleteCollege?.name}" and all its students. This cannot be undone.`}
        isOpen={!!deleteCollege}
        onClose={() => { setDeleteCollege(null); setDeletePassword("") }}
        onSubmit={(e) => { e.preventDefault(); handleDelete() }}
        isLoading={isDeleting}
        submitLabel="Delete Permanently"
        submitClassName="flex-1 bg-danger hover:bg-danger/90 text-white"
      >
        <div className="space-y-4">
          <div className="info-box info-box-danger flex items-start gap-3 p-3">
            <Trash2 className="h-4 w-4 text-danger mt-0.5 flex-shrink-0" />
            <div className="text-xs text-danger space-y-1">
              <p className="font-semibold">This will permanently delete:</p>
              <ul className="list-disc list-inside space-y-0.5 text-danger/80">
                <li>The college and all its settings</li>
                <li>All {deleteCollege?.student_count ?? 0} student account(s)</li>
                <li>All student progress, points and streaks</li>
              </ul>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-foreground">Enter your password to confirm</Label>
            <Input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Your super admin password"
              className="bg-secondary/50 border-border text-foreground"
              autoComplete="current-password"
            />
          </div>
        </div>
      </ModalForm>

      {/* Social Links Modal */}
      <ModalForm
        title={`Social Links — ${socialCollege?.name}`}
        description="Configure LinkedIn and Instagram to display in the student College Feed."
        isOpen={!!socialCollege}
        onClose={() => setSocialCollege(null)}
        onSubmit={(e) => { e.preventDefault(); handleSaveSocial() }}
        isLoading={isSavingSocial}
        submitLabel="Save Social Links"
      >
        <div className="space-y-5">

          {/* LinkedIn profile URL */}
          <div className="space-y-1.5">
            <Label className="text-foreground flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-[#0A66C2] inline-flex items-center justify-center text-white text-[9px] font-bold">in</span>
              LinkedIn Profile URL
            </Label>
            <Input
              value={socialLinkedin}
              onChange={e => setSocialLinkedin(e.target.value)}
              placeholder="https://www.linkedin.com/in/your-profile or /company/college"
              className="bg-secondary/50 border-border text-foreground"
            />
            <p className="text-xs text-muted-foreground">Shown as a profile link card in the feed.</p>
          </div>

          {/* LinkedIn post embed URLs */}
          <div className="space-y-2 rounded-xl border border-[#0A66C2]/20 bg-[#0A66C2]/5 p-3">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-[#0A66C2] inline-flex items-center justify-center text-white text-[9px] font-bold flex-shrink-0">in</span>
              <p className="text-xs font-semibold text-foreground">LinkedIn Post Embeds (up to 3)</p>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              On any LinkedIn post → click <strong>···</strong> → <strong>Embed this post</strong> → copy the <code className="bg-secondary px-1 rounded">src=</code> URL from the iframe code.
              It looks like: <code className="bg-secondary px-1 rounded text-[10px]">https://www.linkedin.com/embed/feed/update/urn:li:activity:…</code>
            </p>
            {[0, 1, 2].map(i => (
              <Input
                key={i}
                value={socialLinkedinEmbeds[i]}
                onChange={e => {
                  let val = e.target.value
                  // Extract src URL if user pastes full <iframe ...> HTML
                  const srcMatch = val.match(/src=["']([^"']+)["']/)
                  if (srcMatch) val = srcMatch[1]
                  setSocialLinkedinEmbeds(prev => { const n = [...prev]; n[i] = val; return n })
                }}
                placeholder="Paste iframe src URL or full <iframe> embed code"
                className="bg-secondary/50 border-border text-foreground text-xs font-mono"
              />
            ))}
          </div>

          {/* Instagram URL */}
          <div className="space-y-1.5">
            <Label className="text-foreground flex items-center gap-2">
              <span className="w-4 h-4 rounded-md inline-flex items-center justify-center text-white text-[9px]"
                style={{ background: "linear-gradient(135deg,#f09433,#dc2743,#bc1888)" }}>◉</span>
              Instagram Profile URL
            </Label>
            <Input
              value={socialInstagram}
              onChange={e => setSocialInstagram(e.target.value)}
              placeholder="https://www.instagram.com/college_handle/"
              className="bg-secondary/50 border-border text-foreground"
            />
          </div>

          {/* Instagram post embed URLs */}
          <div className="space-y-2 rounded-xl border border-[#E1306C]/20 bg-[#E1306C]/5 p-3">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-md inline-flex items-center justify-center text-white text-[9px] flex-shrink-0"
                style={{ background: "linear-gradient(135deg,#f09433,#dc2743,#bc1888)" }}>◉</span>
              <p className="text-xs font-semibold text-foreground">Instagram Post URLs (up to 3)</p>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Open any post → copy its URL from the browser address bar.
              Example: <code className="bg-secondary px-1 rounded text-[10px]">https://www.instagram.com/p/ABC123/</code>
            </p>
            {[0, 1, 2].map(i => (
              <Input
                key={i}
                value={socialInstagramEmbeds[i]}
                onChange={e => setSocialInstagramEmbeds(prev => { const n = [...prev]; n[i] = e.target.value; return n })}
                placeholder="https://www.instagram.com/p/..."
                className="bg-secondary/50 border-border text-foreground text-xs font-mono"
              />
            ))}
          </div>
        </div>
      </ModalForm>

      {/* Edit College Modal */}
      <ModalForm
        title={`Edit College — ${editCollege?.name}`}
        description="Update college details or change the admin account."
        isOpen={!!editCollege}
        onClose={() => setEditCollege(null)}
        onSubmit={(e) => { e.preventDefault(); handleSaveEdit() }}
        isLoading={isSavingEdit}
        submitLabel="Save Changes"
      >
        <div className="space-y-4">
          {/* Logo upload */}
          <div className="space-y-2">
            <Label className="text-foreground">College Logo</Label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl border border-border bg-secondary/50 flex items-center justify-center overflow-hidden flex-shrink-0">
                {editLogoPreview ? (
                  <img src={resolveLogoUrl(editLogoPreview)!} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-bold text-muted-foreground">
                    {editCollege?.name?.[0]?.toUpperCase() ?? "?"}
                  </span>
                )}
              </div>
              <div className="flex-1 space-y-1">
                <label
                  htmlFor="edit-logo-input"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border bg-secondary/30 hover:border-primary/50 cursor-pointer transition-colors text-sm text-muted-foreground hover:text-foreground"
                >
                  <Upload className="h-4 w-4" />
                  {editLogoFile ? editLogoFile.name : "Upload logo (JPG, PNG, WEBP)"}
                </label>
                <input
                  id="edit-logo-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleLogoFileChange}
                />
                {editLogoPreview && (
                  <button
                    type="button"
                    onClick={() => { setEditLogoFile(null); setEditLogoPreview(null) }}
                    className="flex items-center gap-1 text-xs text-danger hover:text-danger/80"
                  >
                    <X className="h-3 w-3" /> Remove logo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-foreground">College Name</Label>
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Sri Venkateswara Engineering College"
              className="bg-secondary/50 border-border text-foreground"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-foreground">Location</Label>
            <Input
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
              placeholder="Chennai, Tamil Nadu"
              className="bg-secondary/50 border-border text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-foreground">Plan</Label>
            <Select
              value={editPackageId}
              onValueChange={(v) => {
                setEditPackageId(v)
                // A new plan normally means its access; going back restores what the college had
                setEditFollowsPlan(v === String(editCollege?.package_id ?? "none") ? !!editCollege?.follows_plan : true)
              }}
            >
              <SelectTrigger aria-label="Plan" className="bg-secondary/50 border-border text-foreground">
                <SelectValue placeholder="Select plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {plans.filter((p) => p.is_active || p.id === editCollege?.package_id).map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name} — {planPrice(p.price)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {editPlan && (
              <>
                <label className="flex cursor-pointer items-start gap-3 pt-1">
                  <Checkbox
                    checked={editFollowsPlan}
                    onCheckedChange={(v) => setEditFollowsPlan(v === true)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block text-sm text-foreground">Use this plan&apos;s access</span>
                    <span className={cn("block text-xs", editFollowsPlan && !editCollege?.follows_plan ? "text-warning" : "text-muted-foreground")}>
                      {!editFollowsPlan ? "The college keeps its own access, set in Manage Access."
                        : editCollege?.follows_plan ? "Plan changes reach this college too."
                        : "Replaces the access set for this college."}
                    </span>
                  </span>
                </label>
                {editFollowsPlan && <PlanAccessNote plan={editPlan} />}
                {editCollege && Object.keys(editCollege.branch_access).length > 0 && (
                  <p className="text-xs text-warning">
                    {Object.keys(editCollege.branch_access).join(", ")} keep their own domains and courses whatever the plan.
                    Check them in Manage Access.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="border-t border-border pt-4 space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Update Admin Account (optional)</p>
            <p className="text-xs text-muted-foreground">Change these to update the college admin's email / name.</p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-foreground">Admin Email</Label>
            <Input
              type="email"
              value={editAdminEmail}
              onChange={(e) => setEditAdminEmail(e.target.value)}
              placeholder="new-admin@college.edu"
              className="bg-secondary/50 border-border text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-foreground">Admin Name</Label>
            <Input
              value={editAdminName}
              onChange={(e) => setEditAdminName(e.target.value)}
              placeholder="Dr. Rajesh Kumar"
              className="bg-secondary/50 border-border text-foreground"
            />
          </div>
          {editCollege?.admin_email && (
            <div className="space-y-1.5">
              <PasswordField id="edit-admin-password" value={editPassword} onChange={setEditPassword} editing />
              <p className="text-xs text-muted-foreground">
                {getStatus(editCollege) === "pending"
                  ? "Set one to share the login yourself. No email is sent, the college becomes active, and the activation link stops working."
                  : "Only if you want to change it and share it yourself. No email is sent, and the admin is signed out."}
              </p>
            </div>
          )}
        </div>
      </ModalForm>

      {/* Create College Modal */}
      <ModalForm
        title="Create College"
        description={byHand ? "The college is active at once, and the admin can sign in with the password you set." : "An activation email will be sent to the admin to set their password."}
        isOpen={isModalOpen}
        onClose={closeCreate}
        onSubmit={handleCreate}
        isLoading={isSubmitting}
        submitLabel="Create College"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-foreground">Admin Name</Label>
            <Input name="admin_name" placeholder="Dr. Rajesh Kumar" className="bg-secondary/50 border-border text-foreground" required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-foreground">Admin Email</Label>
            <Input name="admin_email" type="email" placeholder="admin@college.edu" className="bg-secondary/50 border-border text-foreground" required />
          </div>
          <LoginChoice byHand={byHand} onChange={setByHand} emailHint="The admin gets a link to set a password" />
          {byHand && <PasswordField id="college-admin-password" value={password} onChange={setPassword} editing={false} />}
          <div className="space-y-1.5">
            <Label className="text-foreground">College Name</Label>
            <Input name="college_name" placeholder="Sri Venkateswara Engineering College" className="bg-secondary/50 border-border text-foreground" required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-foreground">Location</Label>
            <Input name="location" placeholder="Chennai, Tamil Nadu" className="bg-secondary/50 border-border text-foreground" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-foreground">Plan</Label>
            <Select value={selectedPackageId} onValueChange={setSelectedPackageId}>
              <SelectTrigger aria-label="Plan" className="bg-secondary/50 border-border text-foreground">
                <SelectValue placeholder="Select plan" />
              </SelectTrigger>
              <SelectContent>
                {plans.filter((p) => p.is_active).map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name} — {planPrice(p.price)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedPlan ? <PlanAccessNote plan={selectedPlan} /> : (
              <p className="text-xs text-muted-foreground">Without a plan, all content is unlocked and Saarthi AI is off.</p>
            )}
            <p className="text-xs text-muted-foreground">You can customise this college later in Manage Access.</p>
          </div>
        </div>
      </ModalForm>

      {handOver && <LoginDetailsDialog {...handOver} onClose={() => setHandOver(null)} />}
      <CollegeBranchesDialog college={branchesCollege} onClose={() => setBranchesCollege(null)} />
    </div>
  )
}
