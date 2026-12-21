import { COMBAT_ZONES, getMonster, getZone } from '../data/combat';
import { ITEMS } from '../data/items';
import { getQuest } from '../data/quests';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { SKILLS } from '../data/skills';
import { CombatZoneDef, GameState, ZoneUnlockCondition } from '../types/game';
import { getSkillLevel } from './modifiers';

export interface EvaluatedZoneCondition {
  condition: ZoneUnlockCondition;
  met: boolean;
  label: string;
}

export interface ZoneUnlockStatus {
  unlocked: boolean;
  conditions: EvaluatedZoneCondition[];
}

export function evaluateZoneCondition(
  state: GameState,
  condition: ZoneUnlockCondition
): EvaluatedZoneCondition {
  switch (condition.type) {
    case 'world_realm': {
      const met = isWorldRealmUnlocked(state.worldRealm, condition.worldRealm);
      const realm = WORLD_REALMS[condition.worldRealm];
      return {
        condition,
        met,
        label: `Ascend to ${realm.name}`,
      };
    }
    case 'quest': {
      const met = state.completedQuestIds.includes(condition.questId);
      const quest = getQuest(condition.questId);
      const qTitle = quest ? `${quest.actLabel} - ${quest.title}` : condition.questId;
      return {
        condition,
        met,
        label: `Complete ${qTitle}`,
      };
    }
    case 'skill_level': {
      const current = getSkillLevel(state, condition.skill);
      const met = current >= condition.level;
      const skillName = SKILLS[condition.skill]?.name ?? condition.skill;
      return {
        condition,
        met,
        label: `${skillName} Level ${condition.level} (${Math.min(current, condition.level)}/${condition.level})`,
      };
    }
    case 'item_owned': {
      const owned = (state.inventory[condition.itemId] ?? 0) > 0;
      const itemName = ITEMS[condition.itemId]?.name ?? condition.itemId;
      return {
        condition,
        met: owned,
        label: `Own ${itemName}`,
      };
    }
    case 'monster_kills': {
      const slain = state.stats.monsterKills[condition.monsterId] ?? 0;
      const met = slain >= condition.count;
      const mobName = getMonster(condition.monsterId)?.name ?? condition.monsterId;
      return {
        condition,
        met,
        label: `Slay ${mobName} ${Math.min(slain, condition.count)} / ${condition.count}`,
      };
    }
  }
}

export function evaluateZoneUnlock(state: GameState, zone: CombatZoneDef): ZoneUnlockStatus {
  const rawConditions: ZoneUnlockCondition[] = zone.unlockConditions ? [...zone.unlockConditions] : [];
  // Ensure world realm gating is always respected even if omitted from unlockConditions
  if (
    zone.worldRealm !== 'mortal' &&
    !rawConditions.some((c) => c.type === 'world_realm' && c.worldRealm === zone.worldRealm)
  ) {
    rawConditions.unshift({ type: 'world_realm', worldRealm: zone.worldRealm });
  }

  const conditions = rawConditions.map((c) => evaluateZoneCondition(state, c));
  return {
    unlocked: conditions.every((c) => c.met),
    conditions,
  };
}

export function isZoneUnlocked(state: GameState, zoneId: string): boolean {
  const zone = getZone(zoneId);
  if (!zone) return false;
  return evaluateZoneUnlock(state, zone).unlocked;
}

export function getUnlockedZoneIds(state: GameState): Set<string> {
  const ids = new Set<string>();
  for (const z of COMBAT_ZONES) {
    if (evaluateZoneUnlock(state, z).unlocked) {
      ids.add(z.id);
    }
  }
  return ids;
}
