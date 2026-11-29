# Couple Games v6 · baseline and reconciliation record

Recorded 29 Nov 2026 by the engineering lead, before any v6 edit, in a fresh clone of `Ruan05/sb-night`.

## Production

| Item | Value |
|---|---|
| Remote `main` HEAD | `55c2f035437bf56422ad59cd708e973deee7e585` (OpenCode 15-game wave) |
| Live Pages build | `55c2f03…` · status `built` · 2026-11-29T17:52:39Z (`gh api repos/Ruan05/sb-night/pages/builds/latest`) |
| Codex v5.1 | `5bed2f6` (in history) |

## What the index loads

| | Codex `5bed2f6` | Live `55c2f03` |
|---|---|---|
| Landing CSS | `style.css?v=5`, `night.css?v=5.1`, `pose-cards.css?v=3` | `style.css?v=4.1` only |
| Landing JS | `boot.js?v=5.1` (engines lazy-load on the first tap) | PeerJS + 19 engine scripts eagerly, no `boot.js` |
| Engines | content, forfeits, sexed, rtgames, games2, games3, worms, arcade, camera-prompts, **evening-deck, pose-cards**, table-games, **sports, word-bank, word-cards, micro-arena**, net, game | content, forfeits, sexed, rtgames, games2, games3, worms, arcade, camera-prompts, table-games, duel-games, bomber, tetris, match3, pac, arcade2, words, net, game |
| Slow Burn | `content`, `../evening-deck`, `../camera-prompts`, `net`, `game` | `content`, `net`, `game` |

OpenCode's wave was built on a pre-v5.1 base: its `game.js`, `games2/3.js`, `rtgames.js`, `table-games.js`, `net.js`, `sb/*`, `forfeits.js`, `camera-prompts.js` and `sb/content.js` diffs against `5bed2f6` are reverts of Codex work (heat and media selectors back, points bank, race HUD, playlists, practice/rematch, no-stakes, mute, clear-session, dart flick, golf sync and milestones gone) plus the registration of its new modules.

## Runtime registry (Playwright, Chromium, solo start)

| | Codex | Live |
|---|---|---|
| Game ids | 35 | 42 |
| Duplicate registrations | none | none at runtime, **but only because Codex modules were not loaded**: loading both collides on `tank` (micro-arena vs bomber) |
| Registration | `Object.assign` (last script wins) | `Object.assign` (last script wins) |

Live-only ids: arch, bowl, e8, gaunt, bomb, tank, tet, match, pac, cross, jump, hoops, fruit, whunt, wordle. Codex-only ids: archery, basket, bowling, cards, words, slice, tank (micro), relay.

## Saved-state schema (`hm-solo` / `hm-state`)

- Codex: `{v, phase, lvl, cap, chooser, gameId, g, result, forfeit, players:{h,g:{name, ready, nos, wins, points, sex, mercy}}, timer, paused, pausedLeft, stakes, noStakes, playlist, guestTok, played, used, notice, cuddled, history, rules}`.
- Live: same minus `noStakes`, `playlist`, `points`; players carry `ceil` and `media` (per-player ceiling and camera opt-in).
- `used` = card-index lists per deck key (breaks when a deck is edited). Rules had no ids.

## v6 result (this working copy)

- Engines: Codex entry points restored (`index.html` → `boot.js` lazy loading) plus all OpenCode modules and the new shared `cards-engine.js`.
- Catalog: **45 unique ids**. `register()` rejects a second id with `console.warn` and records it in `__hm.DUPES`.

| Family | Default | Other build | Decision |
|---|---|---|---|
| Archery | `arch` (OpenCode: drag, wind, rings) | `archery` (Codex sliders) | retired, alias `archery → arch` |
| Bowling | `bowl` (swipe and spin) | `bowling` (slider aim) | variant "Slider aim" |
| Hoops | `hoops` (live flick race) | `basket` (turn-based shots) | variant "Turn-based shots" |
| Fruit | `fruit` (OpenCode volley) | `slice` (Codex lanes) | retired, alias `slice → fruit` |
| Tank | `tank` (Tank Push, shells and knockback) | micro-arena `tank` (ring thrust) | retired (never registered), id kept by bomber |
| Cards | `e8` (Crazy Eights) | `cards` (Switch Eight) | retired, alias `cards → e8` |
| Relay | `gaunt` (turn-based gauntlet) | `relay` (five live micro-duels) | variant "Live relay" |
| Words | `whunt` (Word Hunt); `wordle` separate | `words` (Afterword, same board race) | retired, alias `words → whunt` |

- Save migration (`migrateSave`, schema 6): `ceil`/`media` dropped (always Max, media on), `photos/photo/video` removed from exclusions, food kept as saved, `gameId`/`history` aliased, rules get stable ids, `used` replaced by card-id shuffle bags `bags`.
- Where known-good behaviour lives: points bank, playlists, practice/rematch, no-stakes, mute, clear-session, pose flow → `game.js` (from `5bed2f6`); 3-second whole-point race HUD → `games3.js` (`5bed2f6`); dart flick, golf sync, milestones → `table-games.js` (`5bed2f6`); Slow Burn earned-point heat and alternating camera rounds → `sb/game.js` (`5bed2f6`); new games → OpenCode modules (`55c2f03`).
