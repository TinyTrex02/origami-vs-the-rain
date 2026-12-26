# Origami vs. the Rain

A 3D browser dodging game. Rain ghosts have stolen the paper stars from your jar. You are a paper crane sliding down a wet windowsill: dodge their water, take the stars back and get home before you turn to pulp.

**Play it here: [tinytrex02.github.io/origami-vs-the-rain](https://tinytrex02.github.io/origami-vs-the-rain/)**

![The crane facing the big ghost and its giant water ball](docs/screenshot.jpg)

## Run locally

The game is static files with no build step. Serve the folder and open it in a browser:

```sh
python3 -m http.server 8000
```

Then go to http://localhost:8000. An internet connection is needed for Three.js and the fonts, which load from CDNs.

## Controls

| Action | Control |
| --- | --- |
| Move | Left / right arrows, A / D, or drag |
| Flap | Space, W, up arrow, or the Flap button |
| Pause | P or Esc |
| Mute | M |
| Retry after a run | R |

## How it works

- Ghosts slide into place, puff up and shoot. In a line of ghosts, the gap is where one is missing.
- Water rolls down the sill towards you. The closer it is, the sooner it hits.
- Only the white mark under the crane can be hit. It turns red when you are in the path of the next shot.
- A hit soaks the wing on that side. Wet paper is slower and slides towards its heavy side.
- Stars charge your flap. A full flap sends every ball in the air back and pops the ghosts that threw them.
- Below 10% dry, the run is over.
- The attack changes every 50 cm: one ghost, a gang on one side, the big ghost's breath, a full line with one gap, ghosts that hide, then the big ghost itself.
- Points come from distance, stars, popped ghosts, close calls and how dry you finish.

Shower is the easy level and lights the way to each gap. Storm and Typhoon bring faster water, narrower gaps, harder hits and a flap that takes more stars. Any section can be practised from the menu. Best runs are saved in the browser.

## Code

| File | Purpose |
| --- | --- |
| `sim.js` | Rules: ghost attacks, wind, soaking, stars, flapping and scoring. No rendering |
| `world.js` | Three.js scene, crane, ghosts, water and camera |
| `sound.js` | Synthesised audio (Web Audio) |
| `main.js` | Input, menus, HUD and game loop |
| `tools/balance.js` | Simulated players for tuning difficulty |

To check the balance after changing the rules:

```sh
node tools/balance.js
```

## Credits

Built with [Three.js](https://threejs.org).
