/**
 * The "Query map": a query's steps in the order MySQL runs them, not the order
 * they are written (FROM and JOIN first, SELECT near the end). Rules only, in
 * the browser; it reads the top-level query and leaves subqueries as they are.
 */
import type { SqlSchema } from "./sql-practice"
import { isName, tokenize, type Tok } from "./sql-reader"

export type StepKind = "from" | "where" | "group" | "having" | "select" | "order" | "limit"

export interface MapTable {
  /** the table as written; "subquery" for a SELECT in FROM */
  name: string
  alias: string | null
  /** rows in the sample database; null for a CTE or subquery */
  rows: number | null
  /** null for the first table; "JOIN", "LEFT JOIN", "," … for the others */
  join: string | null
  on: string | null
  /** what the join does, in words */
  note: string | null
  s: number; e: number
}

export interface MapStep {
  kind: StepKind
  /** the keyword: FROM, WHERE, GROUP BY … */
  title: string
  /** the clause as written, on one line */
  text: string
  /** what it does, in words */
  note: string
  /** 1 = runs first */
  runs: number
  /** where it is in the text: 1 = written first */
  written: number
  s: number; e: number
}

export interface QueryMap {
  steps: MapStep[]
  tables: MapTable[]
  ctes: string[]
  /** other SELECTs joined with UNION / EXCEPT / INTERSECT (only the first is drawn) */
  unions: number
  distinct: boolean
}

const RUN_ORDER: StepKind[] = ["from", "where", "group", "having", "select", "order", "limit"]
const TITLES: Record<StepKind, string> = {
  from: "FROM", where: "WHERE", group: "GROUP BY", having: "HAVING", select: "SELECT", order: "ORDER BY", limit: "LIMIT",
}
const CLAUSE_KIND: Record<string, StepKind> = {
  SELECT: "select", FROM: "from", WHERE: "where", GROUP: "group", HAVING: "having", ORDER: "order", LIMIT: "limit",
}
const JOIN_WORDS = new Set(["LEFT", "RIGHT", "INNER", "OUTER", "CROSS", "NATURAL", "FULL"])
const SET_OPS = new Set(["UNION", "EXCEPT", "INTERSECT"])

const oneLine = (s: string, max = 140) => {
  const t = s.replace(/\s+/g, " ").trim().replace(/;$/, "")
  return t.length > max ? t.slice(0, max - 1) + "…" : t
}

function one(table: string) {
  const t = table.replace(/_/g, " ")
  if (t.endsWith("ies")) return t.slice(0, -3) + "y"
  if (t.endsWith("ses")) return t.slice(0, -2)
  return t.endsWith("s") ? t.slice(0, -1) : t
}

interface Mark { kind: string; s: number; body: number; i: number }

/** The map of a query, or null when there is nothing to draw yet. */
export function buildMap(sql: string, schema: SqlSchema | undefined): QueryMap | null {
  if (!schema || !sql.trim()) return null
  const toks = tokenize(sql)
  const marks: Mark[] = []
  const ctes: string[] = []
  let depth = 0, stop = sql.length, unions = 0, seenSelect = false, inFrom = false
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    if (t.v === "(") { depth++; continue }
    if (t.v === ")") { depth = Math.max(0, depth - 1); continue }
    if (depth !== 0) continue
    if (t.v === ";") { stop = Math.min(stop, t.s); break }
    if (t.k !== "word" && t.v !== ",") continue
    if (SET_OPS.has(t.u)) {
      unions++
      if (stop === sql.length) stop = t.s
      continue
    }
    if (stop !== sql.length) continue
    // WITH name AS (…), name2 AS (…): the CTE names
    if (!seenSelect && isName(t) && (toks[i + 1]?.u === "AS" || toks[i + 1]?.v === "(")) { ctes.push(t.v); continue }
    const kind = CLAUSE_KIND[t.u]
    if (kind) {
      if (kind === "select") seenSelect = true
      inFrom = kind === "from"
      const by = (t.u === "GROUP" || t.u === "ORDER") && toks[i + 1]?.u === "BY" ? 1 : 0
      marks.push({ kind, s: t.s, body: toks[i + 1 + by]?.s ?? t.e, i: i + by })
      i += by
      continue
    }
    if (t.u === "JOIN" || t.u === "STRAIGHT_JOIN") {
      let j = i
      while (j > 0 && toks[j - 1].k === "word" && JOIN_WORDS.has(toks[j - 1].u)) j--
      const words = toks.slice(j, i + 1).map((x) => x.u).filter((w) => w !== "OUTER")
      marks.push({ kind: words.join(" "), s: toks[j].s, body: toks[i + 1]?.s ?? t.e, i })
      continue
    }
    if (t.u === "ON" || t.u === "USING") { marks.push({ kind: t.u, s: t.s, body: toks[i + 1]?.s ?? t.e, i }); continue }
    // a comma between tables in FROM is a join too
    if (t.v === "," && inFrom) marks.push({ kind: ",", s: t.s, body: toks[i + 1]?.s ?? t.e, i })
  }
  if (!marks.some((m) => m.kind === "select")) return null
  const endOf = (k: number) => (k + 1 < marks.length ? marks[k + 1].s : stop)
  const textOf = (k: number) => sql.slice(marks[k].body, endOf(k))

  // the tables: FROM, then each JOIN or comma, with its ON
  const tables: MapTable[] = []
  const tableName = (from: number, to: number) => {
    const inner = toks.filter((t) => t.s >= from && t.e <= to)
    if (inner[0]?.v === "(") {
      const close = (() => { let d = 0; for (let x = 0; x < inner.length; x++) { if (inner[x].v === "(") d++; else if (inner[x].v === ")" && --d === 0) return x } return inner.length - 1 })()
      const rest = inner.slice(close + 1).filter((t) => t.u !== "AS")
      return { name: "subquery", alias: rest[0] && isName(rest[0]) ? rest[0].v : null, real: false }
    }
    let k = 0
    if (inner[1]?.v === "." && inner[2]) k = 2
    const name = inner[k] as Tok | undefined
    const after = inner.slice(k + 1).filter((t) => t.u !== "AS")
    return { name: name?.v ?? "", alias: after[0] && isName(after[0]) ? after[0].v : null, real: true }
  }
  for (let k = 0; k < marks.length; k++) {
    const m = marks[k]
    if (m.kind !== "from" && !/JOIN|^,$/.test(m.kind)) continue
    const tEnd = endOf(k)
    const t = tableName(m.body, tEnd)
    if (!t.name) continue
    const tb = t.real ? schema.tables.find((x) => x.name.toLowerCase() === t.name.toLowerCase()) : undefined
    const onMark = marks[k + 1] && (marks[k + 1].kind === "ON" || marks[k + 1].kind === "USING") ? k + 1 : -1
    const onText = onMark >= 0 ? `${marks[onMark].kind === "USING" ? "USING " : ""}${oneLine(textOf(onMark), 90)}` : null
    tables.push({
      name: tb?.name ?? t.name, alias: t.alias, rows: tb?.rows ?? null,
      join: m.kind === "from" ? null : m.kind, on: onText, note: null,
      s: m.s, e: onMark >= 0 ? endOf(onMark) : tEnd,
    })
  }
  for (const [n, t] of tables.entries()) {
    if (!t.join) continue
    const before = tables.slice(0, n).map((x) => x.alias ?? x.name).join(" + ")
    const who = t.name === "subquery" ? "row of the subquery" : one(t.name)
    const kind = t.join.replace("INNER ", "")
    t.note = kind === "," || kind === "CROSS JOIN" || (!t.on && !kind.startsWith("NATURAL"))
      ? `Pairs every row of ${before} with every ${who}${t.rows ? ` (× ${t.rows})` : ""}.`
      : kind.startsWith("LEFT")
        ? `Adds the matching ${who} to each row; rows with none stay, with NULLs.`
        : kind.startsWith("RIGHT")
          ? `Keeps every ${who}, adding the matching rows of ${before}; ${who}s with none get NULLs.`
          : `Adds the matching ${who} to each row; rows with no match drop out.`
  }

  // the steps, in the order they run
  const steps: MapStep[] = []
  let distinct = false
  /** the clauses in the order they are written */
  const written = marks.filter((m) => m.kind in TITLES)
  for (const kind of RUN_ORDER) {
    const k = marks.findIndex((m) => m.kind === kind)
    if (k < 0) continue
    // FROM's text runs to the end of its last JOIN
    let e = endOf(k)
    if (kind === "from") {
      let j = k
      while (j + 1 < marks.length && !(marks[j + 1].kind in TITLES)) j++
      e = endOf(j)
    }
    const text = oneLine(sql.slice(marks[k].body, e))
    let note = ""
    if (kind === "from") {
      const first = tables[0]
      note = first
        ? `Starts with ${first.rows !== null ? `all ${first.rows} rows of ${first.name}` : `the rows of ${first.name}`}${tables.length > 1 ? `, then joins ${tables.length - 1} more` : ""}.`
        : "Reads the tables."
    } else if (kind === "where") note = `Keeps only the rows where ${oneLine(text, 80)}. The other rows are gone before anything is counted.`
    else if (kind === "group") note = `Makes one row for each ${oneLine(text, 60)}. COUNT, SUM, AVG… now work per group.`
    else if (kind === "having") note = `Keeps only the groups where ${oneLine(text, 80)}.`
    else if (kind === "select") {
      distinct = /^DISTINCT\b/i.test(text)
      note = `Picks the columns to show${/\bOVER\s*\(/i.test(text) ? " and works out the window functions" : ""}.${distinct ? " DISTINCT then drops repeated rows." : ""}`
    } else if (kind === "order") note = `Sorts the rows by ${oneLine(text, 60)}.`
    else if (kind === "limit") {
      const m = /^(\d+)\s*(?:,\s*(\d+)|\s+OFFSET\s+(\d+))?/i.exec(text.trim())
      note = !m ? "Keeps only some rows." : m[2] ? `Skips ${m[1]} rows and keeps the next ${m[2]}.`
        : m[3] ? `Skips ${m[3]} rows and keeps the next ${m[1]}.` : `Keeps the first ${m[1]} rows.`
    }
    steps.push({
      kind, title: TITLES[kind], text, note, runs: steps.length + 1,
      written: written.findIndex((m) => m === marks[k]) + 1, s: marks[k].s, e,
    })
  }
  return { steps, tables, ctes, unions, distinct }
}
