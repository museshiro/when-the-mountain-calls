// config.js — konstanta, nama region, quest, gear, dan hazard.
// Semua nama orisinal, dibuat untuk bounty ini.

export const MAP_W = 64;
export const MAP_H = 25;

// Grid region 3x3. Tiap region 20x7, dinding pemisah 1 sel, border 1 sel.
export const REGION_W = 20;
export const REGION_H = 7;

export const REGION_NAMES = [
  "Pinegate Foothills", // 0 — start
  "Whispering Pines", // 1
  "Frostbite Shelf", // 2
  "Stonebell Pass", // 3
  "The Sunken Stair", // 4
  "Crow's Perch", // 5
  "Ashen Quarry", // 6
  "The Hollow Dark", // 7
  "Summit of Calling", // 8
];

// Landmark tiap region — dipakai clue quest agar bisa diikuti pemain.
export const REGION_LANDMARKS = [
  "the pine gate",
  "the hollow oak",
  "the frozen bell-tower",
  "the stone bell",
  "the drowned shrine",
  "the broken nest",
  "the ash kiln",
  "the black pool",
  "the calling horn",
];

// Glyph peta (ASCII saja).
export const GLYPH = {
  wall: "#",
  floor: ".",
  rockfall: "X",
  newPass: "=",
  tree: "y",
  rock: "o",
  cliff: "^",
  dark: ":",
  ice: "~",
  storm: "*",
  curse: "%",
  rope: "r",
  torch: "t",
  crampons: "c",
  rations: "f",
  charm: "u",
  relic: "$",
  shrine: "O",
  beast: "M",
  wolf: "W",
  climber: "&",
  player: "@",
};

export const GEAR = {
  rope: { name: "Rope", glyph: "r", desc: "climb cliffs" },
  torch: { name: "Torch", glyph: "t", desc: "light the dark" },
  crampons: { name: "Crampons", glyph: "c", desc: "grip the ice" },
  charm: { name: "Ward Charm", glyph: "u", desc: "ward off curses" },
};

export const HAZARDS = {
  cliff: {
    glyph: "^",
    name: "Cliff",
    gear: "rope",
    costHp: 15,
    noGear: "You scale the cliff bare-handed. (-15 HP)",
    withGear: "Your rope holds. The cliff is an easy climb.",
  },
  dark: {
    glyph: ":",
    name: "Dark Hollow",
    gear: "torch",
    costHp: 8,
    noGear: "You stumble through the dark hollow. (-8 HP)",
    withGear: "Your torch pushes the dark back.",
  },
  ice: {
    glyph: "~",
    name: "Ice Shelf",
    gear: "crampons",
    costHp: 10,
    noGear: "You slip and slide across the ice shelf. (-10 HP)",
    withGear: "Your crampons bite the ice. Steady footing.",
  },
  storm: {
    glyph: "*",
    name: "Storm Front",
    gear: null, // rations dipakai sebagai bekal bertahan
    costHp: 12,
    noGear: "The storm tears at you. (-12 HP)",
    withGear: "You hunker down, eat, and wait the storm out. (-1 rations)",
  },
  curse: {
    glyph: "%",
    name: "Cursed Ground",
    gear: "charm",
    costHp: 20,
    noGear: "The cursed ground burns cold through you. (-20 HP)",
    withGear: "Your ward charm hums. The curse cannot touch you.",
  },
};

export const QUESTS = {
  relic: {
    label: "Recover the Relic",
    itemName: "the Bell of First Snow",
    itemGlyph: "$",
    verb: "rests",
    prep: "beneath",
  },
  curse: {
    label: "Break the Curse",
    itemName: "the Silent Bell",
    itemGlyph: "O",
    verb: "coils",
    prep: "around",
  },
  beast: {
    label: "Drive Out the Beast",
    itemName: "the Grey Maw",
    itemGlyph: "M",
    verb: "dens",
    prep: "in",
  },
};

export const DEFAULT_SEED = "MOUNTAIN-1";
export const START_HP = 100;
export const START_STAMINA = 100;
export const START_RATIONS = 2;
