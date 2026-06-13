"use strict";

window.SLAYER_PROFILE = (() => {
  const {
    MASTER_DATA,
    CATALOG_DATA
  } = window.SLAYER_DATA;
  const {
    clampNumber,
    escapeHtml,
    recommendMaster: recommendMasterForProfile
  } = window.SLAYER_LOGIC;

  function createProfileController(options) {
    const {
      $,
      accountSync,
      getState,
      renderAll,
      saveState,
      showToast
    } = options;

    function bind() {
      ["combatLevelInput", "slayerLevelInput", "pointsInput", "streakInput"].forEach((id) => {
        $(`#${id}`).addEventListener("input", updateFromControls);
      });
      accountSync.bind();
      $("#goalSelect").addEventListener("change", updateFromControls);
      $("#masterSelect").addEventListener("change", updateFromControls);
      $("#saveProfileButton").addEventListener("click", () => {
        saveState();
        showToast("Profile saved");
      });
    }

    function syncControls() {
      const { profile } = getState();
      $("#combatLevelInput").value = profile.combatLevel;
      $("#slayerLevelInput").value = profile.slayerLevel;
      $("#pointsInput").value = profile.points;
      $("#streakInput").value = profile.streak;
      $("#goalSelect").value = profile.goal;
      $("#masterSelect").value = profile.master;
      $("#taskMasterFilter").value = profile.master;
      accountSync.syncControls();
    }

    function updateFromControls() {
      const state = getState();
      state.profile = {
        combatLevel: clampNumber($("#combatLevelInput").value, 3, 126),
        slayerLevel: clampNumber($("#slayerLevelInput").value, 1, 99),
        points: clampNumber($("#pointsInput").value, 0, 99999),
        streak: clampNumber($("#streakInput").value, 0, 99999),
        goal: $("#goalSelect").value,
        master: $("#masterSelect").value
      };
      saveState();
      renderAll();
    }

    function render() {
      accountSync.render();
      renderMaster();
    }

    function renderMaster() {
      const state = getState();
      const recommendation = recommendMasterForProfile(MASTER_DATA, CATALOG_DATA, state.profile);
      const selectedMaster = getMaster(state.profile.master);
      $("#recommendedMasterName").textContent = recommendation.master.name;
      $("#recommendedMasterReason").textContent = recommendation.reason;
      $("#masterScoreBadge").textContent = `${recommendation.score} fit`;
      $("#selectedMasterMeta").innerHTML = [
        `<span>${escapeHtml(selectedMaster.location)}</span>`,
        `<span>${selectedMaster.points} pts per task</span>`,
        `<span>Requires ${selectedMaster.combat} combat, ${selectedMaster.slayer} Slayer</span>`,
        `<span>${escapeHtml(selectedMaster.tone)}</span>`
      ].join("");
    }

    return {
      bind,
      render,
      syncControls
    };
  }

  function getMaster(masterId) {
    return MASTER_DATA.find((master) => master.id === masterId) || MASTER_DATA[0];
  }

  return {
    createProfileController
  };
})();
