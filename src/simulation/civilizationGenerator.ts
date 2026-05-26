import { Civilization, Region, WorldConfig } from '../types';
import { pickCivilizationName, pickInitialGovernment, buildFullName } from './namePool';
import { generatePersonality } from './personalitySystem';
import { getTechnologyAge } from './technologyAges';
import { assignCapital } from './capitalSystem';

const CIV_COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6',
  '#EC4899', '#F97316', '#14B8A6', '#6366F1', '#84CC16',
  '#DC2626', '#D97706', '#059669', '#2563EB', '#7C3AED',
  '#DB2777', '#EA580C', '#0D9488', '#4F46E5', '#65A30D',
  '#B91C1C', '#B45309', '#047857', '#1D4ED8', '#6D28D9',
  '#BE185D', '#C2410C', '#0F766E', '#4338CA', '#4D7C0F',
  '#E11D48', '#CA8A04', '#16A34A', '#2563EB', '#9333EA',
  '#F43F5E', '#EAB308', '#22C55E', '#3B82F6', '#A855F7',
  '#FB7185', '#FBBF24', '#4ADE80', '#60A5FA', '#C084FC',
  '#FDA4AF', '#FDE047', '#86EFAC', '#93C5FD', '#D8B4FE',
  '#FECDD3', '#FEF08A', '#BBF7D0', '#BFDBFE', '#E9D5FF',
  '#FFE4E6', '#FEF9C3', '#DCFCE7', '#DBEAFE', '#F3E8FF',
  '#991B1B', '#92400E', '#065F46', '#1E40AF', '#6B21A8',
  '#7F1D1D', '#78350F', '#064E3B', '#1E3A8A', '#581C87',
  '#881337', '#9A3412', '#115E59', '#3730A3', '#4C1D95',
  '#4C0519', '#431407', '#022C22', '#172554', '#3B0764',
  '#FCD34D', '#FDBA74', '#A7F3D0', '#93C5FD', '#C4B5FD',
  '#F9A8D4', '#FDBA74', '#5EEAD4', '#A5B4FC', '#BEF264',
];

/** Place a single civ on an available land region. Wilderness-born civs get exactly 1 tile. */
function placeCiv(civ: Civilization, regions: Region[], extraTiles = false): boolean {
  const availableLand = regions.filter(r => r.type !== 'ocean' && r.ownerId === null);
  if (availableLand.length === 0) return false;

  const homeRegion = availableLand[Math.floor(Math.random() * availableLand.length)];
  homeRegion.ownerId = civ.id;
  civ.territoryCount = 1;
  civ.alive = true;

  // Rebellion-born civs can claim extra adjacent tiles
  if (extraTiles) {
    const border: Region[] = [];
    for (const r of regions) {
      if (r.type === 'ocean' || r.ownerId !== null) continue;
      if (Math.abs(r.x - homeRegion.x) <= 1 && Math.abs(r.y - homeRegion.y) <= 1 && !(r.x === homeRegion.x && r.y === homeRegion.y)) {
        border.push(r);
      }
    }
    const toClaim = border.slice(0, 1 + Math.floor(Math.random() * 3));
    for (const r of toClaim) {
      r.ownerId = civ.id;
      civ.territoryCount++;
    }
  }

  // Set initial government based on territory count
  civ.governmentType = pickInitialGovernment(civ.territoryCount);
  civ.fullName = buildFullName(civ.name, civ.governmentType);
  return true;
}

export function generateCivilizations(
  regions: Region[],
  config: WorldConfig,
): Civilization[] {
  const civs: Civilization[] = [];

  // Year 0: at most ceil(10%) of civs appear
  const initialCount = Math.max(1, Math.ceil(config.civCount * 0.1));

  // Determine spawn years for all civs
  const spawnYears: number[] = [];
  for (let i = 0; i < initialCount; i++) {
    spawnYears.push(0);
  }
  // Remaining civs spawn randomly across years 1-99
  const remaining = config.civCount - initialCount;
  for (let i = 0; i < remaining; i++) {
    // Distribute roughly evenly across 1-99, with some randomness
    const baseYear = 1 + Math.floor((i / Math.max(1, remaining)) * 98);
    const jitter = Math.floor(Math.random() * 15) - 7;
    spawnYears.push(Math.max(1, Math.min(99, baseYear + jitter)));
  }

  // Build all civ records (unspawned at first)
  for (let i = 0; i < config.civCount; i++) {
    const name = pickCivilizationName();

    const gov = pickInitialGovernment(0);
    const personality = generatePersonality();
    civs.push({
      id: i,
      name,
      population: 1000 + Math.floor(Math.random() * 4000),
      technology: 10 + Math.floor(Math.random() * 20),
      militaryPower: 0,
      territoryCount: 0,
      aggression: personality.aggression,
      color: CIV_COLORS[i % CIV_COLORS.length],
      alive: false,
      foundedYear: spawnYears[i],
      deathYear: null,
      navigationYear: 0,
      spawnYear: spawnYears[i],
      stability: 50,
      governmentType: gov,
      governmentChangedYear: 0,
      fullName: buildFullName(name, gov),
      personality,
      recentDefeats: 0,
      yearsAtPeace: 0,
      technologyAge: getTechnologyAge(10),
      discoveries: [],
      capitalRegionId: null,
      capitalName: '',
    });
  }

  // Place initial (year 0) civs and assign capitals
  for (const civ of civs) {
    if (civ.spawnYear === 0) {
      placeCiv(civ, regions);
      assignCapital(civ, regions);
    }
  }

  return civs;
}

/** Spawn a single civ mid-game. Wilderness-born: only 1 territory. */
export function spawnCivilization(civ: Civilization, regions: Region[], year: number): boolean {
  if (civ.alive) return false;
  const ok = placeCiv(civ, regions, false);
  if (ok) {
    civ.foundedYear = year;
    assignCapital(civ, regions);
  }
  return ok;
}
