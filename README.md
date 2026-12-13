# Ember Pact

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/htyo00/ember-pact-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/htyo00/ember-pact-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Ember Pact** — a roguelike deckbuilder. You are a fire mage whose strongest cards
**burn (exhaust) other cards from your own deck**: win fast, or run out of cards.
Cross a branching map through 3 short acts, draft 1 of 3 cards after every victory,
collect relics from elites, rest or forge at campfires, spend gold at the Ashen
Market — and face a boss at the end of each act. A full run takes 10–15 minutes.

Built for the make.fun bounty:
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

## How to play

- **Map:** choose your path — ⚔ battle, ★ elite (drops a relic), ♥ rest, $ shop,
  ? mystery, ♛ boss. Every path leads to the act boss.
- **Battle:** 3 Energy, draw 5 cards each turn. The enemy **Intent** badge shows
  exactly what it will do next turn — block big hits, race small ones.
- **🔥 Burn:** powerful cards exhaust your own cards — discard pile first, then deck,
  then hand. If nothing is left to burn, you take 3 damage instead. Burned cards
  return after the battle, but mid-battle you can run dry.
- **Scorch** deals its stacks as damage each turn, ignoring Block, then drops by 1.
- **Rewards:** pick 1 of 3 cards after each win. Elites and bosses drop relics
  (8 to collect). Rest to heal 30% **or** upgrade a card forever.
- **Keys:** 1–9 play a card · E end turn · M mute · H help. Click/tap works too.
  Your run auto-saves in the browser — refresh anytime and continue.

30 distinct cards (attack / defense / burn / scorch / draw / powers), 10 enemy types
plus 3 bosses, all with visible intent patterns. No external assets: character art is
original inline SVG, sounds are synthesized with WebAudio.

## Run it

Open `game/index.html` in a browser, or serve the folder:

```sh
npx serve game   # or any static file server
```

To build the make.fun submission bundle:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell
- `game/style.css` — ember-lit theme, cards, map, animations
- `game/src/cards.js` — 30 card definitions + 8 relics
- `game/src/enemies.js` — 10 enemies + 3 bosses and their intent patterns
- `game/src/battle.js` — combat rules (energy, draw/discard/reshuffle, Burn, Scorch)
- `game/src/map.js` — branching act map generation
- `game/src/render.js` — screens, card faces, original SVG character art, combat FX
- `game/src/audio.js` — synthesized WebAudio effects + mute
- `game/src/save.js` — localStorage run save (refresh-safe, even mid-battle)
- `game/src/main.js` — run flow, input, and a `window.__ember` debug hook used by
  automated balance simulations (reckless vs careful bots)
- `main.ts` + `vendor/makefun-game.ts` — make.fun kit entry point (vendored unchanged)
