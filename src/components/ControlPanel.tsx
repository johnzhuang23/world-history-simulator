import { GameStatus } from '../types';

interface Props {
  year: number;
  status: GameStatus;
  speed: number;
  onPlay: () => void;
  onPause: () => void;
  onSpeedChange: (speed: number) => void;
  endYear: number;
}

export default function ControlPanel({ year, status, speed, onPlay, onPause, onSpeedChange, endYear }: Props) {
  const speeds = [1, 2, 5];
  const progress = Math.min(100, (year / endYear) * 100);

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-3">
      {/* Year display */}
      <div className="flex items-center justify-between mb-3">
        <div className="text-2xl font-bold text-white">
          公元 {year} 年
        </div>
        <div className="text-xs text-gray-400">
          终局: {endYear} 年
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 bg-gray-700 rounded-full mb-3 overflow-hidden">
        <div
          className="h-full bg-blue-500 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        {status === 'running' ? (
          <button
            onClick={onPause}
            className="px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded-lg font-medium transition"
          >
            ⏸ 暂停
          </button>
        ) : (
          <button
            onClick={onPlay}
            disabled={status === 'ended'}
            className={`px-4 py-2 text-white rounded-lg font-medium transition ${
              status === 'ended'
                ? 'bg-gray-600 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-500'
            }`}
          >
            ▶ 开始
          </button>
        )}

        <div className="flex gap-1 ml-2">
          {speeds.map(s => (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                speed === s
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
