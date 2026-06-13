
"use strict";

window.SLAYER_DATA_PARTS = window.SLAYER_DATA_PARTS || {};
(() => {
  // Slayer masters
  const MASTER_DATA = [
    {
      id: "turael",
      name: "Turael / Spria",
      location: "Burthorpe / Draynor",
      combat: 3,
      slayer: 1,
      points: 0,
      tone: "Task resets and starter assignments",
      bias: { balanced: 1, xp: 1, points: 1, gp: 1, bossing: 0, wildy: 0 }
    },
    {
      id: "mazchna",
      name: "Mazchna",
      location: "Canifis",
      combat: 20,
      slayer: 1,
      points: 2,
      tone: "Early points with simple monsters",
      bias: { balanced: 2, xp: 1, points: 2, gp: 1, bossing: 0, wildy: 0 }
    },
    {
      id: "vannaka",
      name: "Vannaka",
      location: "Edgeville Dungeon",
      combat: 40,
      slayer: 1,
      points: 4,
      tone: "Midgame variety and basic dragons",
      bias: { balanced: 3, xp: 2, points: 2, gp: 2, bossing: 1, wildy: 0 }
    },
    {
      id: "chaeldar",
      name: "Chaeldar",
      location: "Zanaris",
      combat: 70,
      slayer: 1,
      points: 10,
      tone: "Broad midgame catalog",
      bias: { balanced: 4, xp: 3, points: 3, gp: 3, bossing: 1, wildy: 0 }
    },
    {
      id: "konar",
      name: "Konar quo Maten",
      location: "Mount Karuulm",
      combat: 75,
      slayer: 1,
      points: 18,
      tone: "Location-locked tasks and brimstone keys",
      bias: { balanced: 4, xp: 3, points: 5, gp: 4, bossing: 2, wildy: 0 }
    },
    {
      id: "nieve",
      name: "Nieve / Steve",
      location: "Tree Gnome Stronghold",
      combat: 85,
      slayer: 1,
      points: 12,
      tone: "Fast XP, superior chances, strong unlocks",
      bias: { balanced: 5, xp: 5, points: 3, gp: 4, bossing: 3, wildy: 0 }
    },
    {
      id: "duradel",
      name: "Duradel",
      location: "Shilo Village",
      combat: 100,
      slayer: 50,
      points: 15,
      tone: "High-level tasks and boss-friendly unlocks",
      bias: { balanced: 5, xp: 5, points: 4, gp: 5, bossing: 5, wildy: 0 }
    },
    {
      id: "krystilia",
      name: "Krystilia",
      location: "Edgeville jail",
      combat: 3,
      slayer: 1,
      points: 25,
      tone: "Wilderness tasks and Larran's keys",
      bias: { balanced: 2, xp: 2, points: 5, gp: 4, bossing: 3, wildy: 5 }
    }
  ];
  window.SLAYER_DATA_PARTS.MASTER_DATA = MASTER_DATA;
})();
