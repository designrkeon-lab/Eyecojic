// Reply-quality checks on data/intents.json: different intents never open with the same message, every intent
// added during tuning cites its source, and topic replies offer at most three next-step buttons.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadIntents, createDialog } from '../src/dialog.mjs'

const data = loadIntents()
const dialog = createDialog(data)

// Intents whose buttons are fixed by the Tina flow map (see server.test.mjs) or that are navigation/safety.
const FIXED_BUTTONS = new Set(['about_us', 'product', 'buy', 'contact_us', 'main_menu', 'welcome', 'recommendation', 'returns', 'shipping', 'contact_details'])
const TUNED = [
  'heritage', 'how_it_works', 'texture_feel', 'which_product', 'kojic_acid', 'vitamin_e', 'formula_claims',
  'how_often', 'morning_or_night', 'suitable_for', 'quantity_and_duration',
]

test('no two intents open with the same first message', () => {
  const seen = new Map()
  for (const id of Object.keys(data.intents)) {
    if (data.intents[id].slot) continue
    const first = dialog.respond({ button: id }).messages[0]?.text
    if (!first) continue
    assert.ok(!seen.has(first), `${id} and ${seen.get(first)} open with the same message`)
    seen.set(first, id)
  }
})

test('every intent added during tuning cites a source', () => {
  for (const id of TUNED) {
    assert.ok(data.intents[id], `${id} exists`)
    assert.match(data.intents[id].source ?? '', /\S+\.(tsx?|json)/, `${id} has a source with a file`)
  }
})

test('tuned topic replies offer at most three next-step buttons, none pointing back at themselves', () => {
  for (const [id, intent] of Object.entries(data.intents)) {
    if (FIXED_BUTTONS.has(id) || !intent.source) continue
    const values = (intent.buttons ?? []).map((b) => (typeof b === 'string' ? b : b.value))
    assert.ok(values.length <= 3, `${id} has ${values.length} buttons`)
    assert.ok(!values.includes(id), `${id} links to itself`)
  }
})
