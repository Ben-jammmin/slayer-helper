# Testing

Run all checks from this folder:

```powershell
npm test
```

If npm is not installed:

```powershell
node tests/run-all-tests.cjs
```

## What The Suite Checks

- JavaScript syntax for app files, tests, and scripts.
- Data integrity and schema validation.
- Static asset references from `index.html` and `manifest.json`.
- JSON mirror drift in `data/json/`.
- Controller/module behavior.
- App behavior using a fake DOM harness.
- ASCII-only source files.

## Useful Focused Checks

```powershell
npm run check:data
npm run check:assets
npm run check:json
```
