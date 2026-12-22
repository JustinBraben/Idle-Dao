import { resolveBodyMethodId, STARTER_BODY_MANUAL_ID } from '../data/bodyRefining';
import { getQiManualIdForAction, STARTER_QI_MANUAL_ID } from '../data/qiCultivation';
import { createInitialSoulForgingState, PROJECTION_REALMS, SCRIPTURES, SOUL_THRESHOLDS, soulStageIndex } from '../data/soulForging';
import { levelFromXp } from './xp';
import { emptyBreakthroughLoadout } from '../data/breakthrough';
import { ITEMS } from '../data/items';
import { getRealmStage, REALMS } from '../data/realms';
import { emptySkillLoadoutGear, EQUIPABLE_SKILL_IDS } from '../data/skillGear';
import {
  ActiveAction,
  BeastEnclosureState,
  CharacterLoadout,
  CombatStance,
  EquipableSkillId,
  EquippedGear,
  FarmingPlotState,
  GameState,
  SkillEquipmentMap,
  SkillLoadoutSlot,
  SlaughterTaskState,
  WorldRealmId,
} from '../types/game';
import {
  createInitialBeastEnclosures,
  createInitialFarmingPlots,
} from './passive';
import {
  createInitialSlaughterTasks,
  SLAUGHTER_MASTER_MAP,
  toLegacySlaughterTask,
} from '../data/slaughter';
import { getQiSpell } from '../data/spells';
import { createDefaultRingConfig } from './ring';
import {
  createDefaultLoadouts,
  createInitialState,
  emptyEquippedGear,
  SAVE_VERSION,
} from './state';

export const STORAGE_KEY = 'idle_dao_save_v1';

export function saveGameToStorage(state: GameState): boolean {
  try {
    const payload: GameState = {
      ...state,
      lastSavedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function migrateEquippedGear(
  rawEq: Record<string, string | null | undefined>,
  legacyArrayId?: string | null,
  legacyPuppetId?: string | null
): EquippedGear {
  const eq = emptyEquippedGear();
  eq.mainHand = rawEq.mainHand ?? rawEq.weapon ?? null;
  eq.offHand = rawEq.offHand ?? null;
  eq.head = rawEq.head ?? null;
  eq.chest = rawEq.chest ?? rawEq.body ?? null;
  eq.legs = rawEq.legs ?? null;
  eq.boots = rawEq.boots ?? null;
  eq.talismanPouch = rawEq.talismanPouch ?? rawEq.talisman ?? null;
  eq.arrayPlate = rawEq.arrayPlate ?? legacyArrayId ?? null;
  eq.consumable = rawEq.consumable ?? null;
  eq.companion = rawEq.companion ?? legacyPuppetId ?? null;
  eq.utility1 = rawEq.utility1 ?? rawEq.ring ?? null;
  eq.utility2 = rawEq.utility2 ?? null;
  eq.utility3 = rawEq.utility3 ?? null;

  // Migrate any puppet previously slotted into utility1/2/3 cleanly into the dedicated companion slot
  for (const uSlot of ['utility1', 'utility2', 'utility3'] as const) {
    const id = eq[uSlot];
    if (id && ITEMS[id]?.slot === 'companion') {
      if (!eq.companion) {
        eq.companion = id;
      }
      eq[uSlot] = null;
    }
  }
  return eq;
}

const VALID_STANCES: CombatStance[] = [
  'aggressive',
  'defensive',
  'bulwark',
  'channeling',
  'rapid',
  'accurate',
];

function restoreSoulForging(raw: unknown): GameState['soulForging'] {
  const soul = createInitialSoulForgingState();
  if (!raw || typeof raw !== 'object') return soul;
  const saved = raw as Partial<GameState['soulForging']>;
  const abyss = saved.innerAbyss;
  const clamp = (value: unknown, max = Number.MAX_SAFE_INTEGER) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : 0;
  const cleared = Math.floor(clamp(abyss?.highestLayerCleared, 33));
  soul.innerAbyss.highestLayerCleared = cleared;
  if (abyss && (abyss.startingCheckpoint === 12 || abyss.startingCheckpoint === 23) && abyss.startingCheckpoint <= cleared + 1) {
    soul.innerAbyss.startingCheckpoint = abyss.startingCheckpoint;
  }
  // Legacy three-path saves already synchronized their summed level to skills.soulCultivation.xp.
  if (saved.damage === undefined) return soul;
  soul.damage = clamp(saved.damage, 100);
  soul.injured = soul.damage >= 100 || (soul.damage > 0 && saved.injured === true);
  soul.autoThreshold = saved.autoThreshold !== false;
  soul.preferredThreshold = SOUL_THRESHOLDS.find(value => value === saved.preferredThreshold);
  soul.autoResume = saved.autoResume !== false;
  soul.upgradeLevel = Math.floor(clamp(saved.upgradeLevel, 10));
  soul.successes = Math.floor(clamp(saved.successes));
  soul.lastReward = typeof saved.lastReward === 'string' ? saved.lastReward : '';
  soul.scriptures = SCRIPTURES.filter((s) => s.tier === 1 || (Array.isArray(saved.scriptures) && saved.scriptures.includes(s.id))).map(s => s.id);
  if (saved.equippedScripture && soul.scriptures.includes(saved.equippedScripture)) soul.equippedScripture = saved.equippedScripture;
  soul.completedMissions = PROJECTION_REALMS.filter(m => Array.isArray(saved.completedMissions) && saved.completedMissions.includes(m.id)).map(m => m.id);
  if (abyss) {
    const a = soul.innerAbyss;
    a.mode = abyss.mode === 'farm' && cleared > 0 ? 'farm' : 'push';
    a.farmLayer = Math.max(1, Math.floor(clamp(abyss.farmLayer, cleared)));
    a.currentLayer = a.mode === 'farm' ? a.farmLayer : Math.max(a.startingCheckpoint, Math.floor(clamp(abyss.currentLayer, Math.min(33, cleared + 1))));
    a.enemyIndex = a.currentLayer % 11 === 0 ? 3 : Math.floor(clamp(abyss.enemyIndex, 2));
    for (const key of ['hp', 'lashMs', 'attackMs', 'castMs', 'stunMs', 'debuffMs', 'pierceMs', 'lockMs', 'kills'] as const) {
      a[key] = clamp(abyss[key]);
    }
    a.attacks = Math.floor(clamp(abyss.attacks, 3));
    a.castIndex = Math.floor(clamp(abyss.castIndex));
    // Older saves advanced the fixed rotation immediately after a skill landed.
    a.debuffSkillIndex = Math.floor(clamp(abyss.debuffSkillIndex ?? a.castIndex - 1));
    a.lastHit = typeof abyss.lastHit === 'string' ? abyss.lastHit : '';
  }
  soul.clones.forEach((clone, i) => {
    const old = saved.clones?.[i];
    if (!old) return;
    clone.mission = PROJECTION_REALMS.find(m => m.id === old.mission)?.id ?? null;
    // Before individual dispatch, every assigned clone ran during projection.
    clone.dispatched = !!clone.mission && old.dispatched !== false;
    clone.elapsedMs = clamp(old.elapsedMs, 65000);
    clone.reformMs = clamp(old.reformMs, 10000);
    clone.result = typeof old.result === 'string' ? old.result : '';
  });
  return soul;
}

export function migrateSaveState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.version !== 'number') return null;

  const fresh = createInitialState();

  // Merge skills cleanly (carrying over legacy meditation -> qiCultivation,
  // swordsmanship/qiMight -> might/qiArts, bodyRefining -> fortitude!)
  const mergedSkills = { ...fresh.skills };
  if (obj.skills && typeof obj.skills === 'object') {
    const rawSkills = obj.skills as Record<string, Partial<GameState['skills']['qiCultivation']>>;
    for (const key of Object.keys(fresh.skills) as Array<keyof GameState['skills']>) {
      const incoming = rawSkills[key];
      if (incoming && typeof incoming === 'object') {
        mergedSkills[key] = {
          xp: typeof incoming.xp === 'number' ? incoming.xp : fresh.skills[key].xp,
          masteryPoolXp:
            typeof incoming.masteryPoolXp === 'number' ? incoming.masteryPoolXp : 0,
          mastery:
            incoming.mastery && typeof incoming.mastery === 'object'
              ? { ...incoming.mastery }
              : {},
        };
      }
    }
    if (!rawSkills.qiCultivation && rawSkills.meditation) {
      mergedSkills.qiCultivation = {
        xp: rawSkills.meditation.xp ?? 0,
        masteryPoolXp: rawSkills.meditation.masteryPoolXp ?? 0,
        mastery: { ...(rawSkills.meditation.mastery ?? {}) },
      };
    }
    if (!rawSkills.might && (rawSkills.swordsmanship || rawSkills.qiMight)) {
      mergedSkills.might = {
        xp: Math.max(rawSkills.swordsmanship?.xp ?? 0, rawSkills.qiMight?.xp ?? 0),
        masteryPoolXp: 0,
        mastery: {},
      };
    }
    if (!rawSkills.qiArts && rawSkills.qiMight) {
      mergedSkills.qiArts = {
        xp: rawSkills.qiMight.xp ?? 0,
        masteryPoolXp: 0,
        mastery: {},
      };
    }
    if (!rawSkills.fortitude && rawSkills.bodyRefining) {
      mergedSkills.fortitude = {
        xp: rawSkills.bodyRefining.xp ?? 0,
        masteryPoolXp: 0,
        mastery: {},
      };
    }
  }

  // Migrate paths
  const paths = {
    cultivation: { ...fresh.paths.cultivation },
    body: { ...fresh.paths.body },
    soul: { ...fresh.paths.soul },
  };
  if (obj.paths && typeof obj.paths === 'object') {
    const rawPaths = obj.paths as Partial<GameState['paths']>;
    (['cultivation', 'body', 'soul'] as const).forEach((p) => {
      const inc = rawPaths[p];
      if (inc && typeof inc === 'object') {
        paths[p] = {
          stageIndex: Math.max(0, Math.min(REALMS.length - 1, Math.floor(inc.stageIndex ?? 0))),
          essence: Math.max(0, Number(inc.essence ?? 0)),
          insightBonus: Math.max(0, Number(inc.insightBonus ?? 0)),
        };
      }
    });
  } else if (typeof obj.realmIndex === 'number') {
    paths.cultivation = {
      stageIndex: Math.max(0, Math.min(REALMS.length - 1, Math.floor(obj.realmIndex))),
      essence: typeof obj.currentQi === 'number' ? Math.max(0, obj.currentQi) : 0,
      insightBonus:
        typeof obj.breakthroughInsightBonus === 'number' ? obj.breakthroughInsightBonus : 0,
    };
  }

  let worldRealm: WorldRealmId = fresh.worldRealm;
  if (obj.worldRealm === 'mortal' || obj.worldRealm === 'immortal' || obj.worldRealm === 'divine') {
    worldRealm = obj.worldRealm;
  } else {
    worldRealm = getRealmStage(paths.cultivation.stageIndex).worldRealm;
  }

  // Migrate loadouts to 11-slot EquippedGear
  let loadouts: CharacterLoadout[] = createDefaultLoadouts();
  if (Array.isArray(obj.loadouts) && obj.loadouts.length > 0) {
    const rawLoadouts = obj.loadouts as Array<{
      name?: string;
      unlocked?: boolean;
      equipped?: Record<string, string | null | undefined>;
      equippedPillId?: string | null;
      activeArrayId?: string | null;
      activePuppetId?: string | null;
    }>;
    loadouts = createDefaultLoadouts().map((def, idx) => {
      const inc = rawLoadouts[idx];
      if (!inc) return def;
      return {
        id: idx,
        name: typeof inc.name === 'string' && inc.name.trim() ? inc.name : def.name,
        unlocked: idx === 0 ? true : Boolean(inc.unlocked),
        equipped: migrateEquippedGear(
          inc.equipped ?? {},
          inc.activeArrayId,
          inc.activePuppetId
        ),
        equippedPillId: inc.equippedPillId ?? null,
      };
    });
  } else if (obj.equipped && typeof obj.equipped === 'object') {
    loadouts[0] = {
      ...loadouts[0],
      equipped: migrateEquippedGear(obj.equipped as Record<string, string | null | undefined>),
      equippedPillId:
        typeof obj.equippedPillId === 'string' ? obj.equippedPillId : loadouts[0].equippedPillId,
    };
  }

  const activeLoadoutIndex =
    typeof obj.activeLoadoutIndex === 'number' && loadouts[obj.activeLoadoutIndex]?.unlocked
      ? obj.activeLoadoutIndex
      : 0;

  // Migrate skillEquipment (supports both legacy flat map and new per-skill 9-slot map!)
  const skillEquipment: SkillEquipmentMap = {};
  const equipableSet = new Set<string>(EQUIPABLE_SKILL_IDS);
  if (obj.skillEquipment && typeof obj.skillEquipment === 'object') {
    const rawEq = obj.skillEquipment as Record<string, unknown>;
    for (const [k, v] of Object.entries(rawEq)) {
      if (equipableSet.has(k) && v && typeof v === 'object') {
        const skillKey = k as EquipableSkillId;
        const base = emptySkillLoadoutGear();
        const rawSlotObj = v as Record<string, unknown>;
        for (const slotKey of Object.keys(base) as SkillLoadoutSlot[]) {
          if (typeof rawSlotObj[slotKey] === 'string') {
            base[slotKey] = rawSlotObj[slotKey] as string;
          }
        }
        skillEquipment[skillKey] = base;
      } else if (typeof v === 'string' && ITEMS[v]) {
        const item = ITEMS[v];
        if (item.skillGearSkill && item.skillGearSkill !== 'all' && item.skillGearSlot) {
          const sk = item.skillGearSkill;
          if (!skillEquipment[sk]) skillEquipment[sk] = emptySkillLoadoutGear();
          const targetSlot: SkillLoadoutSlot =
            item.skillGearSlot === 'utility'
              ? skillEquipment[sk]!.utility1
                ? 'utility2'
                : 'utility1'
              : item.skillGearSlot;
          skillEquipment[sk]![targetSlot] = v;
        }
      }
    }
  }

  // Migrate activeAction ('meditation' -> 'qiCultivation', legacy body action IDs -> new methods)
  const soulForging = restoreSoulForging(obj.soulForging);
  paths.soul.stageIndex = Math.max(paths.soul.stageIndex, soulStageIndex(levelFromXp(mergedSkills.soulCultivation.xp)));
  let activeAction: ActiveAction = { type: 'idle' };
  if (obj.activeAction && typeof obj.activeAction === 'object') {
    const rawAct = obj.activeAction as {
      type: string;
      actionId?: string;
      elapsedMs?: number;
      stepIndex?: number;
      cycleIndex?: number;
      batchPaid?: boolean;
    };
    if (rawAct.type === 'meditation' && rawAct.actionId) {
      activeAction = {
        type: 'qiCultivation',
        actionId: rawAct.actionId,
        elapsedMs: rawAct.elapsedMs ?? 0,
      };
    } else if (rawAct.type === 'bodyCultivation' && rawAct.actionId) {
      activeAction = {
        type: 'bodyCultivation',
        actionId: resolveBodyMethodId(rawAct.actionId),
        elapsedMs: rawAct.elapsedMs ?? 0,
        stepIndex: typeof rawAct.stepIndex === 'number' ? rawAct.stepIndex : 0,
        cycleIndex: typeof rawAct.cycleIndex === 'number' ? rawAct.cycleIndex : 0,
        batchPaid: Boolean(rawAct.batchPaid),
      };
    } else if (rawAct.type === 'soulCultivation') {
      const subPath = (rawAct as { subPath?: string }).subPath;
      if ((subPath === 'innerAbyss' && soulForging.innerAbyss.hp > 0) || subPath === 'projection' ||
        (subPath === 'meditation' && soulForging.damage > 0)) {
        const resume = (rawAct as { resume?: string }).resume;
        activeAction = { type: 'soulCultivation', subPath, actionId: subPath, elapsedMs: 0,
          ...(subPath === 'meditation' && (resume === 'innerAbyss' || resume === 'projection') ? { resume } : {}) };
      }
    } else {
      activeAction = obj.activeAction as ActiveAction;
    }
  }

  if (soulForging.injured && !(activeAction.type === 'soulCultivation' && activeAction.subPath === 'meditation')) {
    activeAction = { type: 'idle' };
  }
  const farmingPlots: FarmingPlotState[] = Array.isArray(obj.farmingPlots)
    ? createInitialFarmingPlots().map((def, idx) => ({
        ...def,
        ...((obj.farmingPlots as Partial<FarmingPlotState>[])[idx] ?? {}),
      }))
    : fresh.farmingPlots;

  const beastEnclosures: BeastEnclosureState[] = Array.isArray(obj.beastEnclosures)
    ? createInitialBeastEnclosures().map((def, idx) => ({
        ...def,
        ...((obj.beastEnclosures as Partial<BeastEnclosureState>[])[idx] ?? {}),
      }))
    : fresh.beastEnclosures;

  const rawStats = (obj.stats && typeof obj.stats === 'object'
    ? obj.stats
    : {}) as Partial<GameState['stats']>;

  let combatStance: CombatStance = fresh.combatStance;
  if (typeof obj.combatStance === 'string' && VALID_STANCES.includes(obj.combatStance as CombatStance)) {
    combatStance = obj.combatStance as CombatStance;
  } else if (obj.combatStyle === 'iron') {
    combatStance = 'defensive';
  }

  const shopPurchases =
    obj.shopPurchases && typeof obj.shopPurchases === 'object'
      ? { ...(obj.shopPurchases as Record<string, number>) }
      : {};

  let unlockedUtilitySlots =
    typeof obj.unlockedUtilitySlots === 'number'
      ? Math.max(1, Math.min(3, Math.floor(obj.unlockedUtilitySlots)))
      : 1;
  if ((shopPurchases['shop_utility_slot_2'] ?? 0) > 0) unlockedUtilitySlots = Math.max(unlockedUtilitySlots, 2);
  if ((shopPurchases['shop_utility_slot_3'] ?? 0) > 0) unlockedUtilitySlots = Math.max(unlockedUtilitySlots, 3);

  const activeArrayAuras = Array.isArray(obj.activeArrayAuras)
    ? (obj.activeArrayAuras as string[]).slice(0, 3)
    : [];

  const formationCharges: Record<string, number> = {};
  if (obj.formationCharges && typeof obj.formationCharges === 'object') {
    for (const [k, v] of Object.entries(obj.formationCharges as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        formationCharges[k] = Math.floor(v);
      }
    }
  }

  const arrayToolEngravings: GameState['arrayToolEngravings'] = {};
  if (obj.arrayToolEngravings && typeof obj.arrayToolEngravings === 'object') {
    for (const [toolId, rawSlots] of Object.entries(
      obj.arrayToolEngravings as Record<string, unknown>
    )) {
      if (!ITEMS[toolId] || !Array.isArray(rawSlots)) continue;
      arrayToolEngravings[toolId] = rawSlots.slice(0, 3).map((entry) => {
        if (
          entry &&
          typeof entry === 'object' &&
          typeof (entry as { auraId?: unknown }).auraId === 'string' &&
          typeof (entry as { uses?: unknown }).uses === 'number' &&
          (entry as { uses: number }).uses > 0
        ) {
          return {
            auraId: (entry as { auraId: string }).auraId,
            uses: Math.floor((entry as { uses: number }).uses),
          };
        }
        return null;
      });
    }
  }

  const selectedEngravingToolId =
    obj.selectedEngravingToolId === 'blank_array_plate'
      ? 'blank_array_plate'
      : typeof obj.selectedEngravingToolId === 'string' &&
          ITEMS[obj.selectedEngravingToolId]?.arrayToolType === 'slotted_tool'
        ? obj.selectedEngravingToolId
        : null;

  const slaughterTokens =
    typeof obj.slaughterTokens === 'number' && obj.slaughterTokens >= 0
      ? Math.floor(obj.slaughterTokens)
      : fresh.slaughterTokens;

  const activeSlaughterMasterId =
    typeof obj.activeSlaughterMasterId === 'string' &&
    SLAUGHTER_MASTER_MAP[obj.activeSlaughterMasterId]
      ? obj.activeSlaughterMasterId
      : fresh.activeSlaughterMasterId;

  const rawSlaughterMap =
    obj.slaughterTasksByMaster && typeof obj.slaughterTasksByMaster === 'object'
      ? (obj.slaughterTasksByMaster as Record<string, GameState['slaughterTasksByMaster'][string]>)
      : {};
  const defaultSlaughterMap = createInitialSlaughterTasks(1, () => 0.15);
  const slaughterTasksByMaster: GameState['slaughterTasksByMaster'] = {};
  for (const key of Object.keys(defaultSlaughterMap)) {
    const saved = rawSlaughterMap[key];
    slaughterTasksByMaster[key] =
      saved && typeof saved.monsterId === 'string' && typeof saved.targetCount === 'number'
        ? {
            ...defaultSlaughterMap[key],
            ...saved,
            autoSlaughter: Boolean(saved.autoSlaughter),
            extendedCount: typeof saved.extendedCount === 'number' ? saved.extendedCount : 0,
          }
        : defaultSlaughterMap[key];
  }

  const slaughterTask =
    obj.slaughterTask && typeof obj.slaughterTask === 'object'
      ? (obj.slaughterTask as SlaughterTaskState)
      : toLegacySlaughterTask(slaughterTasksByMaster[activeSlaughterMasterId]);

  const unlockedSkillUtilitySlots =
    typeof obj.unlockedSkillUtilitySlots === 'number'
      ? Math.max(1, Math.min(2, obj.unlockedSkillUtilitySlots))
      : shopPurchases['shop_skill_utility_slot_2']
        ? 2
        : 1;

  // Migrate unlockedBodyManuals (pull any legacy body_manual entries out of Spatial Ring inventory so they take 0 Ring slots)
  const rawInv: Record<string, number> =
    obj.inventory && typeof obj.inventory === 'object'
      ? { ...(obj.inventory as Record<string, number>) }
      : { ...fresh.inventory };
  const unlockedManualSet = new Set<string>([STARTER_BODY_MANUAL_ID]);
  if (Array.isArray(obj.unlockedBodyManuals)) {
    for (const id of obj.unlockedBodyManuals) {
      if (typeof id === 'string' && ITEMS[id]?.bodyManual) unlockedManualSet.add(id);
    }
  }
  const unlockedQiManualSet = new Set<string>([STARTER_QI_MANUAL_ID]);
  if (Array.isArray(obj.unlockedQiManuals)) {
    for (const id of obj.unlockedQiManuals) {
      if (typeof id === 'string' && ITEMS[id]?.qiManual) unlockedQiManualSet.add(id);
    }
  }
  // Smooth migration: if player was already cultivating a Qi manual or finished quests granting one, unlock it
  if (activeAction.type === 'qiCultivation') {
    const activeManualId = getQiManualIdForAction(activeAction.actionId);
    if (activeManualId && ITEMS[activeManualId]?.qiManual) unlockedQiManualSet.add(activeManualId);
  }
  const completedQuestsRaw = Array.isArray(obj.completedQuestIds)
    ? (obj.completedQuestIds as string[])
    : [];
  if (completedQuestsRaw.includes('q_mortal_5')) unlockedQiManualSet.add('manual_qi_core_lotus');
  if (completedQuestsRaw.includes('q_mortal_7')) unlockedQiManualSet.add('manual_qi_nine_heavens');
  if (completedQuestsRaw.includes('q_immortal_5')) unlockedQiManualSet.add('manual_qi_star_sea');

  for (const [id, qty] of Object.entries(rawInv)) {
    if (ITEMS[id]?.mindScripture) {
      if (qty > 0 && !soulForging.scriptures.includes(id)) soulForging.scriptures.push(id);
      delete rawInv[id];
    } else if (ITEMS[id]?.category === 'body_manual') {
      if (qty > 0) unlockedManualSet.add(id);
      delete rawInv[id];
    } else if (ITEMS[id]?.category === 'qi_manual') {
      if (qty > 0) unlockedQiManualSet.add(id);
      delete rawInv[id];
    }
  }
  const unlockedBodyManuals = Array.from(unlockedManualSet);
  const unlockedQiManuals = Array.from(unlockedQiManualSet);

  return {
    ...fresh,
    version: SAVE_VERSION,
    daoistName: typeof obj.daoistName === 'string' ? obj.daoistName : fresh.daoistName,
    createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : fresh.createdAt,
    lastSavedAt: typeof obj.lastSavedAt === 'number' ? obj.lastSavedAt : Date.now(),
    spiritStones: typeof obj.spiritStones === 'number' ? obj.spiritStones : fresh.spiritStones,
    starlightMotes:
      typeof obj.starlightMotes === 'number' ? obj.starlightMotes : fresh.starlightMotes,
    worldRealm,
    paths,
    soulForging,
    unlockedBodyManuals,
    equippedBodyManualId:
      typeof obj.equippedBodyManualId === 'string' &&
      ITEMS[obj.equippedBodyManualId]?.bodyManual &&
      unlockedManualSet.has(obj.equippedBodyManualId)
        ? obj.equippedBodyManualId
        : STARTER_BODY_MANUAL_ID,
    unlockedQiManuals,
    equippedQiManualId:
      typeof obj.equippedQiManualId === 'string' &&
      ITEMS[obj.equippedQiManualId]?.qiManual &&
      unlockedQiManualSet.has(obj.equippedQiManualId)
        ? obj.equippedQiManualId
        : activeAction.type === 'qiCultivation' &&
            getQiManualIdForAction(activeAction.actionId) &&
            unlockedQiManualSet.has(getQiManualIdForAction(activeAction.actionId)!)
          ? getQiManualIdForAction(activeAction.actionId)!
          : STARTER_QI_MANUAL_ID,
    autoSwitchBodyMethod:
      typeof obj.autoSwitchBodyMethod === 'boolean' ? obj.autoSwitchBodyMethod : true,
    autoBreakthroughEnabled: (() => {
      const rawAuto = obj.autoBreakthroughEnabled as Partial<Record<'cultivation' | 'body' | 'soul', unknown>> | undefined;
      if (!rawAuto || typeof rawAuto !== 'object') return fresh.autoBreakthroughEnabled;
      return {
        cultivation: typeof rawAuto.cultivation === 'boolean' ? rawAuto.cultivation : true,
        body: typeof rawAuto.body === 'boolean' ? rawAuto.body : true,
        soul: typeof rawAuto.soul === 'boolean' ? rawAuto.soul : true,
      };
    })(),
    breakthroughLoadouts: (() => {
      const rawBt = obj.breakthroughLoadouts as Partial<Record<'cultivation' | 'body' | 'soul', unknown>> | undefined;
      const sanitize = (arr: unknown): (string | null)[] => {
        const base = emptyBreakthroughLoadout();
        if (!Array.isArray(arr)) return base;
        for (let i = 0; i < 8; i++) {
          const val = arr[i];
          base[i] = typeof val === 'string' && ITEMS[val] ? val : null;
        }
        return base;
      };
      return {
        cultivation: sanitize(rawBt?.cultivation),
        body: sanitize(rawBt?.body),
        soul: sanitize(rawBt?.soul),
      };
    })(),
    currentHp: typeof obj.currentHp === 'number' ? obj.currentHp : fresh.currentHp,
    currentQi: typeof obj.currentQi === 'number' ? obj.currentQi : fresh.currentQi,
    qiBarrierEnabled: typeof obj.qiBarrierEnabled === 'boolean' ? obj.qiBarrierEnabled : true,
    currentQiBarrier:
      typeof obj.currentQiBarrier === 'number' ? Math.max(0, obj.currentQiBarrier) : 0,
    qiBarrierShatterCooldownMs:
      typeof obj.qiBarrierShatterCooldownMs === 'number'
        ? Math.max(0, obj.qiBarrierShatterCooldownMs)
        : 0,
    qiBarrierRebuilding: Boolean(obj.qiBarrierRebuilding),
    activeSpellId:
      typeof obj.activeSpellId === 'string' && getQiSpell(obj.activeSpellId)
        ? obj.activeSpellId
        : null,
    combatStance,
    unlockedUtilitySlots,
    unlockedSkillUtilitySlots,
    unlockedBreakthroughSlotsOverride:
      typeof obj.unlockedBreakthroughSlotsOverride === 'number'
        ? obj.unlockedBreakthroughSlotsOverride
        : undefined,
    activeArrayAuras,
    formationCharges,
    arrayToolEngravings,
    selectedEngravingToolId,
    slaughterTokens,
    activeSlaughterMasterId,
    slaughterTasksByMaster,
    slaughterTask,
    loadouts,
    activeLoadoutIndex,
    skillEquipment,
    divinationRanks:
      obj.divinationRanks && typeof obj.divinationRanks === 'object'
        ? { ...(obj.divinationRanks as Record<string, number>) }
        : {},
    farmingPlots,
    beastEnclosures,
    inventory: rawInv,
    lockedItems:
      obj.lockedItems && typeof obj.lockedItems === 'object'
        ? { ...(obj.lockedItems as Record<string, boolean>) }
        : {},
    ringConfig: (() => {
      const def = createDefaultRingConfig();
      const rawCfg = obj.ringConfig as Partial<GameState['ringConfig']> | undefined;
      if (!rawCfg || typeof rawCfg !== 'object') return def;
      const tabs =
        Array.isArray(rawCfg.tabs) && rawCfg.tabs.length > 0
          ? rawCfg.tabs
              .filter((t) => t && typeof t.id === 'string' && typeof t.name === 'string')
              .map((t) => ({
                id: t.id,
                name: t.name.slice(0, 20) || 'Tab',
                iconItemId: typeof t.iconItemId === 'string' ? t.iconItemId : null,
              }))
          : def.tabs;
      return {
        ...def,
        ...rawCfg,
        tabs: tabs.length > 0 ? tabs : def.tabs,
        itemTabs:
          rawCfg.itemTabs && typeof rawCfg.itemTabs === 'object' ? { ...rawCfg.itemTabs } : {},
        itemOrder: Array.isArray(rawCfg.itemOrder) ? [...rawCfg.itemOrder] : [],
        placeholders:
          rawCfg.placeholders && typeof rawCfg.placeholders === 'object'
            ? Object.fromEntries(
                Object.entries(rawCfg.placeholders).filter(
                  ([id]) =>
                    ITEMS[id]?.category !== 'body_manual' && ITEMS[id]?.category !== 'qi_manual' && !ITEMS[id]?.mindScripture
                )
              )
            : {},
        hideShortcutsBar: Boolean(rawCfg.hideShortcutsBar),
      };
    })(),
    skills: mergedSkills,
    shopPurchases,
    completedQuestIds: Array.isArray(obj.completedQuestIds)
      ? [...(obj.completedQuestIds as string[])]
      : [],
    questStepProgress:
      obj.questStepProgress && typeof obj.questStepProgress === 'object'
        ? { ...(obj.questStepProgress as Record<string, number>) }
        : {},
    activeAction,
    deathReport: (() => {
      const raw = obj.deathReport as Partial<NonNullable<GameState['deathReport']>> | null | undefined;
      if (!raw || typeof raw !== 'object' || typeof raw.monsterName !== 'string') return null;
      return {
        monsterName: raw.monsterName,
        zoneName: typeof raw.zoneName === 'string' ? raw.zoneName : 'the wilds',
        killsThisSession: Number(raw.killsThisSession ?? 0),
        lostItemId: typeof raw.lostItemId === 'string' && ITEMS[raw.lostItemId] ? raw.lostItemId : null,
        lostSlot: typeof raw.lostSlot === 'string' ? raw.lostSlot : null,
        diedAt: Number(raw.diedAt ?? Date.now()),
      };
    })(),
    settings: {
      ...fresh.settings,
      ...((obj.settings && typeof obj.settings === 'object'
        ? obj.settings
        : {}) as Partial<GameState['settings']>),
    },
    stats: {
      ...fresh.stats,
      ...rawStats,
      monsterKills: { ...(rawStats.monsterKills ?? {}) },
      actionCompletions: { ...(rawStats.actionCompletions ?? {}) },
      itemsObtained: { ...(rawStats.itemsObtained ?? {}) },
      skillActionTotals: { ...(rawStats.skillActionTotals ?? {}) },
      preservedBySkill: { ...(rawStats.preservedBySkill ?? {}) },
      doubledBySkill: { ...(rawStats.doubledBySkill ?? {}) },
      combatKillsByStyle: { ...(rawStats.combatKillsByStyle ?? {}) },
      combatKillsByKey: { ...(rawStats.combatKillsByKey ?? {}) },
      defensiveKills: Number(rawStats.defensiveKills ?? 0),
      auraAttacksLanded: Number(rawStats.auraAttacksLanded ?? 0),
      companionHitsLanded: Number(rawStats.companionHitsLanded ?? 0),
      bossKills: Number(rawStats.bossKills ?? 0),
      masteryBonusPoints: rawStats.masteryBonusPoints
        ? { ...rawStats.masteryBonusPoints }
        : undefined,
    },
  };
}

export function loadGameFromStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return migrateSaveState(parsed);
  } catch {
    return null;
  }
}

export function clearStoredSave(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function exportSaveString(state: GameState): string {
  const json = JSON.stringify({ ...state, lastSavedAt: Date.now() });
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function importSaveString(encoded: string): GameState | null {
  try {
    const trimmed = encoded.trim();
    if (!trimmed) return null;
    let jsonStr = trimmed;
    if (!trimmed.startsWith('{')) {
      const binary = atob(trimmed);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      jsonStr = new TextDecoder().decode(bytes);
    }
    const parsed = JSON.parse(jsonStr);
    return migrateSaveState(parsed);
  } catch {
    return null;
  }
}
