"use strict";

window.SLAYER_PLANNER = (() => {
  const {
    MASTER_DATA,
    REGULAR_TASK_DATA,
    CATALOG_DATA
  } = window.SLAYER_DATA;
  const {
    blockValue,
    buildMissingContentReport,
    escapeHtml,
    validateSlayerData
  } = window.SLAYER_LOGIC;

  const DATA_HEALTH = validateSlayerData(window.SLAYER_DATA, window.SLAYER_IMAGE_URLS || {});
  const CONTENT_REPORT = buildMissingContentReport(window.SLAYER_DATA, window.SLAYER_IMAGE_URLS || {});

  function createPlannerController(options) {
    const { $, getState } = options;

    function render() {
      renderPlanner();
      renderCatalogHealth();
    }

    function renderPlanner() {
      const state = getState();
      const master = getMaster(state.profile.master);
      const tasks = REGULAR_TASK_DATA
        .filter((task) => task.masters.includes(master.id) && task.level <= state.profile.slayerLevel)
        .map((task) => ({ task, value: blockValue(task, state.profile) }))
        .sort((a, b) => b.value - a.value);

      $("#plannerMasterBadge").textContent = master.name;
      $("#plannerList").innerHTML = tasks.map(({ task, value }) => renderPlannerRow(task, value, state)).join("") || `<div class="empty-state">No eligible tasks for this profile</div>`;

      const blocked = getBlockedTasks();
      $("#blockCostBadge").textContent = `${blocked.length * 100} pts`;
      $("#blockStack").innerHTML = blocked.length
        ? blocked.map((task) => `<div class="block-item"><strong>${escapeHtml(task.name)}</strong><span>${escapeHtml(task.category)} - value ${blockValue(task, state.profile)}</span></div>`).join("")
        : `<div class="empty-state">No blocked tasks</div>`;
    }

    function renderPlannerRow(task, value, state) {
      const preference = state.preferences[task.id] || "do";
      return `
        <article class="planner-row">
          <div>
            <h3>${escapeHtml(task.name)}</h3>
            <p>${escapeHtml(task.notes)}</p>
          </div>
          <div class="planner-score">
            <strong>${value}</strong>
            <span>Block value</span>
          </div>
          <div class="planner-actions">
            <button class="choice-button" type="button" data-detail-task="${task.id}">details</button>
            ${["do", "skip", "block"].map((choice) => `
              <button
                class="choice-button ${preference === choice ? "active" : ""}"
                type="button"
                data-task-id="${task.id}"
                data-choice="${choice}"
              >${choice}</button>
            `).join("")}
          </div>
        </article>
      `;
    }

    function renderCatalogHealth() {
      $("#catalogHealthScore").textContent = `${CONTENT_REPORT.healthScore}%`;
      $("#validationStatus").textContent = DATA_HEALTH.errors.length
        ? `${DATA_HEALTH.errors.length} data errors need attention`
        : `${DATA_HEALTH.warnings.length} warnings, no blocking data errors`;

      const buckets = [
        ["Images", CONTENT_REPORT.missingImages],
        ["Locations", CONTENT_REPORT.missingLocations],
        ["Gear", CONTENT_REPORT.missingGear],
        ["Notes", CONTENT_REPORT.missingNotes],
        ["Wiki", CONTENT_REPORT.missingWiki],
        ["Boss tags", CONTENT_REPORT.missingBossTags]
      ];

      $("#catalogHealthGrid").innerHTML = buckets.map(([label, items]) => `
        <div class="health-tile">
          <span>${escapeHtml(label)}</span>
          <strong>${items.length}</strong>
        </div>
      `).join("");

      const importantBuckets = buckets.filter(([, items]) => items.length);
      $("#catalogHealthList").innerHTML = importantBuckets.length
        ? importantBuckets.map(([label, items]) => renderContentBucket(label, items)).join("")
        : `<div class="empty-state compact-empty">Catalog coverage looks complete</div>`;
    }

    function renderContentBucket(label, items) {
      return `
        <details class="health-bucket" ${label === "Images" ? "open" : ""}>
          <summary>${escapeHtml(label)} <span>${items.length}</span></summary>
          <div>
            ${items.slice(0, 8).map((task) => `
              <button class="health-link" type="button" data-detail-task="${task.id}">
                ${escapeHtml(task.name)}
              </button>
            `).join("")}
            ${items.length > 8 ? `<span class="health-more">+${items.length - 8} more</span>` : ""}
          </div>
        </details>
      `;
    }

    function getBlockedTasks() {
      const state = getState();
      return Object.entries(state.preferences)
        .filter(([, choice]) => choice === "block")
        .map(([taskId]) => CATALOG_DATA.find((task) => task.id === taskId))
        .filter(Boolean);
    }

    return {
      getBlockedTasks,
      render
    };
  }

  function getMaster(masterId) {
    return MASTER_DATA.find((master) => master.id === masterId) || MASTER_DATA[0];
  }

  return {
    createPlannerController
  };
})();
