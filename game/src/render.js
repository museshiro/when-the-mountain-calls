// render.js — gambar ASCII + HUD + panel encounter + layar outcome.
// Semua teks terbaca saat screenshot dikecilkan: HUD besar dan tebal.

import { GLYPH, HAZARDS, GEAR, MAP_W, MAP_H } from "./config.js";

function bar(value, max, width) {
  const filled = Math.max(0, Math.round((value / max) * width));
  return "#".repeat(filled) + "-".repeat(Math.max(0, width - filled));
}

export function hpBar(state) {
  return bar(state.player.hp, 100, 20);
}

export function staminaBar(state) {
  return bar(state.player.stamina, 100, 20);
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function cellClass(ch, world, x, y) {
  if (ch === GLYPH.wall) return "wall";
  if (ch === GLYPH.rockfall) return "rockfall";
  if (ch === GLYPH.newPass) return "newpass";
  if (ch === GLYPH.cliff) return "cliff";
  if (ch === GLYPH.dark) return "dark";
  if (ch === GLYPH.ice) return "ice";
  if (ch === GLYPH.storm) return "storm";
  if (ch === GLYPH.curse) return "curse";
  if (ch === GLYPH.rope || ch === GLYPH.torch || ch === GLYPH.crampons || ch === GLYPH.charm) return "item";
  if (ch === GLYPH.rations) return "rations";
  if (ch === GLYPH.relic) return "quest";
  if (ch === GLYPH.shrine) return "quest";
  if (ch === GLYPH.beast) return "quest";
  if (ch === GLYPH.climber) return "climber";
  if (ch === GLYPH.tree) return "tree";
  if (ch === GLYPH.rock) return "rock";
  return "floor";
}

function renderMap(state) {
  const world = state.world;
  let out = "";
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      let ch = world.map[y][x];
      let cls = cellClass(ch, world, x, y);
      // Serigala menunggu di gerbangnya sampai dihadapi.
      if (!state.wolfDone && world.wolfTile.x === x && world.wolfTile.y === y) {
        ch = GLYPH.wolf;
        cls = "wolf";
      }
      if (state.player.x === x && state.player.y === y) {
        ch = GLYPH.player;
        cls = "player";
      }
      out += '<span class="' + cls + '">' + esc(ch) + "</span>";
    }
    out += "\n";
  }
  return out;
}

function gearLine(state) {
  const parts = [];
  if (state.gear.rope) parts.push("Rope");
  if (state.gear.torch) parts.push("Torch");
  if (state.gear.crampons) parts.push("Crampons");
  if (state.gear.charm) parts.push("Ward Charm");
  parts.push("Rations x" + state.gear.rations);
  return parts.join("  |  ");
}

function hud(state) {
  const world = state.world;
  const region = world.regions[state.currentRegion || 0];
  const changedMark = world.changed ? "  !! PASS CHANGED !!" : "";
  const questStatus = state.questDone
    ? state.mode === "won"
      ? "DONE — completed!"
      : "DONE — return to Pinegate Foothills!"
    : "in progress";
  const lines = [];
  lines.push(
    '<div class="hud-title">WHEN THE MOUNTAIN CALLS <span class="hud-dim">— an ASCII roguelike</span></div>',
  );
  lines.push(
    '<div class="hud-row"><span class="hud-label">SEED</span> ' +
      esc(state.seed) +
      '   <span class="hud-label">REGION</span> ' +
      state.visited.size +
      "/9 — " +
      esc(region.name) +
      (region.changed ? ' <span class="changed-tag">CHANGED</span>' : "") +
      changedMark +
      "</div>",
  );
  lines.push(
    '<div class="hud-row"><span class="hud-label">QUEST</span> ' +
      esc(world.quest.label) +
      " — " +
      esc(questStatus) +
      "</div>",
  );
  lines.push(
    '<div class="hud-row"><span class="hud-label">CLUE</span> ' +
      esc(world.quest.clue) +
      "</div>",
  );
  lines.push(
    '<div class="hud-row"><span class="hud-label">GEAR</span> ' +
      esc(gearLine(state)) +
      "</div>",
  );
  lines.push(
    '<div class="hud-row"><span class="hud-label">HP</span> <span class="bar">' +
      hpBar(state) +
      "</span> " +
      state.player.hp +
      '/100   <span class="hud-label">STAMINA</span> <span class="bar">' +
      staminaBar(state) +
      "</span> " +
      state.player.stamina +
      '/100   <span class="hud-label">TURNS</span> ' +
      state.turns +
      "</div>",
  );
  return lines.join("\n");
}

function legend() {
  return (
    '<div class="legend">LEGEND&nbsp; ' +
    '<span class="player">@</span> you &nbsp; ' +
    '<span class="wall">#</span> wall &nbsp; ' +
    '<span class="cliff">^</span> cliff (rope) &nbsp; ' +
    '<span class="dark">:</span> dark (torch) &nbsp; ' +
    '<span class="ice">~</span> ice (crampons) &nbsp; ' +
    '<span class="storm">*</span> storm (rations) &nbsp; ' +
    '<span class="curse">%</span> curse (ward) &nbsp; ' +
    '<span class="rockfall">X</span> rockfall &nbsp; ' +
    '<span class="newpass">=</span> new pass &nbsp; ' +
    '<span class="item">r/t/c/u</span> gear &nbsp; ' +
    '<span class="rations">f</span> rations &nbsp; ' +
    '<span class="quest">$/O/M</span> quest &nbsp; ' +
    '<span class="wolf">W</span> wolves &nbsp; ' +
    '<span class="climber">&amp;</span> climber</div>'
  );
}

function logPanel(state) {
  const lines = state.log.slice(-3).map((m) => "<div>&gt; " + esc(m) + "</div>");
  return '<div class="log">' + lines.join("\n") + "</div>";
}

function controlsLine() {
  return '<div class="controls">MOVE arrows / hjkl &nbsp;·&nbsp; WAIT . (space) &nbsp;·&nbsp; EAT rations [F] &nbsp;·&nbsp; CHOOSE [1/2/3] &nbsp;·&nbsp; RESTART [R]</div>';
}

function encounterPanel(state) {
  const e = state.encounter;
  let out = '<div class="encounter"><div class="enc-title">' + esc(e.title) + "</div>";
  out += '<div class="enc-text">' + esc(e.text) + "</div>";
  for (const opt of e.options) {
    const cls = opt.enabled ? "enc-opt" : "enc-opt disabled";
    out +=
      '<div class="' +
      cls +
      '">[' +
      opt.key +
      "] " +
      esc(opt.label) +
      " — " +
      esc(opt.detail) +
      (opt.enabled ? "" : " (" + esc(opt.disabledReason) + ")") +
      "</div>";
  }
  out += '<div class="enc-hint">Press 1, 2 or 3 to choose.</div></div>';
  return out;
}

function outcomeScreen(state) {
  const o = state.outcome;
  const won = o.won;
  const banner = won
    ? "        /\\          \n" +
      "       /  \\   /\\    \n" +
      "      / /\\ \\ /  \\   \n" +
      "     / /  \\/ /\\ \\  \n" +
      "    /_/    \\/  \\_\\ "
    : "        /\\          \n" +
      "       /  \\   /\\    \n" +
      "      / /\\ \\ /  \\   \n" +
      "     / /  \\/ /\\ \\  \n" +
      "    /_/    \\/  \\_\\ ";
  let body = "";
  body += '<div class="outcome-banner">' + esc(banner) + "</div>";
  body += '<div class="outcome-title">' + (won ? "QUEST COMPLETE" : "THE MOUNTAIN KEEPS YOU") + "</div>";
  body += '<div class="outcome-line">Quest: ' + esc(o.quest) + " — " + (o.questDone ? "COMPLETED" : "FAILED") + "</div>";
  if (!won) body += '<div class="outcome-line">Cause of death: ' + esc(o.deathCause) + "</div>";
  else body += '<div class="outcome-line">You carried the quest home through the changed pass.</div>';
  body += '<div class="outcome-line">Regions visited: ' + o.regionsVisited + "/9 &nbsp;·&nbsp; Turns: " + o.turns + " &nbsp;·&nbsp; HP left: " + o.hp + "</div>";
  body += '<div class="outcome-line">Seed: ' + esc(o.seed) + "</div>";
  body += '<div class="outcome-restart">Press [R] to climb again with the same seed.</div>';
  return body;
}

export function renderGame(state) {
  let html = "";
  html += hud(state);
  if (state.mode === "dead" || state.mode === "won") {
    html += '<div class="outcome">' + outcomeScreen(state) + "</div>";
  } else if (state.mode === "encounter" && state.encounter) {
    // Panel pilihan di samping peta: ketiganya harus terlihat penuh
    // dalam viewport 1280x720 bersama HUD dan peta.
    html += '<div class="enc-wrap">';
    html += '<div class="enc-map"><pre class="map">' + renderMap(state) + "</pre></div>";
    html += '<div class="enc-side">' + encounterPanel(state) + logPanel(state) + "</div>";
    html += "</div>";
    html += legend();
  } else {
    html += '<pre class="map">' + renderMap(state) + "</pre>";
    html += legend();
    html += logPanel(state);
    html += controlsLine();
  }
  html += '<div class="credits">ASCII art &amp; code original — dibuat untuk bounty ini. When the Mountain Calls, make.fun.</div>';
  return html;
}
