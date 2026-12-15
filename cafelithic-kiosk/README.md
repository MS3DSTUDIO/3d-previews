# Cafélithic Kiosk · 360°

Same viewer as `cafelithic-booth/` (shared code in `../_turntable/`).

| File | Source |
|---|---|
| `video/kiosk_30.mp4` | Autoplay: `Render/kiosk animation.mp4` (450 frames, one full turn, 15 s) re-encoded 1600×900 at 30 fps, keyframe every 3rd frame |
| `video/kiosk_30_m.mp4` | 1280×720 copy for phones |
| `frames/000-149.webp` | Every 3rd frame (150, 1600×900): shown when you drag, use the slider or pause |
| `frames_m/` | 1024×576 copies for phones |
| `poster.webp` | First frame, shown while the video downloads |
| `stills/k*.webp` | The 21 stills from `Render/final render/after psd/`; `t_*.webp` are 240×135 thumbs |
| `og.jpg` | 1200×630 share image (frame 1) |

Dots (`turntable.json` → `hotspots`) are hand-placed `keys` in the 150-frame space; `[frame, null]` hides a dot until its next key. Check them with `?edit`.
The logo link (`logo.href`) is empty until the website is live.
