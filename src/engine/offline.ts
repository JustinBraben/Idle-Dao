import { getBodyTrainingMethod } from '../data/bodyRefining';
import { getMonster } from '../data/combat';
import { SOUL_SUBPATH_META } from '../data/soulForging';
import { getConstellation } from '../data/divination';
import { getRecipe } from '../data/recipes';
import {
  getGatheringAction,
  getPathTrainingAction,
  SKILL_ORDER,
  SKILLS,
} from '../data/skills';
import { GameState, OfflineSummary, SkillId } from '../types/game';
import { tickGameState } from './tick';

function getActiveActionLabel(state: GameState): string {
  const a = state.activeAction;
  switch (a.type) {
    case 'idle':
      return 'Passive Retreat (Farming & Beast Taming)';
    case 'qiCultivation':
      return `${SKILLS.qiCultivation.name}: ${getPathTrainingAction(a.actionId)?.name ?? a.actionId}`;
    case 'soulCultivation':
      return `Soul Forging: ${SOUL_SUBPATH_META[a.subPath]?.name ?? 'Soul Forging'}`;
    case 'bodyCultivation':
      return `${SKILLS.bodyCultivation.name}: ${getBodyTrainingMethod(a.actionId)?.name ?? a.actionId}`;
    case 'herbalism':
    case 'fishing':
    case 'mining':
      return `${SKILLS[a.type].name}: ${getGatheringAction(a.type, a.actionId)?.name ?? a.actionId}`;
    case 'cooking':
    case 'forging':
    case 'alchemy':
    case 'inscription':
    case 'arrays':
    case 'puppetry':
      return `${SKILLS[a.type].name}: ${getRecipe(a.recipeId)?.name ?? a.recipeId}`;
    case 'divination':
      return `Divination: ${getConstellation(a.constellationId)?.name ?? a.constellationId}`;
    case 'combat':
      return `Combat: ${getMonster(a.combat.monsterId)?.name ?? a.combat.monsterId}`;
  }
}

export function simulateOfflineProgress(
  initialState: GameState,
  elapsedSeconds: number,
  rng: () => number = Math.random
): { state: GameState; summary: OfflineSummary | null } {
  const hasActivePassive =
    initialState.farmingPlots.some((p) => p.unlocked && p.cropId) ||
    initialState.beastEnclosures.some((b) => b.unlocked && b.beastId);

  if (elapsedSeconds < 20 || (initialState.activeAction.type === 'idle' && !hasActivePassive)) {
    return { state: initialState, summary: null };
  }

  const simulatedSeconds = Math.max(0, elapsedSeconds);
  const actionLabel = getActiveActionLabel(initialState);

  const startQi = initialState.paths.cultivation.essence;
  const startBody = initialState.paths.body.essence;
  const startSoul = initialState.paths.soul.essence;
  const startStones = initialState.spiritStones;
  const startActions = initialState.stats.totalActionsCompleted;
  const startKills = initialState.stats.totalMonstersSlain;
  const startInventory = { ...initialState.inventory };
  const startXp: Partial<Record<SkillId, number>> = {};
  for (const id of SKILL_ORDER) {
    startXp[id] = initialState.skills[id]?.xp ?? 0;
  }

  let state = initialState;
  let remainingMs = simulatedSeconds * 1000;
  let stoppedReason: string | undefined;

  const isCombat = state.activeAction.type === 'combat';
  const stepMs = isCombat
    ? Math.max(600, Math.ceil((simulatedSeconds * 1000) / 150_000))
    : Math.max(25_000, Math.ceil((simulatedSeconds * 1000) / 600));
  const maxIterations = isCombat ? 155_000 : 1_000;

  let iter = 0;
  while (remainingMs > 0 && iter < maxIterations) {
    iter++;
    const dt = Math.min(remainingMs, stepMs);
    const prevType = state.activeAction.type;
    const res = tickGameState(state, dt, rng);
    state = res.state;
    remainingMs -= dt;

    if (prevType !== 'idle' && res.state.activeAction.type === 'idle') {
      const warn = res.events.find((e) => e.kind === 'warning' || e.kind === 'info');
      stoppedReason =
        res.state.deathReport && !initialState.deathReport
          ? `You were slain by ${res.state.deathReport.monsterName}.`
          : (warn?.detail ?? warn?.title ?? 'Activity concluded while away.');
      if (!hasActivePassive) break;
    }
  }

  const xpGained: Partial<Record<SkillId, number>> = {};
  for (const id of SKILL_ORDER) {
    const diff = Math.round((state.skills[id]?.xp ?? 0) - (startXp[id] ?? 0));
    if (diff > 0) xpGained[id] = diff;
  }

  const itemsGained: Record<string, number> = {};
  const itemsConsumed: Record<string, number> = {};
  const allItemIds = new Set([
    ...Object.keys(startInventory),
    ...Object.keys(state.inventory),
  ]);
  for (const itemId of allItemIds) {
    const diff = (state.inventory[itemId] ?? 0) - (startInventory[itemId] ?? 0);
    if (diff > 0) itemsGained[itemId] = diff;
    else if (diff < 0) itemsConsumed[itemId] = -diff;
  }

  const actualSimulatedSeconds = Math.max(0, simulatedSeconds - remainingMs / 1000);

  return {
    state: {
      ...state,
      lastSavedAt: Date.now(),
    },
    summary: {
      elapsedSeconds,
      simulatedSeconds: actualSimulatedSeconds,
      actionLabel,
      actionsCompleted: state.stats.totalActionsCompleted - startActions,
      monstersSlain: state.stats.totalMonstersSlain - startKills,
      qiGained: Math.round(state.paths.cultivation.essence - startQi),
      bodyEssenceGained: Math.round(state.paths.body.essence - startBody),
      soulEssenceGained: Math.round(state.paths.soul.essence - startSoul),
      spiritStonesGained: Math.round(state.spiritStones - startStones),
      xpGained,
      itemsGained,
      itemsConsumed,
      stoppedReason,
    },
  };
}
