import { useState } from 'react';
import { WorldConfig } from '../types';

interface Props {
  onStart: (config: WorldConfig) => void;
}

const WORLD_SIZES: { value: WorldConfig['worldSize']; label: string; desc: string; maxCivs: number }[] = [
  { value: 'small', label: '小型', desc: '50 区域', maxCivs: 10 },
  { value: 'medium', label: '中型', desc: '100 区域', maxCivs: 20 },
  { value: 'large', label: '大型', desc: '200 区域', maxCivs: 30 },
  { value: 'huge', label: '巨型', desc: '500 区域', maxCivs: 50 },
  { value: 'massive', label: '史诗', desc: '1000 区域', maxCivs: 100 },
];

const END_YEARS = [500, 1000, 2000, 5000];

export default function ConfigScreen({ onStart }: Props) {
  const [worldSize, setWorldSize] = useState<WorldConfig['worldSize']>('medium');
  const [oceanRatio, setOceanRatio] = useState(50);
  const [civCount, setCivCount] = useState(6);
  const [warPropensity, setWarPropensity] = useState(50);
  const [techSpeed, setTechSpeed] = useState(50);
  const [endYear, setEndYear] = useState(1000);

  const maxCivs = WORLD_SIZES.find(s => s.value === worldSize)?.maxCivs ?? 20;

  const handleWorldSizeChange = (size: WorldConfig['worldSize']) => {
    setWorldSize(size);
    const newMax = WORLD_SIZES.find(s => s.value === size)?.maxCivs ?? 20;
    if (civCount > newMax) setCivCount(newMax);
  };

  const handleStart = () => {
    onStart({
      worldSize,
      oceanRatio: oceanRatio / 100,
      civCount,
      warPropensity,
      techSpeed,
      endYear,
    });
  };

  const sliderClass = "w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500";

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-gray-800 rounded-2xl p-8 max-w-lg w-full shadow-2xl border border-gray-700">
        <h1 className="text-3xl font-bold text-center mb-2 text-blue-400">
          世界历史模拟器
        </h1>
        <p className="text-center text-gray-400 text-sm mb-8">
          World History Simulator
        </p>

        {/* World Size */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">世界大小</label>
          <div className="grid grid-cols-5 gap-1.5">
            {WORLD_SIZES.map(s => (
              <button
                key={s.value}
                onClick={() => handleWorldSizeChange(s.value)}
                className={`py-2 px-3 rounded-lg text-sm transition ${
                  worldSize === s.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <div className="font-medium">{s.label}</div>
                <div className="text-xs opacity-70">{s.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Ocean Ratio */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            海洋比例: {oceanRatio}%
          </label>
          <input
            type="range" min="20" max="80" value={oceanRatio}
            onChange={e => setOceanRatio(Number(e.target.value))}
            className={sliderClass}
          />
        </div>

        {/* Civ Count */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            文明数量: {civCount}
          </label>
          <input
            type="range" min="3" max={maxCivs} value={civCount}
            onChange={e => setCivCount(Number(e.target.value))}
            className={sliderClass}
          />
        </div>

        {/* War Propensity */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            战争倾向: {warPropensity}
          </label>
          <input
            type="range" min="0" max="100" value={warPropensity}
            onChange={e => setWarPropensity(Number(e.target.value))}
            className={sliderClass}
          />
        </div>

        {/* Tech Speed */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            科技速度: {techSpeed}
          </label>
          <input
            type="range" min="1" max="100" value={techSpeed}
            onChange={e => setTechSpeed(Number(e.target.value))}
            className={sliderClass}
          />
        </div>

        {/* End Year */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-300 mb-2">终局年份</label>
          <div className="grid grid-cols-4 gap-2">
            {END_YEARS.map(y => (
              <button
                key={y}
                onClick={() => setEndYear(y)}
                className={`py-2 rounded-lg text-sm transition ${
                  endYear === y
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={handleStart}
          className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg rounded-xl transition"
        >
          创造世界
        </button>
      </div>
    </div>
  );
}
