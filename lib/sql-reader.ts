/**
 * Reads a student's SQL in the browser, as they type: which tables and columns
 * it uses (for highlighting the schema) and the usual mistakes (as hints).
 *
 * It only reads: nothing is run and nothing leaves the page. It is a helper,
 * not a gate — the runner's own check and MySQL decide what runs, so when the
 * reader is unsure it stays quiet rather than warn about a valid query.
 */
import type { SqlSchema, SqlTable } from "./sql-practice"

export type HintLevel = "error" | "warning" | "info"
export interface Hint { code: string; level: HintLevel; message: string; start: number; end: number }
export interface Reading {
  /** Schema tables the query reads. */
  tables: string[]
  /** "table.column" for every column it names. */
  columns: string[]
  hints: Hint[]
}

/** Same as the runner's limit; longer text is not read. */
export const READ_LIMIT = 10000
const MAX_HINTS = 8

// ---------------------------------------------------------------- tokens

type Kind = "word" | "quoted" | "string" | "number" | "op" | "punct"
export interface Tok { k: Kind; v: string; u: string; s: number; e: number }

const OPS = ["<=>", "->>", ">=", "<=", "<>", "!=", ":=", "||", "&&", "->", "=", "<", ">", "+", "-", "*", "/", "%", "!", "~", "^", "&", "|"]

export function tokenize(sql: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  const n = sql.length
  const push = (k: Kind, s: number, e: number, v = sql.slice(s, e)) => out.push({ k, v, u: v.toUpperCase(), s, e })
  while (i < n) {
    const c = sql[i]
    if (/\s/.test(c)) { i++; continue }
    if ((c === "-" && sql[i + 1] === "-" && (i + 2 >= n || /\s/.test(sql[i + 2]))) || c === "#") {
      while (i < n && sql[i] !== "\n") i++
      continue
    }
    if (c === "/" && sql[i + 1] === "*") {
      const end = sql.indexOf("*/", i + 2)
      i = end < 0 ? n : end + 2
      continue
    }
    if (c === "'" || c === '"' || c === "`") {
      const s = i++
      while (i < n) {
        if (sql[i] === "\\" && c !== "`") { i += 2; continue }
        if (sql[i] === c) { if (sql[i + 1] === c) { i += 2; continue } i++; break }
        i++
      }
      if (c === "`") push("quoted", s, i, sql.slice(s + 1, i - (sql[i - 1] === "`" && i - 1 > s ? 1 : 0)).replace(/``/g, "`"))
      else push("string", s, i)
      continue
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(sql[i + 1] ?? ""))) {
      const m = /^(\d*\.?\d+(?:[eE][+-]?\d+)?|\d+\.)/.exec(sql.slice(i))
      const len = m ? m[0].length : 1
      push("number", i, i + len)
      i += len
      continue
    }
    if (/[A-Za-z_$\u0080-\uffff]/.test(c)) {
      const s = i
      while (i < n && /[\w$\u0080-\uffff]/.test(sql[i])) i++
      push("word", s, i)
      continue
    }
    if ("(),.;".includes(c)) { push("punct", i, i + 1); i++; continue }
    const op = OPS.find((o) => sql.startsWith(o, i)) ?? c
    push("op", i, i + op.length)
    i += op.length
  }
  return out
}

// ---------------------------------------------------------------- words

const KEYWORDS = new Set(`
SELECT FROM WHERE GROUP BY HAVING ORDER LIMIT OFFSET WINDOW WITH RECURSIVE AS ON USING
JOIN INNER LEFT RIGHT OUTER CROSS NATURAL FULL STRAIGHT_JOIN LATERAL UNION EXCEPT INTERSECT ALL DISTINCT DISTINCTROW
AND OR NOT XOR IS NULL TRUE FALSE UNKNOWN IN EXISTS ANY SOME BETWEEN LIKE ESCAPE REGEXP RLIKE SOUNDS DIV MOD
CASE WHEN THEN ELSE END ASC DESC ROLLUP OVER PARTITION ROWS RANGE UNBOUNDED PRECEDING FOLLOWING CURRENT ROW
INTERVAL MICROSECOND SECOND MINUTE HOUR DAY WEEK MONTH QUARTER YEAR SECOND_MICROSECOND MINUTE_SECOND HOUR_MINUTE
DAY_HOUR DAY_MINUTE DAY_SECOND HOUR_SECOND YEAR_MONTH SEPARATOR BINARY COLLATE SIGNED UNSIGNED DECIMAL CHAR
VARCHAR DATE DATETIME TIME TIMESTAMP INT INTEGER DOUBLE FLOAT JSON NCHAR REAL LEADING TRAILING BOTH
CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP LOCALTIME LOCALTIMESTAMP UTC_DATE UTC_TIME UTC_TIMESTAMP
HIGH_PRIORITY SQL_SMALL_RESULT SQL_BIG_RESULT SQL_CALC_FOUND_ROWS SQL_NO_CACHE FOR SHARE UPDATE NOWAIT SKIP LOCKED
`.trim().split(/\s+/))

/** Aggregates: one value for a group of rows (unless followed by OVER). */
const AGGREGATES = new Set(["COUNT", "SUM", "AVG", "MIN", "MAX", "GROUP_CONCAT", "STD", "STDDEV", "STDDEV_POP",
  "STDDEV_SAMP", "VARIANCE", "VAR_POP", "VAR_SAMP", "BIT_AND", "BIT_OR", "BIT_XOR", "JSON_ARRAYAGG", "JSON_OBJECTAGG", "ANY_VALUE"])

const CLAUSES = new Set(["SELECT", "FROM", "WHERE", "GROUP", "HAVING", "ORDER", "LIMIT", "WINDOW"])
const JOINS = new Set(["JOIN", "STRAIGHT_JOIN"])
const SET_OPS = new Set(["UNION", "EXCEPT", "INTERSECT"])

export const isName = (t: Tok | undefined) => !!t && (t.k === "quoted" || (t.k === "word" && !KEYWORDS.has(t.u)))
const low = (s: string) => s.toLowerCase()

/** Levenshtein distance, for "did you mean". */
function distance(a: string, b: string) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]
    d[0] = i
    for (let j = 1; j <= b.length; j++) {
      const t = d[j]
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = t
    }
  }
  return d[b.length]
}

function closest(word: string, options: string[]) {
  const w = low(word)
  let best: string | null = null, bestD = Infinity
  for (const o of options) {
    const dd = distance(w, low(o))
    if (dd < bestD) { bestD = dd; best = o }
  }
  return best && bestD <= Math.max(1, Math.min(3, Math.floor(w.length / 3))) ? best : null
}

// ---------------------------------------------------------------- structure

interface TRef { name: string; alias: string | null; real: SqlTable | null; virtual: boolean; tok: Tok }
interface Frame { fn: string | null; window: boolean }
interface Ref {
  q: string | null; qTok: Tok | null
  col: string; tok: Tok
  scope: Scope; clause: string; frames: Frame[]
}
interface Join { tok: Tok; exempt: boolean; done: boolean; hasOn: boolean }
interface Scope {
  parent: Scope | null
  tables: TRef[]
  ctes: Set<string>
  outAliases: Set<string>
  using: Set<string>
  joins: Join[]
  clause: string
  /** "table" = a table name comes next, "alias" = maybe its alias, "cte" = a CTE name */
  expect: "table" | "alias" | "cte" | null
  hasGroup: boolean
  groupLoose: boolean
  aggTok: Tok | null
  limitTok: Tok | null
  hasOrder: boolean
  /** a derived table's scope: its parent waits for the alias */
  derived: boolean
}

const newScope = (parent: Scope | null): Scope => ({
  parent, tables: [], ctes: new Set(), outAliases: new Set(), using: new Set(), joins: [], clause: "", expect: null,
  hasGroup: false, groupLoose: false, aggTok: null, limitTok: null, hasOrder: false, derived: false,
})

type StackItem = { scope: Scope; parens: Frame[] }

/** Read a query against one database's schema. */
export function readQuery(sql: string, schema: SqlSchema | undefined): Reading {
  const empty: Reading = { tables: [], columns: [], hints: [] }
  if (!schema || !sql.trim() || sql.length > READ_LIMIT) return empty
  const toks = tokenize(sql)
  if (!toks.length) return empty

  const hints: Hint[] = []
  /** suggestions cost a search each: none once there are far more hints than are shown */
  const room = () => hints.length < MAX_HINTS * 2
  const hint = (code: string, level: HintLevel, message: string, a: Tok, b: Tok = a) => {
    if (!hints.some((h) => h.code === code && h.start === a.s)) hints.push({ code, level, message, start: a.s, end: b.e })
  }
  const tableByName = new Map(schema.tables.map((t) => [low(t.name), t]))
  const scopes: Scope[] = []
  const refs: Ref[] = []

  // -- only a SELECT runs; say so before the runner does
  const first = toks.find((t) => !(t.k === "punct" && t.v === "("))
  if (first && first.k === "word" && first.u !== "SELECT" && first.u !== "WITH") {
    const typo = closest(first.v, ["SELECT", "WITH"])
    const STATEMENTS = ["INSERT", "UPDATE", "DELETE", "REPLACE", "MERGE", "CREATE", "ALTER", "DROP", "TRUNCATE", "RENAME",
      "GRANT", "REVOKE", "SET", "USE", "SHOW", "DESCRIBE", "DESC", "EXPLAIN", "CALL", "LOAD", "HANDLER", "LOCK", "UNLOCK"]
    hint("not_select", "error", typo
      ? `A query starts with SELECT (or WITH). Did you mean ${typo}?`
      : STATEMENTS.includes(first.u)
        ? `Only SELECT queries run here. ${first.u} changes or describes data, and it is refused.`
        : "A query starts with SELECT (or WITH).", first)
  }
  const semi = toks.findIndex((t) => t.k === "punct" && t.v === ";")
  if (semi >= 0 && semi < toks.length - 1) {
    hint("two_statements", "error", "One query at a time: remove what comes after the ;", toks[semi + 1], toks[toks.length - 1])
  }

  const top = newScope(null)
  scopes.push(top)
  const stack: StackItem[] = [{ scope: top, parens: [] }]
  const cur = () => stack[stack.length - 1]
  /** a subquery scope waiting for its closing paren, and what it is */
  const opened = new Map<Scope, "derived" | "cte" | "sub">()

  const closeJoin = (sc: Scope) => {
    const j = sc.joins[sc.joins.length - 1]
    if (j && !j.done) j.done = true
  }
  const addTable = (sc: Scope, nameTok: Tok) => {
    const name = nameTok.v
    const inCte = (() => { for (let s: Scope | null = sc; s; s = s.parent) if (s.ctes.has(low(name))) return true; return false })()
    const real = inCte ? null : tableByName.get(low(name)) ?? null
    sc.tables.push({ name, alias: null, real, virtual: inCte, tok: nameTok })
    if (!inCte && !real) {
      const near = room() && closest(name, schema.tables.map((t) => t.name))
      hint("unknown_table", "error",
        `There is no table ${name} in the ${schema.label} database.${near ? ` Did you mean ${near}?` : ""}`, nameTok)
    }
  }

  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    const item = cur()
    const sc = item.scope
    const level = item.parens.length
    const next = toks[i + 1]
    const prev = toks[i - 1]

    if (t.k === "punct" && t.v === ";") break

    // -- parentheses: a subquery opens a scope, anything else is a group or a call
    if (t.k === "punct" && t.v === "(") {
      if (next && next.k === "word" && (next.u === "SELECT" || next.u === "WITH")) {
        const child = newScope(sc)
        scopes.push(child)
        const kind = level === 0 && sc.expect === "table" ? "derived" : level === 0 && sc.clause === "with" ? "cte" : "sub"
        opened.set(child, kind)
        if (kind === "derived") sc.expect = null
        stack.push({ scope: child, parens: [] })
        continue
      }
      // a CTE's own column list: names, not columns to look up
      if (sc.clause === "with" && level === 0 && prev && isName(prev)) {
        let depth = 0
        for (; i < toks.length; i++) {
          if (toks[i].v === "(") depth++
          else if (toks[i].v === ")" && --depth === 0) break
        }
        continue
      }
      const fn = prev && prev.k === "word" ? prev.u : null
      if (fn && AGGREGATES.has(fn) && level === 0 && sc.clause === "where") {
        hint("aggregate_in_where", "error",
          `${fn}() can't be used in WHERE: WHERE looks at one row at a time. Put this condition in HAVING, after GROUP BY.`, prev, t)
      }
      item.parens.push({ fn, window: false })
      continue
    }
    if (t.k === "punct" && t.v === ")") {
      if (level > 0) {
        const f = item.parens.pop()!
        if (f.fn && next && next.k === "word" && next.u === "OVER") f.window = true
        else if (f.fn && AGGREGATES.has(f.fn) && sc.clause === "select" && !sc.aggTok) sc.aggTok = prev
        continue
      }
      if (stack.length > 1) {
        stack.pop()
        const kind = opened.get(sc)
        const parent = cur().scope
        if (kind === "derived") {
          parent.tables.push({ name: "(subquery)", alias: null, real: null, virtual: true, tok: t })
          parent.expect = "alias"
        }
      }
      continue
    }

    if (t.k === "word" && level === 0) {
      // -- clauses of this scope
      if (t.u === "WITH" && (sc.clause === "" || sc.clause === "with")) { sc.clause = "with"; sc.expect = "cte"; continue }
      if (t.u === "RECURSIVE" && sc.clause === "with") continue
      if (SET_OPS.has(t.u)) {
        // the next SELECT starts afresh, seeing the same CTEs
        closeJoin(sc)
        const sib = newScope(sc.parent)
        sc.ctes.forEach((c) => sib.ctes.add(c))
        scopes.push(sib)
        if (opened.has(sc)) opened.set(sib, opened.get(sc)!)
        item.scope = sib
        continue
      }
      if (CLAUSES.has(t.u)) {
        closeJoin(sc)
        sc.clause = t.u === "GROUP" ? "group" : t.u === "ORDER" ? "order" : low(t.u)
        sc.expect = t.u === "FROM" ? "table" : null
        if (t.u === "GROUP") sc.hasGroup = true
        if (t.u === "ORDER") sc.hasOrder = true
        if (t.u === "LIMIT") sc.limitTok = t
        if ((t.u === "GROUP" || t.u === "ORDER") && next?.u === "BY") i++
        continue
      }
      if (JOINS.has(t.u)) {
        closeJoin(sc)
        const before = toks.slice(Math.max(0, i - 3), i).map((x) => x.u)
        sc.joins.push({ tok: t, exempt: before.includes("CROSS") || before.includes("NATURAL"), done: false, hasOn: false })
        sc.clause = "from"
        sc.expect = "table"
        continue
      }
      if (t.u === "ON" || t.u === "USING") {
        const j = sc.joins[sc.joins.length - 1]
        if (j && !j.done) j.hasOn = true
        sc.expect = null
        sc.clause = t.u === "USING" ? "using" : "on"
        continue
      }
    }

    // GROUP BY 1: a column by its place in SELECT, which this reader doesn't follow
    if (t.k === "number" && sc.clause === "group" && level === 0) { sc.groupLoose = true; continue }

    if (t.k === "punct" && t.v === "," && level === 0) {
      if (sc.clause === "from") { closeJoin(sc); sc.expect = "table" }
      if (sc.clause === "with") sc.expect = "cte"
      continue
    }

    // -- where a name is a table, an alias or a CTE
    if (level === 0 && sc.expect === "cte" && isName(t)) { sc.ctes.add(low(t.v)); sc.expect = null; continue }
    if (level === 0 && sc.expect === "table" && isName(t)) {
      let nameTok = t
      if (next?.v === "." && isName(toks[i + 2])) { nameTok = toks[i + 2]; i += 2 }
      addTable(sc, nameTok)
      sc.expect = "alias"
      continue
    }
    if (level === 0 && sc.expect === "alias") {
      if (t.k === "word" && t.u === "AS") continue
      if (isName(t)) { sc.tables[sc.tables.length - 1].alias = t.v; sc.expect = null; continue }
      sc.expect = null
    }

    // -- = NULL is never true
    if (t.k === "op" && (t.v === "=" || t.v === "!=" || t.v === "<>") && next?.k === "word" && next.u === "NULL") {
      hint("eq_null", "warning",
        `${t.v} NULL is never true, not even for empty values. Write IS ${t.v === "=" ? "" : "NOT "}NULL instead.`, t, next)
      i++
      continue
    }

    // "AS month": a name given in SELECT, even one that is also a word of SQL
    if (t.k === "word" && prev?.u === "AS" && sc.clause === "select" && level === 0) { sc.outAliases.add(low(t.v)); continue }
    // GROUP BY month, where month is such a name: the check below can't follow it
    if (t.k === "word" && sc.clause === "group" && level === 0 && sc.outAliases.has(low(t.v))) { sc.groupLoose = true; continue }

    // -- names: columns, unless they are a call or an alias
    if (!isName(t)) continue
    if (t.k === "word" && next?.v === "(") continue
    if (prev && prev.k === "word" && prev.u === "AS") {
      if (sc.clause === "select" && level === 0) sc.outAliases.add(low(t.v))
      continue
    }
    // "COUNT(*) total", "first_name fname": a name right after a value is its alias
    if (sc.clause === "select" && level === 0 && prev &&
      (prev.v === ")" || prev.k === "number" || prev.k === "string" || prev.u === "END" || isName(prev))) {
      sc.outAliases.add(low(t.v))
      continue
    }
    if (sc.clause === "using") { sc.using.add(low(t.v)) }
    if (next?.v === "." && toks[i + 2]) {
      let q = t, col = toks[i + 2]
      i += 2
      // db.table.column
      if (toks[i + 1]?.v === "." && toks[i + 2]) { q = col; col = toks[i + 2]; i += 2 }
      if (col.v === "*" || isName(col)) {
        refs.push({ q: q.v, qTok: q, col: col.v, tok: col, scope: sc, clause: sc.clause, frames: [...item.parens] })
      }
      continue
    }
    if (prev?.k === "word" && prev.u === "OVER") continue // a named window
    refs.push({ q: null, qTok: null, col: t.v, tok: t, scope: sc, clause: sc.clause, frames: [...item.parens] })
  }

  // -- joins left without ON / USING
  for (const sc of scopes) {
    for (const j of sc.joins) {
      if (!j.hasOn && !j.exempt) {
        hint("join_without_on", "warning",
          "This JOIN has no ON, so every row is paired with every row of the other table. Add ON a.key = b.key.", j.tok)
      }
    }
  }

  // -- columns: look them up
  const used = { tables: new Set<string>(), columns: new Set<string>() }
  for (const sc of scopes) for (const tr of sc.tables) if (tr.real) used.tables.add(tr.real.name)
  const virtualAround = (sc: Scope) => { for (let s: Scope | null = sc; s; s = s.parent) if (s.tables.some((x) => x.virtual)) return true; return false }
  const allColumns = schema.tables.flatMap((tb) => tb.columns.map((c) => ({ table: tb.name, column: c.name })))
  /** where each ref landed, for the GROUP BY check */
  const resolved = new Map<Ref, { table: SqlTable; column: string } | "alias" | null>()

  for (const r of refs) {
    if (r.q) {
      let found: TRef | null = null, byName: TRef | null = null
      for (let s: Scope | null = r.scope; s && !found; s = s.parent) {
        found = s.tables.find((x) => x.alias && low(x.alias) === low(r.q!)) ?? s.tables.find((x) => !x.alias && low(x.name) === low(r.q!)) ?? null
        byName = byName ?? s.tables.find((x) => x.alias && low(x.name) === low(r.q!)) ?? null
      }
      if (!found) {
        if (byName) {
          hint("use_alias", "error", `${byName.name} is called ${byName.alias} in this query: write ${byName.alias}.${r.col}.`, r.qTok!)
        } else if (tableByName.has(low(r.q))) {
          hint("table_not_joined", "error", `${r.q} isn't in FROM or a JOIN of this query. Join it first, then use its columns.`, r.qTok!)
        } else if (!virtualAround(r.scope)) {
          hint("unknown_alias", "error", `${r.q} isn't a table or alias in this query.`, r.qTok!)
        }
        resolved.set(r, null)
        continue
      }
      if (!found.real) { resolved.set(r, null); continue }
      if (r.col === "*") { resolved.set(r, null); continue }
      const col = found.real.columns.find((c) => low(c.name) === low(r.col))
      if (!col) {
        const near = room() && closest(r.col, found.real.columns.map((c) => c.name))
        const elsewhere = allColumns.filter((c) => low(c.column) === low(r.col)).map((c) => c.table)
        hint("unknown_column", "error",
          `${found.real.name} has no column ${r.col}.${near ? ` Did you mean ${r.q}.${near}?` : elsewhere.length ? ` It is in ${elsewhere.join(", ")}.` : ""}`, r.tok)
        resolved.set(r, null)
        continue
      }
      used.columns.add(`${found.real.name}.${col.name}`)
      resolved.set(r, { table: found.real, column: col.name })
      continue
    }

    // unqualified: the innermost scope that has it wins
    let done = false
    for (let s: Scope | null = r.scope; s && !done; s = s.parent) {
      const hits = s.tables.filter((x) => x.real?.columns.some((c) => low(c.name) === low(r.col)))
      if (hits.length === 0) {
        if (s.tables.some((x) => x.virtual)) { done = true; resolved.set(r, null) }
        continue
      }
      done = true
      const real = hits[0].real!
      const col = real.columns.find((c) => low(c.name) === low(r.col))!
      hits.forEach((h) => used.columns.add(`${h.real!.name}.${col.name}`))
      resolved.set(r, { table: real, column: col.name })
      const distinct = new Set(hits.map((h) => h.alias ?? h.name))
      if (distinct.size > 1 && !s.using.has(low(r.col)) && r.clause !== "using") {
        const names = [...distinct]
        hint("ambiguous", "error",
          `${col.name} is in more than one table here (${names.join(", ")}). Say which: ${names[0]}.${col.name}.`, r.tok)
      }
    }
    if (done) continue
    // not a column of any table in reach
    const alias = (() => { for (let s: Scope | null = r.scope; s; s = s.parent) if (s.outAliases.has(low(r.col))) return true; return false })()
    if (alias) {
      resolved.set(r, "alias")
      if (r.clause === "where" || r.clause === "on") {
        hint("alias_in_where", "error",
          `${r.col} is a name given in SELECT, and WHERE runs before SELECT, so it doesn't know it yet. Repeat the expression, or use HAVING.`, r.tok)
      }
      continue
    }
    resolved.set(r, null)
    if (r.clause === "using" || virtualAround(r.scope)) continue
    const scopeTables = r.scope.tables.filter((x) => x.real).map((x) => x.real!.name)
    const elsewhere = allColumns.filter((c) => low(c.column) === low(r.col)).map((c) => c.table)
    if (elsewhere.length) {
      hint("column_not_joined", "error",
        `${r.col} isn't in ${scopeTables.length ? scopeTables.join(", ") : "the tables of this query"}. It is in ${elsewhere.join(", ")}: join that table.`, r.tok)
    } else {
      const near = room() && closest(r.col, r.scope.tables.flatMap((x) => x.real?.columns.map((c) => c.name) ?? []))
      hint("unknown_column", "error",
        `There is no column ${r.col}${scopeTables.length ? ` in ${scopeTables.join(", ")}` : ""}.${near ? ` Did you mean ${near}?` : ""}`, r.tok)
    }
  }

  // -- GROUP BY: every plain column must be grouped (MySQL runs with ONLY_FULL_GROUP_BY)
  for (const sc of scopes) {
    const mine = refs.filter((r) => r.scope === sc)
    const plain = (r: Ref) => !r.frames.some((f) => f.window || (f.fn && AGGREGATES.has(f.fn)) || f.fn === "OVER")
    const outside = mine.filter((r) => (r.clause === "select" || r.clause === "having" || r.clause === "order") && plain(r))
    if (sc.hasGroup) {
      if (sc.groupLoose) continue
      const group = mine.filter((r) => r.clause === "group")
      if (group.some((r) => resolved.get(r) === "alias" || resolved.get(r) === null)) continue
      const groupKeys = new Set(group.map((r) => {
        const x = resolved.get(r) as { table: SqlTable; column: string }
        return `${x.table.name}.${low(x.column)}`
      }))
      for (const r of outside) {
        const x = resolved.get(r)
        if (!x || x === "alias") continue
        const key = `${x.table.name}.${low(x.column)}`
        const pk = x.table.columns.filter((c) => c.primary).map((c) => `${x.table.name}.${low(c.name)}`)
        if (groupKeys.has(key) || (pk.length > 0 && pk.every((k) => groupKeys.has(k)))) continue
        hint("not_grouped", "error",
          `${r.q ? `${r.q}.` : ""}${r.col} isn't in GROUP BY. Add it to GROUP BY, or wrap it in an aggregate such as MAX(${r.col}).`, r.tok)
      }
    } else if (sc.aggTok) {
      const bare = outside.find((r) => r.clause === "select" && resolved.get(r) && resolved.get(r) !== "alias")
      if (bare) {
        hint("agg_without_group", "error",
          `An aggregate like COUNT() makes one row of all rows, but ${bare.col} has a value per row. Add GROUP BY ${bare.q ? `${bare.q}.` : ""}${bare.col}, or leave it out.`, bare.tok)
      }
    }
  }

  // -- LIMIT without ORDER BY, at the top: "the first 5" of no particular order
  if (top.limitTok && !top.hasOrder && top.tables.length > 0) {
    hint("limit_without_order", "info", "LIMIT without ORDER BY picks rows in no set order. Add ORDER BY to decide which rows come first.", top.limitTok)
  }

  hints.sort((a, b) => a.start - b.start)
  const order: HintLevel[] = ["error", "warning", "info"]
  const kept = [...hints].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level)).slice(0, MAX_HINTS)
  return {
    tables: [...used.tables],
    columns: [...used.columns],
    hints: hints.filter((h) => kept.includes(h)),
  }
}
