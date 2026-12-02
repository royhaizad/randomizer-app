# New list ideas for roy's Randomizer (on hold)

> Status: ideas only, kept for later (Dec 2026). To pick it back up, ask Claude to read `docs/list-ideas.md` and build the ideas you choose.

## Context
Roy wants more lists, ideally multi lists, based on his own daily struggles and interests. He asked for **ideas only, no build** yet.

Answers so far:
- **Struggles:** what to wear, what to do or where to go, what to watch or play
- **Hobbies:** gaming, design, fitness, anime
- **Life areas:** chores and productivity, friends
- **Audience:** just roy
- **Language:** mixed English and Malay
- **Details:**
  - Clothes: casual and streetwear
  - Media: anime and games
  - Location: Klang Valley
  - Fitness: home bodyweight, beginner
  - Games: PC (Steam), mobile, Pokémon and Palworld
  - Design practice: UI briefs, style drills, drawing prompts
  - Anime list: an original-character (OC) generator
  - Friends: lepak ideas, online gaming together
  - Chores: house, errands, study, focus timer

Existing lists (`index.html`): Pokémon, Pal, Ultimate, Game Idea, Order mamak, Masak apa, Makan KLIA2, Random country, Dadu.

## Ranked ideas (all multi lists)
Each category below uses the existing multi-list features:
- `fit`: options that only go with certain picks
- `follow` and `badges`: labels that link one category's options to another's
- `weights`: some options come up more or less often
- `often` with "None": a slot that is often empty
- grouped numbered slots: like Twists and Passive Skills

| # | List | Label | Categories | Why it helps |
|---|---|---|---|---|
| 1 | **Outfit hari ni** 👕 | Daily | Occasion (lepak, kerja, date, gym, Jumaat) → Top → Bottom → Shoes → Layer (often None) → Accessory (cap, watch, bag; often None) → Color mood | Top, Bottom and Layer follow Occasion. Weather (panas, hujan) blocks layers in hot weather. Suits streetwear. |
| 2 | **Weekend plan KV** 🗺️ | Daily | Budget (RM0 / under RM30 / under RM100) → Vibe (chill, active, makan, explore) → Area (KL, PJ, Shah Alam, Cyberjaya, Putrajaya) → Activity → Time (pagi, petang, malam) | Activity follows Vibe and Budget. Real places are labeled by area, so picks stay nearby. |
| 3 | **Anime OC Generator** 🎌 | Fun | Archetype → Power system → Power → Weapon → Role in party → Personality 1–2 (grouped) → Look (hair, eye, outfit) → Flaw → Rival type | Same idea as Game Idea Generator. Power follows Power system. Both Personality slots show as one row. |
| 4 | **Design drill** 🎨 | Design | Mode (UI brief, Style drill, Drawing) → App type or Subject → User or Mood → Screen or Scene → Style → Palette → Font pair → Constraint (often None) | Mode picks which categories make sense: a UI brief rolls a screen, a drawing rolls a scene. Good for daily portfolio practice. |
| 5 | **Workout rumah** 💪 | Health | Focus (full body, upper, lower, core, cardio) → Exercise 1–4 (grouped) → Sets × reps → Rest → Difficulty (beginner weighted) | Exercises follow Focus. Beginner levels come up most often. Bodyweight only. |
| 6 | **Main game apa** 🎮 | Fun | Platform (PC, Mobile) → Game (your titles) → Mode → Session length → Challenge (often None) | Game follows Platform, and Mode follows Game. **Needs your game titles.** |
| 7 | **Nuzlocke & challenge run** 🔥 | Fun | Game (Pokémon, Palworld) → Rule set → Starter limit → Type restriction → Extra twist 1–2 (grouped) | Builds on your Pokémon and Pal lists. |
| 8 | **Lepak geng** 🧃 | Social | Mode (Offline, Online) → Activity (mamak, futsal, karaoke, drive / game together) → Place or Game → Time → Who pays or drives (optional) | Online mode rolls a shared game and a game mode. Offline mode rolls a Klang Valley spot. |
| 9 | **Buat kerja dulu** ✅ | Productivity | Area (Rumah, Errand, Belajar) → Task → Timer (15/25/45 min) → Reward after | Task follows Area. Rolls a timer and a reward to beat procrastination. |

## Quick wins (simple lists, if wanted)
- **Anime nak tengok**: your backlog, labeled by genre and length.
- **Kopi / air apa**: a drink order.

## Open items before building
- Game titles for #6 (PC and mobile).
- Which ideas to build, and in what order.
- Branch: roy only (as with Makan KLIA2) unless told otherwise.

## Build pattern (when approved)
- Add a constant per list plus a `xxxMulti()` factory, like `GAME_IDEA` and `gameIdeaMulti()` in `index.html`.
- Seed each list once in `load()` with a `d.seededXxx` flag, like the Makan KLIA2 seeding. Insert it at the right place and add it to `ORDER_ALL`.

## Verification (when built)
- Use Playwright on iPhone 14: open each list, reroll 25 times, and confirm:
  - follow and fit rules hold
  - grouped slots show as one row
  - there are no page errors
- Test a fresh install and an existing save.
- Push to `roy`, then check the GitHub Pages deploy.
