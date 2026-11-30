// Deterministic text matching for Minerva: normalising, synonyms, ordered regex rules, weighted keyword-phrase
// scoring with question-type cues, a small hand-written fuzzy matcher, and slot-value matching.
// No model, no network.

const STOP = new Set(
  'a an and are as at be but by can do does for from has have how i if in is it its me my of on or our so than that the their then there these they this to was we what when where which who will with you your tell about please kya hai hain ka ki ke ko se me mein aur ye woh s t'.split(
    ' ',
  ),
)

// Brand and product nouns say which product, not what the user wants to know: near-zero weight.
export const BRAND = new Set(['eyecojic', 'eyecojics', 'cream', 'gel', 'product', 'tube', 'item', 'thing', 'stuff', 'bottle', 'jar', 'pack'])
const BRAND_WEIGHT = 0.05
// Generic verbs and fillers that appear in many questions: low weight.
// Domain words: almost every question is about dark circles under the eyes, so they say little on their own.
const DOMAIN = new Set(['dark', 'circle', 'under', 'eye', 'undereye'])
const DOMAIN_WEIGHT = 0.3
const GENERIC = new Set(['use', 'work', 'take', 'get', 'good', 'best', 'need', 'want', 'much', 'many', 'long', 'day', 'time', 'make', 'bro', 'pl', 'plz', 'pls', 'yaar', 'just', 'actually', 'really', 'ok', 'okay', 'also'])
const GENERIC_WEIGHT = 0.6
const EXACT_SCORE = 3

// Real words the fuzzy matcher must never rewrite into a vocabulary word.
const COMMON = new Set(
  'about above after again against always another anyone anything around because before being below better between both cannot could didnt doesnt doing during each either every everyone everything first going great having house these those think thing things three through under until using very wanted where whether which while would should other others their there still since month months money people place point right since small sorry start state sweet taste thank thanks today tomorrow water weather white whole women world write wrong years young night light sleep apply happy hello sense shape share sharp sheet shine shirt short shown sight smart smell smile solid sound space speak spend split stand stick store story study style sugar table teach teeth thick touch tough tower track trade train treat trust truth twice under upper usual voice waste watch while woman worry worth'.split(
    ' ',
  ),
)

// Cheap suffix stemmer: enough to match "applying/applied/applies" -> "appl".
export function stem(w) {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3)
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('es')) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}

// Lower-cases and cleans typing noise: a hyphen or underscore between letters becomes a space ("kojic-acid"),
// any other stray symbol inside a word is dropped ("inf=gredients"), and a letter typed three or more times in a
// row is cut to two ("priiice", "deliveryyy"); the fuzzy matcher then handles the remaining double letter.
export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/(?<=[a-z])[-_](?=[a-z])/g, ' ')
    .replace(/(?<=[a-z])[=*+#~^`|\\/<>{}]+(?=[a-z])/g, '')
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim()
}

// Common texting forms of stopwords, so a typo on a function word never becomes a content word.
const STOP_TYPOS = { thsi: 'this', tihs: 'this', dis: 'this', dat: 'that', rae: 'are', r: 'are', teh: 'the', hte: 'the', wat: 'what', wht: 'what', waht: 'what', whaat: 'what', hw: 'how', hwo: 'how', u: 'you', ur: 'your', abt: 'about', wid: 'with', n: 'and' }
const own = (o, k) => o != null && Object.hasOwn(o, k)

// Adds a content word for question shapes whose own words are all stopwords or brand nouns
// ("what's in it", "whats there inside the eyecojic cream", "isme kya hai").
const INGREDIENT_SHAPES = [
  /\bwhat(?:'s|s)?\b(?:\s+(?:all|else|exactly|is|are|does|do|goes|go|there|actually))*\s+(?:in|inside|into)\b/,
  /\b(?:contents?|composition|constituents?|formulation)\b/,
  /\bmade\s+(?:up\s+)?(?:of|from|with)\b/,
  /\b(?:isme|is\s+me|isme\s+kya)\b.*\bkya\b|\bkya\b.*\bisme\b/,
]
export function expandQuery(text) {
  const t = String(text)
  return INGREDIENT_SHAPES.some((re) => re.test(t)) ? `${t} ingredients` : t
}

export function tokenize(text, synonyms = {}) {
  return (normalize(text).match(/[a-z0-9]+/g) ?? [])
    .map((t) => (own(STOP_TYPOS, t) ? STOP_TYPOS[t] : t))
    .map((t) => (own(synonyms, t) ? synonyms[t] : t))
    .filter((t) => !STOP.has(t))
    .map(stem)
}

// First rule whose "all" patterns all match and whose "none" patterns do not.
export function compileRules(rules) {
  return rules.map((r) => ({
    intent: r.intent,
    all: (r.all ?? []).map((p) => new RegExp(p, 'i')),
    none: (r.none ?? []).map((p) => new RegExp(p, 'i')),
  }))
}

export function matchRule(text, compiled, { only } = {}) {
  const t = normalize(text)
  for (const r of compiled) {
    if (only && !only.has(r.intent)) continue
    if (r.all.every((re) => re.test(t)) && !r.none.some((re) => re.test(t))) return r.intent
  }
  return null
}

// Optimal-string-alignment distance (a transposition counts as one edit), with an early exit above max.
export function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      rowMin = Math.min(rowMin, d[i][j])
    }
    if (rowMin > max) return max + 1
  }
  return d[a.length][b.length]
}

// Each intent: its utterance phrases (token lists). Also the vocabulary and per-token weights:
// rare tokens (used by one intent) weigh more than tokens shared by many intents.
// The shape of a short question made only of stopwords and product nouns ("what does it do", "what is this",
// "tell me about the gel"): pronouns become "it"; product nouns, articles and politeness words are dropped.
const SHAPE_PRONOUN = new Set(['it', 'this', 'that', 'ye', 'yeh', 'isse'])
const SHAPE_DROP = new Set(['the', 'a', 'an', 'please', 'pls', 'plz', 'your'])
export function shape(text) {
  return (normalize(text).match(/[a-z0-9]+/g) ?? [])
    .map((t) => (own(STOP_TYPOS, t) ? STOP_TYPOS[t] : t))
    .map((t) => (SHAPE_PRONOUN.has(t) ? 'it' : t))
    .filter((t) => (t === 'eyecojic' || !BRAND.has(t)) && !SHAPE_DROP.has(t))
    .join(' ')
}

export function compileUtterances(intents, synonyms) {
  const out = []
  const df = new Map()
  // Utterances with no content word are kept as exact shapes instead of being dropped.
  const exact = new Map()
  for (const [id, intent] of Object.entries(intents)) {
    for (const u of intent.utterances ?? []) if (tokenize(u, synonyms).every((t) => BRAND.has(t)) && shape(u)) exact.set(shape(u), id)
    const phrases = [...new Set((intent.utterances ?? []).map((u) => tokenize(u, synonyms).join(' ')))]
      .filter(Boolean)
      .map((p) => p.split(' '))
    if (!phrases.length) continue
    out.push({ id, phrases })
    for (const t of new Set(phrases.flat())) df.set(t, (df.get(t) ?? 0) + 1)
  }
  const n = out.length || 1
  const weight = new Map()
  for (const [t, c] of df) {
    if (BRAND.has(t)) weight.set(t, BRAND_WEIGHT)
    else if (DOMAIN.has(t)) weight.set(t, DOMAIN_WEIGHT)
    else if (GENERIC.has(t)) weight.set(t, GENERIC_WEIGHT)
    else weight.set(t, 1 + (1.5 * Math.log(n / c)) / Math.log(n))
  }
  out.vocab = new Set(df.keys())
  out.weight = weight
  out.exact = exact
  return out
}

// Maps an unknown token to a vocabulary token: a single best match at edit distance 1 (5+ letters) or 2 (8+),
// same first letter, never for real words; or splits a run-together pair ("darkcircle" -> dark circle).
export function fuzzyToken(t, vocab) {
  if (vocab.has(t) || STOP.has(t) || COMMON.has(t) || /\d/.test(t)) return [t]
  // Four letters: only one dropped letter inside the word, same first and last letter ("aply", "vegn").
  if (t.length === 4) {
    const hits = [...vocab].filter((v) => v.length === 5 && v[0] === t[0] && v[4] === t[3] && editDistance(t, v, 1) === 1)
    return hits.length === 1 ? hits : [t]
  }
  if (t.length < 5) return [t]
  const max = t.length >= 8 ? 2 : 1
  let best = null
  let bestD = max + 1
  let tie = false
  for (const v of vocab) {
    if (v[0] !== t[0] || v.length < 4) continue
    const d = editDistance(t, v, max)
    if (d < bestD) {
      best = v
      bestD = d
      tie = false
    } else if (d === bestD) tie = true
  }
  if (best && bestD <= max && !tie) return [best]
  if (t.length >= 7)
    for (let i = 3; i <= t.length - 3; i++) {
      const a = stem(t.slice(0, i))
      const b = stem(t.slice(i))
      if (vocab.has(a) && vocab.has(b)) return [a, b]
    }
  return [t]
}

// Typed tokens, then a word split in two joined back ("re turn" -> return), then fuzzy correction.
export function queryTokens(text, compiled, synonyms) {
  const raw = tokenize(expandQuery(normalize(text)), synonyms)
  const vocab = compiled.vocab
  if (!vocab) return raw
  const joined = []
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i]
    const b = raw[i + 1]
    const ab = b ? stem(a + b) : ''
    if (b && (!vocab.has(a) || !vocab.has(b)) && vocab.has(ab)) {
      joined.push(ab)
      i++
    } else joined.push(a)
  }
  return joined.flatMap((t) => fuzzyToken(t, vocab))
}

// Cues: regexes over the normalised text that raise or lower candidate intents
// ("which company" favours brand_about; "how long does a tube last" favours size over results).
export function compileCues(cues = []) {
  return cues.map((c) => ({ re: new RegExp(c.pattern, 'i'), boost: c.boost }))
}

// Scores every intent. An intent's score is the weight of the distinct tokens covered by its fully present
// utterance phrases, plus a little for longer phrases, plus cue boosts. Returns candidates best first.
export function rankIntents(text, compiled, synonyms, { cues = [], preferred } = {}) {
  const toks = new Set(queryTokens(text, compiled, synonyms))
  const w = (t) => compiled.weight?.get(t) ?? 1
  const scores = new Map()
  for (const { id, phrases } of compiled) {
    const covered = new Set()
    let longest = 0
    for (const p of phrases)
      if (p.every((t) => toks.has(t))) {
        p.forEach((t) => covered.add(t))
        longest = Math.max(longest, p.length)
      }
    if (!covered.size) continue
    let s = 0
    for (const t of covered) s += w(t)
    scores.set(id, { score: s + 0.3 * (longest - 1), tokens: covered })
  }
  // A question that equals a stopword-only utterance ("what does it do") is a strong match for its intent.
  const exactId = compiled.exact?.get(shape(text))
  if (exactId) {
    const cur = scores.get(exactId) ?? { score: 0, tokens: new Set() }
    cur.score += EXACT_SCORE
    scores.set(exactId, cur)
  }
  // Cues read the text with typos corrected ("how to aply" -> "how to apply"); known words are left as typed.
  const t = normalize(text).replace(/[a-z]+/g, (w) => {
    if (STOP.has(w) || COMMON.has(w) || !compiled.vocab || compiled.vocab.has(stem(w))) return w
    const f = fuzzyToken(w, compiled.vocab)
    return f.length === 1 && f[0] !== w ? f[0] : w
  })
  for (const c of cues)
    if (c.re.test(t))
      for (const [id, b] of Object.entries(c.boost)) {
        const cur = scores.get(id) ?? { score: 0, tokens: new Set() }
        cur.score += b
        // Where a positive cue matched, for ordering the parts of a multi-part question.
        if (b > 0) cur.at = Math.min(cur.at ?? Infinity, t.search(c.re))
        scores.set(id, cur)
      }
  return [...scores.entries()]
    .map(([intent, v]) => ({ intent, score: v.score, tokens: v.tokens, at: v.at ?? Infinity }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score || (a.intent === preferred ? -1 : b.intent === preferred ? 1 : 0))
}

// Back-compatible single best match.
export function scoreIntents(text, compiled, synonyms, preferred) {
  const [best] = rankIntents(text, compiled, synonyms, { preferred })
  return best ? { intent: best.intent, score: best.score } : { intent: null, score: 0 }
}

// True when every content word is a brand or product noun ("eyecojic", "the gel?").
export function onlyBrandWords(text, synonyms) {
  const toks = tokenize(text, synonyms)
  return toks.length > 0 && toks.every((t) => BRAND.has(t))
}

// Slot values match on whole words/phrases of their synonyms (case-insensitive).
export function matchSlotValue(text, slot) {
  const t = ` ${normalize(text).replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ')} `
  for (const v of slot.values) {
    const words = [v.label, v.value.replace(/_/g, ' '), ...(v.synonyms ?? [])].map((w) => normalize(w))
    if (words.some((w) => w && t.includes(` ${w} `))) return v
  }
  return null
}

// Text that equals a label of the buttons on screen ("yes", "no", "product").
export function matchLabel(text, buttons) {
  const t = normalize(text).replace(/[^a-z0-9 ]+/g, '').trim()
  if (!t) return null
  return buttons.find((b) => normalize(b.label).replace(/[^a-z0-9 ]+/g, '').trim() === t) ?? null
}
