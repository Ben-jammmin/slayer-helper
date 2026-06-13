"use strict";

window.SLAYER_UI = (() => {
  const { escapeHtml } = window.SLAYER_LOGIC;

  function renderOptions(items, valueOf, labelOf) {
    return items.map((item) => `<option value="${escapeHtml(valueOf(item))}">${escapeHtml(labelOf(item))}</option>`).join("");
  }

  function renderEmptyState(message, compact = false) {
    return `<div class="empty-state${compact ? " compact-empty" : ""}">${escapeHtml(message)}</div>`;
  }

  function renderPills(items) {
    return items.map((item) => `<span class="pill">${escapeHtml(item)}</span>`).join("");
  }

  function downloadText(filename, content, type = "text/plain") {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function downloadJson(filename, payload) {
    downloadText(filename, `${JSON.stringify(payload, null, 2)}\n`, "application/json");
  }

  return {
    downloadJson,
    downloadText,
    renderEmptyState,
    renderOptions,
    renderPills
  };
})();
