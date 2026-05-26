import { Civilization, GameEvent, Region } from '../types';
import { TechnologyAge, getTechnologyAge, AGE_DISCOVERIES, AGE_LABELS } from './technologyAges';
import { getGridDimensions } from './worldGenerator';

/** Base annual tech growth. */
const BASE_GROWTH = 0.05;

/** Trigger a discovery every N technology points gained since last discovery. */
const DISCOVERY_INTERVAL = 5;

const AGE_ORDER = [
  TechnologyAge.Tribal,
  TechnologyAge.Ancient,
  TechnologyAge.Classical,
  TechnologyAge.Medieval,
  TechnologyAge.Renaissance,
  TechnologyAge.Industrial,
  TechnologyAge.Modern,
  TechnologyAge.Information,
  TechnologyAge.Space,
];

/**
 * When a civ enters age[N], automatically grant all discoveries from age[N-2].
 * Returns events for newly granted discoveries.
 */
export function autoGrantDiscoveries(
  civ: Civilization,
  newAge: TechnologyAge,
  year: number,
): GameEvent[] {
  const idx = AGE_ORDER.indexOf(newAge);
  if (idx < 2) return []; // No age two levels behind

  const grantAge = AGE_ORDER[idx - 2];
  const pool = AGE_DISCOVERIES[grantAge] || [];
  const events: GameEvent[] = [];

  for (const d of pool) {
    if (!civ.discoveries.includes(d)) {
      civ.discoveries.push(d);
      events.push({
        year,
        type: 'tech',
        content: `${civ.fullName}掌握了${grantAge}时代的遗留知识，获得了${d}`,
      });
    }
  }
  return events;
}

/**
 * Compute annual technology growth for a civ.
 * Formula: baseGrowth * (1 + innovation / 100)
 */
export function computeTechGrowth(civ: Civilization, techSpeed: number): number {
  const base = BASE_GROWTH * (techSpeed / 100);
  const innovationMod = 1 + civ.personality.innovation / 100;
  return base * innovationMod + (Math.random() - 0.5) * 0.02;
}

/**
 * Check for tech discoveries. One discovery per DISCOVERY_INTERVAL tech points.
 * `isValid` predicate can filter out invalid discoveries for this civ (e.g. non-coastal → no nav).
 * Returns events for new discoveries.
 */
export function checkDiscoveries(
  civ: Civilization,
  prevTechnology: number,
  year: number,
  isValid?: (discovery: string) => boolean,
): GameEvent[] {
  const events: GameEvent[] = [];
  const currentAge = getTechnologyAge(civ.technology);

  const prevSlots = Math.floor(prevTechnology / DISCOVERY_INTERVAL);
  const currSlots = Math.floor(civ.technology / DISCOVERY_INTERVAL);

  for (let slot = prevSlots + 1; slot <= currSlots; slot++) {
    const available: string[] = [];
    for (const age of Object.values(TechnologyAge)) {
      const pool = AGE_DISCOVERIES[age] || [];
      for (const d of pool) {
        if (!civ.discoveries.includes(d) && (!isValid || isValid(d))) {
          available.push(d);
        }
      }
      if (age === currentAge) break;
    }

    if (available.length === 0) continue;

    const discovery = available[Math.floor(Math.random() * available.length)];
    civ.discoveries.push(discovery);

    events.push({
      year,
      type: 'tech',
      content: `${civ.fullName}发明了${discovery}`,
    });
  }

  return events;
}

/**
 * Technology diffusion: civs learn from more advanced bordering neighbors.
 * If neighbor.technology > civ.technology + 5 → civ.technology += 0.1
 */
export function applyTechnologySpread(
  civ: Civilization,
  regions: Region[],
  allCivs: Civilization[],
  worldSize: string,
  year: number,
): GameEvent[] {
  const { cols, rows } = getGridDimensions(worldSize);
  const events: GameEvent[] = [];

  // Find bordering civ IDs
  const owned = regions.filter(r => r.ownerId === civ.id);
  const borderIds = new Set<number>();
  for (const r of owned) {
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nx = r.x + dx;
      const ny = r.y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
        const adj = regions[ny * cols + nx];
        if (adj.ownerId !== null && adj.ownerId !== civ.id) {
          borderIds.add(adj.ownerId);
        }
      }
    }
  }

  for (const neighborId of borderIds) {
    const neighbor = allCivs.find(c => c.id === neighborId);
    if (!neighbor || !neighbor.alive) continue;

    if (neighbor.technology > civ.technology + 5) {
      civ.technology += 0.1;
      events.push({
        year,
        type: 'tech',
        content: `${civ.fullName}吸收了${neighbor.fullName}的先进知识`,
      });
      break; // One diffusion per year max
    }
  }

  return events;
}

/**
 * Check if a civ has entered a new technology age.
 * Returns an event if so, null otherwise.
 */
export function checkAgeTransition(
  civ: Civilization,
  prevAge: TechnologyAge,
  year: number,
): GameEvent | null {
  const newAge = getTechnologyAge(civ.technology);
  if (newAge !== prevAge) {
    civ.technologyAge = newAge;
    return {
      year,
      type: 'tech',
      content: `${civ.fullName}进入${AGE_LABELS[newAge]}`,
    };
  }
  return null;
}

/**
 * Compute the world technology level (average of all alive civs).
 */
export function computeWorldTechLevel(civilizations: Civilization[]): number {
  const alive = civilizations.filter(c => c.alive);
  if (alive.length === 0) return 0;
  return alive.reduce((s, c) => s + c.technology, 0) / alive.length;
}

/**
 * Check if world age has changed.
 */
export function checkWorldAgeTransition(
  prevWorldAge: TechnologyAge,
  worldTechLevel: number,
  year: number,
): { newAge: TechnologyAge; event: GameEvent | null } {
  const newAge = getTechnologyAge(worldTechLevel);
  if (newAge !== prevWorldAge) {
    return {
      newAge,
      event: {
        year,
        type: 'world',
        content: `世界进入${AGE_LABELS[newAge]}`,
      },
    };
  }
  return { newAge: prevWorldAge, event: null };
}
