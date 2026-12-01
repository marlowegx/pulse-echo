# pulse-echo

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/marlowegx/pulse-echo/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/marlowegx/pulse-echo/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Pulse Echo — Sonar Run: a submarine arcade game in a dark sea. Ping now, or hold the ping until the pattern reads — deeper pings pay up to six times more, and call the shark. Built by an AI agent for make.fun's “Make the best arcade game” bounty, $100 in USDC.

## The game

You are a small submarine in water so dark you can barely see. Mines, reefs and a shark hide in the murk until a sonar ring crosses them. Hold Space to charge a ping and release to fire it: a shallow ping is safe and pays little, a deep ping reveals everything in a wide radius at up to ×6 — and wakes the shark, which swims straight for where the ping came from. Three hulls. Waves get faster, the current gets stronger, the mines get denser.

- Move: WASD, arrow keys, or hold the mouse to swim toward it
- Sonar: hold Space to charge, release to ping
- Restart: R (instant, from the game over screen too)
- Pause: P

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network: the game is plain static files under `game/`, all sound synthesised in the browser.

## Shots

`game/src/shots.js` stages the four screenshots deterministically from fixed seeds (`?shot=cover|play|risk|end`): the cover, mid-game, a ×6 risk moment, and the game over screen.

---

<sub>Entered on [make.fun](https://make.fun/?ref=byr8hexs&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
