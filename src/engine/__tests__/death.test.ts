import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../../data/combat';
import { ITEMS } from '../../data/items';
import { GameState } from '../../types/game';
import {
  DEATH_GEAR_LOSS_CHANCE,
  respawnFromDeath,
  rollDeathGearLoss,
} from '../death';
import { getPlayerCombatStats } from '../modifiers';
import { createInitialState, startCombatWithMonster } from '../state';
import { tickGameState } from '../tick';

function withChestEquipped(state: GameState): { state: GameState; chestId: string } {
  const chest = Object.values(ITEMS).find((i) => i.category === 'equipment' && i.slot === 'chest');
  if (!chest) throw new Error('No chest equipment defined');
  return {
    chestId: chest.id,
    state: {
      ...state,
      loadouts: state.loadouts.map((l, idx) =>
        idx === state.activeLoadoutIndex ? { ...l, equipped: { ...l.equipped, chest: chest.id } } : l
      ),
    },
  };
}

describe('Death Screen & Gear Loss', () => {
  it('keeps the gear loss chance low and only removes one losable item', () => {
    expect(DEATH_GEAR_LOSS_CHANCE).toBeGreaterThan(0);
    expect(DEATH_GEAR_LOSS_CHANCE).toBeLessThanOrEqual(0.15);

    const { state, chestId } = withChestEquipped(createInitialState());
    const safe = rollDeathGearLoss(state.loadouts, state.activeLoadoutIndex, () => 0.99);
    expect(safe.lostItemId).toBeNull();
    expect(safe.loadouts[state.activeLoadoutIndex].equipped.chest).toBe(chestId);

    const lost = rollDeathGearLoss(state.loadouts, state.activeLoadoutIndex, () => 0);
    expect(lost.lostItemId).toBe(chestId);
    expect(lost.lostSlot).toBe('chest');
    expect(lost.loadouts[state.activeLoadoutIndex].equipped.chest).toBeNull();
  });

  it('dying in combat opens the death report, blocks combat, and respawn restores full HP', () => {
    const base = withChestEquipped(createInitialState());
    const strongest = [...MONSTERS].sort((a, b) => b.maxHp - a.maxHp)[0];
    let s: GameState = {
      ...base.state,
      currentHp: 1,
      settings: { ...base.state.settings, autoEatEnabled: false },
      activeAction: {
        type: 'combat',
        combat: {
          zoneId: strongest.zoneId,
          monsterId: strongest.id,
          enemyHp: strongest.maxHp,
          enemyMaxHp: strongest.maxHp,
          playerAttackElapsedMs: 0,
          enemyAttackElapsedMs: 0,
          respawnRemainingMs: 0,
          killsThisSession: 3,
          totalDamageDealt: 0,
          combatLog: [],
        },
      },
    };

    s = tickGameState(s, strongest.attackIntervalMs + 50, () => 0).state;
    expect(s.activeAction.type).toBe('idle');
    expect(s.deathReport).toBeTruthy();
    expect(s.deathReport?.monsterName).toBe(strongest.name);
    expect(s.deathReport?.killsThisSession).toBe(3);
    expect(s.deathReport?.lostItemId).toBe(base.chestId);
    expect(s.stats.deaths).toBe(1);
    expect(s.stats.gearLostOnDeath).toBe(1);

    // Cannot re-engage until respawning
    expect(startCombatWithMonster(s, 'mob_boar').activeAction.type).toBe('idle');

    const respawned = respawnFromDeath(s);
    expect(respawned.deathReport).toBeNull();
    expect(respawned.currentHp).toBe(getPlayerCombatStats(respawned).maxHp);
    expect(startCombatWithMonster(respawned, 'mob_boar').activeAction.type).toBe('combat');
  });
});
