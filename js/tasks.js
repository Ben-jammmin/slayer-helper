"use strict";

window.SLAYER_TASKS = (() => {
  const {
    MASTER_DATA,
    CATALOG_DATA
  } = window.SLAYER_DATA;
  const {
    escapeHtml,
    scoreTask: scoreTaskForProfile,
    scoreTaskBreakdown,
    taskSearchText,
    wikiUrl
  } = window.SLAYER_LOGIC;
  const { monsterArt } = window.SLAYER_MEDIA;

  function createTasksController(options) {
    const { $, getState } = options;

    function bind() {
      ["taskSearchInput", "taskMasterFilter", "taskSortSelect", "bossFilter", "cannonFilter", "barrageFilter", "superiorFilter"].forEach((id) => {
        $(`#${id}`).addEventListener("input", render);
        $(`#${id}`).addEventListener("change", render);
      });
    }

    function render() {
      const tasks = getFilteredTasks();
      $("#taskResultCount").textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;
      $("#taskGrid").innerHTML = tasks.map(renderTaskCard).join("") || `<div class="empty-state">No matching tasks</div>`;
    }

    function renderTaskCard(task) {
      const state = getState();
      const preference = state.preferences[task.id] || "do";
      const scoreDetails = scoreTaskBreakdown(task, state.profile, preference);
      const masterNames = task.masters.map((id) => getMaster(id).name.split(" ")[0].replace("/", "")).join(", ");
      const tags = [
        task.isBoss ? ["Boss", "good"] : null,
        task.bossType ? [task.bossType, task.bossType === "Task alternative" ? "" : "good"] : null,
        task.wilderness ? ["Wilderness", "warn"] : null,
        task.cannon ? ["Cannon", "good"] : null,
        task.barrage ? ["Barrage", "good"] : null,
        task.superior ? ["Superior", "good"] : null,
        preference === "block" ? ["Blocked", "warn"] : preference === "skip" ? ["Skip", "warn"] : null
      ].filter(Boolean);

      return `
        <article class="task-card">
          ${monsterArt(task, "card-art")}
          <div class="task-card-header">
            <div>
              <h3>${escapeHtml(task.name)}</h3>
              <small>${escapeHtml(task.category)} - ${task.level > 1 ? `${task.level} Slayer` : "No Slayer level"}</small>
            </div>
            <span class="badge">${scoreDetails.score}</span>
          </div>
          <div class="score-reasons">
            ${scoreDetails.factors
              .filter((factor) => factor.value !== 0)
              .slice(0, 3)
              .map((factor) => `<span>${escapeHtml(factor.label)} ${formatSigned(factor.value)}</span>`)
              .join("")}
          </div>
          <div class="tag-row">
            ${tags.map(([label, tone]) => `<span class="pill ${tone}">${label}</span>`).join("")}
          </div>
          <dl class="task-detail">
            <dt>Masters</dt><dd>${escapeHtml(masterNames)}</dd>
            ${task.sourceTask ? `<dt>Counts</dt><dd>${escapeHtml(task.sourceTask)}</dd>` : ""}
            <dt>Item</dt><dd>${escapeHtml(task.item)}</dd>
            <dt>Protect</dt><dd>${escapeHtml(task.protect)}</dd>
            <dt>Place</dt><dd>${escapeHtml(task.locations.slice(0, 2).join(", "))}</dd>
          </dl>
          <div class="rating-pills">
            <span class="pill">XP ${task.ratings.xp}/5</span>
            <span class="pill">GP ${task.ratings.gp}/5</span>
            <span class="pill">Ease ${task.ratings.ease}/5</span>
          </div>
          <div class="card-actions">
            <a href="${wikiUrl(task)}" target="_blank" rel="noreferrer">Wiki</a>
            <div class="rating-pills">
              <button class="choice-button" type="button" data-detail-task="${task.id}">Details</button>
              <button class="choice-button" type="button" data-loadout-task="${task.id}">Loadout</button>
              <button class="choice-button" type="button" data-current-task="${task.id}">Task</button>
            </div>
          </div>
        </article>
      `;
    }

    function getFilteredTasks() {
      const state = getState();
      const search = $("#taskSearchInput").value.trim().toLowerCase();
      const masterFilter = $("#taskMasterFilter").value;
      const sort = $("#taskSortSelect").value;
      const needBoss = $("#bossFilter").checked;
      const needCannon = $("#cannonFilter").checked;
      const needBarrage = $("#barrageFilter").checked;
      const needSuperior = $("#superiorFilter").checked;

      return CATALOG_DATA
        .filter((task) => {
          if (masterFilter !== "all" && !task.masters.includes(masterFilter)) return false;
          if (task.level > state.profile.slayerLevel) return false;
          if (needBoss && !task.isBoss) return false;
          if (needCannon && !task.cannon) return false;
          if (needBarrage && !task.barrage) return false;
          if (needSuperior && !task.superior) return false;
          if (!search) return true;

          return taskSearchText(task).includes(search);
        })
        .sort((a, b) => {
          if (sort === "level") return b.level - a.level || a.name.localeCompare(b.name);
          if (sort === "gp") return b.ratings.gp - a.ratings.gp || a.name.localeCompare(b.name);
          if (sort === "xp") return b.ratings.xp - a.ratings.xp || a.name.localeCompare(b.name);
          if (sort === "ease") return b.ratings.ease - a.ratings.ease || a.name.localeCompare(b.name);
          return scoreTask(b, state) - scoreTask(a, state) || a.name.localeCompare(b.name);
        });
    }

    function scoreTask(task, state) {
      return scoreTaskForProfile(task, state.profile, state.preferences[task.id] || "do");
    }

    return {
      bind,
      getFilteredTasks,
      render
    };
  }

  function formatSigned(value) {
    return `${value > 0 ? "+" : ""}${value}`;
  }

  function getMaster(masterId) {
    return MASTER_DATA.find((master) => master.id === masterId) || MASTER_DATA[0];
  }

  return {
    createTasksController
  };
})();
