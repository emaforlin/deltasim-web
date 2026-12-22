# Sources of the `rig` shot

What [`../../shots/rig/`](../../shots/rig/) is made from. Unlike the other shots, its scene is not a render.

| File          | Content                                                                    |
| ------------- | -------------------------------------------------------------------------- |
| `photo.jpg`   | A generated picture of a rig with no dash. The room, wheel and hands are not real |
| `labels.json` | The text printed on the wheel: where, how big and how bright               |
| `build.py`    | Makes the four layers from the picture, the labels and the `front` shot    |

```sh
python3 renders/sources/rig/build.py renders/sources/rig/photo.jpg renders/shots/front renders/shots/rig --labels renders/sources/rig/labels.json
npm run renders -- --skin renders/skins/delta-demo --shots rig
```

It needs Python with `numpy`, `scipy` and `Pillow`, and the Bahnschrift font at `/usr/share/fonts/wps-fonts/bahnschrift.ttf`.

`build.py`:

1. Cleans the picture: the logo on the wheel's top edge and the letters on the gloves.
2. Prints the labels.
3. Places the `front` shot's D0 at a scale of 0.4, darkened to the room's light, behind the wheel.
4. Moves the `front` shot's camera and `glow` the same way, so that any skin lands on the screen.

A new version of the case needs new `front` layers first, then this again. The positions in the script (the wheel's edge, the logo, the gloves) are for this picture: another picture needs them measured again.
