# BLACKWAKE — Corsair of the Charted Sea

An original pirate sailing game for the make.fun bounty
`best-pirate-game-20261130-1000`. Static files, no network, desktop browser.

## How to play

Open `game/index.html` (or run `node serve.ts` and open
http://localhost:8080). Keyboard and mouse.

- **W / S** — raise and lower sail (more sail, more speed, if the wind allows)
- **A / D or ← / →** — steer
- **SPACE or CLICK** — fire a broadside on the side nearest the mouse;
  the dotted gold arc on the water shows the cannon's range and fan
- **P** — pause, **M** — mute, **R** — sail again after the ship is lost

## The game

You are a corsair on a charted sea. The wind is real: running before it
you fly, beating into it you crawl. Sink the named enemy captains who
cross your wake, salvage their floating cargo, and sell it at Port Haven
— the harbour repairs your hull and buys your crates. Mind the rocks:
scraping them costs hull and crew. Your rank rises with your score, from
Deckhand to Legend of the Main.

What the screenshots show, as the bounty asks: a ship under sail on a
charted sea (compass roses, rhumb lines, depth soundings), the crew and
cargo panel, an enemy sail on the horizon, and a cannon arc drawn on the
water.

## Files

- `main.ts` — the kit's hand-in program: copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's vendored library, unchanged
- `game/` — the playable game: `index.html` plus ES modules under `src/`
  (`main.js`, `world.js`, `render.js`, `config.js`, `random.js`,
  `input.js`, `shots.js`, `audio.js`)
- `screenshots/` — four real renders of the game's own code, taken at
  1280×480 with `?shot=start|play|trade|end&seed=7`
- `shots.json` — the four scripted shots and their query strings

## Sound

All sound is synthesized with WebAudio (cannon booms, splashes, coins).
No audio files, no network requests anywhere in the game.
