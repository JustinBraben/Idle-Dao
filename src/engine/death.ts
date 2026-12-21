import { ITEMS } from '../data/items';
import { CharacterLoadout, DeathReport, EquipmentSlot, GameState } from '../types/game';
import { getPlayerCombatStats } from './modifiers';

/** Chance (0-1) that dying in combat destroys ONE random piece of equipped gear. */
export const DEATH_GEAR_LOSS_CHANCE = 0.08;

/**
 * Slots that can be lost on death. Companions are bonded (never lost), and stackable
 * items (talisman ammo, combat consumables, consumable array plates) live in the
 * Spatial Ring rather than the slot itself, so they are skipped.
 */
export const DEATH_LOSABLE_SLOTS: EquipmentSlot[] = [
  'mainHand',
  'offHand',
  'head',
  'chest',
  'legs',
  'boots',
  'talismanPouch',
  'arrayPlate',
  'utility1',
  'utility2',
  'utility3',
];

function isLosableItem(itemId: string | null): itemId is string {
  if (!itemId) return false;
  const item = ITEMS[itemId];
  if (!item) return false;
  if (item.isInvocationAmmo || item.isCombatConsumable) return false;
  if (item.arrayToolType === 'consumable_plate') return false;
  return true;
}

export interface DeathGearLossResult {
  loadouts: CharacterLoadout[];
  lostItemId: string | null;
  lostSlot: EquipmentSlot | null;
}

/** Rolls the (low) chance to lose a single random equipped item from the active loadout. */
export function rollDeathGearLoss(
  loadouts: CharacterLoadout[],
  activeLoadoutIndex: number,
  rng: () => number = Math.random
): DeathGearLossResult {
  const active = loadouts[activeLoadoutIndex];
  if (!active) return { loadouts, lostItemId: null, lostSlot: null };

  if (rng() >= DEATH_GEAR_LOSS_CHANCE) {
    return { loadouts, lostItemId: null, lostSlot: null };
  }

  const candidates = DEATH_LOSABLE_SLOTS.filter((slot) => isLosableItem(active.equipped[slot]));
  if (candidates.length === 0) {
    return { loadouts, lostItemId: null, lostSlot: null };
  }

  const lostSlot = candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))];
  const lostItemId = active.equipped[lostSlot];
  const nextLoadouts = loadouts.map((l, idx) =>
    idx === activeLoadoutIndex ? { ...l, equipped: { ...l.equipped, [lostSlot]: null } } : l
  );
  return { loadouts: nextLoadouts, lostItemId, lostSlot };
}

export function buildDeathReport(
  monsterName: string,
  zoneName: string,
  killsThisSession: number,
  loss: DeathGearLossResult
): DeathReport {
  return {
    monsterName,
    zoneName,
    killsThisSession,
    lostItemId: loss.lostItemId,
    lostSlot: loss.lostSlot,
    diedAt: Date.now(),
  };
}

/** Admin testing: instantly die, optionally forcing a gear loss roll. */
export function adminTriggerDeath(state: GameState, forceLoss: boolean): GameState {
  const loss = rollDeathGearLoss(
    state.loadouts,
    state.activeLoadoutIndex,
    forceLoss ? () => 0 : Math.random
  );
  return {
    ...state,
    loadouts: loss.loadouts,
    activeAction: { type: 'idle' },
    currentHp: 0,
    deathReport: buildDeathReport('Admin Tribulation Test', 'the Admin Sandbox', 0, loss),
    stats: {
      ...state.stats,
      deaths: (state.stats.deaths ?? 0) + 1,
      gearLostOnDeath: (state.stats.gearLostOnDeath ?? 0) + (loss.lostItemId ? 1 : 0),
    },
  };
}

/** Clears the death screen and restores the cultivator to full Health. */
export function respawnFromDeath(state: GameState): GameState {
  if (!state.deathReport) return state;
  const stats = getPlayerCombatStats(state);
  return {
    ...state,
    deathReport: null,
    currentHp: stats.maxHp,
    currentQi: Math.max(state.currentQi ?? 0, Math.round(stats.maxQi * 0.5)),
    currentQiBarrier: 0,
    qiBarrierShatterCooldownMs: 0,
    qiBarrierRebuilding: false,
  };
}
