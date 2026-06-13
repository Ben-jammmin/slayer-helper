"use strict";

window.SLAYER_ACCOUNT = (() => {
  const { escapeHtml } = window.SLAYER_LOGIC;

  function createAccountSyncController(options) {
    const {
      $,
      getState,
      setState,
      saveState,
      syncProfileControls,
      trackError = () => undefined,
      trackEvent = () => undefined,
      renderAll,
      showToast
    } = options;

    function bind() {
      $("#rsnInput").addEventListener("input", updateAccountUsername);
      $("#syncAccountButton").addEventListener("click", syncAccountFromHiscores);
      $("#importHiscoresButton").addEventListener("click", () => $("#hiscoresFileInput").click());
      $("#hiscoresFileInput").addEventListener("change", importHiscoresCsv);
    }

    function syncControls() {
      $("#rsnInput").value = getState().account.username;
    }

    function updateAccountUsername() {
      mutateState((state) => {
        state.account.username = $("#rsnInput").value.trim();
      });
      saveState();
      render();
    }

    async function syncAccountFromHiscores() {
      const username = $("#rsnInput").value.trim();
      if (!username) {
        showToast("Enter an RSN");
        return;
      }

      setStatus("Syncing public Hiscores...");
      try {
        const account = await window.SLAYER_SYNC.fetchOfficialHiscores(username, window.fetch?.bind(window));
        applySyncedAccount(account);
        trackEvent("Hiscores sync completed", { hasUsername: true });
        showToast("Account synced");
      } catch (error) {
        trackError(error, "Hiscores sync failed", { action: "direct-sync" });
        setStatus("Direct sync failed. Try importing a Hiscores CSV.");
        showToast("Sync failed");
      }
    }

    function importHiscoresCsv(event) {
      const [file] = event.target.files;
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const username = $("#rsnInput").value.trim() || "Imported account";
          applySyncedAccount(window.SLAYER_SYNC.parseOfficialHiscores(username, reader.result));
          trackEvent("Hiscores CSV imported", { hasUsername: Boolean(username) });
          showToast("Hiscores imported");
        } catch (error) {
          trackError(error, "Hiscores CSV import failed", { action: "csv-import" });
          setStatus("Hiscores import failed");
          showToast("Import failed");
        }
        event.target.value = "";
      };
      reader.readAsText(file);
    }

    function applySyncedAccount(account) {
      mutateState((state) => {
        state.account = account;
        if (account.combatLevel) state.profile.combatLevel = account.combatLevel;
        if (account.slayerLevel) state.profile.slayerLevel = account.slayerLevel;
      });
      syncProfileControls();
      saveState();
      renderAll();
    }

    function render() {
      const account = getState().account;
      $("#accountSyncBadge").textContent = account.lastSynced ? "Synced" : "Local";
      if (!account.lastSynced) {
        setStatus(account.username ? "Ready to sync" : "No account synced");
        $("#accountSummary").innerHTML = "";
        return;
      }

      const bossEntries = Object.values(account.bosses || {})
        .filter((boss) => boss.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      setStatus(`${account.username} - ${formatSyncDate(account.lastSynced)}`);
      $("#accountSummary").innerHTML = `
        <div class="account-stat-grid">
          <div><span>Combat</span><strong>${account.combatLevel || "-"}</strong></div>
          <div><span>Slayer</span><strong>${account.slayerLevel || "-"}</strong></div>
        </div>
        <div class="boss-kc-list">
          ${bossEntries.length
            ? bossEntries.map((boss) => `<span>${escapeHtml(boss.name)} <strong>${boss.score}</strong></span>`).join("")
            : `<span>No public boss KC found</span>`}
        </div>
      `;
    }

    function mutateState(mutator) {
      const state = getState();
      mutator(state);
      setState(state);
    }

    function setStatus(message) {
      $("#syncStatus").textContent = message;
    }

    return {
      bind,
      render,
      syncControls
    };
  }

  function formatSyncDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Synced";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  return {
    createAccountSyncController
  };
})();
