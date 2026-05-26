# 科技系统组件（Technology System）开发规范

请为《World History Simulator》实现完整的科技系统组件（Technology System）。

设计目标：

* 推动文明历史演化
* 形成时代变迁
* 产生科技发现事件
* 影响人口增长
* 影响战争结果
* 影响文明稳定性
* 自动运行，无需玩家干预
* 支持5000年以上模拟

不要实现：

* 科技树
* 玩家选科技
* 科技点消耗
* 前置依赖
* 研究队列
* UI交互选择

科技系统应完全自动运行。

---

# 模块结构

创建：

```text
/src/simulation

technologyEngine.ts
technologyEvents.ts
technologyAges.ts
```

---

# Civilization扩展

扩展 Civilization 接口：

```typescript
interface Civilization {
  id: string;

  name: string;

  technology: number;

  technologyAge: TechnologyAge;

  discoveries: Discovery[];

  personality: CivilizationPersonality;

  territories: Territory[];

  neighbors: string[];
}
```

---

# TechnologyAge

创建枚举：

```typescript
export enum TechnologyAge {
  Tribal,
  Ancient,
  Classical,
  Medieval,
  Renaissance,
  Industrial,
  Modern,
  Information,
  Space
}
```

---

# 科技等级

科技等级采用连续数值。

```typescript
technology: number
```

初始：

```typescript
1 ~ 3
```

示例：

```typescript
technology = 2.4
```

---

# 创新性影响科技增长

文明人格中已有：

```typescript
innovation: number
```

范围：

```typescript
0 ~ 100
```

---

每年增长公式：

```typescript
techGrowth =
baseGrowth *
(1 + innovation / 100)
```

---

基础增长率：

```typescript
baseGrowth = 0.05
```

---

示例：

```typescript
innovation = 80
```

则：

```typescript
techGrowth =
0.05 * 1.8

=

0.09
```

---

年度更新：

```typescript
civilization.technology += techGrowth
```

---

# 科技扩散系统

目标：

防止领先文明无限领先。

实现：

```typescript
function applyTechnologySpread(
 civilization: Civilization
)
```

---

检查所有邻国。

如果：

```typescript
neighbor.technology >
civilization.technology + 5
```

则：

```typescript
civilization.technology += 0.1
```

---

生成历史事件：

```text
北境联盟吸收了太阳帝国的先进知识。
```

---

# 科技时代映射

创建函数：

```typescript
function getTechnologyAge(
 technology: number
)
```

规则：

```typescript
0~5        Tribal

5~10       Ancient

10~20      Classical

20~40      Medieval

40~60      Renaissance

60~90      Industrial

90~120     Modern

120~160    Information

160+       Space
```

---

# 时代晋升

每年检查：

```typescript
newAge !== oldAge
```

则：

```typescript
civilization.technologyAge =
newAge
```

---

记录历史事件：

```text
公元423年

太阳帝国进入中世纪。
```

---

# 科技发现系统

每个时代拥有独立科技池。

---

Tribal

```typescript
[
 "火的使用",
 "石器制造",
 "部落祭祀",
 "狩猎技术"
]
```

---

Ancient

```typescript
[
 "青铜冶炼",
 "文字",
 "历法",
 "轮子"
]
```

---

Classical

```typescript
[
 "道路建设",
 "哲学体系",
 "水渠工程",
 "法律制度"
]
```

---

Medieval

```typescript
[
 "骑士制度",
 "大学",
 "城堡建筑",
 "风车"
]
```

---

Renaissance

```typescript
[
 "印刷术",
 "航海技术",
 "火药武器",
 "透视绘画"
]
```

---

Industrial

```typescript
[
 "蒸汽机",
 "铁路",
 "电报",
 "工厂生产"
]
```

---

Modern

```typescript
[
 "飞机",
 "核能",
 "计算机",
 "抗生素"
]
```

---

Information

```typescript
[
 "互联网",
 "人工智能",
 "量子通信",
 "基因工程"
]
```

---

Space

```typescript
[
 "聚变能源",
 "轨道电梯",
 "星际航行",
 "行星殖民"
]
```

---

# 科技发现触发

每增加：

```typescript
5点 technology
```

获得一次发现。

---

规则：

从当前时代科技池中随机抽取。

不能重复。

---

保存：

```typescript
discoveries.push(...)
```

---

生成事件：

```text
公元811年

太阳帝国发明蒸汽机。
```

---

# 科技影响人口系统

人口系统已有：

承载力K

---

修改：

```typescript
capacity =
baseCapacity *
(
 1 +
 technology * 0.01
)
```

---

示例：

```typescript
technology = 30
```

则：

```typescript
capacity *= 1.3
```

---

效果：

科技提升土地利用能力。

---

# 科技影响战争系统

战争系统已有：

```typescript
militaryPower
```

---

军力公式：

```typescript
militaryPower =
population
*
(1 + technology * 0.05)
*
(0.5 + stability / 100)
```

---

科技越高：

军力越强。

---

# 科技影响崩溃概率

文明检查崩溃时：

原始概率：

```typescript
20%
```

---

增加科技修正：

```typescript
collapseChance -=
technology * 0.001
```

---

示例：

```typescript
technology = 50
```

降低：

```typescript
5%
```

---

效果：

先进文明更容易维持统治。

---

# 黄金时代联动

黄金时代触发条件：

```typescript
stability > 80

technology > 15

yearsAtPeace > 20
```

---

触发后：

```typescript
technology += 3

stability += 10
```

---

记录事件：

```text
翡翠王国进入黄金时代。
```

---

# 世界科技时代

新增：

```typescript
interface World {
  worldTechnologyLevel: number;

  worldAge: TechnologyAge;
}
```

---

计算：

```typescript
worldTechnologyLevel =
所有存活文明平均科技
```

---

映射世界时代：

使用相同规则。

---

当世界时代变化：

记录事件：

```text
世界进入古典时代。
```

---

```text
世界进入工业时代。
```

---

```text
世界进入信息时代。
```

---

```text
世界进入星际时代。
```

---

# 历史事件接口

科技相关事件统一格式：

```typescript
interface HistoryEvent {
  year: number;

  category:
    | "technology"
    | "war"
    | "population"
    | "collapse"
    | "goldenAge";

  title: string;

  description: string;
}
```

---

# 调试面板

开发模式显示：

```text
文明名称

科技等级

科技时代

创新性

年度科技增长

已发现科技数量

世界平均科技

世界时代
```

---

# 开发要求

优先保证：

1. 科技持续增长
2. 科技领先与落后文明同时存在
3. 时代变迁明显
4. 历史日志丰富
5. 与人口系统联动
6. 与战争系统联动
7. 支持5000年以上模拟
8. 代码模块化
9. TypeScript严格类型
10. 输出完整可运行代码，不要伪代码

实现完整的 technologyEngine.ts、technologyEvents.ts、technologyAges.ts，并与人口系统和战争系统完成集成。
