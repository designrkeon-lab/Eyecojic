# Facts Minerva cannot answer yet

Minerva only answers from `server/data/intents.json`, `server/data/eyecojic_tina_flow_map.json` and the site's own
content in `src/`. The questions below have no sourced answer. Today Minerva says so honestly and offers the team:
either the "I do not have that information" reply with the Contact form (`fallback`, handoff category
`unanswered`), or, for other areas and other people, the scope answer ("made for the under-eye area ... our site
does not cover use on {target} ... tap Contact Us").

Supplying an answer for any row lets us add a sourced reply. The "suggested wording" column is a draft for the
client to confirm or correct; nothing in it is used until confirmed.

## Missing facts (please supply)

| Topic | Question for the client | Example customer wording | Suggested wording once confirmed | Handled now by |
|---|---|---|---|---|
| Use on other areas | Can the gel be used on the lips, mouth, eyelids, the rest of the face, or other body areas (neck, hands, elbows, underarms)? | "can I use it on my lips", "can I apply it to my mouth", "is it fine on the whole face" | "The gel is made for the under-eye area only. Please do not use it on [areas]." or "It can also be used on [areas]." | `scope_other_area_or_person` (names the area, offers Contact) |
| Eyelids and inside the eye | Is it safe on the eyelids, and what should a customer do if it gets into the eye? | "can it go in my eyes", "upper eyelid ok?" | "Apply below the eye only, not on the eyelid. If it gets into the eye, rinse with water." | scope answer; "upper or lower lid" questions get `where_to_apply` |
| Broken or irritated skin | Can it be used on broken, cut or freshly treated skin? | "can I apply it on broken skin", "on a cut near my eye" | "Do not apply on broken or irritated skin." | scope answer |
| Minimum age, children and teenagers | Is there a minimum age? Can teenagers under 16 use it? | "can my 10 year old use it", "is it ok for children" | "Suitable for ages [X] and above." | scope answer (people); context-free age mentions -> fallback; adult ages ("is it for a 25 year old") get `suitable_for` |
| Use with other products | Can it be used with retinol, hyaluronic acid, niacinamide, caffeine, peptides, sunscreen or other eye creams, and in which order? | "can I use it with retinol", "can I mix it with hyaluronic acid serum" | "You can use it with [products]. Apply the gel first, then [..]." | gap rule -> fallback |
| SPF and sun protection | Does the gel contain SPF? Should customers use sunscreen in the morning? | "does it have SPF", "does it protect from sun" | "The gel does not contain SPF; use sunscreen in the daytime." | gap rule -> fallback; "what is SPF" gets a general definition that says the site does not claim SPF |
| Tube duration | How many weeks does one 15 g tube last at a pea-sized amount twice a day? | "how long does one tube last" | "One tube lasts about [N] weeks with twice-daily use." | `quantity_and_duration` says there is no exact figure and offers Contact |
| Shelf life and expiry | What is the shelf life unopened, and how long is it good after opening? | "what is the expiry", "shelf life" | "Shelf life is [N] months unopened and [N] months after opening; the date is printed on the tube." | gap rule -> fallback |
| Storage | How should the tube be stored (room temperature, fridge, away from sunlight)? | "how do I store the tube", "keep it in the fridge?" | "Store below [N] °C, away from direct sunlight. [Fridge: yes/no]." | gap rule -> fallback ("store" alone still means the shop) |
| Full ingredient list | Can we publish the full INCI ingredient list? | "full ingredient list", "all ingredients" | the INCI list, or a link to it on the product page | gap rule -> fallback; a plain "ingredient list" gets the key ingredients plus "for the full ingredient list, our team can help" |
| Allergens and patch test | Are there known allergens? Should customers patch test first? | "any allergens", "should I patch test" | "Do a patch test on the inner arm 24 hours before first use." | gap rule -> fallback |
| Clinical studies | Are there clinical studies or test results we can cite? | "any clinical studies" | a short summary with a link | gap rule -> fallback |
| Puffiness and eye bags | Does the gel reduce puffiness or under-eye bags? (The site lists them as concerns and one review mentions less puffiness, but there is no product claim.) | "does it fix puffy eyes", "will it remove eye bags" | "[Yes, it helps with / It is made for dark circles, not] puffiness." | gap rule -> fallback |
| International shipping | Do you ship outside India? To which countries? | "do you deliver to london" | "We ship to [countries]." or "We ship within India only." | gap rule -> fallback |
| Discounts and coupons | Are there discount codes, offers or a loyalty programme? | "any coupon right now" | the current offer, or "There are no codes at the moment." | gap rule -> fallback |
| Percent of other ingredients | What is the Vitamin E concentration? (Kojic Acid is 2%.) | "what percent of vitamin e" | "Vitamin E is [N]%." | percent rule -> fallback unless the question is about kojic acid |
| Ingredient definitions beyond our own | Should Minerva explain other skincare words (retinol, niacinamide, ceramide, peptides)? | "what is retinol" | definitions you approve, or leave as is | `term_unknown`: "I don't have a definition for ..." plus Contact |

## Facts to confirm (sources disagree or are only in the old bot)

| Topic | What the sources say | What Minerva says now |
|---|---|---|
| Time of use | Site: morning and evening (`src/sections/FAQ.tsx:11`, `:15`). Old Tina bot: "Use it every night" (`eyecojic_tina_flow_map.json` `EW_Product`). | Morning and evening (site wins). |
| Age range | Only the old Tina bot: "great for men and women aged 16-35" (`EW_Product`). Not on the current site. | `suitable_for` says it "has been described as suited to ages 16 to 35". Please confirm or remove. |
| All skin types | Old Tina bot: "Safe for all skin types". Site: "Safe for sensitive skin" (`src/sections/Difference.tsx:9`). | `suitable_for` says "described as safe for all skin types, including sensitive skin". Please confirm. |
| Fine lines | Product page: "helps to prevent fine lines" (`src/pages/ProductPage.tsx:108`). Old Tina bot: "reduces fine lines". | `how_it_works` uses the product page wording (prevent). |
| Harsh chemicals | Old Tina bot only: "Free from harsh chemicals". | `formula_claims` says "described as free from harsh chemicals". Please confirm. |
| Free-shipping threshold | Cart: prepaid orders of ₹499 or more (`src/components/CartDrawer.tsx:90`). Terms: "above a certain value". | ₹499+ for prepaid orders, with a note that it can change. |
| Other products | `src/data/products.ts:34-67` lists Daily Care (₹24), Refreshing Gel (₹24) and Care Set (₹42), which look like placeholders. | Minerva only talks about Eyecojic Under Eye Gel. |
| Reaction advice in "what to expect" | `what_to_expect` reuses the safety reply's advice: stop using it, rinse with water, see a doctor if it continues. | Please confirm this wording is approved for a general (not reported) question. |

## General definitions (please review)

`term_definition` gives neutral, general definitions of words Minerva's replies use (tyrosinase, melanin,
pigmentation and hyperpigmentation, antioxidant, parabens, vegan, cruelty-free, dermatologically tested, SPF,
skin-brightening agent). Each is marked "a general explanation" and then repeats only what our sources say about
the gel (`glossary` in `server/data/intents.json`, with a `source` per entry). Please review the wording.
