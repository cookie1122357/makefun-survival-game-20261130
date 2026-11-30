# Emberwood — a survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/cookie1122357/makefun-survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/cookie1122357/makefun-survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberwood** is a complete 2D survival game that runs offline in a desktop browser from static files. Gather by day, build by dusk, survive the night.

## The game

You wake in a pine clearing with nothing but your hands. By day you chop pines for wood, crack boulders for stone and pick berry bushes to eat. Before dusk you raise a campfire — its light is the one thing the wolves fear — and a palisade wall around it. At night the wolves come out of the treeline, and you see them first as pairs of eyes in the dark.

- **Day/night cycle** — dawn, day, dusk and night, each changing what is safe. A full day lasts 150 seconds.
- **Health and hunger** — hunger always falls; starving hurts, a full belly heals, and standing by your fire warms you back up.
- **Inventory** — a four-slot hotbar: wood, stone, berries, and the stone axe you craft.
- **Gather → craft → survive** — wood and stone become a campfire, walls and an axe; the axe chops twice as fast and hits wolves harder.
- **Threats** — wolves hunt you at night, circle the firelight, and attack when they get close. Drive them off and they drop berries.
- **Original art and names** — everything is drawn in code on a canvas; no copied assets, no network requests.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Hold left mouse | Gather the nearby pine, rock or bush — or swing at a nearby wolf |
| F | Eat a berry (+28 hunger) |
| B | Open the build menu (1 campfire, 2 wall, 3 stone axe), click the ground to place |
| 1–4 | Select a hotbar slot |
| R | Restart after the run ends |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies: `game/index.html` opens in desktop Chrome and plays with zero network requests. Staged screenshots are deterministic: `?shot=start|day|night|build|over&seed=N`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library. Running it twice writes identical bytes.

## Files

- `game/index.html` — the page, canvas and HUD shell
- `game/src/config.js` — every tuning number and colour
- `game/src/content.js` — resource yields, recipes, wolf counts, day phases
- `game/src/state.js` — the game state and the forest it grows
- `game/src/systems.js` — movement, gathering, hunger, wolves, building
- `game/src/render.js` — the clearing, the night light, the HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic staged scenes for screenshots
- `game/src/main.js` — boot and the fixed-step loop
- `game/src/random.js` — the seeded random generator
- `main.ts` — the entry program
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT. Entered in make.fun's [best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty.
