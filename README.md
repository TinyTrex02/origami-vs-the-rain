# Origami vs. the Rain

A 3D browser dodging game. You are a paper crane sliding along a wooden windowsill in a storm, trying to reach a glass jar 300 cm away before you turn to pulp.

**Play it here: [tinytrex02.github.io/origami-vs-the-rain](https://tinytrex02.github.io/origami-vs-the-rain/)**

![The crane dodging a curtain of rain](docs/screenshot.jpg)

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
| Pause | P or Esc |
| Mute | M |
| Retry after a run | R |

## How it works

- Rings on the wood mark where each drop will land.
- A hit soaks the wing on that side. Wet paper is slower and slides towards its heavy side.
- Below 10% dry, the run is over.
- The rain changes every 50 cm: single drops, pairs, gusts, diagonal curtains, a blackout, then everything at once.
- The hanging doll swings the way the next gust will blow.

There are three difficulties, and any section can be practised from the menu. Best runs are saved in the browser.

## Code

| File | Purpose |
| --- | --- |
| `sim.js` | Rules: rain patterns, wind, soaking, winning and losing. No rendering |
| `world.js` | Three.js scene, crane, weather and camera |
| `sound.js` | Synthesised audio (Web Audio) |
| `main.js` | Input, menus, HUD and game loop |
| `tools/balance.js` | Simulated players for tuning difficulty |

To check the balance after changing the rules:

```sh
node tools/balance.js
```

## Credits

Built with [Three.js](https://threejs.org).
