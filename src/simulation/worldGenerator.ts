import { Region, RegionType, WorldConfig, GridDimensions } from '../types';

export function getGridDimensions(worldSize: string): GridDimensions {
  switch (worldSize) {
    case 'small':   return { cols: 10, rows: 5 };
    case 'medium':  return { cols: 10, rows: 10 };
    case 'large':   return { cols: 20, rows: 10 };
    case 'huge':    return { cols: 25, rows: 20 };
    case 'massive': return { cols: 40, rows: 25 };
    default:        return { cols: 10, rows: 10 };
  }
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createRegions(cols: number, rows: number): Region[] {
  const regions: Region[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      regions.push({ id: y * cols + x, type: 'ocean', ownerId: null, x, y });
    }
  }
  return regions;
}

function getNeighbors(r: Region, regions: Region[], cols: number, rows: number): Region[] {
  const neighbors: Region[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = r.x + dx;
      const ny = r.y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
        neighbors.push(regions[ny * cols + nx]);
      }
    }
  }
  return neighbors;
}

function countLandNeighbors(r: Region, regions: Region[], cols: number, rows: number): number {
  return getNeighbors(r, regions, cols, rows).filter(n => n.type !== 'ocean').length;
}

function countOceanNeighbors(r: Region, regions: Region[], cols: number, rows: number): number {
  return getNeighbors(r, regions, cols, rows).filter(n => n.type === 'ocean').length;
}

export function generateWorld(config: WorldConfig): Region[] {
  const { cols, rows } = getGridDimensions(config.worldSize);
  const regions = createRegions(cols, rows);
  const totalCells = cols * rows;
  const targetLand = Math.floor(totalCells * (1 - config.oceanRatio));

  // Seed land cells randomly
  const indices = shuffle(Array.from({ length: totalCells }, (_, i) => i));
  const seedCount = Math.floor(targetLand * 0.6);
  for (let i = 0; i < seedCount; i++) {
    regions[indices[i]].type = 'plains';
  }

  // Cellular automata to create natural-looking landmasses
  for (let iter = 0; iter < 4; iter++) {
    const changes: { idx: number; type: RegionType }[] = [];
    for (let i = 0; i < regions.length; i++) {
      const landN = countLandNeighbors(regions[i], regions, cols, rows);
      if (regions[i].type === 'ocean' && landN >= 4) {
        changes.push({ idx: i, type: 'plains' });
      } else if (regions[i].type !== 'ocean' && landN <= 2) {
        changes.push({ idx: i, type: 'ocean' });
      }
    }
    for (const c of changes) {
      regions[c.idx].type = c.type;
    }
  }

  // Adjust to match target land ratio
  let currentLand = regions.filter(r => r.type !== 'ocean').length;
  const landCells = shuffle(regions.map((r, i) => ({ r, i })).filter(x => x.r.type !== 'ocean'));
  const oceanCells = shuffle(regions.map((r, i) => ({ r, i })).filter(x => x.r.type === 'ocean'));

  while (currentLand > targetLand && landCells.length > 0) {
    const { i } = landCells.pop()!;
    regions[i].type = 'ocean';
    currentLand--;
  }
  while (currentLand < targetLand && oceanCells.length > 0) {
    const { i } = oceanCells.pop()!;
    regions[i].type = 'plains';
    currentLand++;
  }

  // Assign terrain types to land cells
  for (const r of regions) {
    if (r.type === 'ocean') continue;
    const oceanN = countOceanNeighbors(r, regions, cols, rows);
    const rand = Math.random();

    if (oceanN >= 5 && rand < 0.15) {
      r.type = 'desert';
    } else if (rand < 0.10) {
      r.type = 'mountain';
    } else if (rand < 0.30) {
      r.type = 'forest';
    } else if (rand < 0.40 && oceanN <= 2) {
      r.type = 'desert';
    } else {
      r.type = 'plains';
    }
  }

  // Cluster mountains slightly
  for (let iter = 0; iter < 2; iter++) {
    const changes: { idx: number }[] = [];
    for (let i = 0; i < regions.length; i++) {
      if (regions[i].type === 'ocean' || regions[i].type === 'mountain') continue;
      const mountainN = getNeighbors(regions[i], regions, cols, rows).filter(n => n.type === 'mountain').length;
      if (mountainN >= 3 && Math.random() < 0.5) {
        changes.push({ idx: i });
      }
    }
    for (const c of changes) {
      regions[c.idx].type = 'mountain';
    }
  }

  return regions;
}
