// Conversation behaviour added in tuning iteration 3: repeats, follow-ups, clarify, multi-part questions,
// out-of-scope, and the additive `recent` state. Safety still wins over all of it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDialog } from '../src/dialog.mjs'

const dialog = createDialog()
const say = (text, state) => dialog.respond({ text, state })
const first = (r) => r.messages[0]?.text ?? ''
const all = (r) => r.messages.map((m) => m.text).join('\n')

test('the same question twice gets a shorter, different reply on the same topic', () => {
  const a = say('what are the ingredients')
  const b = say('what are the ingredients', a.state)
  assert.equal(b.state.intent, 'key_ingredients')
  assert.notEqual(first(b), first(a))
  assert.ok(all(b).length < all(a).length)
  assert.match(first(b), /^As mentioned/)
  assert.deepEqual(b.buttons, a.buttons)
})

test('response shape is unchanged; recent intents are kept in state, validated and capped', () => {
  const r = say('price?')
  assert.deepEqual(Object.keys(r).sort(), ['buttons', 'messages', 'state'])
  assert.deepEqual(r.state.recent, ['size_price'])
  const dirty = say('price?', { recent: ['size_price', 'nope', 42, 'fallback', 'reaction_handoff'] })
  assert.deepEqual(dirty.state.recent, ['size_price'])
  let s = {}
  for (const q of ['price', 'delivery', 'returns', 'kojic acid', 'vitamin e', 'is it vegan', 'texture']) s = say(q, s).state
  assert.equal(s.recent.length, 5)
})

test('short follow-ups resolve against the previous topic', () => {
  const use = say('how do I apply it')
  assert.equal(say('what about at night?', use.state).state.intent, 'morning_or_night')
  assert.equal(say('how much?', use.state).state.intent, 'quantity_and_duration')
  const prod = say('tell me about the product')
  assert.equal(say('how much?', prod.state).state.intent, 'size_price')
  const res = say('how soon will I see results')
  assert.equal(say('why so long?', res.state).state.intent, 'how_it_works')
  // Without a previous topic the same words are not guessed into an answer.
  assert.notEqual(say('how much?').state.intent, 'quantity_and_duration')
})

test('two close candidates or a weak match ask a clarifying question with buttons', () => {
  const weak = say('use?')
  assert.equal(weak.state.intent, 'clarify')
  assert.ok(weak.buttons.length >= 2 && weak.buttons.length <= 3)
  assert.equal(weak.handoff, undefined)
  // Pressing an offered button answers that topic.
  const pick = dialog.respond({ button: weak.buttons[0].value, state: weak.state })
  assert.equal(pick.state.intent, weak.buttons[0].value)
})

test('multi-part questions answer the first topic and offer the second as the top button', () => {
  const r = say('price and delivery time pls')
  assert.equal(r.state.intent, 'size_price')
  assert.equal(r.buttons[0].value, 'shipping')
  // "delivery and returns" is one combined topic, not a multi-part question.
  assert.equal(say('delivery and returns').state.intent, 'delivery_returns')
})

test('out-of-scope questions get the polite reply and menu buttons, never product content', () => {
  for (const q of ["what's the weather in delhi", 'tell me a joke', 'suggest a good shampoo', 'best sunscreen for oily skin']) {
    const r = say(q)
    assert.equal(r.state.intent, 'out_of_scope', q)
    assert.match(first(r), /only speak about \[?Eyecojic Under Eye Gel/)
    assert.equal(r.handoff, undefined)
  }
  // A question about using it with another product type stays in scope.
  assert.notEqual(say('can i use sunscreen over it').state.intent, 'out_of_scope')
})

test('safety still beats repeats, follow-ups and a pending skin-tone question', () => {
  const ask = dialog.respond({ button: 'get_recommendations' })
  const r = say('my eyes are burning', { ...ask.state, recent: ['how_to_use'] })
  assert.equal(r.handoff?.category, 'reaction')
  const use = say('how do I apply it')
  assert.equal(say('is it safe if I am pregnant?', use.state).handoff?.category, 'medical')
  assert.equal(say('where is my order', use.state).handoff?.category, 'order')
})

test('tester rows from the report route to specific answers', () => {
  const rows = {
    'whats there inside the eyecojic cream?': 'key_ingredients',
    'which company eyecojic cream belongs to?': 'brand_about',
    'how does it help me cure my dark circles': 'how_it_works',
    'bro i have dark circles what cream should i apply?': 'which_product',
    'what cream should i apply to my under eyes? fro dark circles?': 'which_product',
    'how long does one tube last': 'quantity_and_duration',
    'can men use it': 'suitable_for',
    'how many times a day': 'how_often',
    'what is kojic acid': 'kojic_acid',
  }
  for (const [q, want] of Object.entries(rows)) assert.equal(say(q).state.intent, want, q)
  assert.equal(say('can i use it with retinol').state.intent, 'fallback')
})
