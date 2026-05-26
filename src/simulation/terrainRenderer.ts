import { Region, RegionType } from '../types';

/** Unified terrain color palette. */
export const TERRAIN_COLORS: Record<RegionType, string> = {
  ocean: '#4f83cc',
  plains: '#8bcf6a',
  forest: '#4f9d4f',
  mountain: '#8f8f8f',
  desert: '#d8c27a',
};

/** Draw terrain-specific decorations inside a single region cell. */
export function drawTerrainDecoration(
  ctx: CanvasRenderingContext2D,
  r: Region,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  // Skip decorations on tiny cells
  if (w < 12 || h < 12) return;

  const cx = x + w / 2;
  const cy = y + h / 2;

  switch (r.type) {
    case 'ocean':
      drawOceanWaves(ctx, x, y, w, h);
      break;
    case 'forest':
      drawForestTrees(ctx, x, y, w, h);
      break;
    case 'mountain':
      drawMountainPeaks(ctx, x, y, w, h);
      break;
    case 'desert':
      drawDesertDunes(ctx, x, y, w, h);
      break;
    // plains: no decoration
  }
}

function drawOceanWaves(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 0.8;
  const count = Math.max(1, Math.floor((w * h) / 600));
  for (let i = 0; i < count; i++) {
    const wx = x + 4 + Math.random() * (w - 8);
    const wy = y + 4 + Math.random() * (h - 8);
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 3, wy + 2, wx + 6, wy);
    ctx.stroke();
  }
}

function drawForestTrees(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = '#2d6a2d';
  ctx.font = `${Math.max(6, Math.min(10, w * 0.35))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const count = Math.max(1, Math.floor((w * h) / 500));
  for (let i = 0; i < count; i++) {
    const tx = x + 5 + Math.random() * (w - 10);
    const ty = y + 5 + Math.random() * (h - 10);
    ctx.fillText('▲', tx, ty);
  }
}

function drawMountainPeaks(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  const count = Math.max(1, Math.floor((w * h) / 400));
  for (let i = 0; i < count; i++) {
    const mx = x + 4 + Math.random() * (w - 8);
    const my = y + h * 0.3 + Math.random() * (h * 0.5);
    ctx.beginPath();
    ctx.moveTo(mx - 3, my + 4);
    ctx.lineTo(mx, my - 4);
    ctx.lineTo(mx + 3, my + 4);
    ctx.stroke();
  }
}

function drawDesertDunes(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.strokeStyle = 'rgba(180,160,100,0.35)';
  ctx.lineWidth = 0.8;
  const count = Math.max(1, Math.floor((w * h) / 500));
  for (let i = 0; i < count; i++) {
    const dx = x + 4 + Math.random() * (w - 8);
    const dy = y + 4 + Math.random() * (h - 8);
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.quadraticCurveTo(dx + 3, dy - 2, dx + 6, dy);
    ctx.stroke();
  }
}
