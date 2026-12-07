# Backstreet Strikers

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Leoyen1/makefun-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Leoyen1/makefun-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A 5-a-side street football match on a fenced yard pitch: the **Alley Cats**
take on the **Dockside Blues** for 90 minutes on the clock (two real
minutes). Pass your way up the pitch — a shaped move beats chasing the ball
— sprint only when it matters, because stamina runs out, and shoot when the
keeper is beaten. First to 5 goals wins early; otherwise it ends at full
time with a result screen.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

- **WASD / arrows** — run (the ringed player is yours)
- **Shift** — sprint (drains stamina; gassed players can only jog)
- **Space / J** — pass to the best-placed teammate ahead
- **K or click** — shoot at goal (or toward the mouse to aim wide)
- **Click a teammate** — pass straight to them
- **Enter** — kick off / play again

## What is in the game

- A marked pitch with penalty boxes, a centre circle and two goals with nets
- Two teams in readable kits, a ball that lifts on a shot and leaves a trail
  at speed, and a crowd that jumps and cheers when the ball crosses the line
- Passing, pressing, shooting and stamina that reward building a move
- A scoreboard and a match clock on screen at all times; the match ends at
  full time or first to 5 goals
- Synthesized sound only (Web Audio): crowd murmur, kicks, whistles, a goal
  cheer — no audio files, no network requests

## Layout

- `game/index.html` — the page
- `game/src/config.js` — all tuning: pitch, teams, speeds, stamina
- `game/src/random.js` — the seeded RNG
- `game/src/world.js` — the match: pitch, teams, ball physics, AI, stamina
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — the canvas: pitch, players, ball, scoreboard, clock
- `game/src/ui.js` — title screen, result screen, goal line
- `game/src/audio.js` — synthesized sound
- `game/src/shots.js` — staged screenshot scenes (`?shot=...&seed=1`)
- `game/src/main.js` — the loop and state machine
- `main.ts` — hands the game in (Node 22, stdlib only)
- `serve.ts` — serves `game/` locally for play-testing

An entry for make.fun's [best soccer game](https://make.fun/c/best-soccer-game-20261207-1600)
competition (`best-soccer-game-20261207-1600`).
