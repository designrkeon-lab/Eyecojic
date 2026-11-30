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
