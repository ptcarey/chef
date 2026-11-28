# Chef: game design

Working title "Burger Bunch". Part of the Dusty.games series, but Dusty does not appear. New visual style.

## The pitch

Food rides down a conveyor belt. You slide a shopping trolley left and right to catch what belongs in the recipe and dodge what does not. Whatever the trolley touches goes in, poo included. At the end of the round a giant mouth eats what you made, pulls a face and scores it from 1 to 10.

## Audience and platform

- Kids aged 5 to 10. Assume no reading.
- Touchscreen phones and tablets, portrait. Web first (`chef.dusty.games`), can be added to the home screen. Could be wrapped for app stores later.
- No accounts, no ads, no analytics, nothing sent anywhere.

## Core loop

1. **Order:** a card shows the recipe as pictures, then a 3, 2, 1, Go countdown.
2. **Catch:** things come down three lanes. Drag anywhere below the top bar and the trolley follows your finger sideways. Ticks light up on the order bar as each ingredient goes in.
3. **Cook:** from level 2, a grill station spans the belt with three heats. The trolley cooks whatever meat it holds in the lane it rolls through.
4. **Smash:** from level 3, meat arrives as meatballs. Catch a hammer and it flattens them into patties, but it also squishes any tomato in the trolley.
5. **Eat:** the round ends, the burger builds itself from what was caught (in catch order, bun at the bottom and top), the giant mouth rises, eats it, reacts and shows the score.

## Levels (burger)

| Level | Name | New idea | Things on belt | Seconds apart | Belt speed |
|---|---|---|---|---|---|
| 1 | Catch it! | Catching only. Patties arrive cooked. | 18 | 2.6 | 190 |
| 2 | Grill it! | Patties arrive raw. Grill at the halfway point. | 20 | 2.4 | 205 |
| 3 | Smash it! | Meatballs plus 2 hammers, then the grill. | 22 | 2.3 | 220 |

Finishing any round unlocks the next level.

## Round rules

- Every required ingredient appears at least twice (once in each half), so a miss gets a second chance.
- Meat always comes before the grill. Hammers come after the first meatball and before the grill.
- Leftover slots are about 70% wrong items, 30% spare ingredients.
- At most 2 poos per round.

## Grill

| Heat | Look | Effect |
|---|---|---|
| Low | 🥶 one small flame | No change (raw stays raw) |
| Medium | 😋 two flames | Raw becomes cooked |
| High | 🥵 three flames | Everything burns |

Heat order is shuffled each round. Heat is shown with faces and flames, never numbers.

## Hammer

The hammer hits everything in the trolley. What it does depends on the item (set in the recipe):

- Meatball becomes a patty (good). It keeps how cooked it was.
- Tomato becomes a squished tomato (bad, minus 1).
- For donuts later: dough becomes squashed dough (bad).

## Scoring (out of 10)

Start at 10, then:

| Thing | Points |
|---|---|
| Each missing ingredient | minus 1 |
| Each chilli | minus 3 |
| Each pasta, broccoli or donut | minus 2 |
| Meatball not flattened | minus 2 (still counts as the patty) |
| Squished tomato | minus 1 (still counts as tomato) |
| Any raw meat | minus 2 (once) |
| Any burnt meat | minus 2 (once) |
| Any poo | score is 1 |
| Spare correct ingredients | free |

Never below 1. Never above 10.

## The mouth's reactions

| Mood | When | Shows |
|---|---|---|
| Gross | Any poo | Green lips, tongue out, "BLEURGH!", 🤢 🤮 |
| Spicy | Any chilli | Red lips, shaking, "HOT HOT HOT!", 🥵 🔥 💨 |
| Love | 9 or 10 | Big smile, "AMAZING!", 😍 ❤️ |
| Weird | Pasta, broccoli, donut or a meatball | Wobbly lips, "Huh? Weird!", 🤨 |
| Happy | 7 or 8 | Smile, "Yum!" |
| Meh | 4 to 6 | Flat lips, "Hmm, okay." |
| Sad | 1 to 3 | Frown, "Not great!" |

The score shows as a big number and a row of 10 stars. Small chips show what cost points, for older kids and parents.

## Future foods

Each food is a recipe file: required ingredients, items and penalties, what the hammer and cooking station do, and levels.

- **Donuts:** dough, oven station (two or three ovens, one at the right heat), icing, sprinkles. Hammer squashes dough.
- **Pancakes:** batter, pan station, toppings.

## Not in the first version

- Real art (placeholder emoji and drawn shapes for now). See `docs/canvora-prompts.md`.
- Real sounds and a voice for the mouth (synthesised placeholders for now).
- Hammer as a hazard, stacking order rules, leaderboards, accounts.

## Change log

| Date | Change |
|---|---|
| 28/11/2026 | First design and playable prototype: burger, 3 levels, grill, hammer, scoring out of 10. |
| 28/11/2026 | First real art cut from Canvora concept 01 (bun, patty raw/cooked/burnt, cheese, tomato, lettuce, sauce, chilli, pasta, poo, trolley, open mouth). Belt widened to 620 of 720 with a teal and hazard-stripe frame. Items 104 px, trolley 200 px, catch zone 86 px either side so the trolley can sit between lanes and dodge. Capped at 30 fps to save battery. |
| 28/11/2026 | Clean Canvora art for the mouth, hammer, trolley, poo (with a buzzing fly) and donut. Hammer now swings in as a picture. Food piles up in the trolley opening. |
| 28/11/2026 | Mouth reactions use Canvora pictures: licking lips (love), smile (happy), closed (waiting, meh), gritted teeth (sad, weird, and gross for now). Game images switched to WebP and resized: 2.2 MB down to 340 KB. |
| 28/11/2026 | Self-updating: the game checks the server for a newer build every minute and on returning to the app, then reloads at the menu (never mid-round). No service worker. |
| 28/11/2026 | Full Canvora art set in: new buns, patties, meatballs, cheese, tomato, squished tomato, lettuce, sauce, chilli, pasta, broccoli, and the hmm, confused, gross and spicy mouths. Belt bun is the whole bun; burnt meatball uses the cooked picture darkened. |
