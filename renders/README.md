# Product renders

Pictures of the Delta D0 with any skin on its screen, for the site. The case, the lights and the cameras are already rendered: the command below only draws the skin and puts it on the screen, with Node, in about 10 seconds per shot.

```sh
npm run renders -- --skin renders/skins/delta-demo
```

It writes `src/assets/renders/<name>/<shot>.webp`. Open the results and look at them before using them.

## Skins

`--skin` takes any of these:

- **The skin editor's `.zip`**, as exported.
- **A skin folder** with `skin.json`, `fonts/` and `assets/`, like the ones on the dash's SD card. The real skins are in `simulation/skins/` of [simracing_dash](https://github.com/emaforlin/simracing_dash), which git ignores there: they exist only on the owner's computer.
- **A picture of the screen** (`.png`, `.jpg` or `.webp`), 1024×600 or the same shape. For a capture of the simulator, or a skin that doesn't exist yet.

| Option    | Use                                                                                             |
| --------- | ----------------------------------------------------------------------------------------------- |
| `--name`  | Output folder. By default, the name of the skin's file or folder                                |
| `--shots` | Only some shots: `--shots hero,rig`. By default, all of them                                    |
| `--page`  | Which page of the skin, from 0                                                                  |
| `--data`  | A JSON with the values to change from [`telemetry.json`](telemetry.json), with the same keys     |
| `--out`   | Another place for the output folder. By default, `src/assets/renders`                           |

For example, gear 6 near the limiter and losing time: `{ "powertrain.gear": 6, "powertrain.rpm": 8100, "session.delta_time": 382 }`. Times and the delta are in ms.

[`skins/delta-demo`](skins/delta-demo/skin.json) is a skin made for the site, in the dash's format: to change what it shows, edit its `skin.json`. Its number fonts (`jbm_*`) only have digits and signs, and no font has accents.

## Shots

| File            | Size                | What it shows                                                                    |
| --------------- | ------------------- | -------------------------------------------------------------------------------- |
| `hero.webp`     | 2560×1440           | Three-quarter view. The main picture                                             |
| `front.webp`    | 2560×1440           | Straight from the front: the one to read the screen or compare skins              |
| `side.webp`     | 2560×1440           | From the side: how thin it is. The dash is left of centre                         |
| `corner.webp`   | 2560×1440           | Close-up of the LEDs and the delta                                               |
| `logo.webp`     | 2560×1440           | Close-up of the logo and the bottom of the screen                                |
| `rig.webp`      | 2560×1440           | Mounted behind a wheel, seen from the seat                                       |
| `rig-close.webp`| 2560×1440           | Mounted behind a wheel, closer                                                   |
| `cutout.webp`   | 1898×1265           | The hero view with no background, to place over anything                         |
| `og.jpg`        | 1200×630            | Social card. Copy it to `public/og/` to use it: its URL has to be stable          |
| `screen.png`    | as the skin         | The screen alone, flat                                                           |

Two shots don't show the screen, so they are the same for every skin: `src/assets/renders/back.webp` (the cable cover and the VESA holes) and `src/assets/renders/exploded.webp` (the parts).

In `hero`, `front`, `side`, `back` and `exploded`, the background fades to `#0E0F11`, the site's `--color-bg`: with no border or card behind them, they blend into the page. Only the cable leaves the frame, at the bottom, in all of these but `exploded`. The others fill the frame.

## In a page

The files are large, lossless originals. Always go through `astro:assets`, which makes the small ones:

```astro
---
import { Picture } from 'astro:assets';
import hero from '../assets/renders/delta-demo/hero.webp';
---

<Picture
  src={hero}
  formats={['avif', 'webp']}
  fallbackFormat="jpg"
  alt="Delta D0 visto de tres cuartos, con marcha, delta y tiempos en pantalla"
  widths={[640, 960, 1280, 1920]}
  sizes="(min-width: 1024px) 640px, 100vw"
/>
```

Use `fallbackFormat="png"` for the cutout. Commit only the shots that a page uses: a full set is about 4 MB.

## What not to show

- Screens that the dash can't draw. A skin folder or zip is drawn with the firmware's rules, so it can't lie; with a picture, check it against `docs/architecture/skin-widgets.md` of simracing_dash. For example, there is no data for the colour of each sector.
- Other companies' brands or dashboards: the editor's `cas_m3` test skin has both.
- The renders as photos. They are of the first version of the case (v1), not printed yet, and the wheel and its mount are generic.

## How it works

Light adds up, so each shot is stored in layers that don't depend on the skin, in `shots/<id>/`:

| File         | Content                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------- |
| `base.webp`  | The scene with the screen off                                                                     |
| `masks.webp` | Red: how much of the pixel the scene covers. Green: how much of it is screen, lens blur included   |
| `glow.webp`  | How much light each of 18 zones of the screen throws on the case                                   |
| `shot.json`  | The camera, the screen's place and the zones                                                      |

[`skin/draw.ts`](skin/draw.ts) draws the skin and [`compose.ts`](compose.ts) adds it to the layers through the same camera. The tests compare the first with frames of the firmware's own engine. Two differences are on purpose: colours are not rounded to the panel's RGB565, and a strip that blinks is drawn lit.

`skin/vendor/` is copied from [simracing-dash-editor](https://github.com/emaforlin/simracing-dash-editor): change it there first.

The layers come from a path tracer and the case's CAD, which are not in this repository. A new camera, or a new version of the case, needs new layers.

`rig` is the exception: its scene is a generated picture of a rig, with labels printed on the wheel, and the D0 in it is the `front` shot's, scaled to 0.4. Its camera and `glow` are the `front` shot's, zoomed and moved the same way. The room, the wheel and the hands are not real. [`sources/rig/`](sources/rig/README.md) has the picture and the script that makes its layers.
