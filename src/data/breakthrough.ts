import {
  BreakthroughLoadout,
  BreakthroughSlotId,
  GameState,
  ItemDef,
  RealmStageDef,
  WorldRealmId,
} from '../types/game';
import { ITEMS } from './items';
import { isWorldRealmUnlocked } from './realms';
import { getTotalSoulForgingLevel } from './soulForging';

export const BREAKTHROUGH_SLOT_COUNT = 8;

export interface BreakthroughSlotMeta {
  id: BreakthroughSlotId;
  label: string;
  shortLabel: string;
  sourceSkill: string;
  effectSummary: string;
  accentColor: string;
}

export const BREAKTHROUGH_SLOTS: BreakthroughSlotMeta[] = [
  {
    id: 'pill',
    label: 'Breakthrough Pill',
    shortLabel: 'Pill',
    sourceSkill: 'Alchemy',
    effectSummary: 'Flat +% Success Rate',
    accentColor: '#34d399',
  },
  {
    id: 'feast',
    label: 'Tribulation Feast',
    shortLabel: 'Feast',
    sourceSkill: 'Spirit Cooking',
    effectSummary: 'Failure Reserve Protection',
    accentColor: '#fb923c',
  },
  {
    id: 'relic',
    label: 'Lightning Relic',
    shortLabel: 'Relic',
    sourceSkill: 'Artifact Forging',
    effectSummary: 'Tribulation DR & +% Odds',
    accentColor: '#f59e0b',
  },
  {
    id: 'talisman',
    label: 'Warding Talisman',
    shortLabel: 'Talisman',
    sourceSkill: 'Talisman Inscription',
    effectSummary: 'Wave Shield (+% Odds)',
    accentColor: '#38bdf8',
  },
  {
    id: 'array',
    label: 'Tribulation Array',
    shortLabel: 'Array',
    sourceSkill: 'Array Engraving',
    effectSummary: 'Scales Pill & Relic +% Effect',
    accentColor: '#2dd4bf',
  },
  {
    id: 'puppet',
    label: 'Scapegoat Puppet',
    shortLabel: 'Puppet',
    sourceSkill: 'Puppetry',
    effectSummary: 'Wipe Save & +Insight on Fail',
    accentColor: '#a78bfa',
  },
  {
    id: 'omen',
    label: 'Auspicious Omen',
    shortLabel: 'Omen',
    sourceSkill: 'Divination',
    effectSummary: 'Reroll on Failure + Fate',
    accentColor: '#c084fc',
  },
  {
    id: 'treasure',
    label: 'Heavenly Treasure',
    shortLabel: 'Treasure',
    sourceSkill: 'Ultra-Rare Drop',
    effectSummary: '100% Minor / Huge Major Boost',
    accentColor: '#f5c85c',
  },
];

export const BREAKTHROUGH_TYPE_META: Record<BreakthroughSlotId, BreakthroughSlotMeta> =
  BREAKTHROUGH_SLOTS.reduce(
    (acc, meta) => {
      acc[meta.id] = meta;
      return acc;
    },
    {} as Record<BreakthroughSlotId, BreakthroughSlotMeta>
  );

export interface DivinationOmenOffering {
  fateShard?: string;
  itemId: string;
  worldRealm: WorldRealmId;
  levelReq: number;
  moteCost: number;
}

export const DIVINATION_OMEN_OFFERINGS: DivinationOmenOffering[] = [
  {
    itemId: 'bt_omen_hexagram',
    fateShard: 'minor_fate',
    worldRealm: 'mortal',
    levelReq: 5,
    moteCost: 15,
  },
  {
    itemId: 'bt_omen_starchart',
    worldRealm: 'immortal',
    levelReq: 45,
    moteCost: 45,
  },
  {
    itemId: 'bt_omen_destiny_compass',
    fateShard: 'celestial_fate',
    worldRealm: 'divine',
    levelReq: 75,
    moteCost: 120,
  },
];

export interface BreakthroughChamberSlotStatus {
  index: number;
  unlocked: boolean;
  unlockHint: string;
  goToShop?: boolean;
}

/**
 * Evaluates progression unlocks for all 8 generic Breakthrough Chamber slots.
 * Slot 1 starts unlocked; Slots 2–8 unlock through cultivation milestones, Sect Pavilion, and Plane Ascensions.
 */
export function getBreakthroughSlotStatuses(state: GameState): BreakthroughChamberSlotStatus[] {
  const override = state.unlockedBreakthroughSlotsOverride ?? 0;
  const totalSoulLv = getTotalSoulForgingLevel(state);
  const reachedMajor2 =
    state.paths.cultivation.stageIndex >= 14 ||
    state.paths.body.stageIndex >= 5 ||
    totalSoulLv >= 10;
  const reachedMajor3 =
    state.paths.cultivation.stageIndex >= 18 ||
    state.paths.body.stageIndex >= 9 ||
    totalSoulLv >= 20;
  const hasPedestal1 = (state.shopPurchases['shop_bt_pedestal_1'] ?? 0) >= 1;
  const inImmortal = isWorldRealmUnlocked(state.worldRealm, 'immortal');
  const reachedMajor12 =
    state.paths.cultivation.stageIndex >= 54 ||
    state.paths.body.stageIndex >= 45 ||
    totalSoulLv >= 48;
  const hasPedestal2 = (state.shopPurchases['shop_bt_pedestal_2'] ?? 0) >= 1;
  const inDivine = isWorldRealmUnlocked(state.worldRealm, 'divine');

  return [
    {
      index: 0,
      unlocked: true,
      unlockHint: 'Unlocked from the start',
    },
    {
      index: 1,
      unlocked: reachedMajor2 || override >= 2,
      unlockHint: 'Reach Foundation Establishment (or Body/Soul Realm 2)',
    },
    {
      index: 2,
      unlocked: reachedMajor3 || override >= 3,
      unlockHint: 'Reach Core Formation (or Body/Soul Realm 3)',
    },
    {
      index: 3,
      unlocked: hasPedestal1 || override >= 4,
      unlockHint: 'Purchase Breakthrough Pedestal Charter in Sect Pavilion',
      goToShop: true,
    },
    {
      index: 4,
      unlocked: inImmortal || override >= 5,
      unlockHint: 'Unlock by ascending beyond the Mortal Realm',
    },
    {
      index: 5,
      unlocked: reachedMajor12 || override >= 6,
      unlockHint: inImmortal
        ? 'Reach Golden Immortal (or Body/Soul Realm 12)'
        : 'Unlock through higher plane cultivation',
    },
    {
      index: 6,
      unlocked: hasPedestal2 || override >= 7,
      unlockHint: inImmortal
        ? 'Purchase Celestial Tribulation Altar in Sect Pavilion'
        : 'Unlock through higher plane Sect Pavilion',
      goToShop: inImmortal,
    },
    {
      index: 7,
      unlocked: inDivine || override >= 8,
      unlockHint: inImmortal
        ? 'Unlock by ascending beyond the Immortal Realm'
        : 'Unlock at the pinnacle of ascension',
    },
  ];
}

export function getUnlockedBreakthroughSlotCount(state: GameState): number {
  return getBreakthroughSlotStatuses(state).filter((s) => s.unlocked).length;
}

export function emptyBreakthroughLoadout(): BreakthroughLoadout {
  return Array.from({ length: BREAKTHROUGH_SLOT_COUNT }, () => null);
}

export function getAllBreakthroughPrepItems(): ItemDef[] {
  return Object.values(ITEMS).filter((it) => Boolean(it.breakthroughPrep));
}

export function getBreakthroughItemsForSlot(slot: BreakthroughSlotId): ItemDef[] {
  return Object.values(ITEMS).filter((it) => it.breakthroughPrep?.slot === slot);
}

export function isBreakthroughItemValidForStage(
  item: ItemDef | undefined,
  stage: RealmStageDef
): boolean {
  if (!item?.breakthroughPrep) return false;
  if (
    item.breakthroughPrep.requiredWorldRealm &&
    item.breakthroughPrep.requiredWorldRealm !== stage.worldRealm
  ) {
    return false;
  }
  return true;
}
