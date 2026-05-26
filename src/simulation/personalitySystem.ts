import { Civilization, CivilizationPersonality } from '../types';

/** Five civilization archetypes. */
interface Archetype {
  name: string;
  personality: CivilizationPersonality;
}

const ARCHETYPES: Archetype[] = [
  {
    name: '战争文明',
    personality: { aggression: 90, expansionism: 80, innovation: 40, stabilityBias: 50 },
  },
  {
    name: '帝国文明',
    personality: { aggression: 70, expansionism: 95, innovation: 60, stabilityBias: 40 },
  },
  {
    name: '商业文明',
    personality: { aggression: 10, expansionism: 20, innovation: 70, stabilityBias: 80 },
  },
  {
    name: '学术文明',
    personality: { aggression: 5, expansionism: 10, innovation: 95, stabilityBias: 70 },
  },
  {
    name: '平衡文明',
    personality: { aggression: 50, expansionism: 50, innovation: 50, stabilityBias: 50 },
  },
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Pick a random archetype and apply ±10 jitter to each trait. */
export function generatePersonality(): CivilizationPersonality {
  const arch = ARCHETYPES[Math.floor(Math.random() * ARCHETYPES.length)];
  return {
    aggression: clamp(arch.personality.aggression + randJitter(), 0, 100),
    expansionism: clamp(arch.personality.expansionism + randJitter(), 0, 100),
    innovation: clamp(arch.personality.innovation + randJitter(), 0, 100),
    stabilityBias: clamp(arch.personality.stabilityBias + randJitter(), 0, 100),
  };
}

function randJitter(): number {
  return Math.floor(Math.random() * 21) - 10; // -10 .. +10
}

/**
 * Calculate military power each year.
 * Formula: M = P × (1 + 0.05 × T) × (0.5 + S / 100)
 *   P = population
 *   T = technology
 *   S = stability
 */
export function calculateMilitaryPower(civ: Civilization): number {
  const P = civ.population;
  const T = civ.technology;
  const S = civ.stability;
  return Math.floor(P * (1 + 0.05 * T) * (0.5 + S / 100));
}

/** Aggression modifier for population growth rate. */
export function getAggressionGrowthModifier(personality: CivilizationPersonality): number {
  if (personality.aggression > 80) return -0.005;
  if (personality.aggression < 20) return 0.003;
  return 0;
}
