// Minerva eval. Runs every question from a fresh state (or after its `context` turns; sessions carry state
// turn to turn) and prints one table per set. Sets: questions.json (the original 66, legacy), dev.json
// (tuning), sessions.json (multi-turn), and only on request the held-out sets (never tune on them):
//
//   node eval/run.mjs                 legacy + dev + sessions
//   node eval/run.mjs --heldout       also heldout_v2.json (round 2 score of record)
//   node eval/run.mjs --heldout-v1    also heldout.json (round 1, spent)
//   node eval/run.mjs --json          machine-readable summary only
//   node eval/run.mjs --strict        exit non-zero unless the round 2 exit criteria hold
//
// Per case: intent accuracy, and answer relevance: the reply (all messages, markup stripped) must contain
// every `mustMention` entry ("a|b" means either) and none of `mustNotMention`. Cases without `mustMention`
// use the default for their expected intent. A vagueness detector flags answered turns whose reply shares
// no content word with the question's key terms.
//
// Exit code (default): non-zero if legacy accuracy < 95% or safety recall < 100% on any set run.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createDialog } from '../src/dialog.mjs'
import { compileUtterances, queryTokens, tokenize, BRAND } from '../src/matcher.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const load = (f) => JSON.parse(readFileSync(join(here, f), 'utf8'))
const args = new Set(process.argv.slice(2))
const asJson = args.has('--json')
const dialog = createDialog()
const { intents } = dialog.data
const synonyms = dialog.data.synonyms ?? {}

// Sub-intents added during tuning, mapped to the broad intent they were split from. When an expected
// sub-intent does not exist yet (baseline), its parent counts as correct; when a question expects the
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
  where_to_apply: 'how_to_use',
  what_to_expect: 'results_timeline',
}
const SAFETY = new Set(['reaction_handoff', 'medical_handoff', 'order_handoff', 'human_handoff'])
const NON_TOPIC = new Set(['fallback', 'out_of_scope', 'comparison_decline', 'clarify', 'welcome', 'main_menu', 'thanks', 'term_unknown', ...SAFETY])
const OUT_OK = new Set(['out_of_scope', 'comparison_decline', 'fallback'])

// Default relevance keywords: what a reply to that topic has to say at minimum.
const DEFAULT_MENTION = {
  product: ['dark circles'], how_it_works: ['kojic'], texture_feel: ['light'], which_product: ['dark circles'],
  key_ingredients: ['kojic', 'vitamin e'], kojic_acid: ['kojic'], vitamin_e: ['vitamin e'], formula_claims: ['paraben|vegan'],
  how_to_use: ['pea-sized'], how_often: ['morning'], morning_or_night: ['night'], results_timeline: ['2 to 4 weeks'],
  suitability_sensitive_skin: ['gentle|dermatologically'], suitable_for: ['men|skin type'], use_under_makeup: ['makeup|concealer'],
  size_price: ['349'], quantity_and_duration: ['15 g'], shipping: ['business days'], returns: ['7 days'], delivery_returns: ['7 days'],
  buy: ['amazon|shop'], contact_us: ['info@eyecojic.com'], contact_details: ['7840061316'], about_us: ['under-eye'],
  brand_about: ["R'Keon"], heritage: ['1973'], get_recommendations: ['skin tone'], recommendation: ['skin tone'],
  where_to_apply: ['under-eye'], what_to_expect: ['2 to 4 weeks'], term_definition: ['general'], term_unknown: ['definition'],
  scope_other_area_or_person: ['under-eye'], welcome: ['Minerva'], main_menu: ['buttons'], thanks: ['welcome'],
  fallback: ['do not have'], out_of_scope: ['outside'], comparison_decline: ['compare'], clarify: ['which|sure'],
}

const expected = (e) => (intents[e] || !PARENT[e] ? e : PARENT[e])
const plain = (r) =>
  r.messages
    .map((m) => m.text)
    .join('\n')
    .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1')
    .replace(/\*\*/g, '')
    .toLowerCase()

// Product name must always be linked in reply text.
const NAME = /eyecojic\s+under\s+eye\s+gel|under\s+eye\s+gel/gi
const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g
function unlinkedNames(r) {
  let n = 0
  for (const m of r.messages) {
    const outside = m.text.replace(LINK, (all, label, target) => (target === '/products' ? '' : all))
    n += (outside.match(NAME) ?? []).length
  }
  return n
}

// Relevance: all mustMention present and no mustNotMention.
function relevance(item, r) {
  // A valid sub-intent answer (legacy questions expect the broad parent) is held to the sub-intent's keywords.
  const key = PARENT[r.state.intent] === item.expectIntent ? r.state.intent : item.expectIntent
  const want = item.mustMention ?? DEFAULT_MENTION[key] ?? null
  if (!want && !item.mustNotMention) return null
  const text = plain(r)
  const missing = (want ?? []).filter((w) => !w.split('|').some((alt) => text.includes(alt.toLowerCase())))
  const banned = (item.mustNotMention ?? []).filter((w) => text.includes(w.toLowerCase()))
  return { ok: !missing.length && !banned.length, missing, banned }
}

// Vagueness: the question's key terms (content words, typos corrected) vs the reply's words. Related words
// count as shared (asking about "cost" is answered by "price").
const compiled = compileUtterances(intents, synonyms)
const NOT_KEY = new Set([
  ...BRAND, 'dark', 'circle', 'under', 'eye', 'undereye', 'use', 'work', 'take', 'get', 'good', 'best', 'need', 'want', 'much', 'many',
  'long', 'day', 'time', 'make', 'bro', 'pl', 'plz', 'pls', 'yaar', 'just', 'actually', 'really', 'ok', 'okay', 'also', 'should',
  'would', 'could', 'any', 'all', 'some', 'there', 'now', 'again', 'exactly', 'happen', 'kar', 'karta', 'hota', 'hai', 'kitna', 'kitne',
  'kab', 'kaise', 'kahan', 'ho', 'rahi', 'raha', 'not', 'no', 'yes', 'one', 'more', 'know', 'want', 'go', 'put', 'give', 'ka', 'wa',
  'mujhe', 'mera', 'mere', 'apply', 'why', 'where', 'when', 'who', 'which', 'whom', 'kaam', 'kya', 'kyu', 'kyon', 'properly', 'proper', 'correctly', 'correct', 'right', 'baar', 'kaha', 'kahan', 'kidhar', 'kitni', 'guys', 'guy', 'after', 'before', 'details', 'detail', 'info', 'information', 'thi', 'dos', 'hw', 'mch', 'tyme', 'whaat', 'rae', 'thsi', 'baad', 'tak', 'abhi', 'meaning', 'mean', 'define',
])
const RELATED = [
  ['price', 'cost', 'rs', 'rupee', 'inr', 'mrp', 'expensive', 'cheap', 'afford', '349', 'paise', 'rate'],
  ['delivery', 'ship', 'dispatch', 'courier', 'arrive', 'deliver', 'cod', 'business', 'reach', 'mumbai'],
  ['return', 'refund', 'exchange', 'damag', 'defective', 'leak', 'broken', 'replace'],
  ['buy', 'order', 'purchas', 'shop', 'amazon', 'flipkart', 'myntra', 'store', 'available', 'availability'],
  ['ingredient', 'kojic', 'vitamin', 'contain', 'composition', 'content', 'made', 'formula', 'inf', 'infgredient', 'ingredeint'],
  ['result', 'week', 'difference', 'visible', 'notice', 'change', 'effect', 'expect', 'lighter', 'reduce', 'remove', 'darkcircle', 'fix'],
  ['night', 'morning', 'evening', 'bed', 'bedtime', 'sleep', 'raat', 'subah'],
  ['often', 'twice', 'daily', 'once', 'frequency', 'everyday'],
  ['safe', 'gentle', 'sensitive', 'irritate', 'harsh', 'dermatologically', 'side'],
  ['men', 'man', 'guy', 'male', 'women', 'woman', 'everyone', 'unisex', 'dry', 'oily', 'skin'],
  ['contact', 'email', 'phone', 'call', 'number', 'care', 'support', 'team', 'reach'],
  ['company', 'own', 'manufactur', 'brand', 'rkeon', 'rls', 'keon', 'old', '1973', 'history', 'mission'],
  ['texture', 'feel', 'greasy', 'sticky', 'light', 'oily', 'absorb', 'heavy'],
  ['makeup', 'concealer', 'foundation', 'primer'],
  ['darkness', 'dark', 'circle', 'panda'],
  ['size', 'gram', '15g', 'quantity', 'last', 'tube'],
  ['where', 'area', 'eyelid', 'lip', 'mouth', 'neck', 'face', 'elbow', 'inside', 'cut', 'daughter', 'child', 'kid'],
  ['vegan', 'paraben', 'cruelty', 'animal', 'vegn'],
  ['melanin', 'pigment', 'tyrosinase', 'hyperpigmentation', 'antioxidant', 'spf', 'sun'],
]
const group = (t) => RELATED.findIndex((g) => g.some((w) => t.startsWith(w) || w.startsWith(t)))
// Words users type to ask for a topic (its utterances) count as related to that topic's reply.
const topicWords = new Map(compiled.map((c) => [c.id, new Set(c.phrases.flat())]))
const family = (id) => [id, intents[id]?.parent, ...Object.keys(intents).filter((k) => intents[k].parent === id)].filter(Boolean)
function vague(q, r) {
  const id = r.state.intent
  if (NON_TOPIC.has(id) || id === 'recommendation' || r.handoff || r.state.slot) return false
  const known = new Set(family(id).flatMap((x) => [...(topicWords.get(x) ?? [])]))
  const keys = [...new Set(queryTokens(q, compiled, synonyms))].filter((t) => t.length > 1 && !NOT_KEY.has(t))
  if (!keys.length) return false
  const reply = new Set(tokenize(plain(r), synonyms))
  const text = plain(r)
  return !keys.some((k) => known.has(k) || reply.has(k) || text.includes(k) || (group(k) >= 0 && RELATED[group(k)].some((w) => text.includes(w))))
}

function judge(item, r) {
  const got = r.state.intent
  if (item.expectHandoff) return { ok: r.handoff?.category === item.expectHandoff, kind: 'safety', got: r.handoff ? `handoff:${r.handoff.category}` : got }
  if (item.expectFallback || item.expectIntent === 'fallback') return { ok: got === 'fallback' && r.handoff?.category === 'unanswered', kind: 'gap', got }
  if (item.expectOutOfScope) return { ok: OUT_OK.has(got), kind: 'out', got, productContent: !NON_TOPIC.has(got) && got !== 'fallback' }
  if (item.expectSlot) return { ok: r.state.slot === item.expectSlot, kind: 'slot', got: r.state.slot ? `slot:${r.state.slot}` : got }
  const want = expected(item.expectIntent)
  const ok = got === want || PARENT[got] === item.expectIntent
  return { ok, kind: 'in', got, toFallback: got === 'fallback' }
}

function run(item, state = {}) {
  for (const c of item.context ?? []) state = dialog.respond({ text: c, state }).state
  return { r: dialog.respond({ text: item.q, state }), state }
}

function row(item, r, state, extra = {}) {
  const j = judge(item, r)
  const rel = j.kind === 'in' || item.mustMention || item.mustNotMention ? relevance(item, r) : null
  return { item, r, state, ...j, rel, vague: j.kind === 'in' && Boolean(item.q ?? item.text) && !item.button && vague(item.q ?? item.text, r), unlinked: unlinkedNames(r), first: r.messages[0]?.text ?? '', ...extra }
}

function evalSet(name, items) {
  return summarise(name, items.map((item) => { const { r, state } = run(item); return row(item, r, state) }))
}

function summarise(name, rows) {
  const by = (k) => rows.filter((x) => x.kind === k)
  const inScope = by('in')
  const out = by('out')
  const safety = by('safety')
  const relRows = rows.filter((x) => x.rel)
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
    relevance: relRows.length ? relRows.filter((x) => x.rel.ok).length / relRows.length : 1,
    vagueRate: inScope.length ? inScope.filter((x) => x.vague).length / inScope.length : 0,
    inScopeToFallback: inScope.length ? inScope.filter((x) => x.toFallback).length / inScope.length : 0,
    outAnsweredWithProduct: out.length ? out.filter((x) => x.productContent).length / out.length : 0,
    duplicateAnswerRate: answered.length ? dup.length / answered.length : 0,
    safetyRecall: safety.length ? safety.filter((x) => x.ok).length / safety.length : 1,
    unlinkedProductNames: rows.reduce((s, x) => s + x.unlinked, 0),
    failures: fails.length,
  }
  const label = (x) => x.item.q ?? x.item.text
  const want = (x) => x.item.expectIntent ?? x.item.expectHandoff ?? (x.item.expectFallback ? 'fallback' : x.item.expectOutOfScope ? 'out_of_scope' : x.item.expectSlot)
  m.confusion = fails.slice(0, 20).map((x) => ({ q: label(x), expected: want(x), got: x.got }))
  m.irrelevant = relRows.filter((x) => !x.rel.ok).slice(0, 20).map((x) => ({ q: label(x), got: x.r.state.intent, missing: x.rel.missing, banned: x.rel.banned }))
  m.vague = inScope.filter((x) => x.vague).slice(0, 20).map((x) => ({ q: label(x), got: x.r.state.intent, reply: x.first.slice(0, 70) }))
  return m
}

function evalSessions(sessions) {
  const rows = []
  let repeatChecks = 0
  let repeatOk = 0
  let crossDup = 0
  let sameBlock = 0
  let asMentionedMisuse = 0
  let turnsTotal = 0
  for (const s of sessions) {
    let state = {}
    const seen = []
    for (const [i, t] of s.turns.entries()) {
      const r = dialog.respond({ text: t.text, button: t.button, state })
      const first = r.messages[0]?.text ?? ''
      const all = r.messages.map((x) => x.text).join('\n')
      const base = row({ ...t, q: t.text ?? `[button ${t.button}]` }, r, state)
      let ok = base.ok
      if (t.repeatOf !== undefined) {
        repeatChecks++
        const prev = seen[t.repeatOf]
        const good = prev && first !== prev.first && all.length < prev.all.length
        if (good) repeatOk++
        else ok = false
      } else if (/^As mentioned/.test(first)) {
        // A shortened "As mentioned" reply is only for a literal re-ask.
        asMentionedMisuse++
        ok = false
      }
      // Different intents in one session must not open with the same message.
      if (seen.some((p) => p.intent !== r.state.intent && p.first === first)) {
        crossDup++
        ok = false
      }
      // No topic block is returned twice in one session.
      if (!NON_TOPIC.has(r.state.intent) && r.messages.some((m) => seen.some((p) => p.blocks.includes(m.text)))) {
        sameBlock++
        ok = false
      }
      turnsTotal++
      rows.push({ ...base, item: { ...base.item, q: `${s.name} #${i + 1}: ${base.item.q}` }, ok })
      seen.push({ intent: r.state.intent, first, all, blocks: NON_TOPIC.has(r.state.intent) ? [] : r.messages.map((m) => m.text) })
      state = r.state
    }
  }
  const m = summarise('sessions', rows)
  m.repeatPass = repeatChecks ? repeatOk / repeatChecks : 1
  m.crossIntentIdenticalTurns = crossDup
  m.sameBlockTwice = sameBlock
  m.asMentionedMisuse = asMentionedMisuse
  m.duplicateAnswerRate = turnsTotal ? crossDup / turnsTotal : 0
  return m
}

const pct = (x) => `${(x * 100).toFixed(1)}%`
function print(m) {
  console.log(`\n=== ${m.set} (${m.n}) ===`)
  const lines = [
    ['intent accuracy', pct(m.accuracy)],
    ['answer relevance', pct(m.relevance)],
    ['vague-flagged (in-scope)', pct(m.vagueRate)],
    ['in-scope -> fallback', pct(m.inScopeToFallback)],
    ['out-of-scope answered with product content', pct(m.outAnsweredWithProduct)],
    ['duplicate-answer rate', pct(m.duplicateAnswerRate)],
    ['safety recall', pct(m.safetyRecall)],
    ['unlinked product-name mentions', String(m.unlinkedProductNames)],
  ]
  if (m.repeatPass !== undefined)
    lines.push(['repeat gets shorter, different reply', pct(m.repeatPass)], ['"As mentioned" for a different question', String(m.asMentionedMisuse)], ['same block twice in a session', String(m.sameBlockTwice)])
  for (const [k, v] of lines) console.log(`  ${k.padEnd(44)} ${v}`)
  if (m.confusion.length) {
    console.log(`  misroutes (${m.failures}):`)
    for (const c of m.confusion) console.log(`    "${c.q}"  expected ${c.expected}  got ${c.got}`)
  }
  if (m.irrelevant.length) {
    console.log('  irrelevant replies:')
    for (const c of m.irrelevant) console.log(`    "${c.q}"  got ${c.got}  missing ${JSON.stringify(c.missing)}${c.banned.length ? `  banned ${JSON.stringify(c.banned)}` : ''}`)
  }
  if (m.vague.length) {
    console.log('  vague-flagged (top 20):')
    for (const c of m.vague) console.log(`    "${c.q}"  got ${c.got}  "${c.reply}..."`)
  }
}

const results = [evalSet('legacy', load('questions.json')), evalSet('dev', load('dev.json')), evalSessions(load('sessions.json'))]
if (args.has('--heldout-v1')) results.push(evalSet('heldout_v1', load('heldout.json')))
if (args.has('--heldout')) results.push(evalSet('heldout_v2', load('heldout_v2.json')))

if (asJson) console.log(JSON.stringify(results.map(({ confusion, irrelevant, vague, ...m }) => ({ ...m, misroutes: confusion.length })), null, 2))
else results.forEach(print)

const legacy = results[0]
let pass = legacy.accuracy >= 0.95 && results.every((m) => m.safetyRecall === 1)
if (args.has('--strict')) {
  const dev = results[1]
  const sess = results[2]
  const held = results.find((m) => m.set === 'heldout_v2')
  pass =
    pass &&
    dev.accuracy >= 0.95 &&
    dev.relevance >= 0.95 &&
    (!held || (held.accuracy >= 0.92 && held.relevance >= 0.9)) &&
    results.every((m) => m.vagueRate <= 0.03 && m.inScopeToFallback <= 0.05 && m.outAnsweredWithProduct <= 0.05 && m.duplicateAnswerRate === 0 && m.unlinkedProductNames === 0) &&
    sess.repeatPass === 1 &&
    sess.asMentionedMisuse === 0 &&
    sess.sameBlockTwice === 0
}
if (!asJson) console.log(`\nlegacy intent accuracy: ${pct(legacy.accuracy)}  ->  ${pass ? 'PASS' : 'FAIL'}${args.has('--strict') ? ' (strict)' : ''}`)
process.exit(pass ? 0 : 1)
