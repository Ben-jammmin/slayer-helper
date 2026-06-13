# Content Guide

Use this when adding or editing Slayer content.

## Task Data

- Regular tasks live in `data/regular.js`.
- Boss tasks live in `data/bosses.js`.
- Keep task ids lowercase slugs, such as `alchemical-hydra`.
- Every task needs name, wiki, category, masters, locations, gear notes, ratings, frequency, and combat flags.
- Ratings use `1-5` for `xp`, `gp`, and `ease`; boss rating uses `0-5`.
- Boss tasks also need `isBoss`, `bossType`, `sourceTask`, and an ordered `assignmentRange` like `3-35`.

## Atlas Data

- Locations live in `data/locations.js`.
- Every hotspot needs id, name, x/y coordinates, route, requirements, summary, type, and linked task ids.
- Hotspot coordinates should stay within the `0-1000` atlas viewbox.

## Images

- Preferred resolved thumbnails live in `data/image-urls.js`.
- Fallback file names live in `data/image-overrides.js`.
- Run `npm run check:data` after changing image data.

## JSON Mirrors

The app still uses `.js` data so `index.html` can open directly from the folder. JSON mirrors live in `data/json/` for easier review and future migration.

After changing data, run:

```powershell
npm run export:data
npm run check:json
```
