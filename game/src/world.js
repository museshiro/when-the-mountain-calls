// world.js — generasi mountain pass berseed: 9 region (grid 3x3),
// 12 gerbang penghubung, hazard + gear, satu quest + true clue,
// dan perubahan pass saat perjalanan pulang (return journey).

import {
  MAP_W,
  MAP_H,
  REGION_W,
  REGION_H,
  REGION_NAMES,
  REGION_LANDMARKS,
  GLYPH,
  HAZARDS,
  QUESTS,
} from "./config.js";
import { makeRng } from "./random.js";

export function regionRect(idx) {
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  const x0 = 1 + col * (REGION_W + 1);
  const y0 = 1 + row * (REGION_H + 1);
  return { x0, y0, x1: x0 + REGION_W - 1, y1: y0 + REGION_H - 1 };
}

export function regionAt(x, y) {
  if (x < 1 || y < 1 || x >= MAP_W - 1 || y >= MAP_H - 1) return -1;
  const col = Math.floor((x - 1) / (REGION_W + 1));
  const row = Math.floor((y - 1) / (REGION_H + 1));
  if (col < 0 || col > 2 || row < 0 || row > 2) return -1;
  // Sel pemisah dinding bukan bagian region mana pun.
  const lx = (x - 1) % (REGION_W + 1);
  const ly = (y - 1) % (REGION_H + 1);
  if (lx === REGION_W || ly === REGION_H) return -1;
  return row * 3 + col;
}

// Tetangga region (kanan dan bawah saja — tiap adjacency sekali).
function adjacencies() {
  const list = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      if (c < 2) list.push([idx, idx + 1, "h"]);
      if (r < 2) list.push([idx, idx + 3, "v"]);
    }
  }
  return list;
}

function randomFloorTile(rng, rect, taken) {
  for (let tries = 0; tries < 60; tries++) {
    const x = rect.x0 + 1 + rng.int(REGION_W - 2);
    const y = rect.y0 + 1 + rng.int(REGION_H - 2);
    const key = x + "," + y;
    if (!taken.has(key)) {
      taken.add(key);
      return { x, y };
    }
  }
  return { x: rect.x0 + 2, y: rect.y0 + 2 };
}

export function generateWorld(seed) {
  const rng = makeRng(seed);

  // --- peta dasar: lantai '.' di dalam region, dinding '#' di antaranya.
  const map = [];
  for (let y = 0; y < MAP_H; y++) {
    map.push(new Array(MAP_W).fill(GLYPH.wall));
  }
  const regions = [];
  for (let i = 0; i < 9; i++) {
    const rect = regionRect(i);
    regions.push({
      idx: i,
      name: REGION_NAMES[i],
      landmark: REGION_LANDMARKS[i],
      rect,
      changed: false,
    });
    for (let y = rect.y0; y <= rect.y1; y++) {
      for (let x = rect.x0; x <= rect.x1; x++) {
        map[y][x] = GLYPH.floor;
      }
    }
  }

  // Dekorasi datar (bisa dilewati): pepohonan dan bebatuan.
  for (let i = 0; i < 9; i++) {
    const rect = regions[i].rect;
    const decoCount = 4 + rng.int(4);
    for (let d = 0; d < decoCount; d++) {
      const x = rect.x0 + rng.int(REGION_W);
      const y = rect.y0 + rng.int(REGION_H);
      if (map[y][x] === GLYPH.floor) {
        map[y][x] = rng.next() < 0.6 ? GLYPH.tree : GLYPH.rock;
      }
    }
  }

  // --- 12 gerbang: satu celah di tiap dinding antar region.
  const gates = [];
  for (const [a, b, dir] of adjacencies()) {
    const ra = regions[a].rect;
    const rb = regions[b].rect;
    let x;
    let y;
    if (dir === "h") {
      x = ra.x1 + 1; // dinding vertikal di antara keduanya
      y = ra.y0 + 1 + rng.int(REGION_H - 2);
    } else {
      y = ra.y1 + 1; // dinding horizontal di antara keduanya
      x = ra.x0 + 1 + rng.int(REGION_W - 2);
    }
    map[y][x] = GLYPH.floor;
    gates.push({ x, y, a, b, dir, hazard: null, closed: false, isNew: false });
  }

  // --- BFS dari region start untuk urutan kedalaman region.
  const depth = { 0: 0 };
  const queue = [0];
  const gateByPair = new Map();
  for (const g of gates) gateByPair.set(g.a + "-" + g.b, g);
  while (queue.length) {
    const cur = queue.shift();
    for (const g of gates) {
      const other = g.a === cur ? g.b : g.b === cur ? g.a : -1;
      if (other >= 0 && depth[other] === undefined) {
        depth[other] = depth[cur] + 1;
        queue.push(other);
      }
    }
  }

  // --- Hazard di 5 gerbang: tiap tipe sekali. Gear pasangannya ditaruh
  // di region yang sudah terjangkau SEBELUM gerbang itu (sisi start).
  const hazardTypes = rng.shuffle(Object.keys(HAZARDS));
  const shuffledGates = rng.shuffle(gates);
  const taken = new Set();
  const gearTiles = [];
  const hazardGates = shuffledGates.slice(0, 5);
  hazardGates.forEach((gate, i) => {
    const type = hazardTypes[i % hazardTypes.length];
    gate.hazard = type;
    map[gate.y][gate.x] = HAZARDS[type].glyph;
    const gearKind = HAZARDS[type].gear;
    if (gearKind) {
      // Sisi gerbang yang lebih dekat ke start (depth lebih kecil).
      const nearIdx = depth[gate.a] <= depth[gate.b] ? gate.a : gate.b;
      const spot = randomFloorTile(rng, regions[nearIdx].rect, taken);
      gearTiles.push({ x: spot.x, y: spot.y, kind: gearKind });
      map[spot.y][spot.x] = GLYPH[gearKind];
    }
  });

  // Rations: dua cache di region awal (depth 0-1).
  const rationTiles = [];
  const earlyRegions = regions.filter((r) => (depth[r.idx] || 0) <= 1);
  for (let i = 0; i < 2; i++) {
    const reg = earlyRegions[rng.int(earlyRegions.length)];
    const spot = randomFloorTile(rng, reg.rect, taken);
    rationTiles.push({ x: spot.x, y: spot.y });
    map[spot.y][spot.x] = GLYPH.rations;
  }

  // --- Quest: tepat satu, target region depth >= 2, clue menamai region
  // dan landmark-nya (true clue — selalu benar dan bisa diikuti).
  const questType = rng.pick(Object.keys(QUESTS));
  const questDef = QUESTS[questType];
  const deepRegions = regions.filter((r) => (depth[r.idx] || 0) >= 2);
  const targetRegion = rng.pick(deepRegions);
  const questSpot = randomFloorTile(rng, targetRegion.rect, taken);
  map[questSpot.y][questSpot.x] = questDef.itemGlyph;
  const clue =
    questDef.itemName.charAt(0).toUpperCase() +
    questDef.itemName.slice(1) +
    " " +
    questDef.verb +
    " " +
    questDef.prep +
    " " +
    targetRegion.landmark +
    " of " +
    targetRegion.name +
    ".";

  // --- Encounter: sekawanan serigala di satu gerbang depth >= 1,
  // dan seorang pendaki tersesat di satu region depth 1.
  const wolfGate = rng.pick(
    gates.filter((g) => (depth[g.a] || 0) >= 1 || (depth[g.b] || 0) >= 1),
  );
  const wolfTile = { x: wolfGate.x, y: wolfGate.y };
  const climberRegion = rng.pick(regions.filter((r) => (depth[r.idx] || 0) === 1));
  const climberSpot = randomFloorTile(rng, climberRegion.rect, taken);
  map[climberSpot.y][climberSpot.x] = GLYPH.climber;

  // Posisi start: tengah region 0.
  const startRect = regions[0].rect;
  const start = {
    x: startRect.x0 + Math.floor(REGION_W / 2),
    y: startRect.y0 + Math.floor(REGION_H / 2),
  };

  return {
    seed,
    map,
    regions,
    gates,
    depth,
    gearTiles,
    rationTiles,
    quest: {
      type: questType,
      label: questDef.label,
      itemName: questDef.itemName,
      itemGlyph: questDef.itemGlyph,
      targetRegion: targetRegion.idx,
      clue,
      tile: questSpot,
    },
    wolfTile,
    wolfGate,
    climberTile: climberSpot,
    start,
    changed: false,
    changeNotes: [],
  };
}

export function tileAt(world, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return GLYPH.wall;
  return world.map[y][x];
}

export function gateAt(world, x, y) {
  for (const g of world.gates) {
    if (g.x === x && g.y === y) return g;
  }
  return null;
}

// --- Return journey: setelah quest selesai, pass BERUBAH.
// Gerbang yang dipakai menuju target ditutup rockfall; satu celah baru
// dibuka di dinding lain; region di kedua sisi gerbang tertutup
// ditandai CHANGED.
export function applyReturnChanges(world, usedGate) {
  if (world.changed) return [];
  const notes = [];
  const rng = makeRng(world.seed + ":return");

  // 1. Tutup gerbang yang baru dilewati (atau satu gerbang acak bila
  // tidak diketahui) dengan rockfall.
  const toClose = usedGate || rng.pick(world.gates);
  toClose.closed = true;
  world.map[toClose.y][toClose.x] = GLYPH.rockfall;
  const ra = world.regions[toClose.a];
  const rb = world.regions[toClose.b];
  ra.changed = true;
  rb.changed = true;
  notes.push(
    "ROCKFALL seals the old pass between " +
      ra.name +
      " and " +
      rb.name +
      ".",
  );

  // 2. Buka celah BARU di dinding yang sama, di posisi berbeda.
  let newGap = null;
  for (let tries = 0; tries < 40 && !newGap; tries++) {
    let x;
    let y;
    if (toClose.dir === "h") {
      x = toClose.x;
      y = ra.rect.y0 + rng.int(REGION_H);
    } else {
      y = toClose.y;
      x = ra.rect.x0 + rng.int(REGION_W);
    }
    if (world.map[y][x] === GLYPH.wall) {
      newGap = { x, y };
    }
  }
  if (newGap) {
    world.map[newGap.y][newGap.x] = GLYPH.newPass;
    world.gates.push({
      x: newGap.x,
      y: newGap.y,
      a: toClose.a,
      b: toClose.b,
      dir: toClose.dir,
      hazard: null,
      closed: false,
      isNew: true,
    });
    notes.push(
      "A fresh trail is cut through the wall — a NEW PASS opens between " +
        ra.name +
        " and " +
        rb.name +
        " (=).",
    );
  }

  // 3. Badai baru muncul di satu region dalam perjalanan pulang.
  const stormRegion = rng.pick(
    world.regions.filter((r) => r.idx !== 0 && r.idx !== world.quest.targetRegion),
  );
  const rect = stormRegion.rect;
  const sx = rect.x0 + 2 + rng.int(REGION_W - 4);
  const sy = rect.y0 + 1 + rng.int(REGION_H - 2);
  if (world.map[sy][sx] === GLYPH.floor) {
    world.map[sy][sx] = GLYPH.storm;
    stormRegion.changed = true;
    notes.push("A storm front rolls into " + stormRegion.name + " (*).");
  }

  world.changed = true;
  world.changeNotes = notes;
  return notes;
}
