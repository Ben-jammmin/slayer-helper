"use strict";

window.SLAYER_LOADOUT = (() => {
  const { CATALOG_DATA } = window.SLAYER_DATA;
  const {
    debounce,
    escapeHtml
  } = window.SLAYER_LOGIC;
  const { monsterArt } = window.SLAYER_MEDIA;

  function createLoadoutController(options) {
    const {
      $,
      getState,
      getTask,
      saveState
    } = options;
    let selectedTaskId = CATALOG_DATA[0].id;

    function bind() {
      $("#loadoutTaskSelect").addEventListener("change", (event) => {
        selectTask(event.target.value);
      });
      $("#saveNoteButton").addEventListener("click", saveNote);
      $("#taskNoteInput").addEventListener("input", debounce(saveNote, 450));
    }

    function selectTask(taskId, options = {}) {
      if (taskId) {
        selectedTaskId = taskId;
      }
      if (options.render !== false) {
        render();
      }
    }

    function resetSelection(taskId = CATALOG_DATA[0].id) {
      selectedTaskId = taskId;
    }

    function render() {
      const state = getState();
      const task = getTask(selectedTaskId) || getTask(state.currentTask.taskId) || CATALOG_DATA[0];
      selectedTaskId = task.id;
      $("#loadoutTaskSelect").value = task.id;
      $("#taskNoteInput").value = state.notes[task.id] || "";

      $("#loadoutGrid").innerHTML = [
        monsterProfileCard(task),
        loadoutCard("Protection", [task.protect, task.item]),
        loadoutCard("Combat", [task.style, `Weakness: ${task.weakness}`]),
        loadoutCard("Routing", task.locations),
        loadoutCard("Task Flags", [
          task.cannon ? "Cannon-friendly" : "No cannon focus",
          task.barrage ? "Barrage-friendly" : "No barrage focus",
          task.superior ? "Superior variant available" : "No superior variant"
        ]),
        loadoutCard("Ratings", [`XP ${task.ratings.xp}/5`, `GP ${task.ratings.gp}/5`, `Ease ${task.ratings.ease}/5`, `Boss ${task.ratings.boss}/5`]),
        loadoutCard("Notes", [task.notes])
      ].join("");
    }

    function saveNote() {
      const state = getState();
      const taskId = $("#loadoutTaskSelect").value;
      const note = $("#taskNoteInput").value.trim();
      if (note) {
        state.notes[taskId] = note;
      } else {
        delete state.notes[taskId];
      }
      saveState();
    }

    return {
      bind,
      render,
      resetSelection,
      selectTask
    };
  }

  function monsterProfileCard(task) {
    const tags = [
      task.isBoss ? "Boss" : "Task",
      task.level > 1 ? `${task.level} Slayer` : "No Slayer level",
      task.sourceTask || task.category
    ];
    return `
      <article class="loadout-card monster-profile-card">
        ${monsterArt(task, "profile-art")}
        <div>
          <h3>${escapeHtml(task.name)}</h3>
          <p>${escapeHtml(task.notes)}</p>
          <div class="rating-pills">
            ${tags.map((tag) => `<span class="pill">${escapeHtml(tag)}</span>`).join("")}
            <button class="choice-button" type="button" data-detail-task="${task.id}">Details</button>
          </div>
        </div>
      </article>
    `;
  }

  function loadoutCard(title, lines) {
    return `
      <article class="loadout-card">
        <h3>${escapeHtml(title)}</h3>
        <ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
      </article>
    `;
  }

  return {
    createLoadoutController
  };
})();
