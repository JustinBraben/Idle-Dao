import { SKILLS } from '../data/skills';
import type { EquipableSkillId, GameEvent, GameState, NonCombatSkillId } from '../types/game';
import { getMasteryPoolCap } from './modifiers';
import { removeItemFromInventory } from './state';
import { levelFromXp, MAX_LEVEL } from './xp';

export function awardSkillAndMasteryXp(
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

export function consumeSkillConsumableCharge(
  state: GameState,
  skill: EquipableSkillId,
  inventory: Record<string, number>
): Record<string, number> {
  const consId = state.skillEquipment[skill]?.consumable;
  if (!consId) return inventory;
  if ((inventory[consId] ?? 0) <= 0) return inventory;
  return removeItemFromInventory(inventory, consId, 1);
}
