const fs = require("node:fs");
const path = require("node:path");
const {
  HTML_SCRIPT_FILES,
  PROJECT_ROOT,
  STYLESHEET_FILES,
  toAppRelative
} = require("./test-utils.cjs");

const root = PROJECT_ROOT;
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const serviceWorker = fs.readFileSync(path.join(root, "service-worker.js"), "utf8");

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
const scriptSources = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((match) => match[1]);
const scriptText = scriptSources
  .map((script) => fs.readFileSync(path.join(root, script), "utf8"))
  .join("\n");
const linkTags = [...html.matchAll(/<link\b[^>]*>/g)].map((match) => match[0]);
const stylesheetSources = linkTags
  .filter((tag) => getAttribute(tag, "rel") === "stylesheet")
  .map((tag) => getAttribute(tag, "href"));
const manifestSources = linkTags
  .filter((tag) => getAttribute(tag, "rel") === "manifest")
  .map((tag) => getAttribute(tag, "href"));
const manifestIcons = manifestSources.flatMap((source) => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, source), "utf8"));
  return (manifest.icons || []).map((icon) => icon.src).filter(Boolean);
});
const idSelectors = [...scriptText.matchAll(/["'`]#([A-Za-z][A-Za-z0-9_-]+)["'`]/g)].map((match) => match[1]);
const missingIds = [...new Set(idSelectors.filter((id) => !ids.has(id)))];
const missingAssets = [...scriptSources, ...stylesheetSources, ...manifestSources, ...manifestIcons, "service-worker.js"]
  .filter((asset) => !fs.existsSync(path.join(root, asset)));

const expectedScriptOrder = HTML_SCRIPT_FILES.map(toAppRelative);
const scriptOrderOk = expectedScriptOrder.every((script, index) => scriptSources[index] === script);
const expectedStylesheetOrder = STYLESHEET_FILES.map(toAppRelative);
const stylesheetOrderOk = expectedStylesheetOrder.every((style, index) => stylesheetSources[index] === style);
const serviceWorkerAssets = new Set([...serviceWorker.matchAll(/"\.\/([^"]+)"/g)].map((match) => match[1]));
const missingCacheAssets = [...scriptSources, ...stylesheetSources, ...manifestSources, ...manifestIcons]
  .filter((asset) => !serviceWorkerAssets.has(asset));

const result = {
  htmlIds: ids.size,
  scriptSources,
  stylesheetSources,
  manifestSources,
  manifestIcons,
  missingIds,
  missingAssets,
  missingCacheAssets,
  scriptOrderOk,
  stylesheetOrderOk
};

console.log(JSON.stringify(result, null, 2));
if (missingIds.length || missingAssets.length || missingCacheAssets.length || !scriptOrderOk || !stylesheetOrderOk) {
  process.exitCode = 1;
}

function getAttribute(tag, name) {
  const match = tag.match(new RegExp(`${name}="([^"]+)"`));
  return match?.[1] || "";
}
