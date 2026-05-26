import { TechnologyAge } from '../simulation/technologyAges';

export type { TechnologyAge };
export type WorldSize = 'small' | 'medium' | 'large' | 'huge' | 'massive';

export type RegionType = 'ocean' | 'plains' | 'forest' | 'mountain' | 'desert';

export type EventType = 'tech' | 'war' | 'expansion' | 'death' | 'birth' | 'golden_age' | 'disaster' | 'world' | 'overpopulation' | 'government' | 'collapse' | 'crisis' | 'capital_fall';

export interface WorldConfig {
  worldSize: WorldSize;
  oceanRatio: number;
  civCount: number;
  warPropensity: number;
  techSpeed: number;
  endYear: number;
}

export interface Region {
  id: number;
  type: RegionType;
  ownerId: number | null;
  x: number;
  y: number;
}

export interface CivilizationPersonality {
  aggression: number;    // 0-100, affects war probability
  expansionism: number;  // 0-100, affects territory taken in war
  innovation: number;    // 0-100, affects tech growth speed
  stabilityBias: number; // 0-100, affects stability recovery and collapse resistance
}

export interface Civilization {
  id: number;
  name: string;
  population: number;
  technology: number;
  militaryPower: number; // computed each year via formula
  territoryCount: number;
  aggression: number; // deprecated alias for personality.aggression, kept for compatibility
  color: string;
  alive: boolean;
  foundedYear: number;
  deathYear: number | null;
  navigationYear: number;
  spawnYear: number;
  stability: number;
  governmentType: string;
  governmentChangedYear: number;
  fullName: string;
  personality: CivilizationPersonality;
  recentDefeats: number;
  yearsAtPeace: number;
  technologyAge: TechnologyAge;
  discoveries: string[];
  capitalRegionId: number | null;
  capitalName: string;
}

export interface War {
  id: number;
  attackerId: number;
  defenderId: number;
  startYear: number;
  endYear: number;
}

export interface GameEvent {
  year: number;
  content: string;
  type: EventType;
}

export type GameStatus = 'config' | 'running' | 'paused' | 'ended';

export interface GameState {
  config: WorldConfig;
  regions: Region[];
  civilizations: Civilization[];
  events: GameEvent[];
  activeWars: War[];
  year: number;
  status: GameStatus;
  speed: number;
  totalWars: number;
  totalTechBreakthroughs: number;
  totalCivsBorn: number;
  totalCivsDied: number;
  worldAge: TechnologyAge;
  worldTechnologyLevel: number;
}

export interface GridDimensions {
  cols: number;
  rows: number;
}
