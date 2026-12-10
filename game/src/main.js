// main.js — state game, gerakan turn-based, dan aturan main.
// Boot: baca ?seed= dan ?shot=, lalu render lewat render.js.

import {
  GLYPH,
  HAZARDS,
  GEAR,
  QUESTS,
  START_HP,
  START_STAMINA,
  START_RATIONS,
  DEFAULT_SEED,
} from "./config.js";
import { makeRng } from "./random.js";
import { generateWorld, regionAt, tileAt, gateAt, applyReturnChanges } from "./world.js";
import { renderGame } from "./render.js";
import { bindInput } from "./input.js";
import {
  wolfEncounter,
  resolveWolfChoice,
  climberEncounter,
  resolveClimberChoice,
} from "./encounters.js";
import { applyShot } from "./shots.js";

export function newGame(seed) {
  const world = generateWorld(seed);
  const state = {
    seed,
    rng: makeRng(seed + ":play"),
    world,
    player: { x: world.start.x, y: world.start.y, hp: START_HP, stamina: START_STAMINA },
    gear: { rope: false, torch: false, crampons: false, charm: false, rations: START_RATIONS },
    questDone: false,
    itemTaken: false,
    turns: 0,
    visited: new Set([0]),
    currentRegion: 0,
    log: [
      "You stand at Pinegate Foothills. The mountain calls.",
      "Quest: " + world.quest.label + " — " + world.quest.clue,
    ],
    mode: "play", // play | encounter | dead | won
    encounter: null,
    outcome: null,
    wolfDone: false,
    climberDone: false,
    lastGate: null,
    deathCause: "",
  };
  return state;
}

function pushLog(state, msg) {
  state.log.push(msg);
  if (state.log.length > 6) state.log.shift();
}

function checkDeath(state, cause) {
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.mode = "dead";
    state.deathCause = cause;
    state.outcome = buildOutcome(state, false);
    return true;
  }
  return false;
}

export function buildOutcome(state, won) {
  return {
    won,
    quest: state.world.quest.label,
    questDone: state.questDone,
    deathCause: state.deathCause,
    regionsVisited: state.visited.size,
    turns: state.turns,
    hp: state.player.hp,
    seed: state.seed,
  };
}

function visitRegion(state) {
  const idx = regionAt(state.player.x, state.player.y);
  if (idx >= 0) {
    state.currentRegion = idx;
    if (!state.visited.has(idx)) {
      state.visited.add(idx);
      const reg = state.world.regions[idx];
      pushLog(
        state,
        "You enter " + reg.name + " (" + state.visited.size + "/9 regions)." +
          (reg.changed ? " This place has CHANGED." : ""),
      );
    }
  }
}

function collectTile(state) {
  const { x, y } = state.player;
  const tile = tileAt(state.world, x, y);
  const world = state.world;

  // Gear di lantai.
  for (const g of world.gearTiles) {
    if (g.x === x && g.y === y && world.map[y][x] === GLYPH[g.kind]) {
      state.gear[g.kind] = true;
      world.map[y][x] = GLYPH.floor;
      pushLog(state, "Picked up: " + GEAR[g.kind].name + " — " + GEAR[g.kind].desc + ".");
      return;
    }
  }
  // Rations cache.
  for (const r of world.rationTiles) {
    if (r.x === x && r.y === y && world.map[y][x] === GLYPH.rations) {
      state.gear.rations += 1;
      world.map[y][x] = GLYPH.floor;
      pushLog(state, "Found a food cache. Rations +1 (now " + state.gear.rations + ").");
      return;
    }
  }
  // Quest tile.
  const q = world.quest;
  if (q.tile.x === x && q.tile.y === y && !state.itemTaken) {
    if (q.type === "relic") {
      state.itemTaken = true;
      state.questDone = true;
      world.map[y][x] = GLYPH.floor;
      pushLog(state, "You lift the Bell of First Snow from the snow. It rings once, clear and cold.");
      finishQuest(state);
    } else if (q.type === "curse") {
      if (state.gear.charm) {
        state.itemTaken = true;
        state.questDone = true;
        world.map[y][x] = GLYPH.floor;
        pushLog(state, "Your ward charm flares. The Silent Bell cracks — the curse breaks like ice.");
        finishQuest(state);
      } else {
        state.player.hp -= 10;
        pushLog(state, "The curse coils around you. You need a ward charm to break it. (-10 HP)");
        checkDeath(state, "Consumed by the curse of the Silent Bell");
      }
    } else if (q.type === "beast") {
      if (state.gear.torch) {
        state.gear.torch = false;
        state.player.hp -= 10;
        state.itemTaken = true;
        state.questDone = true;
        world.map[y][x] = GLYPH.floor;
        pushLog(state, "Fire drives the Grey Maw from its den, howling into the dark. Torch lost. (-10 HP)");
        finishQuest(state);
      } else {
        state.player.hp -= 30;
        pushLog(state, "The Grey Maw mauls you and holds its den. Bring fire — a torch — to drive it out. (-30 HP)");
        checkDeath(state, "Mauled by the Grey Maw");
      }
    }
  }
}

function finishQuest(state) {
  const notes = applyReturnChanges(state.world, state.lastGate);
  for (const n of notes) pushLog(state, n);
  pushLog(state, "THE PASS HAS CHANGED. Return to Pinegate Foothills (region 1) to finish the run.");
}

function crossHazard(state, gate) {
  const hz = HAZARDS[gate.hazard];
  if (!hz) return false;
  if (gate.hazard === "storm") {
    if (state.gear.rations > 0) {
      state.gear.rations -= 1;
      pushLog(state, hz.withGear);
      return false;
    }
    state.player.hp -= hz.costHp;
    pushLog(state, hz.noGear);
    return checkDeath(state, "Lost to the storm front");
  }
  if (hz.gear && state.gear[hz.gear]) {
    pushLog(state, hz.withGear);
    return false;
  }
  state.player.hp -= hz.costHp;
  pushLog(state, hz.noGear);
  return checkDeath(state, "Died crossing the " + hz.name.toLowerCase());
}

// Masuk ke tile tujuan (setelah lolos dinding). Mengembalikan false bila
// langkah dibatalkan (mis. encounter terbuka atau dinding).
export function stepOnto(state, nx, ny) {
  const tile = tileAt(state.world, nx, ny);
  if (tile === GLYPH.wall || tile === GLYPH.rockfall) {
    pushLog(state, tile === GLYPH.rockfall ? "Rockfall blocks the old pass. Find the new trail (=)." : "The mountain wall is impassable.");
    return false;
  }
  const gate = gateAt(state.world, nx, ny);
  if (gate && !state.wolfDone && state.world.wolfTile.x === nx && state.world.wolfTile.y === ny) {
    state.player.x = nx;
    state.player.y = ny;
    state.mode = "encounter";
    state.encounter = wolfEncounter(state);
    pushLog(state, "Wolves block the narrow pass!");
    return true;
  }
  if (!state.climberDone && state.world.climberTile.x === nx && state.world.climberTile.y === ny) {
    state.player.x = nx;
    state.player.y = ny;
    state.mode = "encounter";
    state.encounter = climberEncounter(state);
    pushLog(state, "A stranded climber waves you over.");
    return true;
  }
  state.player.x = nx;
  state.player.y = ny;
  if (gate) {
    state.lastGate = gate;
    if (gate.hazard) {
      if (crossHazard(state, gate)) return true; // mati di hazard
    }
  }
  collectTile(state);
  if (state.mode === "dead") return true;
  visitRegion(state);
  // Menang: kembali ke region start dengan quest selesai.
  if (state.questDone && regionAt(nx, ny) === 0) {
    state.mode = "won";
    state.outcome = buildOutcome(state, true);
    pushLog(state, "You return to Pinegate Foothills. The mountain lets you go.");
  }
  return true;
}

export function move(state, dx, dy) {
  if (state.mode !== "play") return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  const tile = tileAt(state.world, nx, ny);
  if (tile === GLYPH.wall || tile === GLYPH.rockfall) {
    pushLog(state, tile === GLYPH.rockfall ? "Rockfall blocks the old pass. Find the new trail (=)." : "The mountain wall is impassable.");
    render(state);
    return;
  }
  state.turns += 1;
  if (state.player.stamina > 0) {
    state.player.stamina -= 1;
  } else {
    state.player.hp -= 2;
    pushLog(state, "Exhausted. Every step costs blood. (-2 HP)");
    if (checkDeath(state, "Collapsed from exhaustion on the mountain")) {
      render(state);
      return;
    }
  }
  stepOnto(state, nx, ny);
  render(state);
}

export function waitTurn(state) {
  if (state.mode !== "play") return;
  state.turns += 1;
  state.player.stamina = Math.min(100, state.player.stamina + 8);
  pushLog(state, "You catch your breath. (+8 stamina)");
  render(state);
}

export function eatRations(state) {
  if (state.mode !== "play") return;
  if (state.gear.rations <= 0) {
    pushLog(state, "No rations left.");
    render(state);
    return;
  }
  if (state.player.hp >= 100) {
    pushLog(state, "Already at full health.");
    render(state);
    return;
  }
  state.gear.rations -= 1;
  state.turns += 1;
  state.player.hp = Math.min(100, state.player.hp + 20);
  pushLog(state, "You eat. (+20 HP, rations left: " + state.gear.rations + ")");
  render(state);
}

export function chooseEncounterOption(state, key) {
  if (state.mode !== "encounter" || !state.encounter) return;
  let result = null;
  if (state.encounter.id === "wolves") result = resolveWolfChoice(state, key);
  else if (state.encounter.id === "climber") result = resolveClimberChoice(state, key);
  if (result === null) {
    pushLog(state, "That choice is not available.");
    render(state);
    return;
  }
  state.turns += 1;
  state.encounter = null;
  state.mode = "play";
  if (checkDeath(state, "Slain on the mountain pass")) {
    render(state);
    return;
  }
  render(state);
}

export function restart(state) {
  const fresh = newGame(state.seed);
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  render(state);
}

export function render(state) {
  const el = document.getElementById("screen");
  if (el) el.innerHTML = renderGame(state);
}

// Teleport khusus mode screenshot: pindah tanpa memicu logika tile,
// lalu pemanggil memanggil stepOnto/move secara eksplisit.
export function teleport(state, x, y) {
  state.player.x = x;
  state.player.y = y;
}

export function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = params.get("seed") || DEFAULT_SEED;
  const shot = params.get("shot") || "";
  const state = newGame(seed);
  window.GAME = state;
  window.GAME_API = { newGame, move, waitTurn, eatRations, chooseEncounterOption, restart, teleport, stepOnto, render };
  if (shot) applyShot(state, shot);
  render(state);
  bindInput(state);
}

if (typeof document !== "undefined") {
  boot();
}
