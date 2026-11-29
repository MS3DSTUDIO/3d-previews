# Turntable viewer (shared)

Image-sequence 360° viewer used by `cafelithic-booth/` and `cafelithic-kiosk/`. No build step, no dependencies except the bundled Pannellum 2.5.6 (`vendor/`, MIT) for panorama renders.

| File | What it is |
|---|---|
| `turntable.js` / `turntable.css` | Viewer: autoplay, play/pause, slider, drag to rotate, dots that follow the model, render popup with thumbnails and 360 panoramas, logo, full screen, `?edit` dot editor |
| `vendor/` | Pannellum, loaded only when a panorama render is opened |
| `pack_itch.py` | `python3 _turntable/pack_itch.py cafelithic-booth` makes a self-contained zip for itch.io (for Behance embeds) |
| `blender_hotspots.py` | Optional: exports exact dot tracks from Blender (empties named `HS_<still id>`) |

## New turntable

Copy a project folder, replace `frames/`, `frames_m/`, `stills/`, `logo.webp`, and edit `turntable.json`.
Dots take either `"track"` (one `[x, y]` or `null` per frame, 0-1 of the image) or `"keys"` (`[frame, x, y]`, `[frame, null]` = hidden from that frame).
