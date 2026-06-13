const vm = require("node:vm");
const { APP_SCRIPT_FILES, runScriptsInContext } = require("./test-utils.cjs");

const appSelectors = [
  "appStatus",
  "appStatusMessage",
  "saveProfileButton",
  "combatLevelInput",
  "slayerLevelInput",
  "pointsInput",
  "streakInput",
  "goalSelect",
  "masterSelect",
  "rsnInput",
  "syncAccountButton",
  "importHiscoresButton",
  "hiscoresFileInput",
  "accountSyncBadge",
  "syncStatus",
  "accountSummary",
  "recommendedMasterName",
  "recommendedMasterReason",
  "masterScoreBadge",
  "selectedMasterMeta",
  "currentTaskTitle",
  "exportButton",
  "importButton",
  "resetButton",
  "importFileInput",
  "taskStatusBadge",
  "currentTaskSelect",
  "assignedInput",
  "killedInput",
  "taskProgressFill",
  "addKillButton",
  "completeTaskButton",
  "clearTaskButton",
  "remainingCount",
  "progressPercent",
  "blockSlotCount",
  "nextBonusTask",
  "taskSearchInput",
  "taskMasterFilter",
  "taskSortSelect",
  "bossFilter",
  "cannonFilter",
  "barrageFilter",
  "superiorFilter",
  "taskResultCount",
  "catalogNote",
  "taskGrid",
  "plannerMasterBadge",
  "plannerList",
  "blockCostBadge",
  "blockStack",
  "catalogHealthScore",
  "validationStatus",
  "catalogHealthGrid",
  "catalogHealthList",
  "logLevelFilter",
  "logSearchInput",
  "logCountBadge",
  "exportLogsButton",
  "clearLogsButton",
  "logList",
  "loadoutTaskSelect",
  "loadoutGrid",
  "saveNoteButton",
  "taskNoteInput",
  "atlasZoneSelect",
  "atlasTaskFilterInput",
  "atlasMap",
  "atlasHotspotList",
  "atlasLocationName",
  "atlasDangerBadge",
  "atlasLocationSummary",
  "atlasLocationDetails",
  "atlasLinkedTasks",
  "taskDrawer",
  "taskDrawerTitle",
  "taskDrawerBadge",
  "taskDrawerBody",
  "closeTaskDrawerButton",
  "toast"
];

const tests = [];
const storage = new Map();
let createdDownloads = 0;
let objectUrls = 0;

function test(name, fn) {
  tests.push({ name, fn });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertIncludes(haystack, needle, message) {
  assert(String(haystack).includes(needle), message || `Expected "${needle}" in "${haystack}"`);
}

function buildHiscoresCsv(context, overrides = {}) {
  const skillLines = context.window.SLAYER_SYNC.HISCORE_SKILLS.map((skill, index) => {
    const level = overrides.skills?.[skill] ?? ({
      overall: 2100,
      attack: 90,
      defence: 88,
      strength: 91,
      hitpoints: 92,
      ranged: 89,
      prayer: 77,
      magic: 86,
      slayer: 87
    }[skill] || 70);
    const xp = skill === "overall" ? 0 : Math.max(0, level * 100000);
    return `${index + 1},${level},${xp}`;
  });

  const activityLines = context.window.SLAYER_SYNC.HISCORE_ACTIVITY_ROWS.map((activity, index) => {
    const score = overrides.activities?.[activity.id] ?? (activity.id === "alchemical-hydra" ? 321 : -1);
    return score >= 0 ? `${index + 1},${score}` : "-1,-1";
  });

  return [...skillLines, ...activityLines].join("\n");
}

function createHarness(options = {}) {
  createdDownloads = 0;
  objectUrls = 0;
  storage.clear();
  for (const [key, value] of Object.entries(options.initialStorage || {})) {
    storage.set(key, String(value));
  }

  const document = new FakeDocument();
  appSelectors.forEach((id) => document.register(new FakeElement(id)));
  registerTabs(document);
  registerPanels(document);
  registerIconNodes(document);

  const context = {
    console,
    structuredClone,
    Blob,
    FileReader: FakeFileReader,
    URL: {
      createObjectURL: () => {
        objectUrls += 1;
        return `blob:test-${objectUrls}`;
      },
      revokeObjectURL: () => undefined
    },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: (key) => storage.delete(key)
    },
    window: {
      confirm: () => options.confirm?.() ?? true,
      clearTimeout: () => undefined,
      setTimeout: (fn) => {
        fn();
        return 1;
      }
    },
    document
  };
  context.window.window = context.window;
  context.window.document = document;

  vm.createContext(context);
  runScriptsInContext(vm, context, APP_SCRIPT_FILES);
  document.dispatch("DOMContentLoaded");

  return { context, document };
}

function registerTabs(document) {
  ["tasks", "planner", "loadout", "atlas"].forEach((tab, index) => {
    const element = new FakeElement(`tab-${tab}`);
    element.dataset.tab = tab;
    element.classList.add("tab-button");
    if (index === 0) element.classList.add("active");
    document.register(element);
    document.byClass.get("tab-button").push(element);
  });
}

function registerPanels(document) {
  ["tasks", "planner", "loadout", "atlas"].forEach((tab, index) => {
    const element = new FakeElement(`${tab}Panel`);
    element.classList.add("tab-panel");
    if (index === 0) element.classList.add("active");
    document.register(element);
    document.byClass.get("tab-panel").push(element);
  });
}

function registerIconNodes(document) {
  ["search", "list-check", "shield", "map", "download", "upload", "trash", "plus", "check"].forEach((icon, index) => {
    const element = new FakeElement(`icon-${index}`);
    element.attributes["data-icon"] = icon;
    document.iconNodes.push(element);
  });
}

function fakeClosestTarget(selector, dataset) {
  return {
    closest: (query) => query === selector ? { dataset } : null
  };
}

class FakeClassList {
  constructor(element) {
    this.element = element;
    this.classes = new Set();
  }

  add(name) {
    this.classes.add(name);
  }

  remove(name) {
    this.classes.delete(name);
  }

  toggle(name, force) {
    const shouldAdd = force === undefined ? !this.classes.has(name) : Boolean(force);
    if (shouldAdd) this.classes.add(name);
    else this.classes.delete(name);
    return shouldAdd;
  }

  contains(name) {
    return this.classes.has(name);
  }
}

class FakeElement {
  constructor(id) {
    this.id = id;
    this.checked = false;
    this.hidden = false;
    this._value = "";
    this._textContent = "";
    this._innerHTML = "";
    this.rows = 0;
    this.files = [];
    this.dataset = {};
    this.style = {};
    this.attributes = {};
    this.listeners = new Map();
    this.classList = new FakeClassList(this);
    this.clicked = 0;
    this.parentElement = null;
    this.removed = false;
  }

  get value() {
    return this._value;
  }

  set value(value) {
    this._value = String(value);
  }

  get textContent() {
    return this._textContent;
  }

  set textContent(value) {
    this._textContent = String(value);
  }

  get innerHTML() {
    return this._innerHTML;
  }

  set innerHTML(value) {
    this._innerHTML = String(value);
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) || [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatch(type, extra = {}) {
    const event = { target: this, ...extra };
    const results = [];
    for (const listener of this.listeners.get(type) || []) {
      results.push(listener(event));
    }
    return Promise.all(results);
  }

  click() {
    this.clicked += 1;
    return this.dispatch("click");
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  remove() {
    this.removed = true;
  }

  closest(selector) {
    if (selector.startsWith("#") && selector.slice(1) === this.id) return this;
    return null;
  }
}

class FakeDocument {
  constructor() {
    this.elements = new Map();
    this.listeners = new Map();
    this.iconNodes = [];
    this.byClass = new Map([
      ["tab-button", []],
      ["tab-panel", []]
    ]);
  }

  register(element) {
    this.elements.set(element.id, element);
    return element;
  }

  querySelector(selector) {
    if (selector.startsWith("#")) return this.elements.get(selector.slice(1)) || null;
    throw new Error(`Unsupported querySelector: ${selector}`);
  }

  querySelectorAll(selector) {
    if (selector === "[data-icon]") return this.iconNodes;
    if (selector === ".tab-button") return this.byClass.get("tab-button");
    if (selector === ".tab-panel") return this.byClass.get("tab-panel");
    throw new Error(`Unsupported querySelectorAll: ${selector}`);
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) || [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatch(type, extra = {}) {
    const event = { target: this, ...extra };
    const results = [];
    for (const listener of this.listeners.get(type) || []) {
      results.push(listener(event));
    }
    return Promise.all(results);
  }

  createElement(tagName) {
    const element = new FakeElement(tagName);
    if (tagName === "a") {
      element.click = () => {
        createdDownloads += 1;
      };
    }
    return element;
  }
}

class FakeFileReader {
  readAsText(file) {
    this.result = file.content;
    this.onload?.();
  }
}

test("initializes all major panels", () => {
  const { document } = createHarness();
  assert(document.querySelector("#taskGrid").innerHTML.length > 100, "Task grid did not render.");
  assert(document.querySelector("#plannerList").innerHTML.length > 100, "Planner did not render.");
  assert(document.querySelector("#loadoutGrid").innerHTML.length > 100, "Loadout did not render.");
  assert(document.querySelector("#atlasMap").innerHTML.includes("<svg"), "Atlas SVG did not render.");
  assert(document.querySelector("#catalogHealthGrid").innerHTML.length > 100, "Catalog health report did not render.");
  assertIncludes(document.querySelector("#logList").innerHTML, "App ready", "Live log panel did not render startup logs.");
  assert(document.querySelector("#appStatus").classList.contains("hidden"), "Loading status should hide after startup.");
});

test("live log panel tracks filters and clearing", () => {
  const { context, document } = createHarness();
  context.window.SLAYER_LOGGER.error("Manual diagnostic failure", { code: "TEST" }, "test");
  assertIncludes(document.querySelector("#logList").innerHTML, "Manual diagnostic failure", "Live log panel should update when errors are recorded.");
  assert(Number(document.querySelector("#logCountBadge").textContent) >= 3, "Log count should include startup and manual entries.");

  document.querySelector("#logLevelFilter").value = "error";
  document.querySelector("#logLevelFilter").dispatch("change");
  assertIncludes(document.querySelector("#logList").innerHTML, "Manual diagnostic failure", "Error filter should keep errors visible.");
  assert(!document.querySelector("#logList").innerHTML.includes("App ready"), "Error filter should hide info logs.");

  document.querySelector("#clearLogsButton").click();
  assert(document.querySelector("#logCountBadge").textContent === "0", "Clear logs should reset the count.");
  assertIncludes(document.querySelector("#logList").innerHTML, "No matching logs", "Clear logs should empty the list.");
});

test("renders monster images with delegated fallback data", () => {
  const { document } = createHarness();
  const taskGrid = document.querySelector("#taskGrid").innerHTML;
  const loadoutGrid = document.querySelector("#loadoutGrid").innerHTML;

  assertIncludes(taskGrid, "monster-art card-art", "Task cards should include monster art.");
  assertIncludes(taskGrid, "oldschool.runescape.wiki/images/thumb", "Task cards should prefer resolved Wiki thumbnails.");
  assertIncludes(taskGrid, "Special:FilePath", "Task cards should use OSRS Wiki image endpoints.");
  assertIncludes(taskGrid, "data-candidates=", "Task cards should include image fallback candidates.");
  assert(!taskGrid.includes("onerror="), "Task cards should not use inline image error handlers.");
  assert(!taskGrid.includes("nextMonsterImage"), "Task cards should not expose fallback code in markup.");
  assertIncludes(loadoutGrid, "monster-profile-card", "Loadout should include the monster profile card.");
  assertIncludes(loadoutGrid, "profile-art", "Loadout profile card should include larger monster art.");
});

test("catalog health report surfaces validation buckets", () => {
  const { document } = createHarness();
  assertIncludes(document.querySelector("#validationStatus").textContent, "no blocking data errors", "Validation status should be visible.");
  assertIncludes(document.querySelector("#catalogHealthGrid").innerHTML, "Images", "Health grid should include image coverage.");
  assert(!document.querySelector("#catalogHealthList").innerHTML.includes("Lesser Nagua"), "Health list should not show resolved Lesser Nagua image coverage.");
});

test("retries image candidates before showing fallback initials", () => {
  const { document } = createHarness();
  const parent = new FakeElement("image-parent");
  const image = new FakeElement("image");
  image.parentElement = parent;
  image.dataset.candidates = JSON.stringify(["bad-one.png", "good-two.png"]);
  image.dataset.candidateIndex = "0";
  image.src = "bad-one.png";

  document.dispatch("error", { target: image });
  assert(image.src === "good-two.png", "Image retry did not advance to next candidate.");
  assert(image.dataset.candidateIndex === "1", "Image candidate index did not update.");
  assert(!image.removed, "Image should not be removed while candidates remain.");

  document.dispatch("error", { target: image });
  assert(parent.classList.contains("missing"), "Parent should show fallback state after final failure.");
  assert(image.removed, "Image should be removed after all candidates fail.");
  assert(document.querySelector("#taskGrid").innerHTML.includes("data-candidate-index=\"0\""), "Rendered images should start at first candidate.");
});

test("opens task detail drawer with score reasons and locations", () => {
  const { document } = createHarness();
  document.dispatch("click", {
    target: fakeClosestTarget("[data-detail-task]", { detailTask: "alchemical-hydra" })
  });

  assert(document.querySelector("#taskDrawer").classList.contains("open"), "Task drawer did not open.");
  assert(document.querySelector("#taskDrawerTitle").textContent === "Alchemical Hydra", "Task drawer title did not render.");
  assertIncludes(document.querySelector("#taskDrawerBody").innerHTML, "Recommendation", "Drawer should include recommendation details.");
  assertIncludes(document.querySelector("#taskDrawerBody").innerHTML, "Hydra Lair", "Drawer should include mapped atlas locations.");

  document.querySelector("#closeTaskDrawerButton").click();
  assert(!document.querySelector("#taskDrawer").classList.contains("open"), "Task drawer did not close.");
  assert(document.querySelector("#taskDrawer").getAttribute("aria-hidden") === "true", "Closed drawer should be hidden from assistive tech.");
});

test("switches tabs through nav buttons", () => {
  const { document } = createHarness();
  document.byClass.get("tab-button").find((button) => button.dataset.tab === "atlas").click();

  assert(document.querySelector("#atlasPanel").classList.contains("active"), "Atlas panel did not activate.");
  assert(!document.querySelector("#tasksPanel").classList.contains("active"), "Tasks panel did not deactivate.");
});

test("filters boss catalog by search", () => {
  const { document } = createHarness();
  document.querySelector("#slayerLevelInput").value = "99";
  document.querySelector("#slayerLevelInput").dispatch("input");
  document.querySelector("#taskMasterFilter").value = "all";
  document.querySelector("#bossFilter").checked = true;
  document.querySelector("#taskSearchInput").value = "hydra";
  document.querySelector("#taskSearchInput").dispatch("input");

  assertIncludes(document.querySelector("#taskGrid").innerHTML, "Alchemical Hydra");
  assertIncludes(document.querySelector("#taskResultCount").textContent, "task");
});

test("combines cannon and barrage task filters", () => {
  const { document } = createHarness();
  document.querySelector("#slayerLevelInput").value = "99";
  document.querySelector("#slayerLevelInput").dispatch("input");
  document.querySelector("#taskMasterFilter").value = "all";
  document.querySelector("#cannonFilter").checked = true;
  document.querySelector("#barrageFilter").checked = true;
  document.querySelector("#barrageFilter").dispatch("change");

  const grid = document.querySelector("#taskGrid").innerHTML;
  assertIncludes(grid, "Dust devils", "Cannon+barrage filter should include Dust devils.");
  assertIncludes(grid, "Smoke devils", "Cannon+barrage filter should include Smoke devils.");
  assert(!grid.includes("Bloodvelds"), "Cannon+barrage filter should exclude cannon-only tasks.");
});

test("selects boss assignment with short default count", () => {
  const { document } = createHarness();
  document.querySelector("#slayerLevelInput").value = "99";
  document.querySelector("#slayerLevelInput").dispatch("input");
  document.dispatch("click", {
    target: fakeClosestTarget("[data-current-task]", { currentTask: "alchemical-hydra" })
  });

  assert(document.querySelector("#currentTaskSelect").value === "alchemical-hydra", "Current task was not set.");
  assert(document.querySelector("#assignedInput").value === "3", "Boss assignment should default to 3 kills.");
  assert(document.querySelector("#currentTaskTitle").textContent === "Alchemical Hydra", "Current title did not update.");
});

test("tracks kills and task completion points", () => {
  const { document } = createHarness();
  document.querySelector("#slayerLevelInput").value = "99";
  document.querySelector("#slayerLevelInput").dispatch("input");
  document.querySelector("#masterSelect").value = "duradel";
  document.querySelector("#masterSelect").dispatch("change");
  document.dispatch("click", {
    target: fakeClosestTarget("[data-current-task]", { currentTask: "alchemical-hydra" })
  });
  document.querySelector("#addKillButton").click();
  assert(document.querySelector("#remainingCount").textContent === "2", "Kill counter did not decrement remaining count.");
  assert(document.querySelector("#progressPercent").textContent === "33%", "Progress percent did not update.");

  document.querySelector("#completeTaskButton").click();
  assert(document.querySelector("#streakInput").value === "10", "Task streak did not increment.");
  assert(document.querySelector("#pointsInput").value === "195", "Duradel 10th-task bonus points did not apply.");
  assert(document.querySelector("#currentTaskTitle").textContent === "No task selected", "Task was not cleared after completion.");
});

test("planner block list respects block cap", () => {
  const { document } = createHarness();
  document.querySelector("#slayerLevelInput").value = "99";
  document.querySelector("#slayerLevelInput").dispatch("input");

  ["dark-beasts", "drakes", "mithril-dragons", "adamant-dragons", "rune-dragons", "red-dragons", "blue-dragons"].forEach((taskId) => {
    document.dispatch("click", {
      target: fakeClosestTarget("[data-choice][data-task-id]", { taskId, choice: "block" })
    });
  });

  assert(document.querySelector("#blockSlotCount").textContent === "6 / 6", "Block cap should stop at six slots.");
  assert(!document.querySelector("#blockStack").innerHTML.includes("Blue dragons"), "Seventh block should not be added.");
});

test("loadout notes save to local storage", () => {
  const { document } = createHarness();
  document.querySelector("#loadoutTaskSelect").value = "vorkath";
  document.querySelector("#loadoutTaskSelect").dispatch("change");
  document.querySelector("#taskNoteInput").value = "Use dragonbane and crumble undead.";
  document.querySelector("#saveNoteButton").click();

  const saved = JSON.parse(storage.get("osrs-slayer-helper-v1"));
  assert(saved.notes.vorkath === "Use dragonbane and crumble undead.", "Task note was not saved.");
});

test("syncs public Hiscores into profile and account summary", async () => {
  const { context, document } = createHarness();
  const csv = buildHiscoresCsv(context);
  context.window.fetch = async (url) => {
    assertIncludes(url, "Public%20Player", "Sync should request the entered RSN.");
    return {
      ok: true,
      text: async () => csv
    };
  };

  document.querySelector("#rsnInput").value = "Public Player";
  await document.querySelector("#syncAccountButton").click();

  assert(document.querySelector("#slayerLevelInput").value === "87", "Hiscores sync should update Slayer level.");
  assert(Number(document.querySelector("#combatLevelInput").value) > 100, "Hiscores sync should update estimated combat.");
  assert(document.querySelector("#accountSyncBadge").textContent === "Synced", "Account badge should show synced state.");
  assertIncludes(document.querySelector("#accountSummary").innerHTML, "Alchemical Hydra", "Synced boss KC should render.");

  const saved = JSON.parse(storage.get("osrs-slayer-helper-v1"));
  assert(saved.account.username === "Public Player", "Synced username should save.");
  assert(saved.account.bosses["alchemical-hydra"].score === 321, "Synced boss KC should save.");
});

test("imports Hiscores CSV when direct sync is unavailable", () => {
  const { context, document } = createHarness();
  const csv = buildHiscoresCsv(context, {
    skills: {
      slayer: 94,
      attack: 99,
      strength: 99,
      defence: 99,
      hitpoints: 99,
      ranged: 99,
      prayer: 80,
      magic: 99
    },
    activities: {
      vorkath: 77
    }
  });

  document.querySelector("#rsnInput").value = "CSV Player";
  const input = document.querySelector("#hiscoresFileInput");
  input.files = [{ content: csv }];
  input.dispatch("change");

  assert(document.querySelector("#slayerLevelInput").value === "94", "CSV import should update Slayer level.");
  assertIncludes(document.querySelector("#accountSummary").innerHTML, "Vorkath", "CSV import should render boss KC.");
  const saved = JSON.parse(storage.get("osrs-slayer-helper-v1"));
  assert(saved.account.username === "CSV Player", "CSV import should preserve RSN.");
});

test("imports save files into profile and current task", () => {
  const { document } = createHarness();
  const imported = {
    profile: {
      combatLevel: 100,
      slayerLevel: 95,
      points: 777,
      streak: 49,
      goal: "gp",
      master: "konar"
    },
    currentTask: {
      taskId: "vorkath",
      assigned: 12,
      killed: 4
    },
    preferences: {
      drakes: "skip"
    },
    notes: {
      vorkath: "Imported note."
    }
  };

  const input = document.querySelector("#importFileInput");
  input.files = [{ content: JSON.stringify(imported) }];
  input.dispatch("change");

  assert(document.querySelector("#slayerLevelInput").value === "95", "Imported Slayer level did not apply.");
  assert(document.querySelector("#masterSelect").value === "konar", "Imported master did not apply.");
  assert(document.querySelector("#currentTaskSelect").value === "vorkath", "Imported current task did not apply.");
  assert(document.querySelector("#remainingCount").textContent === "8", "Imported task progress did not render.");
});

test("invalid import leaves current state intact", () => {
  const { document } = createHarness();
  const input = document.querySelector("#importFileInput");
  input.files = [{ content: "{ nope" }];
  input.dispatch("change");

  assert(document.querySelector("#toast").textContent === "Import failed", "Invalid import should show failure toast.");
  assert(document.querySelector("#slayerLevelInput").value === "70", "Invalid import should not change profile.");
  assert(document.querySelector("#currentTaskSelect").value === "", "Invalid import should not create a task.");
});

test("stored save data is normalized on startup", () => {
  const raw = JSON.stringify({
    profile: {
      combatLevel: 999,
      slayerLevel: -10,
      points: -50,
      streak: 123456,
      goal: "balanced",
      master: "fake-master"
    },
    currentTask: {
      taskId: "fake-task",
      assigned: 5000,
      killed: 6000
    },
    preferences: {
      "fake-task": "block",
      drakes: "delete",
      "dust-devils": "block"
    }
  });

  const { document } = createHarness({
    initialStorage: {
      "osrs-slayer-helper-v1": raw
    }
  });

  assert(document.querySelector("#combatLevelInput").value === "126", "Combat level should clamp high values.");
  assert(document.querySelector("#slayerLevelInput").value === "1", "Slayer level should clamp low values.");
  assert(document.querySelector("#pointsInput").value === "0", "Points should clamp low values.");
  assert(document.querySelector("#streakInput").value === "99999", "Streak should clamp high values.");
  assert(document.querySelector("#masterSelect").value === "nieve", "Invalid master should reset to default.");
  assert(document.querySelector("#currentTaskSelect").value === "", "Invalid current task should be cleared.");
  document.querySelector("#slayerLevelInput").value = "99";
  document.querySelector("#slayerLevelInput").dispatch("input");
  assertIncludes(document.querySelector("#blockStack").innerHTML, "Dust devils", "Valid saved preference should survive normalization.");
});

test("atlas zone and hotspot selection update details", () => {
  const { document } = createHarness();
  document.querySelector("#atlasZoneSelect").value = "wilderness";
  document.querySelector("#atlasZoneSelect").dispatch("change");
  assert(document.querySelector("#atlasLocationName").textContent === "Edgeville", "Atlas did not switch to zone first hotspot.");

  document.dispatch("click", {
    target: fakeClosestTarget("[data-location-id]", { locationId: "scorpion-pit" })
  });
  assert(document.querySelector("#atlasLocationName").textContent === "Scorpion Pit", "Atlas hotspot did not select.");
  assertIncludes(document.querySelector("#atlasLinkedTasks").innerHTML, "Scorpia");
});

test("atlas task filter narrows hotspots and supports drawer location jumps", () => {
  const { document } = createHarness();
  document.querySelector("#slayerLevelInput").value = "99";
  document.querySelector("#slayerLevelInput").dispatch("input");
  document.querySelector("#atlasTaskFilterInput").value = "hydra";
  document.querySelector("#atlasTaskFilterInput").dispatch("input");

  const hotspotList = document.querySelector("#atlasHotspotList").innerHTML;
  assertIncludes(hotspotList, "Hydra Lair", "Atlas task filter should keep Hydra locations visible.");
  assert(!hotspotList.includes("Catacombs"), "Atlas task filter should hide unrelated locations.");
  assertIncludes(document.querySelector("#atlasMap").innerHTML, "atlas-map-image", "Atlas should render a map image layer.");

  document.dispatch("click", {
    target: fakeClosestTarget("[data-atlas-zone][data-atlas-location]", {
      atlasZone: "kourend",
      atlasLocation: "hydra-lair"
    })
  });
  assert(document.querySelector("#atlasLocationName").textContent === "Hydra Lair", "Drawer location jump should select the atlas location.");
  assert(document.querySelector("#atlasTaskFilterInput").value === "", "Drawer location jump should clear atlas search.");
});

test("shared data validation layer reports no blocking errors", () => {
  const { context } = createHarness();
  const health = context.window.SLAYER_LOGIC.validateSlayerData(
    context.window.SLAYER_DATA,
    context.window.SLAYER_IMAGE_URLS
  );

  assert(health.errors.length === 0, "Validation layer should not report blocking data errors.");
  assert(!health.warnings.some((warning) => warning.code === "missing-resolved-image"), "Validation should not report missing image warnings.");
});

test("save export and reset controls do not throw", () => {
  const { document } = createHarness();
  document.querySelector("#exportButton").click();
  assert(createdDownloads === 1, "Export did not create a download.");

  document.querySelector("#slayerLevelInput").value = "99";
  document.querySelector("#slayerLevelInput").dispatch("input");
  document.querySelector("#resetButton").click();
  assert(document.querySelector("#slayerLevelInput").value === "70", "Reset did not restore default Slayer level.");
});

(async () => {
  let passed = 0;
  const failures = [];
  for (const { name, fn } of tests) {
    try {
      await fn();
      passed += 1;
      console.log(`PASS ${name}`);
    } catch (error) {
      failures.push({ name, error });
      console.error(`FAIL ${name}`);
      console.error(error.stack || error.message);
    }
  }

  console.log(JSON.stringify({ passed, failed: failures.length, total: tests.length }, null, 2));
  if (failures.length) process.exitCode = 1;
})();
