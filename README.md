# World History Simulator（世界历史模拟器）

浏览器端运行的自动世界历史演化模拟器 MVP Demo。

## 启动步骤

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:5173` 即可运行。

## 玩法

1. 在配置界面设置世界参数（地图大小、海洋比例、文明数量、战争倾向等）
2. 点击「创造世界」生成随机地图和文明
3. 点击「开始」观察历史自动演化
4. 可随时暂停、调整速度（1x/2x/5x）
5. 达到终局年份后自动停止并生成世界历史报告

## 技术栈

- React 18 + TypeScript
- Vite 5
- TailwindCSS 3
- HTML5 Canvas（地图渲染）
- 纯前端，无后端，数据全在内存

## 项目结构

```
src/
  types/index.ts              # 核心类型定义
  simulation/
    worldGenerator.ts          # 世界地图生成
    civilizationGenerator.ts   # 文明生成
    historyEngine.ts           # 历史演化引擎
    eventGenerator.ts          # 事件生成器
  components/
    ConfigScreen.tsx           # 世界创建界面
    WorldMap.tsx               # Canvas 地图渲染
    HistoryPanel.tsx           # 历史日志面板
    ControlPanel.tsx           # 时间控制栏
    FinalReport.tsx            # 终局报告
  App.tsx                      # 主应用
  main.tsx                     # 入口
```
