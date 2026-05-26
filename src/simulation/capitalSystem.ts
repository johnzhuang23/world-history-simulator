import { Civilization, Region, GameEvent } from '../types';

const CITY_PREFIXES = [
  '太阳', '河谷', '银月', '翡翠', '晨曦', '风暴', '黄金', '铁冠',
  '龙眠', '星辰', '霜叶', '白树', '黑石', '碧海', '金沙', '苍蓝',
  '赤焰', '幽谷', '天穹', '深潮', '灰港', '鸦林', '金穗', '冰风',
];

const CITY_SUFFIXES = [
  '城', '堡', '港', '镇', '关', '塔', '要塞', '集市',
];

const usedCityNames: string[] = [];

function pickCityName(): string {
  if (usedCityNames.length === 0) {
    for (const p of CITY_PREFIXES) {
      for (const s of CITY_SUFFIXES) {
        usedCityNames.push(p + s);
      }
    }
    for (let i = usedCityNames.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [usedCityNames[i], usedCityNames[j]] = [usedCityNames[j], usedCityNames[i]];
    }
  }
  return usedCityNames.pop()!;
}

/** Picks a capital region for a newly created civ. Prefers plains → forest, avoids mountain/desert. */
export function assignCapital(civ: Civilization, regions: Region[]): Region | null {
  const owned = regions.filter(r => r.ownerId === civ.id && r.type !== 'ocean');
  if (owned.length === 0) return null;

  // Preference order: plains > forest > (mountain/desert if no other choice)
  const prefOrder = ['plains', 'forest', 'mountain', 'desert'];
  for (const pref of prefOrder) {
    const candidates = owned.filter(r => r.type === pref);
    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      civ.capitalRegionId = pick.id;
      civ.capitalName = pickCityName();
      return pick;
    }
  }
  // Fallback (shouldn't reach here for land civs)
  const fallback = owned[Math.floor(Math.random() * owned.length)];
  civ.capitalRegionId = fallback.id;
  civ.capitalName = pickCityName();
  return fallback;
}

/**
 * Called when a civ loses its capital region. Picks a new capital from remaining territory.
 * Returns events for logging.
 */
export function relocateCapital(
  civ: Civilization,
  regions: Region[],
  year: number,
): GameEvent[] {
  const events: GameEvent[] = [];
  const oldName = civ.capitalName;

  const newCapital = assignCapital(civ, regions);
  if (newCapital) {
    events.push({
      year,
      type: 'capital_fall',
      content: `${civ.fullName}首都${oldName}沦陷，迁都至${civ.capitalName}`,
    });
  }
  return events;
}
