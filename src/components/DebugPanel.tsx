import { Civilization, Region, TechnologyAge } from '../types';
import { getCarryingCapacity, getGrowthRate, updatePopulation } from '../simulation/populationSystem';
import { AGE_LABELS } from '../simulation/technologyAges';

interface Props {
  civilizations: Civilization[];
  regions: Region[];
  worldTechnologyLevel: number;
  worldAge: TechnologyAge;
}

export default function DebugPanel({ civilizations, regions, worldTechnologyLevel, worldAge }: Props) {
  const alive = civilizations.filter(c => c.alive);

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 flex flex-col h-full">
      <div className="p-2 border-b border-gray-700 font-bold text-xs text-gray-400">
        调试面板
      </div>
      {/* World tech summary */}
      <div className="px-2 py-1.5 border-b border-gray-700 text-xs text-gray-400 flex justify-between">
        <span>世界科技: <span className="text-white">{worldTechnologyLevel.toFixed(1)}</span></span>
        <span>世界时代: <span className="text-yellow-400">{AGE_LABELS[worldAge]}</span></span>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {alive.length === 0 && (
          <div className="text-gray-500 text-xs">暂无活跃文明</div>
        )}
        {alive.map(c => {
          const capacity = getCarryingCapacity(c, regions);
          const growthRate = getGrowthRate(c);
          const { newPopulation } = updatePopulation(c, regions);
          const annualGrowth = newPopulation - c.population;
          const p = c.personality;

          return (
            <div key={c.id} className="mb-3 p-2 bg-gray-750 rounded-lg text-xs">
              <div className="font-bold mb-1" style={{ color: c.color }}>
                {c.fullName}
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-gray-400">
                <span>政体:</span>
                <span className="text-white">
                  {c.governmentType}
                  {c.governmentChangedYear > 0 && (
                    <span className="text-gray-500 ml-1">({c.governmentChangedYear}年)</span>
                  )}
                </span>

                <span>人口:</span>
                <span className="text-white">{c.population.toLocaleString()}</span>

                <span>承载力:</span>
                <span className="text-white">{capacity.toLocaleString()}</span>

                <span>增长率:</span>
                <span className={growthRate >= 0 ? 'text-green-400' : 'text-red-400'}>
                  {(growthRate * 100).toFixed(2)}%
                </span>

                <span>军事:</span>
                <span className="text-white">{c.militaryPower.toLocaleString()}</span>

                <span>稳定度:</span>
                <span className={c.stability >= 50 ? 'text-green-400' : 'text-orange-400'}>
                  {c.stability}
                </span>

                <span>科技:</span>
                <span className="text-white">
                  {c.technology.toFixed(1)}
                </span>

                <span>时代:</span>
                <span className="text-yellow-400 text-xs">
                  {AGE_LABELS[c.technologyAge]}
                </span>

                <span>发现:</span>
                <span className="text-white">{c.discoveries.length}</span>

                <span>首都:</span>
                <span className="text-white">{c.capitalName || '—'}</span>

                <span>年增长:</span>
                <span className={annualGrowth >= 0 ? 'text-green-400' : 'text-red-400'}>
                  {annualGrowth >= 0 ? '+' : ''}{annualGrowth.toLocaleString()}
                </span>

                <span>领土:</span>
                <span className="text-white">{c.territoryCount}</span>

                <span>航海:</span>
                <span className="text-white">
                  {c.navigationYear === 0 ? '否'
                    : c.navigationYear >= 5 ? 'V (无限格)'
                    : `${'I'.repeat(c.navigationYear)} (${c.navigationYear}格)`}
                </span>

                <span>战败:</span>
                <span className="text-white">{c.recentDefeats}</span>

                <span>和平年:</span>
                <span className="text-white">{c.yearsAtPeace}</span>
              </div>

              {/* Personality bars */}
              <div className="mt-2 pt-2 border-t border-gray-700">
                <div className="text-gray-500 mb-1">人格特质</div>
                <TraitBar label="侵略" value={p.aggression} color="bg-red-500" />
                <TraitBar label="扩张" value={p.expansionism} color="bg-yellow-500" />
                <TraitBar label="创新" value={p.innovation} color="bg-green-500" />
                <TraitBar label="秩序" value={p.stabilityBias} color="bg-blue-500" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TraitBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1 text-gray-500">
      <span className="w-5 text-right">{label}</span>
      <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-white w-5 text-right">{value}</span>
    </div>
  );
}
