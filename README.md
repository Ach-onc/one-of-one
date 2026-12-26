# One of one

A mechanical watch that really runs, on your screen. It tells the right time because the physics works:
a coiled spring pushes four wheels, a fork with two rubies lets one tooth past at a time, and a swinging
wheel tells the fork when.

![The watch](docs/screenshot.jpg)

## Run it
Press **Code → Download ZIP** and unzip. On Windows, double-click `Open the watch.bat`: it opens in its own window
and asks for the faster graphics card. Anywhere else, open `index.html` in a browser. No internet needed.

## Things to try
- Pull out the **pallet fork** (click it, then *Pull it out*) and watch the hands go crazy. Put it back and it recovers.
- Drag **Take apart**, then press **Lay it all out**, then **Put everything back**.
- **Lights off.**
- **Very slow**, then scroll in on the fork at the bottom left. Each tick is three separate knocks, and you can hear them.
- **Photo** freezes time and builds a clean picture from 256 exposures. Save it as a wallpaper.
- It runs down in 46 hours, even while closed. If it has stopped, hold **Wind**.
- **Health** shows how well it keeps time. Move the regulator and it really runs fast or slow.

## What is real and what isn't
- **Real:** the gear ratios and tooth counts, every gear meshing with the next, the shape of the fork and escape wheel teeth,
  and the swing of the balance, worked out 20,000 times a second. How far it swings and how accurate it is are
  results, not numbers I typed in.
- **Simplified:** the wheels are treated as perfectly stiff, friction is a few constants, and bridges don't hold anything up:
  take one out and the wheels stay standing. The power gauge has no gears behind it.
- The hands are set from your computer's clock when it opens. After that they move only because the watch ticks.

## How it fits together
| File | Job |
|---|---|
| `src/calibre.js` | the design: tooth counts, positions, heights |
| `src/escapement.js` | shapes of the fork and teeth, and where they touch |
| `src/physics.js` | spring, wheels, balance |
| `src/geo.js`, `src/parts.js` | building every part in 3D |
| `src/materials.js`, `src/dial.js` | metals, stripes, lettering, studio lights |
| `src/view.js` | camera lens, shadows, photo mode, quality levels |
| `src/main.js`, `src/tour.js`, `src/audio.js` | the page, the tour, the ticking |

`python tools/build.py` rebuilds `index.html`. It needs three.js, n8ao, three-mesh-bvh and esbuild in `vendor/` (not in git).

## Tests (need `pip install playwright` and Chrome)
- `python tools/js.py tools/check_layout.js`: no two parts overlap, and the gear ratios are exact
- `python tools/js.py tools/check_physics.js`: beats, swing and accuracy
- `python tools/js.py tools/check_random.js`: over a thousand random repairs, and it must restart every time
- `python tools/test_app.py`: uses the page like a person
- `python tools/film.py ...`: renders `one-of-one-film.mp4`

## Credits
[three.js](https://threejs.org), [N8AO](https://github.com/N8python/n8ao) and
[three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh); the Jost and Pinyon Script fonts.
