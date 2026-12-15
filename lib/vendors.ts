// Vendors: partners who look after a group of colleges.
// Backend: app/routes/vendor_admin.py (super admin) and app/routes/vendor.py (the vendor's own pages)

import type { ExamAccess } from "@/components/exams/exam-access-form"

export interface VendorLogin {
  id: number
  name: string
  email: string
  is_active: boolean
}

/** A college given to a vendor, as the super admin sees it. */
export interface VendorCollege {
  id: number
  name: string
  can_upload: boolean
  student_limit: number
  /** Students this vendor added here; only these count towards the limit. */
  used: number
  /** What this vendor may do with exams here; null = nothing. Not sent to the vendor. */
  exam_access?: ExamAccess | null
}

export interface Vendor {
  id: number
  name: string
  is_active: boolean
  logins: VendorLogin[]
  colleges: VendorCollege[]
}

/** A college as the vendor sees it. */
export interface MyCollege extends VendorCollege {
  location: string | null
  is_active: boolean
  students: StudentCounts
}

export interface StudentCounts {
  total: number
  active: number
  inactive: number
  not_logged_in: number
}

/** A lowered limit can be below what was already added. */
export const placesLeft = (c: Pick<VendorCollege, "student_limit" | "used">) =>
  Math.max(0, c.student_limit - c.used)
