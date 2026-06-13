const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { DATA_SCRIPT_FILES } = require("../tests/test-utils.cjs");

const API_URL = "https://oldschool.runescape.wiki/api.php";
const USER_AGENT = "Codex Slayer Helper local app builder";

const dataCode = DATA_SCRIPT_FILES.map((file) => fs.readFileSync(file, "utf8")).join("\n");
const context = { window: {} };
vm.runInNewContext(dataCode, context);

const { CATALOG_DATA, IMAGE_OVERRIDES } = context.window.SLAYER_DATA;
const titleToIds = new Map();

for (const task of CATALOG_DATA) {
  for (const title of candidateTitles(task)) {
    const ids = titleToIds.get(title) || [];
    ids.push(task.id);
    titleToIds.set(title, ids);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

async function main() {
  const titles = [...titleToIds.keys()];
  const imageByTitle = new Map();

  for (const chunk of chunked(titles, 45)) {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      redirects: "1",
      prop: "pageimages",
      piprop: "thumbnail|original",
      pithumbsize: "320",
      titles: chunk.join("|")
    });
    const response = await fetch(`${API_URL}?${params}`, {
      headers: { "User-Agent": USER_AGENT }
    });
    if (!response.ok) {
      throw new Error(`Wiki API request failed: ${response.status} ${response.statusText}`);
    }
    const payload = await response.json();
    const pages = Object.values(payload.query?.pages || {});
    for (const page of pages) {
      const url = page.thumbnail?.source || page.original?.source || "";
      if (url) imageByTitle.set(normalizeTitle(page.title), url);
    }
    for (const item of payload.query?.normalized || []) {
      const from = normalizeTitle(item.from);
      const to = normalizeTitle(item.to);
      if (imageByTitle.has(to)) imageByTitle.set(from, imageByTitle.get(to));
    }
    for (const item of payload.query?.redirects || []) {
      const from = normalizeTitle(item.from);
      const to = normalizeTitle(item.to);
      if (imageByTitle.has(to)) imageByTitle.set(from, imageByTitle.get(to));
    }
  }

  const imageUrls = {};
  const missing = [];
  for (const task of CATALOG_DATA) {
    const url = candidateTitles(task)
      .map((title) => imageByTitle.get(normalizeTitle(title)))
      .find(Boolean);
    if (url) imageUrls[task.id] = url;
    else missing.push({ id: task.id, name: task.name, wiki: task.wiki, candidates: candidateTitles(task) });
  }

  fs.writeFileSync(
    path.resolve(__dirname, "..", "tests", "fixtures", "resolved-wiki-images.json"),
    `${JSON.stringify({ imageUrls, missing }, null, 2)}\n`,
    "utf8"
  );

  console.log(JSON.stringify({
    catalog: CATALOG_DATA.length,
    resolved: Object.keys(imageUrls).length,
    missing: missing.length,
    missingIds: missing.map((item) => item.id)
  }, null, 2));
}

function candidateTitles(task) {
  const titles = [
    task.wiki,
    task.name,
    ...(IMAGE_OVERRIDES[task.id] || []).map((file) => file.replace(/\.(png|jpg|jpeg|gif|webp)$/i, "")),
    ...task.name.split("/").map((part) => part.trim())
  ];
  return unique(titles.map(normalizeTitle).filter(Boolean));
}

function normalizeTitle(title) {
  return String(title)
    .replace(/\.(png|jpg|jpeg|gif|webp)$/i, "")
    .replaceAll("_", " ")
    .trim();
}

function unique(values) {
  return [...new Set(values)];
}

function chunked(values, size) {
  const chunks = [];
  for (let index = 0; index < values.length; index += size) {
    chunks.push(values.slice(index, index + size));
  }
  return chunks;
}
