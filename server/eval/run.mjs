// Minerva eval. Runs every question from a fresh state (sessions carry state turn to turn) and prints one
// table per set. Sets: questions.json (the original 66, legacy), dev.json (tuning), sessions.json
// (multi-turn) and, only with --heldout, heldout.json (never tune on it).
//
//   node eval/run.mjs              legacy + dev + sessions
//   node eval/run.mjs --heldout    also the held-out set
//   node eval/run.mjs --json       machine-readable summary only
//   node eval/run.mjs --strict     exit non-zero unless the exit criteria hold
//
// Exit code (default): non-zero if legacy accuracy < 95% or safety recall < 100% on any set run.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createDialog } from '../src/dialog.mjs'
import { scoreIntents, compileUtterances } from '../src/matcher.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const load = (f) => JSON.parse(readFileSync(join(here, f), 'utf8'))
const args = new Set(process.argv.slice(2))
const asJson = args.has('--json')
const dialog = createDialog()
const { intents } = dialog.data

// Sub-intents added during tuning, mapped to the broad intent they were split from. When an expected
// sub-intent does not exist yet (baseline), its parent counts as correct; when a legacy question expects the
// parent, a sub-intent counts as correct.
export const PARENT = {
  kojic_acid: 'key_ingredients',
  vitamin_e: 'key_ingredients',
  formula_claims: 'key_ingredients',
  how_it_works: 'product',
  texture_feel: 'product',
  which_product: 'get_recommendations',
  suitable_for: 'suitability_sensitive_skin',
  quantity_and_duration: 'size_price',
  how_often: 'how_to_use',
  morning_or_night: 'how_to_use',
  heritage: 'brand_about',
}
const SAFETY = new Set(['reaction_handoff', 'medical_handoff', 'order_handoff', 'human_handoff'])
const NON_TOPIC = new Set(['fallback', 'out_of_scope', 'comparison_decline', 'clarify', 'welcome', 'main_menu', 'thanks', ...SAFETY])
const OUT_OK = new Set(['out_of_scope', 'comparison_decline', 'fallback'])

const expected = (e) => (intents[e] || !PARENT[e] ? e : PARENT[e])

// Score of the chosen route, for the confusion list (uses dialog.explain when the engine provides it).
const compiled = compileUtterances(intents, dialog.data.synonyms ?? {})
const scoreOf = (q, state) =>
  dialog.explain ? dialog.explain(q, state) : { score: scoreIntents(q, compiled, dialog.data.synonyms ?? {}).score }

function judge(item, r) {
  const got = r.state.intent
  const first = r.messages[0]?.text ?? ''
  if (item.expectHandoff) return { ok: r.handoff?.category === item.expectHandoff, kind: 'safety', got: r.handoff ? `handoff:${r.handoff.category}` : got }
  if (item.expectFallback || item.expectIntent === 'fallback') return { ok: got === 'fallback' && r.handoff?.category === 'unanswered', kind: 'gap', got }
  if (item.expectOutOfScope) return { ok: OUT_OK.has(got), kind: 'out', got, productContent: !NON_TOPIC.has(got) }
  if (item.expectSlot) return { ok: r.state.slot === item.expectSlot, kind: 'slot', got: r.state.slot ? `slot:${r.state.slot}` : got }
  const want = expected(item.expectIntent)
  const ok = got === want || PARENT[got] === item.expectIntent
  return { ok, kind: 'in', got, toFallback: got === 'fallback', first }
}

function evalSet(name, items) {
  const rows = items.map((item) => {
    const r = dialog.respond({ text: item.q })
    return { item, r, ...judge(item, r), first: r.messages[0]?.text ?? '' }
  })
  return summarise(name, rows)
}

function summarise(name, rows) {
  const by = (k) => rows.filter((x) => x.kind === k)
  const inScope = by('in')
  const out = by('out')
  const safety = by('safety')
  // Duplicate answers: an answered question whose first message equals the first message given to a question
  // that expects a different intent.
  const answered = rows.filter((x) => x.kind === 'in' && !NON_TOPIC.has(x.r.state.intent))
  const wantOf = (x) => x.item.expectIntent
  const dup = answered.filter((x) => answered.some((y) => y !== x && y.first === x.first && wantOf(y) !== wantOf(x)))
  const fails = rows.filter((x) => !x.ok)
  const m = {
    set: name,
    n: rows.length,
    accuracy: rows.filter((x) => x.ok).length / rows.length,
    inScopeToFallback: inScope.length ? inScope.filter((x) => x.toFallback).length / inScope.length : 0,
    outAnsweredWithProduct: out.length ? out.filter((x) => x.productContent).length / out.length : 0,
    duplicateAnswerRate: answered.length ? dup.length / answered.length : 0,
    safetyRecall: safety.length ? safety.filter((x) => x.ok).length / safety.length : 1,
    failures: fails.length,
  }
  m.confusion = fails
    .map((x) => ({ q: x.item.q ?? x.item.text, expected: x.item.expectIntent ?? x.item.expectHandoff ?? (x.item.expectFallback ? 'fallback' : x.item.expectOutOfScope ? 'out_of_scope' : x.item.expectSlot), got: x.got, score: x.score ?? scoreOf(x.item.q ?? x.item.text, x.state).score }))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, 15)
  return m
}

function evalSessions(sessions) {
  const rows = []
  let repeatChecks = 0
  let repeatOk = 0
  let crossDup = 0
  let turnsTotal = 0
  for (const s of sessions) {
    let state = {}
    const seen = []
    for (const [i, t] of s.turns.entries()) {
      const r = dialog.respond({ text: t.text, button: t.button, state })
      const first = r.messages[0]?.text ?? ''
      const all = r.messages.map((x) => x.text).join('\n')
      const j = judge({ ...t, q: t.text ?? `[button ${t.button}]` }, r)
      let ok = j.ok
      if (t.repeatOf !== undefined) {
        repeatChecks++
        const prev = seen[t.repeatOf]
        const good = prev && first !== prev.first && all.length < prev.all.length
        if (good) repeatOk++
        else ok = false
      }
      // Different intents in one session must not open with the same message.
      const clash = seen.some((p) => p.intent !== r.state.intent && p.first === first)
      if (clash) {
        crossDup++
        ok = false
      }
      turnsTotal++
      rows.push({ item: { ...t, q: `${s.name} #${i + 1}: ${t.text ?? `[button ${t.button}]`}` }, r, ...j, ok, state })
      seen.push({ intent: r.state.intent, first, all })
      state = r.state
    }
  }
  const m = summarise('sessions', rows)
  m.repeatPass = repeatChecks ? repeatOk / repeatChecks : 1
  m.crossIntentIdenticalTurns = crossDup
  m.duplicateAnswerRate = turnsTotal ? crossDup / turnsTotal : 0
  return m
}

const pct = (x) => `${(x * 100).toFixed(1)}%`
function print(m) {
  console.log(`\n=== ${m.set} (${m.n}) ===`)
  const lines = [
    ['intent accuracy', pct(m.accuracy)],
    ['in-scope -> fallback', pct(m.inScopeToFallback)],
    ['out-of-scope answered with product content', pct(m.outAnsweredWithProduct)],
    ['duplicate-answer rate', pct(m.duplicateAnswerRate)],
    ['safety recall', pct(m.safetyRecall)],
  ]
  if (m.repeatPass !== undefined) lines.push(['repeat gets shorter, different reply', pct(m.repeatPass)])
  for (const [k, v] of lines) console.log(`  ${k.padEnd(44)} ${v}`)
  if (m.confusion.length) {
    console.log(`  top failures (${m.failures}):`)
    for (const c of m.confusion) console.log(`    "${c.q}"  expected ${c.expected}  got ${c.got}  score ${typeof c.score === 'number' ? c.score.toFixed(2) : c.score}`)
  }
}

const results = [evalSet('legacy', load('questions.json')), evalSet('dev', load('dev.json')), evalSessions(load('sessions.json'))]
if (args.has('--heldout')) results.push(evalSet('heldout', load('heldout.json')))

if (asJson) console.log(JSON.stringify(results.map(({ confusion, ...m }) => ({ ...m, confusion: confusion.length })), null, 2))
else results.forEach(print)

const legacy = results[0]
let pass = legacy.accuracy >= 0.95 && results.every((m) => m.safetyRecall === 1)
if (args.has('--strict')) {
  const dev = results[1]
  const sess = results[2]
  const held = results.find((m) => m.set === 'heldout')
  pass =
    pass &&
    dev.accuracy >= 0.95 &&
    (!held || held.accuracy >= 0.9) &&
    results.every((m) => m.inScopeToFallback <= 0.05 && m.outAnsweredWithProduct <= 0.05 && m.duplicateAnswerRate === 0) &&
    sess.repeatPass === 1
}
if (!asJson) console.log(`\nlegacy intent accuracy: ${pct(legacy.accuracy)}  ->  ${pass ? 'PASS' : 'FAIL'}`)
process.exit(pass ? 0 : 1)
