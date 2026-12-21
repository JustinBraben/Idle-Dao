import {
  CombatArrayAuraDef,
  CombatSkillId,
  CombatStance,
  FormationRole,
  SlaughterTaskState,
  WeaponStyle,
  WorldRealmId,
} from '../types/game';
import { MONSTERS } from './combat';

export const FORMATION_ROLE_META: Record<
  FormationRole,
  { label: string; color: string; bg: string; border: string }
> = {
  offensive: {
    label: 'Offensive',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.14)',
    border: 'rgba(251, 146, 60, 0.42)',
  },
  defensive: {
    label: 'Defensive',
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.14)',
    border: 'rgba(52, 211, 153, 0.42)',
  },
  utility: {
    label: 'Utility',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.42)',
  },
};

export const COMBAT_ARRAY_AURAS: CombatArrayAuraDef[] = [
  // === MORTAL FORMATIONS ===
  {
    id: 'aura_blade_intent',
    name: 'Sharp Blade Intent Array',
    role: 'offensive',
    subtitle: 'Mortal Offensive Formation',
    description: 'Hones physical, Qi, and talisman strikes (+12% Attack, +10% Might).',
    levelReq: 1,
    worldRealm: 'mortal',
    stoneDrainPerAttack: 2,
    xpPerDrain: 15,
    accentColor: '#fb923c',
    bonuses: { attackPct: 12, strengthPct: 10 },
  },
  {
    id: 'aura_iron_shell',
    name: 'Iron Shell Formation',
    role: 'defensive',
    subtitle: 'Mortal Defensive Formation',
    description: 'Channels ambient stones into a steady ward (+14% Armor & Evasion, +4% Base DR).',
    levelReq: 1,
    worldRealm: 'mortal',
    stoneDrainPerAttack: 2,
    xpPerDrain: 14,
    accentColor: '#34d399',
    bonuses: { defensePct: 14, damageReduction: 4 },
  },
  {
    id: 'aura_spirit_spring',
    name: 'Spirit Spring Gathering Array',
    role: 'utility',
    subtitle: 'Mortal Utility Formation',
    description: 'Draws stray spirit energy from every clash (+25% Qi Recovery, +15% Combat Loot & Stones).',
    levelReq: 1,
    worldRealm: 'mortal',
    stoneDrainPerAttack: 2,
    xpPerDrain: 14,
    accentColor: '#38bdf8',
    bonuses: { qiRegenPct: 25, combatLootPct: 15 },
  },
  {
    id: 'aura_swift_wind',
    name: 'Gale Meridian Formation',
    role: 'offensive',
    subtitle: 'Mortal Offensive Formation',
    description: 'Accelerates attack cadence and strike precision (+8% Speed, +5% Crit).',
    levelReq: 15,
    worldRealm: 'mortal',
    stoneDrainPerAttack: 4,
    xpPerDrain: 30,
    accentColor: '#f97316',
    bonuses: { attackSpeedPct: 8, critChance: 5 },
  },
  {
    id: 'aura_fortune_compass',
    name: 'Golden Fortune Compass Array',
    role: 'utility',
    subtitle: 'Mortal Utility Formation',
    description: 'Guides battle spoils and martial insight (+25% Combat Loot & Stones, +15% Combat XP).',
    levelReq: 24,
    worldRealm: 'mortal',
    stoneDrainPerAttack: 5,
    xpPerDrain: 44,
    accentColor: '#f5c85c',
    bonuses: { combatLootPct: 25, combatXpPct: 15 },
  },
  {
    id: 'aura_eight_trigrams',
    name: 'Eight-Trigram War Aura',
    role: 'defensive',
    subtitle: 'Mortal Defensive Formation',
    description: 'Rotating eight-gate citadel (+18% Armor & Evasion, +6% Base DR, +10% Attack).',
    levelReq: 30,
    worldRealm: 'mortal',
    stoneDrainPerAttack: 6,
    xpPerDrain: 58,
    accentColor: '#2dd4bf',
    bonuses: { attackPct: 10, defensePct: 18, damageReduction: 6 },
  },

  // === IMMORTAL FORMATIONS ===
  {
    id: 'aura_celestial_thunder',
    name: 'Celestial Thunder Array',
    role: 'offensive',
    subtitle: 'Immortal Offensive Formation',
    description: 'Crackling immortal formation (+26% Attack, +24% Might, +8% Crit).',
    levelReq: 48,
    worldRealm: 'immortal',
    stoneDrainPerAttack: 14,
    xpPerDrain: 145,
    accentColor: '#fb923c',
    bonuses: { attackPct: 26, strengthPct: 24, critChance: 8 },
  },
  {
    id: 'aura_astral_harmony',
    name: 'Astral Meridian Harmony Array',
    role: 'utility',
    subtitle: 'Immortal Utility Formation',
    description: 'Starlight conduits amplify cultivation gains (+35% Qi Recovery, +25% Combat XP, +20% Loot).',
    levelReq: 54,
    worldRealm: 'immortal',
    stoneDrainPerAttack: 16,
    xpPerDrain: 175,
    accentColor: '#38bdf8',
    bonuses: { qiRegenPct: 35, combatXpPct: 25, combatLootPct: 20 },
  },
  {
    id: 'aura_immortal_aegis',
    name: 'Immortal Lotus Aegis',
    role: 'defensive',
    subtitle: 'Immortal Defensive Formation',
    description: 'Celestial lotus petals disperse fatal damage (+30% Armor & Evasion, +10% Base DR).',
    levelReq: 60,
    worldRealm: 'immortal',
    stoneDrainPerAttack: 18,
    xpPerDrain: 210,
    accentColor: '#34d399',
    bonuses: { defensePct: 30, damageReduction: 10 },
  },

  // === DIVINE FORMATIONS ===
  {
    id: 'aura_primordial_domain',
    name: 'Primordial Star-Dao Domain',
    role: 'offensive',
    subtitle: 'Divine Offensive Formation',
    description: 'Unfolds a Divine battlefield domain (+35% Atk & Might, +12% Speed, +10% Crit, +8% DR).',
    levelReq: 78,
    worldRealm: 'divine',
    stoneDrainPerAttack: 45,
    xpPerDrain: 480,
    accentColor: '#c084fc',
    bonuses: {
      attackPct: 35,
      strengthPct: 35,
      attackSpeedPct: 12,
      critChance: 10,
      damageReduction: 8,
    },
  },
  {
    id: 'aura_dao_providence',
    name: 'Heavenly Providence Formation',
    role: 'utility',
    subtitle: 'Divine Utility Formation',
    description: 'Bends cosmic fortune in battle (+45% Qi Recovery, +35% Combat XP, +35% Loot & Stones).',
    levelReq: 82,
    worldRealm: 'divine',
    stoneDrainPerAttack: 40,
    xpPerDrain: 520,
    accentColor: '#f5c85c',
    bonuses: { qiRegenPct: 45, combatXpPct: 35, combatLootPct: 35 },
  },
];

export function getCombatArrayAura(id: string): CombatArrayAuraDef | undefined {
  return COMBAT_ARRAY_AURAS.find((a) => a.id === id);
}

/**
 * Multi-formation Resonance Strain multiplier:
 * - 1 active formation: 1.0x base Spirit Stone cost
 * - 2 active formations: 1.5x combined Spirit Stone cost (+50% strain surcharge)
 * - 3 active formations: 2.25x combined Spirit Stone cost (+125% triple-resonance strain)
 */
export function getFormationStrainMultiplier(activeCount: number): number {
  if (activeCount <= 1) return 1;
  if (activeCount === 2) return 1.5;
  return 2.25;
}

export function computeFormationStoneCost(
  auraIds: string[],
  stoneCostReductionPct = 0
): {
  baseSum: number;
  strainMult: number;
  strainedSum: number;
  finalCost: number;
} {
  let baseSum = 0;
  let validCount = 0;
  for (const id of auraIds) {
    const a = getCombatArrayAura(id);
    if (!a) continue;
    baseSum += a.stoneDrainPerAttack;
    validCount += 1;
  }
  if (validCount === 0 || baseSum <= 0) {
    return { baseSum: 0, strainMult: 1, strainedSum: 0, finalCost: 0 };
  }
  const strainMult = getFormationStrainMultiplier(validCount);
  const strainedSum = Math.ceil(baseSum * strainMult);
  const discountMult = Math.max(0.25, 1 - Math.min(75, stoneCostReductionPct) / 100);
  const finalCost = Math.max(1, Math.round(strainedSum * discountMult));
  return { baseSum, strainMult, strainedSum, finalCost };
}

// Stance options for each Main Hand weapon style (matching Image 3!)
export interface StanceOptionDef {
  stance: CombatStance;
  label: string;
  xpNote: string;
  effectNote: string;
  xpBreakdown: { skill: CombatSkillId; pct: number }[];
}

export const STANCES_BY_WEAPON_STYLE: Record<WeaponStyle, StanceOptionDef[]> = {
  physical: [
    {
      stance: 'aggressive',
      label: 'Aggressive',
      xpNote: 'Trains Might',
      effectNote: '+8% Physical Damage',
      xpBreakdown: [{ skill: 'might', pct: 100 }],
    },
    {
      stance: 'defensive',
      label: 'Defensive',
      xpNote: 'Splits Might & Fortitude',
      effectNote: '+8% Armor & Evasion',
      xpBreakdown: [
        { skill: 'might', pct: 50 },
        { skill: 'fortitude', pct: 50 },
      ],
    },
    {
      stance: 'bulwark',
      label: 'Bulwark',
      xpNote: 'Trains Fortitude',
      effectNote: '+14% Armor & Evasion',
      xpBreakdown: [{ skill: 'fortitude', pct: 100 }],
    },
  ],
  qi: [
    {
      stance: 'channeling',
      label: 'Channeling',
      xpNote: 'Trains Qi Arts',
      effectNote: '+8% Qi & Spell Power',
      xpBreakdown: [{ skill: 'qiArts', pct: 100 }],
    },
  ],
  talisman: [
    {
      stance: 'rapid',
      label: 'Rapid',
      xpNote: 'Trains Invocation',
      effectNote: '-12% Attack Interval',
      xpBreakdown: [{ skill: 'invocation', pct: 100 }],
    },
    {
      stance: 'accurate',
      label: 'Accurate',
      xpNote: 'Trains Invocation',
      effectNote: '+15% Talisman Accuracy',
      xpBreakdown: [{ skill: 'invocation', pct: 100 }],
    },
  ],
};

export function getDefaultStanceForWeaponStyle(style: WeaponStyle): CombatStance {
  return STANCES_BY_WEAPON_STYLE[style][0].stance;
}

export function isStanceValidForWeaponStyle(
  stance: CombatStance,
  style: WeaponStyle
): boolean {
  return STANCES_BY_WEAPON_STYLE[style].some((o) => o.stance === stance);
}

// Generate a Slaughter Path Bounty Task for the chosen realm tier
export function generateSlaughterTask(
  tier: WorldRealmId,
  slaughterLevel: number,
  rng: () => number = Math.random,
  excludeMonsterId?: string,
  unlockedZoneIds?: Set<string>
): SlaughterTaskState {
  const tierNonBoss = MONSTERS.filter((m) => m.worldRealm === tier && !m.isBoss);
  const unlockedTierNonBoss = unlockedZoneIds
    ? tierNonBoss.filter((m) => unlockedZoneIds.has(m.zoneId))
    : tierNonBoss;
  const candidates = unlockedTierNonBoss.length > 0 ? unlockedTierNonBoss : tierNonBoss;
  const filtered =
    candidates.length > 1 && excludeMonsterId
      ? candidates.filter((m) => m.id !== excludeMonsterId)
      : candidates;
  const fallbackPool = unlockedZoneIds
    ? MONSTERS.filter((m) => m.worldRealm === tier && unlockedZoneIds.has(m.zoneId))
    : MONSTERS.filter((m) => m.worldRealm === tier);
  const pool =
    filtered.length > 0
      ? filtered
      : fallbackPool.length > 0
        ? fallbackPool
        : MONSTERS.filter((m) => m.worldRealm === tier);
  const picked = pool[Math.floor(rng() * pool.length)] ?? MONSTERS[0];

  const baseCount = tier === 'divine' ? 14 : tier === 'immortal' ? 12 : 8;
  const targetCount = baseCount + Math.floor(rng() * 8) + Math.min(12, Math.floor(slaughterLevel / 8));
  const xpPerKill = Math.max(18, Math.round(picked.maxHp * 0.45 + picked.combatLevel * 6));
  const completionBonusXp = Math.round(xpPerKill * targetCount * 0.65);
  const completionBonusStones = Math.round(
    ((picked.spiritStones[0] + picked.spiritStones[1]) / 2) * targetCount * 0.9
  );

  return {
    monsterId: picked.id,
    targetCount,
    killedCount: 0,
    tier,
    xpPerKill,
    completionBonusXp,
    completionBonusStones,
  };
}
