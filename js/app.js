"use strict";

const SLAYER_DATA = requireGlobal("SLAYER_DATA", "Slayer data failed to load. Include data/index.js before js/app.js.");

const {
  MASTER_DATA,
  CATALOG_DATA,
  LOCATION_DATA
} = SLAYER_DATA;
const {
  SLAYER_CONFIG,
  SLAYER_LOGGER,
  SLAYER_LOGIC,
  SLAYER_MEDIA,
  SLAYER_STORAGE,
  SLAYER_ACCOUNT,
  SLAYER_UI,
  SLAYER_SHELL,
  SLAYER_PROFILE,
  SLAYER_DETAIL,
  SLAYER_ATLAS,
  SLAYER_PLANNER,
  SLAYER_TASKS,
  SLAYER_LOADOUT,
  SLAYER_ASSIGNMENT,
  SLAYER_PERSISTENCE,
  SLAYER_DIAGNOSTICS
} = requireHelpers([
  "SLAYER_CONFIG",
  "SLAYER_LOGGER",
  "SLAYER_LOGIC",
  "SLAYER_MEDIA",
  "SLAYER_STORAGE",
  "SLAYER_ACCOUNT",
  "SLAYER_UI",
  "SLAYER_SHELL",
  "SLAYER_PROFILE",
  "SLAYER_DETAIL",
  "SLAYER_ATLAS",
  "SLAYER_PLANNER",
  "SLAYER_TASKS",
  "SLAYER_LOADOUT",
  "SLAYER_ASSIGNMENT",
  "SLAYER_PERSISTENCE",
  "SLAYER_DIAGNOSTICS"
]);
const { ICONS } = SLAYER_CONFIG;
const { buildTaskLocationIndex } = SLAYER_LOGIC;
const TASK_LOCATION_INDEX = buildTaskLocationIndex(LOCATION_DATA);

let state = SLAYER_STORAGE.loadState();

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
SLAYER_LOGGER.install({
  windowRef: window,
  consoleRef: window.console,
  captureConsole: true
});
const shell = SLAYER_SHELL.createShellController({
  $,
  $$,
  icons: ICONS
});
const showToast = shell.showToast;
const diagnostics = SLAYER_DIAGNOSTICS.createDiagnosticsController({
  $,
  logger: SLAYER_LOGGER,
  showToast
});
const accountSync = SLAYER_ACCOUNT.createAccountSyncController({
  $,
  getState: () => state,
  setState: (nextState) => {
    state = nextState;
  },
  saveState,
  syncProfileControls: () => profile.syncControls(),
  trackError: (error, message, detail) => SLAYER_LOGGER.trackError(error, message, "sync", detail),
  trackEvent: (message, detail) => SLAYER_LOGGER.info(message, detail, "sync"),
  renderAll,
  showToast
});
let profile;
const taskDetail = SLAYER_DETAIL.createTaskDetailController({
  $,
  getState: () => state,
  getTask,
  taskLocationIndex: TASK_LOCATION_INDEX
});
const atlas = SLAYER_ATLAS.createAtlasController({
  $,
  getTask,
  locations: LOCATION_DATA
});
const planner = SLAYER_PLANNER.createPlannerController({
  $,
  getState: () => state
});
const taskCatalog = SLAYER_TASKS.createTasksController({
  $,
  getState: () => state
});
const loadout = SLAYER_LOADOUT.createLoadoutController({
  $,
  getState: () => state,
  getTask,
  saveState
});
profile = SLAYER_PROFILE.createProfileController({
  $,
  accountSync,
  getState: () => state,
  renderAll,
  saveState,
  showToast
});
const assignment = SLAYER_ASSIGNMENT.createAssignmentController({
  $,
  getBlockedTasks: () => planner.getBlockedTasks(),
  getMaster,
  getState: () => state,
  getTask,
  renderAll,
  saveState,
  selectLoadoutTask: (taskId, options) => loadout.selectTask(taskId, options),
  showToast,
  syncProfileControls: () => profile.syncControls()
});
const persistence = SLAYER_PERSISTENCE.createPersistenceController({
  $,
  getState: () => state,
  renderAll,
  resetLoadoutSelection: () => loadout.resetSelection(),
  saveState,
  selectLoadoutTask: (taskId, options) => loadout.selectTask(taskId, options),
  setState: (nextState) => {
    state = nextState;
  },
  showToast,
  syncAssignmentControls: () => assignment.syncControls(),
  syncProfileControls: () => profile.syncControls(),
  trackError: (error, message, detail) => SLAYER_LOGGER.trackError(error, message, "save", detail),
  trackEvent: (message, detail) => SLAYER_LOGGER.info(message, detail, "save")
});

document.addEventListener("DOMContentLoaded", startApp);

// Startup
function startApp() {
  try {
    init();
  } catch (error) {
    SLAYER_LOGGER.trackError(error, "App startup failed", "startup");
    throw error;
  }
}

function init() {
  SLAYER_LOGGER.info("App startup", {
    catalog: CATALOG_DATA.length,
    locations: LOCATION_DATA.length
  }, "startup");
  shell.installIcons();
  populateSelects();
  bindEvents();
  profile.syncControls();
  assignment.syncControls();
  loadout.selectTask(state.currentTask.taskId || CATALOG_DATA[0].id, { render: false });
  renderAll();
  SLAYER_LOGGER.info("App ready", {
    tasks: CATALOG_DATA.length,
    hotspots: LOCATION_DATA.reduce((total, zone) => total + zone.hotspots.length, 0)
  }, "startup");
  shell.markReady();
}

function populateSelects() {
  const masterOptions = SLAYER_UI.renderOptions(MASTER_DATA, (master) => master.id, (master) => master.name);
  $("#masterSelect").innerHTML = masterOptions;
  $("#taskMasterFilter").innerHTML = `<option value="all">All masters</option>${masterOptions}`;

  const taskOptions = CATALOG_DATA
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((task) => ({ id: task.id, name: task.name }));
  const taskOptionHtml = SLAYER_UI.renderOptions(taskOptions, (task) => task.id, (task) => task.name);
  $("#currentTaskSelect").innerHTML = `<option value="">No active task</option>${taskOptionHtml}`;
  $("#loadoutTaskSelect").innerHTML = taskOptionHtml;
  atlas.populateSelects();
}

// Event binding
function bindEvents() {
  shell.bindTabs();
  bindControllers(profile, assignment, taskCatalog, loadout, persistence, diagnostics);
  shell.bindDelegatedActions({
    closeTaskDetail: () => taskDetail.close(),
    jumpAtlas: (zoneId, locationId) => atlas.jumpTo(zoneId, locationId),
    openTaskDetail: (taskId) => taskDetail.open(taskId),
    selectCurrentTask: (taskId) => assignment.selectTask(taskId),
    selectLoadoutTask: (taskId) => loadout.selectTask(taskId),
    setPreference
  });
  bindImageFallbacks();
  bindDetailDrawer();
  bindAtlas();
  shell.bindEscapeToClose(() => taskDetail.isOpen(), () => taskDetail.close());
}

function bindImageFallbacks() {
  SLAYER_MEDIA.bindImageFallbacks(document);
}

function bindDetailDrawer() {
  taskDetail.bind();
}

function bindAtlas() {
  atlas.bind();
}

// Rendering
function renderAll() {
  renderControllers(profile, assignment, taskCatalog, planner, loadout, atlas, taskDetail, diagnostics);
}

function bindControllers(...controllers) {
  controllers.forEach((controller) => controller.bind?.());
}

function renderControllers(...controllers) {
  controllers.forEach((controller) => controller.render?.());
}

function setPreference(taskId, choice) {
  if (choice === "do") {
    delete state.preferences[taskId];
  } else {
    if (choice === "block" && planner.getBlockedTasks().length >= 6 && state.preferences[taskId] !== "block") {
      showToast("Block list is full");
      return;
    }
    state.preferences[taskId] = choice;
  }
  SLAYER_LOGGER.info("Task preference changed", { taskId, choice }, "planner");
  saveState();
  renderAll();
}

function getTask(taskId) {
  return CATALOG_DATA.find((task) => task.id === taskId);
}

function getMaster(masterId) {
  return MASTER_DATA.find((master) => master.id === masterId) || MASTER_DATA[0];
}

function saveState() {
  SLAYER_STORAGE.saveState(state);
}

function requireHelpers(names) {
  return Object.fromEntries(names.map((name) => [
    name,
    requireGlobal(name, "Slayer helpers failed to load. Include the js modules before js/app.js.")
  ]));
}

function requireGlobal(name, message) {
  if (!window[name]) {
    throw new Error(`${message} Missing ${name}.`);
  }
  return window[name];
}
