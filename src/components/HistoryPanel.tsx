import { useRef, useEffect } from 'react';
import { GameEvent } from '../types';

interface Props {
  events: GameEvent[];
}

const EVENT_STYLES: Record<string, string> = {
  tech: 'text-green-400',
  war: 'text-red-400',
  expansion: 'text-blue-400',
  death: 'text-gray-500 line-through',
  birth: 'text-yellow-400',
  golden_age: 'text-purple-400',
  disaster: 'text-orange-400',
  world: 'text-cyan-400 font-bold',
  overpopulation: 'text-orange-400',
  government: 'text-yellow-300 font-bold',
  collapse: 'text-pink-400 font-bold',
  crisis: 'text-red-500 font-bold',
  capital_fall: 'text-red-400 font-bold',
};

export default function HistoryPanel({ events }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [events.length]);

  // New events are prepended to the array, so take the first 500
  const displayEvents = events.slice(0, 500);

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 flex flex-col h-full">
      <div className="p-3 border-b border-gray-700 font-bold text-sm text-gray-300">
        历史日志 ({events.length})
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {displayEvents.length === 0 && (
          <div className="text-gray-500 text-sm italic">等待历史展开...</div>
        )}
        {displayEvents.map((e, i) => (
          <div key={i} className={`text-xs ${EVENT_STYLES[e.type] || 'text-gray-400'}`}>
            <span className="text-gray-500 mr-1">公元{e.year}年:</span>
            {e.content}
          </div>
        ))}
      </div>
    </div>
  );
}
