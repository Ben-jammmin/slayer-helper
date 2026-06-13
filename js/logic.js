"use strict";

window.SLAYER_LOGIC = (() => {
  const GOAL_KEYS = ["balanced", "xp", "points", "gp", "bossing", "wildy"];
  const RATING_KEYS = ["xp", "gp", "ease", "boss"];
  const REQUIRED_TASK_FIELDS = [
    "id",
    "name",
    "wiki",
    "category",
    "masters",
    "locations",
    "item",
    "protect",
    "style",
    "weakness",
    "notes",
    "ratings"
  ];

  function recommendMaster(masters, catalog, profile) {
    const eligible = masters
      .filter((master) => profile.combatLevel >= master.combat && profile.slayerLevel >= master.slayer)
      .map((master) => {
        const taskCoverage = catalog.filter((task) => task.masters.includes(master.id) && task.level <= profile.slayerLevel).length;
        const goalScore = master.bias[profile.goal] || master.bias.balanced;
        const pointsScore = Math.min(master.points / 5, 5);
        const coverageScore = Math.min(taskCoverage / 7, 5);
        const score = Math.round((goalScore * 3) + pointsScore + coverageScore);
        return { master, score, taskCoverage };
      })
      .sort((a, b) => b.score - a.score || b.master.points - a.master.points);

    const best = eligible[0] || { master: masters[0], score: 0, taskCoverage: 0 };
    const reason = `${best.taskCoverage} eligible catalog tasks - ${best.master.tone}`;
    return { ...best, reason };
  }

  function scoreTask(task, profile, preference = "do") {
    return scoreTaskBreakdown(task, profile, preference).score;
  }

  function scoreTaskBreakdown(task, profile, preference = "do") {
    const factors = [];
    const goalScore = goalScoreForTask(task, profile.goal);
    factors.push(scoreFactor(goalLabel(profile.goal), goalScore));

    if (task.superior) factors.push(scoreFactor("Superior chance", 1));
    if (preference === "skip") factors.push(scoreFactor("Marked skip", -3));
    if (preference === "block") factors.push(scoreFactor("Blocked", -8));
    if (task.wilderness && profile.goal !== "wildy") factors.push(scoreFactor("Wilderness risk", -1));
    if (task.isBoss && profile.goal === "bossing") factors.push(scoreFactor("Boss route", task.ratings.boss));

    const score = Math.max(0, Math.round(factors.reduce((total, factor) => total + factor.value, 0)));
    return { score, factors };
  }

  function scoreFactor(label, value) {
    return { label, value };
  }

  function goalLabel(goal) {
    return {
      balanced: "Balanced goal",
      xp: "XP goal",
      points: "Points goal",
      gp: "GP goal",
      bossing: "Bossing goal",
      wildy: "Wilderness goal"
    }[goal] || "Profile goal";
  }

  function goalScoreForTask(task, goal) {
    return {
      balanced: task.ratings.xp + task.ratings.gp + task.ratings.ease,
      xp: task.ratings.xp * 2 + task.ratings.ease,
      points: task.ratings.ease * 2 + task.frequency,
      gp: task.ratings.gp * 2 + task.ratings.ease,
      bossing: task.ratings.boss * 2 + task.ratings.gp,
      wildy: task.masters.includes("krystilia") ? 10 + task.ratings.gp : task.ratings.gp
    }[goal] || 0;
  }

  function blockValue(task, profile) {
    const pain = (6 - task.ratings.ease) * 2;
    const poorRewards = Math.max(0, 4 - task.ratings.gp);
    const slowXp = Math.max(0, 4 - task.ratings.xp);
    const bossPenalty = profile.goal === "bossing" ? -task.ratings.boss * 2 : 0;
    const wildyPenalty = profile.goal === "wildy" && task.masters.includes("krystilia") ? -4 : 0;
    return Math.max(0, Math.round((task.frequency * 2) + pain + poorRewards + slowXp + bossPenalty + wildyPenalty));
  }

  function validateSlayerData(data, imageUrls = {}) {
    const {
      MASTER_DATA,
      REGULAR_TASK_DATA,
      BOSS_TASK_DATA,
      CATALOG_DATA,
      LOCATION_DATA,
      IMAGE_OVERRIDES
    } = data;
    const issues = [];
    const taskIds = new Set();
    const regularIds = new Set(REGULAR_TASK_DATA.map((task) => task.id));
    const bossIds = new Set(BOSS_TASK_DATA.map((task) => task.id));
    const masterIds = new Set(MASTER_DATA.map((master) => master.id));
    const catalogIds = new Set(CATALOG_DATA.map((task) => task.id));
    const hotspotIds = new Set();

    if (![MASTER_DATA, REGULAR_TASK_DATA, BOSS_TASK_DATA, CATALOG_DATA, LOCATION_DATA].every(Array.isArray)) {
      issues.push(issue("error", "bad-data-root", "data", "Core data buckets must be arrays."));
      return splitIssues(issues);
    }

    MASTER_DATA.forEach((master) => {
      if (!isSlug(master.id)) {
        issues.push(issue("error", "bad-master-id", master.id || "unknown", "Master id must be a lowercase slug."));
      }
      ["name", "location", "tone"].forEach((field) => {
        if (isEmpty(master[field])) {
          issues.push(issue("error", "bad-master-field", master.id, `Master is missing ${field}.`));
        }
      });
      if (!isInRange(master.combat, 3, 126) || !isInRange(master.slayer, 1, 99) || !isInRange(master.points, 0, 999)) {
        issues.push(issue("error", "bad-master-levels", master.id, "Master combat, Slayer, and point values must be valid numbers."));
      }
      if (!master.bias || GOAL_KEYS.some((goal) => !isInRange(master.bias[goal], 0, 5))) {
        issues.push(issue("error", "bad-master-bias", master.id, "Master bias must include every goal with a 0-5 value."));
      }
    });

    CATALOG_DATA.forEach((task) => {
      if (!isSlug(task.id)) {
        issues.push(issue("error", "bad-task-id", task.id || "unknown", "Task id must be a lowercase slug."));
      }
      if (taskIds.has(task.id)) {
        issues.push(issue("error", "duplicate-task-id", task.id, "Task ids must be unique."));
      }
      taskIds.add(task.id);

      REQUIRED_TASK_FIELDS.forEach((field) => {
        if (isEmpty(task[field])) {
          issues.push(issue("error", "missing-field", task.id, `Missing required field: ${field}.`));
        }
      });

      if (!Array.isArray(task.masters) || task.masters.some((masterId) => !masterIds.has(masterId))) {
        issues.push(issue("error", "bad-master-reference", task.id, "Task references an unknown Slayer master."));
      }
      if (!Array.isArray(task.locations) || task.locations.some((location) => typeof location !== "string" || isEmpty(location))) {
        issues.push(issue("error", "bad-task-locations", task.id, "Task locations must be non-empty strings."));
      }
      if (!isInRange(task.level, 1, 99) || !isInRange(task.frequency, 1, 5)) {
        issues.push(issue("error", "bad-task-numbers", task.id, "Task level and frequency must be in expected ranges."));
      }
      if (["cannon", "barrage", "superior"].some((field) => typeof task[field] !== "boolean")) {
        issues.push(issue("error", "bad-task-flags", task.id, "Task cannon, barrage, and superior flags must be booleans."));
      }
      if (!task.ratings || RATING_KEYS.some((key) => !isInRange(task.ratings[key], key === "boss" ? 0 : 1, 5))) {
        issues.push(issue("error", "bad-ratings", task.id, "Task ratings must include xp, gp, ease, and boss values in range."));
      }
      if (task.isBoss && (!task.bossType || isEmpty(task.sourceTask) || !isAssignmentRange(task.assignmentRange))) {
        issues.push(issue("error", "bad-boss-metadata", task.id, "Boss tasks need bossType, sourceTask, and assignmentRange."));
      }
      if (Array.isArray(task.assignmentRange) && (!isInRange(task.assignmentRange[0], 0, 999) || !isInRange(task.assignmentRange[1], task.assignmentRange[0], 999))) {
        issues.push(issue("error", "bad-assignment-range", task.id, "Assignment range must be ordered and numeric."));
      }
      if (task.bossType && !task.isBoss) {
        issues.push(issue("warning", "boss-type-without-flag", task.id, "Boss type is set but isBoss is false."));
      }
      if (task.isBoss && !bossIds.has(task.id)) {
        issues.push(issue("error", "bad-catalog-bucket", task.id, "Boss task is missing from BOSS_TASK_DATA."));
      }
      if (!task.isBoss && !regularIds.has(task.id)) {
        issues.push(issue("error", "bad-catalog-bucket", task.id, "Regular task is missing from REGULAR_TASK_DATA."));
      }
      if (!imageUrls[task.id]) {
        issues.push(issue("warning", "missing-resolved-image", task.id, "No resolved Wiki thumbnail; using generated FilePath fallback."));
      }
    });

    LOCATION_DATA.forEach((zone) => {
      if (!isSlug(zone.id) || isEmpty(zone.name) || isEmpty(zone.summary) || !Array.isArray(zone.hotspots)) {
        issues.push(issue("error", "bad-zone-shape", zone.id || "unknown", "Atlas zones need id, name, summary, and hotspots."));
      }
      if (!Array.isArray(zone.regions) || !Array.isArray(zone.routes)) {
        issues.push(issue("error", "bad-zone-map-data", zone.id, "Atlas zones need region and route arrays."));
      }
    });

    LOCATION_DATA.flatMap((zone) => zone.hotspots || []).forEach((hotspot) => {
      if (hotspotIds.has(hotspot.id)) {
        issues.push(issue("error", "duplicate-hotspot-id", hotspot.id, "Hotspot ids must be unique."));
      }
      hotspotIds.add(hotspot.id);
      ["id", "name", "type", "summary", "route", "requirements"].forEach((field) => {
        if (isEmpty(hotspot[field])) {
          issues.push(issue("error", "bad-hotspot-field", hotspot.id || "unknown", `Hotspot is missing ${field}.`));
        }
      });
      if (!Number.isFinite(hotspot.x) || !Number.isFinite(hotspot.y)) {
        issues.push(issue("error", "bad-hotspot-position", hotspot.id, "Hotspot needs numeric x/y coordinates."));
      }
      if (!isInRange(hotspot.x, 0, 1000) || !isInRange(hotspot.y, 0, 1000)) {
        issues.push(issue("error", "hotspot-out-of-bounds", hotspot.id, "Hotspot coordinates must fit the atlas viewbox."));
      }
      if (!Array.isArray(hotspot.tasks) || hotspot.tasks.length === 0) {
        issues.push(issue("error", "bad-hotspot-tasks", hotspot.id, "Hotspots must link to at least one task."));
      }
      (hotspot.tasks || []).forEach((taskId) => {
        if (!catalogIds.has(taskId)) {
          issues.push(issue("error", "bad-location-task", hotspot.id, `Location links to unknown task: ${taskId}.`));
        }
      });
    });

    Object.keys(IMAGE_OVERRIDES).forEach((taskId) => {
      if (!catalogIds.has(taskId)) {
        issues.push(issue("error", "bad-image-override", taskId, "Image override references an unknown task."));
      }
      if (!Array.isArray(IMAGE_OVERRIDES[taskId]) || IMAGE_OVERRIDES[taskId].some((file) => typeof file !== "string" || !/\.(png|jpg|jpeg|gif|webp)$/i.test(file))) {
        issues.push(issue("error", "bad-image-override-file", taskId, "Image overrides must be image file names."));
      }
    });

    Object.entries(imageUrls).forEach(([taskId, url]) => {
      if (!catalogIds.has(taskId)) {
        issues.push(issue("error", "bad-image-url-task", taskId, "Resolved image URL references an unknown task."));
      }
      if (!isHttpUrl(url)) {
        issues.push(issue("error", "bad-image-url", taskId, "Resolved image URL must be an HTTP URL."));
      }
    });

    return splitIssues(issues);
  }

  function buildMissingContentReport(data, imageUrls = {}) {
    const locationIndex = buildTaskLocationIndex(data.LOCATION_DATA);
    const report = {
      missingImages: [],
      missingLocations: [],
      missingGear: [],
      missingNotes: [],
      missingWiki: [],
      missingBossTags: []
    };

    data.CATALOG_DATA.forEach((task) => {
      if (!imageUrls[task.id]) report.missingImages.push(task);
      if (!task.locations.length || !locationIndex[task.id]?.length) report.missingLocations.push(task);
      if ([task.item, task.protect, task.style, task.weakness].some(isThinContent)) report.missingGear.push(task);
      if (isThinContent(task.notes)) report.missingNotes.push(task);
      if (isEmpty(task.wiki)) report.missingWiki.push(task);
      if (task.bossType && !task.isBoss) report.missingBossTags.push(task);
    });

    const totalMissing = Object.values(report).reduce((sum, items) => sum + items.length, 0);
    return {
      ...report,
      totalMissing,
      healthScore: Math.max(0, Math.round(100 - (totalMissing / Math.max(data.CATALOG_DATA.length, 1)) * 18))
    };
  }

  function buildTaskLocationIndex(locations) {
    return locations
      .flatMap((zone) => zone.hotspots.map((hotspot) => ({ zone, hotspot })))
      .reduce((index, entry) => {
        entry.hotspot.tasks.forEach((taskId) => {
          index[taskId] = index[taskId] || [];
          index[taskId].push(entry);
        });
        return index;
      }, {});
  }

  function getTaskLocationEntries(taskId, locationIndex) {
    return locationIndex[taskId] || [];
  }

  function locationSearchText(entry) {
    const { zone, hotspot } = entry;
    return [
      zone.name,
      hotspot.name,
      hotspot.type,
      hotspot.summary,
      hotspot.route,
      hotspot.requirements
    ].join(" ").toLowerCase();
  }

  function taskSearchText(task) {
    return [
      task.name,
      task.category,
      task.item,
      task.protect,
      task.style,
      task.weakness,
      task.notes,
      task.sourceTask || "",
      task.bossType || "",
      task.locations.join(" ")
    ].join(" ").toLowerCase();
  }

  function issue(severity, code, id, message) {
    return { severity, code, id, message };
  }

  function splitIssues(issues) {
    return {
      issues,
      errors: issues.filter((item) => item.severity === "error"),
      warnings: issues.filter((item) => item.severity === "warning")
    };
  }

  function isEmpty(value) {
    return value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);
  }

  function isSlug(value) {
    return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
  }

  function isInRange(value, min, max) {
    return Number.isFinite(value) && value >= min && value <= max;
  }

  function isAssignmentRange(value) {
    if (Array.isArray(value)) {
      return value.length === 2 && isInRange(value[0], 0, 999) && isInRange(value[1], value[0], 999);
    }
    const match = typeof value === "string" ? value.match(/^(\d+)\s*-\s*(\d+)$/) : null;
    if (!match) return false;
    const min = Number.parseInt(match[1], 10);
    const max = Number.parseInt(match[2], 10);
    return min >= 0 && max >= min && max <= 999;
  }

  function isHttpUrl(value) {
    return typeof value === "string" && /^https?:\/\/\S+$/i.test(value);
  }

  function isThinContent(value) {
    if (isEmpty(value)) return true;
    return String(value).trim().length < 4;
  }

  function clampNumber(value, min, max) {
    const number = Number.parseInt(value, 10);
    if (Number.isNaN(number)) return min;
    return Math.max(min, Math.min(max, number));
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function debounce(fn, wait) {
    let timeoutId;
    return (...args) => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => fn(...args), wait);
    };
  }

  function wikiUrl(task) {
    return `https://oldschool.runescape.wiki/w/${encodeURIComponent(task.wiki)}`;
  }

  function fileImageUrl(fileName) {
    return `https://oldschool.runescape.wiki/w/Special:FilePath/${encodeURIComponent(fileName)}`;
  }

  function nameImageCandidates(name) {
    return name
      .split("/")
      .flatMap((part) => {
        const cleaned = part.trim();
        if (!cleaned) return [];
        return [
          `${fileTitle(cleaned)}.png`,
          `${fileTitle(singularize(cleaned))}.png`
        ];
      });
  }

  function fileTitle(value) {
    return value
      .replace(/\([^)]*\)/g, "")
      .replaceAll("&", "and")
      .trim()
      .replace(/\s+/g, "_");
  }

  function singularize(value) {
    return value.replace(/\b([A-Za-z][A-Za-z'-]*?)(ies|ves|ses|s)\b$/i, (match, stem, suffix) => {
      if (/ies$/i.test(suffix)) return `${stem}y`;
      if (/ves$/i.test(suffix)) return `${stem}f`;
      return stem;
    });
  }

  function monsterInitials(name) {
    return name
      .replaceAll("/", " ")
      .replaceAll("'", "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join("");
  }

  function toArray(value) {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  }

  function unique(values) {
    return [...new Set(values)];
  }

  return {
    blockValue,
    buildMissingContentReport,
    buildTaskLocationIndex,
    clampNumber,
    debounce,
    escapeHtml,
    fileImageUrl,
    getTaskLocationEntries,
    locationSearchText,
    monsterInitials,
    nameImageCandidates,
    recommendMaster,
    scoreTask,
    scoreTaskBreakdown,
    taskSearchText,
    toArray,
    unique,
    validateSlayerData,
    wikiUrl
  };
})();
