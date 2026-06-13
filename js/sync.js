"use strict";

window.SLAYER_SYNC = (() => {
  const HISCORE_SKILLS = [
    "overall",
    "attack",
    "defence",
    "strength",
    "hitpoints",
    "ranged",
    "prayer",
    "magic",
    "cooking",
    "woodcutting",
    "fletching",
    "fishing",
    "firemaking",
    "crafting",
    "smithing",
    "mining",
    "herblore",
    "agility",
    "thieving",
    "slayer",
    "farming",
    "runecraft",
    "hunter",
    "construction"
  ];

  const HISCORE_ACTIVITY_ROWS = [
    row("league-points", "League Points"),
    row("deadman-points", "Deadman Points"),
    row("bounty-hunter-hunter", "Bounty Hunter - Hunter"),
    row("bounty-hunter-rogue", "Bounty Hunter - Rogue"),
    row("clue-scrolls-all", "Clue Scrolls - All"),
    row("clue-scrolls-beginner", "Clue Scrolls - Beginner"),
    row("clue-scrolls-easy", "Clue Scrolls - Easy"),
    row("clue-scrolls-medium", "Clue Scrolls - Medium"),
    row("clue-scrolls-hard", "Clue Scrolls - Hard"),
    row("clue-scrolls-elite", "Clue Scrolls - Elite"),
    row("clue-scrolls-master", "Clue Scrolls - Master"),
    row("last-man-standing", "Last Man Standing"),
    row("pvp-arena", "PvP Arena"),
    row("soul-wars-zeal", "Soul Wars Zeal"),
    row("rifts-closed", "Rifts Closed"),
    row("colosseum-glory", "Colosseum Glory"),
    row("collections-logged", "Collections Logged"),
    boss("abyssal-sire", "Abyssal Sire"),
    boss("alchemical-hydra", "Alchemical Hydra"),
    boss("amoxliatl", "Amoxliatl"),
    boss("araxxor", "Araxxor"),
    boss("artio", "Artio"),
    boss("barrows-brothers", "Barrows Chests"),
    boss("bryophyta", "Bryophyta"),
    boss("callisto", "Callisto"),
    boss("calvarion", "Calvar'ion"),
    boss("cerberus", "Cerberus"),
    boss("chambers-of-xeric", "Chambers of Xeric"),
    boss("chambers-of-xeric-cm", "Chambers of Xeric: Challenge Mode"),
    boss("chaos-elemental", "Chaos Elemental"),
    boss("chaos-fanatic", "Chaos Fanatic"),
    boss("commander-zilyana", "Commander Zilyana"),
    boss("corporeal-beast", "Corporeal Beast"),
    boss("crazy-archaeologist", "Crazy Archaeologist"),
    boss("dagannoth-prime", "Dagannoth Prime"),
    boss("dagannoth-rex", "Dagannoth Rex"),
    boss("dagannoth-supreme", "Dagannoth Supreme"),
    boss("deranged-archaeologist", "Deranged Archaeologist"),
    boss("duke-sucellus", "Duke Sucellus"),
    boss("general-graardor", "General Graardor"),
    boss("giant-mole", "Giant Mole"),
    boss("grotesque-guardians", "Grotesque Guardians"),
    boss("hespori", "Hespori"),
    boss("kalphite-queen", "Kalphite Queen"),
    boss("king-black-dragon", "King Black Dragon"),
    boss("kraken-boss", "Kraken"),
    boss("kreearra", "Kree'arra"),
    boss("kril-tsutsaroth", "K'ril Tsutsaroth"),
    boss("lunar-chests", "Lunar Chests"),
    boss("mimic", "Mimic"),
    boss("nex", "Nex"),
    boss("nightmare", "The Nightmare"),
    boss("phosanis-nightmare", "Phosani's Nightmare"),
    boss("obor", "Obor"),
    boss("phantom-muspah", "Phantom Muspah"),
    boss("sarachnis", "Sarachnis"),
    boss("scorpia", "Scorpia"),
    boss("scurrius", "Scurrius"),
    boss("skotizo", "Skotizo"),
    boss("sol-heredit", "Sol Heredit"),
    boss("spindel", "Spindel"),
    boss("tempoross", "Tempoross"),
    boss("gauntlet", "The Gauntlet"),
    boss("corrupted-gauntlet", "The Corrupted Gauntlet"),
    boss("hueycoatl", "The Hueycoatl"),
    boss("leviathan", "The Leviathan"),
    boss("royal-titans", "The Royal Titans"),
    boss("theatre-of-blood", "Theatre of Blood"),
    boss("theatre-of-blood-hard", "Theatre of Blood: Hard Mode"),
    boss("thermonuclear-smoke-devil", "Thermonuclear Smoke Devil"),
    boss("tombs-of-amascut", "Tombs of Amascut"),
    boss("tombs-of-amascut-expert", "Tombs of Amascut: Expert Mode"),
    boss("tzkal-zuk", "TzKal-Zuk"),
    boss("tztok-jad", "TzTok-Jad"),
    boss("vardorvis", "Vardorvis"),
    boss("venenatis", "Venenatis"),
    boss("vetion", "Vet'ion"),
    boss("vorkath", "Vorkath"),
    boss("wintertodt", "Wintertodt"),
    boss("whisperer", "The Whisperer"),
    boss("zalcano", "Zalcano"),
    boss("zulrah", "Zulrah")
  ];

  function buildHiscoresUrl(username) {
    return `https://secure.runescape.com/m=hiscore_oldschool/index_lite.ws?player=${encodeURIComponent(username.trim())}`;
  }

  async function fetchOfficialHiscores(username, fetchImpl = globalThis.fetch) {
    if (!fetchImpl) throw new Error("Fetch is not available in this browser.");
    const response = await fetchImpl(buildHiscoresUrl(username));
    if (!response.ok) throw new Error(`Hiscores request failed: ${response.status}`);
    return parseOfficialHiscores(username, await response.text());
  }

  function parseOfficialHiscores(username, csv, syncedAt = new Date().toISOString()) {
    const lines = String(csv)
      .trim()
      .split(/\r?\n/)
      .filter(Boolean);
    if (lines.length < HISCORE_SKILLS.length) {
      throw new Error("Hiscores file does not include the expected skill rows.");
    }

    const skills = parseSkills(lines);
    const activities = parseActivities(lines.slice(HISCORE_SKILLS.length));
    const bosses = Object.fromEntries(
      Object.entries(activities)
        .filter(([, activity]) => activity.type === "boss" && activity.score >= 0)
        .map(([id, activity]) => [id, activity])
    );

    return {
      username: username.trim(),
      source: "official-hiscores",
      lastSynced: syncedAt,
      combatLevel: estimateCombatLevel(skills),
      slayerLevel: skills.slayer?.level || 1,
      skills,
      bosses
    };
  }

  function parseSkills(lines) {
    return Object.fromEntries(HISCORE_SKILLS.map((name, index) => {
      const [rank, level, xp] = parseNumberRow(lines[index], 3);
      return [name, { rank, level, xp }];
    }));
  }

  function parseActivities(lines) {
    return Object.fromEntries(HISCORE_ACTIVITY_ROWS.map((activity, index) => {
      const [rank, score] = parseNumberRow(lines[index] || "-1,-1", 2);
      return [activity.id, { ...activity, rank, score }];
    }));
  }

  function parseNumberRow(line, width) {
    const values = String(line)
      .split(",")
      .slice(0, width)
      .map((value) => Number.parseInt(value, 10));
    while (values.length < width) values.push(-1);
    return values.map((value) => Number.isNaN(value) ? -1 : value);
  }

  function estimateCombatLevel(skills) {
    const attack = level(skills.attack);
    const defence = level(skills.defence);
    const strength = level(skills.strength);
    const hitpoints = level(skills.hitpoints);
    const ranged = level(skills.ranged);
    const prayer = level(skills.prayer);
    const magic = level(skills.magic);
    const base = 0.25 * (defence + hitpoints + Math.floor(prayer / 2));
    const melee = 0.325 * (attack + strength);
    const range = 0.325 * Math.floor(ranged * 1.5);
    const mage = 0.325 * Math.floor(magic * 1.5);
    return Math.max(3, Math.min(126, Math.floor(base + Math.max(melee, range, mage))));
  }

  function level(skill) {
    return Math.max(1, skill?.level || 1);
  }

  function row(id, name) {
    return { id, name, type: "activity" };
  }

  function boss(id, name) {
    return { id, name, type: "boss" };
  }

  return {
    buildHiscoresUrl,
    fetchOfficialHiscores,
    HISCORE_ACTIVITY_ROWS,
    HISCORE_SKILLS,
    parseOfficialHiscores
  };
})();
