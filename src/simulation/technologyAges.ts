export enum TechnologyAge {
  Tribal = 'Tribal',
  Ancient = 'Ancient',
  Classical = 'Classical',
  Medieval = 'Medieval',
  Renaissance = 'Renaissance',
  Industrial = 'Industrial',
  Modern = 'Modern',
  Information = 'Information',
  Space = 'Space',
}

export const AGE_LABELS: Record<TechnologyAge, string> = {
  [TechnologyAge.Tribal]: '部落时代',
  [TechnologyAge.Ancient]: '古典时代',
  [TechnologyAge.Classical]: '中古时代',
  [TechnologyAge.Medieval]: '中世纪',
  [TechnologyAge.Renaissance]: '文艺复兴',
  [TechnologyAge.Industrial]: '工业时代',
  [TechnologyAge.Modern]: '现代',
  [TechnologyAge.Information]: '信息时代',
  [TechnologyAge.Space]: '星际时代',
};

/** Map technology level to age. */
export function getTechnologyAge(technology: number): TechnologyAge {
  if (technology < 5) return TechnologyAge.Tribal;
  if (technology < 10) return TechnologyAge.Ancient;
  if (technology < 20) return TechnologyAge.Classical;
  if (technology < 40) return TechnologyAge.Medieval;
  if (technology < 60) return TechnologyAge.Renaissance;
  if (technology < 90) return TechnologyAge.Industrial;
  if (technology < 120) return TechnologyAge.Modern;
  if (technology < 160) return TechnologyAge.Information;
  return TechnologyAge.Space;
}

/** Discovery pool per age. */
export const AGE_DISCOVERIES: Record<TechnologyAge, string[]> = {
  [TechnologyAge.Tribal]: [
    '火的使用', '石器制造', '部落祭祀', '狩猎技术',
  ],
  [TechnologyAge.Ancient]: [
    '青铜冶炼', '文字', '历法', '轮子', '航海技术I',
  ],
  [TechnologyAge.Classical]: [
    '道路建设', '哲学体系', '水渠工程', '法律制度', '航海技术II',
  ],
  [TechnologyAge.Medieval]: [
    '骑士制度', '大学', '城堡建筑', '风车', '航海技术III',
  ],
  [TechnologyAge.Renaissance]: [
    '印刷术', '火药武器', '透视绘画', '航海技术IV',
  ],
  [TechnologyAge.Industrial]: [
    '蒸汽机', '铁路', '电报', '工厂生产', '航海技术V',
  ],
  [TechnologyAge.Modern]: [
    '飞机', '核能', '计算机', '抗生素',
  ],
  [TechnologyAge.Information]: [
    '互联网', '人工智能', '量子通信', '基因工程',
  ],
  [TechnologyAge.Space]: [
    '聚变能源', '轨道电梯', '星际航行', '行星殖民',
  ],
};

/** Navigation tech name → ocean crossing range (5 = unlimited). */
export const NAVIGATION_LEVELS: Record<string, number> = {
  '航海技术I': 1,
  '航海技术II': 2,
  '航海技术III': 3,
  '航海技术IV': 4,
  '航海技术V': Infinity,
};

/** Set of all navigation discovery names. */
export const NAVIGATION_NAMES = new Set(Object.keys(NAVIGATION_LEVELS));
