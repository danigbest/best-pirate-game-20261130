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
  cannonballs decrease 60 -> 55 after one broadside, timer advances.
- `MAKEFUN_OUTPUT_DIR` runs of main.ts (Node 24.22.1): both exit 0;
  outputs byte-identical (`diff -r` IDENTICAL; dossier.json sha256
  bb5b8a53e7bb26a9fe84baafea44d996d22a7c627743ed16d881ea82f1445344 on both
  runs). dossier.json 336,714 bytes, keys cover/images/schema/text.
- Gate checks: game/ = 9 files, 50,048 bytes (cap 993 files / 48 MiB);
  index.html 917 bytes; screenshots 4x JPEG 1280x480, 48,927–56,648 bytes
  each (cap 256 KiB, 1280x480); dossier 336,714 bytes (cap 1.5 MiB).
- Screenshots visually checked: start (title + ship + enemy + arc),
  play (broadside arc + balls in flight + sinking enemy), trade (Port
  Haven + cargo sale), end (game over + stats). All show the crew/cargo
  panel and the charted sea.
- GitHub commit (text files): a6f67cba508eb2c36b60e3ff7b0f2acee010e302
  (branch main). All 17 text files verified present via the GitHub API
  with matching sizes.
- STILL NEEDED before submit: the 4 screenshots are BINARY and cannot
  go through push-files — they must be uploaded to screenshots/ in the
  repo via the browser. The submit commit will therefore differ from the
  text-only commit above; use the final commit SHA after the upload.

## Submissions

- (to be filled by the parent agent at submit time — submission id,
  validity verdict, dev score. Claim codes are NEVER stored here.)
