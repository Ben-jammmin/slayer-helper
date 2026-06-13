"use strict";

window.SLAYER_SHELL = (() => {
  function createShellController(options) {
    const { $, $$, icons } = options;
    let toastTimer;

    function installIcons() {
      $$("[data-icon]").forEach((node) => {
        const name = node.getAttribute("data-icon");
        node.innerHTML = icons[name] || "";
      });
      $("#saveProfileButton").innerHTML = icons.save;
      $("#resetButton").innerHTML = icons.trash;
      $("#clearTaskButton").innerHTML = icons.x;
      $("#saveNoteButton").innerHTML = icons.save;
      $("#closeTaskDrawerButton").innerHTML = icons.x;
    }

    function bindTabs() {
      $$(".tab-button").forEach((button) => {
        button.addEventListener("click", () => setTab(button.dataset.tab));
      });
    }

    function bindDelegatedActions(actions) {
      document.addEventListener("click", (event) => {
        const choiceButton = event.target.closest("[data-choice][data-task-id]");
        if (choiceButton) {
          actions.setPreference(choiceButton.dataset.taskId, choiceButton.dataset.choice);
        }

        const loadoutButton = event.target.closest("[data-loadout-task]");
        if (loadoutButton) {
          setTab("loadout");
          actions.selectLoadoutTask(loadoutButton.dataset.loadoutTask);
        }

        const currentButton = event.target.closest("[data-current-task]");
        if (currentButton) {
          actions.selectCurrentTask(currentButton.dataset.currentTask);
        }

        const detailButton = event.target.closest("[data-detail-task]");
        if (detailButton) {
          actions.openTaskDetail(detailButton.dataset.detailTask);
        }

        const atlasJumpButton = event.target.closest("[data-atlas-zone][data-atlas-location]");
        if (atlasJumpButton) {
          actions.closeTaskDetail();
          setTab("atlas");
          actions.jumpAtlas(atlasJumpButton.dataset.atlasZone, atlasJumpButton.dataset.atlasLocation);
        }

        const closeDetailButton = event.target.closest("[data-close-detail]");
        if (closeDetailButton) {
          actions.closeTaskDetail();
        }
      });
    }

    function bindEscapeToClose(isOpen, close) {
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && isOpen()) {
          close();
        }
      });
    }

    function setTab(tab) {
      $$(".tab-button").forEach((button) => {
        button.classList.toggle("active", button.dataset.tab === tab);
      });
      $$(".tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `${tab}Panel`);
      });
    }

    function showToast(message) {
      const toast = $("#toast");
      toast.textContent = message;
      toast.classList.add("visible");
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 1800);
    }

    function markReady() {
      const status = $("#appStatus");
      if (status) status.classList.add("hidden");
    }

    return {
      bindDelegatedActions,
      bindEscapeToClose,
      bindTabs,
      installIcons,
      markReady,
      setTab,
      showToast
    };
  }

  return {
    createShellController
  };
})();
