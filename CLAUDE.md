# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server (Vite HMR)
npx tsc --noEmit     # Type-check only, no emit
npm run build        # Full build (tsc + vite build)
```

## Architecture

This is a pure-frontend world history simulation game. No backend, no database — all state lives in React memory.

### Data flow

```
ConfigScreen → App (GameState) → simulateYear() each tick
                  ├── WorldMap (Canvas, reads regions + civilizations)
                  ├── HistoryPanel (reads events)
                  ├── ControlPanel (play/pause/speed)
                  └── FinalReport (modal on end-year)
```

`App.tsx` owns the single `GameState` object via `useState`. A `setInterval` drives the simulation loop: each tick calls `simulateYear()`, which mutates cloned copies of `regions[]` and `civilizations[]` and returns new events. Cloning is essential — without it, React skips re-renders because the array references don't change.

### Key types (`src/types/index.ts`)

- **`Region`** — a grid cell with `type` (ocean/plains/forest/mountain/desert) and `ownerId`
- **`Civilization`** — `alive` + `spawnYear` control presence on map; `hasNavigation` gates ocean-crossing expansion; `deathYear` is set when eliminated
- **`GameEvent`** — immutable log entry with `year`, `content`, `type`
- **`GameState`** — aggregates config + regions + civilizations + events + counters

### Simulation modules (`src/simulation/`)

| Module | Responsibility |
|--------|---------------|
| `worldGenerator.ts` | Grid creation via cellular automata, terrain assignment |
| `civilizationGenerator.ts` | Name generation, initial placement, gradual spawning (≤10% at year 0, rest over years 1–99) |
| `historyEngine.ts` | Per-year tick: pop/tech/military growth, territory expansion, war resolution, disaster/golden-age, death/birth |
| `eventGenerator.ts` | Pure functions returning `GameEvent` objects from templates |

### Simulation rules to preserve

- Civilizations spawn gradually — at most `ceil(count * 0.1)` at year 0, the rest across years 1–99 via `spawnYear`
- `hasNavigation` is a boolean gate: without it, expansion is limited to directly adjacent land. With it, civs can hop one ocean tile to reach distant land
- Territory count reaching 0 triggers elimination (`alive = false`, `deathYear` recorded, all regions released)
- Events array is **newest-first**: `[...result.events, ...prev.events]`. Components slice from the head for display
- `simulateYear()` mutates its arguments in place — callers must pass cloned arrays to avoid stale-reference bugs in React

### Component responsibilities

- **`WorldMap`** renders to `<canvas>` via `useEffect` — redraws whenever `regions` or `civilizations` references change. Owned land = civ color, unowned land = terrain color, ocean = blue
- **`HistoryPanel`** takes `events` (newest-first) and displays `events.slice(0, 500)` with color-coded event types
- **`FinalReport`** reverses the chronicle slice for chronological display (oldest first)
