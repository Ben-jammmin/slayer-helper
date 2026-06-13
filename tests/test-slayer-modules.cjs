const vm = require("node:vm");
const { RUNTIME_SCRIPT_FILES, runScriptsInContext } = require("./test-utils.cjs");

const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertIncludes(haystack, needle, message) {
  assert(String(haystack).includes(needle), message || `Expected "${needle}" in "${haystack}"`);
}

function assertThrows(fn, message) {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error(message || "Expected function to throw.");
}

async function assertRejects(fn, message) {
  try {
    await fn();
  } catch (error) {
    return error;
  }
  throw new Error(message || "Expected function to reject.");
}

function createModuleContext(initialStorage = {}) {
  const storage = new Map(Object.entries(initialStorage).map(([key, value]) => [key, String(value)]));
  const context = {
    console,
    structuredClone,
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: (key) => storage.delete(key)
    },
    window: {}
  };
  context.window.window = context.window;

  vm.createContext(context);
  runScriptsInContext(vm, context, RUNTIME_SCRIPT_FILES);

  return { context, storage };
}

function buildHiscoresCsv(sync, overrides = {}) {
  const skillLines = sync.HISCORE_SKILLS.map((skill, index) => {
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

  const activityLines = sync.HISCORE_ACTIVITY_ROWS.map((activity, index) => {
    const score = overrides.activities?.[activity.id] ?? (activity.id === "vorkath" ? 77 : -1);
    return score >= 0 ? `${index + 1},${score}` : "-1,-1";
  });

  return [...skillLines, ...activityLines].join("\n");
}

function createControllerElement(value = "") {
  const classes = new Set();
  return {
    checked: Boolean(value),
    value: String(value || ""),
    textContent: "",
    innerHTML: "",
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
      toggle: (name, force) => {
        const shouldAdd = force === undefined ? !classes.has(name) : Boolean(force);
        if (shouldAdd) classes.add(name);
        else classes.delete(name);
        return shouldAdd;
      }
    },
    addEventListener: () => undefined
  };
}

function createControllerElements(initial) {
  const elements = {
    taskResultCount: createControllerElement(),
    taskGrid: createControllerElement()
  };
  Object.entries(initial).forEach(([key, value]) => {
    elements[key] = createControllerElement(typeof value === "boolean" ? "" : value);
    elements[key].checked = Boolean(value);
  });
  return elements;
}

test("sync parser builds encoded official Hiscores URLs", () => {
  const { context } = createModuleContext();
  const url = context.window.SLAYER_SYNC.buildHiscoresUrl("A Cool RSN");
  assertIncludes(url, "player=A%20Cool%20RSN", "RSN should be URL encoded.");
});

test("sync parser maps skills, estimated combat, and boss kill counts", () => {
  const { context } = createModuleContext();
  const sync = context.window.SLAYER_SYNC;
  const account = sync.parseOfficialHiscores("CSV Player", buildHiscoresCsv(sync), "2026-06-11T12:00:00.000Z");

  assert(account.username === "CSV Player", "Parsed account should keep username.");
  assert(account.slayerLevel === 87, "Parsed Slayer level should come from skill rows.");
  assert(account.combatLevel > 100, "Combat estimate should use combat skills.");
  assert(account.bosses.vorkath.score === 77, "Vorkath boss KC should be parsed.");
  assert(!account.bosses["alchemical-hydra"], "Unranked boss entries should not be included in boss summary.");
});

test("sync parser rejects short Hiscores files", () => {
  const { context } = createModuleContext();
  assertThrows(
    () => context.window.SLAYER_SYNC.parseOfficialHiscores("Short", "1,99,13034431"),
    "Short Hiscores CSV should be rejected."
  );
});

test("sync fetch supports injectable fetch and handles failed responses", async () => {
  const { context } = createModuleContext();
  const sync = context.window.SLAYER_SYNC;
  const csv = buildHiscoresCsv(sync);
  const account = await sync.fetchOfficialHiscores("Fetch Player", async (url) => {
    assertIncludes(url, "Fetch%20Player", "Fetch URL should include encoded player name.");
    return { ok: true, text: async () => csv };
  });

  assert(account.username === "Fetch Player", "Injected fetch should parse account data.");
  await assertRejects(
    async () => sync.fetchOfficialHiscores("Missing", async () => ({ ok: false, status: 404 })),
    "Failed Hiscores response should throw."
  );
});

test("logic scoring explains preferences and bossing goals", () => {
  const { context } = createModuleContext();
  const { SLAYER_DATA, SLAYER_LOGIC } = context.window;
  const task = SLAYER_DATA.CATALOG_DATA.find((item) => item.id === "alchemical-hydra");
  const profile = { combatLevel: 126, slayerLevel: 99, goal: "bossing", master: "konar" };
  const base = SLAYER_LOGIC.scoreTaskBreakdown(task, profile, "do");
  const blocked = SLAYER_LOGIC.scoreTaskBreakdown(task, profile, "block");

  assert(base.score > blocked.score, "Blocked preference should reduce score.");
  assert(base.factors.some((factor) => factor.label === "Boss route"), "Bossing breakdown should include boss route factor.");
  assert(blocked.factors.some((factor) => factor.label === "Blocked"), "Blocked breakdown should include blocked factor.");
});

test("logic validation and missing-content report stay non-blocking", () => {
  const { context } = createModuleContext();
  const { SLAYER_DATA, SLAYER_IMAGE_URLS, SLAYER_LOGIC } = context.window;
  const validation = SLAYER_LOGIC.validateSlayerData(SLAYER_DATA, SLAYER_IMAGE_URLS);
  const report = SLAYER_LOGIC.buildMissingContentReport(SLAYER_DATA, SLAYER_IMAGE_URLS);

  assert(validation.errors.length === 0, "Catalog should have no blocking validation errors.");
  assert(report.missingImages.length === 0, "All catalog tasks should have resolved thumbnail URLs.");
  assert(report.missingLocations.length === 0, "All catalog tasks should have atlas location coverage.");
  assert(report.missingWiki.length === 0, "Valid short wiki page names should not be flagged.");
  assert(report.healthScore === 100, "Content health should be complete.");
});

test("logic validation catches schema drift", () => {
  const { context } = createModuleContext();
  const badData = JSON.parse(JSON.stringify(context.window.SLAYER_DATA));
  const badImages = { ...context.window.SLAYER_IMAGE_URLS };
  badData.MASTER_DATA[0].bias.gp = 99;
  badData.CATALOG_DATA[0].ratings.xp = 9;
  badData.CATALOG_DATA[1].cannon = "yes";
  badData.CATALOG_DATA.find((task) => task.isBoss).assignmentRange = "40-3";
  badData.LOCATION_DATA[0].hotspots[0].x = 2000;
  badImages[badData.CATALOG_DATA[0].id] = "not-a-url";

  const validation = context.window.SLAYER_LOGIC.validateSlayerData(badData, badImages);
  const codes = validation.errors.map((error) => error.code);
  assert(codes.includes("bad-master-bias"), "Schema should validate master goal bias.");
  assert(codes.includes("bad-ratings"), "Schema should validate rating ranges.");
  assert(codes.includes("bad-task-flags"), "Schema should validate task booleans.");
  assert(codes.includes("bad-boss-metadata"), "Schema should validate boss assignment ranges.");
  assert(codes.includes("hotspot-out-of-bounds"), "Schema should validate atlas coordinate bounds.");
  assert(codes.includes("bad-image-url"), "Schema should validate resolved image URLs.");
});

test("assignment helpers size boss tasks and streak rewards", () => {
  const { context } = createModuleContext();
  const { SLAYER_ASSIGNMENT, SLAYER_DATA } = context.window;
  const hydra = SLAYER_DATA.CATALOG_DATA.find((task) => task.id === "alchemical-hydra");
  const scurrius = SLAYER_DATA.CATALOG_DATA.find((task) => task.id === "scurrius");
  const duradel = SLAYER_DATA.MASTER_DATA.find((master) => master.id === "duradel");

  assert(SLAYER_ASSIGNMENT.suggestAssignmentSize(hydra) === 3, "Boss Slayer tasks should default to short assignments.");
  assert(SLAYER_ASSIGNMENT.suggestAssignmentSize(scurrius) === 10, "Boss alternatives should default to 10 kills.");
  assert(SLAYER_ASSIGNMENT.nextMilestone(9) === 10, "Ninth streak should point at task 10.");
  assert(SLAYER_ASSIGNMENT.pointsForCompletion(duradel, 10) === duradel.points * 5, "Tenth-task bonus should be five times base points.");
  assert(SLAYER_ASSIGNMENT.pointsForCompletion(duradel, 50) === duradel.points * 15, "Fiftieth-task bonus should be fifteen times base points.");
  assert(SLAYER_ASSIGNMENT.pointsForCompletion(duradel, 100) === duradel.points * 25, "Hundredth-task bonus should be twenty-five times base points.");
  assert(SLAYER_ASSIGNMENT.pointsForCompletion(duradel, 250) === duradel.points * 35, "Two-hundred-fiftieth-task bonus should be thirty-five times base points.");
  assert(SLAYER_ASSIGNMENT.pointsForCompletion(duradel, 1000) === duradel.points * 50, "Thousandth-task bonus should be fifty times base points.");
});

test("data split assembles expected catalog buckets", () => {
  const { context } = createModuleContext();
  const { SLAYER_DATA } = context.window;

  assert(SLAYER_DATA.TASK_DATA.length > 0, "Core task data should load.");
  assert(SLAYER_DATA.SUPPLEMENTAL_TASK_DATA.length > 0, "Supplemental task data should load.");
  assert(SLAYER_DATA.BOSS_TASK_DATA.length === 40, "Boss task data should keep expected coverage.");
  assert(SLAYER_DATA.REGULAR_TASK_DATA.length === SLAYER_DATA.TASK_DATA.length + SLAYER_DATA.SUPPLEMENTAL_TASK_DATA.length, "Regular catalog should assemble core and supplemental tasks.");
  assert(SLAYER_DATA.CATALOG_DATA.length === SLAYER_DATA.REGULAR_TASK_DATA.length + SLAYER_DATA.BOSS_TASK_DATA.length, "Full catalog should assemble regular and boss tasks.");
});

test("ui helpers escape option, empty, and pill text", () => {
  const { context } = createModuleContext();
  const { SLAYER_UI } = context.window;
  const optionHtml = SLAYER_UI.renderOptions([{ id: "x<1", name: "A & B" }], (item) => item.id, (item) => item.name);
  const emptyHtml = SLAYER_UI.renderEmptyState("Nothing <here>", true);
  const pillsHtml = SLAYER_UI.renderPills(["One & two"]);

  assertIncludes(optionHtml, "x&lt;1", "Option values should be escaped.");
  assertIncludes(optionHtml, "A &amp; B", "Option labels should be escaped.");
  assertIncludes(emptyHtml, "compact-empty", "Compact empty state should include compact class.");
  assertIncludes(emptyHtml, "Nothing &lt;here&gt;", "Empty text should be escaped.");
  assertIncludes(pillsHtml, "One &amp; two", "Pill text should be escaped.");
});

test("ui download helper centralizes text and json exports", () => {
  const { context } = createModuleContext();
  let downloads = 0;
  let revoked = "";
  context.Blob = class {
    constructor(parts, options) {
      this.parts = parts;
      this.type = options.type;
    }
  };
  context.URL = {
    createObjectURL: (blob) => {
      assert(blob.type === "application/json", "JSON downloads should set the content type.");
      assert(blob.parts[0].includes("\"ok\": true"), "JSON downloads should serialize payloads.");
      return "blob:test";
    },
    revokeObjectURL: (url) => {
      revoked = url;
    }
  };
  context.document = {
    createElement: () => ({
      click: () => {
        downloads += 1;
      }
    })
  };

  context.window.SLAYER_UI.downloadJson("test.json", { ok: true });
  assert(downloads === 1, "Download helper should click a generated anchor.");
  assert(revoked === "blob:test", "Download helper should revoke object URLs.");
});

test("task controller filters catalog by search and combat flags", () => {
  const { context } = createModuleContext();
  const elements = createControllerElements({
    taskSearchInput: "hydra",
    taskMasterFilter: "all",
    taskSortSelect: "score",
    bossFilter: false,
    cannonFilter: false,
    barrageFilter: false,
    superiorFilter: false
  });
  const controller = context.window.SLAYER_TASKS.createTasksController({
    $: (selector) => elements[selector.slice(1)],
    getState: () => ({
      profile: { combatLevel: 126, slayerLevel: 99, goal: "bossing", master: "konar" },
      preferences: {}
    })
  });

  assert(controller.getFilteredTasks().some((task) => task.id === "alchemical-hydra"), "Hydra search should include Alchemical Hydra.");

  elements.taskSearchInput.value = "";
  elements.cannonFilter.checked = true;
  elements.barrageFilter.checked = true;
  const cannonBarrage = controller.getFilteredTasks().map((task) => task.id);
  assert(cannonBarrage.includes("dust-devils"), "Cannon+barrage filter should include Dust devils.");
  assert(cannonBarrage.includes("smoke-devils"), "Cannon+barrage filter should include Smoke devils.");
  assert(!cannonBarrage.includes("bloodvelds"), "Cannon+barrage filter should exclude cannon-only tasks.");
});

test("planner controller returns only valid blocked tasks", () => {
  const { context } = createModuleContext();
  const controller = context.window.SLAYER_PLANNER.createPlannerController({
    $: () => null,
    getState: () => ({
      profile: { slayerLevel: 99, master: "duradel" },
      preferences: {
        drakes: "block",
        "fake-task": "block",
        wyrms: "skip"
      }
    })
  });
  const blockedIds = controller.getBlockedTasks().map((task) => task.id);
  assert(blockedIds.length === 1 && blockedIds[0] === "drakes", "Planner should return only valid blocked tasks.");
});

test("shell controller marks app ready and shows toast", () => {
  const { context } = createModuleContext();
  const appStatus = createControllerElement();
  const toast = createControllerElement();
  context.window.clearTimeout = () => undefined;
  context.window.setTimeout = (fn) => {
    fn();
    return 1;
  };

  const shell = context.window.SLAYER_SHELL.createShellController({
    $: (selector) => ({ appStatus, toast })[selector.slice(1)],
    $$: () => [],
    icons: {}
  });
  shell.markReady();
  assert(appStatus.classList.contains("hidden"), "Shell should hide loading status when app is ready.");

  shell.showToast("Saved");
  assert(toast.textContent === "Saved", "Shell toast should write the message.");
  assert(!toast.classList.contains("visible"), "Immediate fake timer should clear visible toast class.");
});

test("logger stores live entries and trims old records", () => {
  const { context, storage } = createModuleContext();
  const logger = context.window.SLAYER_LOGGER.createLogger({
    storage: context.localStorage,
    now: () => "2026-06-12T12:00:00.000Z",
    maxEntries: 2
  });
  let notifications = 0;
  const unsubscribe = logger.subscribe(() => {
    notifications += 1;
  });

  logger.info("App ready", { catalog: 91 }, "startup");
  logger.warn("Slow image fallback", { task: "hydra" }, "media");
  logger.trackError(new Error("Broken import"), "Save import failed", "save", { action: "import" });

  const entries = logger.getEntries();
  assert(entries.length === 2, "Logger should trim to the configured max entry count.");
  assert(entries[0].level === "error", "Newest error should be first.");
  assert(entries[0].detail.error.includes("Broken import"), "Tracked errors should serialize the error message.");
  assert(storage.get(context.window.SLAYER_LOGGER.STORAGE_KEY).includes("Save import failed"), "Logger should persist entries.");
  assert(JSON.parse(logger.exportJson()).entries.length === 2, "Export should include current entries.");

  logger.clear();
  assert(logger.getEntries().length === 0, "Logger clear should remove entries.");
  assert(notifications >= 5, "Logger subscribers should receive live updates.");
  unsubscribe();
});

test("diagnostics controller renders and filters live logs", () => {
  const { context } = createModuleContext();
  const logger = context.window.SLAYER_LOGGER.createLogger({
    storage: context.localStorage,
    now: () => "2026-06-12T12:00:00.000Z"
  });
  const elements = createControllerElements({
    logLevelFilter: "all",
    logSearchInput: "",
    logCountBadge: "",
    logList: "",
    exportLogsButton: "",
    clearLogsButton: ""
  });
  let toastMessage = "";
  const diagnostics = context.window.SLAYER_DIAGNOSTICS.createDiagnosticsController({
    $: (selector) => elements[selector.slice(1)],
    logger,
    showToast: (message) => {
      toastMessage = message;
    }
  });

  logger.info("App ready", { tasks: 91 }, "startup");
  logger.error("Import failed", { action: "save-import" }, "save");
  diagnostics.render();
  assert(elements.logCountBadge.textContent === "2", "Diagnostics count should include all logs.");
  assertIncludes(elements.logList.innerHTML, "App ready", "Diagnostics should render info logs.");
  assertIncludes(elements.logList.innerHTML, "Import failed", "Diagnostics should render error logs.");

  elements.logLevelFilter.value = "error";
  diagnostics.render();
  assertIncludes(elements.logList.innerHTML, "Import failed", "Error filter should keep errors.");
  assert(!elements.logList.innerHTML.includes("App ready"), "Error filter should hide info logs.");

  diagnostics.clearLogs();
  assert(logger.getEntries().length === 0, "Diagnostics clear should clear logger state.");
  assert(toastMessage === "Logs cleared", "Diagnostics clear should show a toast.");
});

test("storage normalization clamps account and profile state", () => {
  const { context } = createModuleContext();
  const normalized = context.window.SLAYER_STORAGE.normalizeState({
    profile: {
      combatLevel: 999,
      slayerLevel: -10,
      points: -50,
      streak: 123456,
      master: "fake-master"
    },
    currentTask: {
      taskId: "fake-task",
      assigned: 5000,
      killed: 6000
    },
    preferences: {
      drakes: "delete",
      "dust-devils": "block"
    },
    account: {
      username: "  Test Rsn  ",
      combatLevel: 999,
      slayerLevel: 200,
      bosses: {
        vorkath: { score: 10 }
      }
    }
  });

  assert(normalized.profile.combatLevel === 126, "Combat should clamp high.");
  assert(normalized.profile.slayerLevel === 1, "Slayer should clamp low.");
  assert(normalized.profile.master === "nieve", "Invalid master should reset.");
  assert(normalized.currentTask.taskId === "", "Invalid current task should clear.");
  assert(normalized.preferences["dust-devils"] === "block", "Valid preference should survive.");
  assert(!normalized.preferences.drakes, "Invalid preference value should be removed.");
  assert(normalized.account.username === "Test Rsn", "Account username should trim.");
  assert(normalized.account.combatLevel === 126, "Account combat should clamp.");
  assert(normalized.account.slayerLevel === 99, "Account Slayer should clamp.");
});

test("storage loadState recovers from malformed local saves", () => {
  const { context } = createModuleContext({
    "osrs-slayer-helper-v1": "{ nope"
  });
  const state = context.window.SLAYER_STORAGE.loadState();

  assert(state.profile.slayerLevel === 70, "Malformed save should fall back to default state.");
  assert(state.account.username === "", "Malformed save should reset account state.");
});

test("media URL generation prefers resolved thumbnails and keeps fallbacks", () => {
  const { context } = createModuleContext();
  const { SLAYER_DATA, SLAYER_MEDIA } = context.window;
  const hydra = SLAYER_DATA.CATALOG_DATA.find((task) => task.id === "alchemical-hydra");
  const nagua = SLAYER_DATA.CATALOG_DATA.find((task) => task.id === "lesser-nagua");
  const hydraUrls = SLAYER_MEDIA.monsterImageUrls(hydra);
  const naguaUrls = SLAYER_MEDIA.monsterImageUrls(nagua);

  assertIncludes(hydraUrls[0], "oldschool.runescape.wiki/images/thumb", "Resolved thumbnail should be first.");
  assert(hydraUrls.some((url) => url.includes("Special:FilePath")), "Resolved tasks should still keep FilePath fallbacks.");
  assert(naguaUrls.some((url) => url.includes("Lesser_Nagua.png")), "Missing thumbnail task should keep explicit image fallback.");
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
