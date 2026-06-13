const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { DATA_SCRIPT_FILES, appPath } = require("../tests/test-utils.cjs");

const outputDir = appPath("data", "json");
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
const snapshots = {
  "masters.json": data.MASTER_DATA,
  "regular.json": data.REGULAR_TASK_DATA,
  "bosses.json": data.BOSS_TASK_DATA,
  "catalog.json": data.CATALOG_DATA,
  "locations.json": data.LOCATION_DATA,
  "image-overrides.json": data.IMAGE_OVERRIDES,
  "image-urls.json": imageUrls
};

fs.mkdirSync(outputDir, { recursive: true });
Object.entries(snapshots).forEach(([file, value]) => {
  fs.writeFileSync(path.join(outputDir, file), `${JSON.stringify(value, null, 2)}\n`, "utf8");
});

console.log(JSON.stringify({
  outputDir,
  files: Object.keys(snapshots)
}, null, 2));
