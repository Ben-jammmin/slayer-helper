const fs = require("node:fs");
const vm = require("node:vm");
const { DATA_SCRIPT_FILES, appPath } = require("./test-utils.cjs");

const code = [
  ...DATA_SCRIPT_FILES.map((file) => fs.readFileSync(file, "utf8")),
  fs.readFileSync(appPath("data", "image-urls.js"), "utf8"),
  fs.readFileSync(appPath("js", "logic.js"), "utf8")
].join("\n") + `
const {
  REGULAR_TASK_DATA,
  BOSS_TASK_DATA,
  CATALOG_DATA,
  LOCATION_DATA,
  IMAGE_OVERRIDES
} = window.SLAYER_DATA;
const IMAGE_URL_OVERRIDES = window.SLAYER_IMAGE_URLS;
const validation = window.SLAYER_LOGIC.validateSlayerData(window.SLAYER_DATA, IMAGE_URL_OVERRIDES);
const missingContent = window.SLAYER_LOGIC.buildMissingContentReport(window.SLAYER_DATA, IMAGE_URL_OVERRIDES);

globalThis.__check = {
  regular: REGULAR_TASK_DATA.length,
  bosses: BOSS_TASK_DATA.length,
  catalog: CATALOG_DATA.length,
  zones: LOCATION_DATA.length,
  hotspots: LOCATION_DATA.reduce((total, zone) => total + zone.hotspots.length, 0),
  missingAtlasLinks: [...new Set(
    LOCATION_DATA
      .flatMap((zone) => zone.hotspots)
      .flatMap((hotspot) => hotspot.tasks)
      .filter((taskId) => !CATALOG_DATA.some((task) => task.id === taskId))
  )],
  duplicateIds: CATALOG_DATA
    .map((task) => task.id)
    .filter((id, index, ids) => ids.indexOf(id) !== index),
  missingImageOverrideIds: Object.keys(IMAGE_OVERRIDES)
    .filter((id) => !CATALOG_DATA.some((task) => task.id === id)),
  emptyImageOverrides: Object.entries(IMAGE_OVERRIDES)
    .filter(([, files]) => !Array.isArray(files) || files.length === 0)
    .map(([id]) => id),
  resolvedImageUrls: Object.keys(IMAGE_URL_OVERRIDES).length,
  missingResolvedImageIds: CATALOG_DATA
    .map((task) => task.id)
    .filter((id) => !IMAGE_URL_OVERRIDES[id]),
  validationErrors: validation.errors,
  validationWarnings: validation.warnings.length,
  contentHealthScore: missingContent.healthScore
};
`;

const context = {
  console,
  structuredClone,
  localStorage: {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined
  },
  document: {
    addEventListener: () => undefined
  },
  window: {}
};

vm.runInNewContext(code, context);
console.log(JSON.stringify(context.__check, null, 2));

const failures = [
  context.__check.missingAtlasLinks,
  context.__check.duplicateIds,
  context.__check.missingImageOverrideIds,
  context.__check.emptyImageOverrides
].some((items) => items.length > 0)
  || context.__check.validationErrors.length > 0
  || context.__check.missingResolvedImageIds.length > 0;

if (failures) {
  process.exitCode = 1;
}
