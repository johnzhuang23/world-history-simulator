# 文明人格系统与战争系统（MVP实现规范）

请为世界历史模拟器实现文明人格系统（Civilization Personality System）与战争系统（War Simulation System）。

设计目标：

* 自动产生不同风格的文明
* 自动产生战争与扩张
* 自动推动地图演化
* 自动形成文明兴衰
* 与人口系统直接联动
* 计算简单，可支持数千年模拟
* 不实现战术层战争
* 不实现单位系统
* 不实现将领系统

战争仅发生在文明层级。

---

# 文明数据结构

扩展 Civilization 类型：

```typescript
interface Civilization {
  id: string;

  name: string;

  color: string;

  population: number;

  technology: number;

  stability: number;

  territoryCount: number;

  territories: Territory[];

  militaryPower: number;

  personality: CivilizationPersonality;

  recentDefeats: number;

  yearsAtPeace: number;

  alive: boolean;
}
```

---

# 文明人格系统

每个文明拥有固定人格。

```typescript
interface CivilizationPersonality {
  aggression: number;
  expansionism: number;
  innovation: number;
  stabilityBias: number;
}
```

范围：

```typescript
0 ~ 100
```

---

# 人格维度说明

## aggression

侵略性

影响：

* 宣战概率
* 战争频率

高侵略文明：

更容易发动战争。

---

## expansionism

扩张欲

影响：

* 战争胜利后的领土掠夺数量
* 扩张倾向

高扩张文明：

更容易形成帝国。

---

## innovation

创新性

影响：

* 科技增长速度

计算科技增长时：

```typescript
technologyGrowth =
baseTechnologyGrowth
*
(1 + innovation / 100)
```

---

## stabilityBias

秩序倾向

影响：

* 稳定度恢复
* 崩溃概率

高秩序文明：

更难内乱。

---

# 文明原型系统

文明创建时不要完全随机人格。

首先随机选择一个文明原型。

---

## 战争文明

```typescript
{
 aggression: 90,
 expansionism: 80,
 innovation: 40,
 stabilityBias: 50
}
```

---

## 帝国文明

```typescript
{
 aggression: 70,
 expansionism: 95,
 innovation: 60,
 stabilityBias: 40
}
```

---

## 商业文明

```typescript
{
 aggression: 10,
 expansionism: 20,
 innovation: 70,
 stabilityBias: 80
}
```

---

## 学术文明

```typescript
{
 aggression: 5,
 expansionism: 10,
 innovation: 95,
 stabilityBias: 70
}
```

---

## 平衡文明

```typescript
{
 aggression: 50,
 expansionism: 50,
 innovation: 50,
 stabilityBias: 50
}
```

---

选择原型后：

加入随机扰动：

```typescript
trait += random(-10, 10)
```

最终限制：

```typescript
0~100
```

---

# 军事实力计算

不要维护独立军事人口。

每年自动重新计算。

实现：

```typescript
function calculateMilitaryPower(
 civilization: Civilization
): number
```

公式：

```text
M =
P
×
(1 + 0.05T)
×
(0.5 + S / 100)
```

其中：

P = 人口

T = 科技等级

S = 稳定度

---

示例：

人口：

100000

科技：

10

稳定：

80

结果：

100000 × 1.5 × 1.3

=

195000

````

结果存入：

```typescript
civilization.militaryPower
````

---

# 战争判定

每年执行一次战争检查。

仅检查拥有边界接触的文明。

不要允许跨地图战争。

实现：

```typescript
function checkForWar()
```

---

# 宣战概率

公式：

```typescript
warChance =
0.001
*
aggression
```

示例：

```typescript
aggression = 80
```

则：

```typescript
warChance = 0.08
```

即：

8%

---

随机判定成功后：

选择一个邻国作为目标。

生成历史事件：

```text
公元421年

太阳帝国向北境联盟宣战。
```

---

# 战争对象

建立：

```typescript
interface War {
  id: string;

  attackerId: string;

  defenderId: string;

  startYear: number;

  endYear: number;
}
```

---

# 战争持续时间

战争不是即时结算。

持续：

```typescript
2~10年
```

随机。

创建战争时：

```typescript
endYear =
currentYear +
random(2,10)
```

---

# 战争结束结算

当：

```typescript
currentYear >= endYear
```

执行结算。

---

# 战争评分

双方计算：

```typescript
warScore =
militaryPower
*
random(0.8,1.2)
```

保留随机性。

弱国有机会爆冷获胜。

---

# 战争胜利条件

```typescript
warScore 更高者获胜
```

---

# 领土转移

胜利方获得领土。

实现：

```typescript
capturedTerritories
```

范围：

```typescript
1~3
```

基础值。

然后受扩张欲影响：

```typescript
capturedTerritories +=
floor(expansionism / 50)
```

例如：

扩张欲：

90

额外获得：

1块领土

---

更新地图归属。

更新 territoryCount。

---

# 人口损失

战争必须削减人口。

胜利方：

```typescript
population *= 0.95
```

损失5%

---

失败方：

```typescript
population *= 0.85
```

损失15%

---

生成历史事件：

```text
战争造成巨大伤亡。
```

---

# 稳定度变化

胜利：

```typescript
stability += 10
```

---

失败：

```typescript
stability -= 15
```

---

限制：

```typescript
0~100
```

---

# 战败记录

失败方：

```typescript
recentDefeats += 1
```

---

胜利方：

```typescript
recentDefeats = 0
```

---

# 国家危机

如果：

```typescript
recentDefeats >= 3
```

则：

```typescript
stability -= 30
```

并生成事件：

```text
国家危机

连续失败导致社会动荡。
```

---

# 崩溃机制

每年检查：

```typescript
stability < 20
```

且：

```typescript
territoryCount > 5
```

则有概率：

```typescript
20%
```

触发崩溃。

---

# 崩溃结果

原文明失去部分领土。

创建：

```typescript
1~2个新文明
```

新文明继承：

* 部分人口
* 部分领土
* 部分科技

生成事件：

```text
太阳帝国发生分裂。

北方公国宣布独立。
```

---

# 文明灭亡

当：

```typescript
territoryCount == 0
```

或者：

```typescript
population < 100
```

执行：

```typescript
alive = false
```

生成事件：

```text
北境联盟灭亡。
```

---

# 黄金时代系统

每年检查：

```typescript
stability > 80
```

且：

```typescript
technology > 15
```

且：

```typescript
yearsAtPeace > 20
```

触发黄金时代。

---

效果：

```typescript
technology += 3

stability += 10
```

---

事件：

```text
翡翠王国进入黄金时代。
```

---

# 与人口系统联动

高侵略文明长期受到人口增长惩罚。

如果：

```typescript
aggression > 80
```

则：

```typescript
growthRate -= 0.005
```

---

如果：

```typescript
aggression < 20
```

则：

```typescript
growthRate += 0.003
```

---

目的：

形成历史上的两类文明：

战争文明：

* 扩张快
* 战争多
* 人口损耗高
* 容易崩溃

和平文明：

* 扩张慢
* 人口增长快
* 后期爆发

---

# 历史事件要求

所有战争相关行为必须记录到历史日志：

* 宣战
* 战争结束
* 领土转移
* 国家危机
* 崩溃
* 灭亡
* 黄金时代

事件必须包含：

```typescript
year
title
description
```

用于后续生成《世界编年史》。

---

# 开发原则

优先保证：

1. 文明行为具有明显差异
2. 地图边界持续变化
3. 文明能够扩张、衰退、灭亡
4. 能自动产生有趣历史
5. 支持5000年以上模拟
6. 不追求真实战争模拟
7. 所有规则保持简单可维护

请直接实现完整 TypeScript 代码，不要输出伪代码。
