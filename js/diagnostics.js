"use strict";

window.SLAYER_DIAGNOSTICS = (() => {
  const { escapeHtml } = window.SLAYER_LOGIC;
  const { downloadText } = window.SLAYER_UI;

  function createDiagnosticsController(options) {
    const {
      $,
      logger,
      showToast
    } = options;
    let unsubscribe;

    function bind() {
      $("#logLevelFilter").addEventListener("change", render);
      $("#logSearchInput").addEventListener("input", render);
      $("#exportLogsButton").addEventListener("click", exportLogs);
      $("#clearLogsButton").addEventListener("click", clearLogs);
      unsubscribe = logger.subscribe(render);
    }

    function render() {
      const entries = logger.getEntries();
      const filtered = getFilteredEntries(entries);
      $("#logCountBadge").textContent = String(entries.length);
      $("#logList").innerHTML = filtered.length
        ? filtered.slice(0, 40).map(renderEntry).join("")
        : `<div class="empty-state compact-empty">No matching logs</div>`;
    }

    function getFilteredEntries(entries = logger.getEntries()) {
      const level = $("#logLevelFilter").value || "all";
      const query = $("#logSearchInput").value.trim().toLowerCase();
      return entries.filter((entry) => {
        const levelOk = level === "all" || entry.level === level;
        const haystack = `${entry.level} ${entry.source} ${entry.message} ${JSON.stringify(entry.detail)}`.toLowerCase();
        return levelOk && (!query || haystack.includes(query));
      });
    }

    function exportLogs() {
      downloadText("slayer-helper-logs.json", logger.exportJson(), "application/json");
      logger.info("Logs exported", { count: logger.getEntries().length }, "diagnostics");
      showToast("Logs exported");
    }

    function clearLogs() {
      logger.clear();
      showToast("Logs cleared");
    }

    function destroy() {
      unsubscribe?.();
    }

    return {
      bind,
      clearLogs,
      destroy,
      exportLogs,
      getFilteredEntries,
      render
    };
  }

  function renderEntry(entry) {
    const detail = Object.entries(entry.detail || {})
      .map(([key, value]) => `<span>${escapeHtml(key)}: ${escapeHtml(value)}</span>`)
      .join("");
    return `
      <article class="log-entry ${escapeHtml(entry.level)}">
        <div>
          <strong>${escapeHtml(entry.message)}</strong>
          <span>${escapeHtml(formatTime(entry.time))} - ${escapeHtml(entry.source)}</span>
        </div>
        <span class="log-level">${escapeHtml(entry.level)}</span>
        ${detail ? `<div class="log-detail">${detail}</div>` : ""}
      </article>
    `;
  }

  function formatTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }

  return {
    createDiagnosticsController
  };
})();
