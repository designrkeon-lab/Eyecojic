// Round 2: product-name links, prototype-key safety, reaction safety net, typing noise and stopword-only
// questions. Later iterations add aspect, pronoun, glossary and scope tests below.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDialog, linkProductName, PRODUCTS_PATH } from '../src/dialog.mjs'

const dialog = createDialog()
const { intents, slots } = dialog.data
const say = (text, state) => dialog.respond({ text, state })
const all = (r) => r.messages.map((m) => m.text).join('\n')

const NAME = /eyecojic\s+under\s+eye\s+gel|under\s+eye\s+gel/gi
const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g
// Product-name mentions left outside a link to the products route.
function unlinked(text) {
  const outside = text.replace(LINK, (m, label, target) => (target === PRODUCTS_PATH ? '' : m))
  return outside.match(NAME) ?? []
}

// Every reply text the bot can send: each intent by button, its repeat variant, clarify (both forms), the
// fallback, the slot prompt and its re-prompt.
function everyReply() {
  const out = []
  for (const id of Object.keys(intents)) {
    const r = dialog.respond({ button: id })
    out.push({ id, r })
    if (intents[id].repeat) out.push({ id: `${id} (repeat)`, r: dialog.respond({ button: id, state: { recent: [id] } }) })
  }
  out.push({ id: 'clarify', r: say('use?') })
  out.push({ id: 'fallback', r: say('qwertyuiop zxcvbnm') })
  const ask = dialog.respond({ button: 'get_recommendations' })
  out.push({ id: 'slot prompt', r: ask }, { id: 'slot re-prompt', r: say('purple', ask.state) })
  return out
}

test('the products route exists in App.tsx and is the link target', () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'App.tsx'), 'utf8')
  assert.equal(PRODUCTS_PATH, '/products')
  assert.match(app, /<Route\s+path="\/products"/)
})

test('no reply, variant, fallback or prompt mentions the product name without a link', () => {
  let mentions = 0
  for (const { id, r } of everyReply()) {
    for (const m of r.messages) {
      assert.deepEqual(unlinked(m.text), [], `${id}: "${m.text.slice(0, 80)}"`)
      mentions += [...m.text.matchAll(LINK)].filter(([, label, target]) => target === PRODUCTS_PATH && NAME.test(label)).length
      NAME.lastIndex = 0
    }
    for (const b of r.buttons) assert.doesNotMatch(b.label, /\]\(/, `${id}: button label was linked`)
  }
  assert.ok(mentions >= 5, 'the product name appears in replies')
  // Slot prompts and the raw data, run through the same step, are clean too.
  for (const s of Object.values(slots)) for (const t of [s.prompt, s.invalid]) assert.deepEqual(unlinked(linkProductName(t)), [])
})

test('linking keeps the original capitalisation, handles the short form and never double-wraps', () => {
  assert.equal(linkProductName('Try EyeCojic Under Eye Gel today'), 'Try [EyeCojic Under Eye Gel](/products) today')
  assert.equal(linkProductName('our under eye gel'), 'our [under eye gel](/products)')
  assert.equal(linkProductName('Eyecojic Under Eye Gel and Under Eye Gel'), '[Eyecojic Under Eye Gel](/products) and [Under Eye Gel](/products)')
  const once = linkProductName('**Eyecojic Under Eye Gel** is on the [shop page](/shop).')
  assert.equal(once, '**[Eyecojic Under Eye Gel](/products)** is on the [shop page](/shop).')
  assert.equal(linkProductName(once), once)
  assert.equal(linkProductName('[Eyecojic Under Eye Gel](/product/x)'), '[Eyecojic Under Eye Gel](/product/x)')
  assert.equal(linkProductName('see /product/Eyecojic-under-eye-gel'), 'see /product/Eyecojic-under-eye-gel')
  for (const { r } of everyReply()) for (const m of r.messages) assert.doesNotMatch(m.text, /\[\[|\]\([^)]*\]\(/)
})

test('prototype keys are never intents, buttons or state, and a bad button still gets a reply', () => {
  for (const b of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    const r = dialog.respond({ button: b })
    assert.equal(r.state.intent, 'fallback', b)
    assert.ok(r.messages.length && r.messages[0].text, `${b}: empty reply`)
  }
  for (const q of ['constructor', '__proto__', 'toString please']) assert.ok(say(q).messages.length, q)
  const r = say('price', { intent: '__proto__', slot: 'constructor', recent: ['__proto__', 'constructor', 'size_price'], slots: { __proto__: 'x' } })
  assert.equal(r.state.intent, 'size_price')
  assert.deepEqual(r.state.recent, ['size_price'])
  assert.equal(r.state.slot, undefined)
})

test('reaction reports hand off, with a reaction word and use or product context', () => {
  for (const q of ['it stings', 'allergic reaction', 'mere aankh me jalan', 'this gel is burning', 'my skin is itching after the cream', 'khujli ho rahi hai', 'the cream is irritating my eyes'])
    assert.equal(say(q).handoff?.category, 'reaction', q)
  for (const q of ['is it red in colour', 'is the tube red', 'what colour is the gel'])
    assert.notEqual(say(q).handoff?.category, 'reaction', q)
})

test('typing noise: stray symbols, repeated letters, joined and split words', () => {
  const rows = {
    'what rae the inf=gredients in thsi cream?': 'key_ingredients',
    'priiice?': 'size_price',
    'deliveryyy time': 'shipping',
    'kojic-acid': 'kojic_acid',
    'darkcircles cream for me': 'which_product',
  }
  for (const [q, want] of Object.entries(rows)) assert.equal(say(q).state.intent, want, q)
  // A typo on a stopword never becomes the topic.
  assert.equal(say('wht is teh price').state.intent, 'size_price')
})

test('stopword-only questions still route by exact shape', () => {
  for (const q of ['what does it do', 'what does this cream do?', 'what is it', 'tell me about the gel', 'tell me about it'])
    assert.equal(say(q).state.intent, 'product', q)
  assert.equal(say("what's inside").state.intent, 'key_ingredients')
})

test('the returns reply is short and links to the full policy', () => {
  const r = dialog.respond({ button: 'returns' })
  assert.ok(all(r).length <= 520, `returns is ${all(r).length} characters`)
  assert.match(all(r), /\[Terms page\]\(\/terms\)/)
  assert.notEqual(dialog.respond({ button: 'shipping' }).messages[0].text, dialog.respond({ button: 'delivery_returns' }).messages[0].text)
  assert.equal(say('product is damaged').state.intent, 'returns')
})

// Iteration 5: aspects, pronouns, repeat gating and the five live failures.
const chat = (...turns) => {
  let r = { state: {} }
  for (const t of turns) r = say(t, r.state)
  return r
}

test('live failure 1: "what happens if i apply that cream" explains what to expect and what to do if skin reacts', () => {
  const r = chat('tell me about the gel', 'what happens if i apply that cream?')
  assert.equal(r.state.intent, 'what_to_expect')
  assert.match(all(r), /2 to 4 weeks/)
  assert.match(all(r), /stop using it/)
  assert.match(all(r), /\]\(\/contact\)/)
  assert.doesNotMatch(all(r), /Dot a pea-sized/)
})

test('live failure 2: "where to apply that cream" says where, not "As mentioned"', () => {
  const r = chat('how do i use it', 'where to apply that cream')
  assert.equal(r.state.intent, 'where_to_apply')
  assert.match(all(r), /under-eye area/)
  assert.match(all(r), /inner corner to the outer corner/)
  assert.doesNotMatch(all(r), /^As mentioned/)
})

test('live failure 3: "can i apply that cream to my mouth" gets the scope answer, no invented warning', () => {
  const r = chat('how do i use it', 'where to apply that cream', 'can i apply that cream to my mouth?')
  assert.equal(r.state.intent, 'scope_other_area_or_person')
  assert.match(all(r), /made for the under-eye area/)
  assert.match(all(r), /the mouth/)
  assert.ok(r.buttons.some((b) => b.value === 'contact_us'))
  assert.doesNotMatch(all(r), /pea-sized|As mentioned|harmful|dangerous|toxic/i)
  assert.equal(r.handoff, undefined)
})

test('live failure 4: tyrosinase gets a general definition; "what is this now" refers to it', () => {
  const a = chat('what is kojic acid', 'tyrosinase')
  assert.equal(a.state.intent, 'term_definition')
  assert.match(all(a), /general explanation/)
  assert.match(all(a), /enzyme/)
  assert.match(all(a), /melanin/)
  assert.ok(a.buttons.length >= 2)
  const b = say('what is this now', a.state)
  assert.equal(b.state.intent, 'term_definition')
  assert.match(all(b), /tyrosinase/i)
  assert.doesNotMatch(all(b), /kojic acid \(2%\) helps fade/)
  assert.equal(say('tyrosinase what is this now').state.intent, 'term_definition')
})

test('live failure 5: heavy typos still get the ingredients answer', () => {
  const r = say('what rae the inf=gredients in thsi cream?')
  assert.equal(r.state.intent, 'key_ingredients')
  assert.match(all(r), /Kojic Acid/)
})

test('where, how and what happens are different answers on the same topic', () => {
  const how = say('how do i apply it')
  const where = say('where do i apply it')
  const what = say('what happens if i apply it')
  assert.deepEqual([how.state.intent, where.state.intent, what.state.intent], ['how_to_use', 'where_to_apply', 'what_to_expect'])
  assert.equal(new Set([how, where, what].map((r) => r.messages[0].text)).size, 3)
  // "where" about buying or the company is not the application area.
  assert.equal(say('where can i buy it').state.intent, 'buy')
  assert.notEqual(say('where are you located').state.intent, 'where_to_apply')
})

test('"As mentioned" only for the same intent and the same aspect', () => {
  const a = say('how do i apply it')
  const b = say('where do i apply it', a.state)
  assert.doesNotMatch(all(b), /^As mentioned/)
  const c = say('how do i apply it', b.state)
  assert.match(all(c), /^As mentioned/)
  // Two different scope targets are two different questions.
  const lips = say('can i use it on my lips')
  const neck = say('can i use it on my neck', lips.state)
  assert.doesNotMatch(all(neck), /^As mentioned/)
  assert.match(all(neck), /the neck/)
  assert.match(all(say('can i use it on my lips', lips.state)), /^As mentioned/)
})

test('pronouns resolve against the current topic and never switch it', () => {
  assert.equal(chat('how long is delivery', 'how long does it take').state.intent, 'shipping')
  assert.equal(chat('when will i see results', 'how long does it take').state.intent, 'results_timeline')
  assert.equal(chat('tell me about the gel', 'is it safe?').state.intent, 'suitability_sensitive_skin')
  // "what is this now" without a previous definition is not a definition.
  assert.notEqual(say('what is this now').state.intent, 'term_definition')
})

test('no utterance collapses to a single generic, domain or product word', () => {
  const weak = new Set(['use', 'work', 'take', 'get', 'good', 'best', 'need', 'want', 'much', 'many', 'long', 'day', 'time', 'make', 'apply', 'dark', 'circl', 'circle', 'under', 'eye', 'undereye', 'eyecojic', 'cream', 'gel', 'product', 'tube'])
  // Known single-word utterances from round 1, kept because cues and follow-ups steer them; a new one fails.
  const allowed = new Set(['product:product', 'product:gel', 'how_it_works:work', 'how_to_use:use', 'how_to_use:apply', 'results_timeline:long', 'results_timeline:work', 'results_timeline:working', 'suitable_for:use', 'get_recommendations:product'])
  for (const [id, intent] of Object.entries(intents))
    for (const u of intent.utterances ?? []) {
      const toks = u.toLowerCase().match(/[a-z0-9]+/g) ?? []
      const content = toks.filter((t) => !/^(a|an|and|are|can|do|does|for|how|i|in|is|it|me|my|of|on|the|this|to|what|when|where|which|who|with|you|your|tell|about|please)$/.test(t))
      if (content.length === 1 && weak.has(content[0].replace(/(ing|es|s)$/, ''))) assert.ok(allowed.has(`${id}:${content[0].replace(/(es|s)$/, '')}`) || allowed.has(`${id}:${content[0]}`), `${id}: "${u}" collapses to "${content[0]}"`)
    }
})

// Iteration 6: glossary, unknown terms, scope, multi-part blocks.
test('glossary definitions are general, marked as such, and only restate sourced product facts', () => {
  for (const [q, word] of [['what is melanin', /pigment/], ['define paraben', /preservatives/], ['what does vegan mean', /animals/], ['what is spf', /sun protection factor/], ['hyperpigmentation kya hota hai', /darker/], ['what does cruelty free mean', /not tested on animals/]]) {
    const r = say(q)
    assert.equal(r.state.intent, 'term_definition', q)
    assert.match(all(r), /a general explanation/, q)
    assert.match(all(r), word, q)
  }
  assert.match(all(say('what is spf')), /does not say that the gel contains SPF/)
  for (const [key, g] of Object.entries(dialog.data.glossary)) assert.ok(g.source && g.short && g.label, key)
  // A product question that mentions a glossary word is not a definition question.
  assert.equal(say('is it paraben free').state.intent, 'formula_claims')
  assert.equal(say('is it vegan').state.intent, 'formula_claims')
  assert.equal(say('does it have spf').state.intent, 'fallback')
  assert.equal(say('what is kojic acid').state.intent, 'kojic_acid')
})

test('an unknown term gets "no definition" and Contact, never the previous answer', () => {
  const prev = say('what is kojic acid')
  for (const q of ['what is retinol', 'what is ceramide?', 'what is hyaluronic acid', 'what are peptides']) {
    const r = say(q, prev.state)
    assert.equal(r.state.intent, 'term_unknown', q)
    assert.match(all(r), /I don't have a definition for "/)
    assert.ok(r.buttons.some((b) => b.value === 'contact_us'))
    assert.doesNotMatch(all(r), /As mentioned|Kojic acid is the main/)
  }
  // The echoed word is plain letters only.
  assert.doesNotMatch(all(say('what is [x](https://evil.example)')), /\]\(https:\/\/evil/)
  // Known gaps stay the honest fallback with the team handoff.
  for (const q of ['what is the expiry date', 'can i use it with retinol']) assert.equal(say(q).handoff?.category, 'unanswered', q)
})

test('scope: other areas and other people get the under-eye answer and Contact', () => {
  const rows = { 'can i use it on my lips': /the lips/, 'is it ok for children': /children or teenagers/, 'can my 10 year old use it': /children or teenagers/, 'can i apply it on broken skin': /broken or cut skin/, 'can it go in my eyes': /inside the eye/, 'is it fine on the whole face': /the rest of the face/, 'can i use it on my elbows': /the elbows/ }
  for (const [q, target] of Object.entries(rows)) {
    const r = say(q)
    assert.equal(r.state.intent, 'scope_other_area_or_person', q)
    assert.match(all(r), target, q)
    assert.match(all(r), /under-eye area/)
  }
  // Sourced groups keep their sourced answer; safety still wins.
  assert.equal(say('can men use it').state.intent, 'suitable_for')
  assert.equal(say('can i use it while pregnant').handoff?.category, 'medical')
  assert.equal(say('my lips are burning after using it').handoff?.category, 'reaction')
  assert.equal(say('recommend a lip balm for me').state.intent, 'out_of_scope')
})

test('multi-part questions are answered in order, one short block each', () => {
  const r = say('how much is it and when will it arrive')
  assert.equal(r.messages.length, 2)
  assert.match(r.messages[0].text, /^\*\*Price:\*\*.*349/)
  assert.match(r.messages[1].text, /^\*\*Delivery:\*\*.*business days/)
  const w = say('where and when to apply')
  assert.match(w.messages[0].text, /^\*\*Where to apply:\*\*.*under-eye/)
  assert.match(w.messages[1].text, /^\*\*Morning or night:\*\*.*morning/)
  const k = say('kojic acid and vitamin e')
  assert.deepEqual(k.messages.map((m) => m.text.match(/^\*\*([^*]+):/)[1]), ['Kojic Acid', 'Vitamin E'])
  for (const x of [r, w, k]) {
    assert.ok(x.buttons.length <= 3)
    assert.ok(all(x).length < 400, 'short blocks')
    assert.doesNotMatch(all(x), /As mentioned/)
  }
})

test('"when to apply" is its own aspect', () => {
  assert.equal(say('when should i apply it').state.intent, 'morning_or_night')
  assert.equal(say('when will i see results').state.intent, 'results_timeline')
  assert.equal(say('when will it be delivered').state.intent, 'shipping')
})

// Iteration 7: causes behind the held-out misses (tested with different wording).
test('four-letter typos with one dropped letter are corrected, and cues read the corrected text', () => {
  assert.equal(say('how do i aply it').state.intent, 'how_to_use')
  assert.equal(say('is it vgan').state.intent, 'formula_claims')
  // Real short words are not rewritten.
  assert.equal(say('what is the rate').state.intent, 'size_price')
})

test('a menu word ("start") never blocks an aspect question', () => {
  assert.equal(say('what happens once i start the routine').state.intent, 'what_to_expect')
  assert.equal(say('start').state.intent, 'welcome')
})

test('texture, timing and delivery question shapes', () => {
  assert.equal(say('is the gel too greasy').state.intent, 'texture_feel')
  assert.equal(say('is it good for oily skin').state.intent, 'suitable_for')
  assert.equal(say('is it sticky under makeup?').state.intent, 'use_under_makeup')
  assert.equal(say('why is it so slow to work').state.intent, 'how_it_works')
  assert.equal(say('can i apply it at bed time').state.intent, 'morning_or_night')
  assert.equal(say('how many days will it take to reach my home').state.intent, 'shipping')
  assert.equal(say('should it go on the lid or below the eye').state.intent, 'where_to_apply')
  assert.equal(say('how does kojic work on dark circles').state.intent, 'kojic_acid')
})
