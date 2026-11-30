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
  rankIntents,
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
const META = new Set([...SAFETY, 'welcome', 'main_menu', 'thanks', 'fallback', 'clarify', 'out_of_scope', 'comparison_decline'])
const RECENT_MAX = 5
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
    // Same topic again: a shorter variant instead of the identical block.
    if (!META.has(id) && !out.state.slot && state.recent.includes(id) && intentOf(id)?.repeat)
      out.messages = [{ text: fill(intents[id].repeat, out.state.slots ?? {}) }]
    out.state.recent = [...state.recent.filter((x) => x !== id), id].filter((x) => !META.has(x)).slice(-RECENT_MAX)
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

    // 4-5. Comparisons, known gaps, greetings, thanks.
    const rule = matchRule(text, rules)
    if (rule) return enter(rule, { text })

    // A typed button label ("yes", "about us") acts like the button.
    const label = matchLabel(text, screenButtons(state))
    if (label) return enter(label.value, { slotValues: state.slots })

    // 6. Weighted keyword scoring with question-type cues; ties go to the current intent.
    const ranked = rank(text, state)
    const [best, second] = ranked
    const go = (id) => enter(id, { text, slotValues: state.slots })

    // 6a. A short, weak message is read against the previous topic ("how much?", "why?", "what about night?").
    if (state.intent && words(text) <= 5 && (!best || best.score < STRONG_SCORE)) {
      const f = followUp(text, state.intent)
      if (f) return go(f)
    }

    if (best && best.score >= MIN_SCORE) {
      // 6b. Two topics asked at once ("price and delivery"): answer the first mentioned, offer the other first.
      const multi = multiPart(text, ranked)
      if (multi) {
        const res = go(multi[0])
        const extra = toButton(multi[1])
        res.buttons = [extra, ...res.buttons.filter((b) => b.value !== extra.value)].slice(0, Math.max(3, res.buttons.length))
        return res
      }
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

  function followUp(text, prev) {
    const t = normalize(text)
    for (const f of followups) {
      if (f.after && !f.after.includes(prev)) continue
      if (f.re.test(t) && f.intent !== prev && intentOf(f.intent)) return f.intent
    }
    return null
  }

  // Strong, separate evidence for two topics joined by "and" / "&" / ",".
  function multiPart(text, ranked) {
    const t = normalize(text)
    if (!CONJUNCTION.test(t)) return null
    const strong = ranked.filter((c) => c.score >= STRONG_SCORE && c.tokens.size && !META.has(c.intent))
    if (strong.length < 2) return null
    const [a, b] = strong
    if ([...a.tokens].some((x) => b.tokens.has(x))) return null
    if (intents[a.intent]?.parent === b.intent || intents[b.intent]?.parent === a.intent) return null
    const pos = (c) => Math.min(...[...c.tokens].map((x) => { const i = t.search(new RegExp(`\\b${x}`)); return i < 0 ? Infinity : i }))
    return pos(a) <= pos(b) ? [a.intent, b.intent] : [b.intent, a.intent]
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
    if (Array.isArray(s.recent))
      out.recent = [...new Set(s.recent.filter((x) => intentOf(x) && !META.has(x)))].slice(-RECENT_MAX)
    if (intentOf(s.intent)) out.intent = s.intent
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
