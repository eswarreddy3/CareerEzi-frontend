import api from "@/lib/api"

export type HackathonMode = "online" | "offline" | "hybrid"

export interface HackathonApplication {
  id: number
  hackathon_id: number | null
  title: string
  organiser: string | null
  url: string
  source_label: string
  opened_at: string
  /** false = only opened the organiser's page */
  confirmed: boolean
  confirmed_at: string | null
  /** admin view only */
  student?: { id: number; name: string; email: string; branch: string | null; roll_number: string | null; passout_year: number | null }
}

export interface Hackathon {
  id: number
  title: string
  organiser: string | null
  url: string
  source_label: string
  mode: HackathonMode
  city: string | null
  state: string | null
  registration_ends_at: string
  starts_at: string | null
  ends_at: string | null
  team_min: number | null
  team_max: number | null
  /** null = the source doesn't say */
  is_paid: boolean | null
  prize_inr: number | null
  application: HackathonApplication | null
}

interface Page { total: number; page: number; per_page: number; pages: number }
export type HackathonPage = Page & { hackathons: Hackathon[]; cities: string[] }
export type CollegeHackathonApplications = Page & {
  applications: HackathonApplication[]
  counts: { all: number; confirmed: number; students: number }
}

type Params = Record<string, string | number | undefined>
const clean = (p: Params) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v != null))

export async function fetchHackathons(params: Params): Promise<HackathonPage> {
  return (await api.get("/hackathons/", { params: clean(params) })).data
}

export async function fetchMyHackathons(): Promise<HackathonApplication[]> {
  return (await api.get("/hackathons/applications")).data.applications
}

export async function openRegistration(id: number): Promise<HackathonApplication> {
  return (await api.post(`/hackathons/${id}/register`)).data.application
}

/** "Did you register?" No removes it (returns null). */
export async function confirmRegistration(id: number, registered: boolean): Promise<HackathonApplication | null> {
  return (await api.post(`/hackathons/applications/${id}/confirm`, { registered })).data.application
}

export async function fetchCollegeHackathons(params: Params): Promise<CollegeHackathonApplications> {
  return (await api.get("/hackathons/applications/college", { params: clean(params) })).data
}

export const formatDay = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : ""
