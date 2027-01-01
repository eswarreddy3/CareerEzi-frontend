"use client"

/**
 * A small drawing of what each coding topic teaches, which acts it out while its card is hovered
 * or focused: bars sort themselves, a window slides, a tree lights up level by level.
 *
 * Drawn on 200 x 80 with two tokens: grey lines and one accent (`currentColor`). The card drives
 * the `on` / `off` variants; under reduced motion they are never switched on.
 */

import { motion, type Variants } from "framer-motion"
import { EASE } from "@/components/saarthi/agents"

const move = (to: Record<string, number | number[]>, delay = 0, duration = 0.6): Variants => {
  const from = Object.fromEntries(Object.keys(to).map((k) => [k, k === "scale" || k === "opacity" ? 1 : 0]))
  return { off: { ...from, transition: { duration: 0.35, ease: EASE } }, on: { ...to, transition: { duration, delay, ease: EASE } } }
}
/** Lights an element up, in turn. */
const light = (delay = 0): Variants => ({
  off: { opacity: 0, transition: { duration: 0.25 } }, on: { opacity: 1, transition: { duration: 0.25, delay } },
})
const grow = (from: number, delay = 0): Variants => ({
  off: { scaleX: from, transition: { duration: 0.35, ease: EASE } }, on: { scaleX: 1, transition: { duration: 0.5, delay, ease: EASE } },
})

const LINE = "var(--art-line)"
const box = { fill: "var(--card)", stroke: LINE, strokeWidth: 1.5 }
const hot = { fill: "currentColor", stroke: "currentColor", strokeWidth: 1.5 }
const soft = { fill: "currentColor", fillOpacity: 0.16, stroke: "currentColor", strokeWidth: 1.5 }
const text = { fontSize: 12, fontWeight: 600, textAnchor: "middle" as const, className: "font-mono" }

const CELL = 22
const cellX = (i: number, n: number) => 100 - (n * (CELL + 4) - 4) / 2 + i * (CELL + 4)

/** A row of cells; `lit` ones light up, in the order given. */
function Cells({ n, y = 29, lit = [], always = [], words, step = 0.12 }: { n: number; y?: number; lit?: number[]; always?: number[]; words?: string; step?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = cellX(i, n)
        const turn = lit.indexOf(i)
        return (
          <g key={i}>
            <rect x={x} y={y} width={CELL} height={CELL} rx={5} {...(always.includes(i) ? soft : box)} />
            {turn >= 0 && <motion.rect x={x} y={y} width={CELL} height={CELL} rx={5} {...soft} variants={light(turn * step)} />}
            {words && <text x={x + CELL / 2} y={y + 15} fill="var(--soft-foreground)" {...text}>{words[i]}</text>}
          </g>
        )
      })}
    </>
  )
}

const TREE: [number, number][] = [[100, 14], [64, 40], [136, 40], [44, 66], [84, 66], [116, 66], [156, 66]]
/** A binary tree; its nodes light up in `order`. */
function Tree({ order, words, always = [] }: { order: number[]; words?: string; always?: number[] }) {
  const mark = words ? soft : hot           // what is written in a node must stay readable
  return (
    <>
      {TREE.slice(1).map(([x, y], i) => {
        const [px, py] = TREE[Math.floor(i / 2)]
        return <line key={i} x1={px} y1={py} x2={x} y2={y} stroke={LINE} strokeWidth={1.5} />
      })}
      {TREE.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={9} {...box} />
          {always.includes(i) && <circle cx={x} cy={y} r={9} {...mark} />}
          {order.includes(i) && <motion.circle cx={x} cy={y} r={9} {...mark} variants={light(order.indexOf(i) * 0.13)} />}
          {words && <text x={x} y={y + 4} fill="var(--soft-foreground)" {...text} fontSize={10}>{words[i]}</text>}
        </g>
      ))}
    </>
  )
}

const pointer = "M -6 9 L 0 0 L 6 9 Z"
const SORT = [34, 16, 48, 26, 56, 41]                        // bar heights as they come
const RANK = SORT.map((h) => [...SORT].sort((a, b) => a - b).indexOf(h))

const ART: Record<string, React.ReactNode> = {
  basics: (
    <>
      <rect x={42} y={10} width={116} height={60} rx={8} {...box} />
      <path d="M 54 24 l 6 5 l -6 5" stroke="currentColor" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {[[68, 29, 52], [54, 44, 76], [54, 57, 46]].map(([x, y, w], i) => (
        <motion.rect key={i} x={x} y={y - 2.5} width={w} height={5} rx={2.5} fill={i ? LINE : "currentColor"} style={{ originX: 0 }} variants={grow([0.6, 0.35, 0.8][i], i * 0.15)} />
      ))}
    </>
  ),
  numbers: <Cells n={6} words="112358" always={[5]} lit={[0, 1, 2, 3, 4]} />,
  searching: (
    <>
      <Cells n={7} lit={[4]} step={0} />
      <motion.g variants={move({ x: cellX(4, 7) - cellX(1, 7) }, 0, 0.7)}>
        <circle cx={cellX(1, 7) + 11} cy={40} r={17} fill="none" stroke="currentColor" strokeWidth={2.5} />
        <line x1={cellX(1, 7) + 23} y1={52} x2={cellX(1, 7) + 33} y2={62} stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" />
      </motion.g>
    </>
  ),
  patterns: [0, 1, 2, 3].map((r) => Array.from({ length: 2 * r + 1 }, (_, c) => (
    <motion.circle key={`${r}${c}`} cx={100 + (c - r) * 16} cy={16 + r * 16} r={5} {...(r % 2 ? box : hot)} variants={move({ scale: [1, 0.3, 1.15, 1] }, r * 0.12)} />
  ))),
  strings: <Cells n={5} words="LEVEL" lit={[0, 4, 1, 3, 2]} step={0.14} />,
  "lists-arrays": (
    <>
      <Cells n={5} />
      <motion.g variants={move({ y: 24 }, 0, 0.5)}><rect x={cellX(2, 5)} y={5} width={CELL} height={CELL} rx={5} {...hot} /></motion.g>
      {[0, 1, 2, 3, 4].map((i) => <text key={i} x={cellX(i, 5) + 11} y={66} fill="var(--muted-foreground)" {...text} fontSize={9}>{i}</text>)}
    </>
  ),
  "sets-dictionaries": (
    <>
      <motion.circle cx={80} cy={40} r={27} {...soft} variants={move({ x: 8 })} />
      <motion.circle cx={120} cy={40} r={27} {...soft} variants={move({ x: -8 })} />
    </>
  ),
  sorting: SORT.map((h, i) => (
    <motion.g key={i} variants={move({ x: (RANK[i] - i) * 20 }, i * 0.04, 0.7)}>
      <rect x={43 + i * 20} y={70 - h} width={14} height={h} rx={3.5} {...(h === 56 ? hot : soft)} />
    </motion.g>
  )),
  recursion: [0, 1, 2, 3].map((i) => (
    <motion.rect key={i} x={100 - 54 + i * 14} y={8 + i * 8.5} width={108 - i * 28} height={64 - i * 17} rx={8 - i * 1.5} {...(i === 3 ? hot : box)}
                 variants={move({ scale: [1, 0.86, 1] }, i * 0.12)} />
  )),
  "stack-queue": [0, 1, 2, 3].map((i) => (
    <motion.rect key={i} x={66} y={58 - i * 15} width={68} height={11} rx={4} {...(i === 3 ? hot : box)} variants={i === 3 ? move({ x: 44, y: -4 }) : undefined} />
  )),
  "linked-list": [0, 1, 2, 3].map((i) => (
    <g key={i}>
      {i < 3 && <path d={`M ${55 + i * 40} 40 h 15 m -5 -4 l 5 4 l -5 4`} stroke={LINE} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      <circle cx={40 + i * 40} cy={40} r={12} {...(i === 0 ? hot : box)} />
      {i > 0 && <motion.circle cx={40 + i * 40} cy={40} r={12} {...hot} variants={light(i * 0.18)} />}
    </g>
  )),
  matrix: [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
    <g key={`${r}${c}`}>
      <rect x={66 + c * 17.5} y={6 + r * 17.5} width={14} height={14} rx={3.5} {...box} />
      {r === c && <motion.rect x={66 + c * 17.5} y={6 + r * 17.5} width={14} height={14} rx={3.5} {...hot} variants={{ ...light(r * 0.12), off: { opacity: r ? 0 : 1 } }} />}
    </g>
  ))),
  "two-pointers": (
    <>
      <Cells n={7} y={20} lit={[2, 4]} step={0} />
      {[1, -1].map((side) => (
        <motion.path key={side} d={pointer} fill="currentColor" style={{ translateX: 0 }}
                     variants={{ off: { x: side > 0 ? cellX(0, 7) + 11 : cellX(6, 7) + 11, y: 50 }, on: { x: side > 0 ? cellX(2, 7) + 11 : cellX(4, 7) + 11, y: 50, transition: { duration: 0.7, ease: EASE } } }} />
      ))}
    </>
  ),
  "sliding-window": (
    <>
      <Cells n={7} />
      <motion.rect x={cellX(0, 7) - 4} y={24} width={3 * CELL + 16} height={CELL + 10} rx={8} fill="currentColor" fillOpacity={0.14} stroke="currentColor" strokeWidth={2}
                   variants={move({ x: 4 * (CELL + 4) }, 0, 0.9)} />
    </>
  ),
  "prefix-sums": [14, 22, 32, 44, 58].map((h, i) => (
    <g key={i}>
      <rect x={52 + i * 20} y={70 - h} width={14} height={h} rx={3.5} {...box} />
      <motion.rect x={52 + i * 20} y={70 - h} width={14} height={h} rx={3.5} {...soft} variants={{ ...light(i * 0.12), off: { opacity: i ? 0 : 1 } }} />
    </g>
  )),
  "bit-manipulation": <Cells n={6} words="101101" always={[0, 2]} lit={[3, 5]} />,
  greedy: [20, 15, 11, 8].map((r, i) => (
    <motion.circle key={i} cx={[58, 99, 131, 156][i]} cy={42} r={r} {...(i ? box : hot)} variants={i ? undefined : move({ y: -10 }, 0, 0.45)} />
  )),
  trees: <Tree always={[0]} order={[1, 2, 3, 4, 5, 6]} />,
  heaps: <Tree always={[0]} words="9756231" order={[2, 6]} />,
  tries: <Tree words="•cdauoi" order={[0, 1, 4]} />,
  graphs: (() => {
    const at = [[44, 40], [80, 16], [86, 62], [124, 34], [156, 58]]
    return (
      <>
        {[[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4]].map(([a, b]) => (
          <line key={`${a}${b}`} x1={at[a][0]} y1={at[a][1]} x2={at[b][0]} y2={at[b][1]} stroke={LINE} strokeWidth={1.5} />
        ))}
        <motion.path d="M 44 40 L 80 16 L 124 34 L 156 58" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
                     variants={{ off: { pathLength: 0, opacity: 0 }, on: { pathLength: 1, opacity: 1, transition: { duration: 0.8, ease: EASE, opacity: { duration: 0.01 } } } }} />
        {at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={8} {...(i === 0 || i === 4 ? hot : box)} />)}
      </>
    )
  })(),
  backtracking: (
    <>
      <path d="M 40 40 H 80 L 110 18 H 128 M 80 40 L 110 62 H 156" fill="none" stroke={LINE} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 134 13 l 10 10 m 0 -10 l -10 10" stroke="var(--muted-foreground)" strokeWidth={2} strokeLinecap="round" />
      <motion.circle r={7} fill="currentColor" variants={{
        off: { x: 40, y: 40 },
        on: { x: [40, 80, 110, 122, 110, 80, 110, 156], y: [40, 40, 18, 18, 18, 40, 62, 62], transition: { duration: 1.6, ease: "easeInOut" } },
      }} />
    </>
  ),
  "dp-dynamic-programing": [0, 1, 2, 3, 4].map((i) => (
    <g key={i}>
      <rect x={45 + i * 22.5} y={58 - i * 11} width={20} height={12 + i * 11} rx={4} {...box} />
      <motion.rect x={45 + i * 22.5} y={58 - i * 11} width={20} height={12 + i * 11} rx={4} {...soft} variants={{ ...light(i * 0.13), off: { opacity: i < 2 ? 1 : 0 } }} />
    </g>
  )),
}

const OTHER = (
  <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    <motion.path d="M 82 22 L 62 40 L 82 58" variants={move({ x: -8 })} />
    <motion.path d="M 118 22 L 138 40 L 118 58" variants={move({ x: 8 })} />
    <path d="M 106 18 L 94 62" stroke={LINE} />
  </g>
)

export function TopicArt({ slug }: { slug: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 80" className="h-full w-full [--art-line:color-mix(in_oklab,var(--muted-foreground)_45%,var(--card))]">
      {ART[slug] ?? OTHER}
    </svg>
  )
}
