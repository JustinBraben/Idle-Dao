import { QUESTS } from '../data/quests';
import { getPathStage, isWorldRealmUnlocked } from '../data/realms';
import { GameState, QuestDef, QuestStepObjective } from '../types/game';
import { getActiveLoadout } from './modifiers';

export interface StepObjectiveProgress {
  objective: QuestStepObjective;
  current: number;
  target: number;
  completed: boolean;
  requiresGiveAction?: boolean;
  canGiveNow?: boolean;
}

export function evaluateStepObjective(
  state: GameState,
  obj: QuestStepObjective,
  alreadyTurnedIn = false
): StepObjectiveProgress {
  switch (obj.type) {
    case 'reach_path_stage': {
      const current = state.paths[obj.path].stageIndex;
      return {
        objective: obj,
        current: Math.min(current, obj.stageIndex),
        target: obj.stageIndex,
        completed: current >= obj.stageIndex,
      };
    }
    case 'kill_monster': {
      const current = state.stats.monsterKills[obj.monsterId] ?? 0;
      return {
        objective: obj,
        current: Math.min(current, obj.count),
        target: obj.count,
        completed: current >= obj.count,
      };
    }
    case 'give_item': {
      const owned = state.inventory[obj.itemId] ?? 0;
      return {
        objective: obj,
        current: alreadyTurnedIn ? obj.count : owned,
        target: obj.count,
        completed: alreadyTurnedIn,
        requiresGiveAction: !alreadyTurnedIn,
        canGiveNow: !alreadyTurnedIn && owned >= obj.count,
      };
    }
    case 'complete_action': {
      const current = state.stats.actionCompletions[obj.actionId] ?? 0;
      return {
        objective: obj,
        current: Math.min(current, obj.count),
        target: obj.count,
        completed: current >= obj.count,
      };
    }
    case 'equip_any_gear': {
      const loadout = getActiveLoadout(state);
      const count = Object.values(loadout.equipped).filter(Boolean).length;
      return {
        objective: obj,
        current: Math.min(count, obj.count),
        target: obj.count,
        completed: count >= obj.count,
      };
    }
    case 'fill_path_essence': {
      const pathState = state.paths[obj.path];
      const stage = getPathStage(obj.path, pathState.stageIndex);
      return {
        objective: obj,
        current: Math.min(Math.floor(pathState.essence), stage.qiRequired),
        target: stage.qiRequired,
        completed: pathState.essence >= stage.qiRequired,
      };
    }
  }
}

export function isQuestUnlocked(state: GameState, quest: QuestDef): boolean {
  if (!isWorldRealmUnlocked(state.worldRealm, quest.worldRealm)) return false;
  if (quest.prerequisiteQuestId && !state.completedQuestIds.includes(quest.prerequisiteQuestId)) {
    return false;
  }
  return true;
}

export function getQuestStepState(state: GameState, quest: QuestDef): {
  unlocked: boolean;
  completed: boolean;
  activeStepIndex: number; // 0..steps.length (steps.length === all steps done, ready to claim)
  steps: {
    stepIndex: number;
    status: 'completed' | 'active' | 'locked';
    progress: StepObjectiveProgress;
  }[];
  readyToClaim: boolean;
} {
  const completed = state.completedQuestIds.includes(quest.id);
  const unlocked = isQuestUnlocked(state, quest);

  if (completed) {
    return {
      unlocked: true,
      completed: true,
      activeStepIndex: quest.steps.length,
      steps: quest.steps.map((s, idx) => ({
        stepIndex: idx,
        status: 'completed',
        progress: evaluateStepObjective(state, s.objective, true),
      })),
      readyToClaim: false,
    };
  }

  if (!unlocked) {
    return {
      unlocked: false,
      completed: false,
      activeStepIndex: 0,
      steps: quest.steps.map((s, idx) => ({
        stepIndex: idx,
        status: 'locked',
        progress: evaluateStepObjective(state, s.objective, false),
      })),
      readyToClaim: false,
    };
  }

  // Advance step pointer automatically across satisfied passive steps, halting on un-handed-in 'give_item' steps!
  const storedIndex = state.questStepProgress[quest.id] ?? 0;
  let effectiveIndex = 0;

  while (effectiveIndex < quest.steps.length) {
    const step = quest.steps[effectiveIndex];
    const alreadyTurnedIn = effectiveIndex < storedIndex;
    const evalRes = evaluateStepObjective(state, step.objective, alreadyTurnedIn);
    if (evalRes.completed) {
      effectiveIndex++;
    } else {
      break;
    }
  }

  const steps = quest.steps.map((s, idx) => {
    const alreadyTurnedIn = idx < storedIndex || idx < effectiveIndex;
    const progress = evaluateStepObjective(state, s.objective, alreadyTurnedIn);
    const status: 'completed' | 'active' | 'locked' =
      idx < effectiveIndex ? 'completed' : idx === effectiveIndex ? 'active' : 'locked';
    return {
      stepIndex: idx,
      status,
      progress,
    };
  });

  return {
    unlocked: true,
    completed: false,
    activeStepIndex: effectiveIndex,
    steps,
    readyToClaim: effectiveIndex >= quest.steps.length,
  };
}

export function getActiveQuest(state: GameState): QuestDef | null {
  for (const q of QUESTS) {
    if (!state.completedQuestIds.includes(q.id) && isQuestUnlocked(state, q)) {
      return q;
    }
  }
  return null;
}

export function isQuestReadyToClaim(state: GameState, quest: QuestDef): boolean {
  return getQuestStepState(state, quest).readyToClaim;
}

export function getActiveQuestStatus(state: GameState) {
  const quest = getActiveQuest(state);
  if (!quest) {
    return {
      quest: null,
      stepState: null,
      readyToClaim: false,
    };
  }
  const stepState = getQuestStepState(state, quest);
  return {
    quest,
    stepState,
    readyToClaim: stepState.readyToClaim,
  };
}
