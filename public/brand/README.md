# Hiphoo brand asset pack

Folders: `logo/` (vector wordmark in 3 colourways, transparent emblem and stacked logo), `mascot/` (15 transparent poses at 1254px, plus `512/` and `256/` UI sizes; the old low-res set is in `mascot/legacy/`), `favicons/` (ico, svg, png sizes, maskable, webmanifest), `brand-devices/` (H-button, smile arc, blob mask, waveform), `textures/` (grain, dot grid), `fonts/` (self-hosted Nunito, Figtree, JetBrains Mono), `tokens/` (css, tailwind preset, json), `social/og-image.png`. Open `brand-guide.html` to see it all.

## Setup
```html
<link rel="stylesheet" href="fonts/fonts.css"><link rel="stylesheet" href="tokens/tokens.css">
<html data-theme="dark"> <!-- optional, for voice and interview screens -->
```
Tailwind: `presets: [require('./tokens/tailwind.preset.js')]` (it extends your theme).

## Mascot v2 (15 poses)
hero, neutral, thinking, happy, listening, explaining, avatar, thumbsup, oops, debug, wave, trophy, laptop, sleeping, clipboard. Files: `mascot/hippo-<pose>.webp` (1254px), `mascot/512/`, `mascot/256/`.

## Added in v2.1
- `badges/languages/`: Java, JavaScript, Python, C, C++ letter badges (neutral, not official logos), SVG + 256px WebP, light and dark.
- `badges/achievements/`: 12 achievement badges, unlocked and locked, light and dark, SVG + 256px WebP.
- `social/og-light.png`, `social/og-dark.png`: 1200x630. The original `og-image.png` is kept.
- `empty-states/`: 6 transparent illustrations (no baked text), light and dark.
- `preview.html`: open in a browser to see every asset in System / Light / Dark.

## Known limits
- Mascot poses are 1254px. Good for display up to ~600 CSS px at 2x. Not print resolution.
- Bust poses (sleeping, neutral, happy, wave, explaining, listening) end in a flat bottom edge: anchor them to the bottom of a card or crop, do not float them.
- `laptop` includes a desk that is cut by the canvas edge. Anchor it to the bottom.
- `avatar` shows the H on one ear cup only. Use it as-is or crop to a circle.
- Emblem is raster. Only the wordmark and devices are vector.
- Periwinkle #84A1FD on white is 2.5:1 contrast, so use it for shapes, not text.
- The tagline is not traced in the logo. Set it as live text in Nunito 800.
