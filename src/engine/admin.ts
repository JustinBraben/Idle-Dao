import { COMBAT_ARRAY_AURAS } from '../data/combatAuras';
import { ITEMS } from '../data/items';
import { QUESTS } from '../data/quests';
import {
  getPathStage,
  getPathStages,
  getPathWorldStageRange,
  WORLD_REALMS,
} from '../data/realms';
import { ALL_NON_COMBAT_AND_PATH_SKILLS, SKILL_ORDER } from '../data/skills';
import { SOUL_KEYS, soulLevelForStage, soulStageIndex } from '../data/soulForging';
import { SOUL_ITEMS } from '../data/soulGear';
import {
  DaoPathId,
  GameState,
  ItemDef,
  SkillId,
  WorldRealmId,
} from '../types/game';
import {
  getMasteryPoolCap,
  getPlayerCombatStats,
} from './modifiers';
import { getActiveQuest } from './quests';
import { MAX_LEVEL, xpForLevel } from './xp';

export function adminSetWorldRealm(
  state: GameState,
  targetRealm: WorldRealmId
): GameState {
  const targetOrder = WORLD_REALMS[targetRealm].order;
  const completedSet = new Set(state.completedQuestIds);

  // Mark prior realm quests completed when jumping forward so Chronicles & zone gates stay consistent
  for (const q of QUESTS) {
    if (WORLD_REALMS[q.worldRealm].order < targetOrder) {
      completedSet.add(q.id);
    }
  }

  const nextPaths = { ...state.paths };
  for (const p of ['cultivation', 'body', 'soul'] as DaoPathId[]) {
    const [minStage, maxStage] = getPathWorldStageRange(p, targetRealm);
    const cur = nextPaths[p].stageIndex;
    if (cur < minStage || cur > maxStage) {
      nextPaths[p] = {
        ...nextPaths[p],
        stageIndex: minStage,
        essence: 0,
        insightBonus: 0,
      };
    }
  }

  const next: GameState = {
    ...state,
    worldRealm: targetRealm,
    completedQuestIds: Array.from(completedSet),
    paths: nextPaths,
  };
  if (nextPaths.soul.stageIndex !== state.paths.soul.stageIndex) {
    return adminSetSkillLevel(next, 'soulCultivation', soulLevelForStage(nextPaths.soul.stageIndex));
  }
  const stats = getPlayerCombatStats(next);
  next.currentHp = stats.maxHp;
  return next;
}

export function adminSetPathStage(
  state: GameState,
  path: DaoPathId,
  stageIndex: number
): GameState {
  const stages = getPathStages(path);
  const clamped = Math.max(0, Math.min(stages.length - 1, Math.floor(stageIndex)));
  const stage = stages[clamped];

  let nextWorldRealm = state.worldRealm;
  if (WORLD_REALMS[stage.worldRealm].order > WORLD_REALMS[state.worldRealm].order) {
    nextWorldRealm = stage.worldRealm;
  }

  let next: GameState = {
    ...state,
    worldRealm: nextWorldRealm,
    paths: {
      ...state.paths,
      [path]: {
        ...state.paths[path],
        stageIndex: clamped,
        essence: 0,
        insightBonus: 0,
      },
    },
  };
  if (path === 'soul') {
    next = adminSetSkillLevel(next, 'soulCultivation', soulLevelForStage(clamped));
  }
  const stats = getPlayerCombatStats(next);
  next.currentHp = stats.maxHp;
  return next;
}

export function adminFillPathEssence(
  state: GameState,
  path?: Exclude<DaoPathId, 'soul'>
): GameState {
  const targets: DaoPathId[] = path ? [path] : ['cultivation', 'body'];
  const nextPaths = { ...state.paths };
  for (const p of targets) {
    const stage = getPathStage(p, nextPaths[p].stageIndex);
    nextPaths[p] = {
      ...nextPaths[p],
      essence: Math.max(nextPaths[p].essence, stage.qiRequired),
    };
  }
  return {
    ...state,
    paths: nextPaths,
  };
}

export function adminSetSkillLevel(
  state: GameState,
  skill: SkillId | 'all',
  level: number
): GameState {
  const clampedLevel = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  const targetXp = xpForLevel(clampedLevel);
  const targets: SkillId[] = skill === 'all' ? SKILL_ORDER : [skill];
  const nextSkills = { ...state.skills };
  for (const s of targets) {
    nextSkills[s] = {
      ...nextSkills[s],
      xp: targetXp,
    };
  }
  const next: GameState = {
    ...state,
    skills: nextSkills,
  };
  if (targets.includes('soulCultivation')) {
    next.paths = { ...state.paths, soul: { ...state.paths.soul, stageIndex: soulStageIndex(clampedLevel) } };
  }
  const stats = getPlayerCombatStats(next);
  next.currentHp = stats.maxHp;
  return next;
}

export function adminFillMasteryPools(state: GameState): GameState {
  const nextSkills = { ...state.skills };
  for (const s of ALL_NON_COMBAT_AND_PATH_SKILLS) {
    nextSkills[s] = {
      ...nextSkills[s],
      masteryPoolXp: getMasteryPoolCap(s),
    };
  }
  const nextBonus: Partial<Record<SkillId, number>> = {
    ...(state.stats.masteryBonusPoints ?? {}),
  };
  for (const s of SKILL_ORDER) {
    nextBonus[s] = 120; // Saint rank (120 pts) across all 22 Mastery Guilds!
  }
  return {
    ...state,
    skills: nextSkills,
    stats: {
      ...state.stats,
      masteryBonusPoints: nextBonus,
    },
  };
}

export function adminSetSkillMasteryPoints(
  state: GameState,
  skill: SkillId,
  points: number
): GameState {
  return {
    ...state,
    stats: {
      ...state.stats,
      masteryBonusPoints: {
        ...(state.stats.masteryBonusPoints ?? {}),
        [skill]: Math.max(0, Math.floor(points)),
      },
    },
  };
}

export function adminAddResources(
  state: GameState,
  spiritStones: number,
  starlightMotes: number
): GameState {
  const nextCharges = { ...(state.formationCharges ?? {}) };
  for (const aura of COMBAT_ARRAY_AURAS) {
    nextCharges[aura.id] = (nextCharges[aura.id] ?? 0) + 50;
  }
  const nextEngravings = { ...(state.arrayToolEngravings ?? {}) };
  const equippedToolId = state.loadouts[state.activeLoadoutIndex]?.equipped.arrayPlate;
  if (equippedToolId && ITEMS[equippedToolId]?.arrayToolType === 'slotted_tool') {
    const slotCount = Math.max(1, Math.min(3, ITEMS[equippedToolId].formationSlots ?? 1));
    const defaults = ['aura_blade_intent', 'aura_iron_shell', 'aura_spirit_spring'];
    const existing = nextEngravings[equippedToolId] ?? [];
    nextEngravings[equippedToolId] = Array.from({ length: slotCount }, (_, i) => {
      const cur = existing[i];
      if (cur && cur.uses > 0) return { auraId: cur.auraId, uses: cur.uses + 50 };
      return { auraId: defaults[i], uses: 50 };
    });
  }
  return {
    ...state,
    spiritStones: Math.max(0, state.spiritStones + spiritStones),
    starlightMotes: Math.max(0, state.starlightMotes + starlightMotes),
    formationCharges: nextCharges,
    arrayToolEngravings: nextEngravings,
    stats: {
      ...state.stats,
      totalSpiritStonesEarned:
        state.stats.totalSpiritStonesEarned + Math.max(0, spiritStones),
    },
  };
}

export function adminItemUnlocked(state: GameState, item: ItemDef): boolean | undefined {
  if (item.category === 'body_manual') return state.unlockedBodyManuals.includes(item.id);
  if (item.category === 'qi_manual') return state.unlockedQiManuals.includes(item.id);
  if (item.mindScripture) return state.soulForging.scriptures.includes(item.id);
  if (SOUL_KEYS.includes(item.id)) return Boolean(state.stats.itemsObtained[item.id] || state.inventory[item.id]);
  return undefined;
}

export function adminSpawnItem(
  state: GameState,
  itemId: string,
  qty: number
): GameState {
  const item = ITEMS[itemId];
  if (!item || qty <= 0) return state;
  const unlocked = adminItemUnlocked(state, item);
  if (unlocked !== undefined) {
    const next = {
      ...state,
      stats: {
        ...state.stats,
        itemsObtained: {
          ...state.stats.itemsObtained,
          [itemId]: Math.max(1, state.stats.itemsObtained[itemId] ?? 0),
        },
      },
    };
    if (!unlocked) {
      if (item.mindScripture) {
        const soul = state.soulForging;
        next.soulForging = { ...soul, scriptures: [...soul.scriptures, itemId] };
      } else if (item.category === 'body_manual') {
        next.unlockedBodyManuals = [...state.unlockedBodyManuals, itemId];
      } else if (item.category === 'qi_manual') {
        next.unlockedQiManuals = [...state.unlockedQiManuals, itemId];
      }
    }
    return next;
  }
  return {
    ...state,
    inventory: {
      ...state.inventory,
      [itemId]: (state.inventory[itemId] ?? 0) + qty,
    },
    stats: {
      ...state.stats,
      itemsObtained: {
        ...state.stats.itemsObtained,
        [itemId]: (state.stats.itemsObtained[itemId] ?? 0) + qty,
      },
    },
  };
}

export const ADMIN_SOUL_ITEM_IDS = new Set([
  ...Object.keys(SOUL_ITEMS), 'mat_soul_shard', 'mat_will_crystal', 'mat_soul_lotus_petal',
]);

export function adminGrantSoulKit(
  state: GameState,
  category: 'skill_gear' | 'material' | 'mind_scripture'
): GameState {
  let next = state;
  for (const id of ADMIN_SOUL_ITEM_IDS) {
    if (ITEMS[id].category === category) {
      next = adminSpawnItem(next, id, category === 'material' ? 50 : 1);
    }
  }
  return next;
}

const BREAKTHROUGH_KIT_BY_REALM: Record<WorldRealmId, string[]> = {
  mortal: [
    'pill_foundation',
    'bt_feast_carp_soup',
    'bt_relic_cauldron',
    'talisman_tribulation_ward',
    'bt_array_five_elements',
    'bt_puppet_ironwood_decoy',
    'bt_omen_hexagram',
    'bt_treasure_mortal_lotus',
  ],
  immortal: [
    'pill_core_condensing',
    'bt_feast_dragon_broth',
    'bt_relic_thunder_bell',
    'bt_talisman_clear_mind',
    'bt_array_nine_heavens',
    'bt_puppet_soul_automaton',
    'bt_omen_starchart',
    'bt_treasure_immortal_peach',
  ],
  divine: [
    'pill_nascent_dao',
    'bt_feast_phoenix_banquet',
    'bt_relic_chaos_pagoda',
    'bt_talisman_heaven_seal',
    'bt_array_primordial_converge',
    'bt_puppet_void_effigy',
    'bt_omen_destiny_compass',
    'bt_treasure_divine_seed',
  ],
};

export function adminGrantBreakthroughKit(
  state: GameState,
  worldRealm: WorldRealmId,
  qty = 10
): GameState {
  let next = state;
  for (const id of BREAKTHROUGH_KIT_BY_REALM[worldRealm]) {
    next = adminSpawnItem(next, id, qty);
  }
  return next;
}

const COMBAT_KIT_BY_REALM: Record<WorldRealmId, { id: string; qty: number }[]> = {
  mortal: [
    { id: 'wpn_verdant_flying_sword', qty: 1 },
    { id: 'off_iron_buckler', qty: 1 },
    { id: 'arm_black_iron_vest', qty: 1 },
    { id: 'legs_iron_greaves', qty: 1 },
    { id: 'boots_jade_cloud', qty: 1 },
    { id: 'array_sword_storm', qty: 1 },
    { id: 'puppet_jade_blade', qty: 1 },
    { id: 'combat_cons_tiger_brew', qty: 50 },
    { id: 'pill_jade_dew', qty: 50 },
    { id: 'map_bamboo_secret', qty: 1 },
    { id: 'map_blood_abyss', qty: 1 },
  ],
  immortal: [
    { id: 'wpn_shattered_saint_blade', qty: 1 },
    { id: 'wpn_starlight_edict', qty: 1 },
    { id: 'boots_starlight_step', qty: 1 },
    { id: 'array_immortal_thunder', qty: 1 },
    { id: 'puppet_starlight_sentinel', qty: 1 },
    { id: 'combat_cons_immortal_fury', qty: 50 },
    { id: 'pill_phoenix_tears', qty: 50 },
    { id: 'map_immortal_vault', qty: 1 },
    { id: 'map_star_chart', qty: 1 },
  ],
  divine: [
    { id: 'head_immortal_halo', qty: 1 },
    { id: 'off_void_bulwark', qty: 1 },
    { id: 'legs_void_tassets', qty: 1 },
    { id: 'boots_primordial_tread', qty: 1 },
    { id: 'array_primordial_dao', qty: 1 },
    { id: 'puppet_void_colossus', qty: 1 },
    { id: 'ring_celestial_dao', qty: 1 },
    { id: 'pill_immortal_rejuvenation', qty: 50 },
    { id: 'ammo_divine_annihilation_talisman', qty: 200 },
    { id: 'map_star_chart', qty: 1 },
  ],
};

export function adminGrantGearKit(
  state: GameState,
  worldRealm: WorldRealmId
): GameState {
  let next = state;
  for (const entry of COMBAT_KIT_BY_REALM[worldRealm]) {
    next = adminSpawnItem(next, entry.id, entry.qty);
  }
  return next;
}

export function adminUnlockAllSlotsAndUpgrades(state: GameState): GameState {
  return {
    ...state,
    unlockedUtilitySlots: 3,
    unlockedSkillUtilitySlots: 2,
    unlockedBreakthroughSlotsOverride: 8,
    loadouts: state.loadouts.map((l) => ({ ...l, unlocked: true })),
    farmingPlots: state.farmingPlots.map((p) => ({ ...p, unlocked: true })),
    beastEnclosures: state.beastEnclosures.map((b) => ({ ...b, unlocked: true })),
    shopPurchases: {
      ...state.shopPurchases,
      shop_spatial_ring: 10,
      shop_loadout_2: 1,
      shop_loadout_3: 1,
      shop_loadout_4: 1,
      shop_utility_slot_2: 1,
      shop_utility_slot_3: 1,
      shop_skill_utility_slot_2: 1,
      shop_bt_pedestal_1: 1,
      shop_bt_pedestal_2: 1,
      shop_body_auto_switch_mortal: 1,
      shop_body_auto_switch_immortal: 1,
      shop_body_auto_switch_divine: 1,
    },
  };
}

export function adminCompleteQuests(
  state: GameState,
  scope: 'current' | 'mortal' | 'immortal' | 'all'
): GameState {
  const completed = new Set(state.completedQuestIds);
  let nextWorld = state.worldRealm;

  if (scope === 'current') {
    const active = getActiveQuest(state);
    if (active) {
      completed.add(active.id);
      if (active.reward.ascendsToWorldRealm) {
        nextWorld = active.reward.ascendsToWorldRealm;
      }
    }
  } else {
    for (const q of QUESTS) {
      if (
        scope === 'all' ||
        (scope === 'mortal' && q.worldRealm === 'mortal') ||
        (scope === 'immortal' && (q.worldRealm === 'mortal' || q.worldRealm === 'immortal'))
      ) {
        completed.add(q.id);
      }
    }
    if (scope === 'mortal' && WORLD_REALMS[nextWorld].order < 1) {
      nextWorld = 'immortal';
    } else if (scope === 'immortal' || scope === 'all') {
      nextWorld = 'divine';
    }
  }

  let next: GameState = {
    ...state,
    completedQuestIds: Array.from(completed),
  };
  if (nextWorld !== state.worldRealm) {
    next = adminSetWorldRealm(next, nextWorld);
  }
  return next;
}
