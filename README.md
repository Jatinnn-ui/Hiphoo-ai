# Hiphoo

The user-provided Claude exports are the **locked visual baseline** for the landing page and IDE. Keep their current layouts, copy, colors, typography, and asset placement when implementing production components. Changes to either design happen after review with the user.

## View the designs

```bash
npm install
npm run dev
```

- Landing: `/design/landing/Landing.dc.html` (also opens at `/`)
- IDE: `/design/ide/Main.dc.html`

These are the supplied design exports, with only navigation, a compact theme switch, and canonical brand asset paths added. They are reference mockups, not production code or functional AI/IDE features. The earlier React prototype remains under `src/` for implementation work but is not the presented design.

The landing's **Start free** and **Start with Python** links open the IDE reference. Both screens have a light/dark switch; the chosen theme is saved across navigation.

## Brand assets

`public/brand/` contains the v2 pack. Unique original-pack poses are preserved in `public/brand/original-mascot/`. Use supplied brand assets and semantic tokens as production implementation replaces the reference exports.
