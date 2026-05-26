import { Civilization, GameEvent, Region, War, WorldConfig } from '../types';
import {
  generateWarEvent, generateWarResultEvent,
  generateDeathEvent, generateBirthEvent,
  generateGoldenAgeEvent, generateWorldEvent,
} from './eventGenerator';
import { getGridDimensions } from './worldGenerator';
import { spawnCivilization } from './civilizationGenerator';
import { updatePopulation } from './populationSystem';
import { pickCivilizationName, pickInitialGovernment, buildFullName, checkGovernmentUpgrade } from './namePool';
import { calculateMilitaryPower, generatePersonality } from './personalitySystem';
import { relocateCapital, assignCapital } from './capitalSystem';
import {
  computeTechGrowth, checkDiscoveries, applyTechnologySpread,
  checkAgeTransition, computeWorldTechLevel, checkWorldAgeTransition,
  autoGrantDiscoveries,
} from './technologyEngine';
import { TechnologyAge, getTechnologyAge, NAVIGATION_LEVELS, NAVIGATION_NAMES } from './technologyAges';

export interface SimResult {
  events: GameEvent[];
  updatedCivs: Civilization[];
  updatedRegions: Region[];
  updatedWars: War[];
  warsTriggered: number;
  techBreakthroughs: number;
  civsBorn: number;
  civsDied: number;
  worldTechnologyLevel: number;
  worldAge: TechnologyAge;
}

function getCivRegions(civ: Civilization, regions: Region[]): Region[] {
  return regions.filter(r => r.ownerId === civ.id);
}

function getAdjacentRegions(r: Region, regions: Region[], cols: number, rows: number): Region[] {
  const adj: Region[] = [];
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const nx = r.x + dx;
    const ny = r.y + dy;
    if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
      adj.push(regions[ny * cols + nx]);
    }
  }
  return adj;
}

function getBorderCivs(civ: Civilization, regions: Region[], cols: number, rows: number): Set<number> {
  const borderCivs = new Set<number>();
  const owned = getCivRegions(civ, regions);
  for (const r of owned) {
    for (const adj of getAdjacentRegions(r, regions, cols, rows)) {
      if (adj.ownerId !== null && adj.ownerId !== civ.id) {
        borderCivs.add(adj.ownerId);
      }
    }
  }
  return borderCivs;
}

/** Check if a civ has at least one territory adjacent to an ocean tile. */
function civHasOceanBorder(civ: Civilization, regions: Region[], cols: number, rows: number): boolean {
  const owned = getCivRegions(civ, regions);
  for (const r of owned) {
    for (const adj of getAdjacentRegions(r, regions, cols, rows)) {
      if (adj.type === 'ocean') return true;
    }
  }
  return false;
}

function getOceanRange(civ: Civilization): number {
  // navigationYear now stores the navigation level (1-5), 0 = none
  if (civ.navigationYear === 0) return 0;
  if (civ.navigationYear >= 5) return Infinity;
  return civ.navigationYear;
}

/** Terrain pairs that block expansion before Industrial age. */
const TERRAIN_BARRIERS = new Set([
  'desert|desert', 'forest|forest', 'desert|forest', 'forest|desert',
  'mountain|mountain', 'mountain|desert', 'desert|mountain',
  'mountain|forest', 'forest|mountain',
]);

function getUnownedBorders(
  civ: Civilization,
  regions: Region[],
  cols: number,
  rows: number,
): Region[] {
  const maxOcean = getOceanRange(civ);
  const owned = getCivRegions(civ, regions);
  const borderSet = new Map<number, Region>();
  const visited = new Set<number>();
  const preIndustrial = civ.technologyAge === TechnologyAge.Tribal
    || civ.technologyAge === TechnologyAge.Ancient
    || civ.technologyAge === TechnologyAge.Classical
    || civ.technologyAge === TechnologyAge.Medieval
    || civ.technologyAge === TechnologyAge.Renaissance;

  interface QEntry { region: Region; oceanSteps: number }
  const queue: QEntry[] = [];

  for (const r of owned) {
    visited.add(r.id);
    queue.push({ region: r, oceanSteps: 0 });
  }

  while (queue.length > 0) {
    const { region, oceanSteps } = queue.shift()!;

    for (const adj of getAdjacentRegions(region, regions, cols, rows)) {
      if (visited.has(adj.id)) continue;
      if (adj.ownerId !== null) continue;

      if (adj.type !== 'ocean') {
        // Terrain barrier check (pre-Industrial only)
        if (preIndustrial && TERRAIN_BARRIERS.has(`${region.type}|${adj.type}`)) {
          continue; // Blocked by harsh terrain
        }
        visited.add(adj.id);
        borderSet.set(adj.id, adj);
        // Do NOT continue BFS from land — only adjacent expansion allowed
      } else if (maxOcean > 0 && oceanSteps < maxOcean) {
        visited.add(adj.id);
        queue.push({ region: adj, oceanSteps: oceanSteps + 1 });
      }
    }
  }

  return [...borderSet.values()];
}

export function simulateYear(
  year: number,
  regions: Region[],
  civilizations: Civilization[],
  activeWars: War[],
  worldAge: TechnologyAge,
  config: WorldConfig,
): SimResult {
  const { cols, rows } = getGridDimensions(config.worldSize);
  const events: GameEvent[] = [];
  let warsTriggered = 0;
  let techBreakthroughs = 0;
  let civsBorn = 0;
  let civsDied = 0;

  let nextCivId = Math.max(...civilizations.map(c => c.id), 0) + 1;
  let nextWarId = Math.max(0, ...activeWars.map(w => w.id)) + 1;

  // === Scheduled civ spawning ===
  for (const civ of civilizations) {
    if (!civ.alive && civ.spawnYear <= year && civ.deathYear === null) {
      const ok = spawnCivilization(civ, regions, year);
      if (ok) {
        civsBorn++;
        events.push(generateBirthEvent(year, civ));
      }
    }
  }

  const aliveCivs = civilizations.filter(c => c.alive);

  // === Compute military power for all alive civs ===
  for (const civ of aliveCivs) {
    civ.militaryPower = calculateMilitaryPower(civ);
    // Sync aggression alias
    civ.aggression = civ.personality.aggression;
  }

  // === Resolve wars that end this year ===
  const endedWarIds = new Set<number>();
  for (const war of activeWars) {
    if (year >= war.endYear) {
      endedWarIds.add(war.id);
      const attacker = civilizations.find(c => c.id === war.attackerId);
      const defender = civilizations.find(c => c.id === war.defenderId);
      if (!attacker || !defender || !attacker.alive || !defender.alive) continue;

      // War score with randomness
      const attackerScore = attacker.militaryPower * (0.8 + Math.random() * 0.4);
      const defenderScore = defender.militaryPower * (0.8 + Math.random() * 0.4);
      const attackerWins = attackerScore > defenderScore;
      const winner = attackerWins ? attacker : defender;
      const loser = attackerWins ? defender : attacker;

      // Territorial transfer: 1-3 base + expansionism bonus
      const baseCapture = 1 + Math.floor(Math.random() * 3);
      const expansionBonus = Math.floor(winner.personality.expansionism / 50);
      let captureCount = baseCapture + expansionBonus;

      const loserRegions = getCivRegions(loser, regions);
      const borderLoserRegions = loserRegions.filter(r =>
        getAdjacentRegions(r, regions, cols, rows).some(a => a.ownerId === winner.id)
      );
      captureCount = Math.min(captureCount, Math.max(1, borderLoserRegions.length), Math.max(1, loser.territoryCount - 1));

      const toLose = borderLoserRegions.sort(() => Math.random() - 0.5).slice(0, captureCount);
      let capitalLost = false;
      for (const r of toLose) {
        if (r.id === loser.capitalRegionId) capitalLost = true;
        r.ownerId = winner.id;
        winner.territoryCount++;
        loser.territoryCount--;
      }

      // Capital fall → relocate
      if (capitalLost && loser.alive) {
        const relocateEvents = relocateCapital(loser, regions, year);
        events.push(...relocateEvents);
      }

      // Population loss: winner 5%, loser 15%
      winner.population = Math.floor(winner.population * 0.95);
      loser.population = Math.floor(loser.population * 0.85);

      // Stability changes
      winner.stability = Math.min(100, winner.stability + 10);
      loser.stability = Math.max(0, loser.stability - 15);

      // Defeat tracking
      loser.recentDefeats += 1;
      winner.recentDefeats = 0;

      // Peace counter reset for both
      winner.yearsAtPeace = 0;
      loser.yearsAtPeace = 0;

      events.push({
        year,
        type: 'war',
        content: `${winner.fullName}击败了${loser.fullName}，夺取了${captureCount}块领土，战争造成巨大伤亡`,
      });
    }
  }

  // Remove ended wars
  const ongoingWars = activeWars.filter(w => !endedWarIds.has(w.id));

  // === Check for active wars to prevent double-declaration ===
  const atWarPairs = new Set<string>();
  for (const w of ongoingWars) {
    atWarPairs.add([w.attackerId, w.defenderId].sort().join('-'));
  }

  // === Per-civ annual update ===
  for (const civ of aliveCivs) {
    if (!civ.alive) continue;

    // Is this civ currently at war?
    const isAtWar = ongoingWars.some(w => w.attackerId === civ.id || w.defenderId === civ.id);
    if (!isAtWar) {
      civ.yearsAtPeace += 1;
    }

    // Logistic population growth
    const popResult = updatePopulation(civ, regions);
    civ.population = popResult.newPopulation;

    if (popResult.overPopulated) {
      civ.stability = Math.max(0, civ.stability - 5);
      events.push({
        year,
        type: 'overpopulation',
        content: `${civ.fullName}人口超过土地承载能力，社会矛盾加剧`,
      });
    }

    // Technology growth (deterministic base + innovation modifier)
    const prevTech = civ.technology;
    const techGrowth = computeTechGrowth(civ, config.techSpeed);
    civ.technology += techGrowth;

    // Tech discoveries (every 5 tech points). Non-coastal civs can't get navigation.
    const coastal = civHasOceanBorder(civ, regions, cols, rows);
    const discoveryEvents = checkDiscoveries(civ, prevTech, year,
      coastal ? undefined : (d: string) => !NAVIGATION_NAMES.has(d)
    );
    events.push(...discoveryEvents);
    techBreakthroughs += discoveryEvents.length;

    // Check if any discovery was a navigation tech → upgrade ocean range
    for (const d of civ.discoveries) {
      const level = NAVIGATION_LEVELS[d];
      if (level !== undefined && level > civ.navigationYear) {
        civ.navigationYear = level;
      }
    }

    // Age transition check + auto-grant discoveries from 2 ages behind
    const prevAge = civ.technologyAge;
    const ageEvent = checkAgeTransition(civ, prevAge, year);
    if (ageEvent) {
      events.push(ageEvent);
      const grantEvents = autoGrantDiscoveries(civ, civ.technologyAge, year);
      events.push(...grantEvents);
      techBreakthroughs += grantEvents.length;
    }

    // Tech diffusion from more advanced neighbors
    const spreadEvents = applyTechnologySpread(civ, regions, civilizations, config.worldSize, year);
    events.push(...spreadEvents);

    // Colonial expansion
    const unownedBorders = getUnownedBorders(civ, regions, cols, rows);
    if (unownedBorders.length > 0 && Math.random() < 0.85) {
      const expandCount = Math.min(
        1 + Math.floor(Math.random() * 3),
        unownedBorders.length,
      );
      const shuffled = [...unownedBorders].sort(() => Math.random() - 0.5);
      for (let i = 0; i < expandCount; i++) {
        shuffled[i].ownerId = civ.id;
        civ.territoryCount++;
      }
      const label = expandCount === 1
        ? `${civ.fullName}通过殖民扩张，占领了1块新领土`
        : `${civ.fullName}通过殖民扩张，占领了${expandCount}块新领土`;
      events.push({ year, type: 'expansion', content: label });
    }
  }

  // === War declarations ===
  const warChecked = new Set<string>();
  for (const civ of aliveCivs) {
    if (!civ.alive) continue;
    const borderCivs = getBorderCivs(civ, regions, cols, rows);
    for (const targetId of borderCivs) {
      const pairKey = [civ.id, targetId].sort().join('-');
      if (warChecked.has(pairKey)) continue;
      if (atWarPairs.has(pairKey)) continue;
      warChecked.add(pairKey);

      const target = aliveCivs.find(c => c.id === targetId);
      if (!target || !target.alive) continue;

      // War chance: 0.001 * aggression (per spec)
      const warChance = 0.001 * civ.personality.aggression;

      if (Math.random() < warChance) {
        warsTriggered++;
        const duration = 2 + Math.floor(Math.random() * 9); // 2–10 years
        const newWar: War = {
          id: nextWarId++,
          attackerId: civ.id,
          defenderId: targetId,
          startYear: year,
          endYear: year + duration,
        };
        ongoingWars.push(newWar);
        atWarPairs.add(pairKey);
        events.push(generateWarEvent(year, civ, target));
      }
    }
  }

  // === Crisis: 3+ consecutive defeats ===
  for (const civ of aliveCivs) {
    if (!civ.alive) continue;
    if (civ.recentDefeats >= 3) {
      civ.stability = Math.max(0, civ.stability - 30);
      events.push({
        year,
        type: 'crisis',
        content: `${civ.fullName}连续战败，国家陷入严重危机，社会剧烈动荡`,
      });
      civ.recentDefeats = 0; // Reset after crisis triggers
    }
  }

  // === Golden age: stability>80, tech>15, yearsAtPeace>20 ===
  for (const civ of aliveCivs) {
    if (!civ.alive) continue;
    if (civ.stability > 80 && civ.technology > 15 && civ.yearsAtPeace > 20 && Math.random() < 0.05) {
      civ.technology += 3;
      civ.stability = Math.min(100, civ.stability + 10);
      events.push(generateGoldenAgeEvent(year, civ));
    }
  }

  // === Disasters ===
  for (const civ of aliveCivs) {
    if (!civ.alive) continue;
    if (Math.random() < 0.02) {
      if (Math.random() < 0.5) {
        civ.population = Math.floor(civ.population * 0.7);
        events.push({ year, type: 'disaster', content: `${civ.fullName}遭受了瘟疫，人口锐减` });
      } else {
        civ.population = Math.floor(civ.population * 0.95);
        civ.stability = Math.max(0, civ.stability - 20);
        events.push({ year, type: 'disaster', content: `${civ.fullName}遭受了严重饥荒，社会动荡` });
      }
    }
  }

  // === Death checks ===
  for (const civ of aliveCivs) {
    if (!civ.alive) continue;
    let died = false;
    let reason = '';
    if (civ.territoryCount <= 0) { reason = '失去所有领土'; died = true; }
    else if (civ.population <= 100) { reason = '人口凋零'; died = true; }

    if (died) {
      civ.alive = false;
      civ.deathYear = year;
      civsDied++;
      for (const r of regions) {
        if (r.ownerId === civ.id) r.ownerId = null;
      }
      // Remove any active wars involving this civ
      for (const w of ongoingWars) {
        if (w.attackerId === civ.id || w.defenderId === civ.id) {
          endedWarIds.add(w.id);
        }
      }
      events.push(generateDeathEvent(year, civ, reason));
    }
  }

  // === Collapse: stability<20, territory>5, 20% chance → split ===
  for (const civ of civilizations.filter(c => c.alive)) {
    if (!civ.alive) continue;
    const collapseChance = Math.max(0.05, 0.20 - civ.technology * 0.001);
    if (civ.stability < 20 && civ.territoryCount > 5 && Math.random() < collapseChance) {
      const civRegions = getCivRegions(civ, regions);
      const numNewCivs = 1 + Math.floor(Math.random() * 2); // 1-2 new civs
      const splitSize = Math.floor(civRegions.length / (numNewCivs + 1));

      for (let s = 0; s < numNewCivs; s++) {
        const splitRegions = civRegions
          .filter(r => r.ownerId === civ.id)
          .sort(() => Math.random() - 0.5)
          .slice(0, splitSize);

        if (splitRegions.length === 0) continue;

        const splitGov = pickInitialGovernment(splitRegions.length);
        const splitName = pickCivilizationName();
        const splitPersonality = generatePersonality();
        const splitTech = Math.max(1, civ.technology - Math.floor(Math.random() * 5));
        const newCiv: Civilization = {
          id: nextCivId++,
          name: splitName,
          population: Math.floor(civ.population * (splitRegions.length / civ.territoryCount)),
          technology: splitTech,
          militaryPower: 0,
          territoryCount: splitRegions.length,
          aggression: splitPersonality.aggression,
          color: REBEL_COLORS[Math.floor(Math.random() * REBEL_COLORS.length)],
          alive: true,
          foundedYear: year,
          deathYear: null,
          navigationYear: civ.navigationYear,
          spawnYear: year,
          stability: 50,
          governmentType: splitGov,
          governmentChangedYear: year,
          fullName: buildFullName(splitName, splitGov),
          personality: splitPersonality,
          recentDefeats: 0,
          yearsAtPeace: 0,
          technologyAge: getTechnologyAge(splitTech),
          discoveries: [],
          capitalRegionId: null,
          capitalName: '',
        };

        for (const r of splitRegions) {
          r.ownerId = newCiv.id;
          civ.territoryCount--;
        }

        civilizations.push(newCiv);
        assignCapital(newCiv, regions);
        civsBorn++;
        events.push({
          year,
          type: 'collapse',
          content: `${civ.fullName}发生分裂，${newCiv.fullName}宣布独立`,
        });
      }
    }
  }

  // === Government upgrades ===
  for (const civ of aliveCivs) {
    if (!civ.alive) continue;
    const newGov = checkGovernmentUpgrade(civ.governmentType, civ.territoryCount);
    if (newGov) {
      const oldFullName = civ.fullName;
      civ.governmentType = newGov;
      civ.governmentChangedYear = year;
      civ.fullName = buildFullName(civ.name, newGov);
      events.push({
        year,
        type: 'government',
        content: `${oldFullName}疆域扩张，宣布建立${civ.fullName}`,
      });
    }
  }

  // === Rare: new civ from unclaimed land ===
  const unclaimedLand = regions.filter(r => r.type !== 'ocean' && r.ownerId === null);
  if (unclaimedLand.length >= 3 && Math.random() < 0.008) {
    const seed = unclaimedLand[Math.floor(Math.random() * unclaimedLand.length)];
    const wildName = pickCivilizationName();
    const wildGov = pickInitialGovernment(1);
    const wildPersonality = generatePersonality();
    const wildTech = 5 + Math.floor(Math.random() * 15);
    const newCiv: Civilization = {
      id: nextCivId++,
      name: wildName,
      population: 500 + Math.floor(Math.random() * 1500),
      technology: wildTech,
      militaryPower: 0,
      territoryCount: 1,
      aggression: wildPersonality.aggression,
      color: REBEL_COLORS[Math.floor(Math.random() * REBEL_COLORS.length)],
      alive: true,
      foundedYear: year,
      deathYear: null,
      navigationYear: 0,
      spawnYear: year,
      stability: 50,
      governmentType: wildGov,
      governmentChangedYear: year,
      fullName: buildFullName(wildName, wildGov),
      personality: wildPersonality,
      recentDefeats: 0,
      yearsAtPeace: 0,
      technologyAge: getTechnologyAge(wildTech),
      discoveries: [],
      capitalRegionId: null,
      capitalName: '',
    };
    seed.ownerId = newCiv.id;
    civilizations.push(newCiv);
    assignCapital(newCiv, regions);
    civsBorn++;
    events.push(generateBirthEvent(year, newCiv));
  }

  // === World unification ===
  const allLandClaimed = regions.filter(r => r.type !== 'ocean' && r.ownerId === null).length === 0;
  if (allLandClaimed && year > 50) {
    const livingCivs = civilizations.filter(c => c.alive);
    if (livingCivs.length === 1) {
      events.push(generateWorldEvent(year, `世界统一于${livingCivs[0].fullName}的旗帜之下`));
    }
  }

  // Remove wars of dead civs
  const finalWars = ongoingWars.filter(w => !endedWarIds.has(w.id));

  // === World technology level and age ===
  const worldTechnologyLevel = computeWorldTechLevel(civilizations);
  const worldResult = checkWorldAgeTransition(worldAge, worldTechnologyLevel, year);
  if (worldResult.event) events.push(worldResult.event);

  return {
    events,
    updatedCivs: civilizations,
    updatedRegions: regions,
    updatedWars: finalWars,
    warsTriggered,
    techBreakthroughs,
    civsBorn,
    civsDied,
    worldTechnologyLevel,
    worldAge: worldResult.newAge,
  };
}

const REBEL_COLORS = [
  '#FCA5A5', '#FDE68A', '#A7F3D0', '#93C5FD', '#C4B5FD',
  '#F9A8D4', '#FDBA74', '#5EEAD4', '#A5B4FC', '#BEF264',
];
