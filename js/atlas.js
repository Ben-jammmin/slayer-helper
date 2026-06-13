"use strict";

window.SLAYER_ATLAS = (() => {
  const { ATLAS_MAP_IMAGES } = window.SLAYER_CONFIG;
  const {
    escapeHtml,
    fileImageUrl,
    locationSearchText,
    taskSearchText
  } = window.SLAYER_LOGIC;

  function createAtlasController(options) {
    const { $, getTask, locations } = options;
    let selectedZoneId = locations[0].id;
    let selectedLocationId = locations[0].hotspots[0].id;

    function populateSelects() {
      $("#atlasZoneSelect").innerHTML = locations
        .map((zone) => `<option value="${zone.id}">${zone.name}</option>`)
        .join("");
    }

    function bind() {
      $("#atlasZoneSelect").addEventListener("change", (event) => {
        selectedZoneId = event.target.value;
        selectedLocationId = getZone().hotspots[0].id;
        render();
      });

      $("#atlasTaskFilterInput").addEventListener("input", () => {
        const visible = getVisibleHotspots(getZone());
        selectedLocationId = visible[0]?.id || getZone().hotspots[0].id;
        render();
      });

      document.addEventListener("click", (event) => {
        const locationButton = event.target.closest("[data-location-id]");
        if (locationButton) selectLocation(locationButton.dataset.locationId);
      });

      document.addEventListener("keydown", (event) => {
        const locationButton = event.target.closest("[data-location-id]");
        if (!locationButton || !["Enter", " "].includes(event.key)) return;
        event.preventDefault();
        selectLocation(locationButton.dataset.locationId);
      });
    }

    function jumpTo(zoneId, locationId) {
      selectedZoneId = zoneId;
      selectedLocationId = locationId;
      $("#atlasZoneSelect").value = selectedZoneId;
      $("#atlasTaskFilterInput").value = "";
      render();
    }

    function selectLocation(locationId) {
      selectedLocationId = locationId;
      render();
    }

    function render() {
      const zone = getZone();
      const visibleHotspots = getVisibleHotspots(zone);
      if (!visibleHotspots.some((hotspot) => hotspot.id === selectedLocationId)) {
        selectedLocationId = visibleHotspots[0]?.id || zone.hotspots[0].id;
      }
      const location = getLocation(zone, visibleHotspots);

      $("#atlasZoneSelect").value = zone.id;
      $("#atlasMap").innerHTML = renderMapShell(zone, visibleHotspots);
      $("#atlasHotspotList").innerHTML = visibleHotspots.length
        ? visibleHotspots.map((hotspot) => `
          <button class="location-chip ${hotspot.id === location.id ? "active" : ""}" type="button" data-location-id="${hotspot.id}">
            <span>${escapeHtml(hotspot.name)}</span>
            <span>${escapeHtml(hotspot.type)}</span>
          </button>
        `).join("")
        : `<div class="empty-state compact-empty">No atlas locations match this task filter</div>`;

      $("#atlasLocationName").textContent = location.name;
      $("#atlasDangerBadge").textContent = location.type;
      $("#atlasLocationSummary").textContent = location.summary;
      $("#atlasLocationDetails").innerHTML = `
        <dt>Route</dt><dd>${escapeHtml(location.route)}</dd>
        <dt>Checks</dt><dd>${escapeHtml(location.requirements)}</dd>
        <dt>Zone</dt><dd>${escapeHtml(zone.name)}</dd>
      `;
      $("#atlasLinkedTasks").innerHTML = renderLinkedTasks(location);
    }

    function renderMapShell(zone, visibleHotspots) {
      return `
        ${renderMedia(zone)}
        ${renderSvg(zone, visibleHotspots)}
      `;
    }

    function renderMedia(zone) {
      const candidates = (ATLAS_MAP_IMAGES[zone.id] || []).map(fileImageUrl);
      if (!candidates.length) return "";
      return `
        <img
          class="atlas-map-image"
          src="${candidates[0]}"
          data-candidates="${escapeHtml(JSON.stringify(candidates))}"
          data-candidate-index="0"
          alt=""
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
        >
      `;
    }

    function renderSvg(zone, visibleHotspots = zone.hotspots) {
      const visibleIds = new Set(visibleHotspots.map((hotspot) => hotspot.id));
      const routeLines = zone.routes.map(([fromId, toId]) => {
        if (!visibleIds.has(fromId) || !visibleIds.has(toId)) return "";
        const from = zone.hotspots.find((hotspot) => hotspot.id === fromId);
        const to = zone.hotspots.find((hotspot) => hotspot.id === toId);
        if (!from || !to) return "";
        return `<path class="atlas-route" d="M ${from.x} ${from.y} C ${(from.x + to.x) / 2} ${from.y}, ${(from.x + to.x) / 2} ${to.y}, ${to.x} ${to.y}"></path>`;
      }).join("");

      const gridLines = Array.from({ length: 8 }, (_, index) => {
        const x = 125 + (index * 110);
        return `<path class="atlas-grid-line" d="M ${x} 40 V 580"></path>`;
      }).join("") + Array.from({ length: 5 }, (_, index) => {
        const y = 110 + (index * 95);
        return `<path class="atlas-grid-line" d="M 45 ${y} H 955"></path>`;
      }).join("");

      return `
        <svg class="atlas-svg" viewBox="0 0 1000 620" role="img" aria-label="${escapeHtml(zone.name)} interactive map">
          <rect class="atlas-water" x="0" y="0" width="1000" height="620" rx="0"></rect>
          ${gridLines}
          <path class="atlas-land" d="M70 125 C150 45 280 52 370 94 C460 10 600 62 640 125 C760 78 890 125 920 240 C965 390 850 530 705 520 C625 585 450 565 395 515 C270 555 110 500 90 365 C35 295 25 185 70 125 Z"></path>
          ${zone.regions.map((region) => `
            <g>
              <rect class="atlas-region" x="${region.x}" y="${region.y}" width="${region.w}" height="${region.h}" rx="22"></rect>
              <text class="hotspot-label" x="${region.x + 18}" y="${region.y + 34}">${escapeHtml(region.label)}</text>
            </g>
          `).join("")}
          ${routeLines}
          ${visibleHotspots.map((hotspot) => renderHotspot(hotspot)).join("")}
        </svg>
      `;
    }

    function renderHotspot(hotspot) {
      const classes = [
        "hotspot",
        hotspot.id === selectedLocationId ? "active" : "",
        hotspot.type.toLowerCase().includes("boss") ? "boss" : "",
        ["danger", "wilderness"].some((word) => hotspot.type.toLowerCase().includes(word)) ? "danger" : ""
      ].filter(Boolean).join(" ");
      return `
        <g class="${classes}" data-location-id="${hotspot.id}" tabindex="0" role="button" aria-label="${escapeHtml(hotspot.name)}">
          <circle class="hotspot-ring" cx="${hotspot.x}" cy="${hotspot.y}" r="25"></circle>
          <circle class="hotspot-dot" cx="${hotspot.x}" cy="${hotspot.y}" r="8"></circle>
          <text class="hotspot-label" x="${hotspot.x}" y="${hotspot.y + 48}" text-anchor="middle">${escapeHtml(shortMapLabel(hotspot.name))}</text>
        </g>
      `;
    }

    function renderLinkedTasks(location) {
      const linked = location.tasks.map((taskId) => getTask(taskId) || missingTask(taskId));
      return linked.map((task) => `
        <div class="linked-task">
          <strong>${escapeHtml(task.name)}</strong>
          <span>${escapeHtml(task.category)}${task.sourceTask ? ` - ${escapeHtml(task.sourceTask)}` : ""}</span>
          ${task.id ? `<div class="rating-pills"><button class="choice-button" type="button" data-detail-task="${task.id}">Details</button><button class="choice-button" type="button" data-loadout-task="${task.id}">Loadout</button><button class="choice-button" type="button" data-current-task="${task.id}">Task</button></div>` : ""}
        </div>
      `).join("") || `<div class="empty-state">No linked catalog cards yet</div>`;
    }

    function getVisibleHotspots(zone) {
      const query = $("#atlasTaskFilterInput").value.trim().toLowerCase();
      if (!query) return zone.hotspots;
      return zone.hotspots.filter((hotspot) => hotspotMatches(zone, hotspot, query));
    }

    function hotspotMatches(zone, hotspot, query) {
      const linkedText = hotspot.tasks
        .map((taskId) => getTask(taskId))
        .filter(Boolean)
        .map(taskSearchText)
        .join(" ");
      return [
        locationSearchText({ zone, hotspot }),
        linkedText
      ].join(" ").includes(query);
    }

    function getZone() {
      return locations.find((zone) => zone.id === selectedZoneId) || locations[0];
    }

    function getLocation(zone = getZone(), hotspots = zone.hotspots) {
      return hotspots.find((hotspot) => hotspot.id === selectedLocationId) || hotspots[0] || zone.hotspots[0];
    }

    return {
      bind,
      jumpTo,
      populateSelects,
      render,
      selectLocation
    };
  }

  function shortMapLabel(name) {
    const compact = name
      .replace("God Wars Dungeon", "GWD")
      .replace("Slayer Tower", "Tower")
      .replace("Karuulm", "Karuulm")
      .replace("Dagannoth", "DK")
      .replace("Venenatis", "Venen.")
      .replace("Calvar'ion", "Calv.")
      .replace("Commander", "Cmd.");
    return compact.length > 16 ? `${compact.slice(0, 14)}..` : compact;
  }

  function missingTask(taskId) {
    return {
      id: "",
      name: taskId.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" "),
      category: "Location note"
    };
  }

  return {
    createAtlasController
  };
})();
