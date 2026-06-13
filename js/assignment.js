"use strict";

window.SLAYER_ASSIGNMENT = (() => {
  const { clampNumber } = window.SLAYER_LOGIC;

  function createAssignmentController(options) {
    const {
      $,
      getBlockedTasks,
      getMaster,
      getState,
      getTask,
      renderAll,
      saveState,
      selectLoadoutTask,
      showToast,
      syncProfileControls
    } = options;

    function bind() {
      $("#currentTaskSelect").addEventListener("change", updateFromControls);
      $("#assignedInput").addEventListener("input", updateFromControls);
      $("#killedInput").addEventListener("input", updateFromControls);
      $("#addKillButton").addEventListener("click", addKill);
      $("#completeTaskButton").addEventListener("click", completeTask);
      $("#clearTaskButton").addEventListener("click", clear);
    }

    function syncControls() {
      const { currentTask } = getState();
      $("#currentTaskSelect").value = currentTask.taskId;
      $("#assignedInput").value = currentTask.assigned;
      $("#killedInput").value = currentTask.killed;
    }

    function selectTask(taskId) {
      const state = getState();
      state.currentTask.taskId = taskId;
      const task = getTask(state.currentTask.taskId);
      if (!state.currentTask.assigned) {
        state.currentTask.assigned = suggestAssignmentSize(task);
      }
      state.currentTask.killed = Math.min(state.currentTask.killed, state.currentTask.assigned);
      selectLoadoutTask(state.currentTask.taskId, { render: false });
      syncControls();
      saveState();
      renderAll();
      showToast("Assignment selected");
    }

    function updateFromControls() {
      const state = getState();
      const assigned = clampNumber($("#assignedInput").value, 0, 999);
      const killed = clampNumber($("#killedInput").value, 0, 999);
      state.currentTask = {
        taskId: $("#currentTaskSelect").value,
        assigned,
        killed: Math.min(killed, assigned || killed)
      };
      if (state.currentTask.taskId) {
        selectLoadoutTask(state.currentTask.taskId, { render: false });
      }
      saveState();
      renderAll();
    }

    function addKill() {
      const state = getState();
      if (!state.currentTask.taskId) {
        showToast("Select a task first");
        return;
      }
      if (!state.currentTask.assigned) {
        state.currentTask.assigned = 1;
      }
      state.currentTask.killed = Math.min(state.currentTask.killed + 1, state.currentTask.assigned);
      syncControls();
      saveState();
      renderAll();
    }

    function completeTask() {
      const state = getState();
      if (!state.currentTask.taskId) {
        showToast("No assignment to complete");
        return;
      }
      const master = getMaster(state.profile.master);
      if (master.points > 0) {
        state.profile.streak += 1;
        state.profile.points += pointsForCompletion(master, state.profile.streak);
      }
      state.currentTask = { taskId: "", assigned: 0, killed: 0 };
      syncProfileControls();
      syncControls();
      saveState();
      renderAll();
      showToast("Task completed");
    }

    function clear() {
      const state = getState();
      state.currentTask = { taskId: "", assigned: 0, killed: 0 };
      syncControls();
      saveState();
      renderAll();
      showToast("Assignment cleared");
    }

    function render() {
      const state = getState();
      const task = getTask(state.currentTask.taskId);
      const assigned = state.currentTask.assigned || 0;
      const killed = state.currentTask.killed || 0;
      const remaining = Math.max(assigned - killed, 0);
      const percent = assigned ? Math.min(Math.round((killed / assigned) * 100), 100) : 0;

      $("#currentTaskTitle").textContent = task ? task.name : "No task selected";
      $("#taskStatusBadge").textContent = task ? task.category : "Idle";
      $("#remainingCount").textContent = remaining;
      $("#progressPercent").textContent = `${percent}%`;
      $("#taskProgressFill").style.width = `${percent}%`;

      const blocked = getBlockedTasks();
      $("#blockSlotCount").textContent = `${blocked.length} / 6`;
      $("#nextBonusTask").textContent = `Task ${nextMilestone(state.profile.streak)}`;
    }

    return {
      bind,
      render,
      selectTask,
      syncControls
    };
  }

  function suggestAssignmentSize(task) {
    if (!task) return 150;
    if (task.isBoss && task.bossType === "Boss Slayer") return task.id === "barrows-brothers" ? 6 : 3;
    if (task.isBoss) return 10;
    return 150;
  }

  function pointsForCompletion(master, streak) {
    if (!master || master.points === 0) return 0;
    if (streak % 1000 === 0) return master.points * 50;
    if (streak % 250 === 0) return master.points * 35;
    if (streak % 100 === 0) return master.points * 25;
    if (streak % 50 === 0) return master.points * 15;
    if (streak % 10 === 0) return master.points * 5;
    return master.points;
  }

  function nextMilestone(streak) {
    const milestones = [10, 50, 100, 250, 1000];
    const nextBase = streak + 1;
    const milestone = milestones.find((value) => nextBase <= value);
    if (milestone) return milestone;
    return Math.ceil(nextBase / 1000) * 1000;
  }

  return {
    createAssignmentController,
    nextMilestone,
    pointsForCompletion,
    suggestAssignmentSize
  };
})();
