
"use strict";

window.SLAYER_DATA_PARTS = window.SLAYER_DATA_PARTS || {};
(() => {
  function locationHotspot(id, name, x, y, type, summary, route, requirements, tasks) {
    return { id, name, x, y, type, summary, route, requirements, tasks };
  }

  // Interactive atlas zones and hotspots
  const LOCATION_DATA = [
    {
      id: "kourend",
      name: "Kourend & Kebos",
      summary: "Dense Slayer routes: catacombs, Karuulm, Forthos, shamans, and the big Hydra money track.",
      regions: [
        { x: 80, y: 80, w: 360, h: 210, label: "Kourend" },
        { x: 560, y: 70, w: 320, h: 250, label: "Kebos" },
        { x: 370, y: 360, w: 240, h: 160, label: "Karamjan sea" }
      ],
      routes: [["catacombs", "chasm-of-fire"], ["catacombs", "lizardman-canyon"], ["karuulm", "hydra-lair"], ["forthos", "sarachnis-den"]],
      hotspots: [
        locationHotspot("catacombs", "Catacombs", 230, 165, "Dungeon", "Multi-combat Slayer dungeon with demons, dagannoth, bloodvelds, nechryael, dust devils, and Skotizo access.", "Use Kourend teleports or Xeric routes; bonecrusher and prayer sustain are excellent here.", "Dark totem pieces for Skotizo.", ["bloodvelds", "dagannoth", "dust-devils", "nechryael", "skotizo", "banshees", "hellhounds", "fire-giants", "hill-giants", "moss-giants", "skeletons", "spiders"]),
        locationHotspot("chasm-of-fire", "Chasm of Fire", 150, 260, "Dungeon", "Compact demon dungeon for black demons, greater demons, lesser demons, and abyssal demons by route.", "Fast fairy ring and Kourend access make it a low-friction demon stop.", "Demonbane weapons help.", ["black-demons", "greater-demons", "abyssal-demons"]),
        locationHotspot("lizardman-canyon", "Lizardman Canyon", 335, 245, "Canyon", "Shaman and lizardman task area with cannon routes and dragon warhammer chasing.", "Bring Shayzien armour for shamans and plan prayer restoration.", "Lizardman task unlock.", ["lizardmen"]),
        locationHotspot("forthos", "Forthos", 430, 135, "Dungeon", "Forthos Dungeon has red dragons, brutal variants, and Sarachnis.", "Slash entry or Aranea boots route for Sarachnis access.", "Great Kourend access.", ["red-dragons", "sarachnis"]),
        locationHotspot("karuulm", "Karuulm", 700, 165, "Slayer", "Karuulm dungeon houses wyrms, drakes, hydras, and Alchemical Hydra.", "Bring stone/brimstone/granite boots unless diary covers it.", "Karuulm boots requirement.", ["wyrms", "drakes", "hydras", "alchemical-hydra"]),
        locationHotspot("hydra-lair", "Hydra Lair", 775, 250, "Boss", "Konar-only Hydra boss route with high GP and strong phase movement.", "Start with ranged and learn vent color rotation.", "95 Slayer and Konar assignment.", ["alchemical-hydra"]),
        locationHotspot("sarachnis-den", "Sarachnis Den", 510, 210, "Boss", "Accessible midgame spider boss inside Forthos.", "Crush weapon, prayer, and minion control make it smooth.", "Slash weapon or alternate access.", ["sarachnis"])
      ]
    },
    {
      id: "morytania",
      name: "Morytania & Slayer Tower",
      summary: "Classic Slayer spine: Slayer Tower, Barrows, araxytes, vampyres, and gargoyle bossing.",
      regions: [
        { x: 90, y: 80, w: 330, h: 230, label: "Morytania" },
        { x: 560, y: 90, w: 300, h: 230, label: "Haunted coast" },
        { x: 300, y: 360, w: 300, h: 150, label: "Swamp" }
      ],
      routes: [["slayer-tower", "grotesque-roof"], ["barrows", "vampyre-city"], ["araxxor-cave", "slayer-tower"]],
      hotspots: [
        locationHotspot("slayer-tower", "Slayer Tower", 215, 155, "Tower", "Crawling hands through abyssal demons, gargoyles, nechryael, spectres, and bloodvelds.", "Slayer ring or Canifis routes keep it quick.", "Task gear varies by floor.", ["aberrant-spectres", "abyssal-demons", "bloodvelds", "gargoyles", "nechryael", "banshees"]),
        locationHotspot("grotesque-roof", "Tower Roof", 310, 120, "Boss", "Grotesque Guardians live above the tower after brittle key unlock.", "Bring melee and ranged swaps plus hammer/smasher.", "75 Slayer and brittle key.", ["grotesque-guardians"]),
        locationHotspot("barrows", "Barrows", 355, 420, "Boss", "Barrows brothers are a Boss Slayer assignment and a compact money loop.", "Spade, prayer, and magic carry most runs.", "Priest in Peril.", ["barrows-brothers", "skeletons"]),
        locationHotspot("araxxor-cave", "Araxxor Cave", 670, 180, "Boss", "Morytania Spider Cave route for araxytes and Araxxor.", "Anti-venom and phase discipline matter.", "92 Slayer and Priest in Peril.", ["araxxor", "araxytes", "spiders"]),
        locationHotspot("vampyre-city", "Darkmeyer", 475, 390, "City", "Vyrewatch Sentinel and vampyre routes for AFK GP and blood shards.", "Blisterwood or flail weapons are the important check.", "Morytania questline unlocks.", ["vampyres"]),
        locationHotspot("abyssal-nexus", "Abyssal Nexus", 775, 285, "Boss", "Abyssal Sire arena for abyssal demon or boss tasks.", "Demonbane, vents, and poison cleanup define the run.", "85 Slayer plus abyss access.", ["abyssal-sire", "abyssal-demons"])
      ]
    },
    {
      id: "wilderness",
      name: "Wilderness",
      summary: "High-risk Slayer and bossing: Krystilia routes, revenants, KBD access, and Voidwaker bosses.",
      regions: [
        { x: 90, y: 65, w: 780, h: 420, label: "Wilderness" },
        { x: 125, y: 500, w: 250, h: 75, label: "Edgeville line" }
      ],
      routes: [["edgeville", "revenant-caves"], ["revenant-caves", "vetion-rest"], ["vetion-rest", "callisto-den"], ["callisto-den", "venenatis-chasm"], ["lava-maze", "kbd-route"]],
      hotspots: [
        locationHotspot("edgeville", "Edgeville", 235, 535, "Hub", "Banking hub for Krystilia, KBD lever, and low Wilderness starts.", "Keep risk minimal and pre-set quick prayers.", "None.", ["ankou", "trolls", "hill-giants", "rats", "skeletons", "obor"]),
        locationHotspot("revenant-caves", "Revenant Caves", 395, 365, "Dungeon", "Revenant task and maledictus route with high PK pressure.", "Bracelet of ethereum and escape plan are mandatory-feeling.", "Wilderness risk.", ["revenants"]),
        locationHotspot("kbd-route", "KBD Route", 675, 220, "Boss", "King Black Dragon lair is reached through Wilderness but fought outside it.", "Bring antifire and minimize entry risk.", "Dragon Slayer I for assignment.", ["king-black-dragon", "black-dragons"]),
        locationHotspot("lava-maze", "Lava Maze", 710, 145, "Danger", "Chaos Fanatic, black dragons, and high Wilderness travel.", "Teleport restrictions and PK risk are the main mechanic.", "Wilderness risk.", ["chaos-fanatic", "black-dragons", "green-dragons", "hellhounds", "ice-giants", "moss-giants", "skeletons", "spiders"]),
        locationHotspot("scorpion-pit", "Scorpion Pit", 625, 335, "Boss", "Scorpia's freeze-focused Wilderness boss arena.", "Magic freezes, antipoison, and fast exits.", "Wilderness risk.", ["scorpia"]),
        locationHotspot("callisto-den", "Callisto Den", 245, 175, "Boss", "Callisto and Artio bear boss routes.", "Crush/ranged methods with freeze and escape planning.", "Wilderness risk.", ["callisto-artio"]),
        locationHotspot("venenatis-chasm", "Spider Chasms", 470, 160, "Boss", "Venenatis and Spindel routes for spider tasks or boss slayer.", "Crush setup, web movement, anti-PK discipline.", "Wilderness risk.", ["venenatis-spindel"]),
        locationHotspot("vetion-rest", "Vet'ion Rest", 345, 250, "Boss", "Vet'ion and Calvar'ion skeleton boss routes.", "Crush, salve, and lightning movement.", "Wilderness risk.", ["vetion-calvarion"]),
        locationHotspot("chaos-ele", "Chaos Elemental", 185, 280, "Boss", "Rogues' Castle side boss with inventory-disrupting attacks.", "Fill inventory intentionally and watch escape tiles.", "Wilderness risk.", ["chaos-elemental"]),
        locationHotspot("crazy-arch", "Crazy Arch", 575, 255, "Boss", "Crazy Archaeologist by Dareeyak ruins.", "Dodge book specials and watch for PKers.", "Wilderness risk.", ["crazy-archaeologist"])
      ]
    },
    {
      id: "godwars",
      name: "God Wars & The North",
      summary: "God Wars bosses, DKs, Kraken, and the cold northern routes that show up constantly in boss planning.",
      regions: [
        { x: 105, y: 90, w: 330, h: 250, label: "Trollheim" },
        { x: 525, y: 80, w: 330, h: 250, label: "Fremennik sea" },
        { x: 250, y: 390, w: 390, h: 130, label: "Piscatoris" }
      ],
      routes: [["god-wars", "nex-door"], ["waterbirth", "dagannoth-kings"], ["kraken-cove", "fremennik-dungeon"]],
      hotspots: [
        locationHotspot("god-wars", "God Wars Dungeon", 265, 200, "Boss", "Home to Graardor, Kree'arra, Zilyana, K'ril, spiritual creatures, and Nex access.", "Bring god protection items and the room-specific stat/gear requirement.", "Death Plateau and faction requirements.", ["general-graardor", "kreearra", "commander-zilyana", "kril-tsutsaroth", "spiritual-creatures", "aviansies"]),
        locationHotspot("nex-door", "Frozen Door", 355, 130, "Boss", "Nex is not assignable as Boss Slayer, but GWD routing matters for accounts that boss there.", "Frozen Door completion and team planning.", "The Frozen Door.", ["spiritual-creatures"]),
        locationHotspot("waterbirth", "Waterbirth", 665, 180, "Dungeon", "Dagannoth task and DK boss routes.", "Pet rock/thrownaxe route or partner; tribrid if killing all kings.", "Waterbirth access.", ["dagannoth", "dagannoth-kings"]),
        locationHotspot("dagannoth-kings", "DK Lair", 760, 250, "Boss", "Prime, Rex, and Supreme sit deep in Waterbirth.", "Prayer by king and tribrid swaps are the whole game.", "Waterbirth route solved.", ["dagannoth-kings"]),
        locationHotspot("lighthouse", "Lighthouse", 570, 300, "Task", "Fast cannon dagannoth task spot.", "Cannon and prayer gear make this a classic XP task.", "Horror from the Deep route helpful.", ["dagannoth"]),
        locationHotspot("fremennik-dungeon", "Fremennik Dungeon", 475, 450, "Slayer", "Basilisks, kurasks, turoths, cockatrices, pyrefiends, and more.", "Bring the required shield or leaf-bladed weapon for restricted mobs.", "Task-specific gear checks.", ["basilisks", "kurask", "turoth"]),
        locationHotspot("kraken-cove", "Kraken Cove", 355, 450, "Boss", "Cave kraken and Kraken boss route.", "Magic setup with trident; very relaxed bossing.", "87 Slayer.", ["cave-kraken", "kraken-boss"]),
        locationHotspot("lunar-isle", "Lunar Isle", 650, 420, "Task", "Suqah route for Lunar diplomacy accounts.", "Bring melee or ranged gear and lunar teleports.", "Lunar Diplomacy access.", ["suqahs"]),
        locationHotspot("ghorrock", "Ghorrock", 205, 425, "Boss", "Phantom Muspah route after Secrets of the North.", "Ranged and magic swaps plus freeze handling.", "Secrets of the North.", ["phantom-muspah"])
      ]
    },
    {
      id: "bossroutes",
      name: "Boss Route Board",
      summary: "A compact view of modern high-value Slayer boss destinations, especially quest-locked routes.",
      regions: [
        { x: 85, y: 80, w: 265, h: 250, label: "Dragons" },
        { x: 395, y: 80, w: 250, h: 250, label: "Desert / DT2" },
        { x: 690, y: 80, w: 220, h: 250, label: "Poison / swamp" },
        { x: 185, y: 390, w: 560, h: 120, label: "Special task bosses" }
      ],
      routes: [["ungael", "vorkath"], ["dt2-hub", "vardorvis"], ["dt2-hub", "leviathan"], ["dt2-hub", "whisperer"], ["dt2-hub", "duke"], ["poison-waste", "zulrah"]],
      hotspots: [
        locationHotspot("ungael", "Ungael", 185, 155, "Dragon", "Vorkath route after Dragon Slayer II.", "Dragonfire protection, crumble undead, and poison handling.", "Dragon Slayer II.", ["vorkath", "blue-dragons"]),
        locationHotspot("lithkren", "Lithkren Vault", 110, 245, "Dragon", "Adamant and rune dragon vault route after Dragon Slayer II.", "Dragonfire protection, high defence, and bank planning matter.", "Dragon Slayer II.", ["adamant-dragons", "rune-dragons"]),
        locationHotspot("ancient-cavern", "Ancient Cavern", 205, 305, "Dragon", "Mithril dragon route through the whirlpool cavern.", "Bring antifire, stab or ranged gear, and barbarian access.", "Barbarian Training.", ["mithril-dragons"]),
        locationHotspot("ice-dungeon", "Asgarnian Ice Dungeon", 300, 305, "Wyvern", "Skeletal wyverns and ice giant routes.", "Elemental shield or better for wyverns; cannon spots vary by task.", "Wyvern protection gear.", ["skeletal-wyverns", "ice-giants"]),
        locationHotspot("vorkath", "Vorkath Arena", 270, 240, "Boss", "High-value blue dragon and boss-slayer target.", "Dragonbane ranged or lance methods are the staples.", "18 Slayer for boss assignment.", ["vorkath"]),
        locationHotspot("dt2-hub", "DT2 Hub", 510, 170, "Quest", "Desert Treasure II unlock cluster for four repeatable bosses.", "Pick the boss by goal: Vardorvis speed, Duke rhythm, Leviathan prayer, Whisperer magic.", "Desert Treasure II.", ["vardorvis", "duke-sucellus", "leviathan", "whisperer"]),
        locationHotspot("vardorvis", "Stranglewood", 445, 255, "Boss", "Vardorvis slash-melee route.", "Axe dodging and prayer timing matter.", "Desert Treasure II.", ["vardorvis"]),
        locationHotspot("duke", "Ghorrock Prison", 580, 255, "Boss", "Duke Sucellus prep-cycle melee route.", "Rhythm and poison mushroom prep define consistency.", "Desert Treasure II.", ["duke-sucellus"]),
        locationHotspot("leviathan", "The Scar", 475, 105, "Boss", "The Leviathan ranged/prayer route.", "Stun windows and perfect prayer reduce the fight heavily.", "Desert Treasure II.", ["leviathan"]),
        locationHotspot("whisperer", "Lassar", 595, 105, "Boss", "The Whisperer magic route.", "Sanity, shadow realm, and prayer timing.", "Desert Treasure II.", ["whisperer"]),
        locationHotspot("poison-waste", "Poison Waste", 785, 175, "Boss", "Zulrah island route after Regicide.", "Rotation learning and antivenom are the key checks.", "Regicide.", ["zulrah"]),
        locationHotspot("classic-dungeons", "Classic Dungeons", 720, 285, "Task", "Asgarnia, desert, and island side routes for classic Slayer tasks.", "Use the task note for the exact cave, lair, or boss entrance.", "Task-specific unlocks.", ["cave-horrors", "kalphites", "kalphite-queen", "giant-mole", "smoke-devils", "thermonuclear-smoke-devil", "cerberus"]),
        locationHotspot("fossil-island", "Fossil Island", 815, 285, "Island", "Wyvern cave and gryphon route planning.", "Bring task-specific protection and island teleports.", "Fossil Island or Great Conch access.", ["fossil-island-wyverns", "gryphons", "shellbane-gryphon"]),
        locationHotspot("tirannwn", "Elf Lands", 405, 335, "Quest", "Lletya, Prifddinas, Iorwerth Dungeon, and Mourner route planning.", "Crystal teleport options make these much smoother.", "Regicide through Song of the Elves routes.", ["elves", "dark-beasts"]),
        locationHotspot("neypotzli", "Neypotzli", 595, 335, "Dungeon", "Lesser Nagua and Amoxliatl routes around Varlamore ruins.", "Plan prayer, crush, and spectral mechanics.", "Varlamore access.", ["lesser-nagua", "amoxliatl"]),
        locationHotspot("varrock-sewers", "Varrock Sewers", 255, 455, "Boss", "Scurrius, rats, moss giants, and Bryophyta route planning.", "Great early boss practice with small gear asks.", "Keys or rat task depending target.", ["scurrius", "bryophyta", "rats", "moss-giants", "obor"]),
        locationHotspot("tzhaar", "Mor Ul Rek", 435, 455, "Challenge", "TzHaar, Fight Cave, and Inferno task routes.", "Prayer timing, wave solving, and long-run supplies.", "TzHaar task unlock.", ["tzhaar", "tztok-jad", "tzkal-zuk"]),
        locationHotspot("royal-titans-cave", "Royal Titans", 625, 455, "Boss", "Fire/ice giant task alternative boss route.", "Duo-friendly elemental mechanics.", "Ice giant or fire giant task route.", ["royal-titans", "fire-giants", "ice-giants"])
      ]
    }
  ];
  window.SLAYER_DATA_PARTS.LOCATION_DATA = LOCATION_DATA;
})();
