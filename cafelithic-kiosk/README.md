# Cafélithic Kiosk · 360°

Same viewer as `cafelithic-booth/` (shared code in `../_turntable/`).

| File | Source |
|---|---|
| `video/kiosk2_30.mp4` | Autoplay: `Render/kiosk animation2.mp4` (599 frames, one full turn, 20 s) retimed to 30 fps, 1600×900; the 150 drag frames (frame round(i×599/150)) are keyframes |
| `video/kiosk2_30_m.mp4` | 1280×720 copy for phones |
| `frames/000-149.webp` | 150 frames evenly spaced through the turn (1600×900): shown when you drag, use the slider or pause |
| `frames_m/` | 1024×576 copies for phones |
| `poster.webp` | First frame, shown while the video downloads |
| `stills/k*.webp` | The 21 stills from `Render/final render/after psd/`; `t_*.webp` are 240×135 thumbs |
| `og.jpg` | 1200×630 share image (frame 1) |

Dots (`turntable.json` → `hotspots`) are hand-placed `keys` in the 150-frame space; `[frame, null]` hides a dot until its next key. Check them with `?edit`.
The logo link (`logo.href`) is empty until the website is live.
