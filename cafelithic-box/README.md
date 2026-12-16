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
| `vendor/` | three.js r170 (MIT), kept local so the page also works as an itch.io zip. |

## Settings (`CONFIG` at the top of `app.js`)

- `website` — the logo link. Empty until the website is live; put the URL there.
- `options[]` — per colourway: title line, foam / card / foil / metal / LED colours, stone texture and scale,
  backdrop anchor (`bg.gy` = where the box stands in the photo, `bg.top` = how tall it appears), light colour.
- `sfx`, `volume` — sound files and master volume.

## Behance

Behance does not embed GitHub Pages. Zip this folder (index.html at the top level) and upload it to itch.io
as an HTML project, then embed the itch.io player, same as the booth and kiosk.
