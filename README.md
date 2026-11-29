# Upfall

A two-island voxel sandbox where **gravity is a resource you flip**. Built in a recorded Freebuff session for make.fun's “Make Minecraft (with a twist!)” bounty.

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/getontesting/upfall/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/getontesting/upfall/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

Bounty: [Make Minecraft (with a twist!)](https://make.fun/bounty/make-minecraft-01) · Site: [make.fun](https://make.fun)

## Play

The game is static files under `game/` with no build step. Either open `game/index.html` in desktop Chrome, or serve it:

```bash
node serve.ts      # http://localhost:8080
```

## Controls

A/D move · W jump · S dig · left click mine · right click place · **V flip gravity (costs 3 mass)** · Enter start · R restart.

## How it plays

You dig and build across two islands, one above your head and one below, joined by a rock column. Mining refunds 1 mass and placing costs 1, so the flip is a real budget: several of the 12 spark cores can only be reached with gravity inverted, hanging on the upper island's underside. Loose blocks fall the way gravity currently pulls. Landing hard while gravity is normal costs `max(0, drop − 7) × 9` HP from 100.

## Hand-in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/dossier.json` is the entry's dossier: screenshots and source text, built by `vendor/makefun-game.ts`.
