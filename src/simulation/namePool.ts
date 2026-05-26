/**
 * 100 fantasy-style civilization names:
 *   50 Western fantasy (LOTR / Witcher / ASOIAF style)
 *   50 Eastern fantasy (九州 / 十二国记 style)
 */
const NAMES: string[] = [
  // 西方奇幻风格
  "艾瑟加德", "凛冬", "暮光", "铁棘", "霜狼",
"银月", "暗影", "血石", "辉晨", "索尔林",
"鸦棘", "深潮", "烬火", "苍空骑士", "黑铁",
"碧玺王座", "灰霜", "沙地戊里", "约尔德兰", "旋涡",
"金鬃","钢羽", "安茹", "冰晶王冠", "碎颅","暗蚀",
"萨尔加", "苏鲁", "秘火", "黑铁", "银鬃", "暴风尖塔",
"赤鳞", "古血", "灰烬圣殿","荆棘王冠","艾林",

// 东方奇幻风格 (50个，无后缀)
"天阙", "九黎", "青丘涂山", "玄冥", "昆仑",
"云梦泽", "烛龙", "羽民", "不周山", "扶桑",
"凌霄剑", "胧月夜", "赤帝", "白泽", "司幽",
"流波山", "天狐", "重黎", "鸣风", "日御羲和",
"青穹", "雨师妾", "比翼鸟", "建木",
"穷桑", "句芒", "蓐收", "禺强", "西王母",
"忘川虞", "蚀月", "丹穴山", "讙头",
"聂耳", "长臂", "无启", "犬封", "夸父",
"一目", "柔利", "深目", "腓腓", "并封",
"乘黄", "吉量", "鹿蜀", "玄龟", "朱厌"
];

const usedPool: string[] = [];

/** Pick a random unused name. Refills the pool when exhausted. */
export function pickCivilizationName(): string {
  if (usedPool.length === 0) {
    usedPool.push(...NAMES);
    for (let i = usedPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [usedPool[i], usedPool[j]] = [usedPool[j], usedPool[i]];
    }
  }
  return usedPool.pop()!;
}

// Government types by tier
const TIER_1: string[] = ['部落', '共和国', '城邦'];
const TIER_2: string[] = ['公国', '联邦', '联盟'];
const TIER_3: string[] = ['王国', '王朝'];
const TIER_4: string[] = ['帝国'];

function allUpTo(tier: number): string[] {
  if (tier >= 4) return [...TIER_1, ...TIER_2, ...TIER_3, ...TIER_4];
  if (tier >= 3) return [...TIER_1, ...TIER_2, ...TIER_3];
  if (tier >= 2) return [...TIER_1, ...TIER_2];
  return [...TIER_1];
}

export function pickInitialGovernment(territoryCount: number): string {
  const tier = getGovernmentTier(territoryCount);
  const options = allUpTo(tier);
  return options[Math.floor(Math.random() * options.length)];
}

export function getGovernmentTier(territoryCount: number): number {
  if (territoryCount >= 10) return 4;
  if (territoryCount >= 8) return 3;
  if (territoryCount >= 4) return 2;
  return 1;
}

function suffixTier(suffix: string): number {
  if (TIER_4.includes(suffix)) return 4;
  if (TIER_3.includes(suffix)) return 3;
  if (TIER_2.includes(suffix)) return 2;
  return 1;
}

export function checkGovernmentUpgrade(
  currentSuffix: string,
  territoryCount: number,
): string | null {
  const currentTier = suffixTier(currentSuffix);
  const eligibleTier = getGovernmentTier(territoryCount);
  if (eligibleTier <= currentTier) return null;
  const upgradeChance = eligibleTier >= 4 ? 0.10 : eligibleTier >= 3 ? 0.15 : 0.20;
  if (Math.random() > upgradeChance) return null;
  const options: string[] = [];
  if (eligibleTier >= 4 && currentTier < 4) options.push(...TIER_4);
  if (eligibleTier >= 3 && currentTier < 3) options.push(...TIER_3);
  if (eligibleTier >= 2 && currentTier < 2) options.push(...TIER_2);
  if (options.length === 0) return null;
  return options[Math.floor(Math.random() * options.length)];
}

export function buildFullName(baseName: string, governmentType: string): string {
  return baseName + governmentType;
}
