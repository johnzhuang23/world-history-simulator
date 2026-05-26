# 地形视觉增强与文明首都系统开发规范

请为《World History Simulator》实现：

1. Terrain Visual Enhancement（地形视觉增强）
2. Civilization Capital System（文明首都系统）

设计目标：

* 提升地图辨识度
* 提升世界真实感
* 让玩家能够快速识别文明
* 为未来战争系统和历史事件系统提供视觉锚点
* 保持Canvas渲染性能
* 不引入复杂3D效果

当前地图已采用 Voronoi 区域结构。

请基于现有地图系统扩展。

---

# 一、地形视觉增强系统

## 当前问题

当前地图仅使用纯色填充：

```typescript
plains = green
forest = darkGreen
mountain = gray
desert = yellow
ocean = blue
```

效果类似调试地图。

缺乏历史模拟游戏的地图质感。

---

## 目标效果

保持极简风格。

但不同地形应拥有明显视觉特征。

玩家缩放到正常视角时即可识别地形。

---

# TerrainType

已有：

```typescript
type TerrainType =
  | "ocean"
  | "plains"
  | "forest"
  | "mountain"
  | "desert";
```

---

# 地形基础颜色

使用统一配色方案：

```typescript
const TERRAIN_COLORS = {
  ocean: "#4f83cc",

  plains: "#8bcf6a",

  forest: "#4f9d4f",

  mountain: "#8f8f8f",

  desert: "#d8c27a"
};
```

---

# 地形纹理层

在区域填充后增加装饰层。

不要使用图片资源。

全部使用 Canvas 绘制。

---

## Ocean

增加轻微波纹线：

```text
~~~~~
~~~~~
```

规则：

随机绘制浅色短曲线。

密度较低。

---

## Plains

保持纯色。

不增加复杂纹理。

保证地图清晰。

---

## Forest

在区域内部随机绘制小树图标：

```text
▲
▲
▲
```

要求：

* 深绿色
* 尺寸很小
* 数量与区域面积相关

---

## Mountain

在区域内部绘制山峰图案：

```text
/\
/\/\
```

要求：

* 灰色线条
* 少量重复
* 不遮挡边界

---

## Desert

增加沙丘纹理：

```text
~~~~
~~~~
```

但颜色比地面略深。

---

# 地形绘制函数

创建：

```typescript
drawTerrainDecoration(
 ctx,
 region
)
```

根据 terrainType 自动绘制。

---

# 渲染顺序

顺序必须为：

```text
地形填充

↓

地形纹理

↓

文明颜色覆盖

↓

边界线

↓

首都图标

↓
UI元素
```

---

# 文明颜色叠加

文明占领区域后：

不要完全覆盖地形颜色。

使用半透明混合。

例如：

```typescript
globalAlpha = 0.35
```

这样：

森林仍然看起来像森林。

山脉仍然看起来像山脉。

---

# 二、文明首都系统

目标：

让玩家能够记住文明。

让地图存在视觉中心。

为未来战争事件提供锚点。

---

# Civilization扩展

增加：

```typescript
interface Civilization {
  id: string;

  name: string;

  capitalRegionId: string;
}
```

---

# 首都生成

文明创建时：

随机选择其初始领土中的一个区域。

优先选择：

```typescript
plains
```

其次：

```typescript
forest
```

避免：

```typescript
mountain
desert
```

作为首都。

---

实现：

```typescript
assignCapital(
 civilization
)
```

---

# 首都图标

在地图上绘制：

```text
★
```

或者：

```text
⬢
```

或者：

小城堡图形。

---

要求：

* 固定大小
* 在任何缩放级别都清晰
* 位于区域中心

---

推荐实现：

```typescript
drawCapital(
 ctx,
 position
)
```

---

# 首都视觉表现

首都颜色：

```typescript
white
```

边框：

```typescript
black
```

保证可见性。

---

# 文明信息显示

鼠标悬停文明区域：

显示：

```text
文明名称

人口

科技等级

领土数量

首都名称
```

---

# 首都陷落机制

战争系统未来会使用。

请预留接口：

```typescript
onCapitalCaptured()
```

---

当前版本：

如果首都区域被占领：

自动重新选择首都。

---

生成历史事件：

```text
公元742年

太阳帝国首都沦陷。

帝国迁都至河谷城。
```

---

# 首都命名系统

新增：

```typescript
capitalName
```

---

创建随机城市名生成器。

示例：

```text
太阳城

河谷城

银月堡

翡翠港

晨曦城

风暴堡
```

---

保存：

```typescript
civilization.capitalName
```

---

# 地图渲染增强

文明首都应始终显示在：

```text
战争图标之上

领土颜色之上

边界线之上
```

确保可见。

---

# 历史日志集成

以下事件必须进入历史日志：

```text
文明建立首都

迁都

首都陷落
```

---

# 调试模式

增加：

```text
Region ID

Terrain Type

Civilization ID

Capital Region
```

显示。

方便测试。

---

# 开发要求

优先保证：

1. 地形一眼可识别
2. 文明首都清晰可见
3. 不依赖外部图片资源
4. 全部使用 Canvas 绘制
5. 保持60FPS渲染性能
6. 与现有 Voronoi 地图兼容
7. TypeScript 严格类型
8. 输出完整可运行代码

请直接实现：

```text
terrainRenderer.ts
capitalSystem.ts
```

并完成与：

```text
WorldMap.tsx
worldGenerator.ts
civilizationGenerator.ts
```

的集成。
