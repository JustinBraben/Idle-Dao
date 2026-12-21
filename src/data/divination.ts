import { ConstellationDef } from '../types/game';

export const CONSTELLATIONS: ConstellationDef[] = [
  {
    id: 'const_azure_dragon',
    worldRealm: 'mortal',
    name: 'Azure Dragon of the East',
    subtitle: 'Mortal Star Chart - Growth & Vitality',
    levelReq: 1,
    xp: 24,
    baseIntervalMs: 3000,
    moteYield: 2,
    accentColor: '#34d399',
    modifiers: [
      { id: 'div_ad_essence', label: 'Path Essence Gained', stat: 'pathEssencePct', perRank: 3, maxRank: 5, moteCostBase: 8 },
      { id: 'div_ad_hp', label: 'Maximum Vitality', stat: 'maxHpPct', perRank: 2, maxRank: 5, moteCostBase: 10 },
      { id: 'div_ad_double', label: 'Double Gather Yield', stat: 'doubleYieldPct', perRank: 2, maxRank: 5, moteCostBase: 14 },
    ],
  },
  {
    id: 'const_white_tiger',
    worldRealm: 'mortal',
    name: 'White Tiger of the West',
    subtitle: 'Mortal Star Chart - Blade & Ferocity',
    levelReq: 15,
    xp: 52,
    baseIntervalMs: 3300,
    moteYield: 4,
    accentColor: '#60a5fa',
    modifiers: [
      { id: 'div_wt_atk', label: 'Combat Attack Power', stat: 'attackPct', perRank: 3, maxRank: 5, moteCostBase: 14 },
      { id: 'div_wt_loot', label: 'Combat Loot & Stones', stat: 'combatLootPct', perRank: 3, maxRank: 5, moteCostBase: 16 },
      { id: 'div_wt_haste', label: 'Global Skill Haste', stat: 'skillSpeedPct', perRank: 2, maxRank: 5, moteCostBase: 20 },
    ],
  },
  {
    id: 'const_vermilion_bird',
    worldRealm: 'mortal',
    name: 'Vermilion Bird of the South',
    subtitle: 'Mortal Star Chart - Flame & Alchemy',
    levelReq: 30,
    xp: 98,
    baseIntervalMs: 3600,
    moteYield: 7,
    accentColor: '#fb7185',
    modifiers: [
      { id: 'div_vb_pres', label: 'Artisan Preservation', stat: 'preservationPct', perRank: 2, maxRank: 5, moteCostBase: 22 },
      { id: 'div_vb_bt', label: 'Breakthrough Odds', stat: 'breakthroughPct', perRank: 2, maxRank: 5, moteCostBase: 28 },
      { id: 'div_vb_essence', label: 'Path Essence Gained', stat: 'pathEssencePct', perRank: 4, maxRank: 5, moteCostBase: 25 },
    ],
  },
  {
    id: 'const_black_tortoise',
    worldRealm: 'immortal',
    name: 'Black Tortoise of the North',
    subtitle: 'Immortal Star Chart - Endurance & Fortune',
    levelReq: 48,
    xp: 185,
    baseIntervalMs: 3900,
    moteYield: 14,
    accentColor: '#f5c85c',
    modifiers: [
      { id: 'div_bt_hp', label: 'Maximum Vitality', stat: 'maxHpPct', perRank: 4, maxRank: 5, moteCostBase: 40 },
      { id: 'div_bt_double', label: 'Double Yield Chance', stat: 'doubleYieldPct', perRank: 3, maxRank: 5, moteCostBase: 45 },
      { id: 'div_bt_pres', label: 'Artisan Preservation', stat: 'preservationPct', perRank: 3, maxRank: 5, moteCostBase: 45 },
    ],
  },
  {
    id: 'const_nine_lotus',
    worldRealm: 'immortal',
    name: 'Nine-Heavens Lotus Crown',
    subtitle: 'Immortal Star Chart - Law Resonance',
    levelReq: 64,
    xp: 315,
    baseIntervalMs: 4200,
    moteYield: 24,
    accentColor: '#fb923c',
    modifiers: [
      { id: 'div_nl_haste', label: 'Global Skill Haste', stat: 'skillSpeedPct', perRank: 3, maxRank: 5, moteCostBase: 70 },
      { id: 'div_nl_bt', label: 'Breakthrough Odds', stat: 'breakthroughPct', perRank: 2, maxRank: 5, moteCostBase: 85 },
      { id: 'div_nl_atk', label: 'Combat Attack Power', stat: 'attackPct', perRank: 4, maxRank: 5, moteCostBase: 75 },
    ],
  },
  {
    id: 'const_star_wheel',
    worldRealm: 'divine',
    name: 'Primordial Dao Star-Wheel',
    subtitle: 'Divine Star Chart - Cosmic Mastery',
    levelReq: 80,
    xp: 560,
    baseIntervalMs: 4600,
    moteYield: 45,
    accentColor: '#c084fc',
    modifiers: [
      { id: 'div_sw_essence', label: 'Path Essence Gained', stat: 'pathEssencePct', perRank: 6, maxRank: 5, moteCostBase: 140 },
      { id: 'div_sw_haste', label: 'Global Skill Haste', stat: 'skillSpeedPct', perRank: 3, maxRank: 5, moteCostBase: 160 },
      { id: 'div_sw_loot', label: 'Combat Loot & Stones', stat: 'combatLootPct', perRank: 5, maxRank: 5, moteCostBase: 150 },
    ],
  },
];

export function getConstellation(id: string): ConstellationDef | undefined {
  return CONSTELLATIONS.find((c) => c.id === id);
}

export function getDivinationUpgradeCost(moteCostBase: number, currentRank: number): number {
  return Math.round(moteCostBase * Math.pow(1.65, currentRank));
}
