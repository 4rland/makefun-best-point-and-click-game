# The Last Lamp of Pulau Sarang

[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/4rland/makefun-best-point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A complete point-and-click adventure that plays offline in a desktop browser from its own files.
No network, no build step, no library: the harbour, the keeper and the lamp are painted by the
game's own code with a seeded brush.

**The story.** The harbour lamp of Pulau Sarang is out, and the night ferry is due over a reef that
the lamp is the only mark for. Pak Hasan has lit it for fifty-one years; tonight his hands shake
too much for the ladder. He will not hand a stranger his brass striker until you have asked him
what the lamp is for, and who it is for.

**How it plays.** Click a marked thing to look at it. Click an object under CARRYING to hold it,
then click where it belongs. The keeper's answers change with what he remembers of you, so the
puzzle is a conversation as much as an inventory.

- `game/` — the game: `index.html` and its ES modules, plain static files.
- `game/src/story.js` — the whole story as data and three pure functions: what a click does, what
  the keeper says next, what the panel shows.
- `game/src/paint.js` — the painted harbour: sky, sea, jetty, hut, lamp post, chest, bucket, pump,
  the keeper, the lit lamp's cone and the ferry.
- `game/src/render.js` — the frame: scene, hotspot markers, panel, dialogue, inventory strip.
- `game/src/config.js` — the field, the palette, the hotspots and the slots.
- `screenshots/` — four renders of the game's own code, staged at `?shot=cover|talk|lamp|lit`.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the kit's `buildDossier`.

Play it locally:

```sh
node serve.ts          # http://localhost:8080
```

Hand it in (outside the grader `MAKEFUN_OUTPUT_DIR` stands in for `/output`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Licensed under the MIT License; see `LICENSE`.