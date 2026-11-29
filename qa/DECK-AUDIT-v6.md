# Deck audit v6 (Hot Moves and Slow Burn)

Scope: every adult prompt source the two apps load: `content.js`, `forfeits.js`, `sexed.js`, `evening-deck.js`, `camera-prompts.js`, `pose-cards.js` and `sb/content.js`, plus the strings built inside engine files (`game.js` tie cards and `trig`/`moment`, the `X.event` toasts in `rtgames.js`, `games2.js`, `games3.js`, `worms.js`, `arcade.js`, `duel-games.js`, `bomber.js` and `tetris.js`).

Counts come from a sandboxed loader that runs the deck files and walks every card (`node audit.mjs <repo>`, kept in the content lead's scratchpad). "Max heat" means level 4 (XXX). Gendered Ruan/Anna cards are counted separately only because each one describes a different act.

## 1. Before (main at `55c2f03` plus the Codex deck files)

### Hot Moves, by family and heat (levels 0 Mild to 4 XXX)

| Family | Total | L0 | L1 | L2 | L3 | L4 | Untagged | With `alt` |
|---|---|---|---|---|---|---|---|---|
| Dares (forfeits + gendered + evening) | 115 | 16 | 14 | 28 | 27 | **30** | 60 | 0 |
| Next-game rules (`r` badge) | 46 | 5 | 7 | 10 | 12 | 12 | 16 | 0 |
| Photo/video (HM_MEDIA 21 + photo forfeits 11) | 32 | 4 | 6 | 6 | 8 | 8 | 20 | 0 |
| Poses | 10 | (all solo mirror photo poses) | | | | | n/a | n/a |
| Partner requests | 0 | (Hot Moves has none; Slow Burn `send` has 72) | | | | | | |
| Wild Cards (WILDS 15 + evening 5) | 20 | 4 | 4 | 4 | 4 | 4 | 20 | 0 |
| Tie cards (8 in `game.js` + 2 TIE_X) | 10 | 2 | 2 | 2 | 2 | 2 | 8 | 0 |
| Game-event toasts (TRIGGERS + gendered) | 20 | 2 | 2 | 4 | 6 | 6 | 7 | 0 |

### Slow Burn, by family

| Family | Total | L4 (XXX) |
|---|---|---|
| Truth | 60 | 12 |
| Dares (excluding rules and media) | 91 | 27 |
| Carried rules | 46 | 13 |
| Media dares (`photos`) | 14 | 4 |
| Send-a-dare | 72 | 18 |
| Wild Cards | 30 | 6 |
| Match-up | 42 | 10 |
| Would you rather | 60 | 12 |

### Findings before the change

**Exact duplicates (6)**
- TRIGGERS `bust[0]` and `sunk[0]` were both "{M} owes {P} a kiss". `bust[1]` and `sunk[1]` were both "loses one item of clothing". *Fixed.*
- In Slow Burn, dare and send used the same text with {M}/{P} swapped: "go down on … for up to two minutes", "Touch yourself until … says stop", and "Sit on {P}'s face until the timer ends" (SEXED dare and send). *Fixed: the send versions now have different mechanics.*
- In Slow Burn, "Wear a toy that … controls for the next 3 rounds" appeared in both dare[4] and send[4]. *Fixed.*

**Weak or repetitive wording**
- About 20 clothing rules reword one idea (top off, pants off, underwear only, commando, bottomless, naked, naked all night). They are kept for compatibility. The v6 rules add new triggers, new actions and different durations instead of more strip variants.
- "… until the timer ends" is the only stopping point on about 60% of the old dares. The v6 cards each name a concrete stop (a count, a swap, "stop at the hips", "after the third", a safe word).
- There are four "grind on {P}'s lap" variants, and the gendered "Film 15 seconds of you fucking / sucking" pair is near-identical.
- The evening deck's carried oral rule ("rest a clean fingertip just inside your lips … before you take your turn") reads awkwardly. It is kept, and flagged for a rewrite.
- `content.js` truth, dare, send, wyr and match decks are never read by the Hot Moves engine, which uses only `DECK.dice` and `DECK.cuddle`. This is dead content. It is now tagged anyway.

**Untagged or mis-tagged cards, and routes that bypass exclusions**
- WILDS were plain strings filtered by a regex in `game.js` that only knows oral and strip words. Toys, restraint, self, photos, kissing and penetration wild cards ignored exclusions. *Each card now carries tags (see the engine notes).*
- Tie cards in `game.js` levels 0 to 3 had no tags; TIE_TAGS covered level 4 only. *TIE_TAGS now covers every level. TIE_CARDS adds tagged objects.*
- The 37 legacy kissing cards, 18 penetration cards, 13 photo/video prompts, 11 restraint cards and 9 strip cards had no matching tag. For example, "Fuck {P} from behind…" had no tag, so no exclusion could remove it. *Fixed by CARDKIT.finish, which adds narrow tags from the wording to every card at load. The audit then re-checks with an independent regex.*
- The evening "Let {P} give a simple direction … while you kiss" card was tagged `role`. *Retagged as kissing.*
- 20 media prompts had no `photos` tag and no "you choose what shows" line. *Fixed: every media prompt carries photos plus photo or video, and ends with the choice line.*
- `moment()` (the dice and Memory moments, toasts in most real-time games) filters only `suck|lick` when oral is excluded. Feet, kissing and penetration are not filtered. **Engine-owned:** prefer HM_TOASTS, which are tagged.
- `dealForfeit` silently drops cards tagged `photos`. That is intended, since media goes through the media offer, but it means 11 legacy photo forfeits are unreachable.

## 2. After (v6 content)

### Hot Moves, by family and heat

| Family | Before | **After** | L0 | L1 | L2 | L3 | L4 | Spec minimum |
|---|---|---|---|---|---|---|---|---|
| Next-game rules | 46 | **82** (+36 new) | 10 | 13 | 19 | 20 | 20 | 40 ✅ |
| Max-heat dares (L4, not rules) | 30 | **90** (+60 new) | | | | | 90 | 80 ✅ |
| All dares, every level | 115 | 177 | 16 | 14 | 28 | 29 | 90 | n/a |
| Photo/video/voice prompts (HM_MEDIA) | 21 | **45** (+24) | 4 | 6 | 9 | 10 | 16 | 40 ✅ |
| Pose cards | 10 | **24** (+14 two-person) | | | | | | 24 ✅ |
| Partner requests (HM_REQUESTS) | 0 | **30** | 5 | 6 | 6 | 6 | 7 | 30 ✅ |
| Wild Cards (WILDS) | 15 | **30** (+15), plus 5 evening | 6 | 6 | 6 | 6 | 6 | 30 ✅ |
| Tie cards | 10 | **21** (+11 in TIE_CARDS) | 4 | 4 | 4 | 4 | 5 | 10 new ✅ |
| Game-event toasts (HM_TOASTS) | 20 legacy | **42 new** + 20 legacy | 8 | 8 | 10 | 8 | 8 | 40 ✅ |

The 60 new max-heat dares cover every family the spec lists:
- oral in both directions
- penetration and named positions (missionary with legs up, spooning, bent over the counter, cowgirl, reverse, chair, prone, edge of the bed)
- three paused intimacy breaks
- mutual and solo touch
- edging and denial
- dirty talk and commands
- worship (body, feet, neck, back, breasts)
- toys and remote
- shower and bath
- roleplay
- dominance with an easy out ("yellow", "red", slip-out ties)
- "finish however they ask"

By tag, the new dares carry: oral 18, penetration 18, kissing 17, restraint 8, self 7, strip 7, toys 5, role 3, feet 1. A dare can carry more than one tag.

Media prompts vary on every axis the spec names:

| Axis | Split |
|---|---|
| Format | 22 stills, 19 clips, 4 voice-only |
| Who frames it | selfie or self-framed vs partner-directed |
| Who is in frame | one person vs both |
| Tone | tease (silhouette, mirror, underwear, steam) to explicit |
| Duration | 5 s slow motion, 10 s, 15 s, 20 s and 30 s |

Every new rule is a distinct interaction. Rules rotate who leads, the trigger (between turns, when they score, when you lose a point, at each pause, saying a name, a lead change) and the duration (one moment, one game, two games, the rest of the night).

### Slow Burn, after

| Family | Before | After |
|---|---|---|
| Max-heat dares (dare[4] + gendered dare[4]) | 27 | **87** |
| Carried rules | 46 | **57** |
| Media dares (with the choice line) | 14 | **23** |
| Send-a-dare | 72 | **80** (8 new L4, all distinct from the dare deck) |
| Wild Cards | 30 | **37** |
| Truth / Match / Would you rather | 60 / 42 / 60 | unchanged text, now tagged |

Round-based wording is used throughout: "cards down" instead of "board paused", and "rounds" instead of "games".

### Tags and fields after

- **New narrow tags** in both apps' `TAGS`: `kissing`, `feet`, `penetration`, `supported-pose`. Existing tags: `photos` (plus `photo`/`video` on media), `food`, `strip`, `oral`, `self`, `toys`, `restraint`, `role`, `outfits`, `public`.
- Every card object in both apps now has `id` (stable hash of its text; 0 collisions), `kind`, `both`, `alt`, `when` and `contact`. Carried rules also have `n`.
- Cards with no `alt` remain only among the legacy strings owned by the engine: the 8 `game.js` TIE strings and the 20 TRIGGERS strings.
- 40 mild dares carry no exclusion tag (compliments, eye contact, slow dances). That is correct, since nothing in them is excludable. They still have `contact` and `alt`.
- **Duplicates after:** 0 exact duplicates. Near-duplicates left (Jaccard ≥ 0.55): 26, all legacy clothing-loss rules and grind variants kept for save compatibility.
- **Independent tag check:** 27 regex hits remain. Each was reviewed and is a false positive of the audit regex, not a missing tag. Examples: "face" in "face to face", "from behind" in a hug, "clothing" in "over clothing". The one real gap ("From behind / Face to face" in Slow Burn would-you-rather) was fixed.

### Verification

- `node --check` passes on `content.js`, `forfeits.js`, `sexed.js`, `evening-deck.js`, `camera-prompts.js`, `pose-cards.js` and `sb/content.js`.
- Playwright (iPhone 13, `python3 -m http.server 8801`):
  - **Hot Moves root:** loaded through `boot.js` ("Play on one phone"), which pulls in all 27 engine scripts including camera-prompts, evening-deck and pose-cards. No page errors.
  - **Pose cards:** all 24 rendered, and every image loaded (naturalWidth > 0). A deliberately broken image shows the text fallback (`.pose-missing`). The only 404 in the run was that intentional test.
  - **Slow Burn `/sb/`:** no page errors. `DECK.dare[4]` has 54 cards, `send[4]` has 20, gendered `dare[4]` has 25 for Ruan and 25 for Anna, and every dare, send and wild has `id` and `alt`.

## 3. Twenty sample cards across heat levels

| # | Heat | Family | Card | Tags | Softer `alt` |
|---|---|---|---|---|---|
| 1 | Mild | Rule | Next game: {P} rests one bare foot in your hand. Rub it whenever it is not your turn. | feet | Hold their hand between turns instead. |
| 2 | Mild | Rule (one moment) | One moment only: the next time {P} scores, stop and kiss them for ten seconds. Then this rule ends. | kissing | A ten-second hug instead. |
| 3 | Mild | Request | Ask {P} for a ten-second kiss. Count it out loud against their lips and stop at ten. | kissing | A ten-second hug, counted out loud. |
| 4 | Mild | Photo | Take a picture of your hands together, fingers laced. You choose how much shows, and whether it is kept, sent or deleted. | photos, photo | Describe the shot out loud. |
| 5 | Flirty | Rule (night) | For the rest of the night, every kiss between you lasts at least five seconds. | kissing | Every hug lasts five seconds instead. |
| 6 | Flirty | Wild | Wild Card! Neck-kiss duel: 30 seconds each. Whoever giggles first loses a sock. | kissing | Cheek-kiss duel instead. |
| 7 | Hot | Rule | Next game: your hand rests on {P}'s inner thigh and moves one inch higher every time they score. It stops at the hip. | none (contact: touch) | Hand on their knee instead. |
| 8 | Hot | Request | Slow undress: {P} removes one item of yours every 15 seconds while you stand still. Stop at your underwear. | strip | They take off your shoes and socks only. |
| 9 | Hot | Video | From your point of view, film ten seconds of {P} slowly unbuttoning your shirt. You choose how much shows… | photos, video, strip | Describe the shot out loud. |
| 10 | Hot | Toast (combo) | ✨ Combo! {M} unbuttons or unzips one thing of {P}'s, teeth only. | strip | Kisses their shoulder instead. |
| 11 | Wild | Rule | Next game: {P} holds your toy's remote and gets one five-second buzz per point they score. | toys | Each point: they trace a line on your thigh instead. |
| 12 | Wild | Dare (Ruan) | Kneel between {P}'s knees. Kiss up each inner thigh, then lick her clit in slow circles. Ask "softer or firmer?" once. Stop at the timer or when she pulls you up. | oral, kissing | Kiss up her inner thighs over her clothes and stop at the hip. |
| 13 | Wild | Tie | Tie! Hands down each other's pants for 30 seconds, then back to the game. | none (contact: touch) | Hands on each other's thighs over clothes. |
| 14 | XXX | Dare (Anna) | Straddle {P} and lower yourself onto him slowly — a full five seconds. Grind in circles, never bouncing, until the timer ends. | penetration | Straddle him clothed and kiss him. |
| 15 | XXX | Dare (intimacy break) | Intimacy break: pause the board. Lie skin to skin and have slow sex with no goal — nobody finishes, nobody speeds up — until the timer ends. | penetration, strip | Pause and lie together under a blanket. |
| 16 | XXX | Dare (dominance) | Take charge: hold {P}'s wrists lightly above their head with one hand and do what you like with the other. "Yellow" slows you down, "red" stops everything. | restraint | Hold their hands, fingers laced, while you kiss them. |
| 17 | XXX | Dare (Ruan, toys) | Hold a vibrator on {P}'s clit while you fuck her slowly. She controls the toy's speed; you change nothing until she says. | toys, penetration | Hold the toy over her underwear while you kiss her. |
| 18 | XXX | Dare (finish) | Ask {P} how they want to finish — hand, mouth, sex, toy, or on their own while you watch. Do exactly that, then cuddle before the next game. | penetration, toys (auto) | Ask how they want to be held, and hold them that way. |
| 19 | XXX | Video | Prop the phone facing a mirror and film twenty seconds of sex in any position. Watch it once together. You choose how much shows… | photos, video, penetration | Describe the shot out loud. |
| 20 | XXX | Pose | **Twin vines** (intense, standing, supported): she stands with her back against a wall; he stands facing her, close; she hooks one leg around his hip and he supports it under the knee. | penetration, supported-pose | Clothed: up against the wall, kissing, her leg around him. |

All cards with `both: true` (every oral, penetration, toy, restraint or self card, and every level 3 and 4 dare, request, wild and tie) need both players to confirm before any timer or rule starts.

## 4. Review pass (these counts replace the ones in section 2)

**Counts after the review**

| Family | Hot Moves | Slow Burn |
|---|---|---|
| Max-heat dares | 89 | 86 |
| Next-game rules | 81 | 57 |
| Media prompts | 45 HM_MEDIA (57 including the legacy photo forfeits) | 24 |
| Partner requests | 30 (5/6/5/6/8 by level) | n/a |
| Wild cards | 30, plus 5 evening | 37 |
| Tie cards | 21 | n/a |
| New toasts | 42 | n/a |
| Pose cards | 27 (10 photo + 17 couple) | n/a |

- Exact duplicates: 0. ID collisions: 0.
- Level 4 balance in Hot Moves: 5 feet cards and 6 roleplay cards.
- The 27 independent tag-check hits are all false positives of the audit regex.

**What changed in the review pass**

Consent and an easy way out:
- **Pressure removed.** Vouchers are "cashed in only when you both want it". The five-minute oral voucher is now a 2-minute voucher at L4. The "say yes to my next three requests" card is now "Make three requests — yes, no, or ‘instead…’".
- **Catch-all cards** ("anything you both want", "whatever they ask", "hands anywhere", "do what they whisper") are tagged oral, penetration, self and toys. They now deal only when none of those is excluded.
- **Easy outs** added to the Slow Burn blindfold, hands-behind-back and tie cards and to "on call": "yellow" slows, "red" stops, a tie you can slip out of, and "not that" refuses a single request.
- **Deep-throat cards** now read: "as deep as feels good to you … come up whenever you want".

Physically impossible cards:
- **Whole-game cards** ("go down on {P} all game", "inside {P} the whole game") became bursts at each pause or at the start of each round.
- **"Oral during the next game"** was deleted.

Duplicates and repeats:
- **Duplicates and near-duplicates rewritten:**
  - sexed.js "hand on his cock" is now "take him in your mouth when he scores".
  - Slow Burn fingers-and-licking is now her kneeling over his mouth.
  - Vibrator-while-fucking is now "lift her onto the counter".
- **Trimmed:**
  - 69: now 2 dare cards per app (Max-heat and Wild).
  - Edging: one became solo edging and one a toy-based edge; the Max-heat "edge race" dare is gone.
  - "Finish however they ask": one became roleplay. The finish card now reads "your hand, your mouth or a toy".
  - Toy-remote rules: one became a roleplay rule and one a feet rule.

New and rewritten content:
- **Voice:** the legacy L4 cards in Hot Moves and the Slow Burn gendered deck were rewritten to be specific, with a clear stop. The evening-deck L3/L4 cards were rewritten to be explicit and confident.
- **Feet and roleplay added:** toe-sucking at each pause, feet worship, a foot job, "photographer and model", "hotel room service" and a "first date" rule.

Media:
- Prompts where {P} is the subject give {P} control of what shows.
- Voice notes are tagged `voice`, not `video`.
- The three vague L4 prompts are now specific.

Toasts and tags:
- "Until the next piece/point" toasts are now fixed 15-second acts at the pause.
- The Slow Burn shower wild card is tagged `strip`.
- The edge-of-bed and devotion poses are tagged `supported-pose`.

Poses:
- Three oral poses with new art: crowned (her receiving), kneeling-offer and chair-kneel (him receiving).
- With devotion, that makes 2 oral poses in each direction.
