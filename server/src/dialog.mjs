// Minerva dialog engine: stateless intent-and-slot bot driven by data/intents.json.
// respond({ text, button, state }) -> { messages, buttons, handoff?, state }
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  compileCues,
  compileRules,
  compileUtterances,
  matchLabel,
  matchRule,
  matchSlotValue,
  normalize,
  onlyBrandWords,
  queryTokens,
  rankIntents,
  shape,
  tokenize,
} from './matcher.mjs'

export const INTENTS_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'intents.json')

// Safety rules beat everything typed, including a pending slot question.
const SAFETY = new Set(['reaction_handoff', 'medical_handoff', 'order_handoff', 'human_handoff'])
// Below this score a keyword match is too weak to answer as fact.
export const MIN_SCORE = 0.9
// Below this score a short message may be a follow-up to the previous topic ("how much?", "why?").
export const STRONG_SCORE = 2
// Two candidates closer than this are ambiguous: ask instead of guessing.
export const MARGIN = 0.35
// Intents that are navigation, safety or meta replies: never "repeated", never part of a clarify or multi-part.
const META = new Set([...SAFETY, 'welcome', 'main_menu', 'thanks', 'fallback', 'clarify', 'out_of_scope', 'comparison_decline', 'term_unknown'])
const RECENT_MAX = 5
// A definition question: "what is", "what are", "what does ... mean", "meaning", "define", "kya hai".
const DEFINE = /^\W*(?:what|wht|wat)\s*(?:is|are|r|'s|s)\b|\bwhats\b|\bwhat\s+(?:does|do)\b.*\bmean\b|\bmeaning\b|\bmeans\b|\bdefine\b|\bdefinition\b|\bexplain\b|\bkya\s+(?:hai|hota|hoti|he|h)\b|\bmatlab\b/
// Words allowed next to a term in a definition question (after stopwords are removed).
const DEFINE_REST = new Set(['mean', 'meaning', 'define', 'definition', 'explain', 'hota', 'hoti', 'he', 'h', 'now', 'again', 'exactly', 'actually', 'word', 'term', 'matlab', 'whats', 'pl', 'pls', 'plz', 'simple', 'word', 'mea', 'kind', 'thing'])
// "what is this now", "what does that mean": a definition question about the previous term (shape form).
const PRONOUN_DEFINE = /^(?:what\s+(?:is|are|s|does)\s+it|it\s+means?|whats\s+it|it\s+kya\s+(?:hai|hota))(?:\s+mean)?(?:\s+(?:now|again|exactly))?$/
// Words shaped like ingredient names (retinol, niacinamide, squalane, caffeine, hyaluronic, peptide, acid).
const INGREDIENT_LIKE = /^[a-z]{4,}(?:ol|ide|ides|ine|ate|ane|ene|one|yl|ase|ic|in|ins|oid|oids)$|^(?:acid|acids|oil|oils|extract|peptides?)$/
// A message about using or applying it, for the "where" aspect without a previous topic.
const USE_CONTEXT = /\b(?:apply|use|put|lag\w+|it|this|gel|cream|face|skin|eyes?)\b/
const CONJUNCTION = /\b(?:and|aur|plus|also|n)\b|&|,/

// Every mention of the product name in reply text links here (an in-app route in src/App.tsx, so the
// conversation survives the navigation). Change it in this one line.
export const PRODUCTS_PATH = '/products'
const PRODUCT_NAME = /\b(?:eyecojic\s+)?under\s+eye\s+gel\b/gi
const LINK_MARKUP = /\[[^\]\n]*\]\([^)\s]*\)/g

// Wraps each mention of the product name ("Eyecojic Under Eye Gel" in any capitalisation, or "Under Eye Gel")
// as [name](PRODUCTS_PATH), keeping the original text as the label. Text already inside [label](target) is
// left alone, so nothing is linked twice.
export function linkProductName(text, path = PRODUCTS_PATH) {
  const wrap = (s) => s.replace(PRODUCT_NAME, (name) => `[${name}](${path})`)
  let out = ''
  let last = 0
  for (const m of String(text).matchAll(LINK_MARKUP)) {
    out += wrap(text.slice(last, m.index)) + m[0]
    last = m.index + m[0].length
  }
  return out + wrap(String(text).slice(last))
}

export function loadIntents(file = INTENTS_FILE) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

export function createDialog(data = loadIntents()) {
  const { intents, slots = {}, synonyms = {}, buttons: labels = {} } = data
  // Own keys only: a button or state value such as "__proto__" or "constructor" is never an intent.
  const has = (o, k) => typeof k === "string" && o != null && Object.hasOwn(o, k)
  const intentOf = (id) => (has(intents, id) ? intents[id] : undefined)
  const rules = compileRules(data.rules ?? [])
  const utterances = compileUtterances(intents, synonyms)
  const cues = compileCues(data.cues)
  const rank = (text, state = {}) => rankIntents(text, utterances, synonyms, { cues, preferred: state.intent })
  const followups = (data.followups ?? []).map((f) => ({ ...f, re: new RegExp(f.pattern, 'i') }))
  const aspects = (data.aspects ?? []).map((a) => ({ ...a, re: new RegExp(a.pattern, 'i') }))
  const glossary = data.glossary ?? {}
  const scopeTargets = (data.scope_targets ?? []).map((t) => ({ ...t, re: new RegExp(t.pattern, 'i') }))
  // Glossary aliases as word patterns, longest first ("tyrosinase inhibitor" before "tyrosinase").
  const terms = Object.entries(glossary)
    .flatMap(([key, g]) => g.aliases.map((a) => ({ key, alias: normalize(a), re: new RegExp(`\\b${normalize(a).replace(/[-\s]+/g, '[-\\s]*')}(?:e?s)?\\b`, 'i') })))
    .sort((a, b) => b.alias.length - a.alias.length)

  const toButton = (b) => (typeof b === 'string' ? { label: has(labels, b) ? labels[b] : b, value: b } : { label: b.label, value: b.value })

  function replies(id, seen = new Set()) {
    if (seen.has(id)) return []
    seen.add(id)
    return (intentOf(id)?.replies ?? []).flatMap((r) => (r.startsWith('@') ? replies(r.slice(1), seen) : [r]))
  }

  function slotButtons(name) {
    const s = slots[name]
    return [...s.values.map((v) => ({ label: v.label, value: `${name}=${v.value}` })), ...(s.buttons ?? []).map(toButton)]
  }

  // Buttons currently on screen for a state (used to accept typed labels such as "yes").
  function screenButtons(state) {
    if (has(slots, state.slot)) return slotButtons(state.slot)
    return (intentOf(state.intent)?.buttons ?? []).map(toButton)
  }

  function enter(id, { text = '', slotValues = {} } = {}) {
    const intent = intentOf(id) ?? intents.fallback
    const intentId = intentOf(id) ? id : 'fallback'
    if (has(slots, intent.slot)) {
      const s = slots[intent.slot]
      return {
        messages: [...replies(intentId), s.prompt].map((t) => ({ text: t })),
        buttons: slotButtons(intent.slot),
        state: { intent: intentId, slot: intent.slot, slots: slotValues },
      }
    }
    const out = {
      messages: replies(intentId).map((t) => ({ text: fill(t, slotValues) })),
      buttons: (intent.buttons ?? []).map(toButton),
      state: { intent: intentId, slots: slotValues },
    }
    if (intent.handoff)
      out.handoff = {
        category: intent.handoff.category,
        reason: intent.handoff.reason.replace('{text}', text.slice(0, 160)),
      }
    return out
  }

  function fill(t, slotValues) {
    return t.replace(/\{(\w+)\}/g, (m, k) => {
      const v = (has(slots, k) ? slots[k] : undefined)?.values.find((x) => x.value === slotValues[k])
      return v ? v.label : m
    })
  }

  function fillSlot(state, value) {
    const s = slots[state.slot]
    const slotValues = { ...state.slots, [state.slot]: value.value }
    const res = enter(s.next, { slotValues })
    return res
  }

  function reprompt(state) {
    const s = slots[state.slot]
    return {
      messages: [{ text: s.invalid }],
      buttons: slotButtons(state.slot),
      state: { intent: state.intent, slot: state.slot, slots: state.slots },
    }
  }

  function respond({ text = '', button = '', state: rawState } = {}) {
    const state = cleanState(rawState)
    text = String(text ?? '').slice(0, 500)
    button = String(button ?? '').slice(0, 100)
    const out = route(text, button, state)
    const id = out.state.intent
    // What exactly was asked: the term defined, the scope target, or the question aspect. A shorter "As
    // mentioned" variant is only for the same intent and the same qualifier (a literal re-ask).
    const qualifier = out.qualifier ?? (id === 'scope_other_area_or_person' ? scopeTarget(text).replace(/\W+/g, '_') : button ? '' : aspectOf(text)?.id ?? '')
    delete out.qualifier
    const key = qualifier ? `${id}:${qualifier}` : id
    if (!META.has(id) && !out.state.slot && !qualifier.startsWith('and_') && state.recent.includes(key)) {
      const variant = id === 'term_definition' ? `As mentioned, in general terms: ${glossary[out.state.term]?.short ?? ''}` : intentOf(id)?.repeat
      if (variant) out.messages = [{ text: fill(variant, out.state.slots ?? {}) }]
    }
    out.state.recent = [...state.recent.filter((x) => x !== key), key].filter((x) => !META.has(x.split(':')[0])).slice(-RECENT_MAX)
    // The scope answer names what was asked about ("the lips", "children or teenagers").
    out.messages = out.messages.map((m) => ({ ...m, text: m.text.replace(/\{target\}/g, scopeTarget(text)) }))
    // One post-processing step for every outgoing message: replies, repeat variants, clarifying questions,
    // fallbacks and slot prompts. Button labels are not touched.
    out.messages = out.messages.map((m) => ({ ...m, text: linkProductName(m.text) }))
    return out
  }

  function route(text, button, state) {

    // 1. Buttons: exact ids only.
    if (button) {
      const eq = button.indexOf('=')
      if (eq > 0) {
        const name = button.slice(0, eq)
        const v = (has(slots, name) ? slots[name] : undefined)?.values.find((x) => x.value === button.slice(eq + 1))
        if (v && state.slot === name) return fillSlot(state, v)
        if (v) return enter(intentForSlot(name), { slotValues: state.slots })
        return enter('fallback', { text: button })
      }
      if (intentOf(button)) return enter(button, { slotValues: state.slots })
      return enter('fallback', { text: button })
    }

    if (!text.trim()) return enter('main_menu')

    // 2. Safety first, always.
    const safety = matchRule(text, rules, { only: SAFETY })
    if (safety) return enter(safety, { text })

    // 3. A pending slot keeps the user in the flow until it is answered.
    if (has(slots, state.slot)) {
      const v = matchSlotValue(text, slots[state.slot])
      if (v) return fillSlot(state, v)
      const nav = matchLabel(text, screenButtons(state))
      if (nav && !nav.value.includes('=')) return enter(nav.value)
      return reprompt(state)
    }

    // 4. "What is tyrosinase?", "melanin?", "what is this now" (after a definition): a general definition.
    const term = askedTerm(text, state)
    if (term) return defineTerm(term, state)
    // "What is retinol?" with no glossary entry: say so honestly, never the previous answer.
    const unknown = unknownTerm(text)
    if (unknown) {
      const res = enter('term_unknown', { slotValues: state.slots })
      res.messages = res.messages.map((m) => ({ text: m.text.replace('{word}', unknown) }))
      res.qualifier = unknown.replace(/\W+/g, '_').slice(0, 40)
      return res
    }

    // 5. Comparisons, scope, known gaps, out-of-scope, greetings, thanks.
    const rule = matchRule(text, rules)
    if (rule) return enter(rule, { text })

    // A typed button label ("yes", "about us") acts like the button.
    const label = matchLabel(text, screenButtons(state))
    if (label) return enter(label.value, { slotValues: state.slots })

    // 6. Weighted keyword scoring with question-type cues; ties go to the current intent.
    const ranked = rank(text, state)
    const [best, second] = ranked
    const go = (id) => enter(id, { text, slotValues: state.slots })

    // 6-. The aspect asked ("where", "what happens if") picks the specific answer when the message has no strong
    // topic of its own or its topic is one the aspect applies to. "where" also needs a use or product context.
    // 6b. Two things asked at once ("price and delivery", "where and when to apply"): both answered, in the
    // order asked, one short block each.
    const parts = multiPart(text, ranked)
    if (parts) return answerParts(parts, state)

    const aspect = aspectOf(text)
    if (aspect?.route && intentOf(aspect.route)) {
      const own = best && best.score >= STRONG_SCORE && !META.has(best.intent) ? best.intent : null
      const context = !aspect.needsContext || aspect.topics.includes(state.intent) || USE_CONTEXT.test(normalize(text))
      if (own ? aspect.topics.includes(own) : context) return go(aspect.route)
    }

    // 6a. A short, weak message is read against the previous topic ("how much?", "why?", "what about night?").
    if (state.intent && words(text) <= 5 && (!best || best.score < STRONG_SCORE)) {
      const f = followUp(text, state.intent)
      if (f) return go(f)
    }

    if (best && best.score >= MIN_SCORE) {
      // 6c. Two close candidates: ask which one.
      if (second && !META.has(best.intent) && !META.has(second.intent) && second.score >= MIN_SCORE && best.score - second.score < MARGIN) return clarify([best.intent, second.intent], state)
      return go(best.intent)
    }

    // A message that only names the product ("eyecojic?", "the gel") gets the product overview.
    if (onlyBrandWords(text, synonyms)) return enter('product', { slotValues: state.slots })

    // 6d. A weak match is not answered as fact: ask whether it is what they meant.
    if (best) return clarify([best.intent, second?.intent].filter(Boolean), state, { weak: true })

    // 7. Anything else.
    return enter('fallback', { text })
  }

  const words = (t) => (String(t).match(/[a-z0-9\u0900-\u097f]+/gi) ?? []).length

  // A rule limited to certain previous topics ("after") may keep the same topic ("how long does it take" after
  // delivery); an open rule only moves to a different topic.
  function followUp(text, prev) {
    const t = normalize(text)
    for (const f of followups) {
      if (f.after && !f.after.includes(prev)) continue
      if (f.re.test(t) && (f.after || f.intent !== prev) && intentOf(f.intent)) return f.intent
    }
    return null
  }

  function aspectOf(text) {
    const t = normalize(text)
    return t ? aspects.find((a) => a.re.test(t)) ?? null : null
  }

  function scopeTarget(text) {
    const t = normalize(text)
    const hit = t && scopeTargets.find((s) => s.re.test(t))
    if (!hit) return 'other areas'
    // "$1" in a label is the word that was asked about ("the hands", "the neck").
    const m = t.match(hit.re)
    return hit.label.replace('$1', m?.[1] ?? '')
  }

  // The glossary term a message asks to define, or null. A term counts when the message asks for a definition
  // ("what is", "meaning", "define", "kya hai") and says nothing else, or is just a `bare` term ("tyrosinase?").
  // "what is this (now)" right after a definition refers to that term.
  function askedTerm(text, state) {
    const t = normalize(text)
    const hit = terms.find((x) => x.re.test(t))
    const asks = DEFINE.test(t)
    if (hit) {
      const rest = tokenize(t.replace(hit.re, ' '), synonyms).filter((w) => !DEFINE_REST.has(w))
      if (rest.length) return null
      return asks || glossary[hit.key].bare ? hit.key : null
    }
    if (asks && has(glossary, state.term) && PRONOUN_DEFINE.test(shape(t))) return state.term
    return null
  }

  // A definition question about a word Minerva has no definition for: one to three words that are not in the
  // vocabulary (typos corrected). Ingredient-like words ("retinol", "niacinamide", "hyaluronic acid") count even
  // when a known-gap rule mentions them; any other word only when no rule or topic matches. Questions about
  // "your/my/our" something are not term questions. Returns the word(s), letters only, or null.
  function unknownTerm(text) {
    const t = normalize(text)
    if (!DEFINE.test(t) || /\b(?:your|my|our|you|we)\b/.test(t)) return null
    const subject = (t.match(/[a-z0-9]+/g) ?? []).filter((w) => {
      const toks = tokenize(w, synonyms)
      return toks.length && !DEFINE_REST.has(toks[0]) && !/^(?:what|whats|is|are|does|do|mean|means|meaning|define|kya|hai|hota|hoti)$/.test(w)
    })
    if (!subject.length || subject.length > 3) return null
    // "acid" and "oil" alone do not make a known word ("hyaluronic acid" is not kojic acid).
    if (queryTokens(subject.join(' '), utterances, synonyms).some((x) => utterances.vocab.has(x) && !/^(?:acid|oil)$/.test(x))) return null
    const ingredientLike = subject.every((w) => INGREDIENT_LIKE.test(w))
    if (!ingredientLike && (matchRule(text, rules) || rank(text).length)) return null
    return subject.join(' ').slice(0, 40)
  }

  function defineTerm(key, state) {
    const g = glossary[key]
    const template = intents.term_definition?.replies?.[0] ?? '**{term}**: {definition}'
    return {
      messages: [{ text: template.replace('{term}', g.label).replace('{definition}', g.text) }],
      buttons: (g.buttons ?? ['main_menu']).map(toButton),
      state: { intent: 'term_definition', term: key, slots: state.slots },
      qualifier: key,
    }
  }

  // Strong, separate evidence for two topics joined by "and" / "&" / ",".
  // Two aspects ("where and when to apply"), or the two strongest topics with separate evidence ("price and
  // delivery"), joined by "and" / "&" / ",". Returns the two intents in the order they were asked.
  function multiPart(text, ranked) {
    const t = normalize(text)
    if (!CONJUNCTION.test(t)) return null
    // An aspect is placed at its `keyword` when its pattern starts with a look-ahead.
    const asked = aspects
      .filter((a) => a.re.test(t) && intentOf(a.route))
      .map((a) => ({ intent: a.route, at: t.search(a.keyword ? new RegExp(a.keyword, 'i') : a.re) }))
    if (asked.length >= 2) return asked.sort((x, y) => x.at - y.at).slice(0, 2).map((x) => x.intent)
    // Evidence is matched words or a question-shape cue ("how much is it"); a cue counts from where it matched.
    const strong = ranked.filter((c) => c.score >= STRONG_SCORE && (c.tokens.size || c.at < Infinity) && !META.has(c.intent))
    if (strong.length < 2) return null
    const [a, b] = strong
    if ([...a.tokens].some((x) => b.tokens.has(x))) return null
    const pos = (c) => Math.min(c.at ?? Infinity, ...[...c.tokens].map((x) => { const i = t.search(new RegExp(`\\b${x}`)); return i < 0 ? Infinity : i }))
    return pos(a) <= pos(b) ? [a.intent, b.intent] : [b.intent, a.intent]
  }

  // The short form of an answer, for multi-part replies: `short`, else the repeat variant without "As mentioned".
  function shortOf(id) {
    const i = intentOf(id)
    const s = i?.short ?? i?.repeat?.replace(/^As mentioned[,:]?\s*/, '') ?? replies(id)[0] ?? ''
    return s.charAt(0).toUpperCase() + s.slice(1)
  }

  function answerParts(ids, state) {
    const [a, b] = ids
    const label = (id) => toButton(id).label
    const first = enter(a, { slotValues: state.slots })
    return {
      messages: ids.map((id) => ({ text: `**${label(id)}:** ${shortOf(id)}` })),
      // The second topic's button first, so its full answer is one tap away.
      buttons: [toButton(b), toButton(a), ...first.buttons.filter((x) => x.value !== a && x.value !== b)].slice(0, 3),
      state: first.state,
      qualifier: `and_${b}`,
    }
  }

  function clarify(ids, state, { weak = false } = {}) {
    const c = intents.clarify
    return {
      messages: [{ text: weak ? (c.weak ?? c.replies[0]) : c.replies[0] }],
      buttons: [...new Set([...ids, ...(weak ? ['main_menu'] : [])])].map(toButton).slice(0, 3),
      state: { intent: 'clarify', slots: state.slots },
    }
  }

  function intentForSlot(name) {
    return Object.keys(intents).find((id) => intents[id].slot === name) ?? 'fallback'
  }

  function cleanState(s) {
    const out = { intent: undefined, slot: undefined, slots: {}, recent: [] }
    if (!s || typeof s !== 'object') return out
    // Recent entries are "intent" or "intent:qualifier" (an aspect, a glossary term or a scope target).
    const okRecent = (x) => {
      if (typeof x !== 'string' || x.length > 80) return false
      const [id, q, extra] = x.split(':')
      return extra === undefined && Boolean(intentOf(id)) && !META.has(id) && (q === undefined || /^[a-z0-9_]{1,40}$/.test(q))
    }
    if (Array.isArray(s.recent)) out.recent = [...new Set(s.recent.filter(okRecent))].slice(-RECENT_MAX)
    if (intentOf(s.intent)) out.intent = s.intent
    if (has(glossary, s.term)) out.term = s.term
    if (has(slots, s.slot)) out.slot = s.slot
    if (s.slots && typeof s.slots === 'object')
      for (const [k, v] of Object.entries(s.slots))
        if (has(slots, k) && typeof v === 'string' && slots[k].values.some((x) => x.value === v)) out.slots[k] = v
    return out
  }

  // Routing detail for the eval's confusion list (not part of the API).
  function explain(text, state) {
    const [best, second] = rank(String(text ?? ''), cleanState(state))
    return { intent: best?.intent ?? null, score: best?.score ?? 0, second: second?.intent ?? null, secondScore: second?.score ?? 0 }
  }

  return { respond, explain, intentCount: Object.keys(intents).length, data }
}
