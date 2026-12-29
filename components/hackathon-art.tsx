// Our own artwork for hackathons: a colour and icon picked from the name, and the organiser's
// initials. The organisers' logos and banners are theirs: never load or copy them without permission.

import {
  Bot, BrainCircuit, Code2, Gamepad2, HeartPulse, Landmark, Leaf, Lightbulb, Link2, Palette, Rocket, ShieldCheck, Smartphone,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Look { icon: LucideIcon; from: string; to: string }

// First match wins, so narrow topics come before AI, which is in half of all names
const TOPICS: [RegExp, Look][] = [
  [/\b(games?|gaming|game ?jam|esports?)\b/i, { icon: Gamepad2, from: "#9D174D", to: "#4C1D95" }],
  [/\b(cyber\w*|security|ctf|capture the flag)\b/i, { icon: ShieldCheck, from: "#991B1B", to: "#1F2937" }],
  [/\b(web ?3|blockchain|crypto|eth\w*|solana|defi)\b/i, { icon: Link2, from: "#92400E", to: "#3B0764" }],
  [/\b(robo\w*|iot|drones?|hardware|embedded|electronics)\b/i, { icon: Bot, from: "#155E75", to: "#1E293B" }],
  [/\b(health\w*|med\w*|bio\w*|pharma\w*)\b/i, { icon: HeartPulse, from: "#9F1239", to: "#3F1D38" }],
  [/\b(fintech|finance|financial|bank\w*|payments?)\b/i, { icon: Landmark, from: "#065F46", to: "#1E293B" }],
  [/\b(climate|green|agri\w*|sustainab\w*|environment\w*|energy)\b/i, { icon: Leaf, from: "#166534", to: "#134E4A" }],
  [/\b(ai|ml|gen ?ai|llms?|agentic|agents?|machine learning|data\w*|neural)\b/i, { icon: BrainCircuit, from: "#5B21B6", to: "#1E3A8A" }],
  [/\b(design\w*|ui|ux|figma)\b/i, { icon: Palette, from: "#A21CAF", to: "#4C1D95" }],
  [/\b(web|apps?|android|flutter|mobile|full ?stack)\b/i, { icon: Smartphone, from: "#1D4ED8", to: "#164E63" }],
  [/\b(idea\w*|innovat\w*)\b/i, { icon: Lightbulb, from: "#B45309", to: "#7C2D12" }],
]
const GENERAL: Look[] = [
  { icon: Code2, from: "#3730A3", to: "#1E1B4B" },
  { icon: Rocket, from: "#0F766E", to: "#1E3A8A" },
  { icon: Code2, from: "#1E40AF", to: "#312E81" },
  { icon: Rocket, from: "#9A3412", to: "#4C0519" },
]

function lookFor(title: string): Look {
  const topic = TOPICS.find(([words]) => words.test(title))
  if (topic) return topic[1]
  let n = 0
  for (const c of title) n = (n * 31 + c.charCodeAt(0)) >>> 0          // the same name always gets the same look
  return GENERAL[n % GENERAL.length]
}

/** "Indian Institute of Technology (IIT), Hyderabad" → "IIT", "Skill Learners" → "SL" */
function initials(name: string) {
  const short = name.match(/\(([A-Z]{2,6})\)/)
  if (short) return short[1]
  const words = name.split(/[^\p{L}\p{N}]+/u).filter((w) => w && !/^(of|and|the|for|in|at|pvt|ltd|private|limited)$/i.test(w))
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return words.slice(0, 3).map((w) => w[0]).join("").toUpperCase()
}

interface ArtProps { title: string; organiser: string | null; className?: string }
const gradient = ({ from, to }: Look) => ({ background: `linear-gradient(125deg, ${from}, ${to})` })

/** Small square with the initials, for lists. Decorative: the names are always written beside it. */
export function HackathonBadge({ title, organiser, className }: ArtProps) {
  const text = initials(organiser || title)
  return (
    <span aria-hidden style={gradient(lookFor(title))}
      className={cn("h-12 min-w-12 px-2 rounded-xl ring-1 ring-inset ring-white/20 flex items-center justify-center font-bold text-white shrink-0",
        text.length > 4 ? "text-[11px]" : "text-sm", className)}>
      {text}
    </span>
  )
}

/** The top of a card. `children` (time left, entry fee) sit over it; hovering a parent `group` moves the icon. */
export function HackathonBanner({ title, organiser, children }: ArtProps & { children?: React.ReactNode }) {
  const look = lookFor(title)
  return (
    <div className="relative h-28 overflow-hidden" style={gradient(look)}>
      <div aria-hidden className="absolute inset-0 opacity-20"
        style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.55) 1px, transparent 1px)", backgroundSize: "14px 14px" }} />
      <look.icon aria-hidden strokeWidth={1.25}
        className="absolute -right-3 -bottom-5 h-28 w-28 text-white/25 transition-transform duration-300 motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-6" />
      <div className="absolute inset-x-4 top-3 flex items-center justify-between gap-2">{children}</div>
      <span aria-hidden className="absolute left-4 bottom-3 h-10 min-w-10 px-2.5 rounded-lg bg-white/15 ring-1 ring-inset ring-white/25 flex items-center justify-center text-sm font-bold text-white">
        {initials(organiser || title)}
      </span>
    </div>
  )
}
