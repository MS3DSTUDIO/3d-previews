# Cafélithic CL-26 · Open the Box (interactive 3D)

Real-time three.js viewer (no build step). Drag to turn the box, **Open the box** to lift the lid,
part the foam and reveal the machine, and the five dots switch colourway: box art, stone, metal,
foam colour, LED, backdrop and sound all change together.

Live: https://ms3dstudio.github.io/3d-previews/cafelithic-box/ (`?c=wisdom` opens on a given colourway)

| File | Source |
|---|---|
| `model/cafelithic-box.glb` | Exported from `3D/box.blend` (option "power" geometry: box, band, foam halves, labels, window, machine). ~250k triangles, meshopt-compressed. One model serves all five colourways. |
| `tex/<id>-print.webp`, `-orm.webp` | Lid + base artwork baked per colourway from the `Cardboard paper.*` materials in `box.blend` (colour, and roughness/foil mask). `-m` = 2048 px copies for phones. |
| `tex/<id>-title.webp` | The title + laurel on the base, rasterised from the title meshes in `box.blend`. |
| `tex/stone-*.webp` | The stone textures used by each machine and band in `box.blend`. |
| `env/studio.hdr` | The world HDRI from the Blender scene, 1024 px, desaturated so reflections stay neutral. |
| `bg/<id>.webp` | Five backdrops generated in Google Flow (same camera in every room). `-m` = 1600 px. |
| `sfx/*.mp3` | Sound effects generated in ElevenLabs (lid, foam, reveal, close, one sting per colourway). |
| `tex/dial-1…5.webp` | The five drink screens from `Final/Drinks` (Espresso, Doppio, Americano, Cappuccino, Latte Macchiato). |
| `cine/<id>.mp4` | Talking-character films from Google Flow (10 s, 720p, on black, with voice, music and effects). |
| `vendor/` | three.js r170 (MIT), kept local so the page also works as an itch.io zip. |

## The dial

Once the machine is out of the box its dial comes alive: the brass ring turns one step and the screen changes to the next
drink every few seconds. The gold **Drinks** dot on the dial (or a tap on the dial itself, or the `D` key) zooms in; there the
arrows, or a tap on the dial, step through the five drinks with a click. `×` or `Esc` zooms back out.

## Cinematic view

The **Cinematic** button (or `C`) plays a 10-second sequence: four camera shots on the real 3D machine (dial, light strip,
spout and tray, hero pull-back) with letterbox bars. Where a colourway has a character film in `cine/`, it is laid over the
shots as a double exposure (the film is on pure black and blended with `mix-blend-mode: screen`) and its poem is captioned.
Films so far, all generated in Google Flow from the idol images: `cine/power.mp4` (The Emperor, 720p), `cine/balance.mp4`
(The Youth) and `cine/wisdom.mp4` (The Philosopher) — the last two were generated at 360p and upscaled to 720p. Calm (The
Athlete) and Courage (The Warrior) play the camera shots without a film until theirs are added in `CONFIG.cinematic.cast`.
Each cast entry takes `video`, `lines` (`[second, caption]`), and optionally `gain` (film strength; pale marble needs about
half) and `tone` (a CSS filter that grades the film to the colourway).

Each colourway also has `led` (strip colour) and `glow` (halo strength, 0–1) in `CONFIG.options`.

## Settings (`CONFIG` at the top of `app.js`)

- `website` — the logo link. Empty until the website is live; put the URL there.
- `options[]` — per colourway: title line, foam / card / foil / metal / LED colours, stone texture and scale,
  backdrop anchor (`bg.gy` = where the box stands in the photo, `bg.top` = how tall it appears), light colour.
- `drinks[]`, `drinkEvery`, `dialZoom`, `dialYaw` — drink names, seconds per drink, and the dial close-up.
- `sfx`, `volume` — sound files and master volume.

## Behance

Behance does not embed GitHub Pages. Zip this folder (index.html at the top level) and upload it to itch.io
as an HTML project, then embed the itch.io player, same as the booth and kiosk.
