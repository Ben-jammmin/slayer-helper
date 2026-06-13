# OSRS Slayer Helper

Offline-friendly Slayer planner for Old School RuneScape.

## Live Logs

Open `Planner` and use `Live Logs` to watch startup events, caught errors, failed imports, sync failures, and warnings. Logs stay local in this browser and can be exported or cleared from the panel.

## Open The App

Open `index.html` in this folder. For the best PWA/offline behavior, run the local server and open the local URL.

## Folder Layout

- `assets/` contains app icons and static media.
- `css/` contains base, feature, and responsive stylesheets.
- `data/` contains Slayer masters, regular tasks, boss tasks, atlas locations, and image URL data.
- `data/json/` contains generated JSON mirrors of the app data.
- `docs/` contains content, testing, account sync, and architecture notes.
- `js/` contains app controllers and helper modules.
- `scripts/` contains local development helpers.
- `tests/` contains data, asset, module, and app behavior checks.
- `index.html`, `manifest.json`, and `service-worker.js` stay at the root for browser/PWA loading.

## Updating Content

- Add regular Slayer tasks in `data/regular.js`.
- Add boss tasks in `data/bosses.js`.
- Add atlas coverage in `data/locations.js`.
- Add image URL overrides in `data/image-urls.js`.
- Keep task IDs consistent across data files.
- Run `npm run export:data` after data changes to refresh `data/json/`.
- See `docs/content-guide.md` for schema rules.

## Local Server

```powershell
npm run serve
```

Then open `http://localhost:4173`.

## Checks

From this folder, run:

```powershell
npm test
```

If npm is not installed, run the same test runner directly:

```powershell
node tests/run-all-tests.cjs
```

The checks cover syntax, data integrity, static asset paths, module behavior, app behavior, and ASCII-only files.
