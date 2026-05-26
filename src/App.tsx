import { useState, useCallback, useRef, useEffect } from 'react';
import { GameState, WorldConfig } from './types';
import { TechnologyAge } from './simulation/technologyAges';
import { generateWorld } from './simulation/worldGenerator';
import { generateCivilizations } from './simulation/civilizationGenerator';
import { simulateYear } from './simulation/historyEngine';
import ConfigScreen from './components/ConfigScreen';
import WorldMap, { ViewMode } from './components/WorldMap';
import HistoryPanel from './components/HistoryPanel';
import ControlPanel from './components/ControlPanel';
import FinalReport from './components/FinalReport';
import DebugPanel from './components/DebugPanel';

function createInitialState(config: WorldConfig): GameState {
  const regions = generateWorld(config);
  const civilizations = generateCivilizations(regions, config);

  return {
    config,
    regions,
    civilizations,
    events: [{ year: 0, content: '世界诞生，文明之火在各地燃起', type: 'world' }],
    year: 0,
    status: 'paused',
    speed: 1,
    totalWars: 0,
    totalTechBreakthroughs: 0,
    totalCivsBorn: civilizations.filter(c => c.alive).length,
    totalCivsDied: 0,
    activeWars: [],
    worldAge: civilizations[0]?.technologyAge ?? TechnologyAge.Tribal,
    worldTechnologyLevel: 0,
  };
}

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('territory');
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    setGameState(prev => {
      if (!prev || prev.status !== 'running') return prev;

      const nextYear = prev.year + 1;

      // Deep-clone regions and civs so React detects reference changes for re-render
      const regionsCopy = prev.regions.map(r => ({ ...r }));
      const civsCopy = prev.civilizations.map(c => ({ ...c }));

      const result = simulateYear(nextYear, regionsCopy, civsCopy, prev.activeWars, prev.worldAge, prev.config);

      const newEvents = [...result.events, ...prev.events];

      // Check end condition
      if (nextYear >= prev.config.endYear) {
        clearTimer();
        return {
          ...prev,
          year: nextYear,
          civilizations: result.updatedCivs,
          regions: result.updatedRegions,
          activeWars: result.updatedWars,
          events: newEvents,
          status: 'ended' as const,
          totalWars: prev.totalWars + result.warsTriggered,
          totalTechBreakthroughs: prev.totalTechBreakthroughs + result.techBreakthroughs,
          totalCivsBorn: prev.totalCivsBorn + result.civsBorn,
          totalCivsDied: prev.totalCivsDied + result.civsDied,
          worldAge: result.worldAge,
          worldTechnologyLevel: result.worldTechnologyLevel,
        };
      }

      return {
        ...prev,
        year: nextYear,
        civilizations: result.updatedCivs,
        regions: result.updatedRegions,
        activeWars: result.updatedWars,
        events: newEvents,
        totalWars: prev.totalWars + result.warsTriggered,
        totalTechBreakthroughs: prev.totalTechBreakthroughs + result.techBreakthroughs,
        totalCivsBorn: prev.totalCivsBorn + result.civsBorn,
        totalCivsDied: prev.totalCivsDied + result.civsDied,
        worldAge: result.worldAge,
        worldTechnologyLevel: result.worldTechnologyLevel,
      };
    });
  }, [clearTimer]);

  // Manage simulation timer
  useEffect(() => {
    if (gameState?.status === 'running') {
      const interval = gameState.speed === 5 ? 80 : gameState.speed === 2 ? 200 : 400;
      timerRef.current = window.setInterval(tick, interval);
    } else {
      clearTimer();
    }
    return clearTimer;
  }, [gameState?.status, gameState?.speed, tick, clearTimer]);

  const handleStart = useCallback((config: WorldConfig) => {
    clearTimer();
    setGameState(createInitialState(config));
  }, [clearTimer]);

  const handlePlay = useCallback(() => {
    setGameState(prev => prev ? { ...prev, status: 'running' } : prev);
  }, []);

  const handlePause = useCallback(() => {
    setGameState(prev => prev ? { ...prev, status: 'paused' } : prev);
  }, []);

  const handleSpeedChange = useCallback((speed: number) => {
    setGameState(prev => prev ? { ...prev, speed } : prev);
  }, []);

  const handleRestart = useCallback(() => {
    clearTimer();
    setGameState(null);
  }, [clearTimer]);

  // Config screen
  if (!gameState) {
    return <ConfigScreen onStart={handleStart} />;
  }

  const { config, regions, civilizations, events, year, status, speed, totalWars, totalTechBreakthroughs, totalCivsBorn, totalCivsDied } = gameState;

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700 shrink-0">
        <h1 className="text-lg font-bold text-blue-400">世界历史模拟器</h1>
        <button
          onClick={handleRestart}
          className="text-xs text-gray-400 hover:text-white transition"
        >
          返回设置
        </button>
      </div>

      {/* Main content */}
      <div className="flex-1 flex gap-2 p-2 min-h-0">
        {/* Map area */}
        <div className="flex-1 flex flex-col gap-2 min-w-0">
          <div className="flex-1 bg-gray-850 rounded-xl overflow-hidden min-h-0">
            <WorldMap regions={regions} civilizations={civilizations} worldSize={config.worldSize} viewMode={viewMode} />
          </div>
          <ControlPanel
            year={year}
            status={status}
            speed={speed}
            onPlay={handlePlay}
            onPause={handlePause}
            onSpeedChange={handleSpeedChange}
            endYear={config.endYear}
          />
        </div>

        {/* Sidebar: History / Debug */}
        <div className="w-80 shrink-0 flex flex-col gap-1 min-h-0">
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => setShowDebug(false)}
              className={`flex-1 py-1.5 text-xs rounded-t-lg font-medium transition ${
                !showDebug ? 'bg-gray-800 text-white' : 'bg-gray-700/50 text-gray-500'
              }`}
            >
              历史日志
            </button>
            <button
              onClick={() => setShowDebug(true)}
              className={`flex-1 py-1.5 text-xs rounded-t-lg font-medium transition ${
                showDebug ? 'bg-gray-800 text-white' : 'bg-gray-700/50 text-gray-500'
              }`}
            >
              调试面板
            </button>
          </div>
          <div className="flex-1 min-h-0">
            {showDebug ? (
              <DebugPanel civilizations={civilizations} regions={regions} worldTechnologyLevel={gameState.worldTechnologyLevel} worldAge={gameState.worldAge} />
            ) : (
              <HistoryPanel events={events} />
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 px-4 py-1.5 bg-gray-800 border-t border-gray-700 text-xs text-gray-400 shrink-0">
        <span className="flex items-center gap-1"><span className="w-3 h-3 inline-block bg-blue-800" /> 海洋</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 inline-block bg-green-600" /> 平原</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 inline-block bg-green-900" /> 森林</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 inline-block bg-gray-500" /> 山脉</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 inline-block bg-yellow-600" /> 沙漠</span>
        <span className="ml-4">文明数: {civilizations.filter(c => c.alive).length}</span>
        <button
          onClick={() => setViewMode(m => m === 'territory' ? 'terrain' : 'territory')}
          className="ml-auto px-2 py-0.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-xs transition"
        >
          {viewMode === 'territory' ? '🗺 地形视图' : '🏴 势力视图'}
        </button>
      </div>

      {/* Final Report */}
      {status === 'ended' && (
        <FinalReport
          config={config}
          civilizations={civilizations}
          events={events}
          totalWars={totalWars}
          totalTech={totalTechBreakthroughs}
          totalBorn={totalCivsBorn}
          totalDied={totalCivsDied}
          year={year}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
