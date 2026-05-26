# 人口增长系统（MVP版本）

请为世界历史模拟器实现一个简单、稳定且具有历史演化特征的人口系统。

## 设计目标

不要追求现实世界的人口学精度。

目标是：

* 计算量低
* 易于调参
* 能自然产生文明兴衰
* 能与领土扩张、战争、灾难形成联动
* 能运行数千个游戏年份而不会出现数值爆炸

---

## 文明数据结构

每个文明必须拥有以下属性：

```typescript
interface Civilization {
  id: string;
  name: string;

  population: number;

  technology: number;

  military: number;

  stability: number;

  territoryCount: number;

  territories: Territory[];
}
```

---

## 地形承载力

每块领土拥有一个地形类型：

```typescript
type TerrainType =
  | "plains"
  | "forest"
  | "mountain"
  | "desert";
```

每种地形提供不同的人口承载力：

```typescript
const TERRAIN_CAPACITY = {
  plains: 100000,
  forest: 60000,
  mountain: 30000,
  desert: 20000
};
```

---

## 计算文明总承载力

每年计算一次文明的人口上限。

```typescript
function getCarryingCapacity(
  civilization: Civilization
): number
```

规则：

```typescript
capacity =
所有领土承载力总和
```

示例：

```typescript
2块平原
1块森林

capacity =
100000 +
100000 +
60000

=

260000
```

---

## 人口增长模型

采用 Logistic Growth（逻辑斯蒂增长模型）。

公式：

```text
P_next = P + r × P × (1 - P / K)
```

其中：

P = 当前人口

K = 文明总承载力

r = 实际增长率

---

## 基础增长率

```typescript
baseGrowthRate = 0.02
```

即：

每年基础增长2%

---

## 科技加成

科技促进人口增长。

```typescript
technologyBonus =
technology * 0.001
```

示例：

```typescript
technology = 10

bonus = 0.01
```

即额外增加1%

---

## 稳定度影响

稳定度范围：

```typescript
0 ~ 100
```

转换为增长修正：

```typescript
stabilityModifier =
(stability - 50) * 0.0004
```

示例：

```typescript
stability = 100

modifier = +0.02
```

```typescript
stability = 0

modifier = -0.02
```

---

## 最终增长率

```typescript
growthRate =
baseGrowthRate
+
technologyBonus
+
stabilityModifier
```

并限制：

```typescript
growthRate =
clamp(growthRate, -0.05, 0.08)
```

即：

最低 -5%

最高 +8%

---

## 年度人口更新

实现函数：

```typescript
function updatePopulation(
  civilization: Civilization
)
```

逻辑：

```typescript
K = getCarryingCapacity(civilization)

growth =
population *
growthRate *
(1 - population / K)

population += growth
```

最终：

```typescript
population =
Math.max(
  0,
  Math.floor(population)
)
```

---

## 超载惩罚

如果人口超过承载力：

```typescript
population > K
```

执行：

```typescript
stability -= 5
```

并生成事件：

```text
【人口危机】

太阳城邦人口超过土地承载能力，
社会矛盾正在加剧。
```

---

## 低人口灭亡判定

如果：

```typescript
population < 100
```

则有概率触发：

```text
【文明灭亡】

太阳城邦因人口枯竭而消失。
```

文明进入灭亡状态。

---

## 历史事件联动

人口系统必须能够被其他系统修改。

战争：

```typescript
population *= 0.9
```

损失10%

---

瘟疫：

```typescript
population *= 0.7
```

损失30%

---

黄金时代：

```typescript
stability += 15
```

促进未来人口增长

---

饥荒：

```typescript
stability -= 20
population *= 0.95
```

---

## 调试面板

开发模式下显示：

```text
文明名称

当前人口

增长率

总承载力

稳定度

科技等级

年度增长人数
```

方便观察人口系统是否正常运行。

---

## 开发原则

优先保证：

1. 人口增长曲线平滑
2. 不出现无限增长
3. 不出现负人口
4. 可以支持5000年以上模拟
5. 可以自然产生扩张、衰退和灭亡

不要引入粮食系统、年龄结构、出生率、死亡率等复杂机制。

当前阶段仅实现上述人口增长模型即可。
