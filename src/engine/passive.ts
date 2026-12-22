import {
  BEAST_LAND_UNLOCKS,
  FARM_PLOT_UNLOCKS,
  getCompanionBeast,
  getFarmingCrop,
  getTamedBeast,
} from '../data/passive';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { SKILLS } from '../data/skills';
import {
  BeastEnclosureState,
  FarmingPlotState,
  GameEvent,
  GameState,
} from '../types/game';
import {
  getMaxInventorySlots,
  getShopBonuses,
  getSkillEquipmentStats,
  getSkillLevel,
} from './modifiers';
import { addItemToInventory, removeItemFromInventory } from './state';
import { levelFromXp } from './xp';

export function createInitialFarmingPlots(): FarmingPlotState[] {
  return FARM_PLOT_UNLOCKS.map((def) => ({
    plotId: def.id,
    unlocked: def.id === 0,
    cropId: null,
    elapsedSeconds: 0,
    fertilized: false,
  }));
}

export function createInitialBeastEnclosures(): BeastEnclosureState[] {
  return BEAST_LAND_UNLOCKS.map((def) => ({
    landId: def.id,
    unlocked: def.id === 0,
    beastId: null,
    elapsedSeconds: 0,
    bondPct: 100,
    fed: true,
    storedYieldQty: 0,
    storedStones: 0,
    storedXp: 0,
  }));
}

function awardPassiveSkillXp(
  skills: GameState['skills'],
  skillId: 'farming' | 'beastTaming',
  amount: number,
  events: GameEvent[]
): GameState['skills'] {
  if (amount <= 0) return skills;
  const prev = skills[skillId];
  const prevLvl = levelFromXp(prev.xp);
  const nextXp = prev.xp + amount;
  const nextLvl = levelFromXp(nextXp);
  if (nextLvl > prevLvl) {
    events.push({
      id: `lvl-${skillId}-${nextLvl}-${Date.now()}-${Math.random()}`,
      kind: 'level_up',
      title: `${SKILLS[skillId].name} reached Level ${nextLvl}!`,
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

export function hasActivePassiveWork(state: GameState): boolean {
  return (
    state.farmingPlots.some((p) => p.unlocked && p.cropId) ||
    state.beastEnclosures.some((e) => e.unlocked && e.beastId)
  );
}

export function tickPassiveSkills(
  state: GameState,
  deltaMs: number,
  rng: () => number
): GameState {
  const dtSec = deltaMs / 1000;
  if (dtSec <= 0 || !hasActivePassiveWork(state)) return state;

  const farmGear = getSkillEquipmentStats(state, 'farming');
  const tameGear = getSkillEquipmentStats(state, 'beastTaming');
  const shop = getShopBonuses(state);
  const farmSpeedMult = 1 + (farmGear.skillSpeedBonus + shop.passiveSpeedPct.farming) / 100;
  const tameSpeedMult = 1 + (tameGear.skillSpeedBonus + shop.passiveSpeedPct.beastTaming) / 100;

  let farmingChanged = false;
  const nextPlots = state.farmingPlots.map((plot) => {
    if (!plot.unlocked || !plot.cropId) return plot;
    const crop = getFarmingCrop(plot.cropId);
    if (!crop) return plot;
    if (plot.elapsedSeconds >= crop.growTimeSeconds) return plot;

    farmingChanged = true;
    const growthDelta = dtSec * farmSpeedMult * (plot.fertilized ? 1.25 : 1);
    return {
      ...plot,
      elapsedSeconds: Math.min(crop.growTimeSeconds, plot.elapsedSeconds + growthDelta),
    };
  });

  let beastsChanged = false;
  let inventory = state.inventory;
  const nextEnclosures = state.beastEnclosures.map((enc) => {
    if (!enc.unlocked || !enc.beastId) return enc;
    const beast = getTamedBeast(enc.beastId);
    if (!beast) return enc;

    beastsChanged = true;
    // Slight bond decay over hours (~3% per hour)
    const nextBond = Math.max(55, enc.bondPct - dtSec * 0.0008);
    const speedFactor = (enc.fed ? 1 : 0.5) * tameSpeedMult * (nextBond / 100);
    let elapsed = enc.elapsedSeconds + dtSec * speedFactor;
    let storedYieldQty = enc.storedYieldQty;
    let storedStones = enc.storedStones;
    let storedXp = enc.storedXp;
    let fed = enc.fed;

    let cycles = 0;
    while (elapsed >= beast.cycleSeconds && cycles < 200) {
      elapsed -= beast.cycleSeconds;
      cycles++;

      const baseQty =
        beast.produceMin +
        Math.floor(rng() * (beast.produceMax - beast.produceMin + 1));
      const bonusDouble = rng() * 100 < tameGear.doubleYieldBonus ? 2 : 1;
      storedYieldQty += baseQty * bonusDouble;

      const stones =
        beast.bonusStones[0] +
        Math.floor(rng() * (beast.bonusStones[1] - beast.bonusStones[0] + 1));
      storedStones += stones;
      storedXp += Math.round(beast.xpPerCycle * (1 + tameGear.xpBonusPct / 100));

      // Attempt to consume feed for the next cycle
      const feedOwned = inventory[beast.feedItemId] ?? 0;
      if (feedOwned >= beast.feedQtyPerCycle) {
        inventory = removeItemFromInventory(
          inventory,
          beast.feedItemId,
          beast.feedQtyPerCycle
        );
        fed = true;
      } else {
        fed = false;
      }
    }

    // If unfed and feed just became available in inventory, feed automatically!
    if (!fed && (inventory[beast.feedItemId] ?? 0) >= beast.feedQtyPerCycle) {
      inventory = removeItemFromInventory(inventory, beast.feedItemId, beast.feedQtyPerCycle);
      fed = true;
    }

    return {
      ...enc,
      elapsedSeconds: elapsed,
      bondPct: nextBond,
      fed,
      storedYieldQty,
      storedStones,
      storedXp,
    };
  });

  if (!farmingChanged && !beastsChanged) return state;

  return {
    ...state,
    inventory,
    farmingPlots: farmingChanged ? nextPlots : state.farmingPlots,
    beastEnclosures: beastsChanged ? nextEnclosures : state.beastEnclosures,
  };
}

// === SPIRIT FARMING ACTIONS ===
export function unlockFarmPlot(
  state: GameState,
  plotId: number
): { state: GameState; error?: string } {
  const def = FARM_PLOT_UNLOCKS.find((p) => p.id === plotId);
  const plot = state.farmingPlots[plotId];
  if (!def || !plot) return { state, error: 'Plot not found.' };
  if (plot.unlocked) return { state };
  if (getSkillLevel(state, 'farming') < def.levelReq) {
    return { state, error: `Requires Spirit Farming Lv ${def.levelReq}.` };
  }
  if (state.spiritStones < def.costStones) {
    return { state, error: 'Not enough Spirit Stones.' };
  }

  return {
    state: {
      ...state,
      spiritStones: state.spiritStones - def.costStones,
      farmingPlots: state.farmingPlots.map((p) =>
        p.plotId === plotId ? { ...p, unlocked: true } : p
      ),
    },
  };
}

export function buyFarmingSeeds(
  state: GameState,
  cropId: string,
  qty: number
): { state: GameState; error?: string } {
  const crop = getFarmingCrop(cropId);
  if (!crop) return { state, error: 'Crop not found.' };
  if (!isWorldRealmUnlocked(state.worldRealm, crop.worldRealm)) {
    return { state, error: `Ascend to ${WORLD_REALMS[crop.worldRealm].name} first.` };
  }
  const amount = Math.max(1, Math.floor(qty));
  const totalCost = crop.seedCostStones * amount;
  if (state.spiritStones < totalCost) {
    return { state, error: 'Not enough Spirit Stones.' };
  }
  const added = addItemToInventory(
    state.inventory,
    crop.seedItemId,
    amount,
    getMaxInventorySlots(state)
  );
  if (!added.added) return { state, error: 'Spatial Ring is full.' };

  return {
    state: {
      ...state,
      spiritStones: state.spiritStones - totalCost,
      inventory: added.inventory,
    },
  };
}

export function plantFarmPlot(
  state: GameState,
  plotId: number,
  cropId: string
): { state: GameState; error?: string } {
  const plot = state.farmingPlots[plotId];
  const crop = getFarmingCrop(cropId);
  if (!plot || !plot.unlocked) return { state, error: 'Plot is locked.' };
  if (plot.cropId) return { state, error: 'Plot already has a crop growing.' };
  if (!crop) return { state, error: 'Unknown crop.' };
  if (!isWorldRealmUnlocked(state.worldRealm, crop.worldRealm)) {
    return { state, error: `Requires ${WORLD_REALMS[crop.worldRealm].name}.` };
  }
  if (getSkillLevel(state, 'farming') < crop.levelReq) {
    return { state, error: `Requires Spirit Farming Lv ${crop.levelReq}.` };
  }
  if ((state.inventory[crop.seedItemId] ?? 0) < 1) {
    return { state, error: `No seeds owned for ${crop.name}.` };
  }

  return {
    state: {
      ...state,
      inventory: removeItemFromInventory(state.inventory, crop.seedItemId, 1),
      farmingPlots: state.farmingPlots.map((p) =>
        p.plotId === plotId
          ? { ...p, cropId: crop.id, elapsedSeconds: 0, fertilized: false }
          : p
      ),
    },
  };
}

export function plantAllEmptyPlots(
  state: GameState,
  cropId: string
): { state: GameState; plantedCount: number; error?: string } {
  let cur = state;
  let plantedCount = 0;
  for (const plot of state.farmingPlots) {
    if (plot.unlocked && !plot.cropId) {
      const res = plantFarmPlot(cur, plot.plotId, cropId);
      if (res.error) {
        if (plantedCount === 0) return { state, plantedCount: 0, error: res.error };
        break;
      }
      cur = res.state;
      plantedCount++;
    }
  }
  return { state: cur, plantedCount };
}

export function harvestFarmPlots(
  state: GameState,
  targetPlotId?: number,
  rng: () => number = Math.random
): { state: GameState; harvestedCount: number; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const farmGear = getSkillEquipmentStats(state, 'farming');
  const shop = getShopBonuses(state);
  const maxSlots = getMaxInventorySlots(state);

  let inventory = state.inventory;
  let skills = state.skills;
  let harvestedCount = 0;
  const itemsObtained = { ...state.stats.itemsObtained };

  const nextPlots = state.farmingPlots.map((plot) => {
    if (targetPlotId !== undefined && plot.plotId !== targetPlotId) return plot;
    if (!plot.unlocked || !plot.cropId) return plot;
    const crop = getFarmingCrop(plot.cropId);
    if (!crop || plot.elapsedSeconds < crop.growTimeSeconds) return plot;

    const baseQty =
      crop.minYield + Math.floor(rng() * (crop.maxYield - crop.minYield + 1));
    const bonusMult =
      rng() * 100 < farmGear.doubleYieldBonus + shop.passiveDoublePct.farming ? 2 : 1;
    const totalQty = baseQty * bonusMult;

    const added = addItemToInventory(inventory, crop.harvestItemId, totalQty, maxSlots);
    if (!added.added) return plot;

    inventory = added.inventory;
    itemsObtained[crop.harvestItemId] = (itemsObtained[crop.harvestItemId] ?? 0) + totalQty;

    // 35% chance to recover a seed on harvest
    if (rng() < 0.35) {
      const seedRes = addItemToInventory(inventory, crop.seedItemId, 1, maxSlots);
      if (seedRes.added) inventory = seedRes.inventory;
    }

    const xpGain = Math.round(crop.xp * (1 + farmGear.xpBonusPct / 100));
    skills = awardPassiveSkillXp(skills, 'farming', xpGain, events);
    harvestedCount++;

    return {
      ...plot,
      cropId: null,
      elapsedSeconds: 0,
      fertilized: false,
    };
  });

  if (harvestedCount === 0) return { state, harvestedCount: 0, events: [] };

  return {
    state: {
      ...state,
      inventory,
      skills,
      farmingPlots: nextPlots,
      stats: {
        ...state.stats,
        totalCropsHarvested: state.stats.totalCropsHarvested + harvestedCount,
        itemsObtained,
      },
    },
    harvestedCount,
    events,
  };
}

// === BEAST TAMING ACTIONS ===
export function unlockBeastLand(
  state: GameState,
  landId: number
): { state: GameState; error?: string } {
  const def = BEAST_LAND_UNLOCKS.find((l) => l.id === landId);
  const enc = state.beastEnclosures[landId];
  if (!def || !enc) return { state, error: 'Sanctuary land not found.' };
  if (enc.unlocked) return { state };
  if (getSkillLevel(state, 'beastTaming') < def.levelReq) {
    return { state, error: `Requires Beast Taming Lv ${def.levelReq}.` };
  }
  if (state.spiritStones < def.costStones) {
    return { state, error: 'Not enough Spirit Stones.' };
  }

  return {
    state: {
      ...state,
      spiritStones: state.spiritStones - def.costStones,
      beastEnclosures: state.beastEnclosures.map((e) =>
        e.landId === landId ? { ...e, unlocked: true } : e
      ),
    },
  };
}

export function assignBeastToLand(
  state: GameState,
  landId: number,
  beastId: string | null
): { state: GameState; error?: string } {
  const enc = state.beastEnclosures[landId];
  if (!enc || !enc.unlocked) return { state, error: 'Land is locked.' };

  if (beastId === null) {
    return {
      state: {
        ...state,
        beastEnclosures: state.beastEnclosures.map((e) =>
          e.landId === landId
            ? { ...e, beastId: null, elapsedSeconds: 0, storedYieldQty: 0, storedStones: 0, storedXp: 0 }
            : e
        ),
      },
    };
  }

  const beast = getTamedBeast(beastId);
  if (!beast) return { state, error: 'Spirit beast not found.' };
  if (!isWorldRealmUnlocked(state.worldRealm, beast.worldRealm)) {
    return { state, error: `Ascend to ${WORLD_REALMS[beast.worldRealm].name} first.` };
  }
  if (getSkillLevel(state, 'beastTaming') < beast.levelReq) {
    return { state, error: `Requires Beast Taming Lv ${beast.levelReq}.` };
  }
  if (state.spiritStones < beast.tameCostStones) {
    return { state, error: `Requires ${beast.tameCostStones} Spirit Stones to establish enclosure.` };
  }

  return {
    state: {
      ...state,
      spiritStones: state.spiritStones - beast.tameCostStones,
      beastEnclosures: state.beastEnclosures.map((e) =>
        e.landId === landId
          ? {
              ...e,
              beastId: beast.id,
              elapsedSeconds: 0,
              bondPct: 100,
              fed: true,
              storedYieldQty: 0,
              storedStones: 0,
              storedXp: 0,
            }
          : e
      ),
    },
  };
}

export function bondAllBeasts(state: GameState): { state: GameState; bondedCount: number } {
  let bondedCount = 0;
  const next = state.beastEnclosures.map((e) => {
    if (!e.unlocked || !e.beastId || e.bondPct >= 99.5) return e;
    bondedCount++;
    return { ...e, bondPct: 100 };
  });
  if (bondedCount === 0) return { state, bondedCount: 0 };
  return {
    state: {
      ...state,
      beastEnclosures: next,
    },
    bondedCount,
  };
}

export function collectBeastEnclosures(
  state: GameState,
  targetLandId?: number
): { state: GameState; collectedCount: number; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const maxSlots = getMaxInventorySlots(state);
  let inventory = state.inventory;
  let spiritStones = state.spiritStones;
  let totalStonesAdded = 0;
  let skills = state.skills;
  let collectedCount = 0;
  const itemsObtained = { ...state.stats.itemsObtained };

  const nextEnclosures = state.beastEnclosures.map((enc) => {
    if (targetLandId !== undefined && enc.landId !== targetLandId) return enc;
    if (!enc.unlocked || !enc.beastId) return enc;
    if (enc.storedYieldQty <= 0 && enc.storedStones <= 0 && enc.storedXp <= 0) return enc;

    const beast = getTamedBeast(enc.beastId);
    if (!beast) return enc;

    if (enc.storedYieldQty > 0) {
      const added = addItemToInventory(
        inventory,
        beast.produceItemId,
        enc.storedYieldQty,
        maxSlots
      );
      if (!added.added) return enc;
      inventory = added.inventory;
      itemsObtained[beast.produceItemId] =
        (itemsObtained[beast.produceItemId] ?? 0) + enc.storedYieldQty;
    }

    spiritStones += enc.storedStones;
    totalStonesAdded += enc.storedStones;
    skills = awardPassiveSkillXp(skills, 'beastTaming', enc.storedXp, events);
    collectedCount++;

    return {
      ...enc,
      storedYieldQty: 0,
      storedStones: 0,
      storedXp: 0,
    };
  });

  if (collectedCount === 0) return { state, collectedCount: 0, events: [] };

  return {
    state: {
      ...state,
      inventory,
      spiritStones,
      skills,
      beastEnclosures: nextEnclosures,
      stats: {
        ...state.stats,
        totalSpiritStonesEarned: state.stats.totalSpiritStonesEarned + totalStonesAdded,
        totalBeastCollections: state.stats.totalBeastCollections + collectedCount,
        itemsObtained,
      },
    },
    collectedCount,
    events,
  };
}

// Bond a Tamed Battle Companion in Beast Taming (grants Companion item for Combat Companion slot!)
export function tameBattleCompanion(
  state: GameState,
  companionId: string
): { state: GameState; error?: string; events: GameEvent[] } {
  const def = getCompanionBeast(companionId);
  if (!def) return { state, error: 'Battle companion not found.', events: [] };
  if (!isWorldRealmUnlocked(state.worldRealm, def.worldRealm)) {
    return { state, error: 'Ascend to the required World Realm first.', events: [] };
  }
  if (getSkillLevel(state, 'beastTaming') < def.levelReq) {
    return { state, error: `Requires Beast Taming Lv ${def.levelReq}.`, events: [] };
  }
  if (state.spiritStones < def.costStones) {
    return { state, error: 'Not enough Spirit Stones.', events: [] };
  }
  for (const ing of def.inputs) {
    if ((state.inventory[ing.itemId] ?? 0) < ing.qty) {
      return { state, error: 'Insufficient bonding materials in your Spatial Ring.', events: [] };
    }
  }

  let nextInv = state.inventory;
  for (const ing of def.inputs) {
    nextInv = removeItemFromInventory(nextInv, ing.itemId, ing.qty);
  }

  const maxSlots = getMaxInventorySlots(state);
  const added = addItemToInventory(nextInv, def.itemId, 1, maxSlots);
  if (!added.added) {
    return { state, error: 'Spatial Ring is full.', events: [] };
  }

  const events: GameEvent[] = [];
  const tameGear = getSkillEquipmentStats(state, 'beastTaming');
  const xpGain = Math.round(def.xpReward * (1 + tameGear.xpBonusPct / 100));
  const nextSkills = awardPassiveSkillXp(state.skills, 'beastTaming', xpGain, events);

  return {
    state: {
      ...state,
      spiritStones: state.spiritStones - def.costStones,
      inventory: added.inventory,
      skills: nextSkills,
      stats: {
        ...state.stats,
        itemsObtained: {
          ...state.stats.itemsObtained,
          [def.itemId]: (state.stats.itemsObtained[def.itemId] ?? 0) + 1,
        },
      },
    },
    events,
  };
}
