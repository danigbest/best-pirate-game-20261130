# SUBMIT LOG — BLACKWAKE (best-pirate-game-20261130-1000)

- Bounty: Make the best pirate game — $100 USDC, 50 paid places
- Deadline: 2026-12-01T10:00:00Z (17:00 WIB)
- Account: @deni-saputra-2, wallet 94HBZZawr3DshFHbA3nJ1x8GQbU2ofU145K9dzk7zHiW
- Repo: https://github.com/danigbest/best-pirate-game-20261130
- Kit: best-pirate-game-20261130-1000-kit (downloaded from make.fun, bundle sha256 16963b69f8b02702b5de0604a8b776c04df377e898796acd72016ac5b18e4269)

## Build

- Game written fresh in the build session (started 1 Dec 2026 ~14:13 WIB,
  after the competition opened 30 Nov 10:00 UTC).
- game/ is plain static files: index.html + ES modules, no libraries,
  no network requests. Sound is synthesized WebAudio only.
- Screenshots are real renders of the game's own code at 1280x480,
  via deterministic shots (?shot=start|play|trade|end&seed=7):
  1-start.jpg (title: ship under sail, enemy on the horizon, cannon arc),
  2-play.jpg (broadside with arc + balls in flight, sinking enemy),
  3-trade.jpg (Port Haven: repair + cargo sale, crew/cargo panel),
  4-end.jpg (game over with score and rank).

## Verification (grader-like)

- `node --check` passes on all 8 game modules.
- Headless playtest (patchright + local server): no console errors;
  Enter starts the game, sailing + steering + Space/click broadside work,
  cannonballs decrease, timer advances.
- `MAKEFUN_OUTPUT_DIR` runs of main.ts: (filled in at verification time)

## Submissions

- (to be filled by the parent agent at submit time — submission id,
  validity verdict, dev score. Claim codes are NEVER stored here.)
