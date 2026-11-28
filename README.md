# Gobble Getaway — a turkey escape game

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/receh4738-eng/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/receh4738-eng/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An original 2D canvas turkey escape game, built for the
[Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01)
bounty on make.fun.

## The game

Thanksgiving is coming, and Gus the turkey is not going to be dinner.
Run 1200 metres from the farmyard, through the barn and past the kitchen,
to the Freedom Woods — with Farmer Bram and his butterfly net right behind
you the whole way.

- **Chased, not just dodged:** the farmer gains on every stumble and every
  hit. Three hits, or one moment of standing still too long, and he grabs
  you.
- **Dangers that grow:** fences and hay bales in the farmyard, rolling
  pumpkins and falling carving knives in the barn, and a glowing-hot oven
  in the kitchen — plus mud puddles that slow you down just when you need
  speed.
- **Reasons to run again:** corn for points, golden feathers that pull you
  away from the farmer, and a rare slice of pie that wins a life back.
- **Complete:** title screen, a run in play with a HUD (score, distance,
  lives, stage, farmer meter), and a caught-or-escaped end screen with a
  restart. All art is drawn in canvas, all sounds are synthesized WebAudio,
  nothing is loaded over the network.

## Controls

- **← →** (or **A / D**): shuffle back and forth — closer to the farmer
  means less time to react, further back means less room to dodge.
- **SPACE / ↑ / W**: jump (press again mid-air for a double-jump).
- **↓ / S**: duck under low trouble.
- **Mouse click**: also jumps. **P**: pause.

## Play it

Open `game/index.html` in desktop Chrome, or serve it locally:

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (writes `dossier.json` beside the game):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page, canvas 1280×720.
- `game/main.js` — game loop, states, scoring, `?shot=` scenes.
- `game/turkey.js` — Gus: physics, double-jump, art.
- `game/farmer.js` — Farmer Bram: the closing gap, art.
- `game/obstacles.js` — fences, hay, pumpkins, knives, ovens, puddles,
  corn, feathers, pie: spawning, collision, art.
- `game/world.js` — farmyard, barn and kitchen stages, parallax, the
  Freedom Woods gate.
- `game/render.js` — HUD, title, end and pause screens, buttons.
- `game/input.js` — keyboard + mouse.
- `game/audio.js` — synthesized WebAudio sounds.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real renders of this game's own code.

## License

MIT — see [LICENSE](LICENSE).
