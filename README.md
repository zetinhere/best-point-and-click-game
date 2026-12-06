# best-point-and-click-game

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/zetinhere/best-point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/zetinhere/best-point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Last Light** — a point-and-click adventure. Wren Halloway, young keeper of Gull's Rest Light, must light the great lamp before dawn. The ghost of Old Bram remembers everything you do, the gull stole the key, the crank is rusted stiff, and the sea is waiting for its light.

Click to walk. Click a glowing thing to use it. Talk to Bram — he remembers. Use the right object on the right spot: a key for a door, oil for a crank, a match for a lamp. Finish in as few moves as you can and earn up to three stars.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: the game is plain static files under `game/`, every pixel painted in code, every sound synthesised with WebAudio.

## How it plays

- **Two scenes:** the cliff outside the lighthouse at dusk, and the lamp room within.
- **Six hotspots outside, seven inside**, each glowing so it reads as usable; hover to see its name, double-click to skip the walk.
- **An NPC with a memory:** Bram's lines change as you find the key, open the door, oil the crank and light the lamp.
- **Story puzzles, not brute force:** each step follows from a clue — the notice board, Bram's hints, the logbook — and wrong uses get a story answer, not silence.
- **Keyboard play:** Tab cycles hotspots, Enter uses one, 1–4 pick inventory items, M mutes, Esc closes dialogue.
- **Screenshots:** `screenshots/` holds four real renders of the game (`?shot=cover|door|room|win` stages each one deterministically).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` — the page; `game/src/` holds one file per job: `config.js` (scenes, hotspots, dialogue), `world.js` (rules), `render.js` (painting), `input.js` (mouse and keyboard), `dialogue.js` (typewriter lines), `audio.js` (synthesised sound), `shots.js` (screenshot scenes), `random.js` (seeded chance), `main.js` (boot and frame loop).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a tiny static server for local play.

---

<sub>Entered on [make.fun](https://make.fun/?ref=jc69fpy6&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
