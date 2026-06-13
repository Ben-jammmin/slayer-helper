"use strict";

window.SLAYER_PERSISTENCE = (() => {
  const { CATALOG_DATA } = window.SLAYER_DATA;
  const STORAGE = window.SLAYER_STORAGE;
  const UI = window.SLAYER_UI;

  function createPersistenceController(options) {
    const {
      $,
      getState,
      renderAll,
      resetLoadoutSelection,
      saveState,
      selectLoadoutTask,
      setState,
      showToast,
      syncAssignmentControls,
      syncProfileControls,
      trackError = () => undefined,
      trackEvent = () => undefined
    } = options;

    function bind() {
      $("#exportButton").addEventListener("click", exportSave);
      $("#importButton").addEventListener("click", () => $("#importFileInput").click());
      $("#importFileInput").addEventListener("change", importSave);
      $("#resetButton").addEventListener("click", resetSave);
    }

    function exportSave() {
      UI.downloadJson("slayer-helper-save.json", getState());
      trackEvent("Save exported", summarizeState(getState()));
      showToast("Save exported");
    }

    function importSave(event) {
      const [file] = event.target.files;
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(reader.result);
          setState(STORAGE.normalizeState(imported));
          selectLoadoutTask(getState().currentTask.taskId || CATALOG_DATA[0].id, { render: false });
          syncProfileControls();
          syncAssignmentControls();
          saveState();
          renderAll();
          trackEvent("Save imported", summarizeState(getState()));
          showToast("Save imported");
        } catch (error) {
          trackError(error, "Save import failed", { action: "save-import" });
          showToast("Import failed");
        }
        event.target.value = "";
      };
      reader.readAsText(file);
    }

    function resetSave() {
      const shouldReset = window.confirm("Reset Slayer Helper save data on this browser?");
      if (!shouldReset) return;
      setState(STORAGE.createDefaultState());
      resetLoadoutSelection();
      STORAGE.clearState();
      syncProfileControls();
      syncAssignmentControls();
      renderAll();
      trackEvent("Save reset");
      showToast("Save reset");
    }

    return {
      bind
    };
  }

  return {
    createPersistenceController
  };

  function summarizeState(state) {
    return {
      hasCurrentTask: Boolean(state.currentTask.taskId),
      preferences: Object.keys(state.preferences || {}).length,
      notes: Object.keys(state.notes || {}).length,
      hasAccount: Boolean(state.account.username || state.account.lastSynced)
    };
  }
})();
