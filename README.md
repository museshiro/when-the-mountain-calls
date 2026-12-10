[![When the Mountain Calls](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/museshiro/when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/museshiro/when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls: The ASCII Roguelike

A turn-based ASCII roguelike in the desktop browser. One adventurer `@`
crosses a seeded mountain pass of **nine connected regions** (a 3x3 grid,
each region joined to its neighbours by gates and passes). Every seed deals
exactly one quest — recover a relic, break a curse, or drive out a beast —
and every seed hides a **true clue** that names the region and landmark
where the quest waits, so the clue can actually be followed.

Gear opens the way through danger: a rope climbs cliffs, a torch lights
dark hollows, crampons grip ice shelves, rations outlast storms, and a ward
charm turns cursed ground. Crossing a hazard without the right gear costs
blood — so gear shapes every routing decision.

Finish the quest and the pass **changes behind you**: a rockfall seals the
old road, a fresh trail is cut through the wall, a storm rolls in, and
regions are marked CHANGED. The way home is never the way you came.

Death ends the run. The outcome screen reports quest result, cause of
death, regions visited, turns, and seed.

Play it in the bounty: [When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

## How to play

Open `game/index.html` in a desktop browser. No network needed — everything
is local.

| Key | Action |
| --- | --- |
| Arrow keys / `hjkl` | Move (one turn) |
| `.` or Space | Wait, catch your breath (+8 stamina) |
| `F` | Eat rations (+20 HP) |
| `1` / `2` / `3` | Choose in an encounter |
| `R` | Restart after death or victory |

## Quests (one per seed)

- **Recover the Relic** — find the Bell of First Snow (`$`) and carry it home.
- **Break the Curse** — reach the Silent Bell (`O`) with a ward charm and break it.
- **Drive Out the Beast** — drive the Grey Maw (`M`) from its den; fire (a torch) helps.

## Gear & hazards

| Hazard | Gear that opens it | Without the gear |
| --- | --- | --- |
| Cliff `^` | Rope `r` | −15 HP |
| Dark hollow `:` | Torch `t` | −8 HP |
| Ice shelf `~` | Crampons `c` | −10 HP |
| Storm front `*` | Rations `f` (shelter) | −12 HP |
| Cursed ground `%` | Ward charm `u` | −20 HP |

## Encounters

Ordinary encounters force real choices with different costs: a wolf pack
on a narrow pass (fight with a torch, throw rations as a decoy, or sneak
around and risk being spotted), and a stranded climber (share rations,
carry her, or walk on).

## Screenshots

Deterministic shot modes via query param (fixed seed `MOUNTAIN-1`):

- `?shot=start` — the opening pass with full HUD
- `?shot=encounter` — the wolf pack encounter with three real choices
- `?shot=return` — the changed pass on the journey home
- `?shot=end` — the outcome screen

## Build

`node main.ts` copies `game/` and `screenshots/` into `/output` and writes
`/output/dossier.json`. Node 22 standard library only, no dependencies.
Two runs produce byte-identical dossiers.

## Credits

ASCII art & code original — dibuat untuk bounty ini.
