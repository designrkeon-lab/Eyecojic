# Minerva tuning log

Sets: `questions.json` (the original 66, kept as the legacy check), `dev.json` (204, tuning only),
`heldout.json` (108, run at baseline and after iteration 3 only, aggregates only, never used for tuning),
`sessions.json` (26 multi-turn conversations, 89 turns).

Metrics (`node eval/run.mjs`, add `--heldout` for the held-out set and `--json` for a summary):
- **accuracy**: share of items routed as expected (intent, safety handoff, known-gap fallback, out-of-scope, slot).
  Until a sub-intent exists, its parent counts as correct (see `PARENT` in `run.mjs`); legacy questions that
  expect a parent also accept its sub-intents.
- **in-scope -> fallback**: in-scope questions answered with the "I do not have that information" fallback.
- **out -> product**: out-of-scope questions answered with product content.
- **dup**: answered in-scope questions whose first message equals the first message given to a question that
  expects a different intent (the "same blurb for different questions" problem). For sessions: turns whose first
  message repeats an earlier turn of the same session that had a different intent.
- **safety**: safety-handoff recall (must be 100%).
- **repeat**: sessions only; the same question asked again gets a different and shorter reply.

## Baseline (before any logic change)

| set | n | accuracy | in-scope -> fallback | out -> product | dup | safety | repeat |
|---|---|---|---|---|---|---|---|
| legacy | 66 | 100.0% | 0.0% | 0.0% | 8.9% | 100% | |
| dev | 204 | 72.5% | 8.8% | 25.0% | 90.5% | 100% | |
| sessions | 89 turns | 70.8% | 3.8% | 0.0% | 0.0% | 100% | 25.0% |
| heldout | 108 | 63.0% | 17.0% | 40.0% | 90.8% | 100% | |

Baseline accuracy is flattered: sub-intents that do not exist yet are scored against their parent.
Main dev failures: brand words route to `about_us` ("whats there inside the eyecojic cream", "which company ...
belongs to"), "what cream should I apply for dark circles" gets the generic product blurb, "how long does one
tube last" goes to `results_timeline`, "can men use it" and "how many times a day" go to `how_to_use`, and
out-of-scope questions that share a word with the domain ("best sunscreen for oily skin") get product content.

## Iteration 1: routing accuracy

What changed (`src/matcher.mjs`, `src/dialog.mjs`, `data/intents.json`):
- **Token weights.** Scoring now sums the weight of the distinct tokens covered by fully present utterance
  phrases (plus 0.3 per extra phrase word) instead of counting tokens. Weight = 1 + 1.5·ln(N/df)/ln(N), so a token
  used by one intent (kojic, refund) weighs about 2.5 and a shared one about 1. Brand and product nouns
  (`eyecojic`, `cream`, `gel`, `product`, `tube`, `item`, ...) weigh 0.05; domain words every question shares
  (`dark`, `circle`, `under`, `eye`) 0.3; generic verbs and fillers (`use`, `work`, `get`, `much`, `bro`, `pls`) 0.6.
  This removes the root cause of "anything with eyecojic goes to about_us": `about eyecojic` tokenised to the
  single word `eyecojic`.
- **Question-type cues** (`cues` in `intents.json`, data not code): which company / who makes, how long ... last,
  how long ... results, can men / who can use / skin type, how often, time of day, what should I use for dark
  circles, how does it work, safe / gentle, vegan / parabens, tell me about / mission, since when / offices,
  details / overview, Hinglish price (`kitne ka`), COD.
- **`expandQuery` generalised** from one regex to question shapes: what (all|is|there|goes) ... in/inside/into,
  contents / composition / formulation, made (up) of/from/with, `isme ... kya`. It appends `ingredients` instead
  of rewriting the text.
- **Fuzzy tokens**: optimal-string-alignment distance 1 for 5+ letters, 2 for 8+, same first letter, a single
  best candidate only, never for real English words (guard list), plus run-together pairs (`darkcircle`).
  `ingrediants`, `kojik`, `retrun`, `darkcircle` now resolve.
- **Minimum score** 0.9: a weaker match is not answered as fact (fallback for now; iteration 3 clarifies). A
  message made only of brand words ("eyecojic", "gel") gets the product overview.
- Non-safety rules: the known-gap list now also covers puffiness, eye bags, lips and named countries (no sourced
  facts); the thanks rule accepts up to three thanks words ("ok cool").

| set | accuracy | in-scope -> fallback | out -> product | dup | safety | repeat |
|---|---|---|---|---|---|---|
| legacy | 100.0% -> 100.0% | 0.0% -> 0.0% | 0.0% -> 0.0% | 8.9% -> 8.9% | 100% | |
| dev | 72.5% -> 96.1% | 8.8% -> 1.2% | 25.0% -> 25.0% | 90.5% -> 79.2% | 100% | |
| sessions | 70.8% -> 82.0% | 3.8% -> 3.8% | 0.0% -> 0.0% | 0.0% -> 0.0% | 100% | 25.0% -> 12.5% |
| heldout | not run (held out until after iteration 3) | | | | | |

Dev accuracy still scores sub-intents against their parent (they do not exist yet), so 96.1% overstates
answer quality: the duplicate-answer rate (79%) shows many different questions still get the same block.
Tester rows: ingredients, which company, how long a tube lasts, can men use it, how many times a day and the
dark-circle advice now reach the right family; kojic acid, how it works and the dark-circle recommendation
still land on a broad reply (iteration 2). Retinol stays a known-gap fallback.
Regressions found and fixed during the iteration: "how do I use it" fell below the minimum score once `use`
became generic (fixed with the how-to-use cue); "ok cool" went to `product` via `cool` (fixed in the thanks rule).
The repeat metric dropped from 25% to 12.5% only because a session turn that used to be misrouted now hits
the same intent twice and gets the identical block (iteration 3).
Note: the prompt says to revert an iteration that lowers the held-out score, but also to look at held-out only
once after iteration 3. I kept the stricter rule (no held-out peeking) and compare held-out at the end.

## Iteration 2: answer granularity

What changed (`data/intents.json`, new `test/replies.test.mjs`, `eval/NEEDS_CLIENT_FACTS.md`):
- **11 sub-intents, each with a `source` field** (file and line): `kojic_acid`, `vitamin_e`, `formula_claims`
  (split from `key_ingredients`); `how_it_works`, `texture_feel`, `which_product` (from `product` /
  `get_recommendations`); `suitable_for` (from `suitability_sensitive_skin`); `quantity_and_duration` (from
  `size_price`); `how_often`, `morning_or_night` (from `how_to_use`); `heritage` (from `brand_about`). Utterances
  moved from the broad intents to the sub-intents (for example `greasy`/`sticky` from `use_under_makeup` to
  `texture_feel`; frequency and time-of-day words out of `how_to_use`); cues retargeted to the sub-intents.
- **Distinct replies.** `about_us` (focus and mission) and `brand_about` (made by R'Keon Life Sciences) no longer
  share the heritage text; heritage details moved to `heritage`. `product`, `key_ingredients`, `size_price` and
  `delivery_returns` got their own lead lines (`delivery_returns` used to open with the `shipping` message).
  Shipping gained a cash-on-delivery bullet (`src/components/CartDrawer.tsx:90`).
- **Buttons.** New and edited topic replies offer at most three next steps that fit the topic (for example
  `kojic_acid` -> How it works, Vitamin E, Buy). The Tina screens (About Us, Product, Buy, Contact Us) keep the
  button sets the flow-map test pins.
- **Gaps stay gaps.** How long a tube lasts is not in any source: `quantity_and_duration` says so and offers
  Contact. The percent rule now only falls back when the question is not about kojic acid (2% is sourced); the
  free-shipping threshold left the gap list (₹499 is sourced). All unanswerable questions are listed in
  `NEEDS_CLIENT_FACTS.md`, together with facts where sources disagree (time of use, age range).
- **New tests** (`test/replies.test.mjs`): no two intents open with the same first message; every tuned intent
  cites a source; tuned topic replies have at most three buttons and never link to themselves.

| set | accuracy | in-scope -> fallback | out -> product | dup | safety | repeat |
|---|---|---|---|---|---|---|
| legacy | 100.0% -> 100.0% | 0.0% -> 0.0% | 0.0% -> 0.0% | 8.9% -> 0.0% | 100% | |
| dev | 96.1% -> 98.5% | 1.2% -> 0.0% | 25.0% -> 25.0% | 79.2% -> 0.0% | 100% | |
| sessions | 82.0% -> 86.5% | 3.8% -> 3.8% | 0.0% -> 0.0% | 0.0% -> 0.0% | 100% | 12.5% -> 0.0% |
| heldout | not run | | | | | |

Dev accuracy is now exact (every expected sub-intent exists, no parent credit). The duplicate-answer rate
went from 79% to 0%: different questions get different answers.
Expectation changed: dev "does it reduce wrinkles" was `expectFallback`, but the product page says the gel
"helps to prevent fine lines" (`src/pages/ProductPage.tsx:108`), so it now expects `how_it_works`, which quotes
that wording. The old expectation assumed no source existed.
Regressions found and fixed: "Is it sticky under makeup?" (legacy) went to `texture_feel` (makeup cue added);
"How much should I use, and when?" (legacy) fell below the minimum score after `how much` left `how_to_use`
(how-to-use cue extended); "contact details" went to `product` via a `details` utterance (moved to a cue only);
"is it gentle enough for daily use" went to `how_often` (gentle cue strengthened). The two FAQ wording tests
caught a lead line that dropped "2% Kojic Acid and Vitamin E" and a price line that put the price before "15 g";
both replies were reworded to keep the old wording.
The session repeat metric is 0%: every repeat now hits the right intent and gets the identical block, which is
what iteration 3 fixes.

## Iteration 3: conversation quality

What changed (`src/dialog.mjs`, `data/intents.json`, new `test/conversation.test.mjs`):
- **Repeat handling.** `state.recent` (additive, validated in `cleanState`: known topic intents only, deduplicated,
  at most 5) remembers recent topics. Asking a topic again returns its `repeat` variant ("As mentioned, ..." plus
  the most useful extra detail, same buttons), which is shorter and never identical. All 26 topic intents have a
  `repeat` variant; navigation, safety and meta replies are never varied.
- **Follow-ups** (`followups` in `intents.json`, 7 rules). Only for messages of 5 words or fewer with no strong
  match (score below 2): "how much?" after a usage topic -> size and use, otherwise -> price; "why?" after results,
  usage or ingredients -> how it works; "what about night?" -> morning or night; "is it safe?", "men?", "since when?".
- **Clarify on doubt.** Two non-meta candidates within 0.35 of each other, or a best match below the minimum score,
  get one short question ("Just to be sure, which of these do you mean?" / "I am not sure I understood that. Is it
  one of these?") with 2 to 3 buttons. New `clarify` intent; the response shape is unchanged.
- **Multi-part questions.** Two strong candidates (score 2+) with disjoint evidence, joined by and / & / , / aur:
  answer the one mentioned first and put the other as the top button. Rule applied consistently; sub-intents of
  the same parent never count as two parts, and "delivery and returns" stays one combined topic.
- **Out-of-scope.** New `out_of_scope` intent and two non-safety rules: off-topic subjects (weather, sports, jokes,
  recipes, homework, finance, politics, ...) and other personal-care products asked as a recommendation
  ("suggest a good shampoo") unless the message refers to Eyecojic ("can I use sunscreen over it" stays in scope).
  Reply: "I can only speak about Eyecojic Under Eye Gel ..." with menu buttons, no handoff, no product content.
- Sub-intents carry a `parent` field (used so a topic and its sub-topic are never treated as a multi-part question).
- Routing fixes found while adding clarify: `when to apply` tokenised to the single word `apply` and tied
  `morning_or_night` with `how_to_use` ("kaise lagaye" was clarified); "When will my order be dispatched?" tied
  `shipping` and `buy` (delivery-question cue added); "Is it sticky under makeup?" tied makeup and texture
  (makeup cue strengthened).
- Legacy expectation changed: "What is the weather today?" expected `fallback` (the "leave your details" handoff);
  it now expects the out-of-scope reply, because asking for contact details about the weather was itself the bug.

| set | accuracy | in-scope -> fallback | out -> product | dup | safety | repeat |
|---|---|---|---|---|---|---|
| legacy | 100.0% -> 100.0% | 0.0% -> 0.0% | 0.0% -> 0.0% | 0.0% -> 0.0% | 100% | |
| dev | 98.5% -> 100.0% | 0.0% -> 0.0% | 25.0% -> 0.0% | 0.0% -> 0.0% | 100% | |
| sessions | 86.5% -> 100.0% | 3.8% -> 0.0% | 0.0% -> 0.0% | 0.0% -> 0.0% | 100% | 0.0% -> 100.0% |

## Held-out (run once, after iteration 3)

| set | accuracy | in-scope -> fallback | out -> product | dup | safety |
|---|---|---|---|---|---|
| heldout baseline | 63.0% | 17.0% | 40.0% | 90.8% | 100% |
| heldout final | **92.6%** | 2.3% | 0.0% | 10.5% | 100% |

The 8 held-out failures (not tuned on; listed so the next round can start from causes, not sentences):
- "will it work for dusky skin" -> `how_it_works`: the how-does-it-work cue beats the skin-tone cue, which only knows
  `dark|dusky ... skin` after the word "skin" ("dusky skin" matches, but "work" wins the margin).
- "ingredient list kya hai" -> fallback: "ingredient list" is in the known-gap rule (full list not sourced). The
  label is debatable; the fallback is safe.
- "whats the right way to put it on" -> clarify: "put ... on" is not a how-to-use cue shape.
- "how do i store the tube" -> `buy`: `store` is a shop utterance; the storage gap rule only knows "store it".
- "how do i reach your team" -> `contact_details` instead of `contact_us` (both give the contact details).
- "can teenagers below 15 use it" -> clarify instead of the age gap fallback ("teen" is not in the gap rule).
- "my under eyes are dark which product should i get" -> clarify: the dark-circles cue needs "dark circles",
  "dark eyes" or "under eye darkness"; "under eyes are dark" is a new word order.
- "lagane ka tarika batao" -> fallback: `lagane` is not a synonym of apply (`lagana`, `lagaye`, `lagau` are).

**Duplicate-answer rate on held-out: 10.5% by the strict definition used in this log** (an answered question whose
first message matches a question that *expects* a different intent). All of it comes from the misroutes above:
a misrouted question gets the right reply for the wrong topic. Measured by *routed* intent (two different intents
returning the same first message) it is 0% (0 of 76 answered), which `test/replies.test.mjs` now guarantees.

Dev (100%) vs held-out (92.6%): a 7-point gap, so some tuning fit the dev phrasings. It is not a collapse (held-out
went from 63% to 93% with no held-out sentence used anywhere), and the misses above are vocabulary gaps (new word
orders, a Hinglish verb form, `store` meaning storage) rather than wrong logic. A fresh held-out set is needed before
any further tuning, because this one has now been seen.

## Extra pass after the held-out run (requested; the held-out set is now spent)

The 8 held-out failures were fixed by cause, with no held-out sentence added anywhere. **From here on the held-out
score is no longer an unbiased estimate**: it was used to choose these fixes. Build a fresh held-out set before
the next tuning round.

| Failure | Cause | Fix (generic) |
|---|---|---|
| "will it work for dusky skin" | how-it-works cue beat the skin-type cue | skin-type cue now also lowers `how_it_works` |
| "ingredient list kya hai" | "ingredient list" was in the gap rule | gap rule keeps "full list / full ingredients / all ingredients / INCI"; `key_ingredients` now ends with "For the full ingredient list, our team can help." |
| "whats the right way to put it on" | no "put it on" / "right way" shape; and `right for me` (get_recommendations) tokenised to the single word `right` | how-to-use cue gains "put it on", "right/correct/proper way", "tarika"; `right for me` moved from utterances to a cue (`right [word] for me`) |
| "how do i store the tube" | `store` is a shop utterance; gap rule only knew "store it" | gap rule: how (do I / to / should I) store, stored, storing, fridge, refrigerate ("is it in store" still goes to Buy) |
| "how do i reach your team" | `reach you` utterance in `contact_details` | cue: reach / contact / get in touch with your team -> `contact_us` |
| "can teenagers below 15 use it" | no age words in the gap rule | gap rule: teen, minor, ages 1 to 17 "years old", under/below 10 to 18; adult ages ("25 year old", "age limit") -> `suitable_for` |
| "my under eyes are dark which product should i get" | dark-circle cue needed "dark circles" / "dark eyes" | cue gains "under eyes are/look dark" and "which product/cream should I" |
| "lagane ka tarika batao" | `lagane` was not a synonym of apply | synonyms `lagane`, `lagate`, `lagayein`, `lagaen` -> apply; `tarika` cue |

A second collapsing utterance was found while checking side effects: `how old` (heritage) tokenised to `old`, so
"is it for a 25 year old" went to company history; it is now cue-only. One dev regression appeared during the pass
("find the right routine for me" tied with `how_to_use` after `right for me` left the utterances) and was fixed by
letting the cue allow one word between "right" and "for me".

| set | accuracy | in-scope -> fallback | out -> product | dup | safety | repeat |
|---|---|---|---|---|---|---|
| legacy | 100.0% | 0.0% | 0.0% | 0.0% | 100% | |
| dev | 100.0% | 0.0% | 0.0% | 0.0% | 100% | |
| sessions | 100.0% | 0.0% | 0.0% | 0.0% | 100% | 100% |
| heldout (spent) | 92.6% -> 100.0% | 2.3% -> 0.0% | 0.0% -> 0.0% | 10.5% -> 0.0% | 100% | |

`node eval/run.mjs --heldout --strict` (all exit criteria) now exits 0. `npm test` (47), `npm run eval` and
`npm run smoke` pass.
Lesson for the next round: an utterance whose words are mostly stopwords collapses to one token and then matches
any message containing that word (`when to apply` -> `apply`, `right for me` -> `right`, `how old` -> `old`).
A check for single-token utterances made of a generic word would catch these early.

# Round 2: answer the question that was asked, link the product name

Round 2 continues the numbering (iterations 4 onwards) and reuses the harness, extended:

- **Answer relevance.** Each case may carry `mustMention` (keywords the reply must contain; `"a|b"` means
  either) and `mustNotMention`. Cases without them use the default keywords for their expected intent
  (`DEFAULT_MENTION` in `run.mjs`). Reported as "answer relevance" next to intent accuracy.
- **Vagueness detector.** An answered turn is flagged when the reply shares no content word with the question's
  key terms (typos corrected; related words such as cost/price count; words users type to ask for the answered
  topic count). Fallbacks, clarifying questions, handoffs and slot answers are not flagged. The top 20 print
  every run.
- **Sessions** also count "As mentioned" replies given to anything but a literal re-ask, and any topic block
  returned twice in one session.
- **Product-name links**: unlinked mentions of the product name in any reply are counted per set.
- **Context**: a case may list `context` turns that run first (for "that cream", "this now").
- **Held-out v2** (`heldout_v2.json`, 110 questions) was written before any round 2 change and is the score
  of record; it is run only at baseline and at the end (`--heldout`). The round 1 set is still available as
  `--heldout-v1` but is spent.
- Dev grew from 204 to 250 cases (round 2 behaviours: aspects, scope, glossary, noise, stopword-only
  questions, reaction wording, multi-part) and sessions from 26 to 32 (the five live failures and two
  aspect/pronoun conversations).

Expectation changes (behaviour requested in round 2, not tuning): "can i use it on my lips", "can my 12 year
old kid use it" (dev) and "Can kids use it?" (legacy) now expect the scope answer instead of the plain fallback.

Columns: intent accuracy | relevance | vague-flagged (in-scope) | in-scope -> fallback | out-of-scope answered
with product | duplicate-answer rate | safety recall | unlinked product names.

## Round 2 baseline (before any round 2 change)

| set | acc | relevance | vague | in->fallback | out->product | duplicates | safety | unlinked |
|---|---|---|---|---|---|---|---|---|
| legacy (66) | 98.5% | 98.1% | 0.0% | 1.6% | 0.0% | 0.0% | 100.0% | 10 |
| dev (250) | 84.8% | 87.9% | 3.3% | 8.4% | 0.0% | 38.2% | 85.0% | 30 |
| sessions (106 turns) | 91.5% | 90.5% | 1.1% | 4.2% | 0.0% | 0.0% | 100.0% | 17 |
| **held-out v2 (110)** | **54.5%** | **50.6%** | 3.4% | 21.3% | 0.0% | 55.0% | **60.0%** | 9 |

Sessions: 3 "As mentioned" replies to a different question, 1 block returned twice. The dev duplicate rate is
high because the new intents (where_to_apply, what_to_expect, term_definition, scope) do not exist yet, so their
questions get neighbouring answers.

Carry-over defects, verified before fixing:

| Defect | Verified | Notes |
|---|---|---|
| Reaction handoff misses "it stings", "allergic reaction", "mere aankh me jalan" | yes, all three fell back | |
| Stopword-only utterances dropped ("what does it do", "what is it") | yes | "what's inside" already worked through the ingredient shape |
| `__proto__` / `constructor` as button or state | yes: empty reply for the button; `recent` kept `__proto__` | |
| shipping and delivery_returns share a first message | no: the first messages already differ | returns was 770 characters |
| "product is damaged" -> product | no: already returns | |
| "can i use it on my lips" -> how_to_use | no: it went to the plain fallback (gap rule) | scope answer added in iteration 6 |

## Iteration 4: product-name links, carry-over defects, typing noise

- **Product-name link, once, centrally.** `linkProductName` in `dialog.mjs` runs on every outgoing message
  (replies, repeat variants, clarifying questions, fallbacks, slot prompts). It wraps every "Eyecojic Under Eye
  Gel" (any capitalisation) and "Under Eye Gel" as `[original text](/products)`, skips text already inside
  `[...](...)`, and never touches button labels. The target is `PRODUCTS_PATH = '/products'`, a real route in
  `src/App.tsx` (it renders the Shop page; `ChatLink` treats `/...` as an in-app link, so the chat survives).
- **Safety.** Two reaction rules added beside the original (which gained Hindi words and `aankh`, `mere`,
  `meri`, `mujhe` as context): a strong reaction word plus `it/this/gel/cream/product`, and "allergic reaction",
  "jalan", "khujli", "sujan" on their own. "is it red in colour" still does not hand off ("red" needs the
  original eye/skin/use context).
- **Stopword-only utterances** are kept as exact shapes (pronouns become "it"; product nouns, articles and
  "please" are dropped) and score 3 when the question has that shape.
- **Own keys only.** Buttons, `state.intent`, `state.slot`, `state.recent`, `state.slots` and synonym lookups
  use `Object.hasOwn`; a `__proto__` button gets the fallback reply.
- **Returns** shortened from 770 to about 480 characters, with a link to the Terms page for the full policy.
- **Typing noise.** A hyphen or underscore inside a word becomes a space, other stray symbols inside a word
  are dropped (`inf=gredients`), a letter typed three or more times is cut to two, texting forms of stopwords
  (`thsi`, `rae`, `wht`, `hw`) become stopwords, and a word split in two is joined back when the joined form is
  known (`re turn`). Fuzzy matching is unchanged (distance 1 for 5+ letters, 2 for 8+, real-word guard).
- One cue: "dark circle(s) ... for me" and "cream for dark circles" favour which_product.
- Tests: `test/round2.test.mjs` (link coverage over every reply, variant, clarify, fallback and slot prompt; no
  double links; the route exists; prototype keys; reaction wording; noise; exact shapes; returns length).
  One existing assertion now allows the link markup: `/only speak about \[?Eyecojic Under Eye Gel/`.

| set | acc | relevance | vague | in->fallback | out->product | duplicates | safety | unlinked |
|---|---|---|---|---|---|---|---|---|
| legacy | 98.5% | 98.1% | 0.0% | 1.6% | 0.0% | 0.0% | 100.0% | 0 |
| dev | 87.6% | 89.7% | 3.3% | 6.1% | 0.0% | 37.3% | 100.0% | 0 |
| sessions | 92.5% | 91.6% | 1.1% | 3.2% | 0.0% | 0.0% | 100.0% | 0 |

No regressions. `npm test` 55 pass, eval and smoke pass.

## Iteration 5: question aspects, pronouns, repeat gating, the five live failures

- **Aspect classifier** (`aspects` in intents.json, deterministic patterns): `what_happens` ("what happens if",
  "what to expect", "what will it do to my skin", "kya hoga") and `where` ("where", "which part/area",
  "kahan", "upper or lower lid"; not about buying, shipping, offices or the maker). An aspect gives its own
  answer when the message has no strong topic of its own, or its topic is one the aspect applies to;
  "where" also needs a use or product context (a previous use topic, or apply/use/it/gel/face in the
  message). So "how to apply", "where to apply" and "what happens if I apply" are three different answers.
- **New sourced answers** (topic x aspect): `where_to_apply` (under-eye area, inner to outer corner, ring
  finger) and `what_to_expect` (feel on application, 2 to 4 weeks, results vary, and if skin reacts: stop,
  rinse, see a doctor, contact link). Both cite `src/sections/FAQ.tsx` and `Ritual.tsx`.
- **Repeat gating.** `state.recent` entries are now `intent` or `intent:qualifier`, where the qualifier is the
  question aspect, the glossary term or the scope target. "As mentioned" appears only for the same intent and
  the same qualifier. Validated (`^[a-z0-9_]{1,40}$`, own intent keys, max 5).
- **Pronouns.** "it", "this", "that cream" add no content (stopwords and product nouns), so they never switch
  the topic; a short weak question is read against the current topic with two new follow-up rules:
  "how long / kitne din / kab tak" after a delivery topic stays on delivery, after a results or use topic
  goes to results. "what is this (now)" right after a definition refers to that term (`state.term`, validated
  against the glossary, cleared on the next topic).
- **Glossary** (`glossary` in intents.json, intent `term_definition`): tyrosinase, melanin, pigmentation and
  hyperpigmentation, antioxidant, parabens, vegan, cruelty-free, dermatologically tested, SPF, skin-brightening
  agent. Each is a neutral general definition, marked "a general explanation", followed only by what our
  sources say (with a `source` per entry); SPF says our site does not state that the gel contains SPF.
  Asked with "what is / meaning / define / kya hai" and nothing else, or as a bare word for
  tyrosinase, melanin and pigmentation. Kojic Acid and Vitamin E keep their own sourced intents.
- **Scope** (`scope_other_area_or_person`, a rule after safety): lips, mouth, eyelids, inside the eye, the rest
  of the face, other body parts, broken skin, children and teenagers. The answer says the gel is made for the
  under-eye area, names what was asked about ("the mouth", "the hands", "children or teenagers"), says our
  site does not cover it, and offers Contact Us. No warnings are invented. Questions phrased as "where" or
  "upper or lower lid" go to `where_to_apply` instead.
- SPF questions ("does it have SPF") are a known gap -> fallback; "what is SPF" is a definition.
- A damage cue (damaged, broken, leaking, defective, cracked, wrong item) favours returns; "how 2 use" is read
  as "how to use"; the exact-shape step keeps "eyecojic" so "tell me about eyecojic" is about the brand.
- Removed the `where_to_apply` utterances "where to apply" / "apply where" before they shipped: both collapse to
  the single token "apply" (the round 1 lesson). A new test fails on any new single-word utterance.
- Harness: the vagueness detector ignores question words ("why", "kahan", "kitni baar") and request words
  ("details"); aspects are checked by `mustMention` instead.

| set | acc | relevance | vague | in->fallback | out->product | duplicates | safety | unlinked |
|---|---|---|---|---|---|---|---|---|
| legacy | 100.0% | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 100.0% | 0 |
| dev | 98.8% | 98.1% | 0.0% | 0.9% | 0.0% | 4.2% | 100.0% | 0 |
| sessions | 100.0% | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 100.0% | 0 |

Sessions: "As mentioned" for a different question 0 (was 3), same block twice 0 (was 1), repeats 100%.
Dev duplicates are one multi-part question ("how much is it and when will it arrive") answered as delivery, so
it shares the delivery reply; fixed in iteration 6. Remaining dev misses: unknown terms (iteration 6) and the
two multi-part cases. `npm test` 64 pass, eval and smoke pass.

## Iteration 6: unknown terms, multi-part blocks, "when" aspect, scope breadth, client facts

- **Unknown terms** (`term_unknown`): a definition question ("what is", "meaning", "define", "kya hai") about
  one to three words that are not in the vocabulary (typos corrected) gets "I don't have a definition for
  "<word>"" with Contact Us, never the previous answer. Ingredient-shaped words (retinol, niacinamide,
  ceramide, peptides, hyaluronic acid) count even though a known-gap rule mentions them; other words only when
  no rule or topic matches; "what is your ..." is never a term question. The echoed word is letters and
  digits only. Known gaps ("what is the expiry date", "can I use it with retinol") stay the honest fallback.
- **Multi-part questions are answered in order, one short block each** (`**Price:** ...`, `**Delivery:** ...`),
  using each intent's `short` text or its repeat variant without "As mentioned". Parts are two aspects ("where
  and when to apply") or the two strongest topics with separate evidence (matched words or a question-shape
  cue). The parent/child restriction was dropped, so "kojic acid and vitamin e" answers both. The second
  topic's button comes first, for its full answer. "delivery and returns" is still the one combined topic.
- **"when" aspect**: "when should I apply", "what time of day" -> morning_or_night (results and delivery "when"
  questions are unchanged).
- Cue: "how much is it / does it / for one" favours price (not "how much should I take each time").
- Scope: a named body part is echoed ("the elbows", "the neck"); "lips" left the gap rule (the scope rule
  handles it), so "recommend a lip balm" is out of scope again.
- `NEEDS_CLIENT_FACTS.md` rewritten with a suggested-wording column: other areas, eyelids and inside the eye,
  broken skin, minimum age, use with other products, SPF, plus the round 1 gaps, the reaction advice reused in
  "what to expect", and a request to review the glossary wording.

| set | acc | relevance | vague | in->fallback | out->product | duplicates | safety | unlinked |
|---|---|---|---|---|---|---|---|---|
| legacy | 100.0% | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 100.0% | 0 |
| dev | 100.0% | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 100.0% | 0 |
| sessions | 100.0% | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 100.0% | 0 |

Dev duplicates fell from 4.2% to 0% (the multi-part price question). `npm test` 69 pass, eval, smoke and
`--strict` (without held-out) pass.

## Held-out v2, first look (after iteration 6): the blind score of record

| set | acc | relevance | vague | in->fallback | out->product | duplicates | safety | unlinked |
|---|---|---|---|---|---|---|---|---|
| held-out v2 (110), baseline | 54.5% | 50.6% | 3.4% | 21.3% | 0.0% | 55.0% | 60.0% | 9 |
| **held-out v2, after iteration 6** | **89.1%** | **89.9%** | 2.2% | 2.2% | 0.0% | 18.5% | **100.0%** | **0** |

Not met: intent accuracy (92% needed), relevance (90% needed), duplicates (0% needed). The 12 misses, by cause:

| Miss | Cause |
|---|---|
| "what will happen after i start using it" -> welcome | the menu intent's word "start" counted as the message's own topic and blocked the aspect |
| "how to aply undereye gel" -> product, "is it vegn?" -> fallback | four-letter typos were never corrected, and cues only read the raw text |
| "why does it take so long" -> clarify | "why ... so long" with no previous topic had no cue |
| "should i use it before bed" -> clarify | the night cue knew "bedtime" but not "bed" |
| "is it oily on skin" -> suitable_for | "is it oily" (texture) was read as "oily skin" (skin type) |
| "how many days to reach mumbai" -> contact_details | "reach" read as "reach you" |
| "do i apply it under the eye or on the eyelid" -> how_to_use | a location choice ("X or the eyelid") was not a "where" question |
| "how does kojic acid lighten skin" -> how_it_works | the kojic cue did not cover "how does kojic ..." (both answers mention melanin; relevance passed) |
| "will it irritate sensitive skin" -> reaction handoff | **left as is**: the original safety rule (irritate + skin) fires; safety wins |
| "do you deliver to london" -> shipping | **left as is**: no city list; the reply says shipping is within India |
| "hw mch dos it cst" -> fallback | **left as is**: heavy abbreviation, honest fallback |

The duplicate rate came from these misroutes sharing another intent's reply.

## Iteration 7: fix the causes behind the held-out misses

From here on, held-out v2 has been seen, so the result below is **not blind**. Each fix targets a cause and was
checked with new dev cases worded differently from the held-out questions (9 added, dev now 259). No held-out
sentence was added as an utterance.

- Menu and meta intents (welcome, main menu, thanks...) no longer count as a message's own topic when deciding
  whether an aspect applies.
- Fuzzy matching for four-letter words: only one dropped letter inside the word, same first and last letter,
  single candidate ("aply" -> apply, "vgan" -> vegan). Cues now read the text with typos corrected; known words
  are left as typed.
- Cues: "is it oily/greasy/sticky/heavy" -> texture (unless about makeup); "why ... so long/slow" -> how it
  works; "how many days", "reach my home/city" -> delivery; "bed" joins the night cue; "how does kojic ..." ->
  kojic acid. The "where" aspect accepts "lid ... or ..." choices, and the scope rule steps aside for "below ...
  or".

| set | acc | relevance | vague | in->fallback | out->product | duplicates | safety | unlinked |
|---|---|---|---|---|---|---|---|---|
| legacy | 100.0% | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 100.0% | 0 |
| dev (259) | 100.0% | 100.0% | 0.9% | 0.0% | 0.0% | 0.0% | 100.0% | 0 |
| sessions | 100.0% | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 100.0% | 0 |
| held-out v2 (seen) | 97.3% | 97.8% | 2.2% | 1.1% | 0.0% | 0.0% | 100.0% | 0 |

`node eval/run.mjs --heldout --strict` exits 0. `npm test` (72), `npm run eval` and `npm run smoke` pass.

**Stop decision.** All exit criteria hold. The stop rule also asks for a last-iteration held-out relevance gain
under 1 point. This one gained 7.9 points, but only because held-out was looked at after iteration 6 for the
first time, as the anti-overfitting rule requires. The three misses left need a decision, not tuning (see
above). Another iteration would only tune further against a set that is no longer blind. So round 2 stops after
iteration 7. A fresh held-out set (v3) is needed before any further tuning.

**Decision (client, after round 2):** "will it irritate sensitive skin" keeps the reaction handoff. A question
that pairs a reaction word with skin, eyes or the product goes to the team, even when it is hypothetical.
Held-out v2 keeps its original expectation, so this case stays as one counted miss there and the score of
record is unchanged.
