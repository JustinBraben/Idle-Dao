import {
  computeInnerAbyssBossWinChance,
  DAO_STELES,
  findBlockerItemInInventory,
  findShortestHexPath,
  getHexDistance,
  getHexNeighbors,
  getInnerAbyssDepthMultiplier,
  getInnerAbyssTierForLayer,
  getSoulForgingGlobalBonuses,
  getSoulSubPathCap,
  getSoulSubPathLevel,
  getTotalSoulForgingLevel,
  INNER_ABYSS_HAZARDS,
  INNER_ABYSS_RECOVERY_MS,
  parseHexKey,
  SOUL_SEA_ORDER,
  SOUL_SEAS,
  soulSubPathXpForLevel,
  WILL_STANCE_META,
  WILL_TEMPERING_TIERS,
} from '../data/soulForging';
import { isWorldRealmUnlocked } from '../data/realms';
import { ITEMS } from '../data/items';
import {
  GameEvent,
  GameState,
  InnerAbyssExtractMode,
  SoulSeaId,
  SoulSubPathId,
  WillStanceId,
  WillTemperingTierId,
} from '../types/game';
import {
  getActionModifiers,
  getMaxInventorySlots,
  getPlayerCombatStats,
} from './modifiers';
import { addItemToInventory, removeItemFromInventory } from './state';
import { xpForLevel } from './xp';

// =========================================================================
// SHARED HELPER: SYNC TOTAL SOUL FORGING SKILL XP & EMIT SUB-PATH LEVEL-UPS
// =========================================================================
export function syncSoulSkillXp(
  state: GameState,
  events: GameEvent[] = []
): GameState {
  const prevTotal = getTotalSoulForgingLevel({
    ...state,
    // use current xp-derived level on skills.soulCultivation? No, compare against previous synced xp
  });
  void prevTotal;
  const totalLv = getTotalSoulForgingLevel(state);
  const targetSkillLevel = Math.max(1, totalLv);
  const syncedXp = xpForLevel(targetSkillLevel);
  if (state.skills.soulCultivation.xp === syncedXp) return state;

  const prevSyncedLv = Math.max(
    1,
    Math.min(
      99,
      state.skills.soulCultivation.xp > 0
        ? (() => {
            let lv = 1;
            for (let i = 2; i <= 99; i++) {
              if (state.skills.soulCultivation.xp >= xpForLevel(i)) lv = i;
              else break;
            }
            return lv;
          })()
        : 1
    )
  );
  if (targetSkillLevel > prevSyncedLv && totalLv >= 2) {
    events.push({
      id: `lvl-soulCultivation-${targetSkillLevel}-${Date.now()}-${Math.random()}`,
      kind: 'level_up',
      title: `Soul Forging reached Level ${targetSkillLevel}!`,
      detail: `+2 Mental Resistance, +1.2% Global Accuracy, +0.3% Crit Chance`,
    });
  }

  return {
    ...state,
    skills: {
      ...state.skills,
      soulCultivation: {
        ...state.skills.soulCultivation,
        xp: syncedXp,
      },
    },
  };
}

function awardSubPathXp(
  state: GameState,
  subPath: SoulSubPathId,
  rawXp: number,
  events: GameEvent[]
): GameState {
  if (rawXp <= 0) return state;
  const cap = getSoulSubPathCap(state.worldRealm);
  const maxXpAtCap = soulSubPathXpForLevel(cap);
  const prevXp = state.soulForging[subPath].xp;
  if (prevXp >= maxXpAtCap) return state;

  const prevLv = getSoulSubPathLevel(prevXp, state.worldRealm);
  const nextXp = Math.min(maxXpAtCap, prevXp + Math.round(rawXp));
  const nextLv = getSoulSubPathLevel(nextXp, state.worldRealm);

  let nextState: GameState = {
    ...state,
    soulForging: {
      ...state.soulForging,
      [subPath]: {
        ...state.soulForging[subPath],
        xp: nextXp,
      },
    },
  };

  if (nextLv > prevLv) {
    const label =
      subPath === 'innerAbyss'
        ? 'Inner Abyss'
        : subPath === 'spiritCharting'
          ? 'Spirit Charting'
          : 'Will Tempering';
    events.push({
      id: `soul-sub-${subPath}-${nextLv}-${Date.now()}-${Math.random()}`,
      kind: 'level_up',
      title: `${label} reached Level ${nextLv}/33!`,
    });
  }

  nextState = syncSoulSkillXp(nextState, events);
  return nextState;
}

function getSoulXpMultiplier(state: GameState): number {
  const mods = getActionModifiers(state, 'soulCultivation', 'soul_global', 2500);
  const sfBonuses = getSoulForgingGlobalBonuses(state);
  return mods.xpMultiplier * (1 + sfBonuses.soulXpPct / 100);
}

function getSoulSpeedMultiplier(state: GameState, extraPct = 0): number {
  const mods = getActionModifiers(state, 'soulCultivation', 'soul_global', 2500);
  const totalRed = Math.min(72, Math.max(0, mods.speedReductionPct + extraPct));
  return 1 - totalRed / 100;
}

// =========================================================================
// PATH 1: INNER ABYSS ACTIONS & TICK LOGIC
// =========================================================================
export function updateInnerAbyssConfig(
  state: GameState,
  patch: Partial<{
    startingCheckpoint: 1 | 12 | 23;
    extractMode: InnerAbyssExtractMode;
    targetLayer: number;
    maxInstabilityPct: number;
    autoRestart: boolean;
    autoChallengeBoss: boolean;
  }>
): GameState {
  const ia = state.soulForging.innerAbyss;
  let nextCp = ia.startingCheckpoint;
  if (patch.startingCheckpoint && ia.unlockedCheckpoints.includes(patch.startingCheckpoint)) {
    const cpTier = getInnerAbyssTierForLayer(patch.startingCheckpoint);
    if (isWorldRealmUnlocked(state.worldRealm, cpTier.worldRealm)) {
      nextCp = patch.startingCheckpoint;
    }
  }
  const targetLayer =
    patch.targetLayer !== undefined
      ? Math.max(1, Math.min(33, Math.floor(patch.targetLayer)))
      : ia.targetLayer;
  const maxInstabilityPct =
    patch.maxInstabilityPct !== undefined
      ? Math.max(10, Math.min(95, Math.floor(patch.maxInstabilityPct)))
      : ia.maxInstabilityPct;

  return {
    ...state,
    soulForging: {
      ...state.soulForging,
      innerAbyss: {
        ...ia,
        startingCheckpoint: nextCp,
        extractMode: patch.extractMode ?? ia.extractMode,
        targetLayer,
        maxInstabilityPct,
        autoRestart: patch.autoRestart !== undefined ? patch.autoRestart : ia.autoRestart,
        autoChallengeBoss:
          patch.autoChallengeBoss !== undefined ? patch.autoChallengeBoss : ia.autoChallengeBoss,
      },
    },
  };
}

export function startInnerAbyssDelve(state: GameState): GameState {
  const ia = state.soulForging.innerAbyss;
  const cpTier = getInnerAbyssTierForLayer(ia.startingCheckpoint);
  const validCp = isWorldRealmUnlocked(state.worldRealm, cpTier.worldRealm)
    ? ia.startingCheckpoint
    : 1;

  return {
    ...state,
    soulForging: {
      ...state.soulForging,
      innerAbyss: {
        ...ia,
        startingCheckpoint: validCp,
        currentLayer: validCp,
        unbankedXp: 0,
        unbankedShards: 0,
        instabilityPct: 0,
        activeHazard: null,
        recoveryRemainingMs: 0,
      },
    },
    activeAction: {
      type: 'soulCultivation',
      subPath: 'innerAbyss',
      actionId: 'soul_inner_abyss',
      elapsedMs: 0,
    },
  };
}

export function extractInnerAbyss(
  state: GameState,
  events: GameEvent[] = [],
  reason = 'Manual Extraction'
): GameState {
  const ia = state.soulForging.innerAbyss;
  const bankedXp = Math.round(ia.unbankedXp);
  const bankedShards = Math.floor(ia.unbankedShards);

  let nextInv = state.inventory;
  const nextItemsObtained = { ...state.stats.itemsObtained };
  if (bankedShards > 0) {
    const maxSlots = getMaxInventorySlots(state);
    const added = addItemToInventory(nextInv, 'mat_soul_shard', bankedShards, maxSlots);
    if (added.added) {
      nextInv = added.inventory;
      nextItemsObtained['mat_soul_shard'] = (nextItemsObtained['mat_soul_shard'] ?? 0) + bankedShards;
    }
  }

  let nextState: GameState = {
    ...state,
    inventory: nextInv,
    soulForging: {
      ...state.soulForging,
      innerAbyss: {
        ...ia,
        currentLayer: 0,
        unbankedXp: 0,
        unbankedShards: 0,
        instabilityPct: 0,
        activeHazard: null,
        totalExtractions: bankedXp > 0 || bankedShards > 0 ? ia.totalExtractions + 1 : ia.totalExtractions,
        lastRunSummary: `${reason}: Banked +${bankedXp.toLocaleString()} XP & +${bankedShards} Soul Shards.`,
      },
    },
    stats: {
      ...state.stats,
      itemsObtained: nextItemsObtained,
    },
  };

  if (bankedXp > 0) {
    nextState = awardSubPathXp(nextState, 'innerAbyss', bankedXp, events);
  }

  if (nextState.soulForging.innerAbyss.autoRestart && reason !== 'Manual Extraction') {
    const cpTier = getInnerAbyssTierForLayer(nextState.soulForging.innerAbyss.startingCheckpoint);
    const validCp = isWorldRealmUnlocked(nextState.worldRealm, cpTier.worldRealm)
      ? nextState.soulForging.innerAbyss.startingCheckpoint
      : 1;
    nextState = {
      ...nextState,
      soulForging: {
        ...nextState.soulForging,
        innerAbyss: {
          ...nextState.soulForging.innerAbyss,
          startingCheckpoint: validCp,
          currentLayer: validCp,
        },
      },
      activeAction: {
        type: 'soulCultivation',
        subPath: 'innerAbyss',
        actionId: 'soul_inner_abyss',
        elapsedMs: 0,
      },
    };
  } else {
    nextState = {
      ...nextState,
      activeAction: { type: 'idle' },
    };
  }

  return nextState;
}

function rollHazardForTier(tier: 1 | 2 | 3, rng: () => number): string | null {
  if (tier === 1) return null;
  if (tier === 2) {
    if (rng() < 0.34) return rng() < 0.55 ? 'illusion_fog' : 'echoing_doubt';
    return null;
  }
  if (rng() < 0.48) {
    const pool = ['void_drain', 'fractured_sense', 'abyssal_whisper'];
    return pool[Math.floor(rng() * pool.length)];
  }
  return null;
}

function tickInnerAbyss(
  inputState: GameState,
  deltaMs: number,
  events: GameEvent[],
  rng: () => number
): GameState {
  let state = inputState;
  const active = state.activeAction;
  if (active.type !== 'soulCultivation' || active.subPath !== 'innerAbyss') return state;

  let elapsed = active.elapsedMs + deltaMs;
  let guard = 0;

  while (guard < 60) {
    guard++;
    const ia = state.soulForging.innerAbyss;

    // 1. Qi Deviation Recovery Cooldown
    if (ia.recoveryRemainingMs > 0) {
      const consumed = Math.min(elapsed, ia.recoveryRemainingMs);
      const rem = Math.max(0, ia.recoveryRemainingMs - consumed);
      elapsed -= consumed;
      state = {
        ...state,
        soulForging: {
          ...state.soulForging,
          innerAbyss: {
            ...ia,
            recoveryRemainingMs: rem,
          },
        },
      };
      if (rem > 0) break;
      if (ia.autoRestart) {
        const cpTier = getInnerAbyssTierForLayer(ia.startingCheckpoint);
        const validCp = isWorldRealmUnlocked(state.worldRealm, cpTier.worldRealm)
          ? ia.startingCheckpoint
          : 1;
        state = {
          ...state,
          soulForging: {
            ...state.soulForging,
            innerAbyss: {
              ...state.soulForging.innerAbyss,
              currentLayer: validCp,
              instabilityPct: 0,
              unbankedXp: 0,
              unbankedShards: 0,
              activeHazard: null,
            },
          },
        };
        continue;
      } else {
        return { ...state, activeAction: { type: 'idle' } };
      }
    }

    const layer = Math.max(1, ia.currentLayer || ia.startingCheckpoint);
    const tier = getInnerAbyssTierForLayer(layer);
    const maxUnlockedLayer =
      state.worldRealm === 'divine' ? 33 : state.worldRealm === 'immortal' ? 22 : 11;

    if (layer > maxUnlockedLayer) {
      state = extractInnerAbyss(state, events, 'Realm Ceiling Auto-Extract');
      if (state.activeAction.type === 'idle') return state;
      elapsed = 0;
      continue;
    }

    const isBossLayer = layer === 11 || layer === 22 || layer === 33;
    // Default AFK protection: Auto-Extract right before an undefeated Boss unless Auto-Challenge Boss is ON
    if (isBossLayer && !ia.autoChallengeBoss && !ia.bossesDefeated.includes(layer)) {
      state = extractInnerAbyss(state, events, `Auto-Extracted before ${tier.bossName} (Layer ${layer})`);
      if (state.activeAction.type === 'idle') return state;
      elapsed = 0;
      continue;
    }

    const hazardDef = ia.activeHazard ? INNER_ABYSS_HAZARDS[ia.activeHazard] : null;
    const speedPenalty = hazardDef?.speedPenaltyPct ?? 0;
    const layerDurationMs = Math.max(
      900,
      Math.round(tier.baseLayerMs * getSoulSpeedMultiplier(state, -speedPenalty) * (isBossLayer ? 1.45 : 1))
    );

    if (elapsed < layerDurationMs) break;
    elapsed -= layerDurationMs;

    const mentalRes = getPlayerCombatStats(state).mentalResistance;
    const xpMult = getSoulXpMultiplier(state);

    // 2. Boss Layer Resolution
    if (isBossLayer) {
      const bossLayer = layer as 11 | 22 | 33;
      const winChance = computeInnerAbyssBossWinChance(state, bossLayer, mentalRes);
      const won = rng() * 100 < winChance;

      if (won) {
        const alreadyDefeated = ia.bossesDefeated.includes(bossLayer);
        const nextBosses = alreadyDefeated ? ia.bossesDefeated : [...ia.bossesDefeated, bossLayer];
        const nextCheckpoints = [...ia.unlockedCheckpoints];
        if (bossLayer === 11 && !nextCheckpoints.includes(12)) nextCheckpoints.push(12);
        if (bossLayer === 22 && !nextCheckpoints.includes(23)) nextCheckpoints.push(23);

        const bossXp = Math.round(tier.baseXpPerLayer * 4.5 * xpMult);
        const bossShards = tier.baseShardsPerLayer * 5;

        events.push({
          id: `abyss-boss-win-${bossLayer}-${Date.now()}-${Math.random()}`,
          kind: 'breakthrough',
          title: `Defeated ${tier.bossName} (Layer ${bossLayer})!`,
          detail:
            bossLayer === 11 && !alreadyDefeated
              ? 'Unlocked Layer 12 Checkpoint & +15 Mental Resistance!'
              : bossLayer === 22 && !alreadyDefeated
                ? 'Unlocked Layer 23 Checkpoint & +15 Mental Resistance!'
                : `Claimed +${bossShards} Soul Shards & bonus XP!`,
        });

        state = {
          ...state,
          soulForging: {
            ...state.soulForging,
            innerAbyss: {
              ...ia,
              bossesDefeated: nextBosses,
              unlockedCheckpoints: nextCheckpoints,
              unbankedXp: ia.unbankedXp + bossXp,
              unbankedShards: ia.unbankedShards + bossShards,
              highestLayerCleared: Math.max(ia.highestLayerCleared, bossLayer),
            },
          },
          stats: {
            ...state.stats,
            totalActionsCompleted: state.stats.totalActionsCompleted + 1,
            skillActionTotals: {
              ...state.stats.skillActionTotals,
              soulCultivation: (state.stats.skillActionTotals.soulCultivation ?? 0) + 1,
            },
            actionCompletions: {
              ...state.stats.actionCompletions,
              soul_inner_abyss: (state.stats.actionCompletions['soul_inner_abyss'] ?? 0) + 1,
            },
          },
        };

        // After defeating a tier boss, automatically bank the victory spoils cleanly
        state = extractInnerAbyss(state, events, `Conquered ${tier.bossName} (Layer ${bossLayer})`);
        if (state.activeAction.type === 'idle') return state;
        elapsed = 0;
        continue;
      } else {
        // Boss defeated player -> Qi Deviation!
        events.push({
          id: `abyss-boss-fail-${bossLayer}-${Date.now()}-${Math.random()}`,
          kind: 'warning',
          title: `Qi Deviation vs ${tier.bossName}!`,
          detail: 'Unbanked run rewards shattered. Recovering mind before next delve.',
        });
        state = {
          ...state,
          soulForging: {
            ...state.soulForging,
            innerAbyss: {
              ...ia,
              currentLayer: 0,
              unbankedXp: 0,
              unbankedShards: 0,
              instabilityPct: 0,
              activeHazard: null,
              recoveryRemainingMs: INNER_ABYSS_RECOVERY_MS,
              totalDeviations: ia.totalDeviations + 1,
              lastRunSummary: `Qi Deviation against ${tier.bossName} (Layer ${bossLayer}). Lost unbanked pool.`,
            },
          },
        };
        if (!ia.autoRestart) {
          return { ...state, activeAction: { type: 'idle' } };
        }
        continue;
      }
    }

    // 3. Regular Layer Clear -> Instability check + Accumulate Unbanked Pool
    const layersInRun = Math.max(1, layer - ia.startingCheckpoint + 1);
    const resReduction = Math.min(0.45, mentalRes * 0.0025);
    const hazardInstab = hazardDef?.extraInstability ?? 0;
    const rawGain = (tier.instabilityPerLayer + hazardInstab) * (1 - resReduction);
    const nextInstability = Math.min(100, Math.round((ia.instabilityPct + rawGain) * 10) / 10);

    // Risk roll scales quadratically so low instability is very safe while pushing deep gets tense
    const failRollChance = Math.min(0.92, Math.pow(nextInstability / 100, 1.85) * 0.78);
    if (nextInstability >= 100 || (nextInstability >= 18 && rng() < failRollChance)) {
      events.push({
        id: `abyss-deviate-${layer}-${Date.now()}-${Math.random()}`,
        kind: 'warning',
        title: `Qi Deviation at Layer ${layer}!`,
        detail: `Mental Instability (${Math.round(nextInstability)}%) overwhelmed your focus. Unbanked spoils lost.`,
      });
      state = {
        ...state,
        soulForging: {
          ...state.soulForging,
          innerAbyss: {
            ...ia,
            currentLayer: 0,
            unbankedXp: 0,
            unbankedShards: 0,
            instabilityPct: 0,
            activeHazard: null,
            recoveryRemainingMs: INNER_ABYSS_RECOVERY_MS,
            totalDeviations: ia.totalDeviations + 1,
            lastRunSummary: `Qi Deviation at Layer ${layer} (${Math.round(nextInstability)}% Instability).`,
          },
        },
      };
      if (!ia.autoRestart) {
        return { ...state, activeAction: { type: 'idle' } };
      }
      continue;
    }

    const depthMult = getInnerAbyssDepthMultiplier(layersInRun);
    const xpPenMult = hazardDef?.xpPenaltyPct ? 1 - hazardDef.xpPenaltyPct / 100 : 1;
    const layerXp = Math.round(tier.baseXpPerLayer * depthMult * xpMult * xpPenMult);
    const layerShards = Math.max(1, Math.round(tier.baseShardsPerLayer * depthMult));
    const nextLayer = layer + 1;
    const nextTier = getInnerAbyssTierForLayer(nextLayer);
    const nextHazard = rollHazardForTier(nextTier.tier, rng);

    state = {
      ...state,
      soulForging: {
        ...state.soulForging,
        innerAbyss: {
          ...ia,
          currentLayer: nextLayer,
          unbankedXp: ia.unbankedXp + layerXp,
          unbankedShards: ia.unbankedShards + layerShards,
          instabilityPct: nextInstability,
          activeHazard: nextHazard,
          highestLayerCleared: Math.max(ia.highestLayerCleared, layer),
        },
      },
      stats: {
        ...state.stats,
        totalActionsCompleted: state.stats.totalActionsCompleted + 1,
        skillActionTotals: {
          ...state.stats.skillActionTotals,
          soulCultivation: (state.stats.skillActionTotals.soulCultivation ?? 0) + 1,
        },
        actionCompletions: {
          ...state.stats.actionCompletions,
          soul_inner_abyss: (state.stats.actionCompletions['soul_inner_abyss'] ?? 0) + 1,
        },
      },
    };

    // Check configured AFK Auto-Extract trigger
    const hitLayerTrigger = ia.extractMode === 'layer' && layer >= ia.targetLayer;
    const hitInstabilityTrigger =
      ia.extractMode === 'instability' && nextInstability >= ia.maxInstabilityPct;
    if (hitLayerTrigger || hitInstabilityTrigger) {
      state = extractInnerAbyss(
        state,
        events,
        hitLayerTrigger
          ? `Auto-Extracted at Layer ${layer}`
          : `Auto-Extracted at ${Math.round(nextInstability)}% Instability`
      );
      if (state.activeAction.type === 'idle') return state;
      elapsed = 0;
    }
  }

  return {
    ...state,
    activeAction: {
      type: 'soulCultivation',
      subPath: 'innerAbyss',
      actionId: 'soul_inner_abyss',
      elapsedMs: elapsed,
    },
  };
}

// =========================================================================
// PATH 2: SPIRIT CHARTING ACTIONS & TICK LOGIC
// =========================================================================
export function isSoulSeaUnlocked(state: GameState, seaId: SoulSeaId): boolean {
  const sea = SOUL_SEAS[seaId];
  if (!isWorldRealmUnlocked(state.worldRealm, sea.worldRealm)) return false;
  const chartLv = getSoulSubPathLevel(state.soulForging.spiritCharting.xp, state.worldRealm);
  return chartLv >= sea.minChartingLevel;
}

export function selectSoulSea(state: GameState, seaId: SoulSeaId): GameState {
  if (!isSoulSeaUnlocked(state, seaId)) return state;
  const sc = state.soulForging.spiritCharting;
  if (sc.activeSeaId === seaId) return state;
  return {
    ...state,
    soulForging: {
      ...state.soulForging,
      spiritCharting: {
        ...sc,
        activeSeaId: seaId,
        waypointQueue: [],
        harvestingTileKey: null,
        harvestingSeaId: null,
      },
    },
    activeAction:
      state.activeAction.type === 'soulCultivation' && state.activeAction.subPath === 'spiritCharting'
        ? { type: 'idle' }
        : state.activeAction,
  };
}

export function updateSpiritChartingConfig(
  state: GameState,
  patch: Partial<{ autoSurvey: boolean; autoUseBlockers: boolean; clearWaypoints: boolean }>
): GameState {
  const sc = state.soulForging.spiritCharting;
  return {
    ...state,
    soulForging: {
      ...state.soulForging,
      spiritCharting: {
        ...sc,
        autoSurvey: patch.autoSurvey !== undefined ? patch.autoSurvey : sc.autoSurvey,
        autoUseBlockers:
          patch.autoUseBlockers !== undefined ? patch.autoUseBlockers : sc.autoUseBlockers,
        waypointQueue: patch.clearWaypoints ? [] : sc.waypointQueue,
      },
    },
  };
}

function findNextAutoSurveyTile(state: GameState, seaId: SoulSeaId): string | null {
  const sea = SOUL_SEAS[seaId];
  const sc = state.soulForging.spiritCharting;
  const cleared = new Set(sc.clearedTilesBySea[seaId] ?? ['0,0']);

  // 1. Respect queued waypoint tiles first!
  for (const wKey of sc.waypointQueue) {
    if (cleared.has(wKey)) continue;
    const tile = sea.tileMap[wKey];
    if (!tile) continue;
    const isAdj = getHexNeighbors(tile.q, tile.r).some((nb) => cleared.has(nb.key));
    if (!isAdj) continue;
    if (tile.blockerKind) {
      if (!sc.autoUseBlockers) return null;
      if (!findBlockerItemInInventory(state.inventory, tile.blockerKind)) return null;
    }
    return wKey;
  }

  // 2. Spiral / nearest lowest-cost unblocked adjacent fogged tile!
  const candidates: { key: string; cost: number; dist: number; isBlocker: boolean }[] = [];
  const seen = new Set<string>();
  for (const cKey of cleared) {
    const { q, r } = parseHexKey(cKey);
    for (const nb of getHexNeighbors(q, r)) {
      if (cleared.has(nb.key) || seen.has(nb.key)) continue;
      seen.add(nb.key);
      const tile = sea.tileMap[nb.key];
      if (!tile) continue;
      if (tile.blockerKind) {
        if (!sc.autoUseBlockers) continue;
        if (!findBlockerItemInInventory(state.inventory, tile.blockerKind)) continue;
      }
      candidates.push({
        key: nb.key,
        cost: tile.surveyMs,
        dist: getHexDistance(0, 0, tile.q, tile.r),
        isBlocker: Boolean(tile.blockerKind),
      });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (a.isBlocker !== b.isBlocker) return a.isBlocker ? 1 : -1;
    if (a.dist !== b.dist) return a.dist - b.dist;
    return a.cost - b.cost;
  });
  return candidates[0].key;
}

function findBestUnlockedLotusNode(
  state: GameState
): { seaId: SoulSeaId; tileKey: string } | null {
  // Prefer highest-tier unlocked sea with a discovered Soul Lotus (or Sunken Echo fallback)
  for (let i = SOUL_SEA_ORDER.length - 1; i >= 0; i--) {
    const seaId = SOUL_SEA_ORDER[i];
    if (!isSoulSeaUnlocked(state, seaId)) continue;
    const sea = SOUL_SEAS[seaId];
    const cleared = state.soulForging.spiritCharting.clearedTilesBySea[seaId] ?? [];
    const lotus = cleared.find((k) => sea.tileMap[k]?.terrain === 'soul_lotus');
    if (lotus) return { seaId, tileKey: lotus };
  }
  for (let i = SOUL_SEA_ORDER.length - 1; i >= 0; i--) {
    const seaId = SOUL_SEA_ORDER[i];
    if (!isSoulSeaUnlocked(state, seaId)) continue;
    const sea = SOUL_SEAS[seaId];
    const cleared = state.soulForging.spiritCharting.clearedTilesBySea[seaId] ?? [];
    const echo = cleared.find((k) => sea.tileMap[k]?.terrain === 'sunken_echo');
    if (echo) return { seaId, tileKey: echo };
  }
  return null;
}

export function clickSpiritChartingHex(
  state: GameState,
  tileKey: string
): { state: GameState; error?: string; info?: string } {
  const sc = state.soulForging.spiritCharting;
  const seaId = sc.activeSeaId;
  const sea = SOUL_SEAS[seaId];
  const tile = sea.tileMap[tileKey];
  if (!tile) return { state };

  const cleared = new Set(sc.clearedTilesBySea[seaId] ?? ['0,0']);

  // Case A: Clicking a discovered repeatable Soul Lotus or Sunken Echo -> park & harvest!
  if (cleared.has(tileKey)) {
    if (tile.terrain === 'soul_lotus' || tile.terrain === 'sunken_echo') {
      return {
        state: {
          ...state,
          soulForging: {
            ...state.soulForging,
            spiritCharting: {
              ...sc,
              waypointQueue: [],
              harvestingTileKey: tileKey,
              harvestingSeaId: seaId,
            },
          },
          activeAction: {
            type: 'soulCultivation',
            subPath: 'spiritCharting',
            actionId: 'soul_spirit_charting',
            elapsedMs: 0,
            targetTileKey: tileKey,
          },
        },
        info: `Harvesting ${tile.label}.`,
      };
    }
    return { state };
  }

  // Case B: Clicking an adjacent fogged hex -> begin surveying immediately!
  const isAdjacent = getHexNeighbors(tile.q, tile.r).some((nb) => cleared.has(nb.key));
  if (isAdjacent) {
    if (tile.blockerKind) {
      const matId = findBlockerItemInInventory(state.inventory, tile.blockerKind);
      if (!matId) {
        return {
          state,
          error:
            tile.blockerKind === 'talisman'
              ? `Requires a crafted Talisman in your Spatial Ring to clear ${tile.label}.`
              : `Requires a Divination Omen or Ward Talisman to disperse ${tile.label}.`,
        };
      }
    }
    return {
      state: {
        ...state,
        soulForging: {
          ...state.soulForging,
          spiritCharting: {
            ...sc,
            waypointQueue: [tileKey],
            harvestingTileKey: null,
            harvestingSeaId: null,
          },
        },
        activeAction: {
          type: 'soulCultivation',
          subPath: 'spiritCharting',
          actionId: 'soul_spirit_charting',
          elapsedMs: 0,
          targetTileKey: tileKey,
        },
      },
    };
  }

  // Case C: Clicking a distant hex -> calculate shortest BFS Waypoint Queue!
  const path = findShortestHexPath(sea, cleared, tileKey, sc.autoUseBlockers);
  if (path.length === 0) {
    return {
      state,
      error: sc.autoUseBlockers
        ? 'No valid route to this tile.'
        : 'Route blocked by Mental Reefs or Fog Banks. Enable "Auto-Use Talismans/Omens" or clear a path.',
    };
  }

  return {
    state: {
      ...state,
      soulForging: {
        ...state.soulForging,
        spiritCharting: {
          ...sc,
          waypointQueue: path,
          harvestingTileKey: null,
          harvestingSeaId: null,
        },
      },
      activeAction: {
        type: 'soulCultivation',
        subPath: 'spiritCharting',
        actionId: 'soul_spirit_charting',
        elapsedMs: 0,
        targetTileKey: path[0],
      },
    },
    info: `Queued ${path.length}-tile route to ${tile.label}.`,
  };
}

export function startSpiritChartingAuto(state: GameState): { state: GameState; error?: string } {
  const sc = state.soulForging.spiritCharting;
  const nextTile = findNextAutoSurveyTile(state, sc.activeSeaId);
  if (nextTile) {
    return {
      state: {
        ...state,
        soulForging: {
          ...state.soulForging,
          spiritCharting: {
            ...sc,
            autoSurvey: true,
            harvestingTileKey: null,
            harvestingSeaId: null,
          },
        },
        activeAction: {
          type: 'soulCultivation',
          subPath: 'spiritCharting',
          actionId: 'soul_spirit_charting',
          elapsedMs: 0,
          targetTileKey: nextTile,
        },
      },
    };
  }

  // Fallback directly to highest unlocked Soul Lotus!
  const fallback = findBestUnlockedLotusNode(state);
  if (fallback) {
    return {
      state: {
        ...state,
        soulForging: {
          ...state.soulForging,
          spiritCharting: {
            ...sc,
            activeSeaId: fallback.seaId,
            harvestingTileKey: fallback.tileKey,
            harvestingSeaId: fallback.seaId,
          },
        },
        activeAction: {
          type: 'soulCultivation',
          subPath: 'spiritCharting',
          actionId: 'soul_spirit_charting',
          elapsedMs: 0,
          targetTileKey: fallback.tileKey,
        },
      },
    };
  }

  return {
    state,
    error: 'No reachable tiles left to survey. Enable Auto-Use Talismans/Omens or switch seas.',
  };
}

function tickSpiritCharting(
  inputState: GameState,
  deltaMs: number,
  events: GameEvent[],
  rng: () => number
): GameState {
  let state = inputState;
  const active = state.activeAction;
  if (active.type !== 'soulCultivation' || active.subPath !== 'spiritCharting') return state;

  let elapsed = active.elapsedMs + deltaMs;
  let targetKey = active.targetTileKey ?? '';
  let guard = 0;

  while (guard < 60) {
    guard++;
    const sc = state.soulForging.spiritCharting;
    const sfBonuses = getSoulForgingGlobalBonuses(state);
    const xpMult = getSoulXpMultiplier(state);
    const speedMult = getSoulSpeedMultiplier(state, sfBonuses.surveySpeedPct);

    // 1. Repeatable Node Farming (Soul Lotus / Sunken Echo)
    if (sc.harvestingTileKey && sc.harvestingSeaId) {
      const hSea = SOUL_SEAS[sc.harvestingSeaId];
      const hTile = hSea.tileMap[sc.harvestingTileKey];
      if (!hTile) return { ...state, activeAction: { type: 'idle' } };
      const dur = Math.max(900, Math.round(hSea.lotusHarvestMs * speedMult));
      if (elapsed < dur) break;
      elapsed -= dur;

      const xpGain = Math.round(hSea.lotusXp * xpMult);
      const maxSlots = getMaxInventorySlots(state);
      let nextInv = state.inventory;
      const nextObtained = { ...state.stats.itemsObtained };

      if (hTile.terrain === 'soul_lotus') {
        const dropItemId = rng() < 0.72 ? 'mat_soul_lotus_petal' : 'mat_soul_shard';
        const added = addItemToInventory(nextInv, dropItemId, 1, maxSlots);
        if (added.added) {
          nextInv = added.inventory;
          nextObtained[dropItemId] = (nextObtained[dropItemId] ?? 0) + 1;
        }
      } else {
        // Sunken Echo harvest: chance for Divination Omen, Soul Shards, or bonus XP!
        const roll = rng();
        if (roll < 0.14) {
          const omenId =
            hSea.tier === 3
              ? 'bt_omen_destiny_compass'
              : hSea.tier === 2
                ? 'bt_omen_celestial_chart'
                : 'bt_omen_star_scroll';
          const added = addItemToInventory(nextInv, omenId, 1, maxSlots);
          if (added.added) {
            nextInv = added.inventory;
            nextObtained[omenId] = (nextObtained[omenId] ?? 0) + 1;
          }
        } else {
          const added = addItemToInventory(nextInv, 'mat_soul_shard', hSea.tier, maxSlots);
          if (added.added) {
            nextInv = added.inventory;
            nextObtained['mat_soul_shard'] = (nextObtained['mat_soul_shard'] ?? 0) + hSea.tier;
          }
        }
      }

      state = {
        ...state,
        inventory: nextInv,
        soulForging: {
          ...state.soulForging,
          spiritCharting: {
            ...sc,
            totalNodeHarvests: sc.totalNodeHarvests + 1,
          },
        },
        stats: {
          ...state.stats,
          totalActionsCompleted: state.stats.totalActionsCompleted + 1,
          itemsObtained: nextObtained,
          skillActionTotals: {
            ...state.stats.skillActionTotals,
            soulCultivation: (state.stats.skillActionTotals.soulCultivation ?? 0) + 1,
          },
          actionCompletions: {
            ...state.stats.actionCompletions,
            soul_spirit_charting: (state.stats.actionCompletions['soul_spirit_charting'] ?? 0) + 1,
          },
        },
      };
      state = awardSubPathXp(state, 'spiritCharting', xpGain, events);
      targetKey = sc.harvestingTileKey;
      continue;
    }

    // 2. Surveying Fogged Hex
    const seaId = sc.activeSeaId;
    const sea = SOUL_SEAS[seaId];
    const clearedSet = new Set(sc.clearedTilesBySea[seaId] ?? ['0,0']);

    if (!targetKey || clearedSet.has(targetKey) || !sea.tileMap[targetKey]) {
      const next = sc.autoSurvey || sc.waypointQueue.length > 0
        ? findNextAutoSurveyTile(state, seaId)
        : null;
      if (next) {
        targetKey = next;
      } else {
        // Auto-Fallback to highest-tier unlocked Soul Lotus when Auto-Survey runs out of reachable tiles!
        if (sc.autoSurvey) {
          const fallback = findBestUnlockedLotusNode(state);
          if (fallback) {
            state = {
              ...state,
              soulForging: {
                ...state.soulForging,
                spiritCharting: {
                  ...sc,
                  activeSeaId: fallback.seaId,
                  waypointQueue: [],
                  harvestingTileKey: fallback.tileKey,
                  harvestingSeaId: fallback.seaId,
                },
              },
            };
            targetKey = fallback.tileKey;
            events.push({
              id: `chart-fallback-${Date.now()}-${Math.random()}`,
              kind: 'info',
              title: 'Spirit Charting Auto-Fallback',
              detail: `No reachable fogged tiles left - harvesting ${SOUL_SEAS[fallback.seaId].tileMap[fallback.tileKey]?.label ?? 'Soul Lotus'}.`,
            });
            continue;
          }
        }
        return { ...state, activeAction: { type: 'idle' } };
      }
    }

    const tile = sea.tileMap[targetKey];
    if (!tile) return { ...state, activeAction: { type: 'idle' } };

    // Verify blocker item availability before completing survey
    let consumedBlockerId: string | null = null;
    if (tile.blockerKind) {
      consumedBlockerId = findBlockerItemInInventory(state.inventory, tile.blockerKind);
      if (!consumedBlockerId) {
        events.push({
          id: `chart-blocked-${Date.now()}-${Math.random()}`,
          kind: 'warning',
          title: `Blocked by ${tile.label}`,
          detail:
            tile.blockerKind === 'talisman'
              ? 'Out of Talismans to clear Mental Reef.'
              : 'Out of Divination Omens/Ward Talismans to disperse Fog Bank.',
        });
        return { ...state, activeAction: { type: 'idle' } };
      }
    }

    const durMs = Math.max(850, Math.round(tile.surveyMs * speedMult));
    if (elapsed < durMs) break;
    elapsed -= durMs;

    let nextInv = consumedBlockerId
      ? removeItemFromInventory(state.inventory, consumedBlockerId, 1)
      : state.inventory;
    const nextObtained = { ...state.stats.itemsObtained };
    const maxSlots = getMaxInventorySlots(state);

    clearedSet.add(targetKey);
    let totalXpGain = Math.round(tile.baseXp * xpMult);
    const nextClaimedSteles = [...sc.claimedSteles];

    // POI Discovery Triggers!
    if (tile.terrain === 'dao_stele' && tile.steleId && !nextClaimedSteles.includes(tile.steleId)) {
      const stele = DAO_STELES[tile.steleId];
      if (stele) {
        nextClaimedSteles.push(tile.steleId);
        totalXpGain += Math.round(stele.burstXp * xpMult);
        events.push({
          id: `stele-${stele.id}-${Date.now()}`,
          kind: 'breakthrough',
          title: `Discovered ${stele.name}!`,
          detail: `Permanent Passive: ${stele.summary}`,
        });
      }
    } else if (tile.terrain === 'sea_beacon') {
      // Instantly reveal & clear a 2-hex radius of non-blocker water tiles!
      let revealedCount = 0;
      for (const other of sea.tiles) {
        if (clearedSet.has(other.key)) continue;
        if (other.blockerKind || other.terrain === 'maelstrom') continue;
        if (getHexDistance(tile.q, tile.r, other.q, other.r) <= 2) {
          clearedSet.add(other.key);
          revealedCount++;
          if (other.terrain === 'dao_stele' && other.steleId && !nextClaimedSteles.includes(other.steleId)) {
            const st = DAO_STELES[other.steleId];
            if (st) {
              nextClaimedSteles.push(other.steleId);
              totalXpGain += Math.round(st.burstXp * xpMult);
            }
          }
        }
      }
      events.push({
        id: `beacon-${tile.key}-${Date.now()}`,
        kind: 'info',
        title: `Lit ${tile.label}!`,
        detail: `Dispersed fog across ${revealedCount} surrounding tiles!`,
      });
    } else if (tile.terrain === 'sunken_echo') {
      const omenId =
        sea.tier === 3
          ? 'bt_omen_destiny_compass'
          : sea.tier === 2
            ? 'bt_omen_celestial_chart'
            : 'bt_omen_star_scroll';
      const rewardId = rng() < 0.35 ? omenId : 'mat_soul_shard';
      const rewardQty = rewardId === 'mat_soul_shard' ? sea.tier * 2 : 1;
      const added = addItemToInventory(nextInv, rewardId, rewardQty, maxSlots);
      if (added.added) {
        nextInv = added.inventory;
        nextObtained[rewardId] = (nextObtained[rewardId] ?? 0) + rewardQty;
      }
      events.push({
        id: `echo-${tile.key}-${Date.now()}`,
        kind: 'rare_drop',
        title: `Uncovered ${tile.label}!`,
        detail: `Recovered ${rewardQty}x ${ITEMS[rewardId]?.name ?? rewardId}.`,
      });
    } else if (tile.terrain === 'soul_lotus') {
      const added = addItemToInventory(nextInv, 'mat_soul_lotus_petal', 2, maxSlots);
      if (added.added) {
        nextInv = added.inventory;
        nextObtained['mat_soul_lotus_petal'] = (nextObtained['mat_soul_lotus_petal'] ?? 0) + 2;
      }
    }

    const nextClearedArr = Array.from(clearedSet);
    const nextCompletedSeas = [...sc.completedSeas];
    if (nextClearedArr.length >= sea.tiles.length && !nextCompletedSeas.includes(seaId)) {
      nextCompletedSeas.push(seaId);
      events.push({
        id: `sea-100-${seaId}-${Date.now()}`,
        kind: 'breakthrough',
        title: `100% Chart Mastery: ${sea.name}!`,
        detail: `Permanent Bonus: ${sea.completionBonusText}`,
      });
    }

    const nextQueue = sc.waypointQueue.filter((k) => !clearedSet.has(k));

    state = {
      ...state,
      inventory: nextInv,
      soulForging: {
        ...state.soulForging,
        spiritCharting: {
          ...sc,
          clearedTilesBySea: {
            ...sc.clearedTilesBySea,
            [seaId]: nextClearedArr,
          },
          claimedSteles: nextClaimedSteles,
          completedSeas: nextCompletedSeas,
          waypointQueue: nextQueue,
          totalTilesSurveyed: sc.totalTilesSurveyed + 1,
        },
      },
      stats: {
        ...state.stats,
        totalActionsCompleted: state.stats.totalActionsCompleted + 1,
        itemsObtained: nextObtained,
        skillActionTotals: {
          ...state.stats.skillActionTotals,
          soulCultivation: (state.stats.skillActionTotals.soulCultivation ?? 0) + 1,
        },
        actionCompletions: {
          ...state.stats.actionCompletions,
          soul_spirit_charting: (state.stats.actionCompletions['soul_spirit_charting'] ?? 0) + 1,
        },
      },
    };
    state = awardSubPathXp(state, 'spiritCharting', totalXpGain, events);

    // Pick next tile if queued or auto-survey is enabled
    if (nextQueue.length > 0 || sc.autoSurvey) {
      const next = findNextAutoSurveyTile(state, seaId);
      if (next) {
        targetKey = next;
      } else {
        targetKey = '';
      }
    } else {
      return { ...state, activeAction: { type: 'idle' } };
    }
  }

  return {
    ...state,
    activeAction: {
      type: 'soulCultivation',
      subPath: 'spiritCharting',
      actionId: 'soul_spirit_charting',
      elapsedMs: elapsed,
      targetTileKey: targetKey || undefined,
    },
  };
}

// =========================================================================
// PATH 3: WILL TEMPERING ACTIONS & TICK LOGIC
// =========================================================================
export function isWillTierUnlocked(state: GameState, tierId: WillTemperingTierId): boolean {
  const tier = WILL_TEMPERING_TIERS[tierId];
  if (!isWorldRealmUnlocked(state.worldRealm, tier.worldRealm)) return false;
  const willLv = getSoulSubPathLevel(state.soulForging.willTempering.xp, state.worldRealm);
  return willLv >= tier.minLevel;
}

export function setWillTemperingTier(state: GameState, tierId: WillTemperingTierId): GameState {
  if (!isWillTierUnlocked(state, tierId)) return state;
  const wt = state.soulForging.willTempering;
  const tier = WILL_TEMPERING_TIERS[tierId];
  return {
    ...state,
    soulForging: {
      ...state.soulForging,
      willTempering: {
        ...wt,
        activeTier: tierId,
        resonanceStreak: 0,
        pressure: Math.min(tier.sweetMax - 4, Math.max(20, wt.pressure)),
      },
    },
  };
}

export function setWillTemperingStance(state: GameState, stance: WillStanceId): GameState {
  return {
    ...state,
    soulForging: {
      ...state.soulForging,
      willTempering: {
        ...state.soulForging.willTempering,
        stance,
      },
    },
  };
}

export function startWillTempering(state: GameState): GameState {
  const wt = state.soulForging.willTempering;
  const tierId = isWillTierUnlocked(state, wt.activeTier) ? wt.activeTier : 'mortal_will';
  return {
    ...state,
    soulForging: {
      ...state.soulForging,
      willTempering: {
        ...wt,
        activeTier: tierId,
      },
    },
    activeAction: {
      type: 'soulCultivation',
      subPath: 'willTempering',
      actionId: 'soul_will_tempering',
      elapsedMs: 0,
    },
  };
}

function tickWillTempering(
  inputState: GameState,
  deltaMs: number,
  events: GameEvent[],
  rng: () => number
): GameState {
  let state = inputState;
  const active = state.activeAction;
  if (active.type !== 'soulCultivation' || active.subPath !== 'willTempering') return state;

  let wt = { ...state.soulForging.willTempering };
  const tier = WILL_TEMPERING_TIERS[wt.activeTier] ?? WILL_TEMPERING_TIERS.mortal_will;
  const dtSec = deltaMs / 1000;

  // Decay visual feedback flashes
  wt.overheatFlashMs = Math.max(0, wt.overheatFlashMs - deltaMs);
  wt.lastSpikeMs = Math.max(0, wt.lastSpikeMs - deltaMs);

  // Smooth continuous needle motion based on active stance
  if (wt.stance === 'exert') {
    wt.pressure += tier.exertRatePerSec * dtSec;
  } else if (wt.stance === 'calm') {
    wt.pressure -= tier.calmRatePerSec * dtSec;
  } else {
    // Center: Safe AFK fallback gently balancing just below/around the safe lower edge (never overheats!)
    const safeTarget = tier.sweetMin - 6;
    const diff = safeTarget - wt.pressure;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), tier.centerDriftPerSec * dtSec);
    wt.pressure += step;
  }
  wt.pressure = Math.max(0, Math.min(100, wt.pressure));

  // Check continuous overheat
  if (wt.pressure >= 100) {
    wt.pressure = 0;
    wt.resonanceStreak = 0;
    wt.overheatFlashMs = 1800;
    wt.totalOverheats += 1;
    events.push({
      id: `will-overheat-${Date.now()}-${Math.random()}`,
      kind: 'warning',
      title: 'Will Tempering Overheated!',
      detail: 'Mental Pressure reached 100 - Focus shattered and streak reset.',
    });
  }

  let elapsed = active.elapsedMs + deltaMs;
  const tickDur = Math.max(450, Math.round(tier.tickMs * getSoulSpeedMultiplier(state)));
  const xpMult = getSoulXpMultiplier(state);
  const mentalRes = getPlayerCombatStats(state).mentalResistance;
  let guard = 0;

  while (elapsed >= tickDur && guard < 80) {
    elapsed -= tickDur;
    guard++;

    // Tier 2 & 3 occasional Impurity Spikes (when not in safe Center stance)
    if (tier.spikeChancePerTick > 0 && wt.stance !== 'center' && rng() < tier.spikeChancePerTick) {
      const spikeResFactor = Math.max(0.55, 1 - mentalRes * 0.002);
      const spikeAmt =
        (tier.spikeMin + rng() * (tier.spikeMax - tier.spikeMin)) * spikeResFactor;
      wt.pressure = Math.min(100, wt.pressure + spikeAmt);
      wt.lastSpikeMs = 1200;
      if (wt.pressure >= 100) {
        wt.pressure = 0;
        wt.resonanceStreak = 0;
        wt.overheatFlashMs = 1800;
        wt.totalOverheats += 1;
        events.push({
          id: `will-spike-overheat-${Date.now()}-${Math.random()}`,
          kind: 'warning',
          title: 'Impurity Spike Overheat!',
          detail: 'A sudden heat surge shattered your focus.',
        });
        continue;
      }
    }

    const inSweetSpot = wt.pressure >= tier.sweetMin && wt.pressure <= tier.sweetMax;
    const stanceFactor = WILL_STANCE_META[wt.stance].xpFactor;
    let sweetMult = 1;

    if (inSweetSpot) {
      wt.totalSweetSpotTicks += 1;
      if (tier.tier === 3) {
        wt.resonanceStreak = Math.min(20, wt.resonanceStreak + 1);
        const streakBonus = Math.min(
          tier.maxResonanceMult - tier.sweetSpotMult,
          wt.resonanceStreak * 0.05
        );
        sweetMult = tier.sweetSpotMult + streakBonus;
      } else {
        wt.resonanceStreak += 1;
        sweetMult = tier.sweetSpotMult;
      }

      // Chance per Sweet Spot tick to condense craftable Will Crystals or Soul Shards
      if (rng() < tier.condenseChancePerSweetTick) {
        const dropId = rng() < 0.65 ? 'mat_will_crystal' : 'mat_soul_shard';
        const added = addItemToInventory(state.inventory, dropId, 1, getMaxInventorySlots(state));
        if (added.added) {
          wt.totalMaterialsCondensed += 1;
          state = {
            ...state,
            inventory: added.inventory,
            stats: {
              ...state.stats,
              itemsObtained: {
                ...state.stats.itemsObtained,
                [dropId]: (state.stats.itemsObtained[dropId] ?? 0) + 1,
              },
            },
          };
        }
      }
    } else {
      wt.resonanceStreak = 0;
    }

    const tickXp = Math.max(1, Math.round(tier.baseXpPerTick * stanceFactor * sweetMult * xpMult));
    state = {
      ...state,
      soulForging: {
        ...state.soulForging,
        willTempering: { ...wt },
      },
      stats: {
        ...state.stats,
        totalActionsCompleted: state.stats.totalActionsCompleted + 1,
        skillActionTotals: {
          ...state.stats.skillActionTotals,
          soulCultivation: (state.stats.skillActionTotals.soulCultivation ?? 0) + 1,
        },
        actionCompletions: {
          ...state.stats.actionCompletions,
          soul_will_tempering: (state.stats.actionCompletions['soul_will_tempering'] ?? 0) + 1,
        },
      },
    };
    state = awardSubPathXp(state, 'willTempering', tickXp, events);
    wt = { ...state.soulForging.willTempering };
  }

  return {
    ...state,
    soulForging: {
      ...state.soulForging,
      willTempering: wt,
    },
    activeAction: {
      type: 'soulCultivation',
      subPath: 'willTempering',
      actionId: 'soul_will_tempering',
      elapsedMs: elapsed,
    },
  };
}

// =========================================================================
// UNIFIED TICK DISPATCHER FOR SOUL FORGING
// =========================================================================
export function tickSoulForging(
  state: GameState,
  deltaMs: number,
  events: GameEvent[],
  rng: () => number
): GameState {
  if (state.activeAction.type !== 'soulCultivation') return state;
  switch (state.activeAction.subPath) {
    case 'innerAbyss':
      return tickInnerAbyss(state, deltaMs, events, rng);
    case 'spiritCharting':
      return tickSpiritCharting(state, deltaMs, events, rng);
    case 'willTempering':
      return tickWillTempering(state, deltaMs, events, rng);
    default:
      return { ...state, activeAction: { type: 'idle' } };
  }
}
