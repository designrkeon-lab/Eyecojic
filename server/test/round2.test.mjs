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
