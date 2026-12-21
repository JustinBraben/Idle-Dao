import {
  AreaSlaughterTask,
  SlaughterMasterDef,
  SlaughterTaskState,
  WorldRealmId,
} from '../types/game';
import { getMonstersByZone } from './combat';

export const SLAUGHTER_MASTERS: SlaughterMasterDef[] = [
  // ============================================
  // MORTAL REALM SLAUGHTER MASTERS (6 Areas)
  // ============================================
  {
    id: 'sm_outskirts',
    name: 'Elder Shen',
    zoneId: 'zone_outskirts',
    worldRealm: 'mortal',
    slaughterLevelReq: 1,
    extendCost: 25,
    rerollCost: 40,
    tokensPerKill: 4,
    completionTokens: 45,
    description: 'Oversees outer-sect patrols clearing feral beasts along the Mortal Outskirts.',
  },
  {
    id: 'sm_bamboo',
    name: 'Warden Lin',
    zoneId: 'zone_bamboo',
    worldRealm: 'mortal',
    slaughterLevelReq: 10,
    extendCost: 50,
    rerollCost: 80,
    tokensPerKill: 8,
    completionTokens: 90,
    description: 'Guards the Misty Bamboo Valley against venomous beasts and rogue cultivators.',
  },
  {
    id: 'sm_thicket',
    name: 'Huntress Mei',
    zoneId: 'zone_bamboo_thicket',
    worldRealm: 'mortal',
    slaughterLevelReq: 18,
    extendCost: 90,
    rerollCost: 140,
    tokensPerKill: 13,
    completionTokens: 150,
    description: 'Tracks swift predators stalking the Hidden Bamboo Thicket.',
  },
  {
    id: 'sm_ruins',
    name: 'Seer Gu',
    zoneId: 'zone_formation_ruins',
    worldRealm: 'mortal',
    slaughterLevelReq: 26,
    extendCost: 140,
    rerollCost: 220,
    tokensPerKill: 20,
    completionTokens: 230,
    description: 'Assigns disciples to dismantle ancient constructs within Sunken Formation Ruins.',
  },
  {
    id: 'sm_cavern',
    name: 'General Huo',
    zoneId: 'zone_crimson_cavern',
    worldRealm: 'mortal',
    slaughterLevelReq: 35,
    extendCost: 220,
    rerollCost: 340,
    tokensPerKill: 32,
    completionTokens: 360,
    description: 'Commands vanguard sweeps through the fiery Crimson Spirit Cavern.',
  },
  {
    id: 'sm_pagoda',
    name: 'Arbiter Yan',
    zoneId: 'zone_trial_pagoda',
    worldRealm: 'mortal',
    slaughterLevelReq: 44,
    extendCost: 320,
    rerollCost: 480,
    tokensPerKill: 48,
    completionTokens: 520,
    description: 'Tests elite mortal slayers against the Outer Sect Trial Pagoda.',
  },

  // ============================================
  // IMMORTAL REALM SLAUGHTER MASTERS (5 Areas)
  // ============================================
  {
    id: 'sm_sword_gorge',
    name: 'Sword-Elder Qin',
    zoneId: 'zone_sword_gorge',
    worldRealm: 'immortal',
    slaughterLevelReq: 50,
    extendCost: 450,
    rerollCost: 680,
    tokensPerKill: 75,
    completionTokens: 780,
    description: 'Issues immortal bounties to quell restless sword remnants in Shattered Sword Gorge.',
  },
  {
    id: 'sm_blood_gorge',
    name: 'Blood-Seer Mo',
    zoneId: 'zone_blood_gorge',
    worldRealm: 'immortal',
    slaughterLevelReq: 58,
    extendCost: 620,
    rerollCost: 920,
    tokensPerKill: 105,
    completionTokens: 1100,
    description: 'Purges blood-moon demons escaping the sealed Forbidden Gorge.',
  },
  {
    id: 'sm_jade_palace',
    name: 'Marshal Bai',
    zoneId: 'zone_jade_palace',
    worldRealm: 'immortal',
    slaughterLevelReq: 66,
    extendCost: 850,
    rerollCost: 1250,
    tokensPerKill: 145,
    completionTokens: 1550,
    description: 'Coordinates immortal palace trials across Jade Cloud Palace.',
  },
  {
    id: 'sm_sword_sanctum',
    name: 'Keeper Xuan',
    zoneId: 'zone_sword_sanctum',
    worldRealm: 'immortal',
    slaughterLevelReq: 73,
    extendCost: 1150,
    rerollCost: 1700,
    tokensPerKill: 200,
    completionTokens: 2150,
    description: 'Challenges ascendants to best the puppet marshals of Sunken Sword Sanctum.',
  },
  {
    id: 'sm_tribulation_peak',
    name: 'Thunder Lord Lei',
    zoneId: 'zone_tribulation_peak',
    worldRealm: 'immortal',
    slaughterLevelReq: 80,
    extendCost: 1500,
    rerollCost: 2200,
    tokensPerKill: 275,
    completionTokens: 2950,
    description: 'Tempers peak immortals atop Celestial Tribulation Peak.',
  },

  // ============================================
  // DIVINE REALM SLAUGHTER MASTERS (4 Areas)
  // ============================================
  {
    id: 'sm_abyssal_ruins',
    name: 'Rift-Hunter Cang',
    zoneId: 'zone_abyssal_ruins',
    worldRealm: 'divine',
    slaughterLevelReq: 85,
    extendCost: 2000,
    rerollCost: 3000,
    tokensPerKill: 380,
    completionTokens: 4100,
    description: 'Hunts spatial calamities pouring out of Abyssal Demon Ruins.',
  },
  {
    id: 'sm_astral_sanctum',
    name: 'Star-Watcher Luo',
    zoneId: 'zone_astral_sanctum',
    worldRealm: 'divine',
    slaughterLevelReq: 90,
    extendCost: 2600,
    rerollCost: 3900,
    tokensPerKill: 520,
    completionTokens: 5600,
    description: 'Directs divine strikes against rogue oracles and titans in Astral Rift Sanctum.',
  },
  {
    id: 'sm_star_sea',
    name: 'Sovereign Jing',
    zoneId: 'zone_star_sea',
    worldRealm: 'divine',
    slaughterLevelReq: 94,
    extendCost: 3400,
    rerollCost: 5000,
    tokensPerKill: 700,
    completionTokens: 7500,
    description: 'Commands celestial hunts across the Primordial Star Sea.',
  },
  {
    id: 'sm_endless_dao',
    name: 'Dao-Arbiter Wu',
    zoneId: 'zone_endless_dao',
    worldRealm: 'divine',
    slaughterLevelReq: 97,
    extendCost: 4500,
    rerollCost: 6800,
    tokensPerKill: 980,
    completionTokens: 10500,
    description: 'Issues supreme bounties before the Throne of the Endless Dao.',
  },
];

export const SLAUGHTER_MASTER_MAP: Record<string, SlaughterMasterDef> =
  SLAUGHTER_MASTERS.reduce((acc, m) => {
    acc[m.id] = m;
    return acc;
  }, {} as Record<string, SlaughterMasterDef>);

export function getSlaughterMaster(id: string): SlaughterMasterDef | undefined {
  return SLAUGHTER_MASTER_MAP[id];
}

export function getSlaughterMastersByRealm(worldRealm: WorldRealmId): SlaughterMasterDef[] {
  return SLAUGHTER_MASTERS.filter((m) => m.worldRealm === worldRealm);
}

export function generateAreaSlaughterTask(
  master: SlaughterMasterDef,
  slaughterLevel: number,
  rng: () => number = Math.random,
  excludeMonsterId?: string,
  preserveAutoSlaughter = false
): AreaSlaughterTask {
  const zoneMonsters = getMonstersByZone(master.zoneId);
  const candidates =
    zoneMonsters.length > 1 && excludeMonsterId
      ? zoneMonsters.filter((m) => m.id !== excludeMonsterId)
      : zoneMonsters;
  const pick = candidates[Math.floor(rng() * candidates.length)] ?? zoneMonsters[0];

  const baseCount =
    master.worldRealm === 'divine' ? 24 : master.worldRealm === 'immortal' ? 20 : 14;
  const targetCount =
    baseCount + Math.floor(rng() * 14) + Math.min(25, Math.floor(slaughterLevel / 4));
  const xpPerKill = Math.max(12, Math.round(pick.combatLevel * 4.5 + 10));
  const completionBonusXp = Math.round(xpPerKill * targetCount * 0.45);
  const completionBonusStones = Math.round(pick.spiritStones[1] * targetCount * 0.3);

  return {
    masterId: master.id,
    zoneId: master.zoneId,
    worldRealm: master.worldRealm,
    monsterId: pick.id,
    targetCount,
    killedCount: 0,
    xpPerKill,
    completionBonusXp,
    completionBonusStones,
    tokensPerKill: master.tokensPerKill,
    completionBonusTokens: master.completionTokens,
    autoSlaughter: preserveAutoSlaughter,
    extendedCount: 0,
  };
}

export function createInitialSlaughterTasks(
  slaughterLevel = 1,
  rng: () => number = () => 0.15
): Record<string, AreaSlaughterTask> {
  const map: Record<string, AreaSlaughterTask> = {};
  for (const master of SLAUGHTER_MASTERS) {
    map[master.id] = generateAreaSlaughterTask(master, slaughterLevel, rng);
  }
  return map;
}

export function toLegacySlaughterTask(task: AreaSlaughterTask): SlaughterTaskState {
  return {
    monsterId: task.monsterId,
    targetCount: task.targetCount,
    killedCount: task.killedCount,
    tier: task.worldRealm,
    xpPerKill: task.xpPerKill,
    completionBonusXp: task.completionBonusXp,
    completionBonusStones: task.completionBonusStones,
  };
}
