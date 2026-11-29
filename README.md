# Couple Games

Includes Hot Moves and Slow Burn, with 45 browser games in Hot Moves. Commercial game packages are outside this archive. The arcade cover and 27 faceless pose illustrations were generated for the candidate and optimized for mobile transfer. The pose illustrations follow the other Codex chat’s redrawn art. The original photo references are outside the app and archive.

## Open locally

Run the following from the repository or the extracted release directory.

```sh
python3 -m http.server 8788 --bind 127.0.0.1
```

Open [Hot Moves](http://127.0.0.1:8788/) or [Slow Burn](http://127.0.0.1:8788/sb/). Add `?theme=print` to compare the alternate treatment. One-phone mode is available immediately. A two-phone session uses browser WebRTC and an external signaling service. For a physical check, serve the preview over HTTPS from a network address that both phones can reach.

## Play for optional stakes

New nights start at Mild. Heat rises one tier between rounds when both players approve an earned milestone. Hot Moves earns four heat points per completed stakes match, with unlocks at 4, 8, 16 and 24. Once the winner’s forfeit is resolved, either player can open a heat vote from the game menu. Double or Nothing costs the losing player four prize points. If they lose the dice duel, the winner keeps the same forfeit choices with double time. Slow Burn earns one for a completed truth or matching choice and two for other completed challenges, with unlocks at 2, 5, 8 and 12. Saved nights from before the heat ladder begin at Mild and keep their game or session scores. An already-dealt prompt can be finished before the reset. From Flirty onward, each new tier offers a matching house rule before a Hot Moves match or Slow Burn set. Both players must confirm it, and either can skip the rule or end it from the pause menu. Regular forfeit rounds have three shared swaps. Each set of three consecutive Hot Moves wins adds three randomized, heat-labeled choices to the usual four. The winner’s selection opens a choice for the losing player to agree or take one random redraw. Both players approve a replacement. Either player can stop the forfeit from Pause. Either player can skip or cool down at any time. Match points buy gameplay perks. Heat points stay earned. Either player can choose a game-only night. In Hot Moves, game events can offer a bonus after a match. The recipient decides whether to reveal the challenge. Use Make a request to choose a dare, a photo prompt with pose art, or a video prompt. In Slow Burn, Conversation Only removes dares and media. Camera prompts are text, and use your own device outside the apps.

Beer Pong uses three cups and six throws per player by default. Archery uses tap or drag aiming and scores the final arrow double. Tank Push uses steering and a recharging dash in a shrinking ring.

## Run the focused checks

Leave the local server running, then use the `qa` subdirectory.

```sh
npm install
npx playwright install webkit chromium
node candidate-v5.mjs
node candidate-realtime.mjs
node points-v51.mjs
node poses-v51.mjs
BASE=http://127.0.0.1:8788/ node stakes-v61.mjs
```

The public release is served by [GitHub Pages](https://ruan05.github.io/sb-night/hm/). Browser check results and physical-device acceptance are recorded separately.
