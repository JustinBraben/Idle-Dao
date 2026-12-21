import { describe, expect, it } from 'vitest';
import {
  BODY_MANUAL_IDS,
  BODY_TRAINING_METHODS,
  getBodyMethodEffectiveness,
  STARTER_BODY_MANUAL_ID,
} from '../../data/bodyRefining';
import {
  BREAKTHROUGH_SLOTS,
  getBreakthroughSlotStatuses,
  getUnlockedBreakthroughSlotCount,
} from '../../data/breakthrough';
import { COMBAT_AREA_CATEGORIES, COMBAT_ZONES, getMonstersByZone, MONSTERS } from '../../data/combat';
import {
  COMBAT_ARRAY_AURAS,
  computeFormationStoneCost,
  getCombatArrayAura,
  STANCES_BY_WEAPON_STYLE,
} from '../../data/combatAuras';
import { CONSTELLATIONS } from '../../data/divination';
import { formatItemCategory, ITEMS } from '../../data/items';
import { getItemUsageInfo } from '../../data/itemSources';
import { getMasteryGuildSummary, MASTERY_RANKS } from '../../data/masteryGuild';
import { COMPANION_BEASTS, FARMING_CROPS, TAMED_BEASTS } from '../../data/passive';
import { QUESTS } from '../../data/quests';
import { getMajorRealmGroups, getPathStage, getPathStages, REALMS, WORLD_REALMS } from '../../data/realms';
import { ALL_RECIPES } from '../../data/recipes';
import {
  getShopCategoryForView,
  SHOP_CATEGORIES,
  SHOP_UPGRADES,
} from '../../data/shop';
import {
  DAO_STELES,
  findShortestHexPath,
  getSoulSubPathCap,
  getSoulSubPathLevel,
  getTotalSoulForgingLevel,
  SOUL_SEAS,
  soulSubPathXpForLevel,
} from '../../data/soulForging';
import { getSpellsBySchool, QI_SPELLS, SPELL_SCHOOLS } from '../../data/spells';
import { getSlaughterMastersByRealm, SLAUGHTER_MASTERS } from '../../data/slaughter';
import {
  FISHING_ACTIONS,
  HERBALISM_ACTIONS,
  MINING_ACTIONS,
  PATH_TRAINING_ACTIONS,
  SKILLS,
} from '../../data/skills';
import {
  adminCompleteQuests,
  adminFillMasteryPools,
  adminFillPathEssence,
  adminGrantBreakthroughKit,
  adminSetPathStage,
  adminSetSkillLevel,
  adminSetWorldRealm,
  adminUnlockAllSlotsAndUpgrades,
} from '../admin';
import {
  computeArmorDamageReductionPct,
  getActionModifiers,
  getArrayToolSlots,
  getBodyRefiningModifiers,
  getBreakthroughBreakdown,
  getDivinationBonuses,
  getPlayerCombatStats,
  isAutoBreakthroughUnlockedForStage,
  isAutoSwitchBodyUnlockedForWorldRealm,
} from '../modifiers';
import { simulateOfflineProgress } from '../offline';
import {
  assignBeastToLand,
  buyFarmingSeeds,
  collectBeastEnclosures,
  harvestFarmPlots,
  plantFarmPlot,
  tameBattleCompanion,
  unlockFarmPlot,
} from '../passive';
import { getQuestStepState } from '../quests';
import {
  addRingTab,
  deleteRingTab,
  exportRingConfigString,
  getItemTabId,
  importRingConfigString,
  moveItemsToRingTab,
  renameRingTab,
  setRingTabIcon,
  toggleRingPlaceholder,
  updateRingSettings,
} from '../ring';
import { exportSaveString, importSaveString, migrateSaveState } from '../save';
import {
  clickSpiritChartingHex,
  extractInnerAbyss,
  selectSoulSea,
  setWillTemperingStance,
  setWillTemperingTier,
  startInnerAbyssDelve,
  startSpiritChartingAuto,
  startWillTempering,
  updateInnerAbyssConfig,
} from '../soulForging';
import {
  attemptPathBreakthrough,
  attuneDivinationOmen,
  buyShopUpgrade,
  claimQuestReward,
  createInitialState,
  eatEquippedPillManual,
  equipBodyManual,
  equipHealingPill,
  equipItem,
  equipSkillItem,
  extendSlaughterMasterTask,
  fightSlaughterMasterTask,
  giveQuestStepItem,
  rerollSlaughterMasterTask,
  selectActiveSpell,
  selectEngravingTool,
  setBreakthroughSlotItem,
  setCombatStance,
  startCombatWithMonster,
  startBodyTraining,
  startDivination,
  startGathering,
  startPathTraining,
  startRecipe,
  swapOutArrayToolFormation,
  switchCharacterLoadout,
  toggleAutoBreakthrough,
  toggleAutoSwitchBodyMethod,
  toggleCombatArrayAura,
  toggleQiBarrier,
  toggleSlaughterMasterAuto,
  unequipSkillGearSlot,
  upgradeDivinationModifier,
} from '../state';
import { tickGameState } from '../tick';
import { levelFromXp, MAX_LEVEL, xpForLevel } from '../xp';
import { evaluateZoneUnlock, isZoneUnlocked } from '../zones';

describe('Idle Dao v5 Data Integrity', () => {
  it('all recipes, gathering nodes, path arts, constellations, passive tables, auras & drops reference valid items', () => {
    const zoneIds = new Set(COMBAT_ZONES.map((z) => z.id));

    expect(SKILLS.arrays.name).toBe('Array Engraving');
    expect(SKILLS.combatArrays.name).toBe('Formations');
    expect(COMBAT_ARRAY_AURAS.length).toBeGreaterThanOrEqual(7);

    for (const rec of ALL_RECIPES) {
      if (rec.engravesFormationId) {
        expect(
          getCombatArrayAura(rec.engravesFormationId),
          `Missing engraved formation ${rec.engravesFormationId} in ${rec.id}`
        ).toBeDefined();
      } else {
        expect(ITEMS[rec.outputItemId], `Missing output ${rec.outputItemId}`).toBeDefined();
      }
      for (const ing of rec.inputs) {
        expect(ITEMS[ing.itemId], `Missing input ${ing.itemId} in ${rec.id}`).toBeDefined();
      }
      for (const rd of rec.rareGearDrops ?? []) {
        expect(ITEMS[rd.itemId], `Missing rare drop ${rd.itemId}`).toBeDefined();
      }
    }

    for (const a of [...HERBALISM_ACTIONS, ...FISHING_ACTIONS, ...MINING_ACTIONS]) {
      expect(ITEMS[a.itemId], `Missing gather item ${a.itemId}`).toBeDefined();
      if (a.seedDrop) expect(ITEMS[a.seedDrop.itemId]).toBeDefined();
      for (const rd of a.rareGearDrops ?? []) {
        expect(ITEMS[rd.itemId], `Missing rare gather drop ${rd.itemId}`).toBeDefined();
      }
    }

    for (const m of PATH_TRAINING_ACTIONS) {
      expect(m.baseEssence).toBeGreaterThan(0);
      expect(m.xp).toBeGreaterThan(0);
      expect('byproduct' in m).toBe(false);
      expect('rareGearDrops' in m).toBe(false);
    }

    for (const c of CONSTELLATIONS) {
      expect(c.modifiers.length).toBeGreaterThanOrEqual(3);
      for (const rd of c.rareGearDrops ?? []) {
        expect(ITEMS[rd.itemId]).toBeDefined();
      }
    }

    for (const crop of FARMING_CROPS) {
      expect(ITEMS[crop.seedItemId]).toBeDefined();
      expect(ITEMS[crop.harvestItemId]).toBeDefined();
    }

    for (const beast of TAMED_BEASTS) {
      expect(ITEMS[beast.feedItemId]).toBeDefined();
      expect(ITEMS[beast.produceItemId]).toBeDefined();
    }

    for (const cb of COMPANION_BEASTS) {
      expect(ITEMS[cb.itemId]).toBeDefined();
      expect(ITEMS[cb.itemId].slot).toBe('companion');
      for (const ing of cb.inputs) {
        expect(ITEMS[ing.itemId]).toBeDefined();
      }
    }

    // Array Flags equip in the Array Tool (arrayPlate) slot and drop from monsters
    const arrayFlags = Object.values(ITEMS).filter((i) => i.id.startsWith('array_flag_'));
    expect(arrayFlags.length).toBeGreaterThanOrEqual(6);
    for (const flag of arrayFlags) {
      expect(flag.slot).toBe('arrayPlate');
      expect(
        MONSTERS.some((m) => m.drops.some((d) => d.itemId === flag.id)),
        `Array Flag ${flag.id} should be in a monster drop pool`
      ).toBe(true);
    }

    for (const mob of MONSTERS) {
      expect(zoneIds.has(mob.zoneId), `Missing zone ${mob.zoneId}`).toBe(true);
      for (const d of mob.drops) {
        expect(ITEMS[d.itemId], `Missing monster drop ${d.itemId}`).toBeDefined();
      }
    }

    // Verify all 15 combat zones have monsters & valid unlock conditions
    const questIds = new Set(QUESTS.map((q) => q.id));
    const mobIds = new Set(MONSTERS.map((m) => m.id));
    expect(COMBAT_AREA_CATEGORIES.length).toBe(4);
    expect(COMBAT_AREA_CATEGORIES.find((c) => c.id === 'slaughter_zones')?.name).toBe('Slaughter Realm');
    expect(COMBAT_ZONES.length).toBe(15);

    // Verify item source/usage indexing for drop hover popups
    const mapUsage = getItemUsageInfo('map_bamboo_secret');
    expect(mapUsage.foundIn.some((t) => t.label === 'Combat')).toBe(true);
    expect(mapUsage.unlocksAreas).toContain('Hidden Bamboo Thicket');
    expect(mapUsage.unlocksAreas).toContain('Sunken Formation Ruins');
    const herbUsage = getItemUsageInfo('herb_spirit_grass');
    expect(herbUsage.foundIn.some((t) => t.label === 'Herb Gathering')).toBe(true);
    expect(herbUsage.usedIn.some((t) => t.label === 'Alchemy')).toBe(true);
    for (const z of COMBAT_ZONES) {
      expect(getMonstersByZone(z.id).length, `Zone ${z.id} has no monsters`).toBeGreaterThan(0);
      for (const cond of z.unlockConditions ?? []) {
        if (cond.type === 'quest') expect(questIds.has(cond.questId)).toBe(true);
        if (cond.type === 'item_owned') expect(ITEMS[cond.itemId]).toBeDefined();
        if (cond.type === 'skill_level') expect(SKILLS[cond.skill]).toBeDefined();
        if (cond.type === 'monster_kills') expect(mobIds.has(cond.monsterId)).toBe(true);
      }
    }
  });

  it('all multi-step quests reference valid items, monsters, actions, stages, and dialogue', () => {
    const monsterIds = new Set(MONSTERS.map((m) => m.id));
    const actionIds = new Set([
      ...PATH_TRAINING_ACTIONS.map((a) => a.id),
      ...HERBALISM_ACTIONS.map((a) => a.id),
      ...FISHING_ACTIONS.map((a) => a.id),
      ...MINING_ACTIONS.map((a) => a.id),
      ...ALL_RECIPES.map((r) => r.id),
    ]);

    for (const q of QUESTS) {
      expect(q.steps.length).toBeGreaterThanOrEqual(2);
      expect(q.finaleDialogue.length).toBeGreaterThanOrEqual(1);

      for (const step of q.steps) {
        expect(step.dialogue.length).toBeGreaterThanOrEqual(1);
        const obj = step.objective;
        if (obj.type === 'kill_monster') {
          expect(monsterIds.has(obj.monsterId)).toBe(true);
        } else if (obj.type === 'give_item') {
          expect(ITEMS[obj.itemId]).toBeDefined();
        } else if (obj.type === 'complete_action') {
          expect(actionIds.has(obj.actionId)).toBe(true);
        } else if (obj.type === 'reach_path_stage') {
          expect(getPathStages(obj.path)[obj.stageIndex]).toBeDefined();
        }
      }

      for (const ri of q.reward.items ?? []) {
        expect(ITEMS[ri.itemId]).toBeDefined();
      }
    }
  });
});

describe('7 Melvor-Mapped Combat Skills & 11-Slot Equipment', () => {
  it('trains Might, Fortitude, Qi Arts, Invocation, Vitality, Formations & Slaughter Path per weapon/stance/aura/bounty', () => {
    // 1. Physical weapon (Aggressive) -> Vitality + Might
    let s = createInitialState();
    s.inventory['wpn_iron_sword'] = 1;
    s = equipItem(s, 'wpn_iron_sword').state;
    s = startCombatWithMonster(s, 'mob_boar');
    s = tickGameState(s, 6000, () => 0.1).state;
    expect(levelFromXp(createInitialState().skills.vitality.xp)).toBe(1);
    expect(s.skills.vitality.xp).toBeGreaterThan(0);
    expect(s.skills.might.xp).toBeGreaterThan(0);
    expect(s.skills.fortitude.xp).toBe(0);

    // 2. Switch to Defensive stance -> splits XP with Fortitude!
    s = setCombatStance(s, 'defensive');
    s = tickGameState(s, 6000, () => 0.1).state;
    expect(s.skills.fortitude.xp).toBeGreaterThan(0);

    // 3. Equip Qi weapon -> auto-aligns to Channeling stance & trains Qi Arts!
    s.inventory['wpn_qi_staff_mortal'] = 1;
    s = equipItem(s, 'wpn_qi_staff_mortal').state;
    s = setCombatStance(s, 'channeling');
    s = tickGameState(s, 6000, () => 0.1).state;
    expect(s.skills.qiArts.xp).toBeGreaterThan(0);

    // 4. Equip Invocation Brush + Invocation Slip in Talisman Pouch -> consumes ammo & trains Invocation!
    s.inventory['wpn_talisman_brush_1'] = 1;
    s = equipItem(s, 'wpn_talisman_brush_1').state;
    s = equipItem(s, 'ammo_lightning_talisman').state;
    s = startCombatWithMonster(s, 'mob_bandit'); // Fresh enemy so drop doesn't refill ammo
    const beforeAmmo = s.inventory['ammo_lightning_talisman'];
    s = tickGameState(s, 2400, () => 0.4).state;
    expect(s.skills.invocation.xp).toBeGreaterThan(0);
    expect(s.inventory['ammo_lightning_talisman']).toBeLessThan(beforeAmmo);

    // 5. Equip Consumable Array Plate -> activates Formation, consumes 1 plate & Spirit Stones/cast & grants Formations XP!
    s = startCombatWithMonster(s, 'mob_jade_wolf');
    s.spiritStones = 200;
    s.inventory['wpn_soul_bell_1'] = 1;
    s = equipItem(s, 'wpn_soul_bell_1').state;
    // Without an Array Tool equipped, activating a formation is blocked
    expect(toggleCombatArrayAura(s, 'aura_blade_intent').error).toBeDefined();
    s.inventory['plate_blade_intent'] = 5;
    s = equipItem(s, 'plate_blade_intent').state;
    expect(s.activeArrayAuras).toContain('aura_blade_intent');
    const beforePlates = s.inventory['plate_blade_intent'];
    const beforeStones = s.spiritStones;
    const beforeQiArts = s.skills.qiArts.xp;
    s = tickGameState(s, 2400, () => 0.4).state;
    expect(s.skills.qiArts.xp).toBeGreaterThan(beforeQiArts);
    expect(s.skills.combatArrays.xp).toBeGreaterThan(0);
    expect(s.inventory['plate_blade_intent']).toBeLessThan(beforePlates);
    expect(s.spiritStones).toBeLessThan(beforeStones);

    // 6. Complete a Slaughter Bounty Task -> gains Slaughter Path XP on task completion!
    const bountyMobId = s.slaughterTask!.monsterId;
    s = startCombatWithMonster(s, bountyMobId);
    s.slaughterTasksByMaster['sm_outskirts'] = {
      ...s.slaughterTasksByMaster['sm_outskirts'],
      monsterId: bountyMobId,
      targetCount: 1,
      killedCount: 0,
    };
    for (let i = 0; i < 40; i++) {
      s = tickGameState(s, 500, () => 0.15).state;
      if (s.skills.slaughterPath.xp > 0) break;
    }
    expect(s.skills.slaughterPath.xp).toBeGreaterThan(0);
  });

  it('starts with 1 Utility Slot unlocked and unlocks Utility Slots 2 & 3 via Sect Pavilion', () => {
    let state = createInitialState();
    expect(state.unlockedUtilitySlots).toBe(1);

    state.spiritStones = 5000;
    state.inventory['ring_iron_band'] = 2;
    state.inventory['puppet_iron_scout'] = 1;
    state.inventory['array_spirit_gathering'] = 1;
    state.inventory['off_iron_buckler'] = 1;
    state.inventory['legs_iron_greaves'] = 1;

    // Equip Array Plate, Off-Hand, Legs, Utility 1, and Companion Puppet
    state = equipItem(state, 'array_spirit_gathering').state;
    state = equipItem(state, 'off_iron_buckler').state;
    state = equipItem(state, 'legs_iron_greaves').state;
    state = equipItem(state, 'ring_iron_band').state;
    state = equipItem(state, 'puppet_iron_scout').state;

    expect(state.loadouts[0].equipped.arrayPlate).toBe('array_spirit_gathering');
    expect(state.loadouts[0].equipped.offHand).toBe('off_iron_buckler');
    expect(state.loadouts[0].equipped.legs).toBe('legs_iron_greaves');
    expect(state.loadouts[0].equipped.utility1).toBe('ring_iron_band');
    expect(state.loadouts[0].equipped.utility2).toBeNull();
    expect(state.loadouts[0].equipped.companion).toBe('puppet_iron_scout');
    expect(getPlayerCombatStats(state).puppetBonusDamage).toBeGreaterThan(0);

    // Purchase Utility Belt Seal II -> unlocks Utility Slot 2 so a 2nd Spirit Ring goes into utility2!
    const bought = buyShopUpgrade(state, 'shop_utility_slot_2');
    expect(bought.error).toBeUndefined();
    expect(bought.state.unlockedUtilitySlots).toBe(2);

    const eq2 = equipItem(bought.state, 'ring_iron_band').state;
    expect(eq2.loadouts[0].equipped.utility1).toBe('ring_iron_band');
    expect(eq2.loadouts[0].equipped.utility2).toBe('ring_iron_band');
  });

  it('bonds Tamed Beast Battle Companions in Beast Taming and equips them in the Companion slot', () => {
    let s = createInitialState();
    s.spiritStones = 500;
    s.inventory['core_beast_minor'] = 3;
    s.inventory['herb_spirit_grass'] = 6;

    const bonded = tameBattleCompanion(s, 'cb_spirit_fox');
    expect(bonded.error).toBeUndefined();
    expect(bonded.state.inventory['comp_beast_spirit_fox']).toBe(1);
    expect(bonded.state.skills.beastTaming.xp).toBeGreaterThan(0);

    const equipped = equipItem(bonded.state, 'comp_beast_spirit_fox').state;
    expect(equipped.loadouts[0].equipped.companion).toBe('comp_beast_spirit_fox');
    expect(getPlayerCombatStats(equipped).puppetBonusDamage).toBe(8);
  });
});

describe('Cultivation Paths, Passive Skills, Divination & v4 -> v5 Save Migration', () => {
  it('trains Qi, Body, and Soul independently, auto-breaks through Mortal, and applies distinct stats', () => {
    let state = createInitialState();
    const baseStats = getPlayerCombatStats(state);
    expect(getPathStage('cultivation', state.paths.cultivation.stageIndex).fullTitle).toBe('Mortal');
    expect(getPathStage('body', state.paths.body.stageIndex).fullTitle).toBe('Mortal');
    expect(getPathStage('soul', state.paths.soul.stageIndex).fullTitle).toBe('Mortal');

    // Training Body past the Mortal threshold (60) naturally advances to Stage 1 with zero bottlenecks!
    state = startBodyTraining(state, 'body_mortal_stance').state;
    const bodyTick = tickGameState(state, 18_000, () => 0.5);
    state = bodyTick.state;
    expect(state.paths.body.stageIndex).toBeGreaterThanOrEqual(1);
    expect(getPathStage('body', 1).fullTitle).toBe('Skin & Sinew Tempering (Early)');
    // Legacy per-action Mastery Lv toasts must not fire (only real skill level-ups matching true skill level)
    expect(bodyTick.events.some((e) => e.kind === 'mastery_up')).toBe(false);
    const bodyLvlEvents = bodyTick.events.filter((e) => e.kind === 'level_up');
    const actualBodyLvl = levelFromXp(state.skills.bodyCultivation.xp);
    if (bodyLvlEvents.length > 0) {
      expect(bodyLvlEvents[bodyLvlEvents.length - 1].title).toBe(
        `Body Refining reached Level ${actualBodyLvl}!`
      );
    }

    // Body Refining advances naturally past Stage 1 -> Stage 2 without any breakthrough roll
    state.paths.body.essence = getPathStages('body')[state.paths.body.stageIndex].qiRequired;
    const bodyAdv = tickGameState(state, 500, () => 0.99).state;
    expect(bodyAdv.paths.body.stageIndex).toBeGreaterThan(state.paths.body.stageIndex);
    expect(getPlayerCombatStats(bodyAdv).maxHp).toBeGreaterThan(baseStats.maxHp);

    // Training Soul Forging raises independent sub-path level, total Soul Forging level, Crit Chance & Mental Resistance with zero bottlenecks!
    let soulState = startWillTempering(bodyAdv);
    soulState = setWillTemperingStance(soulState, 'exert');
    soulState = tickGameState(soulState, 15_000, () => 0.5).state;
    expect(getTotalSoulForgingLevel(soulState)).toBeGreaterThanOrEqual(1);
    expect(getPlayerCombatStats(soulState).critChance).toBeGreaterThan(baseStats.critChance);
    expect(getPlayerCombatStats(soulState).mentalResistance).toBeGreaterThan(baseStats.mentalResistance);
  });

  it('studies Divination constellations for Starlight Motes and permanent star buffs', () => {
    let state = createInitialState();
    const baseHp = getPlayerCombatStats(state).maxHp;

    state = startDivination(state, 'const_azure_dragon');
    state = tickGameState(state, 35_000, () => 0.5).state;
    expect(state.starlightMotes).toBeGreaterThanOrEqual(10);

    const upgraded = upgradeDivinationModifier(state, 'div_ad_hp');
    expect(upgraded.error).toBeUndefined();
    expect(getDivinationBonuses(upgraded.state).maxHpPct).toBe(2);
    expect(getPlayerCombatStats(upgraded.state).maxHp).toBeGreaterThan(baseHp);
  });

  it('supports Spirit Fishing and Spirit Cooking meals in the Combat Healing Pouch', () => {
    let state = createInitialState();
    state.inventory['herb_spirit_grass'] = 5;
    state = startGathering(state, 'fishing', 'fish_act_carp');
    state = tickGameState(state, 15_000, () => 0.5).state;
    expect(state.inventory['fish_silver_carp']).toBeGreaterThanOrEqual(2);

    const cook = startRecipe(state, 'cooking', 'cook_steamed_carp');
    expect(cook.error).toBeUndefined();
    let cookedState = tickGameState(cook.state, 15_000, () => 0.99).state;
    expect(cookedState.inventory['food_steamed_carp']).toBeGreaterThanOrEqual(1);

    cookedState = equipHealingPill(cookedState, 'food_steamed_carp');
    cookedState.currentHp = 20;
    const ate = eatEquippedPillManual(cookedState);
    expect(ate.healed).toBeGreaterThan(0);
  });

  it('runs Passive Spirit Farming and Beast Taming alongside active skills and offline', () => {
    let state = createInitialState();
    state.spiritStones = 300;
    state.inventory['herb_spirit_grass'] = 10;

    state = unlockFarmPlot(state, 1).state;
    state = buyFarmingSeeds(state, 'crop_spirit_grass', 2).state;
    state = plantFarmPlot(state, 0, 'crop_spirit_grass').state;
    state = plantFarmPlot(state, 1, 'crop_spirit_grass').state;
    state = assignBeastToLand(state, 0, 'beast_spirit_fox').state;
    state = startGathering(state, 'mining', 'mine_act_coarse_iron');

    const sim = simulateOfflineProgress(state, 600, () => 0.5);
    expect(sim.state.inventory['ore_coarse_iron']).toBeGreaterThan(50);

    const harvested = harvestFarmPlots(sim.state, undefined, () => 0.5);
    expect(harvested.harvestedCount).toBe(2);
    const collected = collectBeastEnclosures(harvested.state);
    expect(collected.collectedCount).toBe(1);
    expect(collected.state.inventory['mat_spirit_mote']).toBeGreaterThan(0);
  });

  it('locks Character Loadouts until purchased, applies Skill Gear, and ascends Mortal -> Immortal', () => {
    let state = createInitialState();
    state.spiritStones = 600;
    state.inventory['wpn_iron_sword'] = 1;
    state.inventory['boots_hide_striders'] = 1;

    expect(switchCharacterLoadout(state, 1).error).toBeDefined();
    state = equipItem(state, 'wpn_iron_sword').state;
    const bought = buyShopUpgrade(state, 'shop_loadout_2');
    expect(bought.state.loadouts[1].unlocked).toBe(true);

    let s2 = switchCharacterLoadout(bought.state, 1).state;
    s2 = equipItem(s2, 'boots_hide_striders').state;
    expect(s2.loadouts[1].equipped.boots).toBe('boots_hide_striders');
    expect(s2.loadouts[0].equipped.mainHand).toBe('wpn_iron_sword');

    const before = getActionModifiers(s2, 'alchemy', 'alc_vitality_brew', 2500);
    s2.inventory['sg_alc_cauldron_1'] = 1;
    s2 = equipItem(s2, 'sg_alc_cauldron_1').state;
    const after = getActionModifiers(s2, 'alchemy', 'alc_vitality_brew', 2500);
    expect(after.preservationChance).toBeGreaterThan(before.preservationChance);

    let qState = createInitialState();
    qState.stats.actionCompletions['med_azure_cloud'] = 5;
    qState.paths.cultivation.stageIndex = 2; // Qi Condensation 2
    const q1 = claimQuestReward(qState, 'q_mortal_1');
    expect(q1.error).toBeUndefined();

    let qs2 = q1.state;
    qs2.inventory['herb_spirit_grass'] = 10;
    const q2 = QUESTS.find((q) => q.id === 'q_mortal_2')!;
    const gave = giveQuestStepItem(qs2, 'q_mortal_2');
    expect(gave.error).toBeUndefined();
    expect(getQuestStepState(gave.state, q2).activeStepIndex).toBe(1);

    const apex = {
      ...gave.state,
      completedQuestIds: QUESTS.slice(0, 6).map((q) => q.id),
      paths: {
        cultivation: { stageIndex: 45, essence: REALMS[45].qiRequired, insightBonus: 0 },
        body: { stageIndex: 13, essence: 0, insightBonus: 0 },
        soul: { stageIndex: 9, essence: 0, insightBonus: 0 },
      },
    };
    const ascended = claimQuestReward(apex, 'q_mortal_ascend');
    expect(ascended.ascendedTo).toBe('Immortal Realm');
    expect(ascended.state.worldRealm).toBe('immortal');
    expect(ascended.state.paths.cultivation.stageIndex).toBe(WORLD_REALMS.immortal.stageRange[0]);
    expect(REALMS[ascended.state.paths.cultivation.stageIndex].realmName).toBe('True Immortal');
  });

  it('defines Mortal (no sub-stages, auto-breakthrough) + 18 Major Realms: 82 stages for Qi and 73 stages for Body & Soul', () => {
    for (const path of ['cultivation', 'body', 'soul'] as const) {
      const stages = getPathStages(path);
      const groups = getMajorRealmGroups(path);
      expect(groups.length).toBe(19);
      expect(groups[0].realmName).toBe('Mortal');
      expect(groups[0].stages.length).toBe(1);
      expect(groups[0].stages[0].autoBreakthrough).toBe(true);
      expect(groups[0].stages[0].fullTitle).toBe('Mortal');
      expect(groups[0].stages[0].stageLabel).toBe('');

      if (path === 'cultivation') {
        expect(stages.length).toBe(82);
        expect(groups[1].stages.length).toBe(13);
      } else {
        expect(stages.length).toBe(73);
        expect(groups[1].stages.length).toBe(4);
        expect(groups[1].stages.map((s) => s.stageLabel)).toEqual(['Early', 'Mid', 'Late', 'Peak']);
      }
      for (let i = 2; i < 19; i++) {
        expect(groups[i].stages.length).toBe(4);
      }
      // Strictly increasing Qi/Essence requirements across all stages
      for (let i = 1; i < stages.length; i++) {
        expect(stages[i].qiRequired).toBeGreaterThan(stages[i - 1].qiRequired);
      }
    }

    const qiGroups = getMajorRealmGroups('cultivation').map((g) => g.realmName);
    expect(qiGroups).toEqual([
      'Mortal',
      'Qi Condensation',
      'Foundation Establishment',
      'Core Formation',
      'Nascent Soul',
      'Deity Transformation',
      'Void Refinement',
      'Body Integration',
      'Grand Ascension',
      'Tribulation Transcendence',
      'True Immortal',
      'Heavenly Immortal',
      'Golden Immortal',
      'Immortal King',
      'Immortal Emperor',
      'True God',
      'God King',
      'Ancestral God',
      'Creation God',
    ]);
  });

  it('XP table is strictly increasing and v4 -> v5 save migration preserves gear and combat skills', () => {
    for (let lvl = 1; lvl <= MAX_LEVEL; lvl++) {
      const xp = xpForLevel(lvl);
      if (lvl > 1) expect(xp).toBeGreaterThan(xpForLevel(lvl - 1));
      expect(levelFromXp(xp)).toBe(lvl);
    }

    const legacyV4 = {
      version: 4,
      daoistName: 'Han Li',
      worldRealm: 'mortal',
      spiritStones: 550,
      skills: {
        swordsmanship: { xp: 2400, masteryPoolXp: 0, mastery: {} },
        bodyRefining: { xp: 1800, masteryPoolXp: 0, mastery: {} },
        qiCultivation: { xp: 1200, masteryPoolXp: 50, mastery: { med_azure_cloud: 300 } },
      },
      loadouts: [
        {
          id: 0,
          name: 'Primary',
          unlocked: true,
          equipped: {
            weapon: 'wpn_iron_sword',
            body: 'arm_linen_robe',
            ring: 'ring_iron_band',
            talisman: 'talisman_sword_qi',
          },
          activeArrayId: 'array_spirit_gathering',
        },
      ],
    };
    const migrated = migrateSaveState(legacyV4);
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(5);
    expect(migrated!.skills.might.xp).toBe(2400);
    expect(migrated!.skills.fortitude.xp).toBe(1800);
    expect(migrated!.loadouts[0].equipped.mainHand).toBe('wpn_iron_sword');
    expect(migrated!.loadouts[0].equipped.chest).toBe('arm_linen_robe');
    expect(migrated!.loadouts[0].equipped.utility1).toBe('ring_iron_band');
    expect(migrated!.loadouts[0].equipped.talismanPouch).toBe('talisman_sword_qi');
    expect(migrated!.loadouts[0].equipped.arrayPlate).toBe('array_spirit_gathering');

    const encoded = exportSaveString(migrated!);
    const decoded = importSaveString(encoded);
    expect(decoded!.daoistName).toBe('Han Li');
    expect(decoded!.skills.might.xp).toBe(2400);
  });

  it('enforces conditional combat area unlocks (Quests, Secret Maps, Array Engraving, Slaughter Path & Kill Gates)', () => {
    let s = createInitialState();

    // Mortal Outskirts is immediately unlocked; conditional areas are locked
    expect(isZoneUnlocked(s, 'zone_outskirts')).toBe(true);
    expect(isZoneUnlocked(s, 'zone_bamboo')).toBe(false);
    expect(isZoneUnlocked(s, 'zone_bamboo_thicket')).toBe(false);
    expect(isZoneUnlocked(s, 'zone_formation_ruins')).toBe(false);
    expect(isZoneUnlocked(s, 'zone_trial_pagoda')).toBe(false);

    // Attempting to fight a monster in a locked zone is rejected
    const blocked = startCombatWithMonster(s, 'mob_bamboo_viper');
    expect(blocked.activeAction.type).toBe('idle');

    // 1. Quest unlock: completing q_mortal_4 unlocks Misty Bamboo Valley
    s = { ...s, completedQuestIds: [...s.completedQuestIds, 'q_mortal_4'] };
    expect(isZoneUnlocked(s, 'zone_bamboo')).toBe(true);
    expect(startCombatWithMonster(s, 'mob_bamboo_viper').activeAction.type).toBe('combat');

    // 2. Map + Array Master level unlock: Sunken Formation Ruins
    s = {
      ...s,
      inventory: { ...s.inventory, map_bamboo_secret: 1 },
    };
    const ruinsHalf = evaluateZoneUnlock(s, COMBAT_ZONES.find((z) => z.id === 'zone_formation_ruins')!);
    expect(ruinsHalf.unlocked).toBe(false);
    expect(ruinsHalf.conditions.some((c) => c.condition.type === 'item_owned' && c.met)).toBe(true);
    expect(ruinsHalf.conditions.some((c) => c.condition.type === 'skill_level' && !c.met)).toBe(true);

    s = {
      ...s,
      skills: {
        ...s.skills,
        arrays: { ...s.skills.arrays, xp: xpForLevel(10) },
      },
    };
    expect(isZoneUnlocked(s, 'zone_formation_ruins')).toBe(true);

    // 3. Map + Slaughter Path Lv 5 unlocks Hidden Bamboo Thicket
    expect(isZoneUnlocked(s, 'zone_bamboo_thicket')).toBe(false);
    s = {
      ...s,
      skills: {
        ...s.skills,
        slaughterPath: { ...s.skills.slaughterPath, xp: xpForLevel(5) },
      },
    };
    expect(isZoneUnlocked(s, 'zone_bamboo_thicket')).toBe(true);

    // 4. Monster Kill Count + Combat Arrays Lv 10 unlocks Outer Sect Trial Pagoda
    expect(isZoneUnlocked(s, 'zone_trial_pagoda')).toBe(false);
    s = {
      ...s,
      stats: {
        ...s.stats,
        monsterKills: { ...s.stats.monsterKills, mob_bandit: 5 },
      },
      skills: {
        ...s.skills,
        combatArrays: { ...s.skills.combatArrays, xp: xpForLevel(10) },
      },
    };
    expect(isZoneUnlocked(s, 'zone_trial_pagoda')).toBe(true);
  });

  it('supports 9-slot per-skill Equipment Loadouts with 1 unlocked + 1 locked Utility slot and draining Consumables', () => {
    let s = createInitialState();
    expect(s.unlockedSkillUtilitySlots).toBe(1);
    expect(s.inventory['cons_spirit_incense']).toBe(10);

    s.spiritStones = 1000;
    s.inventory['sg_alc_cauldron_1'] = 1;
    s.inventory['sg_univ_focus_circlet'] = 1;
    s.inventory['sg_alc_robe_1'] = 1;
    s.inventory['sg_univ_jade_trousers'] = 1;
    s.inventory['sg_univ_mist_boots'] = 1;
    s.inventory['sg_univ_silk_gloves'] = 1;
    s.inventory['sg_alc_flame_1'] = 1;
    s.inventory['sg_alc_flame_2'] = 1;

    s = equipSkillItem(s, 'alchemy', 'sg_alc_cauldron_1').state;
    s = equipSkillItem(s, 'alchemy', 'sg_univ_focus_circlet').state;
    s = equipSkillItem(s, 'alchemy', 'sg_alc_robe_1').state;
    s = equipSkillItem(s, 'alchemy', 'sg_univ_jade_trousers').state;
    s = equipSkillItem(s, 'alchemy', 'sg_univ_mist_boots').state;
    s = equipSkillItem(s, 'alchemy', 'sg_univ_silk_gloves').state;
    s = equipSkillItem(s, 'alchemy', 'sg_alc_flame_1').state;
    s = equipSkillItem(s, 'alchemy', 'cons_spirit_incense').state;

    expect(s.skillEquipment.alchemy?.tool).toBe('sg_alc_cauldron_1');
    expect(s.skillEquipment.alchemy?.head).toBe('sg_univ_focus_circlet');
    expect(s.skillEquipment.alchemy?.chest).toBe('sg_alc_robe_1');
    expect(s.skillEquipment.alchemy?.legs).toBe('sg_univ_jade_trousers');
    expect(s.skillEquipment.alchemy?.boots).toBe('sg_univ_mist_boots');
    expect(s.skillEquipment.alchemy?.gloves).toBe('sg_univ_silk_gloves');
    expect(s.skillEquipment.alchemy?.utility1).toBe('sg_alc_flame_1');
    expect(s.skillEquipment.alchemy?.utility2).toBeNull();
    expect(s.skillEquipment.alchemy?.consumable).toBe('cons_spirit_incense');

    // Unlock 2nd Skill Utility Slot via Sect Pavilion and equip a second utility
    const bought = buyShopUpgrade(s, 'shop_skill_utility_slot_2');
    expect(bought.error).toBeUndefined();
    expect(bought.state.unlockedSkillUtilitySlots).toBe(2);
    s = equipSkillItem(bought.state, 'alchemy', 'sg_alc_flame_2').state;
    expect(s.skillEquipment.alchemy?.utility2).toBe('sg_alc_flame_2');

    // Equip consumable on Herbalism and run a gather tick -> consumes 1 Focusing Spirit Incense!
    s = equipSkillItem(s, 'herbalism', 'cons_spirit_incense').state;
    s = startGathering(s, 'herbalism', 'herb_act_spirit_grass');
    const beforeIncense = s.inventory['cons_spirit_incense'];
    s = tickGameState(s, 4000, () => 0.5).state;
    expect(s.inventory['cons_spirit_incense']).toBeLessThan(beforeIncense);

    // Unequipping tool returns it cleanly to Spatial Ring
    s = unequipSkillGearSlot(s, 'alchemy', 'tool').state;
    expect(s.skillEquipment.alchemy?.tool).toBeNull();
    expect(s.inventory['sg_alc_cauldron_1']).toBe(1);
  });

  it('supports Combat Consumable slot with stat buffs and 1-charge drain per enemy defeated', () => {
    let s = createInitialState();
    expect(s.inventory['combat_cons_tiger_brew']).toBe(5);
    const baseAtk = getPlayerCombatStats(s).attack;

    s = equipItem(s, 'combat_cons_tiger_brew').state;
    expect(s.loadouts[0].equipped.consumable).toBe('combat_cons_tiger_brew');
    expect(s.inventory['combat_cons_tiger_brew']).toBe(5);
    expect(getPlayerCombatStats(s).attack).toBeGreaterThan(baseAtk);

    // Fight Iron-Tusk Wild Boar until defeated -> consumes 1 Fierce Tiger Battle Brew!
    s.inventory['wpn_iron_sword'] = 1;
    s = equipItem(s, 'wpn_iron_sword').state;
    s = startCombatWithMonster(s, 'mob_boar');
    for (let i = 0; i < 60 && s.stats.totalMonstersSlain < 1; i++) {
      s = tickGameState(s, 500, () => 0.5).state;
    }
    expect(s.stats.totalMonstersSlain).toBeGreaterThanOrEqual(1);
    expect(s.inventory['combat_cons_tiger_brew']).toBe(4);
  });

  it('cultivation paths yield zero item drops and all path equipment drops from Combat', () => {
    // 1. Running Qi Cultivation and Body Refining yields Essence & XP only - zero item drops!
    for (const [actionId, pathKey] of [
      ['med_azure_cloud', 'cultivation'],
      ['body_mortal_stance', 'body'],
    ] as const) {
      let s = createInitialState();
      const beforeInv = { ...s.inventory };
      const beforeObtained = { ...s.stats.itemsObtained };
      s = startPathTraining(s, actionId);
      // rng = () => 0 triggers any probabilistic drop if one existed (and triggers Body preservation)
      s = tickGameState(s, 30_000, () => 0).state;
      expect(s.paths[pathKey].essence + s.paths[pathKey].stageIndex).toBeGreaterThan(0);
      expect(s.inventory).toEqual(beforeInv);
      expect(s.stats.itemsObtained).toEqual(beforeObtained);
    }

    // 2. Every Cultivation / Body / Soul skill gear item drops from at least one Combat monster
    const combatDropIds = new Set(MONSTERS.flatMap((m) => m.drops.map((d) => d.itemId)));
    const pathGearItems = Object.values(ITEMS).filter(
      (it) =>
        it.category === 'skill_gear' &&
        (it.skillGearSkill === 'qiCultivation' ||
          it.skillGearSkill === 'bodyCultivation' ||
          it.skillGearSkill === 'soulCultivation')
    );
    expect(pathGearItems.length).toBeGreaterThanOrEqual(10);

    for (const item of pathGearItems) {
      expect(combatDropIds.has(item.id), `${item.id} must drop in Combat`).toBe(true);
      const usage = getItemUsageInfo(item.id);
      expect(usage.foundIn.some((t) => t.key === 'special:combat')).toBe(true);
      expect(
        usage.foundIn.some(
          (t) =>
            t.skill === 'qiCultivation' ||
            t.skill === 'bodyCultivation' ||
            t.skill === 'soulCultivation'
        )
      ).toBe(false);
    }

    // 3. Essence crafting materials remain obtainable from Combat across all 3 World Realms
    expect(combatDropIds.has('mat_spirit_mote')).toBe(true);
    expect(combatDropIds.has('mat_qi_essence')).toBe(true);
    expect(combatDropIds.has('mat_celestial_essence')).toBe(true);
  });

  it('supports 8 generic progression-unlocked Breakthrough slots, full reserve loss on unprotected failure, Omen reroll, and realm-matched Heavenly Treasures', () => {
    expect(BREAKTHROUGH_SLOTS.length).toBe(8);

    // 0. Only 1 slot is unlocked at the start; Slots 2-8 unlock through progression!
    let fresh = createInitialState();
    expect(getUnlockedBreakthroughSlotCount(fresh)).toBe(1);
    expect(getBreakthroughSlotStatuses(fresh)[0].unlocked).toBe(true);
    expect(getBreakthroughSlotStatuses(fresh)[1].unlocked).toBe(false);

    // Locked slot #2 is ignored even if an item is passed in slot index 1
    fresh = adminGrantBreakthroughKit(fresh, 'mortal', 2);
    const bdOnly1 = getBreakthroughBreakdown(fresh, 'cultivation', [
      'pill_foundation',
      'bt_relic_cauldron',
    ]);
    expect(bdOnly1.pillBonus).toBe(18);
    expect(bdOnly1.relicBonus).toBe(0); // Slot 2 locked -> ignored!

    // Reaching Foundation Establishment unlocks Slot 2; Core Formation unlocks Slot 3
    fresh.paths.cultivation.stageIndex = 14;
    expect(getUnlockedBreakthroughSlotCount(fresh)).toBe(2);
    fresh.paths.cultivation.stageIndex = 18;
    expect(getUnlockedBreakthroughSlotCount(fresh)).toBe(3);

    // 1. Unprotected failure wipes 100% of required reserve so player must regather, and grants reduced +3% Insight (capped at +20%)
    let s = createInitialState();
    s.paths.cultivation.stageIndex = 13; // Major bottleneck: Qi Condensation 13
    s.paths.cultivation.essence = REALMS[13].qiRequired;
    const failNoPrep = attemptPathBreakthrough(s, 'cultivation', [], () => 0.99);
    expect(failNoPrep.succeeded).toBe(false);
    expect(failNoPrep.state.paths.cultivation.essence).toBe(0);
    expect(failNoPrep.state.paths.cultivation.insightBonus).toBe(3);

    // Breakthrough difficulty scales sharply across Mortal -> Immortal -> Divine without preparation
    const mortalMinorBase = REALMS[1].baseSuccessRate; // Qi Condensation 1
    const mortalMajorBase = REALMS[13].baseSuccessRate; // Qi Condensation 13 -> Foundation
    const immortalMajorBase = REALMS[57].baseSuccessRate; // Golden Immortal Peak -> Immortal King
    const divineMajorBase = REALMS[77].baseSuccessRate; // Ancestral God Peak -> Creation God
    expect(mortalMinorBase).toBeLessThanOrEqual(78);
    expect(mortalMajorBase).toBeLessThanOrEqual(55);
    expect(immortalMajorBase).toBeLessThan(mortalMajorBase);
    expect(immortalMajorBase).toBeLessThanOrEqual(28);
    expect(divineMajorBase).toBeLessThan(immortalMajorBase);
    expect(divineMajorBase).toBeLessThanOrEqual(15);

    // 5. Accumulating multiples of required reserve grants +3% (Minor) / +2% (Major) per extra multiple,
    // strictly capped at (100 - base - other bonuses) so base + bonuses + reserveOverchargeBonus <= 100%
    const minorState = createInitialState();
    minorState.paths.cultivation.stageIndex = 1; // Qi Condensation 1 (Minor)
    const minorReq = REALMS[1].qiRequired;
    minorState.paths.cultivation.essence = minorReq;
    const bd1x = getBreakthroughBreakdown(minorState, 'cultivation', []);
    expect(bd1x.reserveMultiples).toBe(1);
    expect(bd1x.reserveBonusPerMultiple).toBe(3);
    expect(bd1x.reserveOverchargeBonus).toBe(0);

    minorState.paths.cultivation.essence = minorReq * 2;
    const bd2x = getBreakthroughBreakdown(minorState, 'cultivation', []);
    expect(bd2x.reserveMultiples).toBe(2);
    expect(bd2x.reserveOverchargeBonus).toBe(3);
    expect(bd2x.totalChance).toBe(Math.min(100, bd1x.totalChance + 3));

    minorState.paths.cultivation.essence = minorReq * 4;
    const bd4x = getBreakthroughBreakdown(minorState, 'cultivation', []);
    expect(bd4x.reserveOverchargeBonus).toBe(9);
    expect(bd4x.totalChance).toBe(Math.min(100, bd1x.totalChance + 9));

    // Excess multiples cap reserveOverchargeBonus strictly at (100 - preReserveTotal)
    minorState.paths.cultivation.essence = minorReq * 20;
    const bd20x = getBreakthroughBreakdown(minorState, 'cultivation', []);
    const expectedMinorCap = 100 - bd1x.totalChance;
    expect(bd20x.reserveOverchargeBonus).toBe(expectedMinorCap);
    expect(bd20x.totalChance).toBe(100);
    expect(bd20x.channeledReserve).toBe(minorReq * (1 + Math.ceil(expectedMinorCap / 3)));

    // Hard Divine Major bottleneck (Ancestral God Peak -> Creation God): +2% per extra multiple, capped to reach 100%
    const divMajor = adminSetWorldRealm(createInitialState(), 'divine');
    divMajor.paths.cultivation.stageIndex = 77;
    const divReq = REALMS[77].qiRequired;
    divMajor.paths.cultivation.essence = divReq;
    const div1x = getBreakthroughBreakdown(divMajor, 'cultivation', []);
    expect(div1x.reserveBonusPerMultiple).toBe(2);

    divMajor.paths.cultivation.essence = divReq * 4;
    const div4x = getBreakthroughBreakdown(divMajor, 'cultivation', []);
    expect(div4x.reserveOverchargeBonus).toBe(6);
    expect(div4x.totalChance).toBe(div1x.totalChance + 6);

    const neededExtraMajor = Math.ceil((100 - div1x.totalChance) / 2);
    divMajor.paths.cultivation.essence = divReq * (1 + neededExtraMajor + 5) + 500;
    const divCapped = getBreakthroughBreakdown(divMajor, 'cultivation', []);
    expect(divCapped.reserveOverchargeBonus).toBe(100 - div1x.totalChance);
    expect(divCapped.totalChance).toBe(100);
    // Only channels the exact multiples needed to hit 100%, keeping unchanneled surplus!
    expect(divCapped.channeledReserve).toBe(divReq * (1 + neededExtraMajor));
    const cappedBt = attemptPathBreakthrough(divMajor, 'cultivation', [], () => 0.999);
    expect(cappedBt.succeeded).toBe(true);
    expect(cappedBt.state.paths.cultivation.stageIndex).toBe(78);
    expect(cappedBt.state.paths.cultivation.essence).toBe(divReq * 5 + 500);

    // 2. With slots unlocked, Tribulation Array scales Pill + Relic, and Feast + Puppet protect reserve on failure & consume 1 charge each
    let sProt = adminUnlockAllSlotsAndUpgrades(adminGrantBreakthroughKit(createInitialState(), 'mortal', 3));
    expect(getUnlockedBreakthroughSlotCount(sProt)).toBe(8);
    sProt.paths.cultivation.stageIndex = 13;
    sProt.paths.cultivation.essence = REALMS[13].qiRequired;
    const bdArray = getBreakthroughBreakdown(sProt, 'cultivation', [
      'pill_foundation',
      'bt_relic_cauldron',
      'bt_array_five_elements',
    ]);
    expect(bdArray.arrayBonus).toBeGreaterThan(0);

    const protFail = attemptPathBreakthrough(
      sProt,
      'cultivation',
      ['bt_feast_carp_soup', 'bt_puppet_ironwood_decoy'],
      () => 0.999
    );
    expect(protFail.succeeded).toBe(false);
    expect(protFail.state.paths.cultivation.essence).toBeGreaterThan(0);
    expect(protFail.state.paths.cultivation.essence).toBeLessThan(REALMS[13].qiRequired);
    expect(protFail.state.inventory['bt_feast_carp_soup']).toBe(2);
    expect(protFail.state.inventory['bt_puppet_ironwood_decoy']).toBe(2);

    // Failing with reserve multiples (both unprotected and protected) wipes all reserve multiples so reserveOverchargeBonus drops to 0%
    const failMultUnprot = createInitialState();
    failMultUnprot.paths.cultivation.stageIndex = 13;
    failMultUnprot.paths.cultivation.essence = Math.floor(REALMS[13].qiRequired * 4.7);
    expect(getBreakthroughBreakdown(failMultUnprot, 'cultivation', []).reserveOverchargeBonus).toBe(6);
    const unprotMultRes = attemptPathBreakthrough(failMultUnprot, 'cultivation', [], () => 0.999);
    expect(unprotMultRes.succeeded).toBe(false);
    expect(unprotMultRes.state.paths.cultivation.essence).toBe(0);
    expect(getBreakthroughBreakdown(unprotMultRes.state, 'cultivation', []).reserveMultiples).toBe(0);
    expect(getBreakthroughBreakdown(unprotMultRes.state, 'cultivation', []).reserveOverchargeBonus).toBe(0);

    const failMultProt = adminUnlockAllSlotsAndUpgrades(adminGrantBreakthroughKit(createInitialState(), 'mortal', 3));
    failMultProt.paths.cultivation.stageIndex = 13;
    failMultProt.paths.cultivation.essence = REALMS[13].qiRequired * 5;
    expect(getBreakthroughBreakdown(failMultProt, 'cultivation', ['bt_feast_carp_soup', 'bt_puppet_ironwood_decoy']).reserveOverchargeBonus).toBe(8);
    const protMultRes = attemptPathBreakthrough(
      failMultProt,
      'cultivation',
      ['bt_feast_carp_soup', 'bt_puppet_ironwood_decoy'],
      () => 0.999
    );
    expect(protMultRes.succeeded).toBe(false);
    expect(protMultRes.state.paths.cultivation.essence).toBeGreaterThan(0);
    expect(protMultRes.state.paths.cultivation.essence).toBeLessThan(REALMS[13].qiRequired);
    expect(getBreakthroughBreakdown(protMultRes.state, 'cultivation', []).reserveMultiples).toBe(0);
    expect(getBreakthroughBreakdown(protMultRes.state, 'cultivation', []).reserveOverchargeBonus).toBe(0);

    // 3. Auspicious Omen in generic Slot #1 grants a second roll on failure
    let sOmen = adminGrantBreakthroughKit(createInitialState(), 'mortal', 2);
    sOmen.paths.cultivation.stageIndex = 13;
    sOmen.paths.cultivation.essence = REALMS[13].qiRequired;
    let calls = 0;
    const omenSave = attemptPathBreakthrough(
      sOmen,
      'cultivation',
      ['bt_omen_hexagram'],
      () => (calls++ === 0 ? 0.99 : 0.01)
    );
    expect(omenSave.succeeded).toBe(true);
    expect(omenSave.rerolled).toBe(true);
    expect(omenSave.state.inventory['bt_omen_hexagram']).toBe(1);

    // 4. Heavenly Treasure in generic Slot #1 guarantees 100% on Minor breakthrough, boosts Major, and enforces World Realm matching!
    let sTr = adminGrantBreakthroughKit(createInitialState(), 'mortal', 2);
    sTr = adminGrantBreakthroughKit(sTr, 'immortal', 2);
    sTr.paths.cultivation.stageIndex = 1; // Qi Condensation 1 (Minor)
    const bdMinor = getBreakthroughBreakdown(sTr, 'cultivation', ['bt_treasure_mortal_lotus']);
    expect(bdMinor.treasureGuaranteesMinor).toBe(true);
    expect(bdMinor.totalChance).toBe(100);
    // Mismatched Immortal Peach on Mortal stage -> rejected (0 bonus, NOT guaranteed)
    const bdMismatch = getBreakthroughBreakdown(sTr, 'cultivation', ['bt_treasure_immortal_peach']);
    expect(bdMismatch.treasureGuaranteesMinor).toBe(false);
    expect(bdMismatch.treasureBonus).toBe(0);
    // Major mortal stage (index 13) + Mortal Lotus -> +30% major boost (not auto-guaranteed)
    sTr.paths.cultivation.stageIndex = 13;
    const bdMajor = getBreakthroughBreakdown(sTr, 'cultivation', ['bt_treasure_mortal_lotus']);
    expect(bdMajor.treasureGuaranteesMinor).toBe(false);
    expect(bdMajor.treasureBonus).toBe(30);

    // 5. Divination Omen attunement consumes Starlight Motes and grants Omen item
    let sDiv = adminSetSkillLevel(createInitialState(), 'divination', 10);
    sDiv.starlightMotes = 50;
    const attuned = attuneDivinationOmen(sDiv, 'bt_omen_hexagram');
    expect(attuned.error).toBeUndefined();
    expect(attuned.state.inventory['bt_omen_hexagram']).toBe(1);
    expect(attuned.state.starlightMotes).toBe(35);
  });

  it('keeps rare drops strictly on Fishing (among non-combat skills) and moves all other skill gear to low-rate Combat drops', () => {
    // Non-fishing gathering, Divination, and all Artisan recipes must have ZERO rareGearDrops
    for (const act of [...HERBALISM_ACTIONS, ...MINING_ACTIONS]) {
      expect(act.rareGearDrops ?? []).toEqual([]);
    }
    for (const c of CONSTELLATIONS) {
      expect(c.rareGearDrops ?? []).toEqual([]);
    }
    for (const r of ALL_RECIPES) {
      expect(r.rareGearDrops ?? []).toEqual([]);
    }
    // Fishing DOES provide rare drops (fishing gear + ultra-rare Heavenly Treasures) at low rates
    const fishingRare = FISHING_ACTIONS.flatMap((a) => a.rareGearDrops ?? []);
    expect(fishingRare.length).toBeGreaterThanOrEqual(5);
    for (const rd of fishingRare) {
      expect(rd.chance).toBeLessThanOrEqual(0.01);
    }

    // All non-fishing skill gear drops from Combat at low drop rates (<= 2%)
    const combatDropMap = new Map<string, number[]>();
    for (const mob of MONSTERS) {
      for (const d of mob.drops) {
        const arr = combatDropMap.get(d.itemId) ?? [];
        arr.push(d.chance);
        combatDropMap.set(d.itemId, arr);
      }
    }
    const nonFishingGear = Object.values(ITEMS).filter(
      (it) => it.id.startsWith('sg_') && it.skillGearSkill !== 'fishing'
    );
    for (const gear of nonFishingGear) {
      const rates = combatDropMap.get(gear.id);
      expect(rates && rates.length > 0, `${gear.id} must drop in Combat`).toBe(true);
      for (const r of rates ?? []) {
        expect(r, `${gear.id} combat drop rate should be low`).toBeLessThanOrEqual(0.02);
      }
    }

    // All 3 Heavenly Treasures drop at very low rates in both Combat and Spirit Fishing
    for (const tid of ['bt_treasure_mortal_lotus', 'bt_treasure_immortal_peach', 'bt_treasure_divine_seed']) {
      const combatRates = combatDropMap.get(tid) ?? [];
      expect(combatRates.length).toBeGreaterThan(0);
      expect(Math.max(...combatRates)).toBeLessThanOrEqual(0.006);
      expect(fishingRare.some((rd) => rd.itemId === tid && rd.chance <= 0.003)).toBe(true);
    }
  });

  it('admin testing helpers cleanly jump realms, set levels/stages, unlock slots, and complete quests', () => {
    let s = createInitialState();
    s = adminSetWorldRealm(s, 'divine');
    expect(s.worldRealm).toBe('divine');
    expect(s.paths.cultivation.stageIndex).toBe(66);
    expect(s.paths.body.stageIndex).toBe(57);
    expect(s.paths.soul.stageIndex).toBe(57);

    s = adminSetSkillLevel(s, 'all', 99);
    expect(levelFromXp(s.skills.alchemy.xp)).toBe(99);
    expect(levelFromXp(s.skills.might.xp)).toBe(99);

    s = adminSetPathStage(s, 'body', 71);
    expect(s.paths.body.stageIndex).toBe(71);

    s = adminFillPathEssence(s);
    expect(s.paths.cultivation.essence).toBeGreaterThan(0);

    s = adminUnlockAllSlotsAndUpgrades(s);
    expect(s.loadouts.every((l) => l.unlocked)).toBe(true);
    expect(s.unlockedUtilitySlots).toBe(3);
    expect(s.unlockedSkillUtilitySlots).toBe(2);

    s = adminCompleteQuests(s, 'all');
    expect(s.completedQuestIds.length).toBe(QUESTS.length);
  });

  it('supports Spatial Ring custom tabs (default 1 tab), rename, move, tab icon, delete, placeholders & config export/import', () => {
    let s = createInitialState();
    expect(s.ringConfig.tabs.length).toBe(1);
    expect(s.ringConfig.tabs[0].name).toBe('Tab 1');
    expect(getItemTabId(s.ringConfig, 'pill_vitality_brew')).toBe('tab_1');

    // Add & rename a custom tab
    s = addRingTab(s, 'Tab 2');
    expect(s.ringConfig.tabs.length).toBe(2);
    const tab2Id = s.ringConfig.tabs[1].id;
    s = renameRingTab(s, tab2Id, 'Alchemy & Pills');
    expect(s.ringConfig.tabs[1].name).toBe('Alchemy & Pills');

    // Move item into Tab 2, set as tab icon, enable placeholder
    s = moveItemsToRingTab(s, ['pill_vitality_brew'], tab2Id);
    expect(getItemTabId(s.ringConfig, 'pill_vitality_brew')).toBe(tab2Id);
    s = setRingTabIcon(s, tab2Id, 'pill_vitality_brew');
    expect(s.ringConfig.tabs[1].iconItemId).toBe('pill_vitality_brew');
    s = toggleRingPlaceholder(s, 'pill_vitality_brew');
    expect(s.ringConfig.placeholders['pill_vitality_brew']).toBe(true);

    // Export & import ring configuration into a fresh save
    const exported = exportRingConfigString(s, 'My Layout');
    const imported = importRingConfigString(createInitialState(), exported);
    expect(imported.ok).toBe(true);
    expect(imported.state.ringConfig.tabs.length).toBe(2);
    expect(imported.state.ringConfig.tabs[1].name).toBe('Alchemy & Pills');

    // Deleting Tab 2 safely returns items back to Tab 1
    s = deleteRingTab(s, tab2Id);
    expect(s.ringConfig.tabs.length).toBe(1);
    expect(getItemTabId(s.ringConfig, 'pill_vitality_brew')).toBe('tab_1');
  });

  it('supports ungated 6-rank Mastery Guilds (Initiate -> Saint) for all 22 skills with active stat & skill bonuses', () => {
    expect(MASTERY_RANKS.map((r) => r.label)).toEqual([
      'Initiate',
      'Apprentice',
      'Adept',
      'Master',
      'Grandmaster',
      'Saint',
    ]);

    // 1. Fresh player starts at Initiate, and completing a Saint-tier task (Lv 99) is NOT gated!
    let s = createInitialState();
    expect(getMasteryGuildSummary(s, 'forging').currentRank.id).toBe('initiate');
    s = adminSetSkillLevel(s, 'forging', 99);
    const forgSum = getMasteryGuildSummary(s, 'forging');
    // Completing Lv 10 (+1), 25 (+2), 45 (+3), 65 (+5), 85 (+8), 99 (+12) = 31 pts -> Adept!
    expect(forgSum.byTier.saint.completedCount).toBeGreaterThanOrEqual(1);
    expect(forgSum.points).toBeGreaterThanOrEqual(31);
    expect(forgSum.currentRank.id).toBe('adept');

    // Adept rank in Forging grants real preservation & double yield bonuses in getActionModifiers!
    const baseMods = getActionModifiers(createInitialState(), 'forging', 'frg_iron_ingot', 2500);
    const adeptMods = getActionModifiers(s, 'forging', 'frg_iron_ingot', 2500);
    expect(adeptMods.preservationChance).toBeGreaterThan(baseMods.preservationChance);
    expect(adeptMods.doubleYieldChance).toBeGreaterThan(baseMods.doubleYieldChance);

    // 2. Combat Mastery Guild tracks live kills and applies combat bonuses at Saint rank
    const baseStats = getPlayerCombatStats(createInitialState());
    const saintState = adminFillMasteryPools(createInitialState());
    expect(getMasteryGuildSummary(saintState, 'might').currentRank.id).toBe('saint');
    expect(getMasteryGuildSummary(saintState, 'vitality').currentRank.id).toBe('saint');
    const saintStats = getPlayerCombatStats(saintState);
    expect(saintStats.maxHp).toBeGreaterThan(baseStats.maxHp);
    expect(saintStats.attack).toBeGreaterThan(baseStats.attack);

    // 3. Mastery Guild rank title formatting checks
    expect(getMasteryGuildSummary(saintState, 'mining').rankTitle).toBe('Saint Spirit Miner');
    expect(getMasteryGuildSummary(saintState, 'divination').rankTitle).toBe('Saint Diviner');
    expect(getMasteryGuildSummary(saintState, 'arrays').rankTitle).toBe('Array Saint');
    expect(
      getMasteryGuildSummary(saintState, 'arrays').unlocks.find((u) => u.rank === 'master')?.fullTitle
    ).toBe('Array Master');
    expect(
      getMasteryGuildSummary(saintState, 'arrays').unlocks.find((u) => u.rank === 'grandmaster')?.fullTitle
    ).toBe('Array Grandmaster');
    expect(getMasteryGuildSummary(saintState, 'puppetry').rankTitle).toBe('Puppet Saint');
    expect(
      getMasteryGuildSummary(saintState, 'puppetry').unlocks.find((u) => u.rank === 'master')?.fullTitle
    ).toBe('Puppet Master');
    expect(getMasteryGuildSummary(saintState, 'vitality').rankTitle).toBe('Saint Vitality');
    expect(
      getMasteryGuildSummary(saintState, 'might').unlocks.find((u) => u.rank === 'grandmaster')?.fullTitle
    ).toBe('Grandmaster Might');
    expect(getMasteryGuildSummary(saintState, 'combatArrays').rankTitle).toBe('Saint Formations');
    expect(
      getMasteryGuildSummary(saintState, 'slaughterPath').unlocks.find((u) => u.rank === 'grandmaster')?.fullTitle
    ).toBe('Grandmaster Slaughterer');
  });

  it('supports Melvor 2 skill-categorized Shop, contextual view mapping, batch purchases & stance XP % breakdowns', () => {
    // Every shop category has upgrades and all itemCosts exist in ITEMS
    for (const cat of SHOP_CATEGORIES) {
      const catUpgrades = SHOP_UPGRADES.filter((u) => u.category === cat.id);
      expect(catUpgrades.length, `Shop category ${cat.id} should not be empty`).toBeGreaterThan(0);
    }
    for (const u of SHOP_UPGRADES) {
      for (const ic of u.itemCosts ?? []) {
        expect(ITEMS[ic.itemId], `Missing shop itemCost ${ic.itemId} on ${u.id}`).toBeDefined();
      }
      if (u.requiresUpgradeId) {
        expect(
          SHOP_UPGRADES.some((x) => x.id === u.requiresUpgradeId),
          `Missing requiresUpgradeId ${u.requiresUpgradeId} on ${u.id}`
        ).toBe(true);
      }
    }

    // Contextual view-to-shop-category routing
    expect(getShopCategoryForView('alchemy')).toBe('alchemy');
    expect(getShopCategoryForView('forging')).toBe('forging');
    expect(getShopCategoryForView('combat')).toBe('combat');
    expect(getShopCategoryForView('inventory')).toBe('ring_slots');

    // Batch purchase support & skill-level / item-cost gating
    let s = { ...createInitialState(), spiritStones: 5000 };
    const batchRes = buyShopUpgrade(s, 'shop_spatial_ring', 2);
    expect(batchRes.error).toBeUndefined();
    expect(batchRes.purchasedCount).toBe(2);
    expect(batchRes.state.shopPurchases['shop_spatial_ring']).toBe(2);
    expect(batchRes.state.spiritStones).toBe(5000 - (120 + Math.round(120 * 1.65)));

    // Skill-level & item-cost gate check on Verdant Jade Pill Mortar
    s = buyShopUpgrade(s, 'shop_cauldron_1', 1).state;
    const blocked = buyShopUpgrade(s, 'shop_alchemy_mortar', 1);
    expect(blocked.error).toContain('Alchemy Level 20');

    // Every combat stance XP breakdown sums to 100%
    for (const list of Object.values(STANCES_BY_WEAPON_STYLE)) {
      for (const opt of list) {
        const totalPct = opt.xpBreakdown.reduce((acc, r) => acc + r.pct, 0);
        expect(totalPct).toBe(100);
      }
    }
  });

  it('supports Combat Qi spend-and-regen bar and Mortal/Immortal/Divine/Forbidden spells unlocking via Qi Arts', () => {
    expect(SPELL_SCHOOLS.map((s) => s.id)).toEqual([
      'mortal',
      'immortal',
      'divine',
      'forbidden',
    ]);
    for (const sc of SPELL_SCHOOLS) {
      expect(getSpellsBySchool(sc.id).length).toBeGreaterThanOrEqual(8);
    }
    expect(QI_SPELLS.length).toBe(36);

    let s = createInitialState();
    const initStats = getPlayerCombatStats(s);
    expect(initStats.maxQi).toBeGreaterThanOrEqual(80);
    expect(initStats.qiRegenPerSec).toBeGreaterThan(0);

    // Locked spell rejected at Qi Arts Lv 1
    const lockedRes = selectActiveSpell(s, 'spell_immortal_cloud_lance');
    expect(lockedRes.error).toContain('Requires Qi Arts Level');

    // Level 1 Mortal spell selects cleanly
    const selRes = selectActiveSpell(s, 'spell_mortal_gale_palm');
    expect(selRes.error).toBeUndefined();
    s = selRes.state;
    expect(s.activeSpellId).toBe('spell_mortal_gale_palm');

    // In combat, casting spends Qi from currentQi and grants Qi Arts XP
    s = startCombatWithMonster(s, 'mob_boar');
    s = { ...s, currentQi: 100 };
    const beforeQiArtsXp = s.skills.qiArts.xp;
    const tickRes = tickGameState(s, 3000, () => 0.1);
    expect(tickRes.state.currentQi).toBeLessThan(100);
    expect(tickRes.state.skills.qiArts.xp).toBeGreaterThan(beforeQiArtsXp);

    // Out of combat, Qi regenerates back toward maxQi, while Health does NOT passively regenerate
    const regenBase = {
      ...tickRes.state,
      activeAction: { type: 'idle' as const },
      currentHp: 45,
      currentQi: 20,
    };
    const regened = tickGameState(regenBase, 5000, () => 0.5).state;
    expect(regened.currentQi).toBeGreaterThan(20);
    expect(regened.currentHp).toBe(45);

    // Raising Qi Arts unlocks Forbidden spells
    const lvl20 = adminSetSkillLevel(createInitialState(), 'qiArts', 20);
    const forbRes = selectActiveSpell(lvl20, 'spell_forb_blood_blade');
    expect(forbRes.error).toBeUndefined();
    expect(forbRes.state.activeSpellId).toBe('spell_forb_blood_blade');
  });

  it('grants zero Qi/Body/Soul path essence on combat kills and supports area-based Mortal/Immortal/Divine Slaughter Masters', () => {
    // 1. Defeating enemies does NOT add Qi, Body, or Soul path essence
    let s = createInitialState();
    s = {
      ...s,
      skills: {
        ...s.skills,
        might: { ...s.skills.might, xp: xpForLevel(40) },
      },
    };
    s = startCombatWithMonster(s, 'mob_boar');
    for (let i = 0; i < 15; i++) {
      s = tickGameState(s, 1000, () => 0.1).state;
    }
    expect(s.stats.totalMonstersSlain).toBeGreaterThan(0);
    expect(s.paths.cultivation.essence).toBe(0);
    expect(s.paths.body.essence).toBe(0);
    expect(s.paths.soul.essence).toBe(0);

    // 2. Slaughter Masters cover every Combat Area across Mortal, Immortal & Divine realms
    expect(SLAUGHTER_MASTERS.length).toBe(COMBAT_ZONES.length);
    expect(getSlaughterMastersByRealm('mortal').length).toBe(6);
    expect(getSlaughterMastersByRealm('immortal').length).toBe(5);
    expect(getSlaughterMastersByRealm('divine').length).toBe(4);

    // 3. Toggle Auto Slaughter, Extend, Reroll & Fight Now on unlocked Mortal Outskirts master
    let sm = createInitialState();
    expect(sm.slaughterTasksByMaster['sm_outskirts'].autoSlaughter).toBe(false);
    sm = toggleSlaughterMasterAuto(sm, 'sm_outskirts');
    expect(sm.slaughterTasksByMaster['sm_outskirts'].autoSlaughter).toBe(true);

    const beforeTarget = sm.slaughterTasksByMaster['sm_outskirts'].targetCount;
    const extRes = extendSlaughterMasterTask(sm, 'sm_outskirts');
    expect(extRes.error).toBeUndefined();
    sm = extRes.state;
    expect(sm.slaughterTasksByMaster['sm_outskirts'].targetCount).toBeGreaterThan(beforeTarget);
    expect(sm.slaughterTokens).toBe(150 - 25);

    const prevMob = sm.slaughterTasksByMaster['sm_outskirts'].monsterId;
    const rerollRes = rerollSlaughterMasterTask(sm, 'sm_outskirts', () => 0.6);
    expect(rerollRes.error).toBeUndefined();
    sm = rerollRes.state;
    expect(sm.slaughterTasksByMaster['sm_outskirts'].monsterId).not.toBe(prevMob);

    const fightRes = fightSlaughterMasterTask(sm, 'sm_outskirts');
    expect(fightRes.error).toBeUndefined();
    expect(fightRes.state.activeAction.type).toBe('combat');
  });

  it('supports Mortal, Immortal, and Divine Auto-Breakthrough shop upgrades with per-path toggle and chamber loadouts', () => {
    let s = createInitialState();
    s.spiritStones = 1_000_000;
    s.paths.cultivation.stageIndex = 1; // Qi Condensation 1 (Mortal stage)
    s.paths.cultivation.essence = REALMS[1].qiRequired;

    // 1. Before buying Mortal Auto-Breakthrough, full reserve does NOT auto-breakthrough
    expect(isAutoBreakthroughUnlockedForStage(s, REALMS[1])).toBe(false);
    const beforeBuy = tickGameState(s, 1000, () => 0.01);
    expect(beforeBuy.state.paths.cultivation.stageIndex).toBe(1);

    // Immortal & Divine upgrades are gated behind prerequisite + World Realm
    expect(buyShopUpgrade(s, 'shop_auto_bt_immortal').error).toBeDefined();
    expect(buyShopUpgrade(s, 'shop_auto_bt_divine').error).toBeDefined();

    // 2. Buy Mortal Auto-Breakthrough Array -> triggers automatically on tick when reserve is full!
    const boughtMortal = buyShopUpgrade(s, 'shop_auto_bt_mortal');
    expect(boughtMortal.error).toBeUndefined();
    s = boughtMortal.state;
    expect(isAutoBreakthroughUnlockedForStage(s, REALMS[1])).toBe(true);
    expect(isAutoBreakthroughUnlockedForStage(s, REALMS[46])).toBe(false); // Immortal stage still locked

    // Uses persisted chamber loadout (e.g. Heavenly Treasure in Slot 1 guarantees minor breakthrough!)
    s = adminGrantBreakthroughKit(s, 'mortal', 2);
    s = setBreakthroughSlotItem(s, 'cultivation', 0, 'bt_treasure_mortal_lotus');
    const afterMortalTick = tickGameState(s, 500, () => 0.99);
    expect(afterMortalTick.state.paths.cultivation.stageIndex).toBe(2);
    expect(afterMortalTick.state.inventory['bt_treasure_mortal_lotus']).toBe(1);

    // 3. Toggling Auto-Breakthrough OFF pauses auto attempts so player can accumulate reserve multiples
    let paused = toggleAutoBreakthrough(afterMortalTick.state, 'cultivation');
    expect(paused.autoBreakthroughEnabled.cultivation).toBe(false);
    paused.paths.cultivation.essence = REALMS[2].qiRequired;
    const pausedTick = tickGameState(paused, 500, () => 0.01);
    expect(pausedTick.state.paths.cultivation.stageIndex).toBe(2);

    // Toggling back ON fires immediately on next tick
    const resumed = toggleAutoBreakthrough(pausedTick.state, 'cultivation');
    const resumedTick = tickGameState(resumed, 500, () => 0.01);
    expect(resumedTick.state.paths.cultivation.stageIndex).toBe(3);

    // 4. Plane Ascension Gate (stage 45 -> 46) is NEVER bypassed by Auto-Breakthrough
    let gate = { ...s };
    gate.paths.cultivation.stageIndex = 45;
    gate.paths.cultivation.essence = REALMS[45].qiRequired;
    const gateTick = tickGameState(gate, 500, () => 0.01);
    expect(gateTick.state.paths.cultivation.stageIndex).toBe(45);

    // 5. Immortal & Divine Auto-Breakthrough Arrays unlock their respective planes
    let imm = adminSetWorldRealm(s, 'immortal');
    imm.spiritStones = 1_000_000;
    imm.paths.cultivation.stageIndex = 46; // True Immortal (Early)
    imm.paths.cultivation.essence = REALMS[46].qiRequired;
    // Mortal upgrade alone does NOT trigger Immortal stage
    expect(tickGameState(imm, 500, () => 0.01).state.paths.cultivation.stageIndex).toBe(46);

    const boughtImm = buyShopUpgrade(imm, 'shop_auto_bt_immortal');
    expect(boughtImm.error).toBeUndefined();
    expect(isAutoBreakthroughUnlockedForStage(boughtImm.state, REALMS[46])).toBe(true);
    expect(isAutoBreakthroughUnlockedForStage(boughtImm.state, REALMS[66])).toBe(false);
    expect(tickGameState(boughtImm.state, 500, () => 0.01).state.paths.cultivation.stageIndex).toBe(47);

    let div = adminSetWorldRealm(boughtImm.state, 'divine');
    div.spiritStones = 1_000_000;
    div.paths.cultivation.stageIndex = 66; // True God (Early)
    div.paths.cultivation.essence = REALMS[66].qiRequired;
    // Immortal upgrade alone does NOT trigger Divine stage
    expect(tickGameState(div, 500, () => 0.01).state.paths.cultivation.stageIndex).toBe(66);

    const boughtDiv = buyShopUpgrade(div, 'shop_auto_bt_divine');
    expect(boughtDiv.error).toBeUndefined();
    expect(isAutoBreakthroughUnlockedForStage(boughtDiv.state, REALMS[66])).toBe(true);
    expect(tickGameState(boughtDiv.state, 500, () => 0.01).state.paths.cultivation.stageIndex).toBe(67);
  });

  it('implements Qi Equipment dual requirements, Qi Barrier (no DR, upkeep, shatter lockout & rebuild cost), reworked combat skills, path bonuses, and overhauled Mastery Guilds', () => {
    // 1. Regular Armor requires Fortitude only; Qi Equipment requires Fortitude AND Qi Arts (no explicit label)
    let s = createInitialState();
    s.inventory['arm_linen_robe'] = 1;
    s.inventory['qi_chest_azure_robe'] = 1;
    expect(equipItem(s, 'arm_linen_robe').error).toBeUndefined();
    // Fortitude 5 alone is NOT enough for Qi Equipment (needs Qi Arts 5 too!)
    let fortOnly = adminSetSkillLevel(s, 'fortitude', 5);
    expect(equipItem(fortOnly, 'qi_chest_azure_robe').error).toContain('Qi Arts');
    // Both Fortitude 5 + Qi Arts 5 succeeds & grants Qi Barrier
    let dualReady = adminSetSkillLevel(fortOnly, 'qiArts', 5);
    const eqQi = equipItem(dualReady, 'qi_chest_azure_robe');
    expect(eqQi.error).toBeUndefined();
    const statsOn = getPlayerCombatStats(eqQi.state);
    expect(statsOn.maxQiBarrier).toBeGreaterThan(0);
    expect(statsOn.qiBarrierActive).toBe(true);
    expect(statsOn.qiBarrierUpkeepPerSec).toBeGreaterThan(0);
    expect(statsOn.qiRegenPerSec).toBeLessThan(statsOn.rawQiRegenPerSec);

    // Toggling Qi Barrier OFF restores full Qi recovery rate and clears barrier
    const toggledOff = toggleQiBarrier(eqQi.state);
    const statsOff = getPlayerCombatStats(toggledOff);
    expect(statsOff.qiBarrierActive).toBe(false);
    expect(statsOff.qiBarrierUpkeepPerSec).toBe(0);
    expect(statsOff.qiRegenPerSec).toBe(statsOff.rawQiRegenPerSec);

    // 2. Qi Barrier absorbs UNMITIGATED damage before HP (DR does NOT reduce barrier damage!), shatters with 6s lockout + rebuild flag
    let barrierFight = adminSetPathStage(eqQi.state, 'body', 40); // High DR% from Body Refining!
    barrierFight = startCombatWithMonster(barrierFight, 'mob_forest_fox'); // Unlocked boss in Mortal Outskirts
    expect(barrierFight.activeAction.type).toBe('combat');
    const barrierStats = getPlayerCombatStats(barrierFight);
    expect(barrierStats.damageReduction).toBeGreaterThan(35); // High DR active
    // With barrier = 50, a raw hit of 7 (rng=0.05) reduces barrier by the full unmitigated 7 (+6 regen = 49), proving DR does NOT apply to barrier!
    const absorbTest = tickGameState(
      { ...barrierFight, currentHp: barrierStats.maxHp, currentQiBarrier: 50 },
      2500,
      () => 0.05
    );
    expect(absorbTest.state.currentQiBarrier).toBe(49);
    expect(absorbTest.state.currentHp).toBe(barrierStats.maxHp);
    expect(absorbTest.state.skills.vitality.xp).toBeGreaterThan(barrierFight.skills.vitality.xp);

    // With low barrier = 1 (1 + 6 regen = 7), a 15-dmg hit shatters it cleanly, overflows to HP, and triggers 6s shatter lockout + rebuild flag
    let callIdx = 0;
    const hitTick = tickGameState(
      { ...barrierFight, currentHp: barrierStats.maxHp, currentQiBarrier: 1 },
      2500,
      () => (callIdx++ % 2 === 0 ? 0.05 : 0.75)
    );
    expect(hitTick.state.currentQiBarrier).toBe(0);
    expect(hitTick.state.qiBarrierShatterCooldownMs).toBeGreaterThan(0);
    expect(hitTick.state.qiBarrierRebuilding).toBe(true);
    expect(hitTick.state.currentHp).toBeLessThan(barrierStats.maxHp);

    // During shatter lockout, barrier cannot regenerate even with full Qi
    const lockedRegen = tickGameState(
      { ...hitTick.state, activeAction: { type: 'idle' }, currentQi: 100 },
      1000
    );
    expect(lockedRegen.state.currentQiBarrier).toBe(0);

    // 3. Alternating Might (Accuracy on even lvls, Crit Damage on odd lvls) & Fortitude (Evasion on even lvls, Base DR on odd lvls)
    const m1 = getPlayerCombatStats(adminSetSkillLevel(createInitialState(), 'might', 1));
    const m2 = getPlayerCombatStats(adminSetSkillLevel(createInitialState(), 'might', 2));
    const m3 = getPlayerCombatStats(adminSetSkillLevel(createInitialState(), 'might', 3));
    expect(m2.accuracyRating).toBeGreaterThan(m1.accuracyRating);
    expect(m2.critDamagePct).toBe(m1.critDamagePct); // Level 2 only gave Accuracy, NOT Crit Dmg
    expect(m3.critDamagePct).toBeGreaterThan(m2.critDamagePct); // Level 3 gave Crit Dmg

    const f1 = getPlayerCombatStats(adminSetSkillLevel(createInitialState(), 'fortitude', 1));
    const f2 = getPlayerCombatStats(adminSetSkillLevel(createInitialState(), 'fortitude', 2));
    const f3 = getPlayerCombatStats(adminSetSkillLevel(createInitialState(), 'fortitude', 3));
    expect(f2.evasionRating).toBeGreaterThan(f1.evasionRating);
    expect(f2.baseDrPct).toBe(f1.baseDrPct); // Level 2 only gave Evasion, NOT Base DR
    expect(f3.baseDrPct).toBeGreaterThan(f2.baseDrPct); // Level 3 gave Base DR

    // 4. Reworked Path Bonuses: Qi (Pool/Regen/Qi Might), Body (HP Mult/Flat Armor->DR%/Phys Dmg%), Soul (Accuracy Mult/Crit%)
    const baseP = getPlayerCombatStats(createInitialState());
    const qiProg = getPlayerCombatStats(adminSetPathStage(createInitialState(), 'cultivation', 18)); // Core Formation (Major)
    expect(qiProg.maxQi).toBeGreaterThan(baseP.maxQi);
    expect(qiProg.rawQiRegenPerSec).toBeGreaterThan(baseP.rawQiRegenPerSec);
    expect(qiProg.qiMightPct).toBeGreaterThan(0);

    const bodyProg = getPlayerCombatStats(adminSetPathStage(createInitialState(), 'body', 16));
    expect(bodyProg.maxHpMultPct).toBeGreaterThan(0);
    expect(bodyProg.flatArmor).toBeGreaterThan(baseP.flatArmor);
    expect(bodyProg.armorDrPct).toBe(computeArmorDamageReductionPct(bodyProg.flatArmor));
    expect(bodyProg.baseDrPct).toBeGreaterThan(baseP.baseDrPct);
    expect(bodyProg.physicalDamagePct).toBeGreaterThan(0);

    const soulProg = getPlayerCombatStats(adminSetPathStage(createInitialState(), 'soul', 12));
    expect(soulProg.globalAccuracyMultPct).toBeGreaterThan(0);
    expect(soulProg.critChance).toBeGreaterThan(baseP.critChance);

    // 5. Overhauled Mastery Guilds: Invocation Talisman Preservation + Chain Invocation & Formations Aura Cost Reduction
    const saintCombat = adminFillMasteryPools(createInitialState());
    const saintStats = getPlayerCombatStats(saintCombat);
    expect(saintStats.talismanPreservationPct).toBeGreaterThanOrEqual(35);
    expect(saintStats.chainInvocationPct).toBeGreaterThanOrEqual(20);
    expect(saintStats.auraCostReductionPct).toBeGreaterThanOrEqual(50);
    expect(saintStats.foodHealPct).toBeGreaterThanOrEqual(40);
  });

  it('records full uncapped strike damage in Combat Chronicle even when overkilling low-HP enemies', () => {
    let s = createInitialState();
    s = adminSetSkillLevel(s, 'might', 80);
    s = adminSetPathStage(s, 'body', 65);
    s.inventory['wpn_iron_sword'] = 1;
    s = equipItem(s, 'wpn_iron_sword').state;
    const stats = getPlayerCombatStats(s);

    // Engage low-HP Mortal Outskirts enemy (Spirit Forest Fox)
    s = startCombatWithMonster(s, 'mob_forest_fox');
    const monsterMaxHp = s.activeAction.type === 'combat' ? s.activeAction.combat.enemyMaxHp : 0;
    expect(monsterMaxHp).toBeGreaterThan(0);
    expect(stats.minHit).toBeGreaterThan(monsterMaxHp);

    // Advance one player attack with guaranteed hit
    const res = tickGameState(s, 3000, () => 0.01).state;
    expect(res.activeAction.type).toBe('combat');
    if (res.activeAction.type === 'combat') {
      const hitEntry = res.activeAction.combat.combatLog.find((e) => e.kind === 'player_hit');
      expect(hitEntry).toBeDefined();
      const match = hitEntry!.text.match(/([\d,]+) damage/);
      expect(match).not.toBeNull();
      const loggedDmg = Number(match![1].replace(/,/g, ''));
      expect(loggedDmg).toBeGreaterThan(monsterMaxHp);
    }
  });

  it('reworks Array Engraving (Consumable Plates, 1-3 Slot Tools, +1 Use Engravings), fast Qi Barrier rebuild, and Title Case categories', () => {
    // 1. Category formatting capitalizes cleanly
    expect(formatItemCategory('equipment')).toBe('Equipment');
    expect(formatItemCategory('skill_gear')).toBe('Skill Gear');
    expect(formatItemCategory('healing_pill')).toBe('Healing Pill');
    expect(formatItemCategory('array')).toBe('Array Tool');

    // 2. Qi Barrier rebuilds much faster after shatter lockout than regular steady regen
    let b = createInitialState();
    b = adminSetSkillLevel(b, 'fortitude', 40);
    b = adminSetSkillLevel(b, 'qiArts', 40);
    b.inventory['qi_chest_azure_robe'] = 1;
    b = equipItem(b, 'qi_chest_azure_robe').state;
    const bStats = getPlayerCombatStats(b);
    expect(bStats.qiBarrierRebuildRegenPerSec).toBeGreaterThan(bStats.qiBarrierRegenPerSec * 3);

    b = startCombatWithMonster(b, 'mob_forest_fox');
    // Steady regen tick (1s) from 20 barrier
    const steadyRes = tickGameState(
      { ...b, currentQi: bStats.maxQi, currentQiBarrier: 20, qiBarrierRebuilding: false, qiBarrierShatterCooldownMs: 0 },
      1000,
      () => 0.99
    ).state;
    // Fast rebuild tick (1s) from 20 barrier after shatter lockout
    const rebuildRes = tickGameState(
      { ...b, currentQi: bStats.maxQi, currentQiBarrier: 20, qiBarrierRebuilding: true, qiBarrierShatterCooldownMs: 0 },
      1000,
      () => 0.99
    ).state;
    expect(rebuildRes.currentQiBarrier - 20).toBeGreaterThan((steadyRes.currentQiBarrier - 20) * 3);

    // 3. Array Engraving & Formations rework
    let s = createInitialState();
    // Blocked without Array Tool equipped
    expect(toggleCombatArrayAura(s, 'aura_iron_shell').error).toBeDefined();

    // Blank Array Plates are forged in Artifact Forging, then selected on the Bench to engrave 1-cast Consumable Plates!
    s.inventory['ingot_iron'] = 5;
    s.inventory['mat_spirit_mote'] = 10;
    const forgeBlank = startRecipe(s, 'forging', 'frg_blank_array_plate');
    expect(forgeBlank.error).toBeUndefined();
    s = tickGameState(forgeBlank.state, 2500, () => 0.99).state;
    expect(s.inventory['blank_array_plate']).toBeGreaterThanOrEqual(2);

    // Select Blank Array Plates on Bench (default at Lv 1) & engrave Iron Shell Formation -> crafts plate_iron_shell!
    s = selectEngravingTool(s, 'blank_array_plate');
    const blankCountBefore = s.inventory['blank_array_plate'];
    const engraveBlank = startRecipe(s, 'arrays', 'arr_engrave_iron_shell');
    expect(engraveBlank.error).toBeUndefined();
    s = tickGameState(engraveBlank.state, 2500, () => 0.99).state;
    expect(s.inventory['blank_array_plate']).toBe(blankCountBefore - 1);
    expect(s.inventory['plate_iron_shell']).toBe(1);

    // Equip the newly engraved Consumable Array Plate (1 use = 1 plate + Spirit Stones, shatters at 0)
    s.spiritStones = 500;
    s = equipItem(s, 'plate_iron_shell').state;
    expect(s.activeArrayAuras).toEqual(['aura_iron_shell']);
    s = startCombatWithMonster(s, 'mob_boar');
    s = tickGameState(s, 3000, () => 0.99).state;
    expect(s.inventory['plate_iron_shell'] ?? 0).toBe(0);
    expect(s.loadouts[0].equipped.arrayPlate).toBeNull();
    expect(s.activeArrayAuras).toEqual([]);

    // Switch Bench target to a 3-Slot Array Tool -> engraves +1 use directly onto the tool's slots!
    s = adminSetSkillLevel(s, 'arrays', 85);
    s = adminSetSkillLevel(s, 'combatArrays', 80);
    s.inventory['array_immortal_thunder'] = 1; // 3-slot crafted tool
    s = equipItem(s, 'array_immortal_thunder').state;
    s = selectEngravingTool(s, 'array_immortal_thunder');
    expect(getPlayerCombatStats(s).arrayToolSlots).toBe(3);

    s.inventory['mat_spirit_mote'] = 20;
    const engStart = startRecipe(s, 'arrays', 'arr_engrave_iron_shell');
    expect(engStart.error).toBeUndefined();
    s = tickGameState(engStart.state, 2500, () => 0.99).state;
    expect(getArrayToolSlots(s, 'array_immortal_thunder')[0]).toEqual({
      auraId: 'aura_iron_shell',
      uses: 1,
    });

    // Verify Offensive, Defensive, and Utility Formations exist
    expect(COMBAT_ARRAY_AURAS.some((a) => a.role === 'offensive')).toBe(true);
    expect(COMBAT_ARRAY_AURAS.some((a) => a.role === 'defensive')).toBe(true);
    expect(COMBAT_ARRAY_AURAS.some((a) => a.role === 'utility')).toBe(true);

    // Verify non-linear multi-formation Resonance Strain Spirit Stone cost (1x -> 1.5x -> 2.25x)
    const c1 = computeFormationStoneCost(['aura_iron_shell']).finalCost;
    const c2Solo = computeFormationStoneCost(['aura_blade_intent']).finalCost;
    const c3Solo = computeFormationStoneCost(['aura_spirit_spring']).finalCost;
    const cPair = computeFormationStoneCost(['aura_iron_shell', 'aura_blade_intent']);
    const cTriple = computeFormationStoneCost(['aura_iron_shell', 'aura_blade_intent', 'aura_spirit_spring']);
    expect(cPair.strainMult).toBe(1.5);
    expect(cPair.finalCost).toBeGreaterThan(c1 + c2Solo);
    expect(cTriple.strainMult).toBe(2.25);
    expect(cTriple.finalCost).toBeGreaterThan(c1 + c2Solo + c3Solo);

    // Fill all 3 slots on Nine-Heavens Thunder Compass (Offensive + Defensive + Utility)
    s.arrayToolEngravings = {
      ...s.arrayToolEngravings,
      array_immortal_thunder: [
        { auraId: 'aura_iron_shell', uses: 10 },
        { auraId: 'aura_blade_intent', uses: 10 },
        { auraId: 'aura_spirit_spring', uses: 10 },
      ],
    };

    // Engraving a 4th different formation while all 3 slots are full is blocked until a slot is swapped out
    expect(startRecipe(s, 'arrays', 'arr_engrave_swift_wind').error).toContain('Swap out');

    // Cannot activate if Spirit Stones are below required cost
    s.spiritStones = 0;
    expect(toggleCombatArrayAura(s, 'aura_iron_shell').error).toContain('Spirit Stones');

    s.spiritStones = 500;
    const baseUtilityStats = getPlayerCombatStats(s);
    s = toggleCombatArrayAura(s, 'aura_iron_shell').state; // Defensive
    s = toggleCombatArrayAura(s, 'aura_blade_intent').state; // Offensive
    s = toggleCombatArrayAura(s, 'aura_spirit_spring').state; // Utility
    expect(s.activeArrayAuras.length).toBe(3);
    // 4th formation rejected by 3-slot cap
    expect(toggleCombatArrayAura(s, 'aura_eight_trigrams').error).toBeDefined();

    // Utility formation boosts Qi Recovery & Combat Loot, and triple strain sets auraDrainPerAttack cleanly (including Mastery discount)
    const tripleStats = getPlayerCombatStats(s);
    const expectedTripleCost = computeFormationStoneCost(
      ['aura_iron_shell', 'aura_blade_intent', 'aura_spirit_spring'],
      tripleStats.auraCostReductionPct
    ).finalCost;
    expect(tripleStats.formationStrainMult).toBe(2.25);
    expect(tripleStats.auraDrainPerAttack).toBe(expectedTripleCost);
    expect(tripleStats.rawQiRegenPerSec).toBeGreaterThan(baseUtilityStats.rawQiRegenPerSec);
    expect(tripleStats.combatLootPct).toBeGreaterThan(baseUtilityStats.combatLootPct);

    // Casting in combat consumes 1 use of each slotted formation on the equipped tool AND drains strained Spirit Stones!
    s = startCombatWithMonster(s, 'mob_boar');
    const stonesBeforeTriple = s.spiritStones;
    s = tickGameState(s, 3000, () => 0.99).state;
    const slotsAfterHit = getArrayToolSlots(s, 'array_immortal_thunder');
    expect(slotsAfterHit[0]?.uses).toBe(9);
    expect(slotsAfterHit[1]?.uses).toBe(9);
    expect(slotsAfterHit[2]?.uses).toBe(9);
    expect(s.spiritStones).toBe(stonesBeforeTriple - expectedTripleCost);

    // Swapping out Slot 2 (9 remaining uses of Sharp Blade Intent -> 1 mote each -> 50% refund = 4 motes)
    const motesBeforeSwap = s.inventory['mat_spirit_mote'] ?? 0;
    const swapRes = swapOutArrayToolFormation(s, 'array_immortal_thunder', 1);
    expect(swapRes.error).toBeUndefined();
    expect(swapRes.refunded).toEqual([{ itemId: 'mat_spirit_mote', qty: 4 }]);
    s = swapRes.state;
    expect(s.inventory['mat_spirit_mote']).toBe(motesBeforeSwap + 4);
    expect(getArrayToolSlots(s, 'array_immortal_thunder')[1]).toBeNull();
    expect(s.activeArrayAuras).not.toContain('aura_blade_intent');

    // Now engraving Gale Meridian Formation into the newly freed slot succeeds!
    const swapEngrave = startRecipe(s, 'arrays', 'arr_engrave_swift_wind');
    expect(swapEngrave.error).toBeUndefined();
    s = tickGameState(swapEngrave.state, 2600, () => 0.99).state;
    expect(getArrayToolSlots(s, 'array_immortal_thunder')[1]?.auraId).toBe('aura_swift_wind');

    // Depleting Spirit Stones deactivates active Formations cleanly
    s = startCombatWithMonster(s, 'mob_boar');
    s.spiritStones = 0;
    s = tickGameState(s, 3000, () => 0.99).state;
    expect(s.activeArrayAuras).toEqual([]);

    // Combat-dropped 3-slot Array Flag grants stronger Formation Use Preservation
    s.inventory['array_flag_primordial_star'] = 1;
    s = equipItem(s, 'array_flag_primordial_star').state;
    const flagStats = getPlayerCombatStats(s);
    expect(flagStats.arrayToolSlots).toBe(3);
    expect(flagStats.formationPreservationPct).toBeGreaterThanOrEqual(30);
  });

  it('reworks Body Refining with manuals, varied multi-step cycles, one-time non-Ring manual drops, diminishing effectiveness & natural advancement + Spatial Ring shortcut toggle', () => {
    // 1. All 10 Body Training Methods & Manuals reference valid items, step counts vary across methods (2..6), and every Body stage auto-advances
    expect(BODY_TRAINING_METHODS.length).toBe(10);
    expect(BODY_MANUAL_IDS.length).toBe(10);
    const stepCounts = new Set<number>();
    for (const method of BODY_TRAINING_METHODS) {
      for (const ing of method.inputs) {
        expect(ITEMS[ing.itemId], `${method.id} input ${ing.itemId}`).toBeDefined();
      }
      expect(ITEMS[method.pairedManualId]?.bodyManual).toBeDefined();
      expect(method.steps.length).toBeGreaterThanOrEqual(2);
      stepCounts.add(method.steps.length);
      expect(method.cycleStep.baseCycles).toBeGreaterThanOrEqual(6);
    }
    expect(stepCounts.size).toBeGreaterThanOrEqual(4); // Varied 2, 3, 4, 5, 6 steps!
    for (const stage of getPathStages('body')) {
      expect(stage.autoBreakthrough).toBe(true);
      expect(stage.isMajorBreakthrough).toBe(false);
    }

    // 2. Starter save unlocks & slots Ox-Strength Breathing Art WITHOUT occupying a Spatial Ring slot
    let s = createInitialState();
    expect(s.equippedBodyManualId).toBe(STARTER_BODY_MANUAL_ID);
    expect(s.unlockedBodyManuals).toContain(STARTER_BODY_MANUAL_ID);
    expect(s.inventory[STARTER_BODY_MANUAL_ID]).toBeUndefined();
    const startGrass = s.inventory['herb_spirit_grass'] ?? 0;
    expect(startGrass).toBeGreaterThanOrEqual(4);

    const startRes = startBodyTraining(s, 'body_mortal_stance');
    expect(startRes.error).toBeUndefined();
    s = startRes.state;
    const method1 = BODY_TRAINING_METHODS[0];
    const mods1 = getBodyRefiningModifiers(s, method1);
    expect(mods1.hasManualSynergy).toBe(true);

    // Tick past Step 1 only -> batch inputs consumed once (with rng=0.99 no preservation), 0 cycles completed yet
    const step1Tick = tickGameState(s, mods1.stepDurationsMs[0] + 100, () => 0.99);
    s = step1Tick.state;
    expect(s.inventory['herb_spirit_grass']).toBe(startGrass - 2);
    expect(s.activeAction.type).toBe('bodyCultivation');
    if (s.activeAction.type === 'bodyCultivation') {
      expect(s.activeAction.stepIndex).toBe(1);
      expect(s.activeAction.batchPaid).toBe(true);
    }
    expect(s.stats.actionCompletions['body_mortal_stance'] ?? 0).toBe(0);

    // Tick through remaining steps + all 6 end cycles -> 6 cycles complete, Body XP & Blood Essence awarded, naturally advances past Mortal!
    const restBatchMs =
      mods1.stepDurationsMs.slice(1).reduce((a, b) => a + b, 0) +
      mods1.cycleDurationMs * mods1.totalCycles +
      50;
    const batchDone = tickGameState(s, restBatchMs, () => 0.99);
    s = batchDone.state;
    expect(s.stats.actionCompletions['body_mortal_stance']).toBe(mods1.totalCycles);
    expect(s.paths.body.stageIndex).toBeGreaterThanOrEqual(1);

    // 3. Body Manuals drop ONCE in combat (directly into unlockedBodyManuals, 0 Ring slots) and are skipped on future rolls!
    let c = adminSetSkillLevel(createInitialState(), 'might', 40);
    c.inventory['wpn_iron_sword'] = 1;
    c = equipItem(c, 'wpn_iron_sword').state;
    c = startCombatWithMonster(c, 'mob_boar');
    // Kill 1 with rng=0 -> guarantees manual_iron_skin unlocks once without entering inventory
    let manualDropEvents1 = 0;
    for (let i = 0; i < 40 && c.stats.totalMonstersSlain < 1; i++) {
      const t = tickGameState(c, 600, () => 0);
      c = t.state;
      manualDropEvents1 += t.events.filter((e) => e.title.includes('Iron-Skin Absorption Method')).length;
    }
    expect(c.unlockedBodyManuals).toContain('manual_iron_skin');
    expect(c.inventory['manual_iron_skin']).toBeUndefined();
    expect(manualDropEvents1).toBe(1);

    // Kill 2 with rng=0 -> manual_iron_skin is NOT rolled or awarded again!
    let manualDropEvents2 = 0;
    const killsAfter1 = c.stats.totalMonstersSlain;
    for (let i = 0; i < 40 && c.stats.totalMonstersSlain <= killsAfter1; i++) {
      const t = tickGameState(c, 600, () => 0);
      c = t.state;
      manualDropEvents2 += t.events.filter((e) => e.title.includes('Iron-Skin Absorption Method')).length;
    }
    expect(c.stats.totalMonstersSlain).toBeGreaterThan(killsAfter1);
    expect(manualDropEvents2).toBe(0);
    expect(c.unlockedBodyManuals.filter((id) => id === 'manual_iron_skin').length).toBe(1);
    expect(c.inventory['manual_iron_skin']).toBeUndefined();

    // 4. Slotting an unlocked higher-tier Body Manual boosts efficiency, haste, preservation & bonus end cycles
    s = adminSetSkillLevel(s, 'bodyCultivation', 12);
    s = { ...s, unlockedBodyManuals: [...s.unlockedBodyManuals, 'manual_iron_skin'] };
    const washMethod = BODY_TRAINING_METHODS[1]; // Herbal Skin-Wash
    const modsStarter = getBodyRefiningModifiers(s, washMethod);
    const eqRes = equipBodyManual(s, 'manual_iron_skin');
    expect(eqRes.error).toBeUndefined();
    s = eqRes.state;
    const modsIronSkin = getBodyRefiningModifiers(s, washMethod);
    expect(modsIronSkin.hasManualSynergy).toBe(true);
    expect(modsIronSkin.totalCycles).toBe(modsStarter.totalCycles + 1);
    expect(modsIronSkin.xpPerCycle).toBeGreaterThan(modsStarter.xpPerCycle);
    expect(modsIronSkin.preservationChance).toBeGreaterThan(modsStarter.preservationChance);

    // 5. Diminishing effectiveness fades smoothly and reaches 0% at zeroEffectLevel, blocking further training
    expect(getBodyMethodEffectiveness(method1, 12)).toBe(1);
    expect(getBodyMethodEffectiveness(method1, 17)).toBe(0.5);
    expect(getBodyMethodEffectiveness(method1, 22)).toBe(0);

    const highBody = adminSetSkillLevel(createInitialState(), 'bodyCultivation', 22);
    const blockedRes = startBodyTraining(highBody, 'body_mortal_stance');
    expect(blockedRes.error).toContain('0% effectiveness');

    // 6. Spatial Ring hideShortcutsBar toggle & legacy manual migration out of inventory
    let ringState = createInitialState();
    ringState.inventory['manual_raging_bull'] = 1;
    expect(ringState.ringConfig.hideShortcutsBar).toBe(false);
    ringState = updateRingSettings(ringState, { hideShortcutsBar: true });
    expect(ringState.ringConfig.hideShortcutsBar).toBe(true);
    const migrated = migrateSaveState(JSON.parse(JSON.stringify(ringState)));
    expect(migrated?.ringConfig.hideShortcutsBar).toBe(true);
    expect(migrated?.unlockedBodyManuals).toContain('manual_raging_bull');
    expect(migrated?.inventory['manual_raging_bull']).toBeUndefined();

    // 7. Auto-Switch Training Method automatically transitions on exhaustion when purchased & materials exist, and stops cleanly when out of materials
    let autoState = adminSetSkillLevel(createInitialState(), 'bodyCultivation', 21);
    autoState.spiritStones = 5000;
    expect(isAutoSwitchBodyUnlockedForWorldRealm(autoState, 'mortal')).toBe(false);
    const buyAuto = buyShopUpgrade(autoState, 'shop_body_auto_switch_mortal');
    expect(buyAuto.error).toBeUndefined();
    autoState = buyAuto.state;
    expect(isAutoSwitchBodyUnlockedForWorldRealm(autoState, 'mortal')).toBe(true);
    expect(autoState.autoSwitchBodyMethod).toBe(true);

    // Give enough materials for Herbal Skin-Wash (next method) and tick Mortal Stance past Lv 22 exhaustion
    autoState.inventory['herb_spirit_grass'] = 50;
    autoState.inventory['herb_dewdrop_lotus'] = 20;
    autoState.inventory['fish_silver_carp'] = 20;
    autoState.inventory['mat_spirit_mote'] = 10;
    autoState = startBodyTraining(autoState, 'body_mortal_stance').state;
    // Push Body XP right below Lv 22 so the very next cycle hits Lv 22 -> 0% Exhausted -> Auto-Switch to Herbal Skin-Wash!
    autoState.skills.bodyCultivation.xp = xpForLevel(22) - 1;
    const autoTick = tickGameState(autoState, 20_000, () => 0.99);
    expect(autoTick.state.activeAction.type).toBe('bodyCultivation');
    if (autoTick.state.activeAction.type === 'bodyCultivation') {
      expect(autoTick.state.activeAction.actionId).toBe('body_herbal_wash');
    }
    expect(autoTick.events.some((e) => e.title.includes('Auto-Switched: Herbal Skin-Wash'))).toBe(true);

    // Without materials for Herbal Skin-Wash, Auto-Switch pauses cleanly with a warning instead of running
    let noMatAuto = adminSetSkillLevel(createInitialState(), 'bodyCultivation', 21);
    noMatAuto.spiritStones = 5000;
    noMatAuto = buyShopUpgrade(noMatAuto, 'shop_body_auto_switch_mortal').state;
    noMatAuto.inventory['herb_spirit_grass'] = 50;
    noMatAuto = startBodyTraining(noMatAuto, 'body_mortal_stance').state;
    noMatAuto.skills.bodyCultivation.xp = xpForLevel(22) - 1;
    const noMatTick = tickGameState(noMatAuto, 20_000, () => 0.99);
    expect(noMatTick.state.activeAction.type).toBe('idle');
    expect(noMatTick.events.some((e) => e.detail?.includes('insufficient materials'))).toBe(true);

    // Toggling Auto-Switch OFF stops on exhaustion even when materials are owned
    let offAuto = toggleAutoSwitchBodyMethod(autoState);
    expect(offAuto.autoSwitchBodyMethod).toBe(false);
    const offTick = tickGameState(offAuto, 20_000, () => 0.99);
    expect(offTick.state.activeAction.type).toBe('idle');
  });

  it('reworks Soul Forging into 3 independent 0-33 paths (Inner Abyss, Spirit Charting, Will Tempering) with realm soft-caps and Mental Resistance', () => {
    // 1. Identical 0-33 XP curve & Realm Soft-Caps (Mortal 11/33, Immortal 22/66, Divine 33/99)
    expect(getSoulSubPathCap('mortal')).toBe(11);
    expect(getSoulSubPathCap('immortal')).toBe(22);
    expect(getSoulSubPathCap('divine')).toBe(33);
    expect(getSoulSubPathLevel(soulSubPathXpForLevel(33), 'mortal')).toBe(11);
    expect(getSoulSubPathLevel(soulSubPathXpForLevel(33), 'immortal')).toBe(22);
    expect(getSoulSubPathLevel(soulSubPathXpForLevel(33), 'divine')).toBe(33);

    // 2. Path 1: Inner Abyss delves layers, builds unbanked XP/Shards + Instability, auto-extracts at target layer, and auto-extracts before undefeated Boss
    let ia = createInitialState();
    ia = updateInnerAbyssConfig(ia, {
      extractMode: 'layer',
      targetLayer: 3,
      autoRestart: false,
    });
    ia = startInnerAbyssDelve(ia);
    // Tick through 2 layers -> unbanked pool accumulates
    ia = tickGameState(ia, 5_500, () => 0.99).state;
    expect(ia.soulForging.innerAbyss.unbankedXp).toBeGreaterThan(0);
    expect(ia.soulForging.innerAbyss.unbankedShards).toBeGreaterThan(0);
    expect(ia.soulForging.innerAbyss.instabilityPct).toBeGreaterThan(0);

    // Tick through Layer 3 -> Auto-Extracts & banks XP + Soul Shards!
    const iaDone = tickGameState(ia, 4_000, () => 0.99);
    expect(iaDone.state.soulForging.innerAbyss.xp).toBeGreaterThan(0);
    expect(iaDone.state.inventory['mat_soul_shard']).toBeGreaterThan(0);
    expect(iaDone.state.soulForging.innerAbyss.totalExtractions).toBe(1);
    expect(iaDone.state.activeAction.type).toBe('idle');

    // Manual extraction banks immediately
    let iaMan = startInnerAbyssDelve(iaDone.state);
    iaMan = tickGameState(iaMan, 3_000, () => 0.99).state;
    const beforeXp = iaMan.soulForging.innerAbyss.xp;
    iaMan = extractInnerAbyss(iaMan, [], 'Manual Extraction');
    expect(iaMan.soulForging.innerAbyss.xp).toBeGreaterThan(beforeXp);

    // Default AFK Boss protection: auto-extracts before Layer 11 Boss when autoChallengeBoss is OFF
    let iaBoss = updateInnerAbyssConfig(createInitialState(), {
      extractMode: 'layer',
      targetLayer: 11,
      autoRestart: false,
      autoChallengeBoss: false,
    });
    iaBoss = startInnerAbyssDelve(iaBoss);
    iaBoss.soulForging.innerAbyss.currentLayer = 11;
    iaBoss.soulForging.innerAbyss.unbankedXp = 500;
    const bossGuard = tickGameState(iaBoss, 500, () => 0.5);
    expect(bossGuard.state.soulForging.innerAbyss.xp).toBeGreaterThanOrEqual(500);
    expect(bossGuard.state.soulForging.innerAbyss.bossesDefeated).not.toContain(11);

    // 3. Path 2: Spirit Charting hex BFS Waypoint Queueing, Auto-Survey, Sea Beacon reveal, Dao Stele passives & Auto-Fallback to Soul Lotus
    const tranquil = SOUL_SEAS.tranquil_shallows;
    const route = findShortestHexPath(tranquil, new Set(['0,0']), '1,-2', false);
    expect(route.length).toBe(2);
    expect(route[route.length - 1]).toBe('1,-2');

    let sc = createInitialState();
    const clickRes = clickSpiritChartingHex(sc, '1,-2');
    expect(clickRes.error).toBeUndefined();
    sc = clickRes.state;
    expect(sc.soulForging.spiritCharting.waypointQueue.length).toBe(2);

    // Tick enough to survey both tiles along waypoint path -> unlocks Soul Lotus at '1,-2' and gains Spirit Charting XP!
    sc = tickGameState(sc, 8_000, () => 0.5).state;
    expect(sc.soulForging.spiritCharting.clearedTilesBySea.tranquil_shallows).toContain('1,-2');
    expect(sc.soulForging.spiritCharting.xp).toBeGreaterThan(0);

    // Clear all remaining tiles of Tranquil Shallows -> Auto-Survey falls back to a discovered Soul Lotus!
    sc.soulForging.spiritCharting.clearedTilesBySea.tranquil_shallows = tranquil.tiles.map((t) => t.key);
    const fbRes = startSpiritChartingAuto(sc);
    expect(fbRes.error).toBeUndefined();
    const fbTileKey = fbRes.state.soulForging.spiritCharting.harvestingTileKey!;
    expect(tranquil.tileMap[fbTileKey]?.terrain).toBe('soul_lotus');
    const harv = tickGameState(fbRes.state, 4_000, () => 0.1).state;
    expect(harv.soulForging.spiritCharting.totalNodeHarvests).toBeGreaterThanOrEqual(1);
    expect(harv.inventory['mat_soul_lotus_petal']).toBeGreaterThanOrEqual(1);

    // Selecting Immortal Sea is blocked in Mortal Realm
    expect(selectSoulSea(createInitialState(), 'shattered_tides').soulForging.spiritCharting.activeSeaId).toBe(
      'tranquil_shallows'
    );
    expect(Object.keys(DAO_STELES).length).toBeGreaterThanOrEqual(8);

    // 4. Path 3: Will Tempering Sweet Spot (2.5x+ XP & condensed Will Crystals), Center AFK safety & Overheat reset
    let wt = createInitialState();
    wt = startWillTempering(wt);
    wt.soulForging.willTempering.pressure = 65; // inside Mortal Will Sweet Spot (50-80)
    wt = setWillTemperingStance(wt, 'center');
    const sweetTick = tickGameState(wt, 1_100, () => 0.01); // triggers condense roll!
    expect(sweetTick.state.soulForging.willTempering.totalSweetSpotTicks).toBeGreaterThanOrEqual(1);
    expect(sweetTick.state.soulForging.willTempering.xp).toBeGreaterThan(20);
    expect(sweetTick.state.inventory['mat_will_crystal']).toBeGreaterThanOrEqual(1);

    // Overheat at 100 Pressure resets gauge to 0 and clears resonance streak
    let oh = startWillTempering(createInitialState());
    oh = setWillTemperingStance(oh, 'exert');
    oh.soulForging.willTempering.pressure = 96;
    oh.soulForging.willTempering.resonanceStreak = 5;
    const ohTick = tickGameState(oh, 1_000, () => 0.5);
    expect(ohTick.state.soulForging.willTempering.pressure).toBe(0);
    expect(ohTick.state.soulForging.willTempering.resonanceStreak).toBe(0);
    expect(ohTick.state.soulForging.willTempering.totalOverheats).toBe(1);

    // Tier 3 Heaven-Defying Will unlocks in Divine Realm at Lv 22
    let divWill = adminSetWorldRealm(createInitialState(), 'divine');
    divWill.soulForging.willTempering.xp = soulSubPathXpForLevel(22);
    divWill = setWillTemperingTier(divWill, 'heaven_defying_will');
    expect(divWill.soulForging.willTempering.activeTier).toBe('heaven_defying_will');

    // 5. Total Soul Forging Level = Inner Abyss + Spirit Charting + Will Tempering & scales Mental Resistance
    const sumTest = adminSetWorldRealm(createInitialState(), 'divine');
    sumTest.soulForging.innerAbyss.xp = soulSubPathXpForLevel(10);
    sumTest.soulForging.spiritCharting.xp = soulSubPathXpForLevel(15);
    sumTest.soulForging.willTempering.xp = soulSubPathXpForLevel(20);
    expect(getTotalSoulForgingLevel(sumTest)).toBe(45);
    expect(getPlayerCombatStats(sumTest).mentalResistance).toBeGreaterThanOrEqual(90);
  });
});
