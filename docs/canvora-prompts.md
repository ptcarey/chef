# Canvora art prompts

Art for Chef. The game currently uses emoji and drawn placeholders, so each image here replaces one placeholder.

## Status (28/11/2026)

Done, cut from concept 01 (`docs/art/concept-01.webp`): top bun, bottom bun, patty (raw and burnt made by recolouring), cheese, tomato, lettuce, sauce, chilli, pasta, poo, open mouth, trolley.

Done as clean cut-outs (`docs/art/canvora/`): open mouth, closed mouth, smile, licking lips, gritted teeth, hammer, empty trolley, poo with fly, donut.

Made in Canvora but not yet received as files (resend): gross mouth (green, tongue out), spicy mouth (steam), confused mouth, slightly open "hmm" mouth, top bun, whole bun, bottom bun, raw / cooked / burnt patty, raw / cooked meatball, tomato slice, squished tomato, melted cheese, broccoli, pasta, chilli, sauce bottle, lettuce. Save each as `docs/art/canvora/<name>.webp` (names: mouth-gross, mouth-spicy, mouth-confused, mouth-hmm, bun-top, bun, bun-bottom, patty-raw, patty-cooked, patty-burnt, meatball-raw, meatball-cooked, tomato, squished-tomato, cheese, broccoli, pasta, chilli, sauce, lettuce) and run `python3 tools/prepare-art.py`. It converts and shrinks the originals to 1024 px WebP and deletes near-duplicates automatically.

Still needed, in priority order:
1. **Broccoli** and **meatball** (raw and cooked).
2. **Mouth expressions**: closed happy smile, licking lips, flat unimpressed, frown, grossed out (green, tongue out), too spicy (red, O shape), confused (wonky). Same lips as the open mouth.
3. **Grill station**, kitchen background, logo and app icon.
4. Optional: cleaner versions of the concept pieces (buns, patty, cheese, tomato, lettuce, sauce, chilli, pasta) at the same quality as the new cut-outs.

Tip from concept 01: ask for one item per image, filling the square. The game sets the size, so the item's size in the picture does not matter.

## How to use these

1. Run **prompt 1 (style test)** first. Pick the variation you like and save it as a **Style Preset** in Canvora.
2. Run every other prompt with that preset, so all the art matches.
3. For game pieces, ask for a **cut-out with a transparent background** and **no text**. Download PNG.
4. One item per image is easier to drop into the game than a sheet of items.
5. Check Canvora's terms allow commercial use in a game before anything ships.

## Style block (paste at the end of every prompt)

> Style: bold, chunky cartoon for a kids' game aged 5 to 10. Thick dark charcoal outlines (#2B2F38), flat bright colours with one soft shadow tone, rounded squishy shapes, big friendly proportions, slightly glossy highlights. Viewed from the front and a little above. Clean edges, no texture noise, no text, no logos, no brand names, no real people. Warm palette: tomato orange #FF6B35, sunny yellow #FFC93C, teal #1FA99B, cream #FFE8C2.

---

## 1. Style test (pick a look)

> A concept image for a kids' mobile game called Chef, in portrait. A dark grey conveyor belt runs from the top of the screen to the bottom, carrying cartoon burger ingredients (bun, patty, cheese slice, tomato, lettuce, sauce bottle) and some silly wrong foods (a red chilli, a bowl of spaghetti, a cute cartoon poo with a cheeky smile). Near the bottom, a chunky shopping trolley catches food. Below the belt, a giant cartoon mouth with big red lips and white teeth is wide open, waiting to eat. Warm tiled kitchen wall either side. Make 3 variations with slightly different levels of detail. [Style block]

## 2. The giant mouth (expression set)

Run once per expression, same prompt with the expression swapped. Transparent background.

> A giant cartoon mouth on its own, no face, no eyes. Big glossy red lips, white rounded teeth, pink tongue. Expression: [EXPRESSION]. Centred, cut-out with transparent background. [Style block]

Expressions:
- wide open, ready to eat
- mid-chomp, half closed
- closed in a huge happy smile
- licking its lips, delighted
- flat unimpressed line
- frowning, disappointed
- grossed out: lips turned green, tongue sticking out, wobbly lips
- too spicy: lips bright red and puffy, mouth open in an O, little steam puffs
- confused: wonky wavy lips

## 3. Burger ingredients (good items)

One image each, transparent background:

> A single cartoon [ITEM], centred, cut-out with transparent background, sized to fill most of the square. [Style block]

- top bun with sesame seeds
- bottom bun
- whole burger bun (top and bottom together, nothing inside)
- raw beef patty, pink
- cooked beef patty, golden brown with grill marks
- burnt beef patty, black with a wisp of smoke
- raw meatball, pink
- cooked meatball, brown
- slice of yellow cheese, slightly melty
- thick tomato slice
- squished tomato, flattened splat
- crinkly green lettuce leaf
- red tomato sauce squeeze bottle (plain, no label text)

## 4. Wrong items

> A single cartoon [ITEM], centred, cut-out with transparent background. Funny, not scary or disgusting. [Style block]

- shiny red chilli pepper
- bowl of spaghetti with sauce
- broccoli floret
- pink iced donut with sprinkles
- cute cartoon poo swirl with a cheeky grin and a little fly buzzing above (friendly, like a sticker)

## 5. Shopping trolley

> A chunky cartoon shopping trolley seen from the front and slightly above, so you can see into the empty basket. Wire basket in light grey with an orange handle grip, four small black wheels. Centred, cut-out with transparent background. [Style block]

## 6. Tools and stations

> A big cartoon wooden hammer with a grey metal head, tilted, centred, cut-out with transparent background. [Style block]

> A wide cartoon barbecue grill station seen from above, split into three side-by-side grills. Left grill: tiny blue flame and a shivering ice-cold face. Middle grill: medium orange flames and a happy yum face. Right grill: huge roaring flames and a sweaty overheated face. Dark metal frame, grill bars. Wide landscape shape, transparent background. [Style block]

## 7. Backgrounds

> A seamless repeating tile of a dark grey rubber conveyor belt seen from directly above, with a light grey horizontal ridge, designed to repeat vertically without visible seams. Square, no text. [Style block]

> A warm cartoon kitchen wall, cream tiles with soft orange accents, a wooden counter along the bottom third, empty in the middle so game pieces can sit on top. Portrait 9:16, no text. [Style block]

## 8. Title and icon

> The word "Chef" in a big, bouncy, rounded cartoon logo. Tomato orange letters with a thick dark charcoal outline and a cream highlight, a small chef's hat on the letter C. Transparent background. [Style block]

> A square app icon for a kids' cooking game called Chef. A giant cartoon mouth about to chomp a tall cheeseburger, on a sunny yellow background, bold and readable at small sizes. No text. [Style block]

---

## When the art comes back

Save files into `src/assets/art/` using the item ids from `src/data/burger.ts` (for example `patty-raw.png`, `patty-cooked.png`, `poo.png`, `mouth-gross.png`). Then the placeholder drawing in `src/game/art.ts` can be swapped for images.
