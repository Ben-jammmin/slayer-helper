# Architecture Notes

The app is intentionally static and offline-friendly.

## Runtime Shape

- `index.html` loads data scripts first, then app modules.
- `js/app.js` wires controllers together.
- Controllers expose `bind()` and `render()` where useful.
- Shared helpers live in `js/logic.js`, `js/ui.js`, `js/media.js`, and `js/logger.js`.

## CSS Shape

- `css/styles.css` contains base layout and shared components.
- `css/diagnostics.css` contains live log UI styles.
- `css/atlas.css` contains interactive map styles.
- `css/drawer.css` contains task drawer styles.
- `css/responsive.css` contains viewport-specific adjustments.

## Data Shape

The app loads `.js` data for direct file opening. `data/json/` mirrors the same data for inspection and future migration.
