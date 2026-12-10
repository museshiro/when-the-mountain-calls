// input.js — keyboard turn-based: panah / hjkl, tunggu, makan, pilih, restart.

import { move, waitTurn, eatRations, chooseEncounterOption, restart } from "./main.js";

const DIRS = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  k: [0, -1],
  j: [0, 1],
  h: [-1, 0],
  l: [1, 0],
  K: [0, -1],
  J: [0, 1],
  H: [-1, 0],
  L: [1, 0],
};

export function bindInput(state) {
  document.addEventListener("keydown", (ev) => {
    const key = ev.key;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) {
      ev.preventDefault();
    }
    if (key === "r" || key === "R") {
      if (state.mode === "dead" || state.mode === "won") restart(state);
      return;
    }
    if (state.mode === "encounter") {
      if (key === "1" || key === "2" || key === "3") {
        chooseEncounterOption(state, key);
      }
      return;
    }
    if (state.mode !== "play") return;
    if (DIRS[key]) {
      const [dx, dy] = DIRS[key];
      move(state, dx, dy);
      return;
    }
    if (key === "." || key === " ") {
      waitTurn(state);
      return;
    }
    if (key === "f" || key === "F") {
      eatRations(state);
      return;
    }
  });
}
