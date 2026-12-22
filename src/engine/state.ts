import {
  getBodyMethodEffectiveness,
  getBodyTrainingMethod,
  STARTER_BODY_MANUAL_ID,
} from '../data/bodyRefining';
import { getQiManualIdForAction, STARTER_QI_MANUAL_ID } from '../data/qiCultivation';
import {
  DIVINATION_OMEN_OFFERINGS,
  emptyBreakthroughLoadout,
  getBreakthroughSlotStatuses,
  isBreakthroughItemValidForStage,
} from '../data/breakthrough';
import { getMonster } from '../data/combat';
import {
  computeFormationStoneCost,
  generateSlaughterTask,
  getCombatArrayAura,
  getDefaultStanceForWeaponStyle,
  isStanceValidForWeaponStyle,
} from '../data/combatAuras';
import {
  CONSTELLATIONS,
  getConstellation,
  getDivinationUpgradeCost,
} from '../data/divination';
import { BLANK_ARRAY_PLATE_ID, getItem, ITEMS } from '../data/items';
import { getQuest } from '../data/quests';
import {
  DAO_PATHS,
  getPathStage,
  getPathStages,
  isWorldRealmUnlocked,
  WORLD_REALMS,
} from '../data/realms';
import { getRecipe } from '../data/recipes';
import { getUpgradeBatchCost, SHOP_UPGRADES } from '../data/shop';
import { getGatheringAction, getPathTrainingAction, SKILLS } from '../data/skills';
import { getQiSpell } from '../data/spells';
import { advanceSoulPath, cappedSoulXp, createInitialSoulForgingState, SOUL_INJURY_MESSAGE } from '../data/soulForging';
import { SOUL_GEAR_BY_ID } from '../data/soulGear';
import { getSkillLoadout } from '../data/skillGear';
import {
  createInitialSlaughterTasks,
  generateAreaSlaughterTask,
  getSlaughterMaster,
  SLAUGHTER_MASTERS,
  toLegacySlaughterTask,
} from '../data/slaughter';
import { createDefaultRingConfig } from './ring';
import {
  ArtisanSkillId,
  BreakthroughLoadout,
  CharacterLoadout,
  CombatStance,
  DaoPathId,
  EquipableSkillId,
  EquipmentSlot,
  EquippedGear,
  GameEvent,
  GameState,
  GatheringSkillId,
  Ingredient,
  NonCombatSkillId,
  SkillLoadoutSlot,
  SkillProgress,
  WorldRealmId,
} from '../types/game';
import {
  computeFormationSwapRefund,
  getActiveLoadout,
  getActiveWeaponStyle,
  getAllItemRequirements,
  getArrayToolSlots,
  getBreakthroughBreakdown,
  getCombatEquipSlot,
  getEffectiveActiveFormations,
  getEffectiveEngravingInputs,
  getEquippedArrayToolInfo,
  getFormationUsesRemaining,
  getMaxInventorySlots,
  getPlayerCombatStats,
  getSkillEquipSlot,
  getSkillLevel,
  getUsedInventorySlots,
  resolveTargetEngravingToolId,
} from './modifiers';
import {
  createInitialBeastEnclosures,
  createInitialFarmingPlots,
} from './passive';
import { getQuestStepState, isQuestReadyToClaim } from './quests';
import { levelFromXp, MAX_LEVEL, xpForLevel } from './xp';
import { getUnlockedZoneIds, isZoneUnlocked } from './zones';

export const SAVE_VERSION = 5;

function emptySkill(startingLevel = 1): SkillProgress {
  return {
    xp: xpForLevel(startingLevel),
    masteryPoolXp: 0,
    mastery: {},
  };
}

export function emptyEquippedGear(): EquippedGear {
  return {
    mainHand: null,
    offHand: null,
    head: null,
    chest: null,
    legs: null,
    boots: null,
    talismanPouch: null,
    arrayPlate: null,
    consumable: null,
    companion: null,
    utility1: null,
    utility2: null,
    utility3: null,
  };
}

export function createDefaultLoadouts(): CharacterLoadout[] {
  return [
    {
      id: 0,
      name: 'Loadout 1',
      unlocked: true,
      equipped: emptyEquippedGear(),
      equippedPillId: 'pill_vitality_brew',
    },
    {
      id: 1,
      name: 'Loadout 2',
      unlocked: false,
      equipped: emptyEquippedGear(),
      equippedPillId: null,
    },
    {
      id: 2,
      name: 'Loadout 3',
      unlocked: false,
      equipped: emptyEquippedGear(),
      equippedPillId: null,
    },
    {
      id: 3,
      name: 'Loadout 4',
      unlocked: false,
      equipped: emptyEquippedGear(),
      equippedPillId: null,
    },
  ];
}

export function createInitialState(daoistName = 'Lin Feng'): GameState {
  const now = Date.now();
  const initialSlaughterMap = createInitialSlaughterTasks(1, () => 0.15);
  const initialOutskirtsTask = initialSlaughterMap['sm_outskirts'];

  return {
    version: SAVE_VERSION,
    daoistName,
    createdAt: now,
    lastSavedAt: now,
    spiritStones: 60,
    starlightMotes: 0,
    worldRealm: 'mortal',
    paths: {
      cultivation: { stageIndex: 0, essence: 0, insightBonus: 0 },
      body: { stageIndex: 0, essence: 0, insightBonus: 0 },
      soul: { stageIndex: 0, essence: 0, insightBonus: 0 },
    },
    soulForging: createInitialSoulForgingState(),
    unlockedBodyManuals: [STARTER_BODY_MANUAL_ID],
    equippedBodyManualId: STARTER_BODY_MANUAL_ID,
    unlockedQiManuals: [STARTER_QI_MANUAL_ID],
    equippedQiManualId: STARTER_QI_MANUAL_ID,
    autoSwitchBodyMethod: true,
    autoBreakthroughEnabled: {
      cultivation: true,
      body: true,
      soul: true,
    },
    breakthroughLoadouts: {
      cultivation: emptyBreakthroughLoadout(),
      body: emptyBreakthroughLoadout(),
      soul: emptyBreakthroughLoadout(),
    },
    currentHp: 104,
    currentQi: 88,
    qiBarrierEnabled: true,
    currentQiBarrier: 0,
    qiBarrierShatterCooldownMs: 0,
    qiBarrierRebuilding: false,
    activeSpellId: null,
    combatStance: 'aggressive',
    unlockedUtilitySlots: 1,
    unlockedSkillUtilitySlots: 1,
    activeArrayAuras: [],
    formationCharges: {},
    arrayToolEngravings: {},
    selectedEngravingToolId: null,
    slaughterTokens: 150,
    activeSlaughterMasterId: 'sm_outskirts',
    slaughterTasksByMaster: initialSlaughterMap,
    slaughterTask: toLegacySlaughterTask(initialOutskirtsTask),
    loadouts: createDefaultLoadouts(),
    activeLoadoutIndex: 0,
    skillEquipment: {},
    divinationRanks: {},
    farmingPlots: createInitialFarmingPlots(),
    beastEnclosures: createInitialBeastEnclosures(),
    inventory: {
      pill_vitality_brew: 5,
      seed_spirit_grass: 3,
      herb_spirit_grass: 6,
      ammo_lightning_talisman: 20,
      cons_spirit_incense: 10,
      combat_cons_tiger_brew: 5,
    },
    lockedItems: {},
    ringConfig: createDefaultRingConfig(),
    skills: {
      vitality: emptySkill(1),
      might: emptySkill(1),
      fortitude: emptySkill(1),
      qiArts: emptySkill(1),
      invocation: emptySkill(1),
      combatArrays: emptySkill(1),
      slaughterPath: emptySkill(1),
      qiCultivation: emptySkill(1),
      bodyCultivation: emptySkill(1),
      soulCultivation: emptySkill(1),
      farming: emptySkill(1),
      beastTaming: emptySkill(1),
      herbalism: emptySkill(1),
      fishing: emptySkill(1),
      cooking: emptySkill(1),
      mining: emptySkill(1),
      forging: emptySkill(1),
      alchemy: emptySkill(1),
      inscription: emptySkill(1),
      arrays: emptySkill(1),
      puppetry: emptySkill(1),
      divination: emptySkill(1),
    },
    shopPurchases: {},
    completedQuestIds: [],
    questStepProgress: {},
    activeAction: { type: 'idle' },
    settings: {
      autoEatEnabled: true,
      gameSpeedMultiplier: 1,
      showToasts: true,
      compactCards: false,
    },
    stats: {
      totalSpiritStonesEarned: 60,
      totalMonstersSlain: 0,
      totalBreakthroughs: 0,
      totalActionsCompleted: 0,
      totalPillsRefined: 0,
      totalArtifactsForged: 0,
      totalCropsHarvested: 0,
      totalBeastCollections: 0,
      slaughterTasksCompleted: 0,
      playTimeSeconds: 0,
      monsterKills: {},
      actionCompletions: {},
      itemsObtained: {},
      skillActionTotals: {},
      preservedBySkill: {},
      doubledBySkill: {},
      combatKillsByStyle: {},
      combatKillsByKey: {},
      defensiveKills: 0,
      auraAttacksLanded: 0,
      companionHitsLanded: 0,
      bossKills: 0,
    },
  };
}

export function canAddItemToInventory(state: GameState, itemId: string): boolean {
  if ((state.inventory[itemId] ?? 0) > 0) return true;
  return getUsedInventorySlots(state) < getMaxInventorySlots(state);
}

export function addItemToInventory(
  inventory: Record<string, number>,
  itemId: string,
  qty: number,
  maxSlots: number
): { inventory: Record<string, number>; added: boolean } {
  if (qty <= 0) return { inventory, added: true };
  const current = inventory[itemId] ?? 0;
  if (current === 0) {
    let used = 0;
    for (const v of Object.values(inventory)) {
      if (v > 0) used++;
    }
    if (used >= maxSlots) {
      return { inventory, added: false };
    }
  }
  return {
    inventory: {
      ...inventory,
      [itemId]: current + qty,
    },
    added: true,
  };
}

export function removeItemFromInventory(
  inventory: Record<string, number>,
  itemId: string,
  qty: number
): Record<string, number> {
  const current = inventory[itemId] ?? 0;
  const nextQty = Math.max(0, current - qty);
  const next = { ...inventory };
  if (nextQty <= 0) {
    delete next[itemId];
  } else {
    next[itemId] = nextQty;
  }
  return next;
}

export function hasIngredients(
  inventory: Record<string, number>,
  ingredients: Ingredient[]
): boolean {
  return ingredients.every((ing) => (inventory[ing.itemId] ?? 0) >= ing.qty);
}

export function equipQiManual(
  state: GameState,
  manualId: string
): { state: GameState; error?: string } {
  const item = ITEMS[manualId];
  if (!item?.qiManual) return { state, error: 'Not a valid Qi Cultivation Manual.' };
  const unlocked =
    manualId === STARTER_QI_MANUAL_ID || Boolean(state.unlockedQiManuals?.includes(manualId));
  if (!unlocked) return { state, error: `You have not unlocked ${item.name} yet.` };
  if (!isWorldRealmUnlocked(state.worldRealm, item.worldRealm)) {
    return {
      state,
      error: `Ascend to the ${WORLD_REALMS[item.worldRealm].name} to practice ${item.name}.`,
    };
  }
  const qiLevel = getSkillLevel(state, 'qiCultivation');
  if (qiLevel < item.qiManual.levelReq) {
    return {
      state,
      error: `Requires Qi Cultivation Level ${item.qiManual.levelReq} to slot ${item.name}.`,
    };
  }
  const pathStage = state.paths.cultivation.stageIndex;
  if (pathStage < item.qiManual.minPathStageIndex) {
    const reqStage = getPathStage('cultivation', item.qiManual.minPathStageIndex);
    return {
      state,
      error: `Requires ${reqStage.fullTitle} to channel ${item.name}.`,
    };
  }
  const nextActiveAction =
    state.activeAction.type === 'qiCultivation'
      ? { type: 'qiCultivation' as const, actionId: item.qiManual.actionId, elapsedMs: 0 }
      : state.activeAction;
  return {
    state: {
      ...state,
      equippedQiManualId: manualId,
      activeAction: nextActiveAction,
    },
  };
}

export function equipBodyManual(
  state: GameState,
  manualId: string
): { state: GameState; error?: string } {
  const item = ITEMS[manualId];
  if (!item?.bodyManual) return { state, error: 'Not a valid Body Refining Manual.' };
  const unlocked =
    manualId === STARTER_BODY_MANUAL_ID || Boolean(state.unlockedBodyManuals?.includes(manualId));
  if (!unlocked) return { state, error: `You have not unlocked ${item.name} yet.` };
  const bodyLevel = getSkillLevel(state, 'bodyCultivation');
  if (bodyLevel < item.bodyManual.levelReq) {
    return {
      state,
      error: `Requires Body Refining Level ${item.bodyManual.levelReq} to slot ${item.name}.`,
    };
  }
  return {
    state: {
      ...state,
      equippedBodyManualId: manualId,
    },
  };
}

export function startBodyTraining(
  state: GameState,
  methodId: string
): { state: GameState; error?: string } {
  if (state.soulForging.injured) return { state, error: SOUL_INJURY_MESSAGE };
  const method = getBodyTrainingMethod(methodId);
  if (!method) return { state, error: 'Training method not found.' };
  if (!isWorldRealmUnlocked(state.worldRealm, method.worldRealm)) {
    return {
      state,
      error: `Ascend to the ${WORLD_REALMS[method.worldRealm].name} to unlock ${method.name}.`,
    };
  }
  const bodyLevel = getSkillLevel(state, 'bodyCultivation');
  if (bodyLevel < method.levelReq) {
    return {
      state,
      error: `Requires Body Refining Level ${method.levelReq}.`,
    };
  }
  const eff = getBodyMethodEffectiveness(method, bodyLevel);
  if (eff <= 0) {
    return {
      state,
      error: `${method.name} has 0% effectiveness at Level ${bodyLevel}. Switch to a higher Training Method.`,
    };
  }
  if (state.activeAction.type === 'bodyCultivation' && state.activeAction.actionId === method.id) {
    return { state: { ...state, activeAction: { type: 'idle' } } };
  }
  if (!hasIngredients(state.inventory, method.inputs)) {
    return {
      state,
      error: `Insufficient materials in your Spatial Ring for ${method.name}.`,
    };
  }
  return {
    state: {
      ...state,
      equippedBodyManualId: state.equippedBodyManualId ?? STARTER_BODY_MANUAL_ID,
      activeAction: {
        type: 'bodyCultivation',
        actionId: method.id,
        elapsedMs: 0,
        stepIndex: 0,
        cycleIndex: 0,
        batchPaid: false,
      },
    },
  };
}

export function startPathTraining(state: GameState, actionId: string): GameState {
  if (state.soulForging.injured) return state;
  const bodyMethod = getBodyTrainingMethod(actionId);
  if (bodyMethod) {
    return startBodyTraining(state, bodyMethod.id).state;
  }
  const action = getPathTrainingAction(actionId);
  if (!action) return state;
  if (!isWorldRealmUnlocked(state.worldRealm, action.worldRealm)) return state;
  const skillLevel = getSkillLevel(state, action.skill);
  const pathStage = state.paths[action.path].stageIndex;
  if (skillLevel < action.levelReq || pathStage < action.minPathStageIndex) return state;

  let nextEquippedQiManualId = state.equippedQiManualId ?? STARTER_QI_MANUAL_ID;
  if (action.skill === 'qiCultivation') {
    const manualId = getQiManualIdForAction(action.id);
    if (manualId) {
      const unlocked =
        manualId === STARTER_QI_MANUAL_ID || Boolean(state.unlockedQiManuals?.includes(manualId));
      if (!unlocked) return state;
      nextEquippedQiManualId = manualId;
    }
  }

  if (state.activeAction.type === action.skill && state.activeAction.actionId === actionId) {
    return { ...state, activeAction: { type: 'idle' } };
  }
  if (action.skill === 'soulCultivation') return state;
  return {
    ...state,
    equippedQiManualId:
      action.skill === 'qiCultivation' ? nextEquippedQiManualId : state.equippedQiManualId,
    activeAction: { type: action.skill, actionId, elapsedMs: 0 },
  };
}

export function startGathering(
  state: GameState,
  skill: GatheringSkillId,
  actionId: string
): GameState {
  if (state.soulForging.injured) return state;
  const action = getGatheringAction(skill, actionId);
  if (!action) return state;
  if (!isWorldRealmUnlocked(state.worldRealm, action.worldRealm)) return state;
  if (getSkillLevel(state, skill) < action.levelReq) return state;
  if (state.activeAction.type === skill && state.activeAction.actionId === actionId) {
    return { ...state, activeAction: { type: 'idle' } };
  }
  return {
    ...state,
    activeAction: { type: skill, actionId, elapsedMs: 0 },
  };
}

export function startRecipe(
  state: GameState,
  skill: ArtisanSkillId,
  recipeId: string
): { state: GameState; error?: string } {
  if (state.soulForging.injured) return { state, error: SOUL_INJURY_MESSAGE };
  const recipe = getRecipe(recipeId);
  if (!recipe || recipe.skill !== skill) return { state };
  if (!isWorldRealmUnlocked(state.worldRealm, recipe.worldRealm)) {
    return {
      state,
      error: `Ascend to the ${WORLD_REALMS[recipe.worldRealm].name} to unlock this recipe.`,
    };
  }
  if (getSkillLevel(state, skill) < recipe.levelReq) {
    return { state, error: `Requires ${skill} level ${recipe.levelReq}.` };
  }
  if (state.activeAction.type === skill && state.activeAction.recipeId === recipeId) {
    return { state: { ...state, activeAction: { type: 'idle' } } };
  }
  const effectiveInputs = getEffectiveEngravingInputs(state, recipe);
  if (!hasIngredients(state.inventory, effectiveInputs)) {
    return {
      state,
      error:
        recipe.engravesFormationId && resolveTargetEngravingToolId(state) === BLANK_ARRAY_PLATE_ID
          ? 'Need a Blank Array Plate (forged in Artifact Forging) and engraving materials.'
          : 'Insufficient materials in your Spatial Ring.',
    };
  }

  let nextSelectedToolId = state.selectedEngravingToolId;
  if (recipe.engravesFormationId) {
    const targetToolId = resolveTargetEngravingToolId(state);
    if (targetToolId !== BLANK_ARRAY_PLATE_ID) {
      const slots = getArrayToolSlots(state, targetToolId);
      const hasMatchOrSpace =
        slots.some((s) => s?.auraId === recipe.engravesFormationId) ||
        slots.some((s) => s === null);
      if (!hasMatchOrSpace) {
        return {
          state,
          error: `${ITEMS[targetToolId].name}'s Formation slots are full. Swap out a slotted Formation first (50% material refund).`,
        };
      }
    }
    nextSelectedToolId = targetToolId;
  }

  return {
    state: {
      ...state,
      selectedEngravingToolId: nextSelectedToolId,
      activeAction: { type: skill, recipeId, elapsedMs: 0 },
    },
  };
}

export function selectEngravingTool(
  state: GameState,
  toolId: string | null
): GameState {
  if (toolId === BLANK_ARRAY_PLATE_ID) {
    return { ...state, selectedEngravingToolId: BLANK_ARRAY_PLATE_ID };
  }
  if (!toolId || !ITEMS[toolId] || ITEMS[toolId].arrayToolType !== 'slotted_tool') {
    return { ...state, selectedEngravingToolId: null };
  }
  return {
    ...state,
    selectedEngravingToolId: toolId,
  };
}

export function swapOutArrayToolFormation(
  state: GameState,
  toolId: string,
  slotIndex: number
): {
  state: GameState;
  refunded: { itemId: string; qty: number }[];
  removedAuraName?: string;
  removedUses?: number;
  error?: string;
} {
  const tool = ITEMS[toolId];
  if (!tool || tool.arrayToolType !== 'slotted_tool') {
    return { state, refunded: [], error: 'Selected item is not a Slotted Array Tool.' };
  }
  const slots = getArrayToolSlots(state, toolId);
  if (slotIndex < 0 || slotIndex >= slots.length) {
    return { state, refunded: [], error: 'Invalid Formation slot index.' };
  }
  const existing = slots[slotIndex];
  if (!existing) {
    return { state, refunded: [], error: 'This Formation slot is already empty.' };
  }

  const aura = getCombatArrayAura(existing.auraId);
  const refunded = computeFormationSwapRefund(existing.auraId, existing.uses);
  let nextInv = state.inventory;
  const maxSlots = getMaxInventorySlots(state);
  for (const r of refunded) {
    const addRes = addItemToInventory(nextInv, r.itemId, r.qty, maxSlots);
    if (!addRes.added) {
      return {
        state,
        refunded: [],
        error: 'Spatial Ring is full - free up space to receive refunded materials.',
      };
    }
    nextInv = addRes.inventory;
  }

  const nextSlots = [...slots];
  nextSlots[slotIndex] = null;

  const equippedId = getActiveLoadout(state).equipped.arrayPlate;
  const nextActiveAuras =
    equippedId === toolId
      ? state.activeArrayAuras.filter((id) => id !== existing.auraId)
      : state.activeArrayAuras;

  return {
    state: {
      ...state,
      inventory: nextInv,
      activeArrayAuras: nextActiveAuras,
      arrayToolEngravings: {
        ...(state.arrayToolEngravings ?? {}),
        [toolId]: nextSlots,
      },
    },
    refunded,
    removedAuraName: aura?.name ?? existing.auraId,
    removedUses: existing.uses,
  };
}

export function startDivination(state: GameState, constellationId: string): GameState {
  if (state.soulForging.injured) return state;
  const c = getConstellation(constellationId);
  if (!c) return state;
  if (!isWorldRealmUnlocked(state.worldRealm, c.worldRealm)) return state;
  if (getSkillLevel(state, 'divination') < c.levelReq) return state;
  if (
    state.activeAction.type === 'divination' &&
    state.activeAction.constellationId === constellationId
  ) {
    return { ...state, activeAction: { type: 'idle' } };
  }
  return {
    ...state,
    activeAction: { type: 'divination', constellationId, elapsedMs: 0 },
  };
}

export function upgradeDivinationModifier(
  state: GameState,
  modifierId: string
): { state: GameState; error?: string } {
  for (const c of CONSTELLATIONS) {
    const mod = c.modifiers.find((m) => m.id === modifierId);
    if (!mod) continue;
    if (!isWorldRealmUnlocked(state.worldRealm, c.worldRealm)) {
      return { state, error: `Ascend to ${WORLD_REALMS[c.worldRealm].name} first.` };
    }
    if (getSkillLevel(state, 'divination') < c.levelReq) {
      return { state, error: `Requires Divination Lv ${c.levelReq}.` };
    }
    const rank = state.divinationRanks[modifierId] ?? 0;
    if (rank >= mod.maxRank) {
      return { state, error: 'Modifier already at maximum rank.' };
    }
    const cost = getDivinationUpgradeCost(mod.moteCostBase, rank);
    if (state.starlightMotes < cost) {
      return { state, error: `Need ${cost} Starlight Motes.` };
    }
    return {
      state: {
        ...state,
        starlightMotes: state.starlightMotes - cost,
        divinationRanks: {
          ...state.divinationRanks,
          [modifierId]: rank + 1,
        },
      },
    };
  }
  return { state, error: 'Star modifier not found.' };
}

export function startCombatWithMonster(state: GameState, monsterId: string): GameState {
  if (state.soulForging.injured) return state;
  const monster = getMonster(monsterId);
  if (!monster) return state;
  if (state.deathReport) return state; // Must respawn from the death screen first
  if (!isWorldRealmUnlocked(state.worldRealm, monster.worldRealm)) return state;
  if (!isZoneUnlocked(state, monster.zoneId)) return state;

  if (
    state.activeAction.type === 'combat' &&
    state.activeAction.combat.monsterId === monsterId
  ) {
    return { ...state, activeAction: { type: 'idle' } };
  }

  const combatStats = getPlayerCombatStats(state);
  const clampedHp = Math.min(combatStats.maxHp, Math.max(1, state.currentHp));

  return {
    ...state,
    currentHp: clampedHp,
    activeAction: {
      type: 'combat',
      combat: {
        zoneId: monster.zoneId,
        monsterId: monster.id,
        enemyHp: monster.maxHp,
        enemyMaxHp: monster.maxHp,
        playerAttackElapsedMs: 0,
        enemyAttackElapsedMs: 0,
        respawnRemainingMs: 0,
        killsThisSession: 0,
        totalDamageDealt: 0,
        combatLog: [
          {
            id: Date.now(),
            timestamp: Date.now(),
            kind: 'system',
            text: `Engaged ${monster.name} (${monster.title})!`,
          },
        ],
      },
    },
  };
}

export function stopActiveAction(state: GameState): GameState {
  if (state.activeAction.type === 'idle' || state.soulForging.injured) return state;
  if (state.activeAction.type === 'soulCultivation' && state.activeAction.subPath === 'projection') {
    // Recall keeps assignments and any failure cooldown, but forfeits the current attempt.
    const clones = state.soulForging.clones.map(clone => ({
      ...clone, dispatched: false, elapsedMs: 0, result: '',
    }));
    return { ...state, activeAction: { type: 'idle' }, soulForging: { ...state.soulForging, clones } };
  }
  return { ...state, activeAction: { type: 'idle' } };
}

export function togglePauseCombat(state: GameState): GameState {
  if (state.activeAction.type !== 'combat') return state;
  return {
    ...state,
    activeAction: {
      type: 'combat',
      combat: {
        ...state.activeAction.combat,
        paused: !state.activeAction.combat.paused,
      },
    },
  };
}

export function setCombatStance(state: GameState, stance: CombatStance): GameState {
  const style = getActiveWeaponStyle(state);
  if (!isStanceValidForWeaponStyle(stance, style)) {
    return { ...state, combatStance: getDefaultStanceForWeaponStyle(style) };
  }
  return { ...state, combatStance: stance };
}

export function toggleQiBarrier(state: GameState): GameState {
  const nextEnabled = !state.qiBarrierEnabled;
  return {
    ...state,
    qiBarrierEnabled: nextEnabled,
    currentQiBarrier: nextEnabled ? state.currentQiBarrier : 0,
    qiBarrierRebuilding: nextEnabled ? state.qiBarrierRebuilding : false,
  };
}

export function selectActiveSpell(
  state: GameState,
  spellId: string | null
): { state: GameState; error?: string } {
  if (spellId === null || state.activeSpellId === spellId) {
    return {
      state: {
        ...state,
        activeSpellId: null,
      },
    };
  }
  const spell = getQiSpell(spellId);
  if (!spell) return { state, error: 'Spell not found.' };
  if (getSkillLevel(state, 'qiArts') < spell.levelReq) {
    return { state, error: `Requires Qi Arts Level ${spell.levelReq}.` };
  }
  return {
    state: {
      ...state,
      activeSpellId: spell.id,
    },
  };
}

export function toggleCombatArrayAura(
  state: GameState,
  auraId: string
): { state: GameState; error?: string } {
  const aura = getCombatArrayAura(auraId);
  if (!aura) return { state, error: 'Formation not found.' };

  if (state.activeArrayAuras.includes(auraId)) {
    return {
      state: {
        ...state,
        activeArrayAuras: state.activeArrayAuras.filter((id) => id !== auraId),
      },
    };
  }

  const toolInfo = getEquippedArrayToolInfo(state);
  if (!toolInfo.tool || toolInfo.maxSlots <= 0) {
    return {
      state,
      error: 'Equip an Array Tool (or Consumable Array Plate) in Combat Equipment to use Formations.',
    };
  }

  if (!isWorldRealmUnlocked(state.worldRealm, aura.worldRealm)) {
    return { state, error: `Ascend to ${WORLD_REALMS[aura.worldRealm].name} first.` };
  }
  if (getSkillLevel(state, 'combatArrays') < aura.levelReq) {
    return { state, error: `Requires Formations Lv ${aura.levelReq}.` };
  }

  const statsNow = getPlayerCombatStats(state);
  if (toolInfo.isConsumablePlate) {
    if (toolInfo.engravedFormationId !== auraId) {
      return {
        state,
        error: `Your equipped ${toolInfo.tool.name} is engraved with a different Formation.`,
      };
    }
    if (toolInfo.plateQty <= 0) {
      return { state, error: 'Out of Array Plates! Craft more in Array Engraving.' };
    }
    const projected = computeFormationStoneCost([auraId], statsNow.auraCostReductionPct);
    if (state.spiritStones < projected.finalCost) {
      return {
        state,
        error: `Need at least ${projected.finalCost} Spirit Stones to activate ${aura.name}.`,
      };
    }
    return {
      state: {
        ...state,
        activeArrayAuras: [auraId],
      },
    };
  }

  const currentValid = getEffectiveActiveFormations(state);
  if (currentValid.length >= toolInfo.maxSlots) {
    return {
      state,
      error: `${toolInfo.tool.name} supports up to ${toolInfo.maxSlots} active Formation${toolInfo.maxSlots === 1 ? '' : 's'}.`,
    };
  }
  if (getFormationUsesRemaining(state, auraId, toolInfo.tool.id) <= 0) {
    return {
      state,
      error: `${aura.name} is not engraved on ${toolInfo.tool.name}. Engrave it in Array Engraving first.`,
    };
  }

  const nextFormations = [...currentValid, auraId];
  const projected = computeFormationStoneCost(nextFormations, statsNow.auraCostReductionPct);
  if (state.spiritStones < projected.finalCost) {
    const strainNote =
      projected.strainMult > 1 ? ` (${projected.strainMult}x multi-formation strain)` : '';
    return {
      state,
      error: `Need ${projected.finalCost} Spirit Stones/cast${strainNote} to sustain ${nextFormations.length} active Formations.`,
    };
  }

  return {
    state: {
      ...state,
      activeArrayAuras: nextFormations,
    },
  };
}

export function assignNewSlaughterTask(
  state: GameState,
  tier: WorldRealmId,
  rng: () => number = Math.random
): { state: GameState; error?: string } {
  if (!isWorldRealmUnlocked(state.worldRealm, tier)) {
    return { state, error: `Ascend to ${WORLD_REALMS[tier].name} to accept bounties there.` };
  }
  const rerollCost =
    state.slaughterTask && state.slaughterTask.killedCount < state.slaughterTask.targetCount
      ? tier === 'divine'
        ? 450
        : tier === 'immortal'
          ? 120
          : 25
      : 0;
  if (state.spiritStones < rerollCost) {
    return { state, error: `Need ${rerollCost} Spirit Stones to reroll an unfinished task.` };
  }

  const slaughterLvl = getSkillLevel(state, 'slaughterPath');
  const unlockedZoneIds = getUnlockedZoneIds(state);
  const nextTask = generateSlaughterTask(
    tier,
    slaughterLvl,
    rng,
    state.slaughterTask?.monsterId,
    unlockedZoneIds
  );
  return {
    state: {
      ...state,
      spiritStones: state.spiritStones - rerollCost,
      slaughterTask: nextTask,
    },
  };
}

export function isSlaughterMasterUnlocked(state: GameState, masterId: string): boolean {
  const master = getSlaughterMaster(masterId);
  if (!master) return false;
  if (!isWorldRealmUnlocked(state.worldRealm, master.worldRealm)) return false;
  if (getSkillLevel(state, 'slaughterPath') < master.slaughterLevelReq) return false;
  const unlockedZones = getUnlockedZoneIds(state);
  return unlockedZones.has(master.zoneId);
}

export function toggleSlaughterMasterAuto(
  state: GameState,
  masterId: string
): GameState {
  const existing = state.slaughterTasksByMaster[masterId];
  if (!existing) return state;
  return {
    ...state,
    slaughterTasksByMaster: {
      ...state.slaughterTasksByMaster,
      [masterId]: {
        ...existing,
        autoSlaughter: !existing.autoSlaughter,
      },
    },
  };
}

export function extendSlaughterMasterTask(
  state: GameState,
  masterId: string
): { state: GameState; error?: string } {
  const master = getSlaughterMaster(masterId);
  const existing = state.slaughterTasksByMaster[masterId];
  if (!master || !existing) return { state, error: 'Slaughter Master not found.' };
  if (!isSlaughterMasterUnlocked(state, masterId)) {
    return { state, error: `Requires Slaughter Path Level ${master.slaughterLevelReq} and area access.` };
  }
  if (state.slaughterTokens < master.extendCost) {
    return { state, error: `Requires ${master.extendCost} Slaughter Tokens.` };
  }
  const extraKills = Math.max(5, Math.round(existing.targetCount * 0.5));
  const updated = {
    ...existing,
    targetCount: existing.targetCount + extraKills,
    completionBonusXp: Math.round(existing.completionBonusXp * 1.5),
    completionBonusStones: Math.round(existing.completionBonusStones * 1.5),
    completionBonusTokens: Math.round(existing.completionBonusTokens * 1.5),
    extendedCount: existing.extendedCount + 1,
  };
  return {
    state: {
      ...state,
      slaughterTokens: state.slaughterTokens - master.extendCost,
      slaughterTasksByMaster: {
        ...state.slaughterTasksByMaster,
        [masterId]: updated,
      },
      slaughterTask:
        state.activeSlaughterMasterId === masterId
          ? toLegacySlaughterTask(updated)
          : state.slaughterTask,
    },
  };
}

export function rerollSlaughterMasterTask(
  state: GameState,
  masterId: string,
  rng: () => number = Math.random
): { state: GameState; error?: string } {
  const master = getSlaughterMaster(masterId);
  const existing = state.slaughterTasksByMaster[masterId];
  if (!master || !existing) return { state, error: 'Slaughter Master not found.' };
  if (!isSlaughterMasterUnlocked(state, masterId)) {
    return { state, error: `Requires Slaughter Path Level ${master.slaughterLevelReq} and area access.` };
  }
  if (state.slaughterTokens < master.rerollCost) {
    return { state, error: `Requires ${master.rerollCost} Slaughter Tokens.` };
  }
  const nextTask = generateAreaSlaughterTask(
    master,
    getSkillLevel(state, 'slaughterPath'),
    rng,
    existing.monsterId,
    existing.autoSlaughter
  );
  return {
    state: {
      ...state,
      slaughterTokens: state.slaughterTokens - master.rerollCost,
      slaughterTasksByMaster: {
        ...state.slaughterTasksByMaster,
        [masterId]: nextTask,
      },
      slaughterTask:
        state.activeSlaughterMasterId === masterId
          ? toLegacySlaughterTask(nextTask)
          : state.slaughterTask,
    },
  };
}

export function fightSlaughterMasterTask(
  state: GameState,
  masterId: string
): { state: GameState; error?: string } {
  if (state.soulForging.injured) return { state, error: SOUL_INJURY_MESSAGE };
  const master = getSlaughterMaster(masterId);
  if (!master) return { state, error: 'Slaughter Master not found.' };
  if (!isSlaughterMasterUnlocked(state, masterId)) {
    return { state, error: `Requires Slaughter Path Level ${master.slaughterLevelReq} and area access.` };
  }
  let task = state.slaughterTasksByMaster[masterId];
  let nextMap = state.slaughterTasksByMaster;
  if (!task) {
    task = generateAreaSlaughterTask(master, getSkillLevel(state, 'slaughterPath'));
    nextMap = { ...nextMap, [masterId]: task };
  }
  const synced: GameState = {
    ...state,
    activeSlaughterMasterId: masterId,
    slaughterTasksByMaster: nextMap,
    slaughterTask: toLegacySlaughterTask(task),
  };
  return {
    state: startCombatWithMonster(synced, task.monsterId),
  };
}

export function ensureAllSlaughterMastersInitialized(state: GameState): GameState {
  const slaughterLvl = getSkillLevel(state, 'slaughterPath');
  let changed = false;
  const nextMap = { ...state.slaughterTasksByMaster };
  for (const master of SLAUGHTER_MASTERS) {
    if (!nextMap[master.id]) {
      nextMap[master.id] = generateAreaSlaughterTask(master, slaughterLvl, () => 0.15);
      changed = true;
    }
  }
  return changed ? { ...state, slaughterTasksByMaster: nextMap } : state;
}

export function switchCharacterLoadout(
  state: GameState,
  loadoutIndex: number
): { state: GameState; error?: string } {
  const target = state.loadouts[loadoutIndex];
  if (!target) return { state, error: 'Loadout does not exist.' };
  if (!target.unlocked) {
    return { state, error: 'Unlock this Loadout in the Sect Pavilion or via Quests.' };
  }
  let nextState: GameState = {
    ...state,
    activeLoadoutIndex: loadoutIndex,
  };
  const newStyle = getActiveWeaponStyle(nextState);
  if (!isStanceValidForWeaponStyle(nextState.combatStance, newStyle)) {
    nextState = {
      ...nextState,
      combatStance: getDefaultStanceForWeaponStyle(newStyle),
    };
  }
  // Re-sync active formations with the newly selected loadout's equipped Array Tool
  const switchedTool = getEquippedArrayToolInfo(nextState);
  if (!switchedTool.tool || switchedTool.maxSlots <= 0) {
    nextState = { ...nextState, activeArrayAuras: [] };
  } else if (switchedTool.isConsumablePlate && switchedTool.engravedFormationId) {
    const aura = getCombatArrayAura(switchedTool.engravedFormationId);
    const canAuto =
      aura &&
      isWorldRealmUnlocked(nextState.worldRealm, aura.worldRealm) &&
      getSkillLevel(nextState, 'combatArrays') >= aura.levelReq;
    nextState = {
      ...nextState,
      activeArrayAuras: canAuto ? [switchedTool.engravedFormationId] : [],
    };
  } else {
    nextState = { ...nextState, activeArrayAuras: getEffectiveActiveFormations(nextState) };
  }
  const newStats = getPlayerCombatStats(nextState);
  return {
    state: {
      ...nextState,
      currentHp: Math.min(newStats.maxHp, nextState.currentHp),
      currentQi: Math.min(newStats.maxQi, nextState.currentQi),
      currentQiBarrier: Math.min(newStats.maxQiBarrier, nextState.currentQiBarrier ?? 0),
    },
  };
}

export function renameCharacterLoadout(
  state: GameState,
  loadoutIndex: number,
  name: string
): GameState {
  const clean = name.trim().slice(0, 24);
  if (!clean || !state.loadouts[loadoutIndex]) return state;
  return {
    ...state,
    loadouts: state.loadouts.map((l, idx) =>
      idx === loadoutIndex ? { ...l, name: clean } : l
    ),
  };
}

function updateActiveLoadout(
  state: GameState,
  updater: (loadout: CharacterLoadout) => CharacterLoadout
): CharacterLoadout[] {
  return state.loadouts.map((l, idx) =>
    idx === state.activeLoadoutIndex ? updater(l) : l
  );
}

// === EQUIPPING PER-SKILL 9-SLOT LOADOUTS ===
export function equipSkillItem(
  state: GameState,
  skill: EquipableSkillId,
  itemId: string,
  preferredSlot?: SkillLoadoutSlot
): { state: GameState; error?: string } {
  const item = ITEMS[itemId];
  if (!item) return { state, error: 'Unknown item.' };
  if ((state.inventory[itemId] ?? 0) < 1) {
    return { state, error: 'Item not found in Spatial Ring.' };
  }
  if (item.category !== 'skill_gear' || !item.skillGearSlot || !item.skillGearSkill) {
    return { state, error: 'Item cannot be equipped in a Skill Loadout.' };
  }
  if (item.skillGearSkill !== 'all' && item.skillGearSkill !== skill) {
    return { state, error: 'This equipment belongs to a different skill.' };
  }
  const soulGear = SOUL_GEAR_BY_ID[itemId];
  if (soulGear && (!isWorldRealmUnlocked(state.worldRealm, item.worldRealm) || getSkillLevel(state, 'soulCultivation') < soulGear.level)) {
    return { state, error: `Requires ${WORLD_REALMS[item.worldRealm].name} and Soul Forging Lv ${soulGear.level}.` };
  }

  const currentLoadout = getSkillLoadout(state, skill);
  const targetSlot = getSkillEquipSlot(item.skillGearSlot, currentLoadout, state.unlockedSkillUtilitySlots, preferredSlot);

  const previous = currentLoadout[targetSlot] ?? null;
  if (previous === itemId) return { state, error: 'Already equipped.' };
  let nextInv = state.inventory;

  // Stackable skill consumables remain in Spatial Ring and drain 1 per completed action
  if (!item.isSkillConsumable) {
    nextInv = removeItemFromInventory(nextInv, itemId, 1);
  }

  if (previous && previous !== itemId) {
    const prevItem = ITEMS[previous];
    if (prevItem && !prevItem.isSkillConsumable) {
      const res = addItemToInventory(nextInv, previous, 1, getMaxInventorySlots(state));
      if (!res.added) return { state, error: 'Spatial Ring is full.' };
      nextInv = res.inventory;
    }
  }

  return {
    state: {
      ...state,
      inventory: nextInv,
      skillEquipment: {
        ...state.skillEquipment,
        [skill]: {
          ...currentLoadout,
          [targetSlot]: itemId,
        },
      },
    },
  };
}

// === EQUIPPING ALL 11 CHARACTER SLOTS & SKILL GEAR ===
export function equipItem(
  state: GameState,
  itemId: string,
  preferredSlot?: EquipmentSlot
): { state: GameState; error?: string } {
  const item = ITEMS[itemId];
  if (!item) return { state, error: 'Unknown item.' };
  if ((state.inventory[itemId] ?? 0) < 1) {
    return { state, error: 'Item not found in Spatial Ring.' };
  }

  // Per-Activity Skill Equipment shortcut (routes skill-specific items directly to that skill's loadout)
  if (item.category === 'skill_gear' && item.skillGearSlot && item.skillGearSkill) {
    if (item.skillGearSkill === 'all') {
      return {
        state,
        error: 'Open any skill page and equip universal gear via the Equipment Loadout pop-up.',
      };
    }
    return equipSkillItem(state, item.skillGearSkill, itemId);
  }

  if (!item.slot) return { state, error: 'Item cannot be equipped.' };
  const allReqs = getAllItemRequirements(item);
  for (const req of allReqs) {
    const curLvl = getSkillLevel(state, req.skill);
    if (curLvl < req.level) {
      return {
        state,
        error: `Requires ${SKILLS[req.skill].name} Lv ${req.level}.`,
      };
    }
  }

  const activeLoadout = getActiveLoadout(state);
  const targetSlot = getCombatEquipSlot(item.slot, activeLoadout.equipped, state.unlockedUtilitySlots, preferredSlot);

  const previouslyEquipped = activeLoadout.equipped[targetSlot];
  let nextInv = state.inventory;

  // Stackable Invocation ammo, Consumable Array Plates & Combat Consumables stay in Spatial Ring!
  const isStackableEquipped = Boolean(
    item.isInvocationAmmo ||
      item.isCombatConsumable ||
      item.arrayToolType === 'consumable_plate'
  );
  if (!isStackableEquipped) {
    nextInv = removeItemFromInventory(nextInv, itemId, 1);
  }

  if (previouslyEquipped && previouslyEquipped !== itemId) {
    const prevItem = ITEMS[previouslyEquipped];
    if (
      prevItem &&
      !prevItem.isInvocationAmmo &&
      !prevItem.isCombatConsumable &&
      prevItem.arrayToolType !== 'consumable_plate'
    ) {
      const res = addItemToInventory(nextInv, previouslyEquipped, 1, getMaxInventorySlots(state));
      if (!res.added) return { state, error: 'Spatial Ring is full.' };
      nextInv = res.inventory;
    }
  }

  let nextState: GameState = {
    ...state,
    inventory: nextInv,
    loadouts: updateActiveLoadout(state, (l) => ({
      ...l,
      equipped: { ...l.equipped, [targetSlot]: itemId },
    })),
  };

  // Sync active formations when equipping a new Array Tool / Consumable Array Plate
  if (targetSlot === 'arrayPlate') {
    if (item.arrayToolType === 'consumable_plate' && item.engravedFormationId) {
      const aura = getCombatArrayAura(item.engravedFormationId);
      const canActivate =
        aura &&
        isWorldRealmUnlocked(nextState.worldRealm, aura.worldRealm) &&
        getSkillLevel(nextState, 'combatArrays') >= aura.levelReq;
      nextState = {
        ...nextState,
        activeArrayAuras: canActivate ? [item.engravedFormationId] : [],
      };
    } else {
      nextState = {
        ...nextState,
        activeArrayAuras: getEffectiveActiveFormations(nextState),
      };
    }
  }

  // Auto-align combat stance when equipping a different Main Hand weapon style!
  if (targetSlot === 'mainHand') {
    const newStyle = getActiveWeaponStyle(nextState);
    if (!isStanceValidForWeaponStyle(nextState.combatStance, newStyle)) {
      nextState = {
        ...nextState,
        combatStance: getDefaultStanceForWeaponStyle(newStyle),
      };
    }
  }

  const newStats = getPlayerCombatStats(nextState);
  return {
    state: {
      ...nextState,
      currentHp: Math.min(newStats.maxHp, nextState.currentHp),
      currentQi: Math.min(newStats.maxQi, nextState.currentQi),
      currentQiBarrier: Math.min(newStats.maxQiBarrier, nextState.currentQiBarrier ?? 0),
    },
  };
}

export function unequipSlot(
  state: GameState,
  slot: EquipmentSlot
): { state: GameState; error?: string } {
  const activeLoadout = getActiveLoadout(state);
  const itemId = activeLoadout.equipped[slot];
  if (!itemId) return { state };

  const item = ITEMS[itemId];
  let nextInv = state.inventory;
  if (
    !item?.isInvocationAmmo &&
    !item?.isCombatConsumable &&
    item?.arrayToolType !== 'consumable_plate'
  ) {
    const res = addItemToInventory(state.inventory, itemId, 1, getMaxInventorySlots(state));
    if (!res.added) return { state, error: 'Spatial Ring is full.' };
    nextInv = res.inventory;
  }

  let nextState: GameState = {
    ...state,
    inventory: nextInv,
    activeArrayAuras: slot === 'arrayPlate' ? [] : state.activeArrayAuras,
    loadouts: updateActiveLoadout(state, (l) => ({
      ...l,
      equipped: { ...l.equipped, [slot]: null },
    })),
  };

  if (slot === 'mainHand') {
    const newStyle = getActiveWeaponStyle(nextState);
    if (!isStanceValidForWeaponStyle(nextState.combatStance, newStyle)) {
      nextState = {
        ...nextState,
        combatStance: getDefaultStanceForWeaponStyle(newStyle),
      };
    }
  }

  const newStats = getPlayerCombatStats(nextState);
  return {
    state: {
      ...nextState,
      currentHp: Math.min(newStats.maxHp, nextState.currentHp),
      currentQi: Math.min(newStats.maxQi, nextState.currentQi),
      currentQiBarrier: Math.min(newStats.maxQiBarrier, nextState.currentQiBarrier ?? 0),
    },
  };
}

export function unequipSkillGearSlot(
  state: GameState,
  skill: EquipableSkillId,
  slot: SkillLoadoutSlot
): { state: GameState; error?: string } {
  const currentLoadout = getSkillLoadout(state, skill);
  const itemId = currentLoadout[slot];
  if (!itemId) return { state };

  const item = ITEMS[itemId];
  let nextInv = state.inventory;
  if (!item?.isSkillConsumable) {
    const res = addItemToInventory(state.inventory, itemId, 1, getMaxInventorySlots(state));
    if (!res.added) return { state, error: 'Spatial Ring is full.' };
    nextInv = res.inventory;
  }

  return {
    state: {
      ...state,
      inventory: nextInv,
      skillEquipment: {
        ...state.skillEquipment,
        [skill]: {
          ...currentLoadout,
          [slot]: null,
        },
      },
    },
  };
}

export function equipHealingPill(state: GameState, itemId: string | null): GameState {
  if (itemId !== null) {
    const item = ITEMS[itemId];
    if (!item || (item.category !== 'healing_pill' && item.category !== 'food')) {
      return state;
    }
  }
  return {
    ...state,
    loadouts: updateActiveLoadout(state, (l) => ({
      ...l,
      equippedPillId: itemId,
    })),
  };
}

export function eatEquippedPillManual(state: GameState): { state: GameState; healed: number } {
  const pillId = getActiveLoadout(state).equippedPillId;
  if (!pillId) return { state, healed: 0 };
  const qty = state.inventory[pillId] ?? 0;
  if (qty <= 0) return { state, healed: 0 };
  const pill = getItem(pillId);
  if (!pill.healAmount) return { state, healed: 0 };

  const combatStats = getPlayerCombatStats(state);
  if (state.currentHp >= combatStats.maxHp) return { state, healed: 0 };

  const effectiveHeal = Math.max(
    1,
    Math.round(pill.healAmount * (1 + combatStats.foodHealPct / 100))
  );
  const nextHp = Math.min(combatStats.maxHp, state.currentHp + effectiveHeal);
  const healed = nextHp - state.currentHp;
  return {
    state: {
      ...state,
      currentHp: nextHp,
      inventory: removeItemFromInventory(state.inventory, pillId, 1),
    },
    healed,
  };
}

export function consumeCultivationPill(
  state: GameState,
  itemId: string,
  count = 1
): { state: GameState; qiGained: number; consumed: number; path: DaoPathId } {
  const item = ITEMS[itemId];
  const path: DaoPathId = item?.qiPath ?? 'cultivation';
  if (!item || item.category !== 'cultivation_pill' || !item.qiGain) {
    return { state, qiGained: 0, consumed: 0, path };
  }
  const owned = state.inventory[itemId] ?? 0;
  const toConsume = Math.min(owned, Math.max(1, count));
  if (toConsume <= 0) return { state, qiGained: 0, consumed: 0, path };

  if (path === 'soul') {
    const gain = cappedSoulXp(state, item.qiGain * toConsume);
    if (!gain) return { state, qiGained: 0, consumed: 0, path };
    const consumed = Math.ceil(gain / item.qiGain);
    const skill = state.skills.soulCultivation;
    const xp = skill.xp + gain;
    return {
      state: {
        ...state,
        skills: { ...state.skills, soulCultivation: { ...skill, xp } },
        paths: advanceSoulPath(state.paths, levelFromXp(xp)),
        inventory: removeItemFromInventory(state.inventory, itemId, consumed),
      },
      qiGained: gain, consumed, path,
    };
  }

  const qiGained = item.qiGain * toConsume;
  const prevPath = state.paths[path];
  let nextStageIndex = prevPath.stageIndex;
  let nextEssence = prevPath.essence + qiGained;
  let extraBreakthroughs = 0;

  const pathStages = getPathStages(path);
  while (nextStageIndex < pathStages.length - 1) {
    const curStage = getPathStage(path, nextStageIndex);
    if (!curStage.autoBreakthrough || nextEssence < curStage.qiRequired) break;
    nextEssence = Math.max(0, nextEssence - curStage.qiRequired);
    nextStageIndex += 1;
    extraBreakthroughs += 1;
  }

  return {
    state: {
      ...state,
      paths: {
        ...state.paths,
        [path]: {
          ...prevPath,
          stageIndex: nextStageIndex,
          essence: nextEssence,
        },
      },
      stats: {
        ...state.stats,
        totalBreakthroughs: state.stats.totalBreakthroughs + extraBreakthroughs,
      },
      inventory: removeItemFromInventory(state.inventory, itemId, toConsume),
    },
    qiGained,
    consumed: toConsume,
    path,
  };
}

export function sellInventoryItem(
  state: GameState,
  itemId: string,
  count: number
): { state: GameState; stonesGained: number } {
  if (state.lockedItems[itemId]) return { state, stonesGained: 0 };
  const owned = state.inventory[itemId] ?? 0;
  const toSell = Math.min(owned, Math.max(0, Math.floor(count)));
  if (toSell <= 0) return { state, stonesGained: 0 };
  const item = ITEMS[itemId];
  if (!item) return { state, stonesGained: 0 };

  const stonesGained = item.sellValue * toSell;
  return {
    state: {
      ...state,
      spiritStones: state.spiritStones + stonesGained,
      inventory: removeItemFromInventory(state.inventory, itemId, toSell),
      stats: {
        ...state.stats,
        totalSpiritStonesEarned: state.stats.totalSpiritStonesEarned + stonesGained,
      },
    },
    stonesGained,
  };
}

export function toggleLockItem(state: GameState, itemId: string): GameState {
  const nextLocked = { ...state.lockedItems };
  if (nextLocked[itemId]) delete nextLocked[itemId];
  else nextLocked[itemId] = true;
  return { ...state, lockedItems: nextLocked };
}

export function buyShopUpgrade(
  state: GameState,
  upgradeId: string,
  quantity = 1
): { state: GameState; error?: string; purchasedCount?: number } {
  const upgrade = SHOP_UPGRADES.find((u) => u.id === upgradeId);
  if (!upgrade) return { state, error: 'Upgrade not found.' };

  const owned = state.shopPurchases[upgradeId] ?? 0;
  if (upgrade.effect.grantItem && state.soulForging.scriptures.includes(upgrade.effect.grantItem.itemId)) {
    return { state, error: 'Mind Scripture already discovered.' };
  }
  if (owned >= upgrade.maxPurchases) return { state, error: 'Already purchased maximum rank.' };
  if (
    upgrade.effect.unlockLoadoutIndex !== undefined &&
    state.loadouts[upgrade.effect.unlockLoadoutIndex]?.unlocked
  ) {
    return { state, error: 'This Loadout is already unlocked!' };
  }
  if (
    upgrade.effect.unlockUtilitySlotIndex !== undefined &&
    state.unlockedUtilitySlots >= upgrade.effect.unlockUtilitySlotIndex
  ) {
    return { state, error: 'This Utility Slot is already unlocked!' };
  }
  if (
    upgrade.effect.unlockSkillUtilitySlotIndex !== undefined &&
    state.unlockedSkillUtilitySlots >= upgrade.effect.unlockSkillUtilitySlotIndex
  ) {
    return { state, error: 'This Skill Utility Slot is already unlocked!' };
  }
  if (
    upgrade.effect.grantItem &&
    ITEMS[upgrade.effect.grantItem.itemId]?.category === 'body_manual' &&
    state.unlockedBodyManuals?.includes(upgrade.effect.grantItem.itemId)
  ) {
    return { state, error: 'You have already unlocked this Body Refining Manual!' };
  }
  if (
    upgrade.effect.grantItem &&
    ITEMS[upgrade.effect.grantItem.itemId]?.category === 'qi_manual' &&
    state.unlockedQiManuals?.includes(upgrade.effect.grantItem.itemId)
  ) {
    return { state, error: 'You have already unlocked this Qi Cultivation Manual!' };
  }
  if (
    upgrade.requiresUpgradeId &&
    (state.shopPurchases[upgrade.requiresUpgradeId] ?? 0) < 1
  ) {
    return { state, error: 'Requires previous pavilion tier first.' };
  }
  if (
    upgrade.requiresWorldRealm &&
    !isWorldRealmUnlocked(state.worldRealm, upgrade.requiresWorldRealm)
  ) {
    return {
      state,
      error: `Ascend to the ${WORLD_REALMS[upgrade.requiresWorldRealm].name} to purchase this treasure.`,
    };
  }
  if (
    upgrade.requiresSkillLevel &&
    getSkillLevel(state, upgrade.requiresSkillLevel.skill) < upgrade.requiresSkillLevel.level
  ) {
    return {
      state,
      error: `Requires ${SKILLS[upgrade.requiresSkillLevel.skill].name} Level ${upgrade.requiresSkillLevel.level}.`,
    };
  }

  const batch = getUpgradeBatchCost(upgrade, owned, Math.max(1, quantity));
  if (batch.count <= 0) return { state, error: 'Already purchased maximum rank.' };
  if (state.spiritStones < batch.stones) return { state, error: 'Not enough Spirit Stones.' };
  for (const ic of batch.items) {
    if ((state.inventory[ic.itemId] ?? 0) < ic.qty) {
      const itemName = ITEMS[ic.itemId]?.name ?? ic.itemId;
      return { state, error: `Requires ${ic.qty}× ${itemName}.` };
    }
  }

  let nextInventory = state.inventory;
  for (const ic of batch.items) {
    nextInventory = removeItemFromInventory(nextInventory, ic.itemId, ic.qty);
  }

  let nextItemsObtained = state.stats.itemsObtained;
  let nextUnlockedManuals = state.unlockedBodyManuals ?? [STARTER_BODY_MANUAL_ID];
  let nextUnlockedQiManuals = state.unlockedQiManuals ?? [STARTER_QI_MANUAL_ID];
  if (upgrade.effect.grantItem) {
    const grantId = upgrade.effect.grantItem.itemId;
    const grantQty = upgrade.effect.grantItem.qty * batch.count;
    if (ITEMS[grantId]?.mindScripture) {
      state = { ...state, soulForging: { ...state.soulForging, scriptures: [...state.soulForging.scriptures, grantId] } };
      nextItemsObtained = { ...nextItemsObtained, [grantId]: 1 };
    } else if (ITEMS[grantId]?.category === 'body_manual') {
      if (!nextUnlockedManuals.includes(grantId)) {
        nextUnlockedManuals = [...nextUnlockedManuals, grantId];
      }
      nextItemsObtained = {
        ...nextItemsObtained,
        [grantId]: Math.max(1, nextItemsObtained[grantId] ?? 0),
      };
    } else if (ITEMS[grantId]?.category === 'qi_manual') {
      if (!nextUnlockedQiManuals.includes(grantId)) {
        nextUnlockedQiManuals = [...nextUnlockedQiManuals, grantId];
      }
      nextItemsObtained = {
        ...nextItemsObtained,
        [grantId]: Math.max(1, nextItemsObtained[grantId] ?? 0),
      };
    } else {
      nextInventory = {
        ...nextInventory,
        [grantId]: (nextInventory[grantId] ?? 0) + grantQty,
      };
      nextItemsObtained = {
        ...nextItemsObtained,
        [grantId]: (nextItemsObtained[grantId] ?? 0) + grantQty,
      };
    }
  }

  let nextLoadouts = state.loadouts;
  if (upgrade.effect.unlockLoadoutIndex !== undefined) {
    const idx = upgrade.effect.unlockLoadoutIndex;
    nextLoadouts = state.loadouts.map((l, i) => (i === idx ? { ...l, unlocked: true } : l));
  }

  let nextUtilitySlots = state.unlockedUtilitySlots;
  if (upgrade.effect.unlockUtilitySlotIndex !== undefined) {
    nextUtilitySlots = Math.max(nextUtilitySlots, upgrade.effect.unlockUtilitySlotIndex);
  }

  let nextSkillUtilitySlots = state.unlockedSkillUtilitySlots;
  if (upgrade.effect.unlockSkillUtilitySlotIndex !== undefined) {
    nextSkillUtilitySlots = Math.max(
      nextSkillUtilitySlots,
      upgrade.effect.unlockSkillUtilitySlotIndex
    );
  }

  return {
    purchasedCount: batch.count,
    state: {
      ...state,
      spiritStones: state.spiritStones - batch.stones,
      inventory: nextInventory,
      unlockedBodyManuals: nextUnlockedManuals,
      unlockedQiManuals: nextUnlockedQiManuals,
      loadouts: nextLoadouts,
      unlockedUtilitySlots: nextUtilitySlots,
      unlockedSkillUtilitySlots: nextSkillUtilitySlots,
      shopPurchases: {
        ...state.shopPurchases,
        [upgradeId]: owned + batch.count,
      },
      stats: {
        ...state.stats,
        itemsObtained: nextItemsObtained,
      },
    },
  };
}

export function spendMasteryPoolOnAction(
  state: GameState,
  skill: NonCombatSkillId,
  actionId: string
): { state: GameState; error?: string } {
  const skillState = state.skills[skill];
  const currentXp = skillState.mastery[actionId] ?? 0;
  const currentLevel = levelFromXp(currentXp);
  if (currentLevel >= MAX_LEVEL) return { state, error: 'Action Mastery is already at Level 99.' };
  const needed = xpForLevel(currentLevel + 1) - currentXp;
  if (skillState.masteryPoolXp < needed) return { state, error: 'Not enough Mastery Pool XP.' };

  return {
    state: {
      ...state,
      skills: {
        ...state.skills,
        [skill]: {
          ...skillState,
          masteryPoolXp: skillState.masteryPoolXp - needed,
          mastery: {
            ...skillState.mastery,
            [actionId]: currentXp + needed,
          },
        },
      },
    },
  };
}

export interface BreakthroughOutcome {
  state: GameState;
  path: DaoPathId;
  succeeded: boolean;
  blockedByAscensionQuest?: boolean;
  rolledChance: number;
  roll: number;
  rerolled?: boolean;
  newStageTitle?: string;
  essenceLost?: number;
  reserveSavedPct?: number;
  insightGained?: number;
  consumedItems?: string[];
  events: GameEvent[];
}

export function toggleAutoSwitchBodyMethod(state: GameState): GameState {
  return {
    ...state,
    autoSwitchBodyMethod: !state.autoSwitchBodyMethod,
  };
}

export function toggleAutoBreakthrough(state: GameState, path: DaoPathId): GameState {
  return {
    ...state,
    autoBreakthroughEnabled: {
      ...state.autoBreakthroughEnabled,
      [path]: !state.autoBreakthroughEnabled[path],
    },
  };
}

export function setBreakthroughSlotItem(
  state: GameState,
  path: DaoPathId,
  slotIndex: number,
  itemId: string | null
): GameState {
  const current = state.breakthroughLoadouts?.[path] ?? emptyBreakthroughLoadout();
  if (slotIndex < 0 || slotIndex >= 8) return state;
  const next = [...current];
  // Prevent duplicate prep types across generic slots by clearing any other slot of the same type
  if (itemId) {
    const targetType = ITEMS[itemId]?.breakthroughPrep?.slot;
    if (targetType) {
      for (let i = 0; i < next.length; i++) {
        if (i !== slotIndex && next[i] && ITEMS[next[i]!]?.breakthroughPrep?.slot === targetType) {
          next[i] = null;
        }
      }
    }
  }
  next[slotIndex] = itemId;
  return {
    ...state,
    breakthroughLoadouts: {
      ...state.breakthroughLoadouts,
      [path]: next,
    },
  };
}

export function attemptPathBreakthrough(
  state: GameState,
  path: DaoPathId,
  slottedItemIds: BreakthroughLoadout = [],
  rng: () => number = Math.random
): BreakthroughOutcome {
  const stages = getPathStages(path);
  const pathState = state.paths[path];
  if (path === 'soul' || pathState.stageIndex >= stages.length - 1) {
    return { state, path, succeeded: false, rolledChance: 100, roll: 0, events: [] };
  }

  const currentStage = getPathStage(path, pathState.stageIndex);
  const nextStage = getPathStage(path, pathState.stageIndex + 1);

  if (!isWorldRealmUnlocked(state.worldRealm, nextStage.worldRealm)) {
    const targetPlaneName = WORLD_REALMS[nextStage.worldRealm].name;
    return {
      state,
      path,
      succeeded: false,
      blockedByAscensionQuest: true,
      rolledChance: 0,
      roll: 100,
      events: [
        {
          id: `asc-gate-${path}-${Date.now()}`,
          kind: 'warning',
          title: 'Ascension Quest Required',
          detail: `Complete the Ascension Questline to enter the ${targetPlaneName} before advancing ${DAO_PATHS[path].name} further!`,
        },
      ],
    };
  }

  if (pathState.essence < currentStage.qiRequired) {
    return { state, path, succeeded: false, rolledChance: 0, roll: 100, events: [] };
  }

  const breakdown = getBreakthroughBreakdown(state, path, slottedItemIds);
  let nextInv = { ...state.inventory };
  const consumedItems: string[] = [];
  const consumedTypes = new Set<string>();
  const slotStatuses = getBreakthroughSlotStatuses(state);

  // Consume 1 of each valid equipped breakthrough prep item across unlocked generic slots
  for (let i = 0; i < slotStatuses.length; i++) {
    if (!slotStatuses[i].unlocked) continue;
    const itemId = slottedItemIds[i];
    if (!itemId || (nextInv[itemId] ?? 0) <= 0) continue;
    const item = ITEMS[itemId];
    if (!item?.breakthroughPrep) continue;
    if (!isBreakthroughItemValidForStage(item, currentStage)) continue;
    if (consumedTypes.has(item.breakthroughPrep.slot)) continue;
    consumedTypes.add(item.breakthroughPrep.slot);
    nextInv = removeItemFromInventory(nextInv, itemId, 1);
    consumedItems.push(itemId);
  }

  let roll = rng() * 100;
  let succeeded = roll <= breakdown.totalChance;
  let rerolled = false;

  // Auspicious Omen: RNG Manipulation grants a second roll on failure!
  if (!succeeded && breakdown.hasRerollOmen) {
    rerolled = true;
    roll = rng() * 100;
    succeeded = roll <= breakdown.totalChance;
  }

  if (succeeded) {
    const surplus = Math.max(0, pathState.essence - breakdown.channeledReserve);
    const nextState: GameState = {
      ...state,
      paths: {
        ...state.paths,
        [path]: {
          stageIndex: pathState.stageIndex + 1,
          essence: surplus,
          insightBonus: 0,
        },
      },
      inventory: nextInv,
      stats: {
        ...state.stats,
        totalBreakthroughs: state.stats.totalBreakthroughs + 1,
      },
    };
    const newStats = getPlayerCombatStats(nextState);
    nextState.currentHp = newStats.maxHp;

    return {
      state: nextState,
      path,
      succeeded: true,
      rolledChance: breakdown.totalChance,
      roll,
      rerolled,
      consumedItems,
      newStageTitle: nextStage.fullTitle,
      events: [
        {
          id: `bt-${path}-${Date.now()}`,
          kind: 'breakthrough',
          title: `${DAO_PATHS[path].name} Breakthrough: ${nextStage.fullTitle}!`,
          detail: rerolled
            ? `Your Auspicious Omen reversed fate on a second roll! ${nextStage.flavor}`
            : nextStage.flavor,
        },
      ],
    };
  }

  // On failure, the entire accumulated reserve shatters (including all reserve multiples).
  // Fail protection (Feast / Relic / Puppet, max 90%) preserves only a share of 1x required reserve,
  // so reserve multiple bonuses always vanish until the player accumulates 2x+ again.
  const retainRatio = breakdown.failureReserveSavePct / 100;
  const protectedBase = Math.min(pathState.essence, currentStage.qiRequired);
  const nextEssence = Math.floor(protectedBase * retainRatio);
  const essenceLost = Math.max(0, pathState.essence - nextEssence);
  const insightGained = breakdown.failureInsightBonus;

  const nextState: GameState = {
    ...state,
    paths: {
      ...state.paths,
      [path]: {
        ...pathState,
        essence: nextEssence,
        insightBonus: Math.min(20, pathState.insightBonus + insightGained),
      },
    },
    inventory: nextInv,
  };

  return {
    state: nextState,
    path,
    succeeded: false,
    rolledChance: breakdown.totalChance,
    roll,
    rerolled,
    essenceLost,
    reserveSavedPct: breakdown.failureReserveSavePct,
    insightGained,
    consumedItems,
    events: [
      {
        id: `bt-fail-${path}-${Date.now()}`,
        kind: 'warning',
        title: `${DAO_PATHS[path].name} Breakthrough Failed`,
        detail:
          breakdown.failureReserveSavePct > 0
            ? `Protection preserved ${breakdown.failureReserveSavePct}% of your reserve; regather the rest (+${insightGained}% Dao Insight).`
            : `${DAO_PATHS[path].essenceName} reserve shattered - regather your reserve to attempt again (+${insightGained}% Dao Insight).`,
      },
    ],
  };
}

export function attuneDivinationOmen(
  state: GameState,
  itemId: string,
  useShard = false
): { state: GameState; error?: string; events: GameEvent[] } {
  const offer = DIVINATION_OMEN_OFFERINGS.find((o) => o.itemId === itemId);
  if (!offer) return { state, error: 'Unknown Auspicious Omen.', events: [] };
  if (!isWorldRealmUnlocked(state.worldRealm, offer.worldRealm)) {
    return {
      state,
      error: `Ascend to ${WORLD_REALMS[offer.worldRealm].name} to attune this Omen.`,
      events: [],
    };
  }
  const divLvl = getSkillLevel(state, 'divination');
  if (divLvl < offer.levelReq) {
    return { state, error: `Requires Divination Lv ${offer.levelReq}.`, events: [] };
  }
  const shard = useShard && offer.fateShard;
  if (useShard && (!shard || !state.inventory[shard])) {
    return { state, error: 'Missing the required Fate Shards.', events: [] };
  }
  if (!shard && state.starlightMotes < offer.moteCost) {
    return { state, error: `Requires ${offer.moteCost} Starlight Motes.`, events: [] };
  }
  const maxSlots = getMaxInventorySlots(state);
  const inventory = shard ? removeItemFromInventory(state.inventory, shard, 1) : state.inventory;
  const added = addItemToInventory(inventory, itemId, 1, maxSlots);
  if (!added.added) {
    return { state, error: 'Spatial Ring is full.', events: [] };
  }
  const item = ITEMS[itemId];
  return {
    state: {
      ...state,
      starlightMotes: state.starlightMotes - (shard ? 0 : offer.moteCost),
      inventory: added.inventory,
      stats: {
        ...state.stats,
        itemsObtained: {
          ...state.stats.itemsObtained,
          [itemId]: (state.stats.itemsObtained[itemId] ?? 0) + 1,
        },
      },
    },
    events: [
      {
        id: `omen-${itemId}-${Date.now()}`,
        kind: 'info',
        title: `Attuned ${item.name}`,
        detail: 'Equip it in the Auspicious Omen slot of any Breakthrough Chamber.',
      },
    ],
  };
}

export function giveQuestStepItem(
  state: GameState,
  questId: string
): { state: GameState; events: GameEvent[]; error?: string } {
  const quest = getQuest(questId);
  if (!quest) return { state, events: [], error: 'Quest not found.' };

  const stepState = getQuestStepState(state, quest);
  if (!stepState.unlocked || stepState.completed) {
    return { state, events: [], error: 'Quest is not currently active.' };
  }

  const activeStep = stepState.steps[stepState.activeStepIndex];
  if (!activeStep || activeStep.progress.objective.type !== 'give_item') {
    return { state, events: [], error: 'Current step does not require an item turn-in.' };
  }

  const obj = activeStep.progress.objective;
  if ((state.inventory[obj.itemId] ?? 0) < obj.count) {
    return { state, events: [], error: `Need ${obj.count}x ${getItem(obj.itemId).name}.` };
  }

  const nextInv = removeItemFromInventory(state.inventory, obj.itemId, obj.count);
  return {
    state: {
      ...state,
      inventory: nextInv,
      questStepProgress: {
        ...state.questStepProgress,
        [quest.id]: stepState.activeStepIndex + 1,
      },
    },
    events: [
      {
        id: `q-give-${quest.id}-${Date.now()}`,
        kind: 'quest',
        title: `Delivered ${obj.count}× ${getItem(obj.itemId).name}`,
        detail: `Advanced "${quest.title}" to the next step.`,
      },
    ],
  };
}

export function claimQuestReward(
  state: GameState,
  questId: string
): { state: GameState; events: GameEvent[]; ascendedTo?: string; error?: string } {
  const quest = getQuest(questId);
  if (!quest) return { state, events: [], error: 'Quest not found.' };
  if (!isQuestReadyToClaim(state, quest)) {
    return { state, events: [], error: 'Complete all steps in this quest first.' };
  }

  const events: GameEvent[] = [];
  let nextInv = { ...state.inventory };
  const nextItemsObtained = { ...state.stats.itemsObtained };
  const nextStones = state.spiritStones + (quest.reward.spiritStones ?? 0);
  let nextWorldRealm = state.worldRealm;
  let nextPaths = { ...state.paths };
  let nextLoadouts = state.loadouts;
  let nextBreakthroughs = state.stats.totalBreakthroughs;
  let ascendedTo: string | undefined;

  if (quest.reward.unlockLoadoutIndex !== undefined) {
    const idx = quest.reward.unlockLoadoutIndex;
    nextLoadouts = state.loadouts.map((l, i) => (i === idx ? { ...l, unlocked: true } : l));
  }

  if (quest.reward.ascendsToWorldRealm) {
    const targetWorld = quest.reward.ascendsToWorldRealm;
    const currentCultStage = getPathStage('cultivation', state.paths.cultivation.stageIndex);
    const entryStageIdx = WORLD_REALMS[targetWorld].stageRange[0];
    nextWorldRealm = targetWorld;
    nextPaths = {
      ...nextPaths,
      cultivation: {
        stageIndex: entryStageIdx,
        essence: Math.max(0, state.paths.cultivation.essence - currentCultStage.qiRequired),
        insightBonus: 0,
      },
    };
    nextBreakthroughs += 1;
    ascendedTo = WORLD_REALMS[targetWorld].name;

    events.push({
      id: `ascend-${targetWorld}-${Date.now()}`,
      kind: 'breakthrough',
      title: `Ascended to the ${WORLD_REALMS[targetWorld].name}!`,
      detail: 'New cultivation stages, hunting zones, materials, and recipes are now unlocked!',
    });
  } else {
    events.push({
      id: `quest-${quest.id}-${Date.now()}`,
      kind: 'quest',
      title: `Quest Completed: ${quest.title}`,
      detail: quest.reward.spiritStones
        ? `Claimed +${quest.reward.spiritStones.toLocaleString()} Spirit Stones and rewards.`
        : 'Claimed quest rewards.',
    });
  }

  const tempStateForSlots: GameState = {
    ...state,
    worldRealm: nextWorldRealm,
    paths: nextPaths,
  };
  const maxSlots = getMaxInventorySlots(tempStateForSlots);

  let nextUnlockedManuals = [...(state.unlockedBodyManuals ?? [STARTER_BODY_MANUAL_ID])];
  let nextUnlockedQiManuals = [...(state.unlockedQiManuals ?? [STARTER_QI_MANUAL_ID])];
  if (quest.reward.items) {
    for (const rewardItem of quest.reward.items) {
      if (ITEMS[rewardItem.itemId]?.category === 'body_manual') {
        if (!nextUnlockedManuals.includes(rewardItem.itemId)) {
          nextUnlockedManuals.push(rewardItem.itemId);
        }
        nextItemsObtained[rewardItem.itemId] = Math.max(
          1,
          nextItemsObtained[rewardItem.itemId] ?? 0
        );
        continue;
      }
      if (ITEMS[rewardItem.itemId]?.category === 'qi_manual') {
        if (!nextUnlockedQiManuals.includes(rewardItem.itemId)) {
          nextUnlockedQiManuals.push(rewardItem.itemId);
        }
        nextItemsObtained[rewardItem.itemId] = Math.max(
          1,
          nextItemsObtained[rewardItem.itemId] ?? 0
        );
        continue;
      }
      const added = addItemToInventory(
        nextInv,
        rewardItem.itemId,
        rewardItem.qty,
        Math.max(maxSlots, Object.keys(nextInv).length + quest.reward.items.length)
      );
      nextInv = added.inventory;
      nextItemsObtained[rewardItem.itemId] =
        (nextItemsObtained[rewardItem.itemId] ?? 0) + rewardItem.qty;
    }
  }

  const nextState: GameState = {
    ...state,
    worldRealm: nextWorldRealm,
    paths: nextPaths,
    unlockedBodyManuals: nextUnlockedManuals,
    unlockedQiManuals: nextUnlockedQiManuals,
    loadouts: nextLoadouts,
    spiritStones: nextStones,
    inventory: nextInv,
    completedQuestIds: [...state.completedQuestIds, quest.id],
    questStepProgress: {
      ...state.questStepProgress,
      [quest.id]: quest.steps.length,
    },
    stats: {
      ...state.stats,
      totalSpiritStonesEarned:
        state.stats.totalSpiritStonesEarned + (quest.reward.spiritStones ?? 0),
      totalBreakthroughs: nextBreakthroughs,
      itemsObtained: nextItemsObtained,
    },
  };

  if (quest.reward.ascendsToWorldRealm) {
    const newStats = getPlayerCombatStats(nextState);
    nextState.currentHp = newStats.maxHp;
  }

  return { state: nextState, events, ascendedTo };
}
