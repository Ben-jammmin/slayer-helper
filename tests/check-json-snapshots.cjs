const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { DATA_SCRIPT_FILES, appPath } = require("./test-utils.cjs");

const context = { window: {} };
vm.runInNewContext(
  [
    ...DATA_SCRIPT_FILES.map((file) => fs.readFileSync(file, "utf8")),
    fs.readFileSync(appPath("data", "image-urls.js"), "utf8")
  ].join("\n"),
  context
);

const data = context.window.SLAYER_DATA;
const imageUrls = context.window.SLAYER_IMAGE_URLS;
const expected = {
  "masters.json": data.MASTER_DATA,
  "regular.json": data.REGULAR_TASK_DATA,
  "bosses.json": data.BOSS_TASK_DATA,
  "catalog.json": data.CATALOG_DATA,
  "locations.json": data.LOCATION_DATA,
  "image-overrides.json": data.IMAGE_OVERRIDES,
  "image-urls.json": imageUrls
};

const mismatches = Object.entries(expected)
  .filter(([file, value]) => {
    const snapshotPath = appPath("data", "json", file);
    if (!fs.existsSync(snapshotPath)) return true;
    const snapshot = JSON.parse(fs.readFileSync(snapshotPath, "utf8"));
    return JSON.stringify(snapshot) !== JSON.stringify(value);
  })
  .map(([file]) => file);

console.log(JSON.stringify({
  snapshots: Object.keys(expected).length,
  mismatches
}, null, 2));

if (mismatches.length) {
  process.exitCode = 1;
}
