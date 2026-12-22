import {
  BODY_MANUAL_SYNERGY_BONUS_PCT,
  BODY_TRAINING_METHODS,
  getBodyMethodEffectiveness,
  STARTER_BODY_MANUAL_ID,
} from '../data/bodyRefining';
import { STARTER_QI_MANUAL_ID } from '../data/qiCultivation';
import {
  getBreakthroughSlotStatuses,
  isBreakthroughItemValidForStage,
} from '../data/breakthrough';
import {
  computeFormationStoneCost,
  getCombatArrayAura,
  getDefaultStanceForWeaponStyle,
  isStanceValidForWeaponStyle,
} from '../data/combatAuras';
import { CONSTELLATIONS } from '../data/divination';
import { BLANK_ARRAY_PLATE_ID, getItem, ITEMS } from '../data/items';
import {
  getAllCombatMasteryBonuses,
  getMasteryBonuses,
} from '../data/masteryGuild';
import { getPathStage, WORLD_REALMS } from '../data/realms';
import { getSoulForgingGlobalBonuses, getTotalSoulForgingLevel } from '../data/soulForging';
import {
  ALCHEMY_RECIPES,
  ARRAYS_RECIPES,
  COOKING_RECIPES,
  FORGING_RECIPES,
  INSCRIPTION_RECIPES,
  PUPPETRY_RECIPES,
} from '../data/recipes';
import { SHOP_UPGRADES } from '../data/shop';
import {
  EquipableSkillId,
  getSkillLoadout,
  SKILL_LOADOUT_SLOTS,
} from '../data/skillGear';
import {
  FISHING_ACTIONS,
  getPathTrainingAction,
  HERBALISM_ACTIONS,
  MINING_ACTIONS,
  PATH_SKILL_BY_PATH,
  PATH_TRAINING_ACTIONS,
} from '../data/skills';
import {
  ArtisanSkillId,
  BodyTrainingMethodDef,
  CharacterLoadout,
  CombatStance,
  DaoPathId,
  EngravedFormationSlot,
  EquipmentSlot,
  GameState,
  ItemDef,
  ItemEquipSlot,
  ItemRequirements,
  ItemStats,
  RealmStageDef,
  RecipeDef,
  SkillId,
  SkillItemSlotType,
  SkillLoadoutGear,
  SkillLoadoutSlot,
  NonCombatSkillId,
  WeaponStyle,
  WorldRealmId,
} from '../types/game';
import { levelFromXp } from './xp';

export const BASE_INVENTORY_SLOTS = 36;
export const BASE_AUTO_EAT_THRESHOLD_PCT = 25;
export const MASTERY_POOL_PER_ACTION = 500_000;

export function getActiveLoadout(state: GameState): CharacterLoadout {
  return state.loadouts[state.activeLoadoutIndex] ?? state.loadouts[0];
}

export function getCombatEquipSlot(
  slot: ItemEquipSlot,
  gear: CharacterLoadout['equipped'],
  unlocked: number,
  preferred?: EquipmentSlot
): EquipmentSlot {
  if (slot !== 'utility') return slot;
  const slots: EquipmentSlot[] = ['utility1'];
  if (unlocked >= 2) slots.push('utility2');
  if (unlocked >= 3) slots.push('utility3');
  if (preferred && slots.includes(preferred)) return preferred;
  return slots.find((key) => !gear[key]) ?? 'utility1';
}

export function getSkillEquipSlot(
  slot: SkillItemSlotType,
  gear: SkillLoadoutGear,
  unlocked: number,
  preferred?: SkillLoadoutSlot
): SkillLoadoutSlot {
  if (slot !== 'utility') return slot;
  if (unlocked < 2 || preferred === 'utility1') return 'utility1';
  return preferred === 'utility2' || (gear.utility1 && !gear.utility2) ? 'utility2' : 'utility1';
}

const QI_ACTION_COUNT = PATH_TRAINING_ACTIONS.filter((a) => a.skill === 'qiCultivation').length;

export function getSkillActionCount(skill: NonCombatSkillId): number {
  switch (skill) {
    case 'qiCultivation':
      return QI_ACTION_COUNT;
    case 'bodyCultivation':
      return BODY_TRAINING_METHODS.length;
    case 'soulCultivation':
      return 2;
    case 'herbalism':
      return HERBALISM_ACTIONS.length;
    case 'fishing':
      return FISHING_ACTIONS.length;
    case 'mining':
      return MINING_ACTIONS.length;
    case 'cooking':
      return COOKING_RECIPES.length;
    case 'forging':
      return FORGING_RECIPES.length;
    case 'alchemy':
      return ALCHEMY_RECIPES.length;
    case 'inscription':
      return INSCRIPTION_RECIPES.length;
    case 'arrays':
      return ARRAYS_RECIPES.length;
    case 'puppetry':
      return PUPPETRY_RECIPES.length;
    case 'divination':
      return CONSTELLATIONS.length;
  }
}

export function getMasteryPoolCap(skill: NonCombatSkillId): number {
  return Math.max(1, getSkillActionCount(skill)) * MASTERY_POOL_PER_ACTION;
}

export function getMasteryPoolPct(state: GameState, skill: NonCombatSkillId): number {
  const cap = getMasteryPoolCap(skill);
  if (cap <= 0) return 0;
  const current = state.skills[skill].masteryPoolXp;
  return Math.min(100, (current / cap) * 100);
}

export function getActionMasteryLevel(
  state: GameState,
  skill: NonCombatSkillId,
  actionId: string
): number {
  const xp = state.skills[skill].mastery[actionId] ?? 0;
  return levelFromXp(xp);
}

export function getSkillLevel(state: GameState, skill: keyof GameState['skills']): number {
  return levelFromXp(state.skills[skill].xp);
}

export interface DivinationBonuses {
  attackPct: number;
  maxHpPct: number;
  skillSpeedPct: number;
  doubleYieldPct: number;
  preservationPct: number;
  pathEssencePct: number;
  breakthroughPct: number;
  combatLootPct: number;
}

export function getDivinationBonuses(state: GameState): DivinationBonuses {
  const res: DivinationBonuses = {
    attackPct: 0,
    maxHpPct: 0,
    skillSpeedPct: 0,
    doubleYieldPct: 0,
    preservationPct: 0,
    pathEssencePct: 0,
    breakthroughPct: 0,
    combatLootPct: 0,
  };
  for (const c of CONSTELLATIONS) {
    for (const m of c.modifiers) {
      const rank = state.divinationRanks[m.id] ?? 0;
      if (rank > 0) {
        res[m.stat] += rank * m.perRank;
      }
    }
  }
  return res;
}

export interface AggregatedShopBonuses {
  inventorySlots: number;
  skillSpeedPct: Record<NonCombatSkillId, number>;
  doubleYieldPct: Record<NonCombatSkillId, number>;
  preservationPct: Record<ArtisanSkillId, number>;
  passiveSpeedPct: Record<'farming' | 'beastTaming', number>;
  passiveDoublePct: Record<'farming' | 'beastTaming', number>;
  skillXpPct: Partial<Record<SkillId, number>>;
  allSkillXpPct: number;
  meditationQiPct: number;
  autoEatThresholdPct: number;
  combatLootPct: number;
  autoBreakthroughWorldRealm: WorldRealmId | null;
  autoSwitchBodyWorldRealm: WorldRealmId | null;
}

function emptyNonCombatRecord(): Record<NonCombatSkillId, number> {
  return {
    qiCultivation: 0,
    bodyCultivation: 0,
    soulCultivation: 0,
    herbalism: 0,
    fishing: 0,
    mining: 0,
    cooking: 0,
    forging: 0,
    alchemy: 0,
    inscription: 0,
    arrays: 0,
    puppetry: 0,
    divination: 0,
  };
}

export function getShopBonuses(state: GameState): AggregatedShopBonuses {
  const result: AggregatedShopBonuses = {
    inventorySlots: 0,
    skillSpeedPct: emptyNonCombatRecord(),
    doubleYieldPct: emptyNonCombatRecord(),
    preservationPct: {
      cooking: 0,
      forging: 0,
      alchemy: 0,
      inscription: 0,
      arrays: 0,
      puppetry: 0,
    },
    passiveSpeedPct: { farming: 0, beastTaming: 0 },
    passiveDoublePct: { farming: 0, beastTaming: 0 },
    skillXpPct: {},
    allSkillXpPct: 0,
    meditationQiPct: 0,
    autoEatThresholdPct: BASE_AUTO_EAT_THRESHOLD_PCT,
    combatLootPct: 0,
    autoBreakthroughWorldRealm: null,
    autoSwitchBodyWorldRealm: null,
  };

  for (const upgrade of SHOP_UPGRADES) {
    const count = state.shopPurchases[upgrade.id] ?? 0;
    if (count <= 0) continue;
    const eff = upgrade.effect;

    if (eff.inventorySlots) result.inventorySlots += eff.inventorySlots * count;
    if (eff.meditationQiPct) result.meditationQiPct += eff.meditationQiPct * count;
    if (eff.autoEatThresholdPct) result.autoEatThresholdPct += eff.autoEatThresholdPct * count;
    if (eff.combatLootPct) result.combatLootPct += eff.combatLootPct * count;
    if (eff.autoBreakthroughWorldRealm) {
      const incoming = eff.autoBreakthroughWorldRealm;
      if (
        !result.autoBreakthroughWorldRealm ||
        WORLD_REALMS[incoming].order > WORLD_REALMS[result.autoBreakthroughWorldRealm].order
      ) {
        result.autoBreakthroughWorldRealm = incoming;
      }
    }
    if (eff.autoSwitchBodyWorldRealm) {
      const incoming = eff.autoSwitchBodyWorldRealm;
      if (
        !result.autoSwitchBodyWorldRealm ||
        WORLD_REALMS[incoming].order > WORLD_REALMS[result.autoSwitchBodyWorldRealm].order
      ) {
        result.autoSwitchBodyWorldRealm = incoming;
      }
    }

    if (eff.skillSpeedPct) {
      if (eff.skillSpeedPct.skill === 'all') {
        (Object.keys(result.skillSpeedPct) as NonCombatSkillId[]).forEach((k) => {
          result.skillSpeedPct[k] += eff.skillSpeedPct!.value * count;
        });
      } else if (eff.skillSpeedPct.skill in result.skillSpeedPct) {
        result.skillSpeedPct[eff.skillSpeedPct.skill] += eff.skillSpeedPct.value * count;
      }
    }
    if (eff.doubleYieldPct) {
      if (eff.doubleYieldPct.skill === 'all') {
        (Object.keys(result.doubleYieldPct) as NonCombatSkillId[]).forEach((k) => {
          result.doubleYieldPct[k] += eff.doubleYieldPct!.value * count;
        });
      } else if (eff.doubleYieldPct.skill in result.doubleYieldPct) {
        result.doubleYieldPct[eff.doubleYieldPct.skill] += eff.doubleYieldPct.value * count;
      }
    }
    if (eff.preservationPct) {
      if (eff.preservationPct.skill === 'all') {
        (Object.keys(result.preservationPct) as ArtisanSkillId[]).forEach((k) => {
          result.preservationPct[k] += eff.preservationPct!.value * count;
        });
      } else if (eff.preservationPct.skill in result.preservationPct) {
        result.preservationPct[eff.preservationPct.skill] += eff.preservationPct.value * count;
      }
    }
    if (eff.passiveSpeedPct) {
      result.passiveSpeedPct[eff.passiveSpeedPct.skill] += eff.passiveSpeedPct.value * count;
    }
    if (eff.passiveDoublePct) {
      result.passiveDoublePct[eff.passiveDoublePct.skill] += eff.passiveDoublePct.value * count;
    }
    if (eff.skillXpPct) {
      if (eff.skillXpPct.skill === 'all') {
        result.allSkillXpPct += eff.skillXpPct.value * count;
      } else {
        result.skillXpPct[eff.skillXpPct.skill] =
          (result.skillXpPct[eff.skillXpPct.skill] ?? 0) + eff.skillXpPct.value * count;
      }
    }
  }

  return result;
}

export function isAutoBreakthroughUnlockedForStage(
  state: GameState,
  stage: RealmStageDef
): boolean {
  if (stage.autoBreakthrough) return true;
  const unlockedRealm = getShopBonuses(state).autoBreakthroughWorldRealm;
  if (!unlockedRealm) return false;
  return WORLD_REALMS[unlockedRealm].order >= WORLD_REALMS[stage.worldRealm].order;
}

export function isAutoSwitchBodyUnlockedForWorldRealm(
  state: GameState,
  worldRealm: WorldRealmId
): boolean {
  const unlockedRealm = getShopBonuses(state).autoSwitchBodyWorldRealm;
  if (!unlockedRealm) return false;
  return WORLD_REALMS[unlockedRealm].order >= WORLD_REALMS[worldRealm].order;
}

export function getActiveWeaponStyle(state: GameState): WeaponStyle {
  const loadout = getActiveLoadout(state);
  const mainId = loadout.equipped.mainHand;
  if (!mainId || !ITEMS[mainId]) return 'physical';
  return ITEMS[mainId].weaponStyle ?? 'physical';
}

export function getEffectiveCombatStance(state: GameState): CombatStance {
  const weaponStyle = getActiveWeaponStyle(state);
  if (isStanceValidForWeaponStyle(state.combatStance, weaponStyle)) {
    return state.combatStance;
  }
  return getDefaultStanceForWeaponStyle(weaponStyle);
}

export interface ActiveArrayAuraBonuses {
  attackPct: number;
  strengthPct: number;
  defensePct: number;
  damageReduction: number;
  critChance: number;
  attackSpeedPct: number;
  qiRegenPct: number;
  combatLootPct: number;
  combatXpPct: number;
  stoneDrainPerAttack: number;
}

export const FIRST_SLOTTED_ARRAY_TOOL_LEVEL = 18;

export interface EquippedArrayToolInfo {
  tool: ItemDef | null;
  isConsumablePlate: boolean;
  maxSlots: number;
  plateQty: number;
  engravedFormationId: string | null;
}

export function getArrayToolSlots(
  state: GameState,
  toolId: string
): (EngravedFormationSlot | null)[] {
  const tool = ITEMS[toolId];
  if (!tool || tool.arrayToolType !== 'slotted_tool') return [];
  const count = Math.max(1, Math.min(3, tool.formationSlots ?? 1));
  const raw = state.arrayToolEngravings?.[toolId] ?? [];
  const out: (EngravedFormationSlot | null)[] = [];
  for (let i = 0; i < count; i++) {
    const entry = raw[i];
    if (
      entry &&
      typeof entry.auraId === 'string' &&
      getCombatArrayAura(entry.auraId) &&
      typeof entry.uses === 'number' &&
      entry.uses > 0
    ) {
      out.push({ auraId: entry.auraId, uses: Math.floor(entry.uses) });
    } else {
      out.push(null);
    }
  }
  return out;
}

export function getOwnedSlottedArrayTools(state: GameState): ItemDef[] {
  const seen = new Set<string>();
  const ordered: ItemDef[] = [];
  const addIfSlotted = (itemId: string | null | undefined) => {
    if (!itemId || seen.has(itemId)) return;
    const item = ITEMS[itemId];
    if (!item || item.arrayToolType !== 'slotted_tool') return;
    seen.add(itemId);
    ordered.push(item);
  };

  // Active loadout's equipped tool first, then other loadouts, then Spatial Ring
  const activeLoadout = getActiveLoadout(state);
  addIfSlotted(activeLoadout.equipped.arrayPlate);
  for (const l of state.loadouts) {
    addIfSlotted(l.equipped.arrayPlate);
  }
  for (const [id, qty] of Object.entries(state.inventory)) {
    if (qty > 0) addIfSlotted(id);
  }
  return ordered;
}

export function resolveTargetEngravingToolId(state: GameState): string {
  if (state.selectedEngravingToolId === BLANK_ARRAY_PLATE_ID) {
    return BLANK_ARRAY_PLATE_ID;
  }
  const owned = getOwnedSlottedArrayTools(state);
  if (
    state.selectedEngravingToolId &&
    owned.some((t) => t.id === state.selectedEngravingToolId)
  ) {
    return state.selectedEngravingToolId;
  }
  return owned[0]?.id ?? BLANK_ARRAY_PLATE_ID;
}

export function getEffectiveEngravingInputs(
  state: GameState,
  recipe: RecipeDef
): { itemId: string; qty: number }[] {
  if (!recipe.engravesFormationId) return recipe.inputs;
  const targetId = resolveTargetEngravingToolId(state);
  if (targetId === BLANK_ARRAY_PLATE_ID) {
    return [{ itemId: BLANK_ARRAY_PLATE_ID, qty: 1 }, ...recipe.inputs];
  }
  return recipe.inputs;
}

export function getFormationEngravingRecipe(auraId: string): RecipeDef | undefined {
  return ARRAYS_RECIPES.find((r) => r.engravesFormationId === auraId);
}

export function computeFormationSwapRefund(
  auraId: string,
  remainingUses: number
): { itemId: string; qty: number }[] {
  if (remainingUses <= 0) return [];
  const rec = getFormationEngravingRecipe(auraId);
  if (!rec) return [];
  return rec.inputs
    .map((ing) => ({
      itemId: ing.itemId,
      qty: Math.max(1, Math.floor(remainingUses * ing.qty * 0.5)),
    }))
    .filter((r) => r.qty > 0);
}

export function getEquippedArrayToolInfo(state: GameState): EquippedArrayToolInfo {
  const loadout = getActiveLoadout(state);
  const toolId = loadout.equipped.arrayPlate;
  if (!toolId || !ITEMS[toolId]) {
    return {
      tool: null,
      isConsumablePlate: false,
      maxSlots: 0,
      plateQty: 0,
      engravedFormationId: null,
    };
  }
  const tool = ITEMS[toolId];
  if (tool.arrayToolType === 'consumable_plate') {
    const plateQty = state.inventory[toolId] ?? 0;
    return {
      tool,
      isConsumablePlate: true,
      maxSlots: plateQty > 0 ? 1 : 0,
      plateQty,
      engravedFormationId: tool.engravedFormationId ?? null,
    };
  }
  const maxSlots = Math.max(1, Math.min(3, tool.formationSlots ?? 1));
  return {
    tool,
    isConsumablePlate: false,
    maxSlots,
    plateQty: 1,
    engravedFormationId: null,
  };
}

export function getFormationUsesRemaining(
  state: GameState,
  auraId: string,
  toolIdOverride?: string | null
): number {
  if (toolIdOverride) {
    const slot = getArrayToolSlots(state, toolIdOverride).find((s) => s?.auraId === auraId);
    return slot?.uses ?? 0;
  }
  const info = getEquippedArrayToolInfo(state);
  if (!info.tool) return 0;
  if (info.isConsumablePlate) {
    return info.engravedFormationId === auraId ? info.plateQty : 0;
  }
  const slot = getArrayToolSlots(state, info.tool.id).find((s) => s?.auraId === auraId);
  return slot?.uses ?? 0;
}

export function getEffectiveActiveFormations(state: GameState): string[] {
  const info = getEquippedArrayToolInfo(state);
  if (!info.tool || info.maxSlots <= 0) return [];

  if (info.isConsumablePlate) {
    if (
      info.engravedFormationId &&
      info.plateQty > 0 &&
      state.activeArrayAuras.includes(info.engravedFormationId)
    ) {
      return [info.engravedFormationId];
    }
    return [];
  }

  const toolSlots = getArrayToolSlots(state, info.tool.id);
  const valid: string[] = [];
  for (const id of state.activeArrayAuras) {
    if (valid.length >= info.maxSlots) break;
    if (!getCombatArrayAura(id)) continue;
    const slot = toolSlots.find((s) => s?.auraId === id);
    if (!slot || slot.uses <= 0) continue;
    if (!valid.includes(id)) valid.push(id);
  }
  return valid;
}

export function getActiveArrayAuraBonuses(
  state: GameState,
  formations = getEffectiveActiveFormations(state)
): ActiveArrayAuraBonuses {
  const sum: ActiveArrayAuraBonuses = {
    attackPct: 0,
    strengthPct: 0,
    defensePct: 0,
    damageReduction: 0,
    critChance: 0,
    attackSpeedPct: 0,
    qiRegenPct: 0,
    combatLootPct: 0,
    combatXpPct: 0,
    stoneDrainPerAttack: 0,
  };
  for (const id of formations) {
    const aura = getCombatArrayAura(id);
    if (!aura) continue;
    sum.attackPct += aura.bonuses.attackPct ?? 0;
    sum.strengthPct += aura.bonuses.strengthPct ?? 0;
    sum.defensePct += aura.bonuses.defensePct ?? 0;
    sum.damageReduction += aura.bonuses.damageReduction ?? 0;
    sum.critChance += aura.bonuses.critChance ?? 0;
    sum.attackSpeedPct += aura.bonuses.attackSpeedPct ?? 0;
    sum.qiRegenPct += aura.bonuses.qiRegenPct ?? 0;
    sum.combatLootPct += aura.bonuses.combatLootPct ?? 0;
    sum.combatXpPct += aura.bonuses.combatXpPct ?? 0;
    sum.stoneDrainPerAttack += aura.stoneDrainPerAttack;
  }
  return sum;
}

export function getAllItemRequirements(item: ItemDef): ItemRequirements[] {
  const list: ItemRequirements[] = [];
  if (item.requirements) list.push(item.requirements);
  if (item.additionalRequirements && item.additionalRequirements.length > 0) {
    list.push(...item.additionalRequirements);
  }
  return list;
}

export function getCompanionCombatScaling(state: GameState): {
  level: number;
  bonusPct: number;
  powerMult: number;
} {
  const level = Math.max(1, getTotalSoulForgingLevel(state));
  const bonusPct = (level - 1) * 2;
  return {
    level,
    bonusPct,
    powerMult: 1 + bonusPct / 100,
  };
}

export function getEquipmentStats(state: GameState): Required<ItemStats> {
  const total: Required<ItemStats> = {
    attack: 0,
    strength: 0,
    defense: 0,
    damageReduction: 0,
    maxHp: 0,
    qiBarrier: 0,
    qiPool: 0,
    qiRegen: 0,
    qiMightPct: 0,
    critDamagePct: 0,
    attackIntervalMs: 2600,
    critChance: 0,
    skillSpeedBonus: 0,
    doubleYieldBonus: 0,
    preservationBonus: 0,
    xpBonusPct: 0,
    meditationQiBonus: 0,
    breakthroughBonusPct: 0,
    combatLootBonusPct: 0,
    puppetBonusDamage: 0,
    formationPreservationPct: 0,
  };

  const loadout = getActiveLoadout(state);
  const companionScale = getCompanionCombatScaling(state);
  let weaponBaseInterval: number | null = null;
  let intervalModifier = 0;

  const applyItemStats = (
    itemId: string | null | undefined,
    isWeapon = false,
    isCompanion = false
  ) => {
    if (!itemId || !ITEMS[itemId]) return;
    const item = getItem(itemId);
    // Stackable Invocation ammo, Consumable Array Plates & Combat Consumables only grant stats while >= 1 remains
    if (
      (item.isInvocationAmmo ||
        item.isCombatConsumable ||
        item.arrayToolType === 'consumable_plate') &&
      (state.inventory[itemId] ?? 0) <= 0
    ) {
      return;
    }
    const s = item.stats;
    if (!s) return;

    const mult = isCompanion ? companionScale.powerMult : 1;
    total.attack += Math.round((s.attack ?? 0) * mult);
    total.strength += Math.round((s.strength ?? 0) * mult);
    total.defense += Math.round((s.defense ?? 0) * mult);
    total.damageReduction += s.damageReduction ?? 0;
    total.maxHp += Math.round((s.maxHp ?? 0) * mult);
    total.qiBarrier += s.qiBarrier ?? 0;
    total.qiPool += s.qiPool ?? 0;
    total.qiRegen += s.qiRegen ?? 0;
    total.qiMightPct += s.qiMightPct ?? 0;
    total.critDamagePct += s.critDamagePct ?? 0;
    total.critChance += s.critChance ?? 0;
    total.skillSpeedBonus += s.skillSpeedBonus ?? 0;
    total.doubleYieldBonus += s.doubleYieldBonus ?? 0;
    total.preservationBonus += s.preservationBonus ?? 0;
    total.xpBonusPct += s.xpBonusPct ?? 0;
    total.meditationQiBonus += s.meditationQiBonus ?? 0;
    total.breakthroughBonusPct += s.breakthroughBonusPct ?? 0;
    total.combatLootBonusPct += s.combatLootBonusPct ?? 0;
    total.puppetBonusDamage += Math.round((s.puppetBonusDamage ?? 0) * mult);
    total.formationPreservationPct += s.formationPreservationPct ?? 0;

    if (s.attackIntervalMs !== undefined) {
      if (isWeapon) weaponBaseInterval = s.attackIntervalMs;
      else intervalModifier += s.attackIntervalMs;
    }
  };

  const slots: EquipmentSlot[] = [
    'mainHand',
    'offHand',
    'head',
    'chest',
    'legs',
    'boots',
    'talismanPouch',
    'arrayPlate',
    'consumable',
    'companion',
    'utility1',
    'utility2',
    'utility3',
  ];
  for (const slot of slots) {
    if (slot === 'utility2' && state.unlockedUtilitySlots < 2) continue;
    if (slot === 'utility3' && state.unlockedUtilitySlots < 3) continue;
    applyItemStats(loadout.equipped[slot], slot === 'mainHand', slot === 'companion');
  }

  total.attackIntervalMs = Math.max(1100, (weaponBaseInterval ?? 2600) + intervalModifier);
  return total;
}

export interface SkillGearSummary {
  skillSpeedBonus: number;
  doubleYieldBonus: number;
  preservationBonus: number;
  xpBonusPct: number;
  meditationQiBonus: number;
  breakthroughBonusPct: number;
}

export function getSkillEquipmentStats(
  state: GameState,
  skill: EquipableSkillId
): SkillGearSummary {
  const sum: SkillGearSummary = {
    skillSpeedBonus: 0,
    doubleYieldBonus: 0,
    preservationBonus: 0,
    xpBonusPct: 0,
    meditationQiBonus: 0,
    breakthroughBonusPct: 0,
  };

  const loadout = getSkillLoadout(state, skill);
  for (const def of SKILL_LOADOUT_SLOTS) {
    if (def.slot === 'utility2' && state.unlockedSkillUtilitySlots < 2) continue;
    const itemId = loadout[def.slot];
    if (!itemId || !ITEMS[itemId]) continue;
    // Stackable skill consumables only grant bonuses while at least 1 charge remains in Spatial Ring
    if (def.slot === 'consumable' && (state.inventory[itemId] ?? 0) <= 0) continue;
    const s = ITEMS[itemId].stats;
    if (!s) continue;
    sum.skillSpeedBonus += s.skillSpeedBonus ?? 0;
    sum.doubleYieldBonus += s.doubleYieldBonus ?? 0;
    sum.preservationBonus += s.preservationBonus ?? 0;
    sum.xpBonusPct += s.xpBonusPct ?? 0;
    sum.meditationQiBonus += s.meditationQiBonus ?? 0;
    sum.breakthroughBonusPct += s.breakthroughBonusPct ?? 0;
  }

  return sum;
}

function getCultivationAndBodyBonuses(state: GameState) {
  const cult = getPathStage('cultivation', state.paths.cultivation.stageIndex).bonuses;
  const body = getPathStage('body', state.paths.body.stageIndex).bonuses;

  return {
    maxHp: cult.maxHp + body.maxHp,
    maxHpMultPct: body.maxHpMultPct ?? 0,
    armor: body.armor ?? 0,
    physicalDamagePct: body.physicalDamagePct ?? 0,
    maxQi: cult.maxQi ?? 0,
    qiRegen: cult.qiRegen ?? 0,
    qiMightPct: cult.qiMightPct ?? 0,
    attack: cult.attack + body.attack,
    strength: cult.strength + body.strength,
    defense: body.armor ?? (cult.defense + body.defense),
    damageReduction: body.damageReduction ?? 0,
    breakthroughBonus: 0,
    doubleLootPct: 0,
    skillSpeedPct: Math.round(cult.skillSpeedPct * 0.28 + body.skillSpeedPct * 0.16),
    inventorySlots: cult.inventorySlots + body.inventorySlots,
  };
}

export function getAllThreePathBonuses(state: GameState) {
  const soulBonuses = getSoulForgingGlobalBonuses(state);
  const soulGuild = getMasteryBonuses(state, 'soulCultivation');
  return {
    ...getCultivationAndBodyBonuses(state),
    accuracyMultPct: soulBonuses.accuracyMultPct,
    mentalResistance: soulBonuses.mentalResistance + (soulGuild.mentalResistance ?? 0),
    critChance: soulBonuses.critChance,
  };
}

export function getMaxInventorySlots(state: GameState): number {
  const pathBonuses = getCultivationAndBodyBonuses(state);
  const worldBonus = WORLD_REALMS[state.worldRealm].ascensionBonus;
  const shop = getShopBonuses(state);
  return (
    BASE_INVENTORY_SLOTS +
    pathBonuses.inventorySlots +
    worldBonus.inventorySlots +
    shop.inventorySlots
  );
}

export function getUsedInventorySlots(state: GameState): number {
  let count = 0;
  for (const qty of Object.values(state.inventory)) {
    if (qty > 0) count++;
  }
  return count;
}

export interface ActionModifiers {
  intervalMs: number;
  speedReductionPct: number;
  xpMultiplier: number;
  doubleYieldChance: number;
  preservationChance: number;
  meditationQiMultiplier: number;
  masteryLevel: number;
  poolPct: number;
}

const ARTISAN_SET = new Set<string>([
  'cooking',
  'forging',
  'alchemy',
  'inscription',
  'arrays',
  'puppetry',
]);
const PATH_SET = new Set<string>(['qiCultivation', 'bodyCultivation', 'soulCultivation']);

export function getActionModifiers(
  state: GameState,
  skill: NonCombatSkillId,
  actionId: string,
  baseIntervalMs: number
): ActionModifiers {
  const pathBonuses = getCultivationAndBodyBonuses(state);
  const worldBonus = WORLD_REALMS[state.worldRealm].ascensionBonus;
  const shop = getShopBonuses(state);
  const gear = getEquipmentStats(state);
  const skillGear = getSkillEquipmentStats(state, skill);
  const div = getDivinationBonuses(state);
  const guildBonuses = getMasteryBonuses(state, skill);
  const masteryLevel = getActionMasteryLevel(state, skill, actionId);
  const poolPct = getMasteryPoolPct(state, skill);

  const isArtisan = ARTISAN_SET.has(skill);
  const isPath = PATH_SET.has(skill);

  const speedPct =
    pathBonuses.skillSpeedPct +
    worldBonus.skillSpeedPct +
    shop.skillSpeedPct[skill] +
    gear.skillSpeedBonus +
    skillGear.skillSpeedBonus +
    div.skillSpeedPct +
    (guildBonuses.speedPct ?? 0);

  const shopXpPct = (shop.skillXpPct[skill] ?? 0) + shop.allSkillXpPct;
  const xpMultiplier =
    1 + (gear.xpBonusPct + skillGear.xpBonusPct + shopXpPct + (guildBonuses.skillXpPct ?? 0)) / 100;
  const doublePct =
    shop.doubleYieldPct[skill] +
    gear.doubleYieldBonus +
    skillGear.doubleYieldBonus +
    div.doubleYieldPct +
    Math.round(pathBonuses.doubleLootPct * 0.5) +
    (guildBonuses.doubleYieldPct ?? 0);

  const preservePct = isArtisan
    ? shop.preservationPct[skill as ArtisanSkillId] +
      gear.preservationBonus +
      skillGear.preservationBonus +
      div.preservationPct +
      (guildBonuses.preservationPct ?? 0)
    : 0;

  const medQiPct = isPath
    ? shop.meditationQiPct +
      gear.meditationQiBonus +
      skillGear.meditationQiBonus +
      div.pathEssencePct +
      (guildBonuses.pathEssencePct ?? 0)
    : 0;

  const clampedSpeedPct = Math.min(72, Math.max(0, speedPct));
  const intervalMs = Math.max(600, Math.round(baseIntervalMs * (1 - clampedSpeedPct / 100)));

  return {
    intervalMs,
    speedReductionPct: clampedSpeedPct,
    xpMultiplier,
    doubleYieldChance: Math.min(0.88, Math.max(0, doublePct / 100)),
    preservationChance: Math.min(0.82, Math.max(0, preservePct / 100)),
    meditationQiMultiplier: 1 + medQiPct / 100,
    masteryLevel,
    poolPct,
  };
}

export interface BodyRefiningModifiers {
  effectiveness: number;
  equippedManual: ItemDef | null;
  hasManualSynergy: boolean;
  speedReductionPct: number;
  speedMultiplier: number;
  stepDurationsMs: number[];
  cycleDurationMs: number;
  totalCycles: number;
  bonusCycles: number;
  totalBatchMs: number;
  preservationChance: number;
  xpMultiplier: number;
  essenceMultiplier: number;
  xpPerCycle: number;
  essencePerCycle: number;
  xpPerBatch: number;
  essencePerBatch: number;
}

export function isBodyManualUnlocked(state: GameState, manualId: string): boolean {
  if (manualId === STARTER_BODY_MANUAL_ID) return true;
  return Boolean(state.unlockedBodyManuals?.includes(manualId));
}

export function isQiManualUnlocked(state: GameState, manualId: string): boolean {
  if (manualId === STARTER_QI_MANUAL_ID) return true;
  return Boolean(state.unlockedQiManuals?.includes(manualId));
}

export function getQiTrainingPreview(state: GameState, actionId: string) {
  const action = getPathTrainingAction(actionId);
  const mods = action
    ? getActionModifiers(state, 'qiCultivation', action.id, action.baseIntervalMs)
    : null;
  return {
    action,
    mods,
    qiGain: action && mods ? Math.round(action.baseEssence * mods.meditationQiMultiplier) : 0,
    xpGain: action && mods ? Math.round(action.xp * mods.xpMultiplier) : 0,
  };
}

export function getEquippedQiManual(state: GameState): ItemDef | null {
  const id = state.equippedQiManualId ?? STARTER_QI_MANUAL_ID;
  const item = id ? ITEMS[id] : null;
  if (item?.qiManual && isQiManualUnlocked(state, item.id)) {
    return item;
  }
  const starter = ITEMS[STARTER_QI_MANUAL_ID];
  return starter?.qiManual ? starter : null;
}

export function getEquippedBodyManual(state: GameState): ItemDef | null {
  const id = state.equippedBodyManualId ?? STARTER_BODY_MANUAL_ID;
  const item = id ? ITEMS[id] : null;
  if (item?.bodyManual && isBodyManualUnlocked(state, item.id)) {
    return item;
  }
  const starter = ITEMS[STARTER_BODY_MANUAL_ID];
  return starter?.bodyManual ? starter : null;
}

export function getBodyRefiningModifiers(
  state: GameState,
  method: BodyTrainingMethodDef
): BodyRefiningModifiers {
  const bodyLevel = getSkillLevel(state, 'bodyCultivation');
  const effectiveness = getBodyMethodEffectiveness(method, bodyLevel);
  const equippedManual = getEquippedBodyManual(state);
  const manualMeta = equippedManual?.bodyManual ?? null;
  const hasManualSynergy = Boolean(manualMeta && manualMeta.pairedMethodId === method.id);

  const pathBonuses = getCultivationAndBodyBonuses(state);
  const worldBonus = WORLD_REALMS[state.worldRealm].ascensionBonus;
  const shop = getShopBonuses(state);
  const gear = getEquipmentStats(state);
  const skillGear = getSkillEquipmentStats(state, 'bodyCultivation');
  const div = getDivinationBonuses(state);
  const guildBonuses = getMasteryBonuses(state, 'bodyCultivation');

  const speedPct =
    pathBonuses.skillSpeedPct +
    worldBonus.skillSpeedPct +
    shop.skillSpeedPct.bodyCultivation +
    gear.skillSpeedBonus +
    skillGear.skillSpeedBonus +
    div.skillSpeedPct +
    (guildBonuses.speedPct ?? 0) +
    (manualMeta?.speedBonusPct ?? 0);
  const clampedSpeedPct = Math.min(72, Math.max(0, speedPct));
  const speedMultiplier = 1 - clampedSpeedPct / 100;

  const manualEfficiencyPct =
    (manualMeta?.efficiencyBonusPct ?? 0) +
    (hasManualSynergy ? BODY_MANUAL_SYNERGY_BONUS_PCT : 0);

  const shopXpPct = (shop.skillXpPct.bodyCultivation ?? 0) + shop.allSkillXpPct;
  const xpMultiplier =
    1 +
    (gear.xpBonusPct +
      skillGear.xpBonusPct +
      shopXpPct +
      (guildBonuses.skillXpPct ?? 0) +
      manualEfficiencyPct) /
      100;

  const essencePct =
    shop.meditationQiPct +
    gear.meditationQiBonus +
    skillGear.meditationQiBonus +
    div.pathEssencePct +
    (guildBonuses.pathEssencePct ?? 0) +
    manualEfficiencyPct;
  const essenceMultiplier = 1 + essencePct / 100;

  const preservePct =
    gear.preservationBonus +
    skillGear.preservationBonus +
    div.preservationPct +
    (guildBonuses.preservationPct ?? 0) +
    (manualMeta?.preservationBonusPct ?? 0);
  const preservationChance = Math.min(0.85, Math.max(0, preservePct / 100));

  const bonusCycles = manualMeta?.bonusCycles ?? 0;
  const totalCycles = method.cycleStep.baseCycles + bonusCycles;
  const stepDurationsMs = method.steps.map((st) =>
    Math.max(400, Math.round(st.durationMs * speedMultiplier))
  );
  const cycleDurationMs = Math.max(
    250,
    Math.round(method.cycleStep.durationMs * speedMultiplier)
  );
  const totalBatchMs =
    stepDurationsMs.reduce((sum, d) => sum + d, 0) + cycleDurationMs * totalCycles;

  const xpPerCycle =
    effectiveness <= 0 ? 0 : Math.max(1, Math.round(method.xpPerCycle * effectiveness * xpMultiplier));
  const essencePerCycle =
    effectiveness <= 0
      ? 0
      : Math.max(1, Math.round(method.essencePerCycle * effectiveness * essenceMultiplier));

  return {
    effectiveness,
    equippedManual,
    hasManualSynergy,
    speedReductionPct: clampedSpeedPct,
    speedMultiplier,
    stepDurationsMs,
    cycleDurationMs,
    totalCycles,
    bonusCycles,
    totalBatchMs,
    preservationChance,
    xpMultiplier,
    essenceMultiplier,
    xpPerCycle,
    essencePerCycle,
    xpPerBatch: xpPerCycle * totalCycles,
    essencePerBatch: essencePerCycle * totalCycles,
  };
}

export interface PlayerCombatStats {
  maxHp: number;
  maxHpMultPct: number;
  maxQi: number;
  rawQiRegenPerSec: number;
  qiRegenPerSec: number;
  maxQiBarrier: number;
  qiBarrierActive: boolean;
  qiBarrierUpkeepPerSec: number;
  qiBarrierRegenPerSec: number;
  qiBarrierRebuildRegenPerSec: number;
  activeSpellId: string | null;
  attack: number;
  strength: number;
  defense: number;
  flatArmor: number;
  armorDrPct: number;
  baseDrPct: number;
  damageReduction: number;
  attackIntervalMs: number;
  critChance: number;
  critDamagePct: number;
  physicalDamagePct: number;
  qiMightPct: number;
  globalAccuracyMultPct: number;
  mentalResistance: number;
  spellAccuracyBonusPct: number;
  talismanAccuracyBonusPct: number;
  talismanPreservationPct: number;
  chainInvocationPct: number;
  auraCostReductionPct: number;
  formationPreservationPct: number;
  formationStrainMult: number;
  formationBaseStoneSum: number;
  combatXpBonusPct: number;
  equippedArrayToolId: string | null;
  arrayToolSlots: number;
  arrayToolIsConsumable: boolean;
  arrayToolPlateQty: number;
  effectiveActiveFormations: string[];
  foodHealPct: number;
  slaughterTaskXpPct: number;
  slaughterTokenPct: number;
  minHit: number;
  maxHit: number;
  puppetBonusDamage: number;
  companionLevel: number;
  companionPowerBonusPct: number;
  combatLevel: number;
  autoEatThresholdPct: number;
  combatLootPct: number;
  weaponStyle: WeaponStyle;
  effectiveStance: CombatStance;
  accuracyRating: number;
  evasionRating: number;
  auraDrainPerAttack: number;
  talismanAmmoId: string | null;
  talismanAmmoCount: number;
}

export function computeArmorDamageReductionPct(flatArmor: number): number {
  if (flatArmor <= 0) return 0;
  return Number(((flatArmor / (flatArmor + 240)) * 45).toFixed(1));
}

export function getPlayerCombatStats(state: GameState): PlayerCombatStats {
  const pathBonuses = getAllThreePathBonuses(state);
  const cultStage = getPathStage('cultivation', state.paths.cultivation.stageIndex);
  const worldBonus = WORLD_REALMS[state.worldRealm].ascensionBonus;
  const gear = getEquipmentStats(state);
  const shop = getShopBonuses(state);
  const div = getDivinationBonuses(state);
  const effectiveActiveFormations = getEffectiveActiveFormations(state);
  const aura = getActiveArrayAuraBonuses(state, effectiveActiveFormations);
  const loadout = getActiveLoadout(state);

  const weaponStyle = getActiveWeaponStyle(state);
  const effectiveStance = getEffectiveCombatStance(state);

  const vit = getSkillLevel(state, 'vitality');
  const might = getSkillLevel(state, 'might');
  const fort = getSkillLevel(state, 'fortitude');
  const qiArts = getSkillLevel(state, 'qiArts');
  const invocation = getSkillLevel(state, 'invocation');
  const combatArrays = getSkillLevel(state, 'combatArrays');

  // Alternating per-level combat skill bonuses (never both on the same level!):
  // Might: even levels (2,4,6...) -> +Accuracy; odd levels (3,5,7...) -> +Crit Damage %
  const mightSteps = Math.max(0, might - 1);
  const mightAccuracySteps = Math.ceil(mightSteps / 2);
  const mightCritDamageSteps = Math.floor(mightSteps / 2);

  // Fortitude: even levels (2,4,6...) -> +Evasion; odd levels (3,5,7...) -> +Base DR %
  const fortSteps = Math.max(0, fort - 1);
  const fortEvasionSteps = Math.ceil(fortSteps / 2);
  const fortBaseDrSteps = Math.floor(fortSteps / 2);

  // Qi Arts -> Spell Accuracy per level; Invocation -> Talisman Accuracy per level
  const spellAccuracyBonusPct = Number((Math.max(0, qiArts - 1) * 0.6).toFixed(1));
  const talismanAccuracyBonusPct = Number((Math.max(0, invocation - 1) * 0.6).toFixed(1));

  // Primary offensive skill matches equipped weapon style!
  const styleLevel =
    weaponStyle === 'qi'
      ? qiArts
      : weaponStyle === 'talisman'
        ? invocation
        : might;

  const stanceAtkMult = effectiveStance === 'accurate' ? 1.15 : 1;
  const stanceDmgMult =
    effectiveStance === 'aggressive' || effectiveStance === 'channeling' ? 1.08 : 1;
  const stanceDefMult =
    effectiveStance === 'bulwark' ? 1.14 : effectiveStance === 'defensive' ? 1.08 : 1;
  const stanceSpeedMult = effectiveStance === 'rapid' ? 0.88 : 1;

  const combatGuild = getAllCombatMasteryBonuses(state);

  // Vitality improves Base HP; Body Refining minor breakthroughs scale Max HP Multiplier %
  const baseHp = 90 + vit * 14 + worldBonus.maxHp + gear.maxHp;
  const maxHpMultPct = pathBonuses.maxHpMultPct + div.maxHpPct + (combatGuild.maxHpPct ?? 0);
  const maxHp = Math.round(baseHp * (1 + maxHpMultPct / 100));

  // Qi Cultivation minor breakthroughs increase Qi Pool & Qi Recovery Rate;
  // Qi Equipment adds Qi Barrier (with maintenance Qi upkeep affecting net Qi recovery!)
  const maxQi = Math.round(
    (80 + qiArts * 8 + pathBonuses.maxQi + gear.qiPool) *
      (1 + (div.maxHpPct + (combatGuild.maxHpPct ?? 0)) / 250)
  );
  const rawQiRegenPerSec = Number(
    (
      (2.8 + qiArts * 0.3 + pathBonuses.qiRegen + gear.qiRegen) *
      (1 + ((combatGuild.qiRegenPct ?? 0) + aura.qiRegenPct) / 100)
    ).toFixed(1)
  );
  const maxQiBarrier = Math.round(gear.qiBarrier * (1 + (combatGuild.qiBarrierPct ?? 0) / 100));
  const qiBarrierActive = maxQiBarrier > 0 && Boolean(state.qiBarrierEnabled);
  const qiBarrierUpkeepPerSec = qiBarrierActive
    ? Number((1.2 + maxQiBarrier * 0.012).toFixed(1))
    : 0;
  // Slow, balanced barrier regen (~3.2% max/s); much faster 4.5x rebuild surge after shattering (at higher Qi cost)
  const qiBarrierRegenPerSec =
    maxQiBarrier > 0 ? Number(Math.max(1.5, maxQiBarrier * 0.032).toFixed(1)) : 0;
  const qiBarrierRebuildRegenPerSec =
    maxQiBarrier > 0 ? Number(Math.max(6.5, maxQiBarrier * 0.145).toFixed(1)) : 0;
  const qiRegenPerSec = Number(Math.max(0.2, rawQiRegenPerSec - qiBarrierUpkeepPerSec).toFixed(1));

  // Flat Armor (Body Refining minor + Equipment + Mastery) -> calculated into % Damage Reduction
  const flatArmor = Math.round(
    (pathBonuses.armor + worldBonus.defense + gear.defense) *
      (1 + (aura.defensePct + (combatGuild.defensePct ?? 0)) / 100) *
      stanceDefMult
  );
  const armorDrPct = computeArmorDamageReductionPct(flatArmor);
  const baseDrPct = Number(
    (
      gear.damageReduction +
      pathBonuses.damageReduction +
      aura.damageReduction +
      (combatGuild.damageReduction ?? 0) +
      fortBaseDrSteps * 0.3
    ).toFixed(1)
  );
  // Total % DR applies to Health damage ONLY (never reduces damage absorbed by Qi Barrier!)
  const damageReduction = Math.min(80, Number((baseDrPct + armorDrPct).toFixed(1)));

  // Evasion: alternating Fortitude Evasion steps + partial Armor footing
  const defense = Math.round(
    (2 + fortEvasionSteps * 2.2 + flatArmor * 0.42) *
      (1 + (aura.defensePct + (combatGuild.defensePct ?? 0)) / 100) *
      stanceDefMult
  );

  // Accuracy: Style base + alternating Might Accuracy (Physical) / Spell Acc (Qi) / Talisman Acc (Invocation)
  // Multiplied globally by Soul Forging Accuracy Multiplier!
  const globalAccuracyMultPct = pathBonuses.accuracyMultPct;
  const styleAccFlat = weaponStyle === 'physical' ? mightAccuracySteps * 2.2 : styleLevel * 0.8;
  const styleAccPct =
    weaponStyle === 'qi'
      ? spellAccuracyBonusPct
      : weaponStyle === 'talisman'
        ? talismanAccuracyBonusPct
        : 0;
  const rawAttack = styleLevel + styleAccFlat + worldBonus.attack + gear.attack;
  const attack = Math.round(
    rawAttack *
      (1 + (div.attackPct + aura.attackPct + (combatGuild.attackPct ?? 0) + styleAccPct) / 100) *
      (1 + globalAccuracyMultPct / 100) *
      stanceAtkMult
  );

  // Multipliers: Body Refining Major -> Physical Damage %; Qi Cultivation Major -> Qi Might %
  const physicalDamagePct = pathBonuses.physicalDamagePct;
  const qiMightPct = pathBonuses.qiMightPct + gear.qiMightPct + (combatGuild.qiMightPct ?? 0);
  const styleDamageMult =
    weaponStyle === 'physical'
      ? 1 + physicalDamagePct / 100
      : weaponStyle === 'qi'
        ? 1 + qiMightPct / 100
        : 1;

  const rawStrength = styleLevel + worldBonus.strength + gear.strength;
  const strength = Math.round(
    rawStrength *
      (1 + (div.attackPct + aura.strengthPct + (combatGuild.strengthPct ?? 0)) / 100) *
      stanceDmgMult *
      styleDamageMult
  );

  // Soul Forging -> Crit Chance %; alternating Might + Mastery -> Crit Damage %
  const critChance = Math.min(
    85,
    Number(
      (
        5 +
        gear.critChance +
        pathBonuses.critChance +
        aura.critChance +
        (combatGuild.critChance ?? 0)
      ).toFixed(1)
    )
  );
  const critDamagePct =
    150 + mightCritDamageSteps * 2 + gear.critDamagePct + (combatGuild.critDamagePct ?? 0);

  const attackIntervalMs = Math.max(
    950,
    Math.round(
      gear.attackIntervalMs *
        stanceSpeedMult *
        (1 - (aura.attackSpeedPct + (combatGuild.combatSpeedPct ?? 0)) / 100)
    )
  );

  const maxHit = Math.max(4, Math.round(4 + strength * 1.18 + cultStage.tier * 8));
  const minHit = Math.max(1, Math.round(maxHit * 0.35));

  const bestOffense = Math.max(might, qiArts, invocation);
  const soulLevelEquiv = Math.round((getTotalSoulForgingLevel(state) / 99) * 72);
  const avgPathIndex =
    (state.paths.cultivation.stageIndex + state.paths.body.stageIndex + soulLevelEquiv) / 3;
  const combatLevel = Math.max(
    1,
    Math.round(
      (vit + fort + bestOffense * 1.35 + combatArrays * 0.35) / 3.7 + avgPathIndex * 2.0
    )
  );

  const arrayToolInfo = getEquippedArrayToolInfo(state);
  const companionScale = getCompanionCombatScaling(state);
  const auraCostReductionPct = Math.min(75, combatGuild.auraCostReductionPct ?? 0);
  const formationPreservationPct = Math.min(
    75,
    (combatGuild.formationPreservationPct ?? 0) + gear.formationPreservationPct
  );
  const stoneCost = computeFormationStoneCost(effectiveActiveFormations, auraCostReductionPct);
  const auraDrainPerAttack = stoneCost.finalCost;
  const formationStrainMult = stoneCost.strainMult;
  const formationBaseStoneSum = stoneCost.baseSum;

  const pouchId = loadout.equipped.talismanPouch;
  const pouchItem = pouchId ? ITEMS[pouchId] : null;
  const talismanAmmoId = pouchItem?.isInvocationAmmo ? pouchId : null;
  const talismanAmmoCount = talismanAmmoId ? state.inventory[talismanAmmoId] ?? 0 : 0;

  return {
    maxHp,
    maxHpMultPct,
    maxQi,
    rawQiRegenPerSec,
    qiRegenPerSec,
    maxQiBarrier,
    qiBarrierActive,
    qiBarrierUpkeepPerSec,
    qiBarrierRegenPerSec,
    qiBarrierRebuildRegenPerSec,
    activeSpellId: state.activeSpellId ?? null,
    attack,
    strength,
    defense,
    flatArmor,
    armorDrPct,
    baseDrPct,
    damageReduction,
    attackIntervalMs,
    critChance,
    critDamagePct,
    physicalDamagePct,
    qiMightPct,
    globalAccuracyMultPct,
    mentalResistance: pathBonuses.mentalResistance,
    spellAccuracyBonusPct,
    talismanAccuracyBonusPct,
    talismanPreservationPct: Math.min(75, combatGuild.talismanPreservationPct ?? 0),
    chainInvocationPct: Math.min(60, combatGuild.chainInvocationPct ?? 0),
    auraCostReductionPct,
    formationPreservationPct,
    formationStrainMult,
    formationBaseStoneSum,
    combatXpBonusPct: aura.combatXpPct,
    equippedArrayToolId: arrayToolInfo.tool?.id ?? null,
    arrayToolSlots: arrayToolInfo.maxSlots,
    arrayToolIsConsumable: arrayToolInfo.isConsumablePlate,
    arrayToolPlateQty: arrayToolInfo.plateQty,
    effectiveActiveFormations,
    foodHealPct: combatGuild.foodHealPct ?? 0,
    slaughterTaskXpPct: combatGuild.slaughterTaskXpPct ?? 0,
    slaughterTokenPct: combatGuild.slaughterTokenPct ?? 0,
    minHit,
    maxHit,
    puppetBonusDamage: Math.round(
      gear.puppetBonusDamage * (1 + (combatGuild.puppetDamagePct ?? 0) / 100)
    ),
    companionLevel: companionScale.level,
    companionPowerBonusPct: companionScale.bonusPct,
    combatLevel,
    autoEatThresholdPct: shop.autoEatThresholdPct,
    combatLootPct:
      shop.combatLootPct +
      gear.combatLootBonusPct +
      div.combatLootPct +
      aura.combatLootPct +
      (combatGuild.combatLootPct ?? 0) +
      Math.round(pathBonuses.doubleLootPct * 0.4),
    weaponStyle,
    effectiveStance,
    accuracyRating: Math.round((attack + 12) * 42),
    evasionRating: Math.round((defense + 10) * 42),
    auraDrainPerAttack,
    talismanAmmoId,
    talismanAmmoCount,
  };
}

export function computeHitChance(attackerAttack: number, defenderDefense: number): number {
  const atkRating = Math.max(1, attackerAttack + 12);
  const defRating = Math.max(1, defenderDefense + 10);
  const ratio = atkRating / (atkRating + defRating * 0.72);
  return Math.min(0.96, Math.max(0.18, ratio));
}

export function computeMonsterMaxHit(monsterStrength: number): number {
  return Math.max(3, Math.round(3 + monsterStrength * 0.92));
}

export interface BreakthroughBreakdown {
  baseRate: number;
  pathSkillBonus: number;
  soulPathBonus: number;
  skillGearBonus: number;
  divinationBonus: number;
  poolBonus: number;
  insightBonus: number;
  pillBonus: number;
  feastBonus: number;
  relicBonus: number;
  talismanBonus: number;
  arrayMultiplierPct: number;
  arrayBonus: number;
  omenBonus: number;
  hasRerollOmen: boolean;
  treasureBonus: number;
  treasureGuaranteesMinor: boolean;
  reserveMultiples: number;
  reserveBonusPerMultiple: number;
  reserveOverchargeBonus: number;
  channeledReserve: number;
  failureReserveSavePct: number;
  failureInsightBonus: number;
  totalChance: number;
  effectiveChanceWithReroll: number;
  isMajorBreakthrough: boolean;
}

export function getBreakthroughBreakdown(
  state: GameState,
  path: DaoPathId,
  slottedItemIds: (string | null)[]
): BreakthroughBreakdown {
  const pathState = state.paths[path];
  const stage = getPathStage(path, pathState.stageIndex);
  const pathSkillId = PATH_SKILL_BY_PATH[path];
  const pathSkillLevel = getSkillLevel(state, pathSkillId);
  const soulBonuses = getPathStage('soul', state.paths.soul.stageIndex).bonuses;
  const pathGear = getSkillEquipmentStats(state, pathSkillId);
  const div = getDivinationBonuses(state);

  const baseRate = stage.baseSuccessRate;
  const pathSkillBonus = Math.min(8, Math.floor(pathSkillLevel / 12));
  const soulPathBonus = soulBonuses.breakthroughBonus ?? 0;
  const skillGearBonus = pathGear.breakthroughBonusPct;
  const divinationBonus = div.breakthroughPct;
  const poolBonus = getMasteryBonuses(state, pathSkillId).breakthroughPct ?? 0;
  const insightBonus = pathState.insightBonus;

  // Resolve active prep items from unlocked generic slots (at most 1 per prep type)
  const slotStatuses = getBreakthroughSlotStatuses(state);
  const prepByType: Partial<
    Record<
      import('../types/game').BreakthroughSlotId,
      import('../types/game').BreakthroughPrepEffect
    >
  > = {};

  for (let i = 0; i < slotStatuses.length; i++) {
    if (!slotStatuses[i].unlocked) continue;
    const id = slottedItemIds[i];
    if (!id || (state.inventory[id] ?? 0) <= 0) continue;
    const item = ITEMS[id];
    if (!item?.breakthroughPrep) continue;
    if (!isBreakthroughItemValidForStage(item, stage)) continue;
    const prepType = item.breakthroughPrep.slot;
    if (!prepByType[prepType]) {
      prepByType[prepType] = item.breakthroughPrep;
    }
  }

  const pillPrep = prepByType.pill ?? null;
  const feastPrep = prepByType.feast ?? null;
  const relicPrep = prepByType.relic ?? null;
  const talismanPrep = prepByType.talisman ?? null;
  const arrayPrep = prepByType.array ?? null;
  const puppetPrep = prepByType.puppet ?? null;
  const omenPrep = prepByType.omen ?? null;
  const treasurePrep = prepByType.treasure ?? null;

  const pillBonus = pillPrep?.successBonusPct ?? 0;
  const feastBonus = feastPrep?.successBonusPct ?? 0;
  const relicBonus = relicPrep?.successBonusPct ?? 0;
  const talismanBonus = talismanPrep?.successBonusPct ?? 0;
  const arrayMultiplierPct = arrayPrep?.pillRelicMultiplierPct ?? 0;
  const arrayBonus =
    arrayMultiplierPct > 0
      ? Math.round(((pillBonus + relicBonus) * arrayMultiplierPct) / 100)
      : 0;
  const omenBonus = omenPrep?.successBonusPct ?? 0;
  const hasRerollOmen = Boolean(omenPrep?.rerollOnFail);

  const isMajorBreakthrough = stage.isMajorBreakthrough;
  const treasureGuaranteesMinor = Boolean(
    treasurePrep && !isMajorBreakthrough && treasurePrep.guaranteesMinor
  );
  const treasureBonus =
    treasurePrep && isMajorBreakthrough ? treasurePrep.majorBonusPct ?? 0 : 0;

  const failureReserveSavePct = Math.min(
    90,
    (feastPrep?.failureReserveSavePct ?? 0) +
      (relicPrep?.failureReserveSavePct ?? 0) +
      (puppetPrep?.failureReserveSavePct ?? 0)
  );
  const failureInsightBonus = 3 + (puppetPrep?.failureInsightBonus ?? 0);

  // Reserve Multiple Overcharge: accumulating 2x+ required reserve grants +3% (Minor) / +2% (Major)
  // per extra multiple, strictly capped at the remaining gap to reach 100% (100 - preReserveTotal).
  const reserveBonusPerMultiple = isMajorBreakthrough ? 2 : 3;
  const reserveMultiples =
    stage.qiRequired > 0 ? Math.floor(pathState.essence / stage.qiRequired) : 0;
  const extraMultiples = Math.max(0, reserveMultiples - 1);

  const preReserveTotal = treasureGuaranteesMinor
    ? 100
    : Math.min(
        100,
        Math.max(
          5,
          baseRate +
            pathSkillBonus +
            soulPathBonus +
            skillGearBonus +
            divinationBonus +
            poolBonus +
            insightBonus +
            pillBonus +
            feastBonus +
            relicBonus +
            talismanBonus +
            arrayBonus +
            omenBonus +
            treasureBonus
        )
      );

  const maxReserveBonusNeeded = Math.max(0, 100 - preReserveTotal);
  const reserveOverchargeBonus = stage.autoBreakthrough
    ? 0
    : Math.min(maxReserveBonusNeeded, extraMultiples * reserveBonusPerMultiple);

  const rawTotal = Math.min(100, preReserveTotal + reserveOverchargeBonus);

  // Channel only the exact multiples needed to supply reserveOverchargeBonus
  const usedReserveMultiples =
    reserveOverchargeBonus <= 0
      ? 1
      : Math.min(
          reserveMultiples,
          1 + Math.ceil(reserveOverchargeBonus / reserveBonusPerMultiple)
        );
  const channeledReserve = stage.qiRequired * usedReserveMultiples;

  const effectiveChanceWithReroll = hasRerollOmen
    ? Math.min(100, Math.round((1 - Math.pow(1 - rawTotal / 100, 2)) * 100))
    : rawTotal;

  return {
    baseRate,
    pathSkillBonus,
    soulPathBonus,
    skillGearBonus,
    divinationBonus,
    poolBonus,
    insightBonus,
    pillBonus,
    feastBonus,
    relicBonus,
    talismanBonus,
    arrayMultiplierPct,
    arrayBonus,
    omenBonus,
    hasRerollOmen,
    treasureBonus,
    treasureGuaranteesMinor,
    reserveMultiples,
    reserveBonusPerMultiple,
    reserveOverchargeBonus,
    channeledReserve,
    failureReserveSavePct,
    failureInsightBonus,
    totalChance: rawTotal,
    effectiveChanceWithReroll,
    isMajorBreakthrough,
  };
}
