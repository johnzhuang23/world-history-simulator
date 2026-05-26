import { Civilization, Region } from '../types';
import { getAggressionGrowthModifier } from './personalitySystem';

/** Terrain carrying capacity per tile. */
export const TERRAIN_CAPACITY: Record<string, number> = {
  plains: 100000,
  forest: 60000,
  mountain: 30000,
  desert: 20000,
};

/** Compute total population capacity from owned land tiles, boosted by technology. */
export function getCarryingCapacity(civ: Civilization, regions: Region[]): number {
  let total = 0;
  for (const r of regions) {
    if (r.ownerId === civ.id && r.type !== 'ocean') {
      total += TERRAIN_CAPACITY[r.type] ?? 0;
    }
  }
  // Tech bonus: +1% capacity per tech level
  return Math.floor(total * (1 + civ.technology * 0.01));
}

/** Compute logistic growth rate with tech, stability, and personality modifiers. */
export function getGrowthRate(civ: Civilization): number {
  const baseRate = 0.02;
  const techBonus = civ.technology * 0.001;
  const stabilityMod = (civ.stability - 50) * 0.0004;
  const aggressionMod = getAggressionGrowthModifier(civ.personality);
  return clamp(baseRate + techBonus + stabilityMod + aggressionMod, -0.05, 0.08);
}

/**
 * Logistic growth: P_next = P + r × P × (1 - P / K)
 * Returns the new population value and whether overpopulation occurred.
 */
export function updatePopulation(
  civ: Civilization,
  regions: Region[],
): { newPopulation: number; overPopulated: boolean } {
  const K = getCarryingCapacity(civ, regions);
  if (K <= 0) return { newPopulation: 0, overPopulated: false };

  const r = getGrowthRate(civ);
  const growth = r * civ.population * (1 - civ.population / K);
  const newPop = Math.max(0, Math.floor(civ.population + growth));

  const overPopulated = newPop > K;

  return { newPopulation: newPop, overPopulated };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Starting stability for a new civilization. */
export const INITIAL_STABILITY = 50;
