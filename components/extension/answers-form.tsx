"use client"

// The answers the autofill extension fills that aren't on the resume
// (backend PREF_FIELDS in app/services/autofill.py, which has the final say).
// Every field is optional: an empty one is left for the student on each form.

import type { ReactNode } from "react"
import { Controller, useForm, type Control } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { saveAutofillPrefs, type AutofillPrefs, type PrefsPayload, type YesNoDecline } from "@/lib/autofill"

const YES_NO = ["unset", "yes", "no"] as const
const DECLINE = ["unset", "yes", "no", "prefer_not"] as const
const NOTICE = [
  { value: "unset", label: "Not set" },
  { value: "0", label: "Immediate" },
  { value: "15", label: "15 days" },
  { value: "30", label: "30 days" },
  { value: "60", label: "60 days" },
  { value: "90", label: "90 days" },
]
const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
]

const lakhs = z.string().trim().refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 500), "Enter lakhs per year, e.g. 4.5")
const text = (max: number) => z.string().trim().max(max, `Up to ${max} characters`)

const schema = z.object({
  // job
  notice_period_days: z.string(),
  current_ctc_lpa: lakhs,
  expected_ctc_lpa: lakhs,
  work_authorized: z.enum(YES_NO),
  needs_sponsorship: z.enum(YES_NO),
  willing_to_relocate: z.enum(YES_NO),
  earliest_start_date: z.string(),
  preferred_locations: text(300),
  heard_about: text(100),
  // address
  address_line: text(200),
  state: text(60),
  pincode: z.string().trim().refine((v) => v === "" || /^[1-9]\d{5}$/.test(v.replace(/\s/g, "")), "6-digit PIN code"),
  country: text(60),
  permanent_same: z.boolean(),
  permanent_address: text(300),
  // background
  preferred_name: text(60),
  pronouns: text(30),
  father_name: text(100),
  alternate_phone: z.string().trim().refine((v) => v === "" || (/^\+?[\d\s()-]{10,20}$/.test(v) && v.replace(/\D/g, "").length >= 10), "Enter a phone number"),
  nationality: text(60),
  bond_ok: z.enum(YES_NO),
  shifts_ok: z.enum(YES_NO),
  // voluntary
  share_demographics: z.boolean(),
  disability: z.enum(DECLINE),
  veteran: z.enum(DECLINE),
  ethnicity: text(60),
})
type FormValues = z.infer<typeof schema>

const toYesNo = (b: boolean | null) => (b === null ? "unset" : b ? "yes" : "no")
const fromYesNo = (v: (typeof YES_NO)[number]) => (v === "unset" ? null : v === "yes")
const num = (v: string) => (v.trim() === "" ? null : Number(v))
const orNull = (v: string) => v.trim() || null

function toForm(p: AutofillPrefs): FormValues {
  return {
    notice_period_days: p.notice_period_days === null ? "unset" : String(p.notice_period_days),
    current_ctc_lpa: p.current_ctc_lpa?.toString() ?? "",
    expected_ctc_lpa: p.expected_ctc_lpa?.toString() ?? "",
    work_authorized: toYesNo(p.work_authorized),
    needs_sponsorship: toYesNo(p.needs_sponsorship),
    willing_to_relocate: toYesNo(p.willing_to_relocate),
    earliest_start_date: p.earliest_start_date ?? "",
    preferred_locations: p.preferred_locations.join(", "),
    heard_about: p.heard_about ?? "",
    address_line: p.address_line ?? "",
    state: p.state ?? "",
    pincode: p.pincode ?? "",
    country: p.country ?? "",
    permanent_same: !p.permanent_address,
    permanent_address: p.permanent_address ?? "",
    preferred_name: p.preferred_name ?? "",
    pronouns: p.pronouns ?? "",
    father_name: p.father_name ?? "",
    alternate_phone: p.alternate_phone ?? "",
    nationality: p.nationality ?? "",
    bond_ok: toYesNo(p.bond_ok),
    shifts_ok: toYesNo(p.shifts_ok),
    share_demographics: p.share_demographics,
    disability: p.disability ?? "unset",
    veteran: p.veteran ?? "unset",
    ethnicity: p.ethnicity ?? "",
  }
}

function fromForm(v: FormValues): Partial<AutofillPrefs> {
  const decline = (x: (typeof DECLINE)[number]) => (x === "unset" ? null : (x as YesNoDecline))
  return {
    notice_period_days: v.notice_period_days === "unset" ? null : Number(v.notice_period_days),
    current_ctc_lpa: num(v.current_ctc_lpa),
    expected_ctc_lpa: num(v.expected_ctc_lpa),
    work_authorized: fromYesNo(v.work_authorized),
    needs_sponsorship: fromYesNo(v.needs_sponsorship),
    willing_to_relocate: fromYesNo(v.willing_to_relocate),
    earliest_start_date: v.earliest_start_date || null,
    preferred_locations: v.preferred_locations.split(",").map((s) => s.trim()).filter(Boolean),
    heard_about: orNull(v.heard_about),
    address_line: orNull(v.address_line),
    state: orNull(v.state),
    pincode: orNull(v.pincode.replace(/\s/g, "")),
    country: orNull(v.country),
    permanent_address: v.permanent_same ? null : orNull(v.permanent_address),
    preferred_name: orNull(v.preferred_name),
    pronouns: orNull(v.pronouns),
    father_name: orNull(v.father_name),
    alternate_phone: orNull(v.alternate_phone),
    nationality: orNull(v.nationality),
    bond_ok: fromYesNo(v.bond_ok),
    shifts_ok: fromYesNo(v.shifts_ok),
    share_demographics: v.share_demographics,
    disability: decline(v.disability),
    veteran: decline(v.veteran),
    ethnicity: orNull(v.ethnicity),
  }
}

// ─── Small field helpers ──────────────────────────────────────────────────────

function Field({ label, htmlFor, error, children }: { label: string; htmlFor?: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
}

type ChoiceName = "work_authorized" | "needs_sponsorship" | "willing_to_relocate" | "bond_ok" | "shifts_ok" | "disability" | "veteran"

function Choice({ control, name, label, decline = false }: { control: Control<FormValues>; name: ChoiceName; label: string; decline?: boolean }) {
  return (
    <Field label={label}>
      <Controller control={control} name={name} render={({ field }) => (
        <Select value={field.value} onValueChange={field.onChange}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="unset">Not set</SelectItem>
            <SelectItem value="yes">Yes</SelectItem>
            <SelectItem value="no">No</SelectItem>
            {decline && <SelectItem value="prefer_not">Prefer not to say</SelectItem>}
          </SelectContent>
        </Select>
      )} />
    </Field>
  )
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-sm text-soft-foreground">{hint}</p>
      </div>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  )
}

// ─── Form ─────────────────────────────────────────────────────────────────────

export function AnswersForm({ prefs, onSaved }: { prefs: AutofillPrefs; onSaved: (p: PrefsPayload) => void }) {
  const { register, control, handleSubmit, reset, watch, formState: { errors, isSubmitting, isDirty } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toForm(prefs),
  })
  const permanentSame = watch("permanent_same")
  const shareDemographics = watch("share_demographics")

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await saveAutofillPrefs(fromForm(values))
      reset(toForm(saved.prefs))
      onSaved(saved)
      toast.success("Saved. The extension uses these from the next form you fill.")
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error
      toast.error(msg ?? "Couldn't save your answers")
    }
  })

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <Section title="Job questions" hint="Asked on almost every application.">
        <Field label="Notice period">
          <Controller control={control} name="notice_period_days" render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{NOTICE.map((n) => <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>)}</SelectContent>
            </Select>
          )} />
        </Field>
        <Field label="Current CTC (lakhs per year)" htmlFor="cctc" error={errors.current_ctc_lpa?.message}>
          <Input id="cctc" inputMode="decimal" placeholder="Leave empty if a fresher" {...register("current_ctc_lpa")} />
        </Field>
        <Field label="Expected CTC (lakhs per year)" htmlFor="ectc" error={errors.expected_ctc_lpa?.message}>
          <Input id="ectc" inputMode="decimal" placeholder="e.g. 6" {...register("expected_ctc_lpa")} />
        </Field>
        <Choice control={control} name="work_authorized" label="Allowed to work in India?" />
        <Choice control={control} name="needs_sponsorship" label="Need visa sponsorship?" />
        <Choice control={control} name="willing_to_relocate" label="Willing to relocate?" />
        <Field label="Earliest start date" htmlFor="start">
          <Input id="start" type="date" {...register("earliest_start_date")} />
        </Field>
        <Field label="Preferred locations" htmlFor="locs" error={errors.preferred_locations?.message}>
          <Input id="locs" placeholder="Hyderabad, Bengaluru, Remote" {...register("preferred_locations")} />
        </Field>
        <Field label="“How did you hear about us?”" htmlFor="heard" error={errors.heard_about?.message}>
          <Input id="heard" placeholder="e.g. Company website" {...register("heard_about")} />
        </Field>
      </Section>

      <Section title="Address" hint="Your city comes from your resume. Campus forms usually also ask for the full address and PIN code.">
        <div className="sm:col-span-2 lg:col-span-3">
          <Field label="Current address (house, street, area)" htmlFor="addr" error={errors.address_line?.message}>
            <Input id="addr" placeholder="12 MG Road, Ameerpet" autoComplete="street-address" {...register("address_line")} />
          </Field>
        </div>
        <Field label="State" htmlFor="state" error={errors.state?.message}>
          <Input id="state" list="in-states" autoComplete="address-level1" {...register("state")} />
          <datalist id="in-states">{INDIAN_STATES.map((s) => <option key={s} value={s} />)}</datalist>
        </Field>
        <Field label="PIN code" htmlFor="pin" error={errors.pincode?.message}>
          <Input id="pin" inputMode="numeric" maxLength={7} autoComplete="postal-code" {...register("pincode")} />
        </Field>
        <Field label="Country" htmlFor="country" error={errors.country?.message}>
          <Input id="country" placeholder="India" autoComplete="country-name" {...register("country")} />
        </Field>
        <div className="sm:col-span-2 lg:col-span-3 space-y-3">
          <div className="flex items-center gap-3">
            <Controller control={control} name="permanent_same" render={({ field }) => (
              <Switch id="perm-same" checked={field.value} onCheckedChange={field.onChange} />
            )} />
            <Label htmlFor="perm-same">Permanent address is the same as current</Label>
          </div>
          {!permanentSame && (
            <Field label="Permanent address (full)" htmlFor="perm" error={errors.permanent_address?.message}>
              <Textarea id="perm" rows={2} placeholder="House, street, city, state, PIN" {...register("permanent_address")} />
            </Field>
          )}
        </div>
      </Section>

      <Section title="Background" hint="Common on Indian campus and fresher forms.">
        <Field label="Father's / guardian's name" htmlFor="father" error={errors.father_name?.message}>
          <Input id="father" {...register("father_name")} />
        </Field>
        <Field label="Alternate phone" htmlFor="alt" error={errors.alternate_phone?.message}>
          <Input id="alt" inputMode="tel" placeholder="+91 …" {...register("alternate_phone")} />
        </Field>
        <Field label="Nationality" htmlFor="nat" error={errors.nationality?.message}>
          <Input id="nat" placeholder="e.g. Indian" {...register("nationality")} />
        </Field>
        <Field label="Preferred first name" htmlFor="pname" error={errors.preferred_name?.message}>
          <Input id="pname" placeholder="If you go by another name" {...register("preferred_name")} />
        </Field>
        <Field label="Pronouns" htmlFor="pronouns" error={errors.pronouns?.message}>
          <Input id="pronouns" placeholder="e.g. she/her" {...register("pronouns")} />
        </Field>
        <Choice control={control} name="bond_ok" label="Willing to sign a service bond?" />
        <Choice control={control} name="shifts_ok" label="Willing to work night / rotational shifts?" />
      </Section>

      <section className="space-y-4 rounded-lg border border-border p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Label htmlFor="demo">Answer voluntary questions for me</Label>
            <p className="text-sm text-soft-foreground">
              Some forms ask gender, date of birth, reservation category, disability or veteran status as optional questions.
              Off by default, so they&apos;re left for you. When on, gender and date of birth come from your profile and category from your academic record.
            </p>
          </div>
          <Controller control={control} name="share_demographics" render={({ field }) => (
            <Switch id="demo" checked={field.value} onCheckedChange={field.onChange} />
          )} />
        </div>
        {shareDemographics && (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <Choice control={control} name="disability" label="Do you have a disability?" decline />
            <Choice control={control} name="veteran" label="Are you a veteran?" decline />
            <Field label="Ethnicity" htmlFor="eth" error={errors.ethnicity?.message}>
              <Input id="eth" placeholder="Leave empty to answer yourself" {...register("ethnicity")} />
            </Field>
          </div>
        )}
      </section>

      <p className="text-xs text-muted-foreground">We never store Aadhaar, PAN, passport or bank details. Forms that ask for them are left for you.</p>

      <Button type="submit" disabled={isSubmitting || !isDirty}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save answers
      </Button>
    </form>
  )
}
