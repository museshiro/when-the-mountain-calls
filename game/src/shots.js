// shots.js — mode screenshot deterministik (?shot=...).
// Seed tetap MOUNTAIN-1; tiap adegan dibangun lewat fungsi game yang
// sama seperti permainan biasa (move / stepOnto / applyReturnChanges),
// bukan render palsu.

import { GLYPH } from "./config.js";
import { tileAt, regionAt } from "./world.js";
import { move, teleport, stepOnto, chooseEncounterOption } from "./main.js";

function openTiles(state) {
  // Cari jalur bebas dari posisi pemain ke target lewat BFS sederhana
  // di atas tile yang bisa dilewati ('#' dan 'X' penghalang).
  const W = state.world.map[0].length;
  const H = state.world.map.length;
  const passable = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const t = state.world.map[y][x];
    return t !== GLYPH.wall && t !== GLYPH.rockfall;
  };
  return { passable, W, H };
}

function walkTo(state, tx, ty, stopRegion) {
  // BFS lalu jalankan move() selangkah demi selangkah (logika asli).
  // Bila encounter terbuka di tengah jalan, selesaikan dengan pilihan
  // yang masuk akal (pakai logika game asli) lalu lanjut berjalan.
  // Bila stopRegion diberikan, berhenti sebelum melangkah ke region itu.
  const { passable, W, H } = openTiles(state);
  const start = { x: state.player.x, y: state.player.y };
  const prev = new Map();
  const key = (x, y) => x + "," + y;
  const queue = [start];
  prev.set(key(start.x, start.y), null);
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === tx && cur.y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!passable(nx, ny)) continue;
      const k = key(nx, ny);
      if (prev.has(k)) continue;
      prev.set(k, { x: cur.x, y: cur.y });
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(tx, ty))) return false;
  const path = [];
  let cur = { x: tx, y: ty };
  while (cur && !(cur.x === start.x && cur.y === start.y)) {
    path.unshift(cur);
    cur = prev.get(key(cur.x, cur.y));
  }
  for (const step of path) {
    if (state.mode !== "play") return false;
    if (stopRegion !== undefined && regionAt(step.x, step.y) === stopRegion) return true;
    const dx = step.x - state.player.x;
    const dy = step.y - state.player.y;
    move(state, dx, dy);
    if (state.mode === "encounter" && state.encounter) {
      const opts = state.encounter.options;
      const pick = opts.find((o) => o.key === "2" && o.enabled)
        || opts.find((o) => o.key === "1" && o.enabled)
        || opts.find((o) => o.key === "3");
      chooseEncounterOption(state, pick.key);
    }
    if (state.mode !== "play") return false;
  }
  return true;
}

function shotStart(state) {
  // Layar awal apa adanya: HUD lengkap + peta pass.
}

function shotEncounter(state) {
  // Berjalan (logika asli) ke gerbang serigala, lalu melangkah masuk
  // hingga panel pilihan terbuka.
  const w = state.world.wolfTile;
  // Teleport ke sel di sebelah gerbang (tanpa memicu tile), lalu satu
  // langkah nyata masuk ke gerbang serigala.
  const adj = [
    { x: w.x + 1, y: w.y },
    { x: w.x - 1, y: w.y },
    { x: w.x, y: w.y + 1 },
    { x: w.x, y: w.y - 1 },
  ].find((p) => {
    const t = tileAt(state.world, p.x, p.y);
    return t !== GLYPH.wall && t !== GLYPH.rockfall;
  });
  if (!adj) return;
  teleport(state, adj.x, adj.y);
  // Beri bekal agar ketiga pilihan tampil bermakna: torch + rations.
  state.gear.torch = true;
  state.gear.rations = 2;
  state.player.hp = 86;
  state.player.stamina = 74;
  state.turns = 23;
  move(state, w.x - adj.x, w.y - adj.y);
}

function shotReturn(state) {
  // Selesaikan quest lewat jalur asli: berjalan ke quest tile,
  // ambil item (memicu applyReturnChanges), lalu berjalan pulang
  // sebagian — peta sudah berubah di layar.
  const q = state.world.quest.tile;
  // Bekal agar perjalanan ke quest tidak mati di tengah jalan.
  state.gear.rope = true;
  state.gear.torch = true;
  state.gear.crampons = true;
  state.gear.charm = true;
  state.gear.rations = 3;
  walkTo(state, q.x, q.y);
  if (!state.questDone) {
    // Fallback deterministik bila BFS terhalang encounter: teleport
    // ke sebelah quest tile lalu melangkah masuk.
    const adj = [
      { x: q.x + 1, y: q.y },
      { x: q.x - 1, y: q.y },
      { x: q.x, y: q.y + 1 },
      { x: q.x, y: q.y - 1 },
    ].find((p) => {
      const t = tileAt(state.world, p.x, p.y);
      return t !== GLYPH.wall && t !== GLYPH.rockfall;
    });
    if (adj) {
      teleport(state, adj.x, adj.y);
      move(state, q.x - adj.x, q.y - adj.y);
    }
  }
  if (state.mode === "play" && state.questDone) {
    // Berjalan pulang sebagian (menuju region start) tapi BERHENTI
    // sebelum masuk region 0, agar layar tetap menampilkan peta
    // perjalanan pulang yang berubah — bukan layar kemenangan.
    const start = state.world.start;
    walkTo(state, start.x + 4, start.y, 0);
  }
}

function shotEnd(state) {
  // Quest selesai + kembali ke Pinegate: layar kemenangan + statistik.
  shotReturn(state);
  if (state.mode !== "play") return;
  const start = state.world.start;
  teleport(state, start.x + 2, start.y);
  move(state, -1, 0);
  if (state.mode === "play") {
    // Bila langkah terakhir tidak memicu kemenangan (mis. sudah di
    // region 0), paksa satu langkah di dalam region start.
    stepOnto(state, state.player.x, state.player.y);
  }
}

export function applyShot(state, shot) {
  if (shot === "start") shotStart(state);
  else if (shot === "encounter") shotEncounter(state);
  else if (shot === "return") shotReturn(state);
  else if (shot === "end") shotEnd(state);
}
