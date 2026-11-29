# Couple Games · local candidate

Includes Hot Moves and Slow Burn, with 35 original browser games in Hot Moves. Commercial game packages are outside this archive. The arcade cover and ten faceless pose illustrations were generated for the candidate and optimized for mobile transfer. The pose illustrations follow the other Codex chat’s redrawn art. The original photo references are outside the app and archive.

## Open locally

Extract the archive and run the following from the extracted `Couple-Games-v5` directory.

```sh
python3 -m http.server 8788 --bind 127.0.0.1
```

Open [Hot Moves](http://127.0.0.1:8788/) or [Slow Burn](http://127.0.0.1:8788/sb/). Add `?theme=print` to compare the alternate treatment. One-phone mode is available immediately. A two-phone session uses browser WebRTC and an external signaling service. For a physical check, serve the preview over HTTPS from a network address that both phones can reach.

## Play for optional stakes

Max is the fixed ceiling, and both players can exclude categories privately. Match points buy gameplay perks and mutual heat votes. Either player can choose a game-only night. In Hot Moves, game events can offer a bonus after a match. The recipient decides whether to reveal the challenge. Eligible photo and video challenges appear without a separate setup toggle. In Slow Burn, Conversation Only removes dares and media. Camera prompts are text, and use your own device outside the apps.

## Run the focused checks

Leave the local server running, then use the `qa` subdirectory.

```sh
npm install
npx playwright install webkit chromium
node candidate-v5.mjs
node candidate-realtime.mjs
node points-v51.mjs
node poses-v51.mjs
```

The candidate is a local preview. Release, physical-device timing and Wi-Fi acceptance are separate steps.
