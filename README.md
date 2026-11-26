[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/inifikry/golden-hour-island-run-makefun/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/inifikry/golden-hour-island-run-makefun/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
# Golden Hour Island Run

A 3D flight game over a tropical island at golden hour. Fly a red-orange bush plane in chase or cockpit view, thread eight named golden rings, drop cargo on marked beaches, and bring her home onto the beach runway before the sun sets. Built with Three.js (vendored), everything procedural, no network requests, runs fully offline in desktop Chrome.

## How to play

Open `game/index.html` in a browser, or run `node serve.ts` and visit http://localhost:8080.

- Arrows / WASD — pitch and roll
- Shift — throttle up, Ctrl — throttle down, Space — brake
- C — chase / cockpit camera, P — pause, R — restart, M — mute, X — drop cargo
- 1 / 2 / 3 — pick a mission, Enter — start

## Missions

1. **Ring Run** — thread all eight golden gates in order (Sunset Gate, Cliff Arch, Palm Bend, Twin Peaks, Coral Pass, Ember Gap, Harbour Light, Homecoming Ring), +250 per gate.
2. **Island Courier** — drop cargo low and slow onto Turtle Beach, Palm Cove and Lantern Bay, +400 per drop.
3. **Sunset Landing** — land on the beach runway; scored on staying on the strip, gentle touchdown, level wings and speed. PAPI lights show the glide path.

Fuel and damage turn every sortie into a decision: run out of fuel or push the airframe too hard and the flight is over.

## Screenshots

Four scripted shots in `screenshots/` (`?shot=cover|cockpit|action|landing`), rendered from the game's own code: chase view with the Sunset Gate ahead, cockpit view with lit instruments, the plane clearing Twin Peaks, and final approach to the runway.
