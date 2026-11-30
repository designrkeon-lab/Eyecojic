# Facts Minerva cannot answer yet

Minerva only answers from `server/data/intents.json`, `server/data/eyecojic_tina_flow_map.json` and the site's own
content in `src/`. The questions below have no sourced answer, so Minerva gives the "I do not have that
information" reply with the Contact option (`fallback`, handoff category `unanswered`). Supplying an answer for
any of them lets us add a sourced reply.

## Missing facts (please supply)

| Topic | Suggested question for the client | Example customer wording | Where it is handled now |
|---|---|---|---|
| Tube duration | How many weeks does one 15 g tube last at a pea-sized amount twice a day? | "how long does one tube last", "will one pack last a month" | `quantity_and_duration` says there is no exact figure and offers Contact |
| Shelf life and expiry | What is the shelf life unopened, and how long is it good after opening? | "what is the shelf life", "expiry date" | gap rule -> fallback |
| Storage | How should the tube be stored (room temperature, fridge, away from sunlight)? | "how do I store the tube", "keep it in the fridge?" | gap rule -> fallback ("store" alone still means the shop) |
| Full ingredient list | Can we publish the full INCI ingredient list? | "full ingredient list", "all ingredients" | gap rule -> fallback; a plain "ingredient list" gets the key ingredients plus "for the full ingredient list, our team can help" |
| Use with other actives | Can it be used with retinol, hyaluronic acid, niacinamide, caffeine or peptides? | "can I use it with retinol" | gap rule -> fallback |
| Allergens and patch test | Are there known allergens, and should customers patch test first? | "any allergens", "should I patch test" | gap rule -> fallback |
| Minimum age | Is there a minimum age (children, teenagers under 16)? | "can my 12 year old use it", "teenagers below 15" | gap rule -> fallback for children, teenagers and ages under 18; adult ages ("is it for a 25 year old") get `suitable_for` |
| Clinical studies | Are there clinical studies or test results we can cite? | "any clinical studies" | gap rule -> fallback |
| Puffiness and eye bags | Does the gel reduce puffiness or under-eye bags? (The site lists them as concerns and one review mentions less puffiness, but no product claim.) | "will it remove eye bags", "does it help puffiness" | gap rule -> fallback |
| Use on other areas | Can it be used on lips, eyelids or the rest of the face? | "can I use it on my lips" | gap rule -> fallback |
| International shipping | Do you ship outside India, and to which countries? | "do you ship to dubai" | gap rule -> fallback |
| Discounts and coupons | Are there discount codes, offers or a loyalty programme? | "any discount code" | gap rule -> fallback |
| Percent of other ingredients | What is the Vitamin E concentration? (Kojic Acid is 2%.) | "what percent of vitamin e" | percent rule -> fallback unless the question is about kojic acid |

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
