"use strict";

window.SLAYER_DETAIL = (() => {
  const {
    escapeHtml,
    getTaskLocationEntries,
    scoreTaskBreakdown,
    wikiUrl
  } = window.SLAYER_LOGIC;
  const { monsterArt } = window.SLAYER_MEDIA;

  function createTaskDetailController(options) {
    const {
      $,
      getState,
      getTask,
      taskLocationIndex
    } = options;
    let selectedTaskId = "";

    function bind() {
      $("#closeTaskDrawerButton").addEventListener("click", close);
    }

    function open(taskId) {
      const task = getTask(taskId);
      if (!task) return;
      selectedTaskId = task.id;
      render();
      $("#taskDrawer").classList.add("open");
      $("#taskDrawer").setAttribute("aria-hidden", "false");
    }

    function close() {
      selectedTaskId = "";
      $("#taskDrawer").classList.remove("open");
      $("#taskDrawer").setAttribute("aria-hidden", "true");
    }

    function isOpen() {
      return $("#taskDrawer").classList.contains("open");
    }

    function render() {
      const task = getTask(selectedTaskId);
      if (!task) return;
      const state = getState();
      const preference = state.preferences[task.id] || "do";
      const scoreDetails = scoreTaskBreakdown(task, state.profile, preference);

      $("#taskDrawerTitle").textContent = task.name;
      $("#taskDrawerBadge").textContent = `${scoreDetails.score} fit`;
      $("#taskDrawerBody").innerHTML = `
        ${monsterArt(task, "drawer-art")}
        <div class="drawer-section">
          <div class="detail-metrics">
            ${detailMetric("XP", `${task.ratings.xp}/5`)}
            ${detailMetric("GP", `${task.ratings.gp}/5`)}
            ${detailMetric("Ease", `${task.ratings.ease}/5`)}
            ${detailMetric("Boss", `${task.ratings.boss}/5`)}
          </div>
        </div>
        <div class="drawer-section">
          <h3>Recommendation</h3>
          <p>${escapeHtml(taskRecommendationText(task, scoreDetails, preference, state.profile))}</p>
          <div class="score-list">
            ${scoreDetails.factors
              .filter((factor) => factor.value !== 0)
              .map((factor) => `<span>${escapeHtml(factor.label)} <strong>${formatSigned(factor.value)}</strong></span>`)
              .join("")}
          </div>
        </div>
        <div class="drawer-section">
          <h3>Gear Checks</h3>
          <dl class="task-detail">
            <dt>Item</dt><dd>${escapeHtml(task.item)}</dd>
            <dt>Prayer</dt><dd>${escapeHtml(task.protect)}</dd>
            <dt>Style</dt><dd>${escapeHtml(task.style)}</dd>
            <dt>Weakness</dt><dd>${escapeHtml(task.weakness)}</dd>
          </dl>
        </div>
        <div class="drawer-section">
          <h3>Locations</h3>
          ${renderTaskLocationLinks(task)}
        </div>
        <div class="drawer-section">
          <h3>Notes</h3>
          <p>${escapeHtml(task.notes)}</p>
        </div>
        <div class="drawer-footer">
          <a class="tool-button" href="${wikiUrl(task)}" target="_blank" rel="noreferrer">Wiki</a>
          <button class="tool-button" type="button" data-loadout-task="${task.id}">Loadout</button>
          <button class="tool-button primary" type="button" data-current-task="${task.id}">Set task</button>
        </div>
      `;
    }

    function renderTaskLocationLinks(task) {
      const entries = getTaskLocationEntries(task.id, taskLocationIndex);
      if (!entries.length) {
        return `<div class="empty-state compact-empty">${escapeHtml(task.locations.join(", ") || "No mapped locations yet")}</div>`;
      }
      return `
        <div class="location-link-list">
          ${entries.map(({ zone, hotspot }) => `
            <button class="location-link" type="button" data-atlas-zone="${zone.id}" data-atlas-location="${hotspot.id}">
              <strong>${escapeHtml(hotspot.name)}</strong>
              <span>${escapeHtml(zone.name)} - ${escapeHtml(hotspot.type)}</span>
            </button>
          `).join("")}
        </div>
      `;
    }

    return {
      bind,
      close,
      isOpen,
      open,
      render
    };
  }

  function detailMetric(label, value) {
    return `
      <div class="detail-metric">
        <span>${escapeHtml(label)}</span>
        <strong>${escapeHtml(value)}</strong>
      </div>
    `;
  }

  function taskRecommendationText(task, scoreDetails, preference, profile) {
    if (preference === "block") return "Blocked for this profile. Open the planner to change it back to do or skip.";
    if (preference === "skip") return "Marked as a skip candidate for this profile.";
    if (task.isBoss && profile.goal === "bossing") return "Strong bossing fit when the unlocks and route are ready.";
    if (scoreDetails.score >= 13) return "Strong match for the current profile goal.";
    if (scoreDetails.score >= 8) return "Usable task with a few tradeoffs.";
    return "Lower priority for the current profile goal.";
  }

  function formatSigned(value) {
    return `${value > 0 ? "+" : ""}${value}`;
  }

  return {
    createTaskDetailController
  };
})();
