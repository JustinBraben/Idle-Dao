export const MAX_LEVEL = 99;

// Smooth Melvor/RuneScape-inspired exponential XP curve tuned for satisfying early pacing
function buildXpTable(): number[] {
  const table: number[] = [0, 0]; // index 1 = 0 XP
  let points = 0;
  for (let level = 1; level < MAX_LEVEL; level++) {
    points += Math.floor(level + 220 * Math.pow(2, level / 7.1));
    table.push(Math.floor(points / 4));
  }
  return table;
}

export const XP_TABLE: number[] = buildXpTable();

export function xpForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return XP_TABLE[clamped];
}

export function levelFromXp(xp: number): number {
  const safeXp = Math.max(0, xp);
  let low = 1;
  let high = MAX_LEVEL;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (XP_TABLE[mid] <= safeXp) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return low;
}

export function getLevelProgress(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  pct: number;
  isMax: boolean;
} {
  const level = levelFromXp(xp);
  const currentLevelXp = xpForLevel(level);
  if (level >= MAX_LEVEL) {
    return {
      level: MAX_LEVEL,
      currentLevelXp,
      nextLevelXp: currentLevelXp,
      xpIntoLevel: 0,
      xpNeededForNext: 0,
      pct: 100,
      isMax: true,
    };
  }
  const nextLevelXp = xpForLevel(level + 1);
  const xpIntoLevel = Math.max(0, xp - currentLevelXp);
  const xpNeededForNext = Math.max(1, nextLevelXp - currentLevelXp);
  return {
    level,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpNeededForNext,
    pct: Math.min(100, (xpIntoLevel / xpNeededForNext) * 100),
    isMax: false,
  };
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.floor(value).toLocaleString();
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

export function formatSecondsDecimal(ms: number): string {
  return `${(ms / 1000).toFixed(2)}s`;
}
