import { GameEvent, EventType, Civilization } from '../types';

const TECH_NAMES = [
  '铁器技术', '农业技术', '文字', '数学', '天文学',
  '航海技术', '建筑技术', '冶金技术', '医药技术', '骑兵战术',
  '火药', '印刷术', '指南针', '历法', '水利工程',
  '炼金术', '哲学', '法典', '货币制度', '攻城技术',
];

const DISASTER_NAMES = [
  '严重饥荒', '瘟疫', '大地震', '特大洪水', '持续干旱',
  '火山喷发', '蝗灾', '暴风雪', '海啸', '陨石坠落',
];

const GOLDEN_AGE_NAMES = [
  '文化繁荣', '哲学兴盛', '经济腾飞', '军事鼎盛', '科技飞跃',
  '艺术复兴', '宗教觉醒', '贸易繁荣', '学术黄金期', '建筑狂潮',
];

export function generateTechEvent(year: number, civ: Civilization): GameEvent {
  const tech = TECH_NAMES[Math.floor(Math.random() * TECH_NAMES.length)];
  return {
    year,
    type: 'tech',
    content: `${civ.fullName}发现了${tech}`,
  };
}

export function generateWarEvent(year: number, attacker: Civilization, defender: Civilization): GameEvent {
  return {
    year,
    type: 'war',
    content: `${attacker.fullName}向${defender.fullName}宣战`,
  };
}

export function generateWarResultEvent(year: number, winner: Civilization, loser: Civilization, territories: number): GameEvent {
  return {
    year,
    type: 'war',
    content: `${winner.fullName}击败了${loser.fullName}，夺取了${territories}块领土`,
  };
}

export function generateExpansionEvent(year: number, civ: Civilization): GameEvent {
  return {
    year,
    type: 'expansion',
    content: `${civ.fullName}的疆域持续扩张，势力日益壮大`,
  };
}

export function generateDeathEvent(year: number, civ: Civilization, reason: string): GameEvent {
  return {
    year,
    type: 'death',
    content: `${civ.fullName}${reason}，文明灭亡`,
  };
}

export function generateBirthEvent(year: number, civ: Civilization, parentCiv?: Civilization): GameEvent {
  const origin = parentCiv ? `从${parentCiv.fullName}分裂` : '在荒野中';
  return {
    year,
    type: 'birth',
    content: `${civ.fullName}${origin}建立`,
  };
}

export function generateGoldenAgeEvent(year: number, civ: Civilization): GameEvent {
  const desc = GOLDEN_AGE_NAMES[Math.floor(Math.random() * GOLDEN_AGE_NAMES.length)];
  return {
    year,
    type: 'golden_age',
    content: `${civ.fullName}进入黄金时代——${desc}`,
  };
}

export function generateDisasterEvent(year: number, civ: Civilization): GameEvent {
  const disaster = DISASTER_NAMES[Math.floor(Math.random() * DISASTER_NAMES.length)];
  return {
    year,
    type: 'disaster',
    content: `${civ.fullName}遭受了${disaster}`,
  };
}

export function generateNavigationEvent(year: number, civ: Civilization): GameEvent {
  return {
    year,
    type: 'tech',
    content: `${civ.fullName}掌握了航海技术，可以跨越海洋向远方扩张`,
  };
}

export function generateWorldEvent(year: number, content: string): GameEvent {
  return { year, type: 'world', content };
}
