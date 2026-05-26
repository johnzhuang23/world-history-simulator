import { useRef, useEffect, useState, useCallback } from 'react';
import { Region, Civilization } from '../types';
import { getGridDimensions } from '../simulation/worldGenerator';
import { TERRAIN_COLORS, drawTerrainDecoration } from '../simulation/terrainRenderer';

export type ViewMode = 'territory' | 'terrain';

interface Props {
  regions: Region[];
  civilizations: Civilization[];
  worldSize: string;
  viewMode: ViewMode;
}

interface TooltipInfo {
  x: number;
  y: number;
  civ: Civilization;
}

export default function WorldMap({ regions, civilizations, worldSize, viewMode }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const { cols, rows } = getGridDimensions(worldSize);
    const cellW = rect.width / cols;
    const cellH = rect.height / rows;
    const gx = Math.floor(mx / cellW);
    const gy = Math.floor(my / cellH);
    const region = regions[gy * cols + gx];
    if (!region || region.ownerId === null) {
      setTooltip(null);
      return;
    }
    const civ = civilizations.find(c => c.id === region.ownerId);
    if (!civ || !civ.alive) { setTooltip(null); return; }
    setTooltip({ x: e.clientX - rect.left + 12, y: e.clientY - rect.top - 10, civ });
  }, [regions, civilizations, worldSize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { cols, rows } = getGridDimensions(worldSize);
    const parent = canvas.parentElement!;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    canvas.width = w;
    canvas.height = h;

    const cellW = w / cols;
    const cellH = h / rows;

    const civMap = new Map<number, Civilization>();
    for (const c of civilizations) {
      civMap.set(c.id, c);
    }

    // 1. Terrain fill
    for (const r of regions) {
      const x = r.x * cellW;
      const y = r.y * cellH;
      ctx.fillStyle = TERRAIN_COLORS[r.type] || TERRAIN_COLORS.ocean;
      ctx.fillRect(x, y, cellW, cellH);
    }

    // 2. Terrain decorations
    for (const r of regions) {
      drawTerrainDecoration(ctx, r, r.x * cellW, r.y * cellH, cellW, cellH);
    }

    // 3. Civ color overlay (alpha blend)
    for (const r of regions) {
      if (r.type === 'ocean' || r.ownerId === null) continue;
      const owner = civMap.get(r.ownerId);
      if (!owner) continue;

      const x = r.x * cellW;
      const y = r.y * cellH;

      if (viewMode === 'territory') {
        // Full territory color
        ctx.fillStyle = owner.color;
        ctx.fillRect(x, y, cellW, cellH);
      } else {
        // Alpha blend: see terrain through civ color
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = owner.color;
        ctx.fillRect(x, y, cellW, cellH);
        ctx.globalAlpha = 1.0;

        // Thin civ border for clarity
        ctx.strokeStyle = owner.color;
        ctx.lineWidth = Math.max(1.5, cellW * 0.08);
        ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);
      }
    }

    // 4. Grid lines
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 0.5;
    for (const r of regions) {
      ctx.strokeRect(r.x * cellW, r.y * cellH, cellW, cellH);
    }

    // 5. Capital stars
    for (const civ of civilizations) {
      if (!civ.alive || civ.capitalRegionId === null) continue;
      const capRegion = regions.find(r => r.id === civ.capitalRegionId);
      if (!capRegion || capRegion.ownerId !== civ.id) continue;

      const cx = capRegion.x * cellW + cellW / 2;
      const cy = capRegion.y * cellH + cellH / 2;
      const starSize = Math.max(5, Math.min(14, cellW * 0.5));

      // Black outline
      ctx.fillStyle = '#000';
      ctx.font = `${starSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', cx + 1, cy + 1);
      // White star
      ctx.fillStyle = '#fff';
      ctx.fillText('★', cx, cy);
    }

    // 6. Civ name labels
    const drawnCivs = new Set<number>();
    for (const r of regions) {
      if (r.ownerId !== null && !drawnCivs.has(r.ownerId)) {
        drawnCivs.add(r.ownerId);
        const civ = civMap.get(r.ownerId);
        if (!civ) continue;

        const ownedRegions = regions.filter(rr => rr.ownerId === civ.id);
        if (ownedRegions.length === 0) continue;

        const centerX = ownedRegions.reduce((s, rr) => s + rr.x, 0) / ownedRegions.length;
        const centerY = ownedRegions.reduce((s, rr) => s + rr.y, 0) / ownedRegions.length;

        const labelX = centerX * cellW + cellW / 2;
        const labelY = centerY * cellH + cellH / 2;

        const fontSize = Math.max(9, Math.min(12, cellW * 0.8));
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.font = `${fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(civ.fullName, labelX + 1, labelY + 1);
        ctx.fillStyle = 'white';
        ctx.fillText(civ.fullName, labelX, labelY);
      }
    }
  }, [regions, civilizations, worldSize, viewMode]);

  return (
    <div className="w-full h-full min-h-0 relative">
      <canvas
        ref={canvasRef}
        className="w-full h-full rounded-lg"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTooltip(null)}
      />
      {/* Hover tooltip */}
      {tooltip && (
        <div
          className="absolute z-10 bg-gray-900/95 border border-gray-600 rounded-lg p-2 text-xs pointer-events-none"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="font-bold mb-1" style={{ color: tooltip.civ.color }}>
            {tooltip.civ.fullName}
          </div>
          <div className="text-gray-400 grid grid-cols-2 gap-x-2">
            <span>人口:</span><span className="text-white">{tooltip.civ.population.toLocaleString()}</span>
            <span>科技:</span><span className="text-white">{tooltip.civ.technology.toFixed(0)}</span>
            <span>领土:</span><span className="text-white">{tooltip.civ.territoryCount}</span>
            <span>首都:</span><span className="text-white">{tooltip.civ.capitalName}</span>
          </div>
        </div>
      )}
    </div>
  );
}
