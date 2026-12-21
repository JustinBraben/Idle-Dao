export type WorldRealmId = 'mortal' | 'immortal' | 'divine';

export type DaoPathId = 'cultivation' | 'body' | 'soul';

export type PathSkillId = 'qiCultivation' | 'bodyCultivation' | 'soulCultivation';

export type PassiveSkillId = 'farming' | 'beastTaming';

export type GatheringSkillId = 'herbalism' | 'fishing' | 'mining';

export type ArtisanSkillId =
  | 'cooking'
  | 'forging'
  | 'alchemy'
  | 'inscription'
  | 'arrays'
  | 'puppetry';

export type ActiveNonCombatSkillId =
  | GatheringSkillId
  | ArtisanSkillId
  | 'divination';

export type NonCombatSkillId = PathSkillId | ActiveNonCombatSkillId;

export type EquipableSkillId = NonCombatSkillId | PassiveSkillId;

// 7 Melvor-Mapped Xianxia Combat Skills
export type CombatSkillId =
  | 'vitality'
  | 'might'
  | 'fortitude'
  | 'qiArts'
  | 'invocation'
  | 'combatArrays'
  | 'slaughterPath';

export type SkillId = CombatSkillId | PathSkillId | PassiveSkillId | ActiveNonCombatSkillId;

export type WeaponStyle = 'physical' | 'qi' | 'talisman';

export type CombatStance =
  | 'aggressive' // Physical -> 100% Might XP
  | 'defensive' // Physical -> 50% Might / 50% Fortitude XP
  | 'bulwark' // Physical -> 100% Fortitude XP
  | 'channeling' // Qi -> 100% Qi Arts XP
  | 'rapid' // Talisman -> 100% Invocation XP (faster speed)
  | 'accurate'; // Talisman -> 100% Invocation XP (+accuracy)

export type ItemRarity = 'mortal' | 'spirit' | 'earth' | 'heaven' | 'immortal' | 'divine';

export type ItemCategory =
  | 'herb'
  | 'seed'
  | 'fish'
  | 'food'
  | 'ore'
  | 'material'
  | 'healing_pill'
  | 'cultivation_pill'
  | 'breakthrough_pill'
  | 'talisman'
  | 'array'
  | 'puppet'
  | 'body_manual'
  | 'qi_manual'
  | 'equipment'
  | 'skill_gear';

// 13 Character Combat Equipment Slots
export type EquipmentSlot =
  | 'mainHand'
  | 'offHand'
  | 'head'
  | 'chest'
  | 'legs'
  | 'boots'
  | 'talismanPouch'
  | 'arrayPlate'
  | 'consumable'
  | 'companion'
  | 'utility1'
  | 'utility2'
  | 'utility3';

export type ItemEquipSlot =
  | 'mainHand'
  | 'offHand'
  | 'head'
  | 'chest'
  | 'legs'
  | 'boots'
  | 'talismanPouch'
  | 'arrayPlate'
  | 'consumable'
  | 'companion'
  | 'utility';

// 9 Standardized Per-Skill Equipment Loadout Slots (Melvor Idle 2 style)
export type SkillLoadoutSlot =
  | 'tool'
  | 'head'
  | 'chest'
  | 'legs'
  | 'boots'
  | 'gloves'
  | 'utility1'
  | 'utility2'
  | 'consumable';

export type SkillItemSlotType =
  | 'tool'
  | 'head'
  | 'chest'
  | 'legs'
  | 'boots'
  | 'gloves'
  | 'utility'
  | 'consumable';

export type SkillLoadoutGear = Record<SkillLoadoutSlot, string | null>;

export type ViewId =
  | 'combat'
  | 'qiCultivation'
  | 'bodyCultivation'
  | 'soulCultivation'
  | 'farming'
  | 'beastTaming'
  | 'herbalism'
  | 'fishing'
  | 'cooking'
  | 'mining'
  | 'forging'
  | 'alchemy'
  | 'inscription'
  | 'arrays'
  | 'puppetry'
  | 'divination'
  | 'quests'
  | 'inventory'
  | 'shop'
  | 'stats'
  | 'settings';

export interface WorldRealmDef {
  id: WorldRealmId;
  order: number;
  name: string;
  tagline: string;
  description: string;
  color: string;
  stageRange: [number, number];
  ascensionBonus: {
    maxHp: number;
    attack: number;
    strength: number;
    defense: number;
    skillSpeedPct: number;
    inventorySlots: number;
  };
}

export interface ItemStats {
  attack?: number;
  strength?: number;
  defense?: number; // Flat Armor rating
  damageReduction?: number;
  maxHp?: number;
  qiBarrier?: number; // Max Qi Barrier granted by Qi Equipment
  qiPool?: number; // Bonus Max Qi Pool
  qiRegen?: number; // Bonus Qi recovery per second
  qiMightPct?: number; // Spell / Qi damage multiplier %
  critDamagePct?: number; // Bonus Crit Damage %
  attackIntervalMs?: number;
  critChance?: number;
  skillSpeedBonus?: number;
  doubleYieldBonus?: number;
  preservationBonus?: number;
  xpBonusPct?: number;
  meditationQiBonus?: number;
  breakthroughBonusPct?: number;
  combatLootBonusPct?: number;
  puppetBonusDamage?: number; // Extra Spirit Puppet / Beast companion strike damage
  formationPreservationPct?: number; // Chance not to consume a Formation use / Array Plate on cast
}

export interface ItemRequirements {
  skill: SkillId;
  level: number;
}

export type BreakthroughSlotId =
  | 'pill'
  | 'feast'
  | 'relic'
  | 'talisman'
  | 'array'
  | 'puppet'
  | 'omen'
  | 'treasure';

export interface BreakthroughPrepEffect {
  slot: BreakthroughSlotId;
  /** Flat +% breakthrough success rate (Pill, Relic, Talisman, Omen, Feast) */
  successBonusPct?: number;
  /** % of required reserve preserved on failure instead of losing 100% (Feast, Relic, Puppet) */
  failureReserveSavePct?: number;
  /** Bonus % scaling applied to equipped Breakthrough Pill & Lightning Relic (Tribulation Array) */
  pillRelicMultiplierPct?: number;
  /** Extra Dao Insight granted on failure when Scapegoat Puppet sacrifices itself */
  failureInsightBonus?: number;
  /** Grants a second roll on breakthrough failure (Auspicious Omen) */
  rerollOnFail?: boolean;
  /** Heavenly Treasure: guarantees 100% on minor breakthroughs */
  guaranteesMinor?: boolean;
  /** Heavenly Treasure: large flat +% boost on major breakthroughs */
  majorBonusPct?: number;
  /** Heavenly Treasure: must match the current stage's World Realm */
  requiredWorldRealm?: WorldRealmId;
}

export type BreakthroughLoadout = (string | null)[];

export type QiMeditationTheme =
  | 'azure_mist'
  | 'five_elements'
  | 'golden_lotus'
  | 'void_vortex'
  | 'celestial_thunder'
  | 'imperial_sun'
  | 'star_sea'
  | 'creation_dao';

export interface QiManualDef {
  tier: number;
  actionId: string;
  levelReq: number;
  minPathStageIndex: number;
  animationTheme: QiMeditationTheme;
  accentColor: string;
  sourceHint: string;
}

export interface BodyManualDef {
  tier: number;
  levelReq: number;
  efficiencyBonusPct: number;
  speedBonusPct: number;
  preservationBonusPct: number;
  bonusCycles: number;
  pairedMethodId: string;
  sourceHint: string;
}

export interface BodyTrainingStepDef {
  name: string;
  durationMs: number;
}

export interface BodyTrainingCycleStepDef {
  name: string;
  durationMs: number;
  baseCycles: number;
}

export interface BodyTrainingMethodDef {
  id: string;
  worldRealm: WorldRealmId;
  name: string;
  subtitle: string;
  levelReq: number;
  optimalMaxLevel: number;
  zeroEffectLevel: number | null; // null = endgame method that never loses effectiveness
  inputs: Ingredient[];
  steps: BodyTrainingStepDef[];
  cycleStep: BodyTrainingCycleStepDef;
  xpPerCycle: number;
  essencePerCycle: number;
  pairedManualId: string;
  accentColor: string;
}

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: ItemRarity;
  worldRealm: WorldRealmId;
  sellValue: number;
  icon: string;
  slot?: ItemEquipSlot;
  weaponStyle?: WeaponStyle; // Required on mainHand weapons to determine active combat skill XP
  isInvocationAmmo?: boolean; // Consumed from talismanPouch when attacking with Invocation style
  isCombatConsumable?: boolean; // Stackable combat elixir in combat consumable slot (drains 1 per kill)
  arrayToolType?: 'consumable_plate' | 'slotted_tool'; // Early 1-use consumable plates vs reusable 1-3 slot Array Tools
  formationSlots?: number; // Number of simultaneous Formations supported by this Array Tool (1-3)
  engravedFormationId?: string; // Fixed Formation engraved on a consumable_plate Array Plate
  skillGearSkill?: EquipableSkillId | 'all';
  skillGearSlot?: SkillItemSlotType;
  isSkillConsumable?: boolean; // Stackable consumable in skill consumable slot (drains 1 per action)
  stats?: ItemStats;
  requirements?: ItemRequirements;
  additionalRequirements?: ItemRequirements[];
  healAmount?: number; // For healing_pill AND cooked food
  qiGain?: number;
  qiPath?: DaoPathId;
  breakthroughBonus?: number;
  breakthroughPrep?: BreakthroughPrepEffect;
  bodyManual?: BodyManualDef;
  qiManual?: QiManualDef;
  seedCropId?: string;
}

export interface RealmStageDef {
  index: number;
  worldRealm: WorldRealmId;
  realmName: string;
  stageLabel: string;
  fullTitle: string;
  tier: number;
  qiRequired: number;
  isMajorBreakthrough: boolean;
  autoBreakthrough?: boolean;
  isAscensionGate?: boolean;
  ascendsTo?: WorldRealmId;
  baseSuccessRate: number;
  tribulationName?: string;
  bonuses: {
    maxHp: number;
    maxHpMultPct?: number; // Body Refining minor: Max HP multiplier %
    armor?: number; // Body Refining minor: Flat Armor
    physicalDamagePct?: number; // Body Refining major: Physical Damage multiplier %
    maxQi?: number; // Qi Cultivation minor: Qi Pool
    qiRegen?: number; // Qi Cultivation minor: Qi Recovery Rate / s
    qiMightPct?: number; // Qi Cultivation major: Spell / Qi damage multiplier %
    accuracyMultPct?: number; // Soul Forging: Global Accuracy multiplier %
    attack: number;
    strength: number;
    defense: number;
    damageReduction?: number;
    critChance?: number;
    breakthroughBonus?: number;
    doubleLootPct?: number;
    skillSpeedPct: number;
    inventorySlots: number;
  };
  flavor: string;
}

export type SoulSubPathId = 'innerAbyss' | 'spiritCharting' | 'willTempering';

export type InnerAbyssExtractMode = 'layer' | 'instability';

export interface InnerAbyssState {
  xp: number;
  currentLayer: number; // 0 when idle/between runs, 1..33 during active delve
  startingCheckpoint: 1 | 12 | 23;
  unlockedCheckpoints: (1 | 12 | 23)[];
  bossesDefeated: number[]; // 11, 22, 33
  unbankedXp: number;
  unbankedShards: number;
  instabilityPct: number; // 0..100
  activeHazard: string | null;
  recoveryRemainingMs: number;
  extractMode: InnerAbyssExtractMode;
  targetLayer: number;
  maxInstabilityPct: number;
  autoRestart: boolean;
  autoChallengeBoss: boolean;
  highestLayerCleared: number;
  totalExtractions: number;
  totalDeviations: number;
  lastRunSummary: string | null;
}

export type SoulSeaId = 'tranquil_shallows' | 'shattered_tides' | 'boundless_dao_sea';

export type SoulHexTerrain =
  | 'origin'
  | 'water'
  | 'reef'
  | 'fog_bank'
  | 'maelstrom'
  | 'soul_lotus'
  | 'dao_stele'
  | 'sunken_echo'
  | 'sea_beacon';

export interface SpiritChartingState {
  xp: number;
  activeSeaId: SoulSeaId;
  clearedTilesBySea: Record<SoulSeaId, string[]>;
  claimedSteles: string[];
  completedSeas: SoulSeaId[];
  autoSurvey: boolean;
  autoUseBlockers: boolean;
  waypointQueue: string[];
  harvestingTileKey: string | null;
  harvestingSeaId: SoulSeaId | null;
  totalTilesSurveyed: number;
  totalNodeHarvests: number;
}

export type WillStanceId = 'exert' | 'calm' | 'center';

export type WillTemperingTierId =
  | 'mortal_will'
  | 'unshakeable_will'
  | 'heaven_defying_will';

export interface WillTemperingState {
  xp: number;
  activeTier: WillTemperingTierId;
  stance: WillStanceId;
  pressure: number; // 0..100
  resonanceStreak: number;
  overheatFlashMs: number;
  lastSpikeMs: number;
  totalSweetSpotTicks: number;
  totalOverheats: number;
  totalMaterialsCondensed: number;
}

export interface SoulForgingState {
  innerAbyss: InnerAbyssState;
  spiritCharting: SpiritChartingState;
  willTempering: WillTemperingState;
}

export interface DaoPathProgress {
  stageIndex: number;
  essence: number;
  insightBonus: number;
}

export interface SkillMeta {
  id: SkillId;
  name: string;
  subtitle: string;
  description: string;
  group: 'combat' | 'cultivation' | 'passive' | 'non_combat';
  accentColor: string;
  poolCheckpoints?: {
    thresholdPct: number;
    label: string;
    description: string;
  }[];
}

export interface ActivityRareDrop {
  itemId: string;
  chance: number;
}

export interface GatheringActionDef {
  id: string;
  skill: GatheringSkillId;
  worldRealm: WorldRealmId;
  name: string;
  subtitle: string;
  levelReq: number;
  xp: number;
  baseIntervalMs: number;
  itemId: string;
  seedDrop?: {
    itemId: string;
    chance: number;
  };
  rareGearDrops?: ActivityRareDrop[];
  spiritStoneChance?: {
    chance: number;
    min: number;
    max: number;
  };
}

export interface PathTrainingActionDef {
  id: string;
  path: DaoPathId;
  skill: PathSkillId;
  worldRealm: WorldRealmId;
  name: string;
  subtitle: string;
  levelReq: number;
  minPathStageIndex: number;
  xp: number;
  baseEssence: number;
  baseIntervalMs: number;
}

export interface Ingredient {
  itemId: string;
  qty: number;
}

export interface RecipeDef {
  id: string;
  skill: ArtisanSkillId;
  worldRealm: WorldRealmId;
  subCategory: string;
  name: string;
  levelReq: number;
  xp: number;
  baseIntervalMs: number;
  inputs: Ingredient[];
  outputItemId: string;
  outputQty: number;
  engravesFormationId?: string; // Array Engraving: each completion adds +outputQty uses to this Combat Formation
  rareGearDrops?: ActivityRareDrop[];
}

export type FormationRole = 'offensive' | 'defensive' | 'utility';

export interface EngravedFormationSlot {
  auraId: string;
  uses: number;
}

// === COMBAT ARRAYS (Active Toggleable Formations - consumes Spirit Stones + Engraved Uses/Plates & grants Formations XP) ===
export interface CombatArrayAuraDef {
  id: string;
  name: string;
  role: FormationRole;
  subtitle: string;
  description: string;
  levelReq: number; // Combat Formations level required
  worldRealm: WorldRealmId;
  stoneDrainPerAttack: number;
  xpPerDrain: number;
  accentColor: string;
  bonuses: {
    attackPct?: number;
    strengthPct?: number;
    defensePct?: number;
    damageReduction?: number;
    critChance?: number;
    attackSpeedPct?: number;
    qiRegenPct?: number;
    combatLootPct?: number;
    combatXpPct?: number;
  };
}

// === SLAUGHTER PATH (Area-Based Slaughter Masters & Tasks) ===
export interface SlaughterMasterDef {
  id: string;
  name: string;
  zoneId: string;
  worldRealm: WorldRealmId;
  slaughterLevelReq: number;
  extendCost: number;
  rerollCost: number;
  tokensPerKill: number;
  completionTokens: number;
  description: string;
}

export interface AreaSlaughterTask {
  masterId: string;
  zoneId: string;
  worldRealm: WorldRealmId;
  monsterId: string;
  targetCount: number;
  killedCount: number;
  xpPerKill: number;
  completionBonusXp: number;
  completionBonusStones: number;
  tokensPerKill: number;
  completionBonusTokens: number;
  autoSlaughter: boolean;
  extendedCount: number;
}

export interface SlaughterTaskState {
  monsterId: string;
  targetCount: number;
  killedCount: number;
  tier: WorldRealmId;
  xpPerKill: number;
  completionBonusXp: number;
  completionBonusStones: number;
}

// === DIVINATION ===
export interface DivinationModifierDef {
  id: string;
  label: string;
  stat:
    | 'attackPct'
    | 'maxHpPct'
    | 'skillSpeedPct'
    | 'doubleYieldPct'
    | 'preservationPct'
    | 'pathEssencePct'
    | 'breakthroughPct'
    | 'combatLootPct';
  perRank: number;
  maxRank: number;
  moteCostBase: number;
}

export interface ConstellationDef {
  id: string;
  worldRealm: WorldRealmId;
  name: string;
  subtitle: string;
  levelReq: number;
  xp: number;
  baseIntervalMs: number;
  moteYield: number;
  accentColor: string;
  modifiers: DivinationModifierDef[];
  rareGearDrops?: ActivityRareDrop[];
}

// === PASSIVE: SPIRIT FARMING ===
export interface FarmingCropDef {
  id: string;
  worldRealm: WorldRealmId;
  name: string;
  seedItemId: string;
  seedCostStones: number;
  levelReq: number;
  growTimeSeconds: number;
  harvestItemId: string;
  minYield: number;
  maxYield: number;
  xp: number;
}

export interface FarmingPlotState {
  plotId: number;
  unlocked: boolean;
  cropId: string | null;
  elapsedSeconds: number;
  fertilized: boolean;
}

// === PASSIVE: BEAST TAMING ===
export interface CompanionBeastDef {
  id: string;
  worldRealm: WorldRealmId;
  name: string;
  title: string;
  levelReq: number;
  costStones: number;
  inputs: Ingredient[];
  itemId: string;
  xpReward: number;
  description: string;
}

export interface TamedBeastDef {
  id: string;
  worldRealm: WorldRealmId;
  name: string;
  enclosureTitle: string;
  levelReq: number;
  tameCostStones: number;
  feedItemId: string;
  feedQtyPerCycle: number;
  cycleSeconds: number;
  produceItemId: string;
  produceMin: number;
  produceMax: number;
  bonusStones: [number, number];
  xpPerCycle: number;
  passiveBonusText: string;
}

export interface BeastEnclosureState {
  landId: number;
  unlocked: boolean;
  beastId: string | null;
  elapsedSeconds: number;
  bondPct: number;
  fed: boolean;
  storedYieldQty: number;
  storedStones: number;
  storedXp: number;
}

export interface DropEntry {
  itemId: string;
  chance: number;
  minQty: number;
  maxQty: number;
}

export type CombatAreaCategory =
  | 'combat_areas'
  | 'slaughter_zones'
  | 'forbidden_realms'
  | 'secret_trials';

export type ZoneUnlockCondition =
  | { type: 'world_realm'; worldRealm: WorldRealmId }
  | { type: 'quest'; questId: string }
  | { type: 'skill_level'; skill: SkillId; level: number }
  | { type: 'item_owned'; itemId: string }
  | { type: 'monster_kills'; monsterId: string; count: number };

export interface MonsterDef {
  id: string;
  zoneId: string;
  worldRealm: WorldRealmId;
  name: string;
  title: string;
  combatLevel: number;
  isBoss?: boolean;
  enemyStyle?: WeaponStyle;
  element?: string;
  specialAbility?: string;
  passiveTrait?: string;
  maxHp: number;
  attack: number;
  strength: number;
  defense: number;
  attackIntervalMs: number;
  qiReward: number;
  bodyEssenceReward: number;
  soulEssenceReward: number;
  spiritStones: [number, number];
  drops: DropEntry[];
  description: string;
}

export interface CombatZoneDef {
  id: string;
  category: CombatAreaCategory;
  worldRealm: WorldRealmId;
  name: string;
  subtitle: string;
  recommendedRealmIndex: number;
  levelRange: string;
  minLevelHint: string;
  description: string;
  themeColor: string;
  unlockConditions?: ZoneUnlockCondition[];
}

export type ShopCategoryId =
  | 'ring_slots'
  | 'general'
  | 'combat'
  | 'slaughterPath'
  | 'qiCultivation'
  | 'bodyCultivation'
  | 'soulCultivation'
  | 'farming'
  | 'beastTaming'
  | 'herbalism'
  | 'fishing'
  | 'cooking'
  | 'mining'
  | 'forging'
  | 'alchemy'
  | 'inscription'
  | 'arrays'
  | 'puppetry'
  | 'divination';

export interface ShopUpgradeDef {
  id: string;
  name: string;
  category: ShopCategoryId;
  section: string;
  description: string;
  effectSummary: string;
  providesLines?: string[];
  cost: number;
  itemCosts?: { itemId: string; qty: number }[];
  maxPurchases: number;
  costMultiplier?: number;
  requiresUpgradeId?: string;
  requiresSkillLevel?: { skill: SkillId; level: number };
  requiresWorldRealm?: WorldRealmId;
  effect: {
    inventorySlots?: number;
    unlockLoadoutIndex?: number;
    unlockUtilitySlotIndex?: number; // Unlocks Combat Utility Slot 2 (index 2) or 3 (index 3)
    unlockSkillUtilitySlotIndex?: number; // Unlocks 2nd Skill Equipment Utility Slot (index 2)
    skillSpeedPct?: { skill: NonCombatSkillId | 'all'; value: number };
    doubleYieldPct?: { skill: NonCombatSkillId | 'all'; value: number };
    preservationPct?: { skill: ArtisanSkillId | 'all'; value: number };
    passiveSpeedPct?: { skill: PassiveSkillId; value: number };
    passiveDoublePct?: { skill: PassiveSkillId; value: number };
    skillXpPct?: { skill: SkillId | 'all'; value: number };
    meditationQiPct?: number;
    autoEatThresholdPct?: number;
    combatLootPct?: number;
    autoBreakthroughWorldRealm?: WorldRealmId;
    autoSwitchBodyWorldRealm?: WorldRealmId;
    grantItem?: { itemId: string; qty: number };
  };
}

// === MULTI-STEP DIALOGUE QUESTS ===
export type QuestSpeakerId =
  | 'player'
  | 'elder'
  | 'companion'
  | 'sword_saint'
  | 'emissary'
  | 'arbiter';

export interface DialogueLine {
  speaker: QuestSpeakerId;
  speakerName?: string;
  text: string;
}

export type QuestStepObjective =
  | { type: 'reach_path_stage'; path: DaoPathId; stageIndex: number; label: string }
  | { type: 'kill_monster'; monsterId: string; count: number; label: string }
  | { type: 'give_item'; itemId: string; count: number; label: string }
  | { type: 'complete_action'; actionId: string; count: number; label: string }
  | { type: 'equip_any_gear'; count: number; label: string }
  | { type: 'fill_path_essence'; path: DaoPathId; label: string };

export interface QuestStepDef {
  id: string;
  promptText: string;
  objective: QuestStepObjective;
  narration: string;
  dialogue: DialogueLine[];
}

export interface QuestReward {
  spiritStones?: number;
  items?: { itemId: string; qty: number }[];
  ascendsToWorldRealm?: WorldRealmId;
  unlockLoadoutIndex?: number;
}

export interface QuestDef {
  id: string;
  order: number;
  worldRealm: WorldRealmId;
  actLabel: string;
  title: string;
  synopsis: string;
  requirementsSummary: string[];
  prerequisiteQuestId?: string;
  isAscensionQuest?: boolean;
  steps: QuestStepDef[];
  finaleNarration: string;
  finaleDialogue: DialogueLine[];
  reward: QuestReward;
}

export interface SkillProgress {
  xp: number;
  masteryPoolXp: number;
  mastery: Record<string, number>;
}

export interface CombatRuntimeState {
  zoneId: string;
  monsterId: string;
  enemyHp: number;
  enemyMaxHp: number;
  playerAttackElapsedMs: number;
  enemyAttackElapsedMs: number;
  respawnRemainingMs: number;
  paused?: boolean;
  killsThisSession: number;
  totalDamageDealt: number;
  combatLog: CombatLogEntry[];
}

export interface CombatLogEntry {
  id: number;
  timestamp: number;
  kind: 'player_hit' | 'enemy_hit' | 'heal' | 'kill' | 'loot' | 'defeat' | 'system';
  text: string;
}

export type ActiveAction =
  | { type: 'idle' }
  | { type: 'qiCultivation'; actionId: string; elapsedMs: number }
  | {
      type: 'bodyCultivation';
      actionId: string;
      elapsedMs: number;
      stepIndex?: number;
      cycleIndex?: number;
      batchPaid?: boolean;
    }
  | {
      type: 'soulCultivation';
      subPath: SoulSubPathId;
      actionId: string;
      elapsedMs: number;
      targetTileKey?: string;
    }
  | { type: 'herbalism'; actionId: string; elapsedMs: number }
  | { type: 'fishing'; actionId: string; elapsedMs: number }
  | { type: 'mining'; actionId: string; elapsedMs: number }
  | { type: 'cooking'; recipeId: string; elapsedMs: number }
  | { type: 'forging'; recipeId: string; elapsedMs: number }
  | { type: 'alchemy'; recipeId: string; elapsedMs: number }
  | { type: 'inscription'; recipeId: string; elapsedMs: number }
  | { type: 'arrays'; recipeId: string; elapsedMs: number }
  | { type: 'puppetry'; recipeId: string; elapsedMs: number }
  | { type: 'divination'; constellationId: string; elapsedMs: number }
  | { type: 'combat'; combat: CombatRuntimeState };

export interface EquippedGear {
  mainHand: string | null;
  offHand: string | null;
  head: string | null;
  chest: string | null;
  legs: string | null;
  boots: string | null;
  talismanPouch: string | null;
  arrayPlate: string | null;
  consumable: string | null;
  companion: string | null;
  utility1: string | null;
  utility2: string | null;
  utility3: string | null;
}

export interface CharacterLoadout {
  id: number;
  name: string;
  unlocked: boolean;
  equipped: EquippedGear;
  equippedPillId: string | null;
}

export type SkillEquipmentMap = Partial<Record<EquipableSkillId, SkillLoadoutGear>>;

export type RingSortType =
  | 'default'
  | 'name'
  | 'rarity'
  | 'stack_value'
  | 'unit_value'
  | 'quantity'
  | 'category';

export interface RingTabDef {
  id: string;
  name: string;
  iconItemId: string | null;
}

export interface RingConfig {
  tabs: RingTabDef[];
  /** Maps itemId -> tabId; items not mapped belong to tabs[0] */
  itemTabs: Record<string, string>;
  /** Explicit sort order of itemIds when manual sort or explicit sort is run */
  itemOrder: string[];
  /** Items with placeholder enabled remain visible at 0 qty when depleted */
  placeholders: Record<string, boolean>;
  sortType: RingSortType;
  autoSort: boolean;
  autoPlaceholder: boolean;
  lockedConfig: boolean;
  hideShortcutsBar?: boolean;
}

export interface PlayerSettings {
  autoEatEnabled: boolean;
  gameSpeedMultiplier: number;
  showToasts: boolean;
  compactCards: boolean;
  adminMode?: boolean;
  skillDockTopPct?: number;
}

export type MasteryRankId =
  | 'initiate'
  | 'apprentice'
  | 'adept'
  | 'master'
  | 'grandmaster'
  | 'saint';

export interface LifetimeStats {
  totalSpiritStonesEarned: number;
  totalMonstersSlain: number;
  totalBreakthroughs: number;
  totalActionsCompleted: number;
  totalPillsRefined: number;
  totalArtifactsForged: number;
  totalCropsHarvested: number;
  totalBeastCollections: number;
  slaughterTasksCompleted: number;
  playTimeSeconds: number;
  monsterKills: Record<string, number>;
  actionCompletions: Record<string, number>;
  itemsObtained: Record<string, number>;
  // Mastery Guild telemetry
  skillActionTotals: Partial<Record<SkillId, number>>;
  preservedBySkill: Partial<Record<SkillId, number>>;
  doubledBySkill: Partial<Record<SkillId, number>>;
  combatKillsByStyle: Partial<Record<WeaponStyle, number>>;
  combatKillsByKey: Record<string, number>;
  defensiveKills: number;
  auraAttacksLanded: number;
  companionHitsLanded: number;
  bossKills: number;
  totalDamageTaken?: number;
  spellsCast?: number;
  talismansPreserved?: number;
  chainInvocations?: number;
  critsLanded?: number;
  masteryBonusPoints?: Partial<Record<SkillId, number>>;
  deaths?: number;
  gearLostOnDeath?: number;
}

export interface DeathReport {
  monsterName: string;
  zoneName: string;
  killsThisSession: number;
  lostItemId: string | null;
  lostSlot: EquipmentSlot | null;
  diedAt: number;
}

export type SpellSchoolId = 'mortal' | 'immortal' | 'divine' | 'forbidden';

export type SpellIconId =
  | 'wind'
  | 'water'
  | 'earth'
  | 'flame'
  | 'lightning'
  | 'ice'
  | 'sword'
  | 'sun'
  | 'moon'
  | 'star'
  | 'void'
  | 'blood'
  | 'skull'
  | 'shield'
  | 'lotus'
  | 'cosmos';

export interface QiSpellDef {
  id: string;
  name: string;
  school: SpellSchoolId;
  levelReq: number;
  qiCost: number;
  hpCostPct?: number;
  bonusDamage: number;
  damageMult: number;
  critBonusPct?: number;
  lifestealPct?: number;
  armorPiercePct?: number;
  guaranteedHit?: boolean;
  bonusQiArtsXp: number;
  icon: SpellIconId;
  accentColor: string;
  element: string;
  description: string;
}

export interface GameState {
  version: number;
  daoistName: string;
  createdAt: number;
  lastSavedAt: number;
  spiritStones: number;
  starlightMotes: number;
  worldRealm: WorldRealmId;
  paths: Record<DaoPathId, DaoPathProgress>;
  soulForging: SoulForgingState;
  unlockedBodyManuals: string[];
  equippedBodyManualId: string | null;
  unlockedQiManuals: string[];
  equippedQiManualId: string | null;
  autoSwitchBodyMethod: boolean;
  autoBreakthroughEnabled: Record<DaoPathId, boolean>;
  breakthroughLoadouts: Record<DaoPathId, BreakthroughLoadout>;
  currentHp: number;
  currentQi: number;
  qiBarrierEnabled: boolean;
  currentQiBarrier: number;
  qiBarrierShatterCooldownMs: number;
  qiBarrierRebuilding: boolean;
  activeSpellId: string | null;
  combatStance: CombatStance;
  unlockedUtilitySlots: number; // Combat utility belt: starts at 1; unlock up to 3!
  unlockedSkillUtilitySlots: number; // Skill equipment utility slots: starts at 1; unlock 2nd!
  unlockedBreakthroughSlotsOverride?: number; // Optional Admin override to unlock all 8 breakthrough prep slots
  activeArrayAuras: string[]; // Active Combat Formations (up to equipped Array Tool's formationSlots, max 3)
  formationCharges: Record<string, number>; // Legacy charge pool
  arrayToolEngravings: Record<string, (EngravedFormationSlot | null)[]>; // Per-tool engraved Formation slots & remaining uses
  selectedEngravingToolId: string | null; // Currently selected Slotted Array Tool in Array Engraving
  slaughterTokens: number;
  activeSlaughterMasterId: string;
  slaughterTasksByMaster: Record<string, AreaSlaughterTask>;
  slaughterTask: SlaughterTaskState | null;
  loadouts: CharacterLoadout[];
  activeLoadoutIndex: number;
  skillEquipment: SkillEquipmentMap;
  divinationRanks: Record<string, number>;
  farmingPlots: FarmingPlotState[];
  beastEnclosures: BeastEnclosureState[];
  inventory: Record<string, number>;
  lockedItems: Record<string, boolean>;
  ringConfig: RingConfig;
  skills: Record<SkillId, SkillProgress>;
  shopPurchases: Record<string, number>;
  completedQuestIds: string[];
  questStepProgress: Record<string, number>;
  activeAction: ActiveAction;
  deathReport?: DeathReport | null;
  settings: PlayerSettings;
  stats: LifetimeStats;
}

export interface GameEvent {
  id: string;
  kind: 'level_up' | 'mastery_up' | 'breakthrough' | 'rare_drop' | 'quest' | 'warning' | 'info';
  title: string;
  detail?: string;
}

export interface OfflineSummary {
  elapsedSeconds: number;
  simulatedSeconds: number;
  actionLabel: string;
  actionsCompleted: number;
  monstersSlain: number;
  qiGained: number;
  bodyEssenceGained: number;
  soulEssenceGained: number;
  spiritStonesGained: number;
  xpGained: Partial<Record<SkillId, number>>;
  itemsGained: Record<string, number>;
  itemsConsumed: Record<string, number>;
  stoppedReason?: string;
}
