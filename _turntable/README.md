# Turntable viewer (shared)

360° turntable viewer (60 fps video or image sequence) used by `cafelithic-booth/` and `cafelithic-kiosk/`. No build step, no dependencies except the bundled Pannellum 2.5.6 (`vendor/`, MIT) for panorama renders.

| File | What it is |
|---|---|
| `turntable.js` / `turntable.css` | Viewer: autoplay, play/pause, slider, drag to rotate, dots that follow the model, render popup with thumbnails and 360 panoramas, logo, full screen, `?edit` dot editor |
| `vendor/` | Pannellum, loaded only when a panorama render is opened |
| `pack_itch.py` | `python3 _turntable/pack_itch.py cafelithic-booth` makes a self-contained zip for itch.io (for Behance embeds) |
| `blender_hotspots.py` | Optional: exports exact dot tracks from Blender (empties named `HS_<still id>`) |

## New turntable

Copy a project folder, replace the video (or `frames/`), `stills/`, `logo.webp`, and edit `turntable.json`.

**Video mode** (recommended): `"video": {"src": "video/x_60.mp4", "mobile": "video/x_60_m.mp4", "fps": 60, "perFrame": 4, "poster": "poster.webp"}`.
The MP4 is downloaded whole (progress shows in the intro) and plays natively at 60 fps for autoplay. Keep `frames.pattern` too: those images load after the video and are what dragging, the slider and a paused view show (instant; a video seek is slow and only used until they arrive).
`frames.count` stays the number of rendered frames (dots are keyed to those); `perFrame` is how many video frames sit between two rendered ones; or give `"frames": <video frame count>` when it doesn't divide evenly (drag frame i = video frame round(i × frames / count), make those keyframes).
Encode one loop with no repeated last frame, and a keyframe on every rendered frame (play starts from the frame on screen with one decode):
`ffmpeg -framerate 60 -i f/%04d.png -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -g 4 -keyint_min 4 -sc_threshold 0 -force_key_frames "expr:eq(mod(n,4),0)" -bf 2 -movflags +faststart x_60.mp4` (`4` = `perFrame`)
When the camera stops (drag released, paused) it comes to rest on a rendered frame.

**Image mode:** remove `video`; `frames: {count, pattern: "frames/{n}.webp", mobile, pad}` and `fps`.
Dots take either `"track"` (one `[x, y]` or `null` per frame, 0-1 of the image) or `"keys"` (`[frame, x, y]`, `[frame, null]` = hidden from that frame).
