"use strict";

window.SLAYER_STORAGE = (() => {
  const { DEFAULT_STATE, STORAGE_KEY } = window.SLAYER_CONFIG;
  const { MASTER_DATA, CATALOG_DATA } = window.SLAYER_DATA;
  const { clampNumber } = window.SLAYER_LOGIC;

  function createDefaultState() {
    return structuredClone(DEFAULT_STATE);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeState(JSON.parse(raw)) : createDefaultState();
    } catch (error) {
      return createDefaultState();
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function clearState() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function normalizeState(candidate) {
    const merged = createDefaultState();
    if (candidate && typeof candidate === "object") {
      merged.profile = { ...merged.profile, ...(candidate.profile || {}) };
      merged.currentTask = { ...merged.currentTask, ...(candidate.currentTask || {}) };
      merged.preferences = { ...(candidate.preferences || {}) };
      merged.notes = { ...(candidate.notes || {}) };
      merged.account = { ...merged.account, ...(candidate.account || {}) };
    }

    if (!MASTER_DATA.some((master) => master.id === merged.profile.master)) {
      merged.profile.master = DEFAULT_STATE.profile.master;
    }
    if (merged.currentTask.taskId && !getTask(merged.currentTask.taskId)) {
      merged.currentTask.taskId = "";
    }
    merged.profile.combatLevel = clampNumber(merged.profile.combatLevel, 3, 126);
    merged.profile.slayerLevel = clampNumber(merged.profile.slayerLevel, 1, 99);
    merged.profile.points = clampNumber(merged.profile.points, 0, 99999);
    merged.profile.streak = clampNumber(merged.profile.streak, 0, 99999);
    merged.currentTask.assigned = clampNumber(merged.currentTask.assigned, 0, 999);
    merged.currentTask.killed = Math.min(clampNumber(merged.currentTask.killed, 0, 999), merged.currentTask.assigned || 999);
    merged.account.username = String(merged.account.username || "").trim();
    merged.account.source = String(merged.account.source || "");
    merged.account.lastSynced = String(merged.account.lastSynced || "");
    merged.account.combatLevel = clampNumber(merged.account.combatLevel, 0, 126);
    merged.account.slayerLevel = clampNumber(merged.account.slayerLevel, 0, 99);
    merged.account.skills = normalizeRecord(merged.account.skills);
    merged.account.bosses = normalizeRecord(merged.account.bosses);

    Object.keys(merged.preferences).forEach((taskId) => {
      if (!getTask(taskId) || !["skip", "block"].includes(merged.preferences[taskId])) {
        delete merged.preferences[taskId];
      }
    });

    return merged;
  }

  function getTask(taskId) {
    return CATALOG_DATA.find((task) => task.id === taskId);
  }

  function normalizeRecord(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? { ...value } : {};
  }

  return {
    clearState,
    createDefaultState,
    loadState,
    normalizeState,
    saveState
  };
})();
