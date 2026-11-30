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
