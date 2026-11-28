# Chef (working title "Burger Bunch")

A Dusty.games title. Portrait touchscreen game for kids aged 5 to 10. Food rides down a conveyor belt; the player slides a shopping trolley left and right to catch the right ingredients and dodge the wrong ones (chilli, pasta, poo). At the end of the round a giant mouth eats what was made and scores it from 1 to 10.

Target URL: https://chef.dusty.games (Cloudflare Workers static assets, Worker name `chef`). Not live yet.

Unrelated to any FinCoach project. No financial or compliance framing applies here.

## Product rules

- Audience: kids 5 to 10. Assume the player cannot read. Every instruction, order and result must work as pictures, numbers, sound and animation. Text is a bonus for parents.
- Never a "game over". Rounds are finite (about 60 to 90 seconds) and always end with the mouth eating the food. Lowest score is 1.
- Finishing any round unlocks the next level. Nobody gets stuck.
- Poo is the one gross item. Keep it cartoonish. No other toilet humour, nothing scary.
- Scoring, items, levels and what the hammer and grill do all live in the recipe data (`src/data/`). Change data, not scene code, when tuning.
- New foods (donuts, pancakes) are a new recipe file plus art. Keep scene code recipe-agnostic where practical.
- `docs/game-design.md` is the design record. Update it (including the change log) when rules or scoring change.

## Privacy and network

- No accounts, no analytics, no ads, no outbound network calls at runtime. Progress is saved in `localStorage` on the device only.
- Fonts, sounds and art are bundled and served from our own domain. Never Google Fonts or a CDN.
- Keep the CSP in `public/_headers` strict (`default-src 'self'`).
- Keep `noindex` (meta tag, `X-Robots-Tag`, `robots.txt`) until Peter says the game is ready to launch.
- These rules keep the game eligible for the Apple Kids category and Google Play Families if it is wrapped as an app later.

## Always on the latest version

Players must always get the newest deploy without reinstalling or clearing anything.

- Every build writes `dist/version.json` with a unique build id (`vite.config.ts`), and the same id is baked into the code as `__BUILD_ID__`.
- `src/game/updater.ts` checks `/version.json` (never cached) on open, every 60 seconds, and when the app returns to the foreground. If the server has a newer build it reloads, but only at a safe moment: the menu, or a button tap on the results screen. Never mid-round.
- `public/_headers`: the page and `/` are `no-cache` (always revalidated), `version.json` is `no-store`, hashed files in `/assets/` are cached forever.
- No service worker. It is the usual cause of stuck old versions. The updater removes any found on the domain. If offline play is ever wanted, revisit this deliberately.
- Scenes must call `setSafePoint(true/false)` so the updater knows when a reload is safe.

## Technical rules

- Vite + TypeScript + Phaser 3. Static output in `dist/`, deployed to Cloudflare Workers static assets (`wrangler.jsonc`).
- Game logic (round schedule, hammer, grill, scoring) lives in pure modules in `src/logic/` with Vitest tests in `tests/`. Run `npm test` before committing.
- Virtual canvas is 720 x 1280, scaled to fit. Touch targets at least 90 game pixels.
- Pin dependency versions exactly (`.npmrc` has `save-exact`). Do not adopt a release published in the last 14 days.
- Respect `prefers-reduced-motion` (no camera shake).
- Font: Baloo 2 variable via `@fontsource-variable/baloo-2` (SIL OFL 1.1).
- Frame rate is capped at 30 fps (`fps.limit` in `src/main.ts`) with a low-power renderer, to save battery and stop phones heating up. Do not raise it without a reason.
- Art: every WebP (or PNG) in `src/assets/art/` loads as a texture named after its file. Keep game images light: WebP, sized to about 2x how big they appear (items 200 px, mouths 560 px). The whole art folder is about 620 KB; keep it under 1 MB. Items point to art with `art` in the recipe; cookable items add the doneness (`patty-raw`, `patty-cooked`, `patty-burnt`). Items with no art fall back to emoji or drawn shapes in `src/game/art.ts`.
- Art sources: clean Canvora cut-outs go in `docs/art/canvora/` (any name, PNG, JPG or WebP). `tools/prepare-art.py` shrinks them to 1024 px WebP, deletes near-duplicates, then trims and resizes the game copies; pieces cut from the concept image `docs/art/concept-01.webp` come from `tools/extract-art.py`. Both need numpy, scipy and pillow. A clean Canvora cut-out always wins over a concept piece. Every food, tool and mouth face now has Canvora art; only the grill station is still drawn. Mouth faces fall back to the nearest picture if one is missing (see `FACE_ART` in `src/game/mouth.ts`).
- Sounds are synthesised in `src/game/sfx.ts` until a CC0 pack is added.

## Writing conventions

- Australian English. Dates DD/MM/YYYY.
- Never use em dashes, in code comments, UI copy or docs.
- UI copy is short, warm and playful. Sentence case except shouty reactions ("BLEURGH!").

## Repo map

- `src/data/` recipe types and the burger recipe (items, penalties, levels)
- `src/logic/` pure game logic: seeded RNG, round schedule, hammer and grill, scoring
- `src/scenes/` Phaser scenes: Menu, Play, Result
- `src/game/` theme, art helpers, the mouth, sound, local save
- `src/assets/art/` game images; `docs/art/` source concept art; `tools/` art extraction script
- `tests/` Vitest unit tests for `src/logic/`
- `docs/game-design.md` design record; `docs/canvora-prompts.md` art prompts
- `public/` `_headers`, `robots.txt` (copied into `dist/`)
