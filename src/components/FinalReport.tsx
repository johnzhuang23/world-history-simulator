import { useState } from 'react';
import { Civilization, GameEvent, WorldConfig } from '../types';

interface Props {
  config: WorldConfig;
  civilizations: Civilization[];
  events: GameEvent[];
  totalWars: number;
  totalTech: number;
  totalBorn: number;
  totalDied: number;
  year: number;
  onRestart: () => void;
}

export default function FinalReport({
  config, civilizations, events, totalWars, totalTech, totalBorn, totalDied, year, onRestart,
}: Props) {
  const [minimized, setMinimized] = useState(false);

  const survivors = civilizations.filter(c => c.alive);
  const destroyed = civilizations.filter(c => c.deathYear !== null).sort((a, b) => (a.deathYear ?? 0) - (b.deathYear ?? 0));

  const allCivsEverAlive = civilizations.filter(c => c.foundedYear > 0 || c.alive || c.deathYear !== null);
  const largest = allCivsEverAlive.reduce((max, c) =>
    c.territoryCount > (max?.territoryCount ?? 0) ? c : max,
    allCivsEverAlive[0]
  );

  const chronicle = events
    .filter(e => {
      if (e.type === 'expansion' && e.content.includes('1块')) return false;
      return true;
    })
    .reverse();

  // Minimized bar
  if (minimized) {
    return (
      <div className="fixed top-0 left-0 right-0 z-50">
        <div
          className="bg-gray-800 border-b border-gray-600 px-4 py-2 flex items-center justify-between cursor-pointer hover:bg-gray-750 transition"
          onClick={() => setMinimized(false)}
        >
          <span className="text-sm font-bold text-blue-400">
            世界历史报告 — 公元{year}年 · {survivors.length}个幸存文明 · {destroyed.length}个已灭亡
          </span>
          <span className="text-xs text-gray-400">点击展开完整报告 ▲</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl border border-gray-600 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-blue-400">
            世界历史报告
          </h2>
          <button
            onClick={() => setMinimized(true)}
            className="text-xs text-gray-400 hover:text-white transition px-2 py-1 rounded hover:bg-gray-700"
          >
            最小化 ▼
          </button>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <StatBox label="世界存在时间" value={`${year} 年`} />
          <StatBox label="战争总次数" value={`${totalWars} 次`} />
          <StatBox label="诞生文明" value={`${totalBorn} 个`} />
          <StatBox label="灭亡文明" value={`${totalDied} 个`} />
          <StatBox label="科技突破" value={`${totalTech} 次`} />
          <StatBox label="最终幸存" value={`${survivors.length} 个`} />
        </div>

        {/* Largest empire */}
        {largest && (
          <div className="bg-gray-700/50 rounded-lg p-3 mb-4 text-center">
            <div className="text-xs text-gray-400">最大帝国</div>
            <div className="text-lg font-bold" style={{ color: largest.color }}>
              {largest.fullName}
            </div>
            <div className="text-xs text-gray-400">
              {largest.territoryCount} 块领土 · 人口 {largest.population.toLocaleString()}
            </div>
          </div>
        )}

        {/* Survivors */}
        <div className="mb-4">
          <div className="text-sm font-medium text-gray-300 mb-2">最终幸存文明:</div>
          <div className="flex flex-wrap gap-2">
            {survivors.map(c => (
              <span
                key={c.id}
                className="px-2 py-1 rounded text-xs font-medium"
                style={{ backgroundColor: c.color + '33', color: c.color }}
              >
                {c.fullName}
              </span>
            ))}
            {survivors.length === 0 && (
              <span className="text-gray-500 text-sm">无 — 所有文明都已消亡</span>
            )}
          </div>
        </div>

        {/* Destroyed civilizations */}
        {destroyed.length > 0 && (
          <div className="mb-4">
            <div className="text-sm font-medium text-gray-300 mb-2">
              已灭亡文明 ({destroyed.length}):
            </div>
            <div className="bg-gray-700/30 rounded-lg p-3 space-y-1.5 max-h-40 overflow-y-auto">
              {destroyed.map(c => (
                <div key={c.id} className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">
                    <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: c.color }} />
                    {c.fullName}
                  </span>
                  <span className="text-gray-500">
                    公元{c.deathYear}年灭亡
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chronicle */}
        <div className="mb-6">
          <div className="text-sm font-medium text-gray-300 mb-2">世界编年史:</div>
          <div className="bg-gray-900 rounded-lg p-3 max-h-48 overflow-y-auto space-y-1">
            <div className="text-xs text-gray-500">0年 — 世界诞生</div>
            {chronicle.map((e, i) => (
              <div key={i} className="text-xs text-gray-400">
                {e.year}年 — {e.content}
              </div>
            ))}
          </div>
        </div>

        {/* Restart */}
        <button
          onClick={onRestart}
          className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition"
        >
          重新创造世界
        </button>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-700/50 rounded-lg p-3 text-center">
      <div className="text-xs text-gray-400">{label}</div>
      <div className="text-xl font-bold text-white">{value}</div>
    </div>
  );
}
