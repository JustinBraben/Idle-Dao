import {
  GameState,
  InnerAbyssState,
  SoulForgingState,
  SoulHexTerrain,
  SoulSeaId,
  SoulSubPathId,
  SpiritChartingState,
  WillStanceId,
  WillTemperingState,
  WillTemperingTierId,
  WorldRealmId,
} from '../types/game';
import { getDivinationBonuses } from '../engine/modifiers';

// =========================================================================
// 1. IDENTICAL 0-33 EXPONENTIAL XP CURVE FOR ALL 3 SOUL FORGING SUB-PATHS
// =========================================================================
export const SOUL_SUBPATH_MAX_LEVEL = 33;

function buildSoulSubPathXpTable(): number[] {
  const table: number[] = [0]; // Level 0 = 0 XP
  let total = 0;
  for (let lv = 1; lv <= SOUL_SUBPATH_MAX_LEVEL; lv++) {
    // Smooth identical exponential curve:
    // Lv 1: ~90, Lv 11: ~11,800, Lv 22: ~158,000, Lv 33: ~1,950,000
    const step = Math.round(72 * Math.pow(1.245, lv - 1) + lv * 18);
    total += step;
    table.push(total);
  }
  return table;
}

export const SOUL_SUBPATH_XP_TABLE: number[] = buildSoulSubPathXpTable();

export function soulSubPathXpForLevel(level: number): number {
  const clamped = Math.max(0, Math.min(SOUL_SUBPATH_MAX_LEVEL, Math.floor(level)));
  return SOUL_SUBPATH_XP_TABLE[clamped];
}

export function getSoulSubPathCap(worldRealm: WorldRealmId): number {
  if (worldRealm === 'divine') return 33;
  if (worldRealm === 'immortal') return 22;
  return 11;
}

export function getSoulTotalCap(worldRealm: WorldRealmId): number {
  return getSoulSubPathCap(worldRealm) * 3;
}

export function getSoulSubPathLevel(xp: number, worldRealm: WorldRealmId): number {
  const cap = getSoulSubPathCap(worldRealm);
  const safeXp = Math.max(0, xp);
  let lv = 0;
  for (let i = 1; i <= cap; i++) {
    if (safeXp >= SOUL_SUBPATH_XP_TABLE[i]) {
      lv = i;
    } else {
      break;
    }
  }
  return lv;
}

export function getSoulSubPathProgress(xp: number, worldRealm: WorldRealmId) {
  const cap = getSoulSubPathCap(worldRealm);
  const level = getSoulSubPathLevel(xp, worldRealm);
  const isMax = level >= SOUL_SUBPATH_MAX_LEVEL;
  const isRealmCapped = !isMax && level >= cap;
  const currentLevelXp = SOUL_SUBPATH_XP_TABLE[level];
  const nextLevelXp = level < SOUL_SUBPATH_MAX_LEVEL ? SOUL_SUBPATH_XP_TABLE[level + 1] : currentLevelXp;
  const xpIntoLevel = Math.max(0, xp - currentLevelXp);
  const xpNeededForNext = Math.max(1, nextLevelXp - currentLevelXp);
  const pct = isMax || isRealmCapped ? 100 : Math.min(100, (xpIntoLevel / xpNeededForNext) * 100);
  return {
    level,
    cap,
    isMax,
    isRealmCapped,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpNeededForNext,
    pct,
  };
}

export function getTotalSoulForgingLevel(state: GameState): number {
  const sf = state.soulForging;
  if (!sf) return 0;
  const a = getSoulSubPathLevel(sf.innerAbyss.xp, state.worldRealm);
  const b = getSoulSubPathLevel(sf.spiritCharting.xp, state.worldRealm);
  const c = getSoulSubPathLevel(sf.willTempering.xp, state.worldRealm);
  return Math.min(99, a + b + c);
}

export const SOUL_SUBPATH_META: Record<
  SoulSubPathId,
  {
    id: SoulSubPathId;
    name: string;
    subtitle: string;
    accentColor: string;
    description: string;
  }
> = {
  innerAbyss: {
    id: 'innerAbyss',
    name: 'Inner Abyss',
    subtitle: 'Risk-Reward Mind Dungeon',
    accentColor: '#f472b6',
    description:
      'Delve through 33 layers of your subconscious to bank escalating XP & Soul Shards while managing Mental Instability and Heart Demons.',
  },
  spiritCharting: {
    id: 'spiritCharting',
    name: 'Spirit Charting',
    subtitle: 'Soul Sea Hex Exploration',
    accentColor: '#38bdf8',
    description:
      'Chart fog-shrouded spiritual oceans across hex grids to uncover Dao Steles, Sea Beacons, Sunken Echoes, and repeatable Soul Lotuses.',
  },
  willTempering: {
    id: 'willTempering',
    name: 'Will Tempering',
    subtitle: 'Focus-Balance Minigame',
    accentColor: '#c084fc',
    description:
      'Balance Mental Pressure inside the Sweet Spot using Exert, Calm, and Center stances for up to 3.5x XP and condensed Will Crystals.',
  },
};

// =========================================================================
// 2. PATH 1: INNER ABYSS (33 LAYERS, 3 TIERS, 3 BOSSES, HAZARDS)
// =========================================================================
export interface InnerAbyssTierDef {
  tier: 1 | 2 | 3;
  name: string;
  worldRealm: WorldRealmId;
  startLayer: 1 | 12 | 23;
  endLayer: 11 | 22 | 33;
  bossLayer: 11 | 22 | 33;
  bossName: string;
  bossTitle: string;
  bossPowerReq: number;
  baseLayerMs: number;
  baseXpPerLayer: number;
  baseShardsPerLayer: number;
  instabilityPerLayer: number;
  flavor: string;
  color: string;
}

export const INNER_ABYSS_TIERS: InnerAbyssTierDef[] = [
  {
    tier: 1,
    name: 'Shallow Mind',
    worldRealm: 'mortal',
    startLayer: 1,
    endLayer: 11,
    bossLayer: 11,
    bossName: 'Obsession Demon',
    bossTitle: 'Layer 11 Mind Guardian',
    bossPowerReq: 26,
    baseLayerMs: 2600,
    baseXpPerLayer: 32,
    baseShardsPerLayer: 1,
    instabilityPerLayer: 5.5,
    flavor: 'Surface memories and stray attachments. Low instability scaling.',
    color: '#34d399',
  },
  {
    tier: 2,
    name: 'Deep Subconscious',
    worldRealm: 'immortal',
    startLayer: 12,
    endLayer: 22,
    bossLayer: 22,
    bossName: 'Karma Demon',
    bossTitle: 'Layer 22 Subconscious Sovereign',
    bossPowerReq: 92,
    baseLayerMs: 3100,
    baseXpPerLayer: 240,
    baseShardsPerLayer: 3,
    instabilityPerLayer: 7.5,
    flavor: 'Faster instability & mental hazards like Illusion Fog (countered by Divination).',
    color: '#f5c85c',
  },
  {
    tier: 3,
    name: 'Primordial Void',
    worldRealm: 'divine',
    startLayer: 23,
    endLayer: 33,
    bossLayer: 33,
    bossName: 'True Heart Demon',
    bossTitle: 'Layer 33 Apex Reflection',
    bossPowerReq: 195,
    baseLayerMs: 3500,
    baseXpPerLayer: 1650,
    baseShardsPerLayer: 7,
    instabilityPerLayer: 9.5,
    flavor: 'High-stakes void layers with mini-debuffs and massive Soul Shard yields.',
    color: '#c084fc',
  },
];

export interface InnerAbyssHazardDef {
  id: string;
  name: string;
  minTier: 2 | 3;
  description: string;
  hidesInstability?: boolean;
  extraInstability?: number;
  speedPenaltyPct?: number;
  xpPenaltyPct?: number;
}

export const INNER_ABYSS_HAZARDS: Record<string, InnerAbyssHazardDef> = {
  illusion_fog: {
    id: 'illusion_fog',
    name: 'Illusion Fog',
    minTier: 2,
    description: 'Obscures your exact Mental Instability % unless countered by Divination attunement.',
    hidesInstability: true,
  },
  echoing_doubt: {
    id: 'echoing_doubt',
    name: 'Echoing Doubt',
    minTier: 2,
    description: 'Lingering doubts add +3% extra Instability per layer.',
    extraInstability: 3,
  },
  void_drain: {
    id: 'void_drain',
    name: 'Void Drain',
    minTier: 3,
    description: 'Primordial pressure slows delve tempo by 12%.',
    speedPenaltyPct: 12,
  },
  fractured_sense: {
    id: 'fractured_sense',
    name: 'Fractured Sense',
    minTier: 3,
    description: 'Adds +4% Instability per layer while obscuring instability without Divination.',
    hidesInstability: true,
    extraInstability: 4,
  },
  abyssal_whisper: {
    id: 'abyssal_whisper',
    name: 'Abyssal Whisper',
    minTier: 3,
    description: 'Drains focus (-10% layer XP), countered by higher Mental Resistance.',
    xpPenaltyPct: 10,
  },
};

export const INNER_ABYSS_RECOVERY_MS = 6000;

export function getInnerAbyssTierForLayer(layer: number): InnerAbyssTierDef {
  if (layer >= 23) return INNER_ABYSS_TIERS[2];
  if (layer >= 12) return INNER_ABYSS_TIERS[1];
  return INNER_ABYSS_TIERS[0];
}

export function getInnerAbyssDepthMultiplier(layersClearedInRun: number): number {
  return Math.round((1 + Math.max(0, layersClearedInRun - 1) * 0.14) * 100) / 100;
}

export function isDivinationCounteringFog(state: GameState): boolean {
  const totalRanks = Object.values(state.divinationRanks ?? {}).reduce((s, v) => s + v, 0);
  if (totalRanks >= 3) return true;
  const div = getDivinationBonuses(state);
  return div.pathEssencePct > 0 || div.breakthroughPct > 0;
}

export function computeInnerAbyssBossWinChance(
  state: GameState,
  bossLayer: 11 | 22 | 33,
  mentalResistance: number
): number {
  const tier = getInnerAbyssTierForLayer(bossLayer);
  const abyssLv = getSoulSubPathLevel(state.soulForging.innerAbyss.xp, state.worldRealm);
  const totalSoulLv = getTotalSoulForgingLevel(state);
  const playerPower = abyssLv * 2.4 + totalSoulLv * 0.45 + mentalResistance * 0.55;
  const ratio = playerPower / Math.max(1, tier.bossPowerReq);
  return Math.round(Math.max(12, Math.min(98, ratio * 65)));
}

// =========================================================================
// 3. PATH 2: SPIRIT CHARTING (3 HEX-GRID SOUL SEAS, POIS, BFS WAYPOINTS)
// =========================================================================
export interface DaoStelePassiveDef {
  id: string;
  name: string;
  seaId: SoulSeaId;
  burstXp: number;
  summary: string;
  bonus: {
    soulXpPct?: number;
    mentalResistance?: number;
    accuracyMultPct?: number;
    critChance?: number;
    surveySpeedPct?: number;
  };
}

export interface SoulHexTileDef {
  key: string;
  q: number;
  r: number;
  terrain: SoulHexTerrain;
  surveyMs: number;
  baseXp: number;
  steleId?: string;
  label: string;
  blockerKind?: 'talisman' | 'omen';
}

export interface SoulSeaDef {
  id: SoulSeaId;
  tier: 1 | 2 | 3;
  name: string;
  worldRealm: WorldRealmId;
  minChartingLevel: number;
  radius: number;
  accentColor: string;
  description: string;
  lotusHarvestMs: number;
  lotusXp: number;
  lotusItemId: string;
  completionBonusText: string;
  completionBonus: {
    soulXpPct?: number;
    surveySpeedPct?: number;
    mentalResistance?: number;
    critChance?: number;
  };
  tiles: SoulHexTileDef[];
  tileMap: Record<string, SoulHexTileDef>;
}

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function parseHexKey(key: string): { q: number; r: number } {
  const [q, r] = key.split(',').map(Number);
  return { q: q || 0, r: r || 0 };
}

const HEX_DIRS: readonly [number, number][] = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export function getHexNeighbors(q: number, r: number): { q: number; r: number; key: string }[] {
  return HEX_DIRS.map(([dq, dr]) => ({
    q: q + dq,
    r: r + dr,
    key: hexKey(q + dq, r + dr),
  }));
}

export function getHexDistance(aq: number, ar: number, bq: number, br: number): number {
  const dq = aq - bq;
  const dr = ar - br;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

export const DAO_STELES: Record<string, DaoStelePassiveDef> = {
  stele_tranquil_mirror: {
    id: 'stele_tranquil_mirror',
    name: 'Stele of the Tranquil Mirror',
    seaId: 'tranquil_shallows',
    burstXp: 240,
    summary: '+6 Mental Resistance & +4% Soul Forging XP',
    bonus: { mentalResistance: 6, soulXpPct: 4 },
  },
  stele_still_tide: {
    id: 'stele_still_tide',
    name: 'Stele of Still Tides',
    seaId: 'tranquil_shallows',
    burstXp: 280,
    summary: '+3% Global Accuracy & -5% Survey Time',
    bonus: { accuracyMultPct: 3, surveySpeedPct: 5 },
  },
  stele_shattered_compass: {
    id: 'stele_shattered_compass',
    name: 'Stele of the Shattered Compass',
    seaId: 'shattered_tides',
    burstXp: 1850,
    summary: '+10 Mental Resistance & -6% Survey Time',
    bonus: { mentalResistance: 10, surveySpeedPct: 6 },
  },
  stele_karma_reef: {
    id: 'stele_karma_reef',
    name: 'Stele of Severed Karma',
    seaId: 'shattered_tides',
    burstXp: 2200,
    summary: '+2% Crit Chance & +6% Soul Forging XP',
    bonus: { critChance: 2, soulXpPct: 6 },
  },
  stele_astral_horizon: {
    id: 'stele_astral_horizon',
    name: 'Stele of the Astral Horizon',
    seaId: 'shattered_tides',
    burstXp: 2600,
    summary: '+5% Global Accuracy & +8 Mental Resistance',
    bonus: { accuracyMultPct: 5, mentalResistance: 8 },
  },
  stele_primordial_eye: {
    id: 'stele_primordial_eye',
    name: 'Stele of the Primordial Eye',
    seaId: 'boundless_dao_sea',
    burstXp: 14500,
    summary: '+16 Mental Resistance & +8% Global Accuracy',
    bonus: { mentalResistance: 16, accuracyMultPct: 8 },
  },
  stele_void_anchor: {
    id: 'stele_void_anchor',
    name: 'Stele of the Void Anchor',
    seaId: 'boundless_dao_sea',
    burstXp: 17500,
    summary: '+3% Crit Chance & +8% Soul Forging XP',
    bonus: { critChance: 3, soulXpPct: 8 },
  },
  stele_endless_sea: {
    id: 'stele_endless_sea',
    name: 'Stele of the Endless Dao Sea',
    seaId: 'boundless_dao_sea',
    burstXp: 22000,
    summary: '+20 Mental Resistance & -8% Survey Time',
    bonus: { mentalResistance: 20, surveySpeedPct: 8 },
  },
};

function buildSeaGrid(
  radius: number,
  baseSurveyMs: number,
  baseXp: number,
  specials: Record<
    string,
    {
      terrain: SoulHexTerrain;
      label: string;
      surveyMult?: number;
      xpMult?: number;
      steleId?: string;
      blockerKind?: 'talisman' | 'omen';
    }
  >
): { tiles: SoulHexTileDef[]; tileMap: Record<string, SoulHexTileDef> } {
  const tiles: SoulHexTileDef[] = [];
  const tileMap: Record<string, SoulHexTileDef> = {};

  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      const key = hexKey(q, r);
      const dist = getHexDistance(0, 0, q, r);
      const spec = specials[key];
      let tile: SoulHexTileDef;
      if (q === 0 && r === 0) {
        tile = {
          key,
          q,
          r,
          terrain: 'origin',
          surveyMs: 0,
          baseXp: 0,
          label: 'Soul Anchor',
        };
      } else if (spec) {
        tile = {
          key,
          q,
          r,
          terrain: spec.terrain,
          surveyMs: Math.round(baseSurveyMs * (spec.surveyMult ?? 1)),
          baseXp: Math.round(baseXp * (spec.xpMult ?? 1)),
          steleId: spec.steleId,
          label: spec.label,
          blockerKind: spec.blockerKind,
        };
      } else {
        const distMult = 1 + (dist - 1) * 0.14;
        tile = {
          key,
          q,
          r,
          terrain: 'water',
          surveyMs: Math.round(baseSurveyMs * distMult),
          baseXp: Math.round(baseXp * (1 + (dist - 1) * 0.18)),
          label: dist <= 2 ? 'Calm Soul Waters' : 'Deep Soul Waters',
        };
      }
      tiles.push(tile);
      tileMap[key] = tile;
    }
  }
  return { tiles, tileMap };
}

const TRANQUIL_GRID = buildSeaGrid(3, 2400, 38, {
  '1,-2': { terrain: 'soul_lotus', label: 'Azure Soul Lotus', surveyMult: 1.2, xpMult: 1.6 },
  '-2,2': { terrain: 'soul_lotus', label: 'Dewdrop Soul Lotus', surveyMult: 1.3, xpMult: 1.8 },
  '2,-1': { terrain: 'sea_beacon', label: 'Shallows Sea Beacon', surveyMult: 1.25, xpMult: 1.7 },
  '-1,-2': { terrain: 'sunken_echo', label: 'Sunken Memory Echo', surveyMult: 1.35, xpMult: 1.9 },
  '0,3': { terrain: 'sunken_echo', label: 'Ancient Bell Echo', surveyMult: 1.4, xpMult: 2.0 },
  '3,-2': {
    terrain: 'dao_stele',
    label: 'Stele of the Tranquil Mirror',
    surveyMult: 1.6,
    xpMult: 2.5,
    steleId: 'stele_tranquil_mirror',
  },
  '-3,1': {
    terrain: 'dao_stele',
    label: 'Stele of Still Tides',
    surveyMult: 1.6,
    xpMult: 2.5,
    steleId: 'stele_still_tide',
  },
});

const SHATTERED_GRID = buildSeaGrid(4, 3400, 260, {
  // Mental Reefs & Fog Banks (chokepoints requiring Talisman or Divination Omen)
  '1,0': { terrain: 'reef', label: 'Mental Reef', surveyMult: 1.4, xpMult: 1.5, blockerKind: 'talisman' },
  '-1,1': { terrain: 'fog_bank', label: 'Illusion Fog Bank', surveyMult: 1.4, xpMult: 1.5, blockerKind: 'omen' },
  '2,-2': { terrain: 'reef', label: 'Jagged Mind Reef', surveyMult: 1.5, xpMult: 1.6, blockerKind: 'talisman' },
  '-2,0': { terrain: 'fog_bank', label: 'Karma Fog Bank', surveyMult: 1.5, xpMult: 1.6, blockerKind: 'omen' },
  '0,2': { terrain: 'reef', label: 'Sunken Thought Reef', surveyMult: 1.5, xpMult: 1.6, blockerKind: 'talisman' },
  '2,1': { terrain: 'fog_bank', label: 'Mist Veil Bank', surveyMult: 1.5, xpMult: 1.6, blockerKind: 'omen' },
  '-1,-2': { terrain: 'reef', label: 'Obsidian Mind Reef', surveyMult: 1.5, xpMult: 1.6, blockerKind: 'talisman' },
  // POIs
  '0,-2': { terrain: 'soul_lotus', label: 'Silver Tide Lotus', surveyMult: 1.25, xpMult: 1.7 },
  '3,-1': { terrain: 'soul_lotus', label: 'Golden Mist Lotus', surveyMult: 1.35, xpMult: 1.9 },
  '-3,3': { terrain: 'soul_lotus', label: 'Immortal Spirit Lotus', surveyMult: 1.4, xpMult: 2.0 },
  '-2,-1': { terrain: 'sea_beacon', label: 'Northern Tide Beacon', surveyMult: 1.3, xpMult: 1.8 },
  '1,2': { terrain: 'sea_beacon', label: 'Southern Tide Beacon', surveyMult: 1.3, xpMult: 1.8 },
  '3,-3': { terrain: 'sunken_echo', label: 'Shattered Scripture Echo', surveyMult: 1.45, xpMult: 2.1 },
  '-3,1': { terrain: 'sunken_echo', label: 'Immortal Whisper Echo', surveyMult: 1.45, xpMult: 2.1 },
  '1,3': { terrain: 'sunken_echo', label: 'Astral Tide Echo', surveyMult: 1.45, xpMult: 2.1 },
  '4,-2': {
    terrain: 'dao_stele',
    label: 'Stele of the Shattered Compass',
    surveyMult: 1.8,
    xpMult: 2.8,
    steleId: 'stele_shattered_compass',
  },
  '-4,2': {
    terrain: 'dao_stele',
    label: 'Stele of Severed Karma',
    surveyMult: 1.8,
    xpMult: 2.8,
    steleId: 'stele_karma_reef',
  },
  '0,-4': {
    terrain: 'dao_stele',
    label: 'Stele of the Astral Horizon',
    surveyMult: 1.9,
    xpMult: 3.0,
    steleId: 'stele_astral_horizon',
  },
});

const BOUNDLESS_GRID = buildSeaGrid(5, 4400, 1850, {
  // Chaos Maelstroms (long timers guarding top-tier passives) + Reefs/Fog Banks
  '2,-1': { terrain: 'reef', label: 'Void-Glass Reef', surveyMult: 1.4, xpMult: 1.6, blockerKind: 'talisman' },
  '-2,1': { terrain: 'fog_bank', label: 'Primordial Mist Bank', surveyMult: 1.4, xpMult: 1.6, blockerKind: 'omen' },
  '0,3': { terrain: 'reef', label: 'Star-Bone Reef', surveyMult: 1.5, xpMult: 1.7, blockerKind: 'talisman' },
  '0,-3': { terrain: 'fog_bank', label: 'Nebula Fog Bank', surveyMult: 1.5, xpMult: 1.7, blockerKind: 'omen' },
  '4,-3': { terrain: 'maelstrom', label: 'Chaos Maelstrom', surveyMult: 2.6, xpMult: 3.2 },
  '-4,3': { terrain: 'maelstrom', label: 'Abyssal Maelstrom', surveyMult: 2.6, xpMult: 3.2 },
  '1,4': { terrain: 'maelstrom', label: 'Genesis Maelstrom', surveyMult: 2.8, xpMult: 3.5 },
  '-1,-4': { terrain: 'maelstrom', label: 'Star-Vortex Maelstrom', surveyMult: 2.6, xpMult: 3.2 },
  // POIs
  '1,-2': { terrain: 'soul_lotus', label: 'Starlight Soul Lotus', surveyMult: 1.3, xpMult: 1.8 },
  '-3,2': { terrain: 'soul_lotus', label: 'Divine Nirvana Lotus', surveyMult: 1.35, xpMult: 1.9 },
  '3,1': { terrain: 'soul_lotus', label: 'Chaos-Bloom Lotus', surveyMult: 1.4, xpMult: 2.0 },
  '-2,-2': { terrain: 'soul_lotus', label: 'Primordial Jade Lotus', surveyMult: 1.4, xpMult: 2.0 },
  '2,-3': { terrain: 'sea_beacon', label: 'East Astral Beacon', surveyMult: 1.3, xpMult: 1.9 },
  '-2,3': { terrain: 'sea_beacon', label: 'West Astral Beacon', surveyMult: 1.3, xpMult: 1.9 },
  '4,-1': { terrain: 'sunken_echo', label: 'Creation Echo', surveyMult: 1.5, xpMult: 2.2 },
  '-4,1': { terrain: 'sunken_echo', label: 'God-King Echo', surveyMult: 1.5, xpMult: 2.2 },
  '2,3': { terrain: 'sunken_echo', label: 'Star-Sea Echo', surveyMult: 1.5, xpMult: 2.2 },
  '-3,-1': { terrain: 'sunken_echo', label: 'Void-Memory Echo', surveyMult: 1.5, xpMult: 2.2 },
  '5,-3': {
    terrain: 'dao_stele',
    label: 'Stele of the Primordial Eye',
    surveyMult: 2.0,
    xpMult: 3.2,
    steleId: 'stele_primordial_eye',
  },
  '-5,3': {
    terrain: 'dao_stele',
    label: 'Stele of the Void Anchor',
    surveyMult: 2.0,
    xpMult: 3.2,
    steleId: 'stele_void_anchor',
  },
  '1,5': {
    terrain: 'dao_stele',
    label: 'Stele of the Endless Dao Sea',
    surveyMult: 2.2,
    xpMult: 3.6,
    steleId: 'stele_endless_sea',
  },
});

export const SOUL_SEAS: Record<SoulSeaId, SoulSeaDef> = {
  tranquil_shallows: {
    id: 'tranquil_shallows',
    tier: 1,
    name: 'Tranquil Shallows',
    worldRealm: 'mortal',
    minChartingLevel: 0,
    radius: 3,
    accentColor: '#38bdf8',
    description: 'Calm, open waters of your newly awakened Sea of Consciousness.',
    lotusHarvestMs: 2800,
    lotusXp: 44,
    lotusItemId: 'mat_soul_lotus_petal',
    completionBonusText: '+10% Soul Forging XP & -8% Survey Time',
    completionBonus: { soulXpPct: 10, surveySpeedPct: 8 },
    ...TRANQUIL_GRID,
  },
  shattered_tides: {
    id: 'shattered_tides',
    tier: 2,
    name: 'Shattered Tides',
    worldRealm: 'immortal',
    minChartingLevel: 11,
    radius: 4,
    accentColor: '#f5c85c',
    description: 'Turbulent immortal currents lined with Mental Reefs and Fog Banks.',
    lotusHarvestMs: 3200,
    lotusXp: 310,
    lotusItemId: 'mat_soul_lotus_petal',
    completionBonusText: '+12% Soul Forging XP & +10 Mental Resistance',
    completionBonus: { soulXpPct: 12, mentalResistance: 10 },
    ...SHATTERED_GRID,
  },
  boundless_dao_sea: {
    id: 'boundless_dao_sea',
    tier: 3,
    name: 'Boundless Dao Sea',
    worldRealm: 'divine',
    minChartingLevel: 22,
    radius: 5,
    accentColor: '#c084fc',
    description: 'Vast cosmic ocean churned by Chaos Maelstroms hiding apex Dao Steles.',
    lotusHarvestMs: 3600,
    lotusXp: 2150,
    lotusItemId: 'mat_soul_lotus_petal',
    completionBonusText: '+15% Soul Forging XP, +15 Mental Resistance & +4% Crit Chance',
    completionBonus: { soulXpPct: 15, mentalResistance: 15, critChance: 4 },
    ...BOUNDLESS_GRID,
  },
};

export const SOUL_SEA_ORDER: SoulSeaId[] = [
  'tranquil_shallows',
  'shattered_tides',
  'boundless_dao_sea',
];

export const REEF_TALISMAN_IDS = [
  'talisman_iron_aegis',
  'talisman_sword_qi',
  'talisman_swift_wind',
  'talisman_tribulation_ward',
  'talisman_thunderbolt',
  'talisman_void_ward',
];

export const FOG_OMEN_IDS = [
  'bt_omen_star_scroll',
  'bt_omen_celestial_chart',
  'bt_omen_destiny_compass',
  'talisman_gathering_luck',
  'talisman_tribulation_ward',
];

export function findBlockerItemInInventory(
  inventory: Record<string, number>,
  blockerKind: 'talisman' | 'omen'
): string | null {
  const candidates = blockerKind === 'talisman' ? REEF_TALISMAN_IDS : FOG_OMEN_IDS;
  for (const id of candidates) {
    if ((inventory[id] ?? 0) > 0) return id;
  }
  return null;
}

export function getDivineSenseSightRadius(state: GameState): number {
  const chartLv = getSoulSubPathLevel(state.soulForging.spiritCharting.xp, state.worldRealm);
  const totalDivRanks = Object.values(state.divinationRanks ?? {}).reduce((s, v) => s + v, 0);
  if (chartLv >= 18 || totalDivRanks >= 10) return 3;
  if (chartLv >= 6 || totalDivRanks >= 3) return 2;
  return 1;
}

/**
 * BFS shortest path of uncleared hexes from ANY cleared tile to targetKey.
 * Returns ordered list of fogged tile keys ending with targetKey (empty if unreachable).
 */
export function findShortestHexPath(
  sea: SoulSeaDef,
  clearedSet: Set<string>,
  targetKey: string,
  allowBlockers: boolean
): string[] {
  if (!sea.tileMap[targetKey] || clearedSet.has(targetKey)) return [];
  const targetTile = sea.tileMap[targetKey];
  if (targetTile.blockerKind && !allowBlockers) return [];

  const parent: Record<string, string | null> = {};
  const queue: string[] = [];
  const visited = new Set<string>(clearedSet);

  // Seed with all adjacent uncleared neighbors of cleared tiles
  for (const cKey of clearedSet) {
    const { q, r } = parseHexKey(cKey);
    for (const nb of getHexNeighbors(q, r)) {
      if (visited.has(nb.key)) continue;
      const tile = sea.tileMap[nb.key];
      if (!tile) continue;
      if (tile.blockerKind && !allowBlockers) continue;
      visited.add(nb.key);
      parent[nb.key] = null;
      queue.push(nb.key);
    }
  }

  let found = false;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === targetKey) {
      found = true;
      break;
    }
    const { q, r } = parseHexKey(cur);
    for (const nb of getHexNeighbors(q, r)) {
      if (visited.has(nb.key)) continue;
      const tile = sea.tileMap[nb.key];
      if (!tile) continue;
      if (tile.blockerKind && !allowBlockers) continue;
      visited.add(nb.key);
      parent[nb.key] = cur;
      queue.push(nb.key);
    }
  }

  if (!found) return [];
  const path: string[] = [];
  let walk: string | null = targetKey;
  while (walk !== null) {
    path.push(walk);
    walk = parent[walk] ?? null;
  }
  path.reverse();
  return path;
}

// =========================================================================
// 4. PATH 3: WILL TEMPERING (0-100 PRESSURE, 3 STANCES, 3 TIERS)
// =========================================================================
export interface WillTemperingTierDef {
  id: WillTemperingTierId;
  tier: 1 | 2 | 3;
  name: string;
  worldRealm: WorldRealmId;
  minLevel: number;
  sweetMin: number;
  sweetMax: number;
  sweetSpotMult: number;
  maxResonanceMult: number; // Tier 3 scales up to 3.5x!
  exertRatePerSec: number;
  calmRatePerSec: number;
  centerDriftPerSec: number;
  baseXpPerTick: number;
  tickMs: number;
  spikeChancePerTick: number; // Tier 2+ Impurity Spikes
  spikeMin: number;
  spikeMax: number;
  condenseChancePerSweetTick: number;
  color: string;
  mechanicSummary: string;
}

export const WILL_TEMPERING_TIERS: Record<WillTemperingTierId, WillTemperingTierDef> = {
  mortal_will: {
    id: 'mortal_will',
    tier: 1,
    name: 'Mortal Will',
    worldRealm: 'mortal',
    minLevel: 0,
    sweetMin: 50,
    sweetMax: 80,
    sweetSpotMult: 2.5,
    maxResonanceMult: 2.5,
    exertRatePerSec: 11,
    calmRatePerSec: 10,
    centerDriftPerSec: 2.8,
    baseXpPerTick: 14,
    tickMs: 1000,
    spikeChancePerTick: 0,
    spikeMin: 0,
    spikeMax: 0,
    condenseChancePerSweetTick: 0.14,
    color: '#34d399',
    mechanicSummary: 'Wide Sweet Spot (50-80) • Slow, predictable needle movement',
  },
  unshakeable_will: {
    id: 'unshakeable_will',
    tier: 2,
    name: 'Unshakeable Will',
    worldRealm: 'immortal',
    minLevel: 11,
    sweetMin: 60,
    sweetMax: 80,
    sweetSpotMult: 2.8,
    maxResonanceMult: 2.8,
    exertRatePerSec: 17,
    calmRatePerSec: 15,
    centerDriftPerSec: 3.6,
    baseXpPerTick: 96,
    tickMs: 1000,
    spikeChancePerTick: 0.16,
    spikeMin: 7,
    spikeMax: 13,
    condenseChancePerSweetTick: 0.2,
    color: '#f5c85c',
    mechanicSummary: 'Medium Sweet Spot (60-80) • Faster needle + occasional Impurity Spikes',
  },
  heaven_defying_will: {
    id: 'heaven_defying_will',
    tier: 3,
    name: 'Heaven-Defying Will',
    worldRealm: 'divine',
    minLevel: 22,
    sweetMin: 68,
    sweetMax: 82,
    sweetSpotMult: 3.0,
    maxResonanceMult: 3.5,
    exertRatePerSec: 23,
    calmRatePerSec: 20,
    centerDriftPerSec: 4.4,
    baseXpPerTick: 640,
    tickMs: 1000,
    spikeChancePerTick: 0.22,
    spikeMin: 9,
    spikeMax: 16,
    condenseChancePerSweetTick: 0.26,
    color: '#c084fc',
    mechanicSummary: 'Narrow Sweet Spot (68-82) • High velocity + Resonance Streak up to 3.5x XP',
  },
};

export const WILL_TIER_ORDER: WillTemperingTierId[] = [
  'mortal_will',
  'unshakeable_will',
  'heaven_defying_will',
];

export const WILL_STANCE_META: Record<
  WillStanceId,
  {
    id: WillStanceId;
    name: string;
    subtitle: string;
    xpFactor: number;
    color: string;
  }
> = {
  exert: {
    id: 'exert',
    name: 'Exert',
    subtitle: 'Pushes Pressure up rapidly • High base XP',
    xpFactor: 1.35,
    color: '#fb7185',
  },
  center: {
    id: 'center',
    name: 'Center',
    subtitle: 'Safe AFK balance • Minimal needle drift, steady XP',
    xpFactor: 0.9,
    color: '#34d399',
  },
  calm: {
    id: 'calm',
    name: 'Calm',
    subtitle: 'Cools Pressure down quickly • Low base XP',
    xpFactor: 0.55,
    color: '#38bdf8',
  },
};

// =========================================================================
// 5. DEFAULT INITIAL STATE & GLOBAL SOUL FORGING PASSIVE AGGREGATION
// =========================================================================
export function createInitialSoulForgingState(): SoulForgingState {
  const innerAbyss: InnerAbyssState = {
    xp: 0,
    currentLayer: 0,
    startingCheckpoint: 1,
    unlockedCheckpoints: [1],
    bossesDefeated: [],
    unbankedXp: 0,
    unbankedShards: 0,
    instabilityPct: 0,
    activeHazard: null,
    recoveryRemainingMs: 0,
    extractMode: 'layer',
    targetLayer: 8,
    maxInstabilityPct: 35,
    autoRestart: true,
    autoChallengeBoss: false,
    highestLayerCleared: 0,
    totalExtractions: 0,
    totalDeviations: 0,
    lastRunSummary: null,
  };

  const spiritCharting: SpiritChartingState = {
    xp: 0,
    activeSeaId: 'tranquil_shallows',
    clearedTilesBySea: {
      tranquil_shallows: ['0,0'],
      shattered_tides: ['0,0'],
      boundless_dao_sea: ['0,0'],
    },
    claimedSteles: [],
    completedSeas: [],
    autoSurvey: true,
    autoUseBlockers: false,
    waypointQueue: [],
    harvestingTileKey: null,
    harvestingSeaId: null,
    totalTilesSurveyed: 0,
    totalNodeHarvests: 0,
  };

  const willTempering: WillTemperingState = {
    xp: 0,
    activeTier: 'mortal_will',
    stance: 'center',
    pressure: 55,
    resonanceStreak: 0,
    overheatFlashMs: 0,
    lastSpikeMs: 0,
    totalSweetSpotTicks: 0,
    totalOverheats: 0,
    totalMaterialsCondensed: 0,
  };

  return { innerAbyss, spiritCharting, willTempering };
}

export interface SoulForgingGlobalBonuses {
  totalLevel: number;
  innerAbyssLevel: number;
  spiritChartingLevel: number;
  willTemperingLevel: number;
  accuracyMultPct: number;
  critChance: number;
  mentalResistance: number;
  soulXpPct: number;
  surveySpeedPct: number;
}

export function getSoulForgingGlobalBonuses(state: GameState): SoulForgingGlobalBonuses {
  const sf = state.soulForging;
  if (!sf) {
    return {
      totalLevel: 0,
      innerAbyssLevel: 0,
      spiritChartingLevel: 0,
      willTemperingLevel: 0,
      accuracyMultPct: 0,
      critChance: 0,
      mentalResistance: 0,
      soulXpPct: 0,
      surveySpeedPct: 0,
    };
  }

  const innerAbyssLevel = getSoulSubPathLevel(sf.innerAbyss.xp, state.worldRealm);
  const spiritChartingLevel = getSoulSubPathLevel(sf.spiritCharting.xp, state.worldRealm);
  const willTemperingLevel = getSoulSubPathLevel(sf.willTempering.xp, state.worldRealm);
  const totalLevel = Math.min(99, innerAbyssLevel + spiritChartingLevel + willTemperingLevel);

  // Per-level baseline rewards (zero bottlenecks!)
  let accuracyMultPct = Math.round(totalLevel * 1.2 * 10) / 10;
  let critChance = Math.round(totalLevel * 0.3 * 10) / 10;
  let mentalResistance = totalLevel * 2 + sf.innerAbyss.bossesDefeated.length * 15;
  let soulXpPct = 0;
  let surveySpeedPct = 0;

  // Permanent Dao Stele passives
  for (const steleId of sf.spiritCharting.claimedSteles) {
    const stele = DAO_STELES[steleId];
    if (!stele) continue;
    accuracyMultPct += stele.bonus.accuracyMultPct ?? 0;
    critChance += stele.bonus.critChance ?? 0;
    mentalResistance += stele.bonus.mentalResistance ?? 0;
    soulXpPct += stele.bonus.soulXpPct ?? 0;
    surveySpeedPct += stele.bonus.surveySpeedPct ?? 0;
  }

  // Permanent 100% Chart Completion bonuses
  for (const seaId of sf.spiritCharting.completedSeas) {
    const sea = SOUL_SEAS[seaId];
    if (!sea) continue;
    soulXpPct += sea.completionBonus.soulXpPct ?? 0;
    surveySpeedPct += sea.completionBonus.surveySpeedPct ?? 0;
    mentalResistance += sea.completionBonus.mentalResistance ?? 0;
    critChance += sea.completionBonus.critChance ?? 0;
  }

  return {
    totalLevel,
    innerAbyssLevel,
    spiritChartingLevel,
    willTemperingLevel,
    accuracyMultPct: Math.round(accuracyMultPct * 10) / 10,
    critChance: Math.round(critChance * 10) / 10,
    mentalResistance: Math.round(mentalResistance),
    soulXpPct,
    surveySpeedPct,
  };
}
