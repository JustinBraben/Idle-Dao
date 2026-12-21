import {
  BODY_TRAINING_METHODS,
  getBodyMethodEffectiveness,
  getBodyTrainingMethod,
  STARTER_BODY_MANUAL_ID,
} from '../data/bodyRefining';
import { STARTER_QI_MANUAL_ID } from '../data/qiCultivation';
import { getMonster, getZone } from '../data/combat';
import {
  computeFormationStoneCost,
  generateSlaughterTask,
  getCombatArrayAura,
} from '../data/combatAuras';
import { getConstellation } from '../data/divination';
import { BLANK_ARRAY_PLATE_ID, CONSUMABLE_PLATE_BY_AURA, getItem, ITEMS } from '../data/items';
import { DAO_PATHS, getPathStage, getPathStages, isWorldRealmUnlocked } from '../data/realms';
import { getRecipe } from '../data/recipes';
import {
  getGatheringAction,
  getPathTrainingAction,
  SKILLS,
} from '../data/skills';
import {
  generateAreaSlaughterTask,
  SLAUGHTER_MASTERS,
  toLegacySlaughterTask,
} from '../data/slaughter';
import { getQiSpell } from '../data/spells';
import {
  ActivityRareDrop,
  CombatLogEntry,
  CombatSkillId,
  DaoPathId,
  EquipableSkillId,
  GameEvent,
  GameState,
  NonCombatSkillId,
} from '../types/game';
import {
  computeHitChance,
  computeMonsterMaxHit,
  getActionModifiers,
  getActiveLoadout,
  getArrayToolSlots,
  getBodyRefiningModifiers,
  getEffectiveActiveFormations,
  getEffectiveEngravingInputs,
  getEquippedArrayToolInfo,
  getMasteryPoolCap,
  getMaxInventorySlots,
  getPlayerCombatStats,
  getSkillLevel,
  isAutoBreakthroughUnlockedForStage,
  isAutoSwitchBodyUnlockedForWorldRealm,
  resolveTargetEngravingToolId,
} from './modifiers';
import { tickPassiveSkills } from './passive';
import { buildDeathReport, rollDeathGearLoss } from './death';
import { tickSoulForging } from './soulForging';
import {
  addItemToInventory,
  attemptPathBreakthrough,
  hasIngredients,
  removeItemFromInventory,
} from './state';
import { levelFromXp, MAX_LEVEL } from './xp';
import { getUnlockedZoneIds } from './zones';

export interface TickResult {
  state: GameState;
  events: GameEvent[];
}

function randomInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function rollRareGearDrops(
  drops: ActivityRareDrop[] | undefined,
  inventory: Record<string, number>,
  itemsObtained: Record<string, number>,
  maxSlots: number,
  sourceLabel: string,
  rng: () => number,
  events: GameEvent[]
): { inventory: Record<string, number>; itemsObtained: Record<string, number> } {
  if (!drops || drops.length === 0) return { inventory, itemsObtained };
  let nextInv = inventory;
  let nextObtained = itemsObtained;

  for (const drop of drops) {
    if (rng() < drop.chance) {
      const added = addItemToInventory(nextInv, drop.itemId, 1, maxSlots);
      if (added.added) {
        nextInv = added.inventory;
        nextObtained = {
          ...nextObtained,
          [drop.itemId]: (nextObtained[drop.itemId] ?? 0) + 1,
        };
        const item = getItem(drop.itemId);
        events.push({
          id: `rare-gear-${drop.itemId}-${Date.now()}-${Math.random()}`,
          kind: 'rare_drop',
          title: `Equipment Discovered: ${item.name}!`,
          detail: `Uncovered while practicing ${sourceLabel}.`,
        });
      }
    }
  }
  return { inventory: nextInv, itemsObtained: nextObtained };
}

function awardSkillAndMasteryXp(
  state: GameState,
  skill: NonCombatSkillId,
  actionId: string,
  skillXp: number,
  actionIntervalMs: number,
  events: GameEvent[]
): GameState['skills'] {
  const prevSkill = state.skills[skill];
  const prevLevel = levelFromXp(prevSkill.xp);
  const nextXp = prevSkill.xp + skillXp;
  const nextLevel = levelFromXp(nextXp);

  if (nextLevel > prevLevel) {
    events.push({
      id: `lvl-${skill}-${nextLevel}-${Date.now()}-${Math.random()}`,
      kind: 'level_up',
      title: `${SKILLS[skill].name} reached Level ${nextLevel}!`,
    });
  }

  const prevMasteryXp = prevSkill.mastery[actionId] ?? 0;
  const prevMasteryLevel = levelFromXp(prevMasteryXp);
  const masteryGain = Math.max(
    6,
    Math.round((actionIntervalMs / 1000) * (10 + prevMasteryLevel * 1.45))
  );
  const nextMasteryXp = prevMasteryXp + masteryGain;

  const poolCap = getMasteryPoolCap(skill);
  const poolGain = Math.round(masteryGain * (prevMasteryLevel >= MAX_LEVEL ? 0.5 : 0.28));
  const nextPoolXp = Math.min(poolCap, prevSkill.masteryPoolXp + poolGain);

  return {
    ...state.skills,
    [skill]: {
      xp: nextXp,
      masteryPoolXp: nextPoolXp,
      mastery: {
        ...prevSkill.mastery,
        [actionId]: nextMasteryXp,
      },
    },
  };
}

function awardCombatSkillXp(
  skills: GameState['skills'],
  skillId: CombatSkillId,
  amount: number,
  events: GameEvent[]
): GameState['skills'] {
  if (amount <= 0) return skills;
  const prev = skills[skillId];
  const prevLevel = levelFromXp(prev.xp);
  const nextXp = prev.xp + amount;
  const nextLevel = levelFromXp(nextXp);
  if (nextLevel > prevLevel) {
    events.push({
      id: `lvl-${skillId}-${nextLevel}-${Date.now()}-${Math.random()}`,
      kind: 'level_up',
      title: `${SKILLS[skillId].name} reached Level ${nextLevel}!`,
    });
  }
  return {
    ...skills,
    [skillId]: {
      ...prev,
      xp: nextXp,
    },
  };
}

function pushCombatLog(
  log: CombatLogEntry[],
  kind: CombatLogEntry['kind'],
  text: string
): CombatLogEntry[] {
  const nextEntry: CombatLogEntry = {
    id: Date.now() + Math.floor(Math.random() * 100000),
    timestamp: Date.now(),
    kind,
    text,
  };
  const next = [nextEntry, ...log];
  return next.length > 40 ? next.slice(0, 40) : next;
}

function consumeSkillConsumableCharge(
  state: GameState,
  skill: EquipableSkillId,
  inventory: Record<string, number>
): Record<string, number> {
  const consId = state.skillEquipment[skill]?.consumable;
  if (!consId) return inventory;
  if ((inventory[consId] ?? 0) <= 0) return inventory;
  return removeItemFromInventory(inventory, consId, 1);
}

function processAutoBreakthroughForPath(
  inputState: GameState,
  path: DaoPathId,
  events: GameEvent[],
  rng: () => number
): GameState {
  let state = inputState;
  const pathStages = getPathStages(path);

  for (let guard = 0; guard < 20; guard++) {
    const pathState = state.paths[path];
    if (pathState.stageIndex >= pathStages.length - 1) break;
    const curStage = getPathStage(path, pathState.stageIndex);
    if (pathState.essence < curStage.qiRequired) break;

    // Built-in auto-advance stages (Mortal awakening + all Body Refining stages)
    if (curStage.autoBreakthrough) {
      const nextStageIndex = pathState.stageIndex + 1;
      const awakenedStage = getPathStage(path, nextStageIndex);
      if (!isWorldRealmUnlocked(state.worldRealm, awakenedStage.worldRealm)) break;

      const nextEssence = Math.max(0, pathState.essence - curStage.qiRequired);
      events.push({
        id: `auto-bt-${path}-${nextStageIndex}-${Date.now()}-${Math.random()}`,
        kind: 'breakthrough',
        title:
          path === 'body'
            ? `Body Refining Advanced: ${awakenedStage.fullTitle}!`
            : `${DAO_PATHS[path].name} Breakthrough: ${awakenedStage.fullTitle}!`,
        detail:
          path === 'body'
            ? 'Your tempered vessel naturally ascended to the next stage.'
            : 'You stepped beyond Mortal limits into cultivation.',
      });
      state = {
        ...state,
        paths: {
          ...state.paths,
          [path]: {
            ...pathState,
            stageIndex: nextStageIndex,
            essence: nextEssence,
          },
        },
        stats: {
          ...state.stats,
          totalBreakthroughs: state.stats.totalBreakthroughs + 1,
        },
      };
      continue;
    }

    // Purchased Mortal / Immortal / Divine Auto-Breakthrough Arrays (toggleable per path)
    if (!state.autoBreakthroughEnabled?.[path]) break;
    if (!isAutoBreakthroughUnlockedForStage(state, curStage)) break;

    const nextStage = getPathStage(path, pathState.stageIndex + 1);
    if (!isWorldRealmUnlocked(state.worldRealm, nextStage.worldRealm)) break;

    const loadout = state.breakthroughLoadouts?.[path] ?? [];
    const res = attemptPathBreakthrough(state, path, loadout, rng);
    state = res.state;
    if (res.events.length > 0) events.push(...res.events);
    if (!res.succeeded) break;
  }

  return state;
}

export function tickGameState(
  inputState: GameState,
  deltaMs: number,
  rng: () => number = Math.random
): TickResult {
  if (deltaMs <= 0) return { state: inputState, events: [] };

  const events: GameEvent[] = [];
  let state: GameState = {
    ...inputState,
    stats: {
      ...inputState.stats,
      playTimeSeconds: inputState.stats.playTimeSeconds + deltaMs / 1000,
    },
  };

  // Always run Passive Spirit Farming & Beast Taming alongside active gameplay!
  state = tickPassiveSkills(state, deltaMs, rng);

  // Trigger purchased Auto-Breakthrough Arrays (or built-in Mortal awakening / Body natural advancement)
  for (const p of ['cultivation', 'body'] as DaoPathId[]) {
    state = processAutoBreakthroughForPath(state, p, events, rng);
  }

  // Passive Qi regen & Qi Barrier regen out of combat (Health never passively regenerates; only spells or eating heal)
  if (state.activeAction.type !== 'combat') {
    const combatStats = getPlayerCombatStats(state);
    let curQi = Math.min(combatStats.maxQi, state.currentQi ?? combatStats.maxQi);
    let curBarrier = Math.min(combatStats.maxQiBarrier, state.currentQiBarrier ?? 0);
    let shatterCd = Math.max(0, (state.qiBarrierShatterCooldownMs ?? 0) - deltaMs);
    let rebuilding = Boolean(state.qiBarrierRebuilding);

    if (curQi < combatStats.maxQi) {
      const qiRegen = combatStats.qiRegenPerSec * 2.5 * (deltaMs / 1000);
      curQi = Math.min(combatStats.maxQi, curQi + Math.max(0.3, qiRegen));
    }

    if (!combatStats.qiBarrierActive) {
      curBarrier = 0;
      rebuilding = false;
    } else if (shatterCd <= 0 && curBarrier < combatStats.maxQiBarrier && curQi >= 0.5) {
      const qiPerBarrier = rebuilding ? 0.85 : 0.35;
      const ratePerSec = rebuilding
        ? combatStats.qiBarrierRebuildRegenPerSec * 1.25
        : combatStats.qiBarrierRegenPerSec * 1.5;
      const desired = Math.min(
        combatStats.maxQiBarrier - curBarrier,
        ratePerSec * (deltaMs / 1000)
      );
      const affordable = Math.min(desired, curQi / qiPerBarrier);
      if (affordable > 0) {
        curBarrier = Math.min(combatStats.maxQiBarrier, curBarrier + affordable);
        curQi = Math.max(0, curQi - affordable * qiPerBarrier);
      }
      if (rebuilding && curBarrier >= combatStats.maxQiBarrier) {
        rebuilding = false;
      }
    }

    if (
      curQi !== state.currentQi ||
      curBarrier !== state.currentQiBarrier ||
      shatterCd !== state.qiBarrierShatterCooldownMs ||
      rebuilding !== state.qiBarrierRebuilding
    ) {
      state = {
        ...state,
        currentQi: curQi,
        currentQiBarrier: curBarrier,
        qiBarrierShatterCooldownMs: shatterCd,
        qiBarrierRebuilding: rebuilding,
      };
    }
  }

  const active = state.activeAction;
  if (active.type === 'idle') {
    return { state, events };
  }

  // === BODY REFINING (Multi-Step Resource Tempering + Repeated End Cycles, Zero Bottlenecks!) ===
  if (active.type === 'bodyCultivation') {
    let method = getBodyTrainingMethod(active.actionId);
    if (!method) return { state: { ...state, activeAction: { type: 'idle' } }, events };

    let elapsed = active.elapsedMs + deltaMs;
    let stepIndex = active.stepIndex ?? 0;
    let cycleIndex = active.cycleIndex ?? 0;
    let batchPaid = Boolean(active.batchPaid);
    let stopped = false;
    let guard = 0;

    while (guard < 120) {
      guard++;
      const mods = getBodyRefiningModifiers(state, method);
      if (mods.effectiveness <= 0) {
        // Attempt Auto-Switch to the next eligible Body Training Method if enabled & unlocked!
        if (state.autoSwitchBodyMethod) {
          const bodyLevel = getSkillLevel(state, 'bodyCultivation');
          const curIdx = BODY_TRAINING_METHODS.findIndex((m) => m.id === method!.id);
          const eligibleNext = BODY_TRAINING_METHODS.slice(curIdx + 1).filter(
            (cand) =>
              isWorldRealmUnlocked(state.worldRealm, cand.worldRealm) &&
              isAutoSwitchBodyUnlockedForWorldRealm(state, cand.worldRealm) &&
              bodyLevel >= cand.levelReq &&
              getBodyMethodEffectiveness(cand, bodyLevel) > 0
          );
          const affordableNext = eligibleNext.find((cand) =>
            hasIngredients(state.inventory, cand.inputs)
          );
          if (affordableNext) {
            const prevName = method.name;
            method = affordableNext;
            batchPaid = false;
            stepIndex = 0;
            cycleIndex = 0;
            elapsed = 0;
            events.push({
              id: `body-autoswitch-${method.id}-${Date.now()}-${Math.random()}`,
              kind: 'info',
              title: `Auto-Switched: ${method.name}`,
              detail: `${prevName} reached 0% effectiveness; continuing with ${method.name}.`,
            });
            continue;
          }
          if (eligibleNext.length > 0) {
            stopped = true;
            events.push({
              id: `body-autoswitch-nomats-${Date.now()}-${Math.random()}`,
              kind: 'warning',
              title: `${method.name} Exhausted`,
              detail: `Auto-Switch paused: insufficient materials for ${eligibleNext[0].name}.`,
            });
            break;
          }
        }

        stopped = true;
        events.push({
          id: `body-exhausted-${Date.now()}-${Math.random()}`,
          kind: 'info',
          title: `${method.name} Exhausted`,
          detail: 'This method no longer tempers your vessel. Switch to a higher Training Method!',
        });
        break;
      }

      // Pay batch resources at the start of every multi-step batch
      if (!batchPaid) {
        if (!hasIngredients(state.inventory, method.inputs)) {
          stopped = true;
          events.push({
            id: `body-no-mats-${Date.now()}-${Math.random()}`,
            kind: 'warning',
            title: 'Out of Body Refining Materials',
            detail: `Stopped ${method.name} - gather or craft more resources.`,
          });
          break;
        }
        const preserved = rng() < mods.preservationChance;
        let nextInv = state.inventory;
        if (!preserved) {
          for (const ing of method.inputs) {
            nextInv = removeItemFromInventory(nextInv, ing.itemId, ing.qty);
          }
        }
        state = {
          ...state,
          inventory: nextInv,
          stats: preserved
            ? {
                ...state.stats,
                preservedBySkill: {
                  ...state.stats.preservedBySkill,
                  bodyCultivation: (state.stats.preservedBySkill.bodyCultivation ?? 0) + 1,
                },
              }
            : state.stats,
        };
        batchPaid = true;
        stepIndex = 0;
        cycleIndex = 0;
      }

      // Preparation / Tempering Steps (0 .. method.steps.length - 1)
      if (stepIndex < method.steps.length) {
        const stepDur = mods.stepDurationsMs[stepIndex];
        if (elapsed < stepDur) break;
        elapsed -= stepDur;
        stepIndex++;
        continue;
      }

      // Final Repeating Cycle Step (fires totalCycles times, awarding Body XP & Blood Essence each cycle!)
      const cycleDur = mods.cycleDurationMs;
      if (elapsed < cycleDur) break;
      elapsed -= cycleDur;

      const xpGain = mods.xpPerCycle;
      const essenceGain = mods.essencePerCycle;
      const invAfterCons = consumeSkillConsumableCharge(state, 'bodyCultivation', state.inventory);
      const prevBody = state.paths.body;

      state = {
        ...state,
        paths: {
          ...state.paths,
          body: {
            ...prevBody,
            essence: prevBody.essence + essenceGain,
          },
        },
        inventory: invAfterCons,
        skills: awardSkillAndMasteryXp(
          state,
          'bodyCultivation',
          method.id,
          xpGain,
          cycleDur,
          events
        ),
        stats: {
          ...state.stats,
          totalActionsCompleted: state.stats.totalActionsCompleted + 1,
          skillActionTotals: {
            ...state.stats.skillActionTotals,
            bodyCultivation: (state.stats.skillActionTotals.bodyCultivation ?? 0) + 1,
          },
          actionCompletions: {
            ...state.stats.actionCompletions,
            [method.id]: (state.stats.actionCompletions[method.id] ?? 0) + 1,
          },
        },
      };

      // Naturally advance Body Refining stages without bottlenecks!
      state = processAutoBreakthroughForPath(state, 'body', events, rng);

      cycleIndex++;
      if (cycleIndex >= mods.totalCycles) {
        batchPaid = false;
        stepIndex = 0;
        cycleIndex = 0;
      }
    }

    return {
      state: {
        ...state,
        activeAction: stopped
          ? { type: 'idle' }
          : {
              type: 'bodyCultivation',
              actionId: method.id,
              elapsedMs: elapsed,
              stepIndex,
              cycleIndex,
              batchPaid,
            },
      },
      events,
    };
  }

  // === SOUL FORGING (3-Path System: Inner Abyss / Spirit Charting / Will Tempering) ===
  if (active.type === 'soulCultivation') {
    state = tickSoulForging(state, deltaMs, events, rng);
    return { state, events };
  }

  // === QI CULTIVATION PATH TRAINING ===
  if (active.type === 'qiCultivation') {
    const skill = active.type;
    const def = getPathTrainingAction(active.actionId);
    if (!def) return { state: { ...state, activeAction: { type: 'idle' } }, events };

    let elapsed = active.elapsedMs + deltaMs;
    let completions = 0;

    while (completions < 50) {
      const mods = getActionModifiers(state, skill, def.id, def.baseIntervalMs);
      if (elapsed < mods.intervalMs) break;
      elapsed -= mods.intervalMs;
      completions++;

      const essenceGain = Math.max(1, Math.round(def.baseEssence * mods.meditationQiMultiplier));
      const xpGain = Math.round(def.xp * mods.xpMultiplier);

      // Cultivation paths award Essence and Path Skill XP only (no item or gear drops).
      const invAfterCons = consumeSkillConsumableCharge(state, skill, state.inventory);
      const targetPath = def.path;
      const prevPath = state.paths[targetPath];

      state = {
        ...state,
        paths: {
          ...state.paths,
          [targetPath]: {
            ...prevPath,
            essence: prevPath.essence + essenceGain,
          },
        },
        inventory: invAfterCons,
        skills: awardSkillAndMasteryXp(state, skill, def.id, xpGain, mods.intervalMs, events),
        stats: {
          ...state.stats,
          totalActionsCompleted: state.stats.totalActionsCompleted + 1,
          skillActionTotals: {
            ...state.stats.skillActionTotals,
            [skill]: (state.stats.skillActionTotals[skill] ?? 0) + 1,
          },
          actionCompletions: {
            ...state.stats.actionCompletions,
            [def.id]: (state.stats.actionCompletions[def.id] ?? 0) + 1,
          },
        },
      };

      // Immediately resolve Mortal awakening or purchased Auto-Breakthrough Array if threshold is met
      state = processAutoBreakthroughForPath(state, targetPath, events, rng);
    }

    return {
      state: {
        ...state,
        activeAction: { type: skill, actionId: active.actionId, elapsedMs: elapsed },
      },
      events,
    };
  }

  // === GATHERING: HERBALISM, SPIRIT FISHING, SPIRIT MINING ===
  if (
    active.type === 'herbalism' ||
    active.type === 'fishing' ||
    active.type === 'mining'
  ) {
    const skill = active.type;
    const def = getGatheringAction(skill, active.actionId);
    if (!def) return { state: { ...state, activeAction: { type: 'idle' } }, events };

    let elapsed = active.elapsedMs + deltaMs;
    let completions = 0;
    let stopped = false;

    while (completions < 50) {
      const mods = getActionModifiers(state, skill, def.id, def.baseIntervalMs);
      if (elapsed < mods.intervalMs) break;
      elapsed -= mods.intervalMs;
      completions++;

      const maxSlots = getMaxInventorySlots(state);
      const qty = rng() < mods.doubleYieldChance ? 2 : 1;
      const addRes = addItemToInventory(state.inventory, def.itemId, qty, maxSlots);

      if (!addRes.added) {
        stopped = true;
        events.push({
          id: `inv-full-${Date.now()}`,
          kind: 'warning',
          title: 'Spatial Ring Full',
          detail: `Stopped ${SKILLS[skill].name}. Sell items or expand your Spatial Ring.`,
        });
        break;
      }

      let nextInv = addRes.inventory;
      const nextObtained = {
        ...state.stats.itemsObtained,
        [def.itemId]: (state.stats.itemsObtained[def.itemId] ?? 0) + qty,
      };

      // Bonus Spirit Seed drops while Herb Gathering!
      if (def.seedDrop && rng() < def.seedDrop.chance) {
        const seedRes = addItemToInventory(nextInv, def.seedDrop.itemId, 1, maxSlots);
        if (seedRes.added) {
          nextInv = seedRes.inventory;
          nextObtained[def.seedDrop.itemId] = (nextObtained[def.seedDrop.itemId] ?? 0) + 1;
        }
      }

      let nextStones = state.spiritStones;
      let stonesEarned = 0;
      if (def.spiritStoneChance) {
        const bonusChance = mods.poolPct >= 95 ? 0.12 : 0;
        if (rng() < def.spiritStoneChance.chance + bonusChance) {
          stonesEarned = randomInt(def.spiritStoneChance.min, def.spiritStoneChance.max, rng);
          nextStones += stonesEarned;
        }
      }

      const rareRes = rollRareGearDrops(
        def.rareGearDrops,
        nextInv,
        nextObtained,
        maxSlots,
        SKILLS[skill].name,
        rng,
        events
      );

      const xpGain = Math.round(def.xp * mods.xpMultiplier);
      const invAfterCons = consumeSkillConsumableCharge(state, skill, rareRes.inventory);

      state = {
        ...state,
        spiritStones: nextStones,
        inventory: invAfterCons,
        skills: awardSkillAndMasteryXp(state, skill, def.id, xpGain, mods.intervalMs, events),
        stats: {
          ...state.stats,
          totalSpiritStonesEarned: state.stats.totalSpiritStonesEarned + stonesEarned,
          totalActionsCompleted: state.stats.totalActionsCompleted + 1,
          skillActionTotals: {
            ...state.stats.skillActionTotals,
            [skill]: (state.stats.skillActionTotals[skill] ?? 0) + 1,
          },
          doubledBySkill:
            qty > 1
              ? {
                  ...state.stats.doubledBySkill,
                  [skill]: (state.stats.doubledBySkill[skill] ?? 0) + 1,
                }
              : state.stats.doubledBySkill,
          actionCompletions: {
            ...state.stats.actionCompletions,
            [def.id]: (state.stats.actionCompletions[def.id] ?? 0) + 1,
          },
          itemsObtained: rareRes.itemsObtained,
        },
      };
    }

    return {
      state: {
        ...state,
        activeAction: stopped
          ? { type: 'idle' }
          : { type: skill, actionId: active.actionId, elapsedMs: elapsed },
      },
      events,
    };
  }

  // === DIVINATION (STAR CHARTS & STARLIGHT MOTES) ===
  if (active.type === 'divination') {
    const c = getConstellation(active.constellationId);
    if (!c) return { state: { ...state, activeAction: { type: 'idle' } }, events };

    let elapsed = active.elapsedMs + deltaMs;
    let completions = 0;

    while (completions < 50) {
      const mods = getActionModifiers(state, 'divination', c.id, c.baseIntervalMs);
      if (elapsed < mods.intervalMs) break;
      elapsed -= mods.intervalMs;
      completions++;

      const moteMult = rng() < mods.doubleYieldChance ? 2 : 1;
      const motesGained = c.moteYield * moteMult;
      const xpGain = Math.round(c.xp * mods.xpMultiplier);
      const rareRes = rollRareGearDrops(
        c.rareGearDrops,
        state.inventory,
        state.stats.itemsObtained,
        getMaxInventorySlots(state),
        c.name,
        rng,
        events
      );

      const invAfterCons = consumeSkillConsumableCharge(state, 'divination', rareRes.inventory);

      state = {
        ...state,
        starlightMotes: state.starlightMotes + motesGained,
        inventory: invAfterCons,
        skills: awardSkillAndMasteryXp(
          state,
          'divination',
          c.id,
          xpGain,
          mods.intervalMs,
          events
        ),
        stats: {
          ...state.stats,
          totalActionsCompleted: state.stats.totalActionsCompleted + 1,
          actionCompletions: {
            ...state.stats.actionCompletions,
            [c.id]: (state.stats.actionCompletions[c.id] ?? 0) + 1,
          },
          itemsObtained: rareRes.itemsObtained,
        },
      };
    }

    return {
      state: {
        ...state,
        activeAction: {
          type: 'divination',
          constellationId: active.constellationId,
          elapsedMs: elapsed,
        },
      },
      events,
    };
  }

  // === ARTISAN SKILLS: COOKING, FORGING, ALCHEMY, INSCRIPTION, ARRAYS, PUPPETRY ===
  if (
    active.type === 'cooking' ||
    active.type === 'forging' ||
    active.type === 'alchemy' ||
    active.type === 'inscription' ||
    active.type === 'arrays' ||
    active.type === 'puppetry'
  ) {
    const skill = active.type;
    const recipe = getRecipe(active.recipeId);
    if (!recipe) return { state: { ...state, activeAction: { type: 'idle' } }, events };

    let elapsed = active.elapsedMs + deltaMs;
    let completions = 0;
    let stopped = false;

    while (completions < 50) {
      const effectiveInputs = getEffectiveEngravingInputs(state, recipe);
      if (!hasIngredients(state.inventory, effectiveInputs)) {
        stopped = true;
        events.push({
          id: `no-mat-${Date.now()}`,
          kind: 'warning',
          title: 'Materials Depleted',
          detail: `Finished crafting ${recipe.name}.`,
        });
        break;
      }

      const mods = getActionModifiers(state, skill, recipe.id, recipe.baseIntervalMs);
      if (elapsed < mods.intervalMs) break;
      elapsed -= mods.intervalMs;
      completions++;

      const preserved = rng() < mods.preservationChance;
      let nextInv = state.inventory;
      if (!preserved) {
        for (const ing of effectiveInputs) {
          nextInv = removeItemFromInventory(nextInv, ing.itemId, ing.qty);
        }
      }

      const maxSlots = getMaxInventorySlots(state);
      const doubleProc = rng() < mods.doubleYieldChance;
      const outQty = recipe.outputQty * (doubleProc ? 2 : 1);

      let postCraftInv = nextInv;
      let nextObtainedBase = state.stats.itemsObtained;
      let nextArrayToolEngravings = state.arrayToolEngravings ?? {};

      if (recipe.engravesFormationId) {
        const targetToolId = resolveTargetEngravingToolId(state);
        if (targetToolId === BLANK_ARRAY_PLATE_ID) {
          const plateItemId = CONSUMABLE_PLATE_BY_AURA[recipe.engravesFormationId];
          if (!plateItemId || !ITEMS[plateItemId]) {
            stopped = true;
            break;
          }
          const addRes = addItemToInventory(nextInv, plateItemId, outQty, maxSlots);
          if (!addRes.added) {
            stopped = true;
            events.push({
              id: `inv-full-craft-${Date.now()}`,
              kind: 'warning',
              title: 'Spatial Ring Full',
              detail: `Cannot store ${ITEMS[plateItemId].name}.`,
            });
            break;
          }
          postCraftInv = addRes.inventory;
          nextObtainedBase = {
            ...state.stats.itemsObtained,
            [plateItemId]: (state.stats.itemsObtained[plateItemId] ?? 0) + outQty,
          };
        } else {
          const curSlots = getArrayToolSlots(state, targetToolId);
          let idx = curSlots.findIndex((s) => s?.auraId === recipe.engravesFormationId);
          if (idx === -1) {
            idx = curSlots.findIndex((s) => s === null);
          }
          if (idx === -1) {
            stopped = true;
            events.push({
              id: `tool-slots-full-${Date.now()}`,
              kind: 'warning',
              title: 'Array Tool Slots Full',
              detail: `Swap out a slotted Formation on ${ITEMS[targetToolId].name} to engrave a new one.`,
            });
            break;
          }
          const nextSlots = [...curSlots];
          const prevSlot = nextSlots[idx];
          nextSlots[idx] = {
            auraId: recipe.engravesFormationId,
            uses: (prevSlot?.uses ?? 0) + outQty,
          };
          nextArrayToolEngravings = {
            ...nextArrayToolEngravings,
            [targetToolId]: nextSlots,
          };
        }
      } else {
        const addRes = addItemToInventory(nextInv, recipe.outputItemId, outQty, maxSlots);

        if (!addRes.added) {
          stopped = true;
          events.push({
            id: `inv-full-craft-${Date.now()}`,
            kind: 'warning',
            title: 'Spatial Ring Full',
            detail: `Cannot store ${recipe.name}.`,
          });
          break;
        }
        postCraftInv = addRes.inventory;
        nextObtainedBase = {
          ...state.stats.itemsObtained,
          [recipe.outputItemId]: (state.stats.itemsObtained[recipe.outputItemId] ?? 0) + outQty,
        };
      }

      const rareRes = rollRareGearDrops(
        recipe.rareGearDrops,
        postCraftInv,
        nextObtainedBase,
        maxSlots,
        SKILLS[skill].name,
        rng,
        events
      );

      const xpGain = Math.round(recipe.xp * mods.xpMultiplier);
      const invAfterCons = consumeSkillConsumableCharge(state, skill, rareRes.inventory);

      state = {
        ...state,
        inventory: invAfterCons,
        arrayToolEngravings: nextArrayToolEngravings,
        skills: awardSkillAndMasteryXp(state, skill, recipe.id, xpGain, mods.intervalMs, events),
        stats: {
          ...state.stats,
          totalActionsCompleted: state.stats.totalActionsCompleted + 1,
          skillActionTotals: {
            ...state.stats.skillActionTotals,
            [skill]: (state.stats.skillActionTotals[skill] ?? 0) + 1,
          },
          preservedBySkill: preserved
            ? {
                ...state.stats.preservedBySkill,
                [skill]: (state.stats.preservedBySkill[skill] ?? 0) + 1,
              }
            : state.stats.preservedBySkill,
          doubledBySkill: doubleProc
            ? {
                ...state.stats.doubledBySkill,
                [skill]: (state.stats.doubledBySkill[skill] ?? 0) + 1,
              }
            : state.stats.doubledBySkill,
          totalPillsRefined:
            state.stats.totalPillsRefined + (skill === 'alchemy' ? outQty : 0),
          totalArtifactsForged:
            state.stats.totalArtifactsForged + (skill === 'forging' ? outQty : 0),
          actionCompletions: {
            ...state.stats.actionCompletions,
            [recipe.id]: (state.stats.actionCompletions[recipe.id] ?? 0) + 1,
          },
          itemsObtained: rareRes.itemsObtained,
        },
      };

      if (!hasIngredients(state.inventory, recipe.inputs)) {
        stopped = true;
        events.push({
          id: `no-mat-post-${Date.now()}`,
          kind: 'info',
          title: `${SKILLS[skill].name} Complete`,
          detail: `All materials for ${recipe.name} have been crafted.`,
        });
        break;
      }
    }

    return {
      state: {
        ...state,
        activeAction: stopped
          ? { type: 'idle' }
          : { type: skill, recipeId: active.recipeId, elapsedMs: elapsed },
      },
      events,
    };
  }

  // === COMBAT (8 Melvor-Mapped Combat Skills XP Loop!) ===
  if (active.type === 'combat') {
    if (active.combat.paused) {
      return { state, events };
    }
    const monster = getMonster(active.combat.monsterId);
    if (!monster) return { state: { ...state, activeAction: { type: 'idle' } }, events };

    const combatStats = getPlayerCombatStats(state);
    const activeLoadout = getActiveLoadout(state);
    let combat = { ...active.combat };
    let currentHp = Math.min(combatStats.maxHp, state.currentHp);
    let currentQi = Math.min(
      combatStats.maxQi,
      (state.currentQi ?? combatStats.maxQi) + combatStats.qiRegenPerSec * (deltaMs / 1000)
    );
    let currentQiBarrier = Math.min(combatStats.maxQiBarrier, state.currentQiBarrier ?? 0);
    let qiBarrierShatterCooldownMs = Math.max(0, (state.qiBarrierShatterCooldownMs ?? 0) - deltaMs);
    let qiBarrierRebuilding = Boolean(state.qiBarrierRebuilding);

    // Regenerate Qi Barrier when enabled & not shattered (slow steady regen; much faster rebuild surge after shatter at higher Qi cost)
    if (!combatStats.qiBarrierActive) {
      currentQiBarrier = 0;
      qiBarrierRebuilding = false;
    } else if (
      qiBarrierShatterCooldownMs <= 0 &&
      currentQiBarrier < combatStats.maxQiBarrier &&
      currentQi >= 0.5
    ) {
      const qiPerBarrier = qiBarrierRebuilding ? 0.85 : 0.35;
      const ratePerSec = qiBarrierRebuilding
        ? combatStats.qiBarrierRebuildRegenPerSec
        : combatStats.qiBarrierRegenPerSec;
      const desiredGain = Math.min(
        combatStats.maxQiBarrier - currentQiBarrier,
        ratePerSec * (deltaMs / 1000)
      );
      const affordableGain = Math.min(desiredGain, currentQi / qiPerBarrier);
      if (affordableGain > 0) {
        currentQiBarrier = Math.min(combatStats.maxQiBarrier, currentQiBarrier + affordableGain);
        currentQi = Math.max(0, currentQi - affordableGain * qiPerBarrier);
      }
      if (qiBarrierRebuilding && currentQiBarrier >= combatStats.maxQiBarrier) {
        qiBarrierRebuilding = false;
      }
    }
    let inventory = state.inventory;
    let unlockedBodyManuals = [...(state.unlockedBodyManuals ?? [STARTER_BODY_MANUAL_ID])];
    let unlockedQiManuals = [...(state.unlockedQiManuals ?? [STARTER_QI_MANUAL_ID])];
    let spiritStones = state.spiritStones;
    let activeArrayAuras = getEffectiveActiveFormations(state);
    let arrayToolEngravings = { ...(state.arrayToolEngravings ?? {}) };
    let loadouts = state.loadouts;
    const equippedToolInfo = getEquippedArrayToolInfo(state);
    let slaughterTokens = state.slaughterTokens ?? 0;
    let slaughterTasksByMaster = { ...state.slaughterTasksByMaster };
    let slaughterTask = state.slaughterTask ? { ...state.slaughterTask } : null;
    const paths = {
      cultivation: { ...state.paths.cultivation },
      body: { ...state.paths.body },
      soul: { ...state.paths.soul },
    };
    let skills = state.skills;
    let stats = {
      ...state.stats,
      monsterKills: { ...state.stats.monsterKills },
      itemsObtained: { ...state.stats.itemsObtained },
    };

    if (combat.respawnRemainingMs > 0) {
      combat.respawnRemainingMs = Math.max(0, combat.respawnRemainingMs - deltaMs);
      if (combat.respawnRemainingMs === 0) {
        combat.enemyHp = monster.maxHp;
        combat.enemyMaxHp = monster.maxHp;
        combat.playerAttackElapsedMs = 0;
        combat.enemyAttackElapsedMs = 0;
      }
      return {
        state: {
          ...state,
          currentHp,
          currentQi,
          currentQiBarrier,
          qiBarrierShatterCooldownMs,
          qiBarrierRebuilding,
          activeAction: { type: 'combat', combat },
        },
        events,
      };
    }

    combat.playerAttackElapsedMs += deltaMs;
    combat.enemyAttackElapsedMs += deltaMs;

    while (combat.playerAttackElapsedMs >= combatStats.attackIntervalMs && combat.enemyHp > 0) {
      combat.playerAttackElapsedMs -= combatStats.attackIntervalMs;

      // 1) Active Formations: Require an equipped Array Tool, drain Spirit Stones (with non-linear multi-formation
      //    Resonance Strain: 1.0x / 1.5x / 2.25x), consume 1 Consumable Plate or 1 engraved use (respecting
      //    Formation Use Preservation %), and grant Formations XP!
      if (activeArrayAuras.length > 0 && equippedToolInfo.tool) {
        const stoneCost = computeFormationStoneCost(
          activeArrayAuras,
          combatStats.auraCostReductionPct
        );
        if (spiritStones < stoneCost.finalCost) {
          activeArrayAuras = [];
          combat.combatLog = pushCombatLog(
            combat.combatLog,
            'system',
            `Spirit Stones depleted (needed ${stoneCost.finalCost}/cast) - Combat Formations deactivated.`
          );
        } else {
          spiritStones -= stoneCost.finalCost;
          let totalArrayXp = 0;
          const stillActive: string[] = [];

          for (const auraId of activeArrayAuras) {
            const aura = getCombatArrayAura(auraId);
            if (!aura) continue;

            if (equippedToolInfo.isConsumablePlate) {
              const plateId = equippedToolInfo.tool.id;
              const plateCount = inventory[plateId] ?? 0;
              if (plateCount <= 0) continue;

              totalArrayXp += aura.xpPerDrain;
              const preserved =
                combatStats.formationPreservationPct > 0 &&
                rng() * 100 < combatStats.formationPreservationPct;
              if (!preserved) {
                inventory = removeItemFromInventory(inventory, plateId, 1);
              }
              if ((inventory[plateId] ?? 0) > 0) {
                stillActive.push(auraId);
              } else {
                loadouts = loadouts.map((l, idx) =>
                  idx === state.activeLoadoutIndex
                    ? { ...l, equipped: { ...l.equipped, arrayPlate: null } }
                    : l
                );
                combat.combatLog = pushCombatLog(
                  combat.combatLog,
                  'system',
                  `${equippedToolInfo.tool.name} shattered after its final cast!`
                );
              }
            } else {
              const toolId = equippedToolInfo.tool.id;
              const curSlots = getArrayToolSlots(
                { ...state, arrayToolEngravings },
                toolId
              );
              const slotIdx = curSlots.findIndex((s) => s?.auraId === auraId);
              if (slotIdx === -1 || !curSlots[slotIdx] || curSlots[slotIdx]!.uses <= 0) {
                continue;
              }
              const uses = curSlots[slotIdx]!.uses;

              totalArrayXp += aura.xpPerDrain;
              const preserved =
                combatStats.formationPreservationPct > 0 &&
                rng() * 100 < combatStats.formationPreservationPct;
              const nextUses = preserved ? uses : Math.max(0, uses - 1);
              const nextSlots = [...curSlots];
              nextSlots[slotIdx] = nextUses > 0 ? { auraId, uses: nextUses } : null;
              arrayToolEngravings = { ...arrayToolEngravings, [toolId]: nextSlots };

              if (nextUses > 0) {
                stillActive.push(auraId);
              } else {
                combat.combatLog = pushCombatLog(
                  combat.combatLog,
                  'system',
                  `${aura.name} exhausted its engraved uses on ${equippedToolInfo.tool.name}.`
                );
              }
            }
          }

          if (totalArrayXp > 0) {
            const xpWithUtil = Math.round(totalArrayXp * (1 + combatStats.combatXpBonusPct / 100));
            skills = awardCombatSkillXp(skills, 'combatArrays', xpWithUtil, events);
          }
          activeArrayAuras = stillActive;
        }
      }

      // 2) Invocation Style consumes 1 Invocation Slip from Talisman Pouch (with Mastery Preservation Chance!)
      let consumedTalisman = false;
      let preservedTalisman = false;
      if (combatStats.weaponStyle === 'talisman' && combatStats.talismanAmmoId) {
        if ((inventory[combatStats.talismanAmmoId] ?? 0) > 0) {
          if (
            combatStats.talismanPreservationPct > 0 &&
            rng() * 100 < combatStats.talismanPreservationPct
          ) {
            preservedTalisman = true;
            stats.talismansPreserved = (stats.talismansPreserved ?? 0) + 1;
          } else {
            inventory = removeItemFromInventory(inventory, combatStats.talismanAmmoId, 1);
          }
          consumedTalisman = true;
        }
      }

      // 2b) Active Qi Spell (spends Qi from resource bar, plus HP % on Forbidden spells)
      const selectedSpell = getQiSpell(state.activeSpellId);
      const qiArtsLevel = levelFromXp(skills.qiArts.xp);
      let castSpell = null;
      if (
        selectedSpell &&
        qiArtsLevel >= selectedSpell.levelReq &&
        currentQi >= selectedSpell.qiCost
      ) {
        currentQi = Math.max(0, currentQi - selectedSpell.qiCost);
        if (selectedSpell.hpCostPct && selectedSpell.hpCostPct > 0 && currentHp > 1) {
          const hpBurn = Math.max(1, Math.floor(currentHp * (selectedSpell.hpCostPct / 100)));
          currentHp = Math.max(1, currentHp - hpBurn);
        }
        castSpell = selectedSpell;
        stats.spellsCast = (stats.spellsCast ?? 0) + 1;
      }

      const effMonsterDef = castSpell?.armorPiercePct
        ? Math.max(0, Math.round(monster.defense * (1 - castSpell.armorPiercePct / 100)))
        : monster.defense;
      const spellAccAttack = castSpell
        ? Math.round(combatStats.attack * (1 + combatStats.spellAccuracyBonusPct / 100))
        : combatStats.attack;
      const hitChance = castSpell?.guaranteedHit
        ? 1
        : computeHitChance(spellAccAttack, effMonsterDef);
      if (rng() <= hitChance) {
        let dmg = randomInt(combatStats.minHit, combatStats.maxHit, rng);
        if (castSpell) {
          const spellQiMult =
            combatStats.weaponStyle === 'qi' ? 1 : 1 + combatStats.qiMightPct / 100;
          dmg = Math.round((dmg + castSpell.bonusDamage) * castSpell.damageMult * spellQiMult);
        }
        // Slaughter Path bonus damage against your active bounty target!
        if (slaughterTask && slaughterTask.monsterId === monster.id) {
          dmg = Math.round(dmg * 1.1);
        }
        // Invocation burst bonus when firing a talisman slip + Chain Invocation Mastery proc!
        let chainedStrike = false;
        if (consumedTalisman) {
          dmg = Math.round(dmg * 1.12);
          if (
            combatStats.chainInvocationPct > 0 &&
            rng() * 100 < combatStats.chainInvocationPct
          ) {
            chainedStrike = true;
            dmg = Math.round(dmg * 1.65);
            stats.chainInvocations = (stats.chainInvocations ?? 0) + 1;
          }
        }
        const totalCrit = Math.min(95, combatStats.critChance + (castSpell?.critBonusPct ?? 0));
        const isCrit = rng() * 100 < totalCrit;
        if (isCrit) {
          dmg = Math.round(dmg * (combatStats.critDamagePct / 100));
          stats.critsLanded = (stats.critsLanded ?? 0) + 1;
        }
        const puppetDmg = combatStats.puppetBonusDamage;
        const totalStrike = dmg + puppetDmg;

        const dealt = Math.min(combat.enemyHp, totalStrike);
        combat.enemyHp = Math.max(0, combat.enemyHp - dealt);
        combat.totalDamageDealt += totalStrike;

        let lifestealHeal = 0;
        if (castSpell?.lifestealPct && dealt > 0) {
          lifestealHeal = Math.max(1, Math.round(dealt * (castSpell.lifestealPct / 100)));
          currentHp = Math.min(combatStats.maxHp, currentHp + lifestealHeal);
        }

        const strikeText = totalStrike.toLocaleString();
        const puppetNote = puppetDmg > 0 ? ` (+${puppetDmg.toLocaleString()} Companion)` : '';
        const healNote = lifestealHeal > 0 ? ` (+${lifestealHeal.toLocaleString()} HP)` : '';
        const chainNote = chainedStrike ? ' [Chain Invocation!]' : '';
        const presNote = preservedTalisman ? ' [Talisman Preserved]' : '';
        combat.combatLog = pushCombatLog(
          combat.combatLog,
          'player_hit',
          castSpell
            ? `${isCrit ? 'Crit ' : ''}${castSpell.name} (-${castSpell.qiCost} Qi) dealt ${strikeText} damage${puppetNote}${healNote}!`
            : isCrit
              ? `Critical Strike! Dealt ${strikeText} damage${chainNote}${presNote}${puppetNote} to ${monster.name}.`
              : `Struck ${monster.name} for ${strikeText} damage${chainNote}${presNote}${puppetNote}.`
        );

        // 3) REWORKED COMBAT SKILL XP LOOP:
        //    - Vitality trains strictly on taking damage (enemy hits), NOT on player attacks!
        //    - Physical: Aggressive = 100% Might | Defensive = 50% Might / 50% Fortitude | Bulwark = 100% Fortitude
        //    - Qi Arts: 100% Qi Arts (+ bonus Qi Arts XP when casting Qi Spells)
        //    - Invocation: 100% Invocation
        const combatXpMult = 1 + combatStats.combatXpBonusPct / 100;
        const attackXp = Math.max(2, Math.round(dealt * 0.85 * combatXpMult));
        if (combatStats.weaponStyle === 'physical') {
          if (combatStats.effectiveStance === 'bulwark') {
            skills = awardCombatSkillXp(skills, 'fortitude', attackXp, events);
          } else if (combatStats.effectiveStance === 'defensive') {
            const half = Math.max(1, Math.round(attackXp * 0.5));
            skills = awardCombatSkillXp(skills, 'might', half, events);
            skills = awardCombatSkillXp(skills, 'fortitude', half, events);
          } else {
            skills = awardCombatSkillXp(skills, 'might', attackXp, events);
          }
        } else if (combatStats.weaponStyle === 'qi') {
          skills = awardCombatSkillXp(skills, 'qiArts', attackXp, events);
        } else {
          skills = awardCombatSkillXp(skills, 'invocation', attackXp, events);
        }

        if (castSpell) {
          skills = awardCombatSkillXp(skills, 'qiArts', castSpell.bonusQiArtsXp, events);
        }

        if (puppetDmg > 0) {
          stats.companionHitsLanded = (stats.companionHitsLanded ?? 0) + 1;
        }
        if (activeArrayAuras.length > 0) {
          stats.auraAttacksLanded = (stats.auraAttacksLanded ?? 0) + 1;
        }
      } else {
        combat.combatLog = pushCombatLog(
          combat.combatLog,
          'player_hit',
          `Your strike glanced off ${monster.name}'s guard.`
        );
      }

      if (combat.enemyHp <= 0) {
        combat.killsThisSession += 1;
        stats.totalMonstersSlain += 1;
        stats.monsterKills[monster.id] = (stats.monsterKills[monster.id] ?? 0) + 1;

        // Mastery Guild combat telemetry (style, level bracket, enemy style, zone category, stance, boss)
        const stKey = combatStats.weaponStyle;
        stats.combatKillsByStyle = {
          ...stats.combatKillsByStyle,
          [stKey]: (stats.combatKillsByStyle[stKey] ?? 0) + 1,
        };
        const nextByKey = { ...stats.combatKillsByKey };
        const incKey = (k: string) => {
          nextByKey[k] = (nextByKey[k] ?? 0) + 1;
        };
        const lvl = monster.combatLevel;
        const bracket =
          lvl <= 15
            ? 'lvl_1_15'
            : lvl <= 35
              ? 'lvl_16_35'
              : lvl <= 55
                ? 'lvl_36_55'
                : lvl <= 75
                  ? 'lvl_56_75'
                  : 'lvl_76_99';
        incKey(`${stKey}:${bracket}`);
        if (monster.enemyStyle) incKey(`${stKey}:vs_${monster.enemyStyle}`);
        const z = getZone(monster.zoneId);
        if (z) {
          incKey(`zone:${z.category}`);
          incKey(`${stKey}:zone_${z.category}`);
        }
        if (monster.isBoss) {
          stats.bossKills = (stats.bossKills ?? 0) + 1;
          incKey(`${stKey}:boss`);
        }
        if (
          combatStats.effectiveStance === 'defensive' ||
          combatStats.effectiveStance === 'bulwark'
        ) {
          stats.defensiveKills = (stats.defensiveKills ?? 0) + 1;
        }
        stats.combatKillsByKey = nextByKey;

        // Consume 1 charge of equipped Combat Consumable elixir on enemy defeat
        const combatConsId = activeLoadout.equipped.consumable;
        if (combatConsId && (inventory[combatConsId] ?? 0) > 0) {
          inventory = removeItemFromInventory(inventory, combatConsId, 1);
        }

        const matchingMaster = SLAUGHTER_MASTERS.find((m) => {
          const t = slaughterTasksByMaster[m.id];
          return (
            t &&
            t.monsterId === monster.id &&
            levelFromXp(skills.slaughterPath.xp) >= m.slaughterLevelReq &&
            isWorldRealmUnlocked(state.worldRealm, m.worldRealm)
          );
        });
        const isSlaughterTarget = Boolean(
          matchingMaster || (slaughterTask && slaughterTask.monsterId === monster.id)
        );
        const lootBonusMult =
          1 + combatStats.combatLootPct / 100 + (isSlaughterTarget ? 0.15 : 0);
        const stoneDrop = Math.round(
          randomInt(monster.spiritStones[0], monster.spiritStones[1], rng) * lootBonusMult
        );
        spiritStones += stoneDrop;
        stats.totalSpiritStonesEarned += stoneDrop;

        // 4) Area-Based Slaughter Master Task Progress, Auto-Slaughter & Completion!
        //    Slaughter Path XP is awarded upon COMPLETING Slaughter Tasks!
        if (matchingMaster) {
          const curTask = { ...slaughterTasksByMaster[matchingMaster.id] };
          curTask.killedCount += 1;

          if (curTask.killedCount >= curTask.targetCount) {
            const totalTaskXp = Math.round(
              (curTask.xpPerKill * curTask.targetCount + curTask.completionBonusXp) *
                (1 + combatStats.slaughterTaskXpPct / 100)
            );
            const totalTaskTokens = Math.round(
              (curTask.tokensPerKill * curTask.targetCount + curTask.completionBonusTokens) *
                (1 + combatStats.slaughterTokenPct / 100)
            );
            skills = awardCombatSkillXp(skills, 'slaughterPath', totalTaskXp, events);
            spiritStones += curTask.completionBonusStones;
            slaughterTokens += totalTaskTokens;
            stats.totalSpiritStonesEarned += curTask.completionBonusStones;
            stats.slaughterTasksCompleted += 1;
            events.push({
              id: `slaughter-done-${Date.now()}-${Math.random()}`,
              kind: 'quest',
              title: `${matchingMaster.name}'s Slaughter Task Complete!`,
              detail: `+${totalTaskXp} Slaughter XP, +${totalTaskTokens} Tokens & +${curTask.completionBonusStones} Stones`,
            });
            const nextLvl = levelFromXp(skills.slaughterPath.xp);
            const nextAreaTask = generateAreaSlaughterTask(
              matchingMaster,
              nextLvl,
              rng,
              monster.id,
              curTask.autoSlaughter
            );
            slaughterTasksByMaster[matchingMaster.id] = nextAreaTask;
            if (state.activeSlaughterMasterId === matchingMaster.id) {
              slaughterTask = toLegacySlaughterTask(nextAreaTask);
            }
            // Auto Slaughter: seamlessly switch to the newly rolled target in this area!
            if (curTask.autoSlaughter && nextAreaTask.monsterId !== monster.id) {
              const nextMob = getMonster(nextAreaTask.monsterId);
              if (nextMob) {
                combat.monsterId = nextMob.id;
                combat.zoneId = nextMob.zoneId;
                combat.enemyMaxHp = nextMob.maxHp;
                combat.enemyHp = 0;
                combat.combatLog = pushCombatLog(
                  combat.combatLog,
                  'system',
                  `Auto Slaughter: Switching to ${nextMob.name}.`
                );
              }
            }
          } else {
            slaughterTasksByMaster[matchingMaster.id] = curTask;
            if (state.activeSlaughterMasterId === matchingMaster.id) {
              slaughterTask = toLegacySlaughterTask(curTask);
            }
          }
        } else if (slaughterTask && slaughterTask.monsterId === monster.id) {
          slaughterTask.killedCount += 1;

          if (slaughterTask.killedCount >= slaughterTask.targetCount) {
            const totalTaskXp = Math.round(
              (slaughterTask.xpPerKill * slaughterTask.targetCount +
                slaughterTask.completionBonusXp) *
                (1 + combatStats.slaughterTaskXpPct / 100)
            );
            const totalTaskTokens = Math.round(
              (5 * slaughterTask.targetCount + 45) * (1 + combatStats.slaughterTokenPct / 100)
            );
            skills = awardCombatSkillXp(skills, 'slaughterPath', totalTaskXp, events);
            spiritStones += slaughterTask.completionBonusStones;
            slaughterTokens += totalTaskTokens;
            stats.totalSpiritStonesEarned += slaughterTask.completionBonusStones;
            stats.slaughterTasksCompleted += 1;
            events.push({
              id: `slaughter-done-${Date.now()}-${Math.random()}`,
              kind: 'quest',
              title: 'Slaughter Bounty Complete!',
              detail: `+${totalTaskXp} Slaughter XP & +${slaughterTask.completionBonusStones} Spirit Stones`,
            });
            const nextLvl = levelFromXp(skills.slaughterPath.xp);
            const unlockedZoneIds = getUnlockedZoneIds({
              ...state,
              skills,
              inventory,
              stats,
            });
            slaughterTask = generateSlaughterTask(
              slaughterTask.tier,
              nextLvl,
              rng,
              monster.id,
              unlockedZoneIds
            );
          }
        }

        const droppedNames: string[] = [];
        const maxSlots = getMaxInventorySlots(state);
        for (const drop of monster.drops) {
          const itemDef = getItem(drop.itemId);
          // Body Refining Manuals are one-time unlocks: once obtained, skip loot roll & never consume a Spatial Ring slot
          if (itemDef.category === 'body_manual') {
            if (unlockedBodyManuals.includes(drop.itemId)) continue;
            const dropChance = Math.min(
              1,
              drop.chance * (1 + (combatStats.combatLootPct * 0.65) / 100)
            );
            if (rng() < dropChance) {
              unlockedBodyManuals = [...unlockedBodyManuals, drop.itemId];
              stats.itemsObtained[drop.itemId] = Math.max(1, stats.itemsObtained[drop.itemId] ?? 0);
              droppedNames.push(`Manual: ${itemDef.name}`);
              events.push({
                id: `manual-${drop.itemId}-${Date.now()}-${Math.random()}`,
                kind: 'rare_drop',
                title: `Body Manual Unlocked: ${itemDef.name}!`,
                detail: `Claimed from ${monster.name} (stored directly in Body Refining Manuals).`,
              });
            }
            continue;
          }
          // Qi Cultivation Manuals are one-time unlocks: once obtained, skip loot roll & never consume a Spatial Ring slot
          if (itemDef.category === 'qi_manual') {
            if (unlockedQiManuals.includes(drop.itemId)) continue;
            const dropChance = Math.min(
              1,
              drop.chance * (1 + (combatStats.combatLootPct * 0.65) / 100)
            );
            if (rng() < dropChance) {
              unlockedQiManuals = [...unlockedQiManuals, drop.itemId];
              stats.itemsObtained[drop.itemId] = Math.max(1, stats.itemsObtained[drop.itemId] ?? 0);
              droppedNames.push(`Qi Manual: ${itemDef.name}`);
              events.push({
                id: `qi-manual-${drop.itemId}-${Date.now()}-${Math.random()}`,
                kind: 'rare_drop',
                title: `Qi Manual Unlocked: ${itemDef.name}!`,
                detail: `Claimed from ${monster.name} (stored directly in Qi Cultivation Manuals).`,
              });
            }
            continue;
          }

          const dropChance = Math.min(
            1,
            drop.chance * (1 + (combatStats.combatLootPct * 0.65) / 100)
          );
          if (rng() < dropChance) {
            const qty = randomInt(drop.minQty, drop.maxQty, rng);
            const res = addItemToInventory(inventory, drop.itemId, qty, maxSlots);
            if (res.added) {
              inventory = res.inventory;
              stats.itemsObtained[drop.itemId] = (stats.itemsObtained[drop.itemId] ?? 0) + qty;
              droppedNames.push(`${qty}x ${itemDef.name}`);
              if (
                itemDef.category === 'equipment' ||
                itemDef.category === 'skill_gear' ||
                itemDef.rarity === 'immortal' ||
                itemDef.rarity === 'divine' ||
                drop.chance <= 0.1
              ) {
                events.push({
                  id: `rare-${drop.itemId}-${Date.now()}-${Math.random()}`,
                  kind: 'rare_drop',
                  title: `Treasure Dropped: ${itemDef.name}!`,
                  detail: `Claimed from ${monster.name}.`,
                });
              }
            }
          }
        }

        const lootSuffix = droppedNames.length > 0 ? ` • Loot: ${droppedNames.join(', ')}` : '';
        combat.combatLog = pushCombatLog(
          combat.combatLog,
          'kill',
          `Defeated ${monster.name}! +${stoneDrop} Spirit Stones${lootSuffix}`
        );

        combat.respawnRemainingMs = 1750;
        combat.playerAttackElapsedMs = 0;
        combat.enemyAttackElapsedMs = 0;
        break;
      }
    }

    while (combat.enemyHp > 0 && combat.enemyAttackElapsedMs >= monster.attackIntervalMs) {
      combat.enemyAttackElapsedMs -= monster.attackIntervalMs;

      const enemyHitChance = computeHitChance(monster.attack, combatStats.defense);
      if (rng() <= enemyHitChance) {
        const rawMax = computeMonsterMaxHit(monster.strength);
        const rawMin = Math.max(1, Math.round(rawMax * 0.35));
        const rawDmg = randomInt(rawMin, rawMax, rng);

        // Qi Barrier takes full unmitigated damage BEFORE Health (Damage Reduction does NOT affect Qi Barrier!)
        let barrierAbsorbed = 0;
        let hpDmg = 0;
        let shatteredNow = false;
        if (
          combatStats.qiBarrierActive &&
          currentQiBarrier > 0 &&
          qiBarrierShatterCooldownMs <= 0
        ) {
          barrierAbsorbed = Math.min(currentQiBarrier, rawDmg);
          currentQiBarrier = Math.max(0, currentQiBarrier - barrierAbsorbed);
          const overflowRaw = Math.max(0, rawDmg - barrierAbsorbed);
          if (overflowRaw > 0) {
            hpDmg = Math.max(1, Math.round(overflowRaw * (1 - combatStats.damageReduction / 100)));
          }
          if (currentQiBarrier <= 0) {
            shatteredNow = true;
            qiBarrierShatterCooldownMs = 6000;
            qiBarrierRebuilding = true;
          }
        } else {
          hpDmg = Math.max(1, Math.round(rawDmg * (1 - combatStats.damageReduction / 100)));
        }

        currentHp = Math.max(0, currentHp - hpDmg);
        const totalTaken = Math.round(barrierAbsorbed + hpDmg);
        stats.totalDamageTaken = (stats.totalDamageTaken ?? 0) + totalTaken;

        // Vitality is leveled whenever taking ANY damage in combat!
        if (totalTaken > 0) {
          const vitXp = Math.max(2, Math.round(totalTaken * 0.7));
          skills = awardCombatSkillXp(skills, 'vitality', vitXp, events);
        }

        if (barrierAbsorbed > 0 && hpDmg > 0) {
          combat.combatLog = pushCombatLog(
            combat.combatLog,
            'enemy_hit',
            `${monster.name} dealt ${Math.round(barrierAbsorbed)} to Qi Barrier and ${hpDmg} damage to HP.`
          );
        } else if (barrierAbsorbed > 0) {
          combat.combatLog = pushCombatLog(
            combat.combatLog,
            'enemy_hit',
            `Qi Barrier absorbed ${Math.round(barrierAbsorbed)} unmitigated damage from ${monster.name}.`
          );
        } else {
          combat.combatLog = pushCombatLog(
            combat.combatLog,
            'enemy_hit',
            `${monster.name} struck you for ${hpDmg} damage.`
          );
        }
        if (shatteredNow) {
          combat.combatLog = pushCombatLog(
            combat.combatLog,
            'system',
            'Your Qi Barrier shattered! 6.0s recovery lockout (extra Qi required to rebuild).'
          );
        }

        const autoThresholdHp = (combatStats.maxHp * combatStats.autoEatThresholdPct) / 100;
        const equippedPillId = activeLoadout.equippedPillId;
        if (
          currentHp > 0 &&
          state.settings.autoEatEnabled &&
          currentHp <= autoThresholdHp &&
          equippedPillId
        ) {
          const pillItem = ITEMS[equippedPillId];
          let pillsLeft = inventory[equippedPillId] ?? 0;
          while (
            pillItem?.healAmount &&
            pillsLeft > 0 &&
            currentHp <= autoThresholdHp &&
            currentHp < combatStats.maxHp
          ) {
            const effHeal = Math.max(
              1,
              Math.round(pillItem.healAmount * (1 + combatStats.foodHealPct / 100))
            );
            const nextHp = Math.min(combatStats.maxHp, currentHp + effHeal);
            const healed = nextHp - currentHp;
            currentHp = nextHp;
            inventory = removeItemFromInventory(inventory, equippedPillId, 1);
            pillsLeft -= 1;
            combat.combatLog = pushCombatLog(
              combat.combatLog,
              'heal',
              `Auto-consumed ${pillItem.name} (+${healed} Vitality).`
            );
          }
        }

        if (currentHp <= 0) {
          // Death: low chance to lose ONE random piece of equipped gear, then show the "You Died" screen
          const loss = rollDeathGearLoss(loadouts, state.activeLoadoutIndex, rng);
          loadouts = loss.loadouts;
          if (loss.lostItemId && loss.lostSlot === 'arrayPlate') {
            activeArrayAuras = [];
          }
          stats.deaths = (stats.deaths ?? 0) + 1;
          if (loss.lostItemId) {
            stats.gearLostOnDeath = (stats.gearLostOnDeath ?? 0) + 1;
          }
          const deathReport = buildDeathReport(
            monster.name,
            getZone(monster.zoneId)?.name ?? 'the wilds',
            combat.killsThisSession,
            loss
          );
          return {
            state: {
              ...state,
              deathReport,
              currentHp: 0,
              currentQi: Math.round(combatStats.maxQi * 0.5),
              currentQiBarrier: 0,
              qiBarrierShatterCooldownMs: 0,
              qiBarrierRebuilding: false,
              inventory,
              unlockedBodyManuals,
              unlockedQiManuals,
              spiritStones,
              activeArrayAuras,
              arrayToolEngravings,
              loadouts,
              slaughterTokens,
              slaughterTasksByMaster,
              slaughterTask,
              paths,
              skills,
              stats,
              activeAction: { type: 'idle' },
            },
            events,
          };
        }
      } else {
        combat.combatLog = pushCombatLog(
          combat.combatLog,
          'system',
          `Evaded ${monster.name}'s attack.`
        );
      }
    }

    return {
      state: {
        ...state,
        currentHp,
        currentQi,
        currentQiBarrier,
        qiBarrierShatterCooldownMs,
        qiBarrierRebuilding,
        inventory,
        unlockedBodyManuals,
        unlockedQiManuals,
        spiritStones,
        activeArrayAuras,
        arrayToolEngravings,
        loadouts,
        slaughterTokens,
        slaughterTasksByMaster,
        slaughterTask,
        paths,
        skills,
        stats,
        activeAction: { type: 'combat', combat },
      },
      events,
    };
  }

  return { state, events };
}
