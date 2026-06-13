const fs = require("node:fs");
const path = require("node:path");

const PROJECT_ROOT = path.resolve(__dirname, "..");

function appPath(...parts) {
  return path.join(PROJECT_ROOT, ...parts);
}

const DATA_SCRIPT_FILES = [
  appPath("data", "masters.js"),
  appPath("data", "regular.js"),
  appPath("data", "bosses.js"),
  appPath("data", "locations.js"),
  appPath("data", "image-overrides.js"),
  appPath("data", "index.js")
];

const RUNTIME_SCRIPT_FILES = [
  appPath("js", "logger.js"),
  ...DATA_SCRIPT_FILES,
  appPath("data", "image-urls.js"),
  appPath("js", "config.js"),
  appPath("js", "logic.js"),
  appPath("js", "ui.js"),
  appPath("js", "shell.js"),
  appPath("js", "sync.js"),
  appPath("js", "account.js"),
  appPath("js", "profile.js"),
  appPath("js", "storage.js"),
  appPath("js", "media.js"),
  appPath("js", "detail.js"),
  appPath("js", "atlas.js"),
  appPath("js", "planner.js"),
  appPath("js", "tasks.js"),
  appPath("js", "loadout.js"),
  appPath("js", "assignment.js"),
  appPath("js", "persistence.js"),
  appPath("js", "diagnostics.js")
];

const APP_SCRIPT_FILES = [
  ...RUNTIME_SCRIPT_FILES,
  appPath("js", "app.js")
];

const HTML_SCRIPT_FILES = [
  ...APP_SCRIPT_FILES,
  appPath("js", "pwa.js")
];

const STYLESHEET_FILES = [
  appPath("css", "styles.css"),
  appPath("css", "diagnostics.css"),
  appPath("css", "atlas.css"),
  appPath("css", "drawer.css"),
  appPath("css", "responsive.css")
];

const ROOT_FILES = [
  appPath("index.html"),
  appPath("service-worker.js"),
  appPath("manifest.json"),
  appPath("package.json"),
  appPath("README.md"),
  appPath("assets", "icon.svg")
];

const DOC_FILES = [
  appPath("docs", "content-guide.md"),
  appPath("docs", "testing.md"),
  appPath("docs", "account-sync.md"),
  appPath("docs", "architecture.md")
];

const TOOL_FILES = [
  appPath("scripts", "serve.cjs"),
  appPath("scripts", "resolve-wiki-images.cjs"),
  appPath("scripts", "export-data-json.cjs")
];

const TEST_FILES = [
  appPath("tests", "test-utils.cjs"),
  appPath("tests", "check-slayer-data.cjs"),
  appPath("tests", "check-static-assets.cjs"),
  appPath("tests", "check-json-snapshots.cjs"),
  appPath("tests", "test-slayer-app.cjs"),
  appPath("tests", "test-slayer-modules.cjs"),
  appPath("tests", "fixtures", "resolved-wiki-images.json")
];

const JSON_SNAPSHOT_FILES = [
  appPath("data", "json", "masters.json"),
  appPath("data", "json", "regular.json"),
  appPath("data", "json", "bosses.json"),
  appPath("data", "json", "catalog.json"),
  appPath("data", "json", "locations.json"),
  appPath("data", "json", "image-overrides.json"),
  appPath("data", "json", "image-urls.json")
];

const SYNTAX_CHECK_FILES = [
  ...HTML_SCRIPT_FILES.filter((file) => !file.endsWith(path.join("data", "image-urls.js"))),
  appPath("data", "image-urls.js"),
  appPath("service-worker.js"),
  ...TOOL_FILES,
  ...TEST_FILES.filter((file) => file.endsWith(".cjs"))
];

const ASCII_FILES = [
  ...ROOT_FILES,
  ...STYLESHEET_FILES,
  ...HTML_SCRIPT_FILES,
  ...DOC_FILES,
  ...TOOL_FILES,
  ...TEST_FILES,
  ...JSON_SNAPSHOT_FILES
];

function readScripts(files) {
  return files.map((file) => fs.readFileSync(file, "utf8")).join("\n");
}

function runScriptsInContext(vm, context, files) {
  files.forEach((file) => {
    vm.runInContext(fs.readFileSync(file, "utf8"), context);
  });
}

function toAppRelative(file) {
  return path.relative(PROJECT_ROOT, file).replaceAll(path.sep, "/");
}

module.exports = {
  ASCII_FILES,
  APP_SCRIPT_FILES,
  DATA_SCRIPT_FILES,
  DOC_FILES,
  HTML_SCRIPT_FILES,
  JSON_SNAPSHOT_FILES,
  PROJECT_ROOT,
  RUNTIME_SCRIPT_FILES,
  ROOT_FILES,
  STYLESHEET_FILES,
  SYNTAX_CHECK_FILES,
  TEST_FILES,
  TOOL_FILES,
  appPath,
  readScripts,
  runScriptsInContext,
  toAppRelative
};
