# Cafélithic Booth - 360° turntable

Interactive 360° turntable of the Cafélithic exhibition booth with clickable render dots (design and visualisation MS3DSTUDIO).

Live: https://ms3dstudio.github.io/3d-previews/cafelithic-booth/

| File | What it is |
|---|---|
| `index.html` | Page shell; the viewer code is shared in `../_turntable/` |
| `turntable.json` | Everything editable: title, frame count, speed, logo link, renders, dots |
| `video/booth_60.mp4` | The turntable as one 60 fps loop, 1600×900 (572 frames, 9.5 s per turn): the 143 renders from `360 final/` with 3 frames generated between each pair (RIFE 4.9); used only while it autoplays |
| `video/booth_60_m.mp4` | 1280×720 copy for phones |
| `poster.webp` | First frame, shown while the video downloads |
| `frames/000-142.webp` | The 143 rendered frames, 1600×900: shown when you drag, use the slider or pause (instant, no AI frames) |
| `frames_m/` | 1024×576 copies for phones |
| `stills/sNN.webp` + `t_sNN.webp` | Renders (max 2560 px) and their thumbnails |
| `stills/pano_360_v3.jpg` / `_m.jpg` | `Cafbooth_360 v2.jpg` corrected to a full sphere (6000×3000, horizon centred, the render was shifted 34.2° down; the 34° cap overhead, missing from the render, filled from the surrounding roof) plus a 4096×2048 copy for phones |
| `logo.webp` | Logo in the bottom-right square |
| `brand/` | Lithic icon, CAFÉ LITHIC wordmark (both taken from the logo SVG), Greek-key tile for the frame, granite texture for the intro |

## Common edits (all in `turntable.json`)

- **Logo link:** set `"logo": {"href": "https://your-site.com"}`. Empty = not clickable.
- **Speed:** set by the video (60 fps, 9.5 s per turn). To change it, re-encode the frames with another frame count or rate.
- **Dot positions:** open the page with `?edit` at the end of the address. Pick a dot, click where it belongs, move a few frames and click again; it slides between your clicks. `H` hides it from that frame (behind the booth). Then **Download turntable.json** and replace this file.
- **Captions / order of renders:** edit the `"stills"` list.

## Intro

The opening animation (stone ring assembles, cup rises with steam, wordmark letters rise, gold rule and tagline) plays for at least `intro.minTime` seconds while the video downloads. Change the line under the logo with `intro.tagline`. Remove the `intro` block to go back to a plain loader.

## Link options

Panorama renders take `vOffset` (degrees the image centre sits below the horizon), `maxPitch`, `minPitch`, `hfov`, `yaw`. `"blend": true` turns on frame blending (off by default).

`?frame=36` opens on a given angle. `?autoplay=0` opens paused. `?nointro` skips the intro wait.
