# Lantern Abyss

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/bede328/lantern-abyss/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/bede328/lantern-abyss/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder beneath a drowned lighthouse. You are the last
lantern-keeper: dive three acts of branching sea-caves, draft a deck of
light, tide and anchor cards, read every monster's intent, and take the
stolen dawn back from the Leviathan.

## Play

Open `game/index.html` in desktop Chrome — no build step, no network,
no assets to load. Everything (art, sound, logic) is local: inline SVG
creatures, CSS scenery and WebAudio blips.

- **Click a card** (or press **1–5**), then click an enemy for attacks.
  Skills and powers play immediately.
- **3 energy** per turn, **draw 5**. **E** or **Space** ends the turn,
  **Esc** cancels targeting.
- Enemy **intents** sit above each monster: ⚔ damage, 🛡 block,
  ↑ strength buff, ☠ curse.
- **Block** absorbs damage; **Burn** ticks, **Weak** cuts attacks by 25%,
  **Vulnerable** takes 50% more, **Strength** and **Thorns** stack.
- Win fights to draft **1 of 3 cards** (24 unique cards: attacks, skills,
  powers, common/uncommon/rare). Elites and bosses guard **8 relics**.
- The **map** branches through fights, elites, shops (cards, relics,
  soup, card removal), rests (heal or forge/upgrade a card) and events,
  across **3 acts** ending at the Leviathan.
- Runs are **seeded**: the same seed is the same sea. Death ends the run;
  victory restores the dawn.

Deterministic showcase scenes for screenshots live behind URL hashes:
`#shot=combat`, `#shot=map`, `#shot=reward`, `#shot=boss`.

## Layout

- `game/index.html`, `game/style.css`, `game/game.js` — the whole game.
- `screenshots/` — four real browser renders; the first is the cover.
- `main.ts` — copies `game/` + `screenshots/` to the output directory
  (`MAKEFUN_OUTPUT_DIR`, else `/output`) and writes `dossier.json` via
  `buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged).

## License

MIT — see `LICENSE` (`SPDX-License-Identifier: MIT`).
