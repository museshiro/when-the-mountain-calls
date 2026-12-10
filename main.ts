// main.ts — build script (Node 22 standard library only, no dependencies).
// Menyalin game/ + screenshots/ ke /output lalu menulis /output/dossier.json
// lewat buildDossier dari vendor. Deterministik: dua kali run menghasilkan
// byte dossier yang sama. Path repo di-resolve dari import.meta.url,
// BUKAN dari cwd. Tidak pernah menghapus /output itu sendiri.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function main(): void {
  try {
    mkdirSync(outDir, { recursive: true });
  } catch (err) {
    console.error("FAILED to create output dir " + outDir + ": " + String(err));
    process.exit(1);
  }

  const gameSrc = join(repoRoot, "game");
  const shotsSrc = join(repoRoot, "screenshots");
  if (!existsSync(gameSrc)) {
    console.error("FAILED: game/ not found under repo root " + repoRoot);
    process.exit(1);
  }
  if (!existsSync(shotsSrc)) {
    console.error("FAILED: screenshots/ not found under repo root " + repoRoot);
    process.exit(1);
  }

  try {
    cpSync(gameSrc, join(outDir, "game"), { recursive: true });
    cpSync(shotsSrc, join(outDir, "screenshots"), { recursive: true });
  } catch (err) {
    console.error("FAILED to copy game/screenshots to " + outDir + ": " + String(err));
    process.exit(1);
  }

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, CAPS);
  } catch (err) {
    const msg = err instanceof Error ? err.name + ": " + err.message : String(err);
    console.error("FAILED buildDossier: " + msg);
    process.exit(1);
  }

  try {
    writeFileSync(join(outDir, "dossier.json"), dossier);
  } catch (err) {
    console.error("FAILED to write dossier.json: " + String(err));
    process.exit(1);
  }

  console.log("OK: wrote " + join(outDir, "dossier.json") + " (" + dossier.length + " bytes)");
}

main();
