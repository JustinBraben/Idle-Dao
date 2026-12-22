import {
  CombatSkillId,
  DaoPathId,
  GameState,
  MasteryRankId,
  SkillId,
  WorldRealmId,
} from '../types/game';
import { levelFromXp } from '../engine/xp';
import { BODY_TRAINING_METHODS } from './bodyRefining';
import { CONSTELLATIONS } from './divination';
import { ITEMS } from './items';
import { COMPANION_BEASTS, FARMING_CROPS, TAMED_BEASTS } from './passive';
import { isWorldRealmUnlocked } from './realms';
import { getRecipesBySkill } from './recipes';
import { getTotalSoulForgingLevel, PROJECTION_REALMS } from './soulForging';
import {
  getGatheringActions,
  getPathTrainingActions,
  PATH_BY_PATH_SKILL,
  SIDEBAR_COMBAT_SKILLS,
  SKILLS,
} from './skills';

export interface MasteryRankMeta {
  id: MasteryRankId;
  order: number;
  label: string;
  pointsRequired: number;
  pointsPerTask: number;
  color: string;
}

export const MASTERY_RANKS: MasteryRankMeta[] = [
  { id: 'initiate', order: 0, label: 'Initiate', pointsRequired: 0, pointsPerTask: 1, color: '#94a3b8' },
  { id: 'apprentice', order: 1, label: 'Apprentice', pointsRequired: 8, pointsPerTask: 2, color: '#4ade80' },
  { id: 'adept', order: 2, label: 'Adept', pointsRequired: 22, pointsPerTask: 3, color: '#38bdf8' },
  { id: 'master', order: 3, label: 'Master', pointsRequired: 45, pointsPerTask: 5, color: '#c084fc' },
  { id: 'grandmaster', order: 4, label: 'Grandmaster', pointsRequired: 78, pointsPerTask: 8, color: '#fb923c' },
  { id: 'saint', order: 5, label: 'Saint', pointsRequired: 120, pointsPerTask: 12, color: '#f5c85c' },
];

export const MASTERY_RANK_BY_ID: Record<MasteryRankId, MasteryRankMeta> =
  MASTERY_RANKS.reduce((acc, r) => {
    acc[r.id] = r;
    return acc;
  }, {} as Record<MasteryRankId, MasteryRankMeta>);

export interface MasteryGuildBonusEffect {
  skillXpPct?: number;
  speedPct?: number;
  doubleYieldPct?: number;
  preservationPct?: number;
  pathEssencePct?: number;
  breakthroughPct?: number;
  mentalResistance?: number;
  // Combat Guild bonuses
  maxHpPct?: number;
  foodHealPct?: number;
  attackPct?: number;
  strengthPct?: number;
  critDamagePct?: number;
  defensePct?: number;
  damageReduction?: number;
  critChance?: number;
  qiBarrierPct?: number;
  qiRegenPct?: number;
  qiMightPct?: number;
  talismanPreservationPct?: number;
  chainInvocationPct?: number;
  auraCostReductionPct?: number;
  formationPreservationPct?: number;
  slaughterTaskXpPct?: number;
  slaughterTokenPct?: number;
  combatLootPct?: number;
  puppetDamagePct?: number;
  combatSpeedPct?: number;
}

export interface MasteryRankUnlockDef {
  rank: Exclude<MasteryRankId, 'initiate'>;
  titleSuffix: string;
  perkLines: string[];
  effect: MasteryGuildBonusEffect;
}

export interface MasteryTaskDef {
  id: string;
  skill: SkillId;
  tier: MasteryRankId;
  worldRealm: WorldRealmId;
  title: string;
  conditions?: string[];
  target: number;
  getProgress: (state: GameState) => number;
}

export interface EvaluatedMasteryTask extends MasteryTaskDef {
  current: number;
  completed: boolean;
  pct: number;
  points: number;
}

export interface MasteryTierSummary {
  rank: MasteryRankMeta;
  completedCount: number;
  totalCount: number;
  pct: number;
  tasks: EvaluatedMasteryTask[];
}

export interface MasteryGuildSummary {
  skill: SkillId;
  guildTitle: string;
  rankTitle: string;
  nextRankTitle: string | null;
  points: number;
  currentRank: MasteryRankMeta;
  nextRank: MasteryRankMeta | null;
  pointsIntoNext: number;
  pointsNeededForNext: number;
  pctToNext: number;
  unlocks: (MasteryRankUnlockDef & { unlocked: boolean; fullTitle: string })[];
  byTier: Record<MasteryRankId, MasteryTierSummary>;
  totalCompleted: number;
  totalTasks: number;
  bonuses: MasteryGuildBonusEffect;
}

const GUILD_TITLE_NOUN: Record<SkillId, string> = {
  vitality: 'Vitality',
  might: 'Might',
  fortitude: 'Fortitude',
  qiArts: 'Qi Arts',
  invocation: 'Invocation',
  combatArrays: 'Formations',
  slaughterPath: 'Slaughterer',
  qiCultivation: 'Qi Cultivator',
  bodyCultivation: 'Body Refiner',
  soulCultivation: 'Soul Forger',
  farming: 'Spirit Gardener',
  beastTaming: 'Beast Tamer',
  herbalism: 'Herbalist',
  fishing: 'Spirit Angler',
  cooking: 'Spirit Chef',
  mining: 'Spirit Miner',
  forging: 'Artifact Smith',
  alchemy: 'Pill Alchemist',
  inscription: 'Talisman Scribe',
  arrays: 'Array',
  puppetry: 'Puppet',
  divination: 'Diviner',
};

const PREFIX_FIRST_GUILD_SKILLS: ReadonlySet<SkillId> = new Set(['arrays', 'puppetry']);

export function formatGuildRankTitle(skill: SkillId, rankLabel: string): string {
  const noun = GUILD_TITLE_NOUN[skill];
  return PREFIX_FIRST_GUILD_SKILLS.has(skill)
    ? `${noun} ${rankLabel}`
    : `${rankLabel} ${noun}`;
}

export function getSkillRankUnlocks(skill: SkillId): MasteryRankUnlockDef[] {
  const name = SKILLS[skill].name;
  const noun = GUILD_TITLE_NOUN[skill];

  // Combat Guilds (Overhauled for Reworked Combat System)
  if (skill === 'vitality') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: ['+10% Vitality XP', '+5% Maximum Vitality'], effect: { skillXpPct: 10, maxHpPct: 5 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+8% Maximum Vitality', '+10% Food & Pill Healing'], effect: { maxHpPct: 8, foodHealPct: 10 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+10% Maximum Vitality', '+12% Food & Pill Healing'], effect: { maxHpPct: 10, foodHealPct: 12 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+12% Maximum Vitality', '+10% Vitality XP'], effect: { maxHpPct: 12, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+18% Maximum Vitality', '+20% Food & Pill Healing'], effect: { maxHpPct: 18, foodHealPct: 20 } },
    ];
  }
  if (skill === 'might') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: ['+10% Might XP', '+8% Physical Accuracy'], effect: { skillXpPct: 10, attackPct: 8 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+12% Critical Damage', '+6% Physical Might'], effect: { critDamagePct: 12, strengthPct: 6 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+10% Physical Accuracy', '+5% Attack Speed'], effect: { attackPct: 10, combatSpeedPct: 5 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+18% Critical Damage', '+10% Might XP'], effect: { critDamagePct: 18, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+25% Critical Damage', '+15% Physical Might'], effect: { critDamagePct: 25, strengthPct: 15 } },
    ];
  }
  if (skill === 'fortitude') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: ['+10% Fortitude XP', '+8% Flat Armor & Evasion'], effect: { skillXpPct: 10, defensePct: 8 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+2% Base Damage Reduction', '+10% Flat Armor & Evasion'], effect: { damageReduction: 2, defensePct: 10 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+3% Base Damage Reduction', '+8% Max Vitality'], effect: { damageReduction: 3, maxHpPct: 8 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+15% Flat Armor & Evasion', '+10% Fortitude XP'], effect: { defensePct: 15, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+5% Base Damage Reduction', '+20% Flat Armor & Evasion'], effect: { damageReduction: 5, defensePct: 20 } },
    ];
  }
  if (skill === 'qiArts') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: ['+10% Qi Arts XP', '+8% Qi Recovery Rate'], effect: { skillXpPct: 10, qiRegenPct: 8 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+10% Qi Might (Spell & Qi Dmg)', '+10% Max Qi Barrier'], effect: { qiMightPct: 10, qiBarrierPct: 10 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+12% Qi Recovery Rate', '+10% Spell Accuracy'], effect: { qiRegenPct: 12, attackPct: 10 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+15% Qi Might', '+15% Max Qi Barrier', '+10% Qi Arts XP'], effect: { qiMightPct: 15, qiBarrierPct: 15, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+22% Qi Might', '+20% Max Qi Barrier', '+15% Qi Recovery Rate'], effect: { qiMightPct: 22, qiBarrierPct: 20, qiRegenPct: 15 } },
    ];
  }
  if (skill === 'invocation') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: ['+10% Invocation XP', '+8% Talisman Preservation Chance'], effect: { skillXpPct: 10, talismanPreservationPct: 8 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+10% Talisman Preservation Chance', '+4% Attack Speed'], effect: { talismanPreservationPct: 10, combatSpeedPct: 4 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+12% Talisman Preservation Chance', '+10% Chain Invocation Chance'], effect: { talismanPreservationPct: 12, chainInvocationPct: 10 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+12% Talisman Accuracy & Power', '+10% Invocation XP'], effect: { attackPct: 12, strengthPct: 12, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+15% Chain Invocation Chance', '+15% Talisman Preservation Chance'], effect: { chainInvocationPct: 15, talismanPreservationPct: 15 } },
    ];
  }
  if (skill === 'combatArrays') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: ['+10% Formations XP', '-10% Formation Spirit Stone Cost'], effect: { skillXpPct: 10, auraCostReductionPct: 10 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['-10% Formation Spirit Stone Cost', '+10% Formation Use Preservation', '+8% Armor & Evasion'], effect: { auraCostReductionPct: 10, formationPreservationPct: 10, defensePct: 8 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['-15% Formation Spirit Stone Cost', '+10% Formation Use Preservation', '+8% Attack Power'], effect: { auraCostReductionPct: 15, formationPreservationPct: 10, attackPct: 8 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+10% Attack & Armor', '+10% Formations XP', '+10% Formation Use Preservation'], effect: { attackPct: 10, defensePct: 10, skillXpPct: 10, formationPreservationPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['-20% Formation Spirit Stone Cost', '+15% Formation Use Preservation', '+14% Attack & Armor'], effect: { auraCostReductionPct: 20, formationPreservationPct: 15, attackPct: 14, defensePct: 14 } },
    ];
  }
  if (skill === 'slaughterPath') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: ['+10% Slaughter Task XP', '+10% Slaughter Tokens'], effect: { slaughterTaskXpPct: 10, slaughterTokenPct: 10 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+12% Combat Loot & Stones', '+15% Slaughter Tokens'], effect: { combatLootPct: 12, slaughterTokenPct: 15 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+15% Slaughter Task XP', '+10% Attack Power'], effect: { slaughterTaskXpPct: 15, attackPct: 10 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+18% Combat Loot & Stones', '+20% Slaughter Tokens'], effect: { combatLootPct: 18, slaughterTokenPct: 20 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+25% Slaughter Task XP', '+25% Combat Loot & Stones', '+25% Slaughter Tokens'], effect: { slaughterTaskXpPct: 25, combatLootPct: 25, slaughterTokenPct: 25 } },
    ];
  }

  // Body Refining (Resource-intensive tempering; no bottlenecks)
  if (skill === 'bodyCultivation') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: [`+10% ${name} XP`, '+6% Material Preservation'], effect: { skillXpPct: 10, preservationPct: 6 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+10% Blood Essence Gained', '-5% Tempering Step & Cycle Time'], effect: { pathEssencePct: 10, speedPct: 5 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+8% Material Preservation', '-6% Tempering Step & Cycle Time'], effect: { preservationPct: 8, speedPct: 6 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+15% Blood Essence Gained', `+10% ${name} XP`], effect: { pathEssencePct: 15, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+12% Material Preservation', '+20% Blood Essence', '-8% Tempering Time'], effect: { preservationPct: 12, pathEssencePct: 20, speedPct: 8 } },
    ];
  }

  // Soul Forging
  if (skill === 'soulCultivation') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: ['+10% Soul Forging XP', '+8 Mental Resistance'], effect: { skillXpPct: 10, mentalResistance: 8 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['-6% Soul Forging Time', '+12 Mental Resistance'], effect: { speedPct: 6, mentalResistance: 12 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+12% Soul Forging XP', '+18 Mental Resistance'], effect: { skillXpPct: 12, mentalResistance: 18 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['-8% Soul Forging Time', '+24 Mental Resistance'], effect: { speedPct: 8, mentalResistance: 24 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+20% Soul Forging XP', '+36 Mental Resistance', '-10% Soul Forging Time'], effect: { skillXpPct: 20, mentalResistance: 36, speedPct: 10 } },
    ];
  }

  // Qi Cultivation
  if (skill === 'qiCultivation') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: [`+10% ${name} XP`], effect: { skillXpPct: 10 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+10% Path Essence Gained', '-5% Cycle Interval'], effect: { pathEssencePct: 10, speedPct: 5 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['+3% Breakthrough Odds', '-5% Cycle Interval'], effect: { breakthroughPct: 3, speedPct: 5 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+15% Path Essence Gained', `+10% ${name} XP`], effect: { pathEssencePct: 15, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['+5% Breakthrough Odds', '+20% Path Essence', '-8% Cycle Interval'], effect: { breakthroughPct: 5, pathEssencePct: 20, speedPct: 8 } },
    ];
  }

  // Passive Skills
  if (skill === 'farming' || skill === 'beastTaming') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: [`+10% ${name} XP`], effect: { skillXpPct: 10 } },
      { rank: 'adept', titleSuffix: noun, perkLines: ['+10% Passive Double Yield'], effect: { doubleYieldPct: 10 } },
      { rank: 'master', titleSuffix: noun, perkLines: ['-10% Passive Cycle Time'], effect: { speedPct: 10 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: ['+15% Passive Double Yield', `+10% ${name} XP`], effect: { doubleYieldPct: 15, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: ['-15% Passive Cycle Time', '+20% Passive Double Yield'], effect: { speedPct: 15, doubleYieldPct: 20 } },
    ];
  }

  // Gathering & Divination
  if (skill === 'herbalism' || skill === 'fishing' || skill === 'mining' || skill === 'divination') {
    return [
      { rank: 'apprentice', titleSuffix: noun, perkLines: [`+10% ${name} XP`], effect: { skillXpPct: 10 } },
      { rank: 'adept', titleSuffix: noun, perkLines: [`+8% Double Yield in ${name}`], effect: { doubleYieldPct: 8 } },
      { rank: 'master', titleSuffix: noun, perkLines: [`-8% Action Interval in ${name}`], effect: { speedPct: 8 } },
      { rank: 'grandmaster', titleSuffix: noun, perkLines: [`+12% Double Yield in ${name}`, `+10% ${name} XP`], effect: { doubleYieldPct: 12, skillXpPct: 10 } },
      { rank: 'saint', titleSuffix: noun, perkLines: [`-10% Action Interval in ${name}`, `+15% Double Yield`], effect: { speedPct: 10, doubleYieldPct: 15 } },
    ];
  }

  // Artisan Skills (Alchemy, Forging, Inscription, Cooking, Array Engraving, Puppetry)
  return [
    { rank: 'apprentice', titleSuffix: noun, perkLines: [`+10% ${name} XP`], effect: { skillXpPct: 10 } },
    { rank: 'adept', titleSuffix: noun, perkLines: [`+6% Output Doubling in ${name}`, `+6% Input Preservation in ${name}`], effect: { doubleYieldPct: 6, preservationPct: 6 } },
    { rank: 'master', titleSuffix: noun, perkLines: [`-8% Action Interval in ${name}`, `+8% Input Preservation`], effect: { speedPct: 8, preservationPct: 8 } },
    { rank: 'grandmaster', titleSuffix: noun, perkLines: [`+10% Output Doubling in ${name}`, `+10% ${name} XP`], effect: { doubleYieldPct: 10, skillXpPct: 10 } },
    { rank: 'saint', titleSuffix: noun, perkLines: [`-10% Action Interval`, `+12% Preservation`, `+12% Output Doubling`], effect: { speedPct: 10, preservationPct: 12, doubleYieldPct: 12 } },
  ];
}

// =========================================================================
// TASK GENERATORS FOR ALL 23 SKILLS (Ungated: Any rank can finish any task!)
// =========================================================================
const LEVEL_MILESTONES: { tier: MasteryRankId; level: number }[] = [
  { tier: 'initiate', level: 10 },
  { tier: 'apprentice', level: 25 },
  { tier: 'adept', level: 45 },
  { tier: 'master', level: 65 },
  { tier: 'grandmaster', level: 85 },
  { tier: 'saint', level: 99 },
];

function buildCombatTasks(skill: CombatSkillId): MasteryTaskDef[] {
  const tasks: MasteryTaskDef[] = [];
  const meta = SKILLS[skill];

  // Skill Level tasks across all 6 tiers
  for (const lm of LEVEL_MILESTONES) {
    tasks.push({
      id: `mt_${skill}_lvl_${lm.level}`,
      skill,
      tier: lm.tier,
      worldRealm: 'mortal',
      title: `Reach ${meta.name} Level ${lm.level}`,
      target: lm.level,
      getProgress: (s) => levelFromXp(s.skills[skill].xp),
    });
  }

  const styleMap: Partial<Record<CombatSkillId, { style: 'physical' | 'qi' | 'talisman'; label: string }>> = {
    might: { style: 'physical', label: 'Physical' },
    qiArts: { style: 'qi', label: 'Qi Arts' },
    invocation: { style: 'talisman', label: 'Invocation' },
  };

  const styleInfo = styleMap[skill];
  if (styleInfo) {
    const st = styleInfo.style;
    const lbl = styleInfo.label;
    // Overall style kill tasks
    const volTiers: { tier: MasteryRankId; count: number; realm: WorldRealmId }[] = [
      { tier: 'initiate', count: 15, realm: 'mortal' },
      { tier: 'apprentice', count: 60, realm: 'mortal' },
      { tier: 'adept', count: 200, realm: 'mortal' },
      { tier: 'master', count: 600, realm: 'mortal' },
      { tier: 'grandmaster', count: 1500, realm: 'mortal' },
      { tier: 'saint', count: 4000, realm: 'mortal' },
    ];
    for (const vt of volTiers) {
      tasks.push({
        id: `mt_${skill}_kills_${vt.count}`,
        skill,
        tier: vt.tier,
        worldRealm: vt.realm,
        title: `Slay ${vt.count.toLocaleString()} Enemies using ${lbl} Combat Style`,
        conditions: [`Active Combat Style is ${lbl}`],
        target: vt.count,
        getProgress: (s) => s.stats.combatKillsByStyle[st] ?? 0,
      });
    }

    // Conditioned Combat-Level & Enemy-Style Tasks (Melvor Idle 2 Image 2 style!)
    const conditioned: {
      tier: MasteryRankId;
      count: number;
      key: string;
      conds: string[];
      realm: WorldRealmId;
    }[] = [
      {
        tier: 'initiate',
        count: 10,
        key: `${st}:lvl_1_15`,
        conds: ['Enemy Combat Level is 1–15', `Active Combat Style is ${lbl}`],
        realm: 'mortal',
      },
      {
        tier: 'apprentice',
        count: 35,
        key: `${st}:vs_physical`,
        conds: ['Enemy is using Physical Combat Style', `Active Combat Style is ${lbl}`],
        realm: 'mortal',
      },
      {
        tier: 'apprentice',
        count: 30,
        key: `${st}:lvl_16_35`,
        conds: ['Enemy Combat Level is 16–35', `Active Combat Style is ${lbl}`],
        realm: 'mortal',
      },
      {
        tier: 'adept',
        count: 50,
        key: `${st}:vs_qi`,
        conds: ['Enemy is using Qi Arts Combat Style', `Active Combat Style is ${lbl}`],
        realm: 'mortal',
      },
      {
        tier: 'adept',
        count: 45,
        key: `${st}:lvl_36_55`,
        conds: ['Enemy Combat Level is 36–55', `Active Combat Style is ${lbl}`],
        realm: 'mortal',
      },
      {
        tier: 'master',
        count: 60,
        key: `${st}:zone_slaughter_zones`,
        conds: ['Fighting in Slaughter Realm', `Active Combat Style is ${lbl}`],
        realm: 'mortal',
      },
      {
        tier: 'master',
        count: 45,
        key: `${st}:zone_forbidden_realms`,
        conds: ['Fighting in Forbidden Realms', `Active Combat Style is ${lbl}`],
        realm: 'mortal',
      },
      {
        tier: 'grandmaster',
        count: 80,
        key: `${st}:lvl_56_75`,
        conds: ['Enemy Combat Level is 56–75', `Active Combat Style is ${lbl}`],
        realm: 'immortal',
      },
      {
        tier: 'grandmaster',
        count: 60,
        key: `${st}:boss`,
        conds: ['Enemy is a Trial Boss', `Active Combat Style is ${lbl}`],
        realm: 'mortal',
      },
      {
        tier: 'saint',
        count: 120,
        key: `${st}:lvl_76_99`,
        conds: ['Enemy Combat Level is 76–99', `Active Combat Style is ${lbl}`],
        realm: 'divine',
      },
    ];
    for (const c of conditioned) {
      tasks.push({
        id: `mt_${skill}_cond_${c.key}_${c.count}`,
        skill,
        tier: c.tier,
        worldRealm: c.realm,
        title: `Slay ${c.count.toLocaleString()} Enemies using ${lbl} Style`,
        conditions: c.conds,
        target: c.count,
        getProgress: (s) => s.stats.combatKillsByKey[c.key] ?? 0,
      });
    }
  } else if (skill === 'vitality') {
    const totals: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 20 },
      { tier: 'apprentice', count: 100 },
      { tier: 'adept', count: 350 },
      { tier: 'master', count: 1000 },
      { tier: 'grandmaster', count: 2500 },
      { tier: 'saint', count: 6000 },
    ];
    for (const t of totals) {
      tasks.push({
        id: `mt_vitality_slay_${t.count}`,
        skill,
        tier: t.tier,
        worldRealm: 'mortal',
        title: `Survive and Slay ${t.count.toLocaleString()} Enemies in Combat`,
        target: t.count,
        getProgress: (s) => s.stats.totalMonstersSlain,
      });
    }
    const dmgTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 500 },
      { tier: 'apprentice', count: 5_000 },
      { tier: 'adept', count: 35_000 },
      { tier: 'master', count: 200_000 },
      { tier: 'grandmaster', count: 1_000_000 },
      { tier: 'saint', count: 5_000_000 },
    ];
    for (const dt of dmgTiers) {
      tasks.push({
        id: `mt_vitality_dmg_${dt.count}`,
        skill,
        tier: dt.tier,
        worldRealm: 'mortal',
        title: `Endure ${dt.count.toLocaleString()} Total Damage in Combat`,
        conditions: ['Damage taken to HP or Qi Barrier'],
        target: dt.count,
        getProgress: (s) => Math.floor(s.stats.totalDamageTaken ?? 0),
      });
    }
    const bossTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 3 },
      { tier: 'apprentice', count: 15 },
      { tier: 'adept', count: 50 },
      { tier: 'master', count: 150 },
      { tier: 'grandmaster', count: 400 },
      { tier: 'saint', count: 1000 },
    ];
    for (const bt of bossTiers) {
      tasks.push({
        id: `mt_vitality_boss_${bt.count}`,
        skill,
        tier: bt.tier,
        worldRealm: 'mortal',
        title: `Defeat ${bt.count.toLocaleString()} Trial Bosses`,
        conditions: ['Target is an Area or Sanctum Boss'],
        target: bt.count,
        getProgress: (s) => s.stats.bossKills ?? 0,
      });
    }
  } else if (skill === 'fortitude') {
    const defTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 15 },
      { tier: 'apprentice', count: 60 },
      { tier: 'adept', count: 200 },
      { tier: 'master', count: 550 },
      { tier: 'grandmaster', count: 1400 },
      { tier: 'saint', count: 3500 },
    ];
    for (const dt of defTiers) {
      tasks.push({
        id: `mt_fortitude_def_${dt.count}`,
        skill,
        tier: dt.tier,
        worldRealm: 'mortal',
        title: `Slay ${dt.count.toLocaleString()} Enemies in Defensive or Bulwark Stance`,
        conditions: ['Physical weapon in Defensive or Bulwark stance'],
        target: dt.count,
        getProgress: (s) => s.stats.defensiveKills ?? 0,
      });
    }
    const trialTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'apprentice', count: 20 },
      { tier: 'adept', count: 80 },
      { tier: 'master', count: 250 },
      { tier: 'grandmaster', count: 600 },
      { tier: 'saint', count: 1500 },
    ];
    for (const tt of trialTiers) {
      tasks.push({
        id: `mt_fortitude_trials_${tt.count}`,
        skill,
        tier: tt.tier,
        worldRealm: 'mortal',
        title: `Endure and Slay ${tt.count.toLocaleString()} Foes in Secret Trials`,
        conditions: ['Fighting in Secret Trials'],
        target: tt.count,
        getProgress: (s) => s.stats.combatKillsByKey['zone:secret_trials'] ?? 0,
      });
    }
  } else if (skill === 'combatArrays') {
    const auraTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 40 },
      { tier: 'apprentice', count: 200 },
      { tier: 'adept', count: 750 },
      { tier: 'master', count: 2200 },
      { tier: 'grandmaster', count: 6000 },
      { tier: 'saint', count: 15000 },
    ];
    for (const at of auraTiers) {
      tasks.push({
        id: `mt_combatArrays_hits_${at.count}`,
        skill,
        tier: at.tier,
        worldRealm: 'mortal',
        title: `Channel Active Combat Auras for ${at.count.toLocaleString()} Strikes`,
        conditions: ['At least 1 Combat Formation Aura toggled ON'],
        target: at.count,
        getProgress: (s) => s.stats.auraAttacksLanded ?? 0,
      });
    }
    const forbTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'apprentice', count: 20 },
      { tier: 'adept', count: 80 },
      { tier: 'master', count: 250 },
      { tier: 'grandmaster', count: 650 },
      { tier: 'saint', count: 1600 },
    ];
    for (const ft of forbTiers) {
      tasks.push({
        id: `mt_combatArrays_forb_${ft.count}`,
        skill,
        tier: ft.tier,
        worldRealm: 'mortal',
        title: `Clear ${ft.count.toLocaleString()} Foes inside Forbidden Realms`,
        conditions: ['Fighting in Forbidden Realms'],
        target: ft.count,
        getProgress: (s) => s.stats.combatKillsByKey['zone:forbidden_realms'] ?? 0,
      });
    }
  } else if (skill === 'slaughterPath') {
    const bountyTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 1 },
      { tier: 'apprentice', count: 5 },
      { tier: 'adept', count: 15 },
      { tier: 'master', count: 40 },
      { tier: 'grandmaster', count: 90 },
      { tier: 'saint', count: 200 },
    ];
    for (const bt of bountyTiers) {
      tasks.push({
        id: `mt_slaughter_tasks_${bt.count}`,
        skill,
        tier: bt.tier,
        worldRealm: 'mortal',
        title: `Complete ${bt.count.toLocaleString()} Slaughter Bounty Task${bt.count === 1 ? '' : 's'}`,
        target: bt.count,
        getProgress: (s) => s.stats.slaughterTasksCompleted,
      });
    }
    const zoneTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 15 },
      { tier: 'apprentice', count: 75 },
      { tier: 'adept', count: 250 },
      { tier: 'master', count: 700 },
      { tier: 'grandmaster', count: 1800 },
      { tier: 'saint', count: 4500 },
    ];
    for (const zt of zoneTiers) {
      tasks.push({
        id: `mt_slaughter_zone_${zt.count}`,
        skill,
        tier: zt.tier,
        worldRealm: 'mortal',
        title: `Slay ${zt.count.toLocaleString()} Enemies in the Slaughter Realm`,
        conditions: ['Fighting in Slaughter Realm'],
        target: zt.count,
        getProgress: (s) => s.stats.combatKillsByKey['zone:slaughter_zones'] ?? 0,
      });
    }
  }

  return tasks;
}

function buildSoulForgingTasks(): MasteryTaskDef[] {
  const tasks: MasteryTaskDef[] = [];
  for (const lm of LEVEL_MILESTONES) {
    tasks.push({
      id: `mt_soulCultivation_lvl_${lm.level}`,
      skill: 'soulCultivation',
      tier: lm.tier,
      worldRealm: lm.level > 80 ? 'divine' : lm.level > 50 ? 'immortal' : 'mortal',
      title: `Reach Soul Forging Level ${lm.level}`,
      target: lm.level,
      getProgress: (s) => getTotalSoulForgingLevel(s),
    });
  }

  // Inner Abyss milestones
  const abyssTiers: { tier: MasteryRankId; layer: number; realm: WorldRealmId }[] = [
    { tier: 'initiate', layer: 5, realm: 'mortal' },
    { tier: 'apprentice', layer: 11, realm: 'mortal' },
    { tier: 'adept', layer: 16, realm: 'immortal' },
    { tier: 'master', layer: 22, realm: 'immortal' },
    { tier: 'grandmaster', layer: 28, realm: 'divine' },
    { tier: 'saint', layer: 33, realm: 'divine' },
  ];
  for (const at of abyssTiers) {
    tasks.push({
      id: `mt_soul_abyss_layer_${at.layer}`,
      skill: 'soulCultivation',
      tier: at.tier,
      worldRealm: at.realm,
      title: `Clear Inner Abyss Layer ${at.layer}`,
      target: at.layer,
      getProgress: (s) => s.soulForging?.innerAbyss.highestLayerCleared ?? 0,
    });
  }

  // Projection milestones
  const chartTiers: { tier: MasteryRankId; tiles: number; realm: WorldRealmId }[] = [
    { tier: 'initiate', tiles: 10, realm: 'mortal' },
    { tier: 'apprentice', tiles: 36, realm: 'mortal' },
    { tier: 'adept', tiles: 75, realm: 'immortal' },
    { tier: 'master', tiles: 120, realm: 'immortal' },
    { tier: 'grandmaster', tiles: 165, realm: 'divine' },
    { tier: 'saint', tiles: 186, realm: 'divine' },
  ];
  for (const ct of chartTiers) {
    tasks.push({
      id: `mt_soul_projection_${ct.tiles}`,
      skill: 'soulCultivation',
      tier: ct.tier,
      worldRealm: ct.realm,
      title: `Complete ${ct.tiles} successful Soul Projections`,
      target: ct.tiles,
      getProgress: (s) => s.soulForging.successes,
    });
  }

  // Heart Demon milestones
  const willTiers: { tier: MasteryRankId; ticks: number; realm: WorldRealmId }[] = [
    { tier: 'initiate', ticks: 25, realm: 'mortal' },
    { tier: 'apprentice', ticks: 120, realm: 'mortal' },
    { tier: 'adept', ticks: 400, realm: 'immortal' },
    { tier: 'master', ticks: 1000, realm: 'immortal' },
    { tier: 'grandmaster', ticks: 2400, realm: 'divine' },
    { tier: 'saint', ticks: 5000, realm: 'divine' },
  ];
  for (const wt of willTiers) {
    tasks.push({
      id: `mt_soul_kills_${wt.ticks}`,
      skill: 'soulCultivation',
      tier: wt.tier,
      worldRealm: wt.realm,
      title: `Defeat ${wt.ticks.toLocaleString()} Heart Demons`,
      target: wt.ticks,
      getProgress: (s) => s.soulForging.innerAbyss.kills,
    });
  }

  // Secret realms require both paths.
  const secretRanks: Record<WorldRealmId, MasteryRankId> = { mortal: 'apprentice', immortal: 'master', divine: 'saint' };
  for (const mission of PROJECTION_REALMS.filter(m => m.key)) {
    tasks.push({
      id: `mt_soul_secret_${mission.id}`,
      skill: 'soulCultivation',
      tier: secretRanks[mission.realm],
      worldRealm: mission.realm,
      title: `Complete a projection in ${mission.name}`,
      target: 1,
      getProgress: (s) => Number(s.soulForging.completedMissions.includes(mission.id)),
    });
  }

  return tasks;
}

function buildPathTasks(skill: 'qiCultivation' | 'bodyCultivation' | 'soulCultivation'): MasteryTaskDef[] {
  if (skill === 'soulCultivation') return buildSoulForgingTasks();
  const tasks: MasteryTaskDef[] = [];
  const path: DaoPathId = PATH_BY_PATH_SKILL[skill];
  const meta = SKILLS[skill];

  for (const lm of LEVEL_MILESTONES) {
    tasks.push({
      id: `mt_${skill}_lvl_${lm.level}`,
      skill,
      tier: lm.tier,
      worldRealm: 'mortal',
      title: `Reach ${meta.name} Level ${lm.level}`,
      target: lm.level,
      getProgress: (s) => levelFromXp(s.skills[skill].xp),
    });
  }

  const cycleTiers: { tier: MasteryRankId; count: number }[] = [
    { tier: 'initiate', count: 25 },
    { tier: 'apprentice', count: 150 },
    { tier: 'adept', count: 600 },
    { tier: 'master', count: 2000 },
    { tier: 'grandmaster', count: 6000 },
    { tier: 'saint', count: 15000 },
  ];
  for (const ct of cycleTiers) {
    tasks.push({
      id: `mt_${skill}_cycles_${ct.count}`,
      skill,
      tier: ct.tier,
      worldRealm: 'mortal',
      title: `Complete ${ct.count.toLocaleString()} ${meta.name} Training Cycles`,
      target: ct.count,
      getProgress: (s) => s.stats.skillActionTotals[skill] ?? 0,
    });
  }

  // Path Stage Milestones
  const stageMilestones: { tier: MasteryRankId; stageIdx: number; label: string; realm: WorldRealmId }[] =
    path === 'cultivation'
      ? [
          { tier: 'initiate', stageIdx: 4, label: 'Qi Condensation 5', realm: 'mortal' },
          { tier: 'apprentice', stageIdx: 13, label: 'Foundation Establishment (Early)', realm: 'mortal' },
          { tier: 'adept', stageIdx: 17, label: 'Core Formation (Early)', realm: 'mortal' },
          { tier: 'master', stageIdx: 29, label: 'Void Refinement (Early)', realm: 'mortal' },
          { tier: 'grandmaster', stageIdx: 45, label: 'True Immortal (Early)', realm: 'immortal' },
          { tier: 'saint', stageIdx: 65, label: 'True God (Early)', realm: 'divine' },
        ]
      : [
          { tier: 'initiate', stageIdx: 3, label: 'First Major Realm (Peak)', realm: 'mortal' },
          { tier: 'apprentice', stageIdx: 4, label: 'Second Major Realm (Early)', realm: 'mortal' },
          { tier: 'adept', stageIdx: 12, label: 'Fourth Major Realm (Early)', realm: 'mortal' },
          { tier: 'master', stageIdx: 24, label: 'Seventh Major Realm (Early)', realm: 'mortal' },
          { tier: 'grandmaster', stageIdx: 36, label: 'Immortal Path Entry', realm: 'immortal' },
          { tier: 'saint', stageIdx: 56, label: 'Divine Path Entry', realm: 'divine' },
        ];
  for (const sm of stageMilestones) {
    tasks.push({
      id: `mt_${skill}_stage_${sm.stageIdx}`,
      skill,
      tier: sm.tier,
      worldRealm: sm.realm,
      title: path === 'body' ? `Advance to ${sm.label}` : `Break Through to ${sm.label}`,
      target: sm.stageIdx,
      getProgress: (s) => s.paths[path].stageIndex,
    });
  }

  // Specific technique / training method mastery tasks
  const arts =
    path === 'body'
      ? BODY_TRAINING_METHODS.map((m) => ({
          id: m.id,
          name: m.name,
          worldRealm: m.worldRealm,
        }))
      : getPathTrainingActions(path);
  const artTargets: { tier: MasteryRankId; count: number }[] = [
    { tier: 'initiate', count: 30 },
    { tier: 'apprentice', count: 120 },
    { tier: 'adept', count: 350 },
    { tier: 'master', count: 800 },
    { tier: 'grandmaster', count: 1500 },
    { tier: 'saint', count: 3000 },
  ];
  arts.forEach((art, idx) => {
    const spec = artTargets[Math.min(idx, artTargets.length - 1)];
    tasks.push({
      id: `mt_${skill}_art_${art.id}`,
      skill,
      tier: spec.tier,
      worldRealm: art.worldRealm,
      title: `Practice ${art.name} ${spec.count.toLocaleString()} times`,
      target: spec.count,
      getProgress: (s) => s.stats.actionCompletions[art.id] ?? 0,
    });
  });

  return tasks;
}

function buildGatheringTasks(skill: 'herbalism' | 'fishing' | 'mining'): MasteryTaskDef[] {
  const tasks: MasteryTaskDef[] = [];
  const meta = SKILLS[skill];
  const verb = skill === 'fishing' ? 'Catch' : skill === 'mining' ? 'Mine' : 'Gather';

  for (const lm of LEVEL_MILESTONES) {
    tasks.push({
      id: `mt_${skill}_lvl_${lm.level}`,
      skill,
      tier: lm.tier,
      worldRealm: 'mortal',
      title: `Reach ${meta.name} Level ${lm.level}`,
      target: lm.level,
      getProgress: (s) => levelFromXp(s.skills[skill].xp),
    });
  }

  const volTiers: { tier: MasteryRankId; count: number }[] = [
    { tier: 'initiate', count: 30 },
    { tier: 'apprentice', count: 150 },
    { tier: 'adept', count: 600 },
    { tier: 'master', count: 2000 },
    { tier: 'grandmaster', count: 5500 },
    { tier: 'saint', count: 14000 },
  ];
  for (const vt of volTiers) {
    tasks.push({
      id: `mt_${skill}_vol_${vt.count}`,
      skill,
      tier: vt.tier,
      worldRealm: 'mortal',
      title: `Complete ${vt.count.toLocaleString()} ${meta.name} Actions`,
      target: vt.count,
      getProgress: (s) => s.stats.skillActionTotals[skill] ?? 0,
    });
  }

  const dblTiers: { tier: MasteryRankId; count: number }[] = [
    { tier: 'apprentice', count: 25 },
    { tier: 'adept', count: 120 },
    { tier: 'master', count: 450 },
    { tier: 'grandmaster', count: 1500 },
    { tier: 'saint', count: 4000 },
  ];
  for (const dt of dblTiers) {
    tasks.push({
      id: `mt_${skill}_dbl_${dt.count}`,
      skill,
      tier: dt.tier,
      worldRealm: 'mortal',
      title: `Trigger Double Yield ${dt.count.toLocaleString()} times in ${meta.name}`,
      target: dt.count,
      getProgress: (s) => s.stats.doubledBySkill[skill] ?? 0,
    });
  }

  const nodes = getGatheringActions(skill);
  nodes.forEach((node, idx) => {
    const tier: MasteryRankId =
      idx === 0
        ? 'initiate'
        : idx === 1
          ? 'apprentice'
          : idx <= 3
            ? 'adept'
            : idx <= 5
              ? 'master'
              : idx <= 7
                ? 'grandmaster'
                : 'saint';
    const count = idx === 0 ? 40 : idx === 1 ? 120 : idx <= 3 ? 350 : idx <= 5 ? 900 : 2000;
    const itemName = ITEMS[node.itemId]?.name ?? node.name;
    tasks.push({
      id: `mt_${skill}_node_${node.id}`,
      skill,
      tier,
      worldRealm: node.worldRealm,
      title: `${verb} ${count.toLocaleString()} ${itemName}`,
      target: count,
      getProgress: (s) => s.stats.itemsObtained[node.itemId] ?? 0,
    });
  });

  return tasks;
}

function buildArtisanTasks(
  skill: 'cooking' | 'forging' | 'alchemy' | 'inscription' | 'arrays' | 'puppetry'
): MasteryTaskDef[] {
  const tasks: MasteryTaskDef[] = [];
  const meta = SKILLS[skill];

  for (const lm of LEVEL_MILESTONES) {
    tasks.push({
      id: `mt_${skill}_lvl_${lm.level}`,
      skill,
      tier: lm.tier,
      worldRealm: 'mortal',
      title: `Reach ${meta.name} Level ${lm.level}`,
      target: lm.level,
      getProgress: (s) => levelFromXp(s.skills[skill].xp),
    });
  }

  const volTiers: { tier: MasteryRankId; count: number }[] = [
    { tier: 'initiate', count: 15 },
    { tier: 'apprentice', count: 80 },
    { tier: 'adept', count: 350 },
    { tier: 'master', count: 1200 },
    { tier: 'grandmaster', count: 3500 },
    { tier: 'saint', count: 9000 },
  ];
  for (const vt of volTiers) {
    tasks.push({
      id: `mt_${skill}_vol_${vt.count}`,
      skill,
      tier: vt.tier,
      worldRealm: 'mortal',
      title: `Complete ${vt.count.toLocaleString()} ${meta.name} Crafts`,
      target: vt.count,
      getProgress: (s) => s.stats.skillActionTotals[skill] ?? 0,
    });
  }

  const presTiers: { tier: MasteryRankId; count: number }[] = [
    { tier: 'apprentice', count: 15 },
    { tier: 'adept', count: 80 },
    { tier: 'master', count: 300 },
    { tier: 'grandmaster', count: 900 },
    { tier: 'saint', count: 2500 },
  ];
  for (const pt of presTiers) {
    tasks.push({
      id: `mt_${skill}_pres_${pt.count}`,
      skill,
      tier: pt.tier,
      worldRealm: 'mortal',
      title: `Preserve Inputs ${pt.count.toLocaleString()} times in ${meta.name}`,
      target: pt.count,
      getProgress: (s) => s.stats.preservedBySkill[skill] ?? 0,
    });
  }

  // Pick representative recipes across tiers
  const recipes = getRecipesBySkill(skill);
  const picked = recipes.slice(0, 12);
  picked.forEach((rec, idx) => {
    const tier: MasteryRankId =
      idx <= 1
        ? 'initiate'
        : idx <= 3
          ? 'apprentice'
          : idx <= 5
            ? 'adept'
            : idx <= 7
              ? 'master'
              : idx <= 9
                ? 'grandmaster'
                : 'saint';
    const count = idx <= 1 ? 15 : idx <= 3 ? 60 : idx <= 5 ? 200 : idx <= 7 ? 500 : 1200;
    tasks.push({
      id: `mt_${skill}_rec_${rec.id}`,
      skill,
      tier,
      worldRealm: rec.worldRealm,
      title: `Create ${count.toLocaleString()} ${rec.name}`,
      target: count,
      getProgress: (s) => s.stats.actionCompletions[rec.id] ?? 0,
    });
  });

  return tasks;
}

function buildDivinationTasks(): MasteryTaskDef[] {
  const tasks: MasteryTaskDef[] = [];
  for (const lm of LEVEL_MILESTONES) {
    tasks.push({
      id: `mt_divination_lvl_${lm.level}`,
      skill: 'divination',
      tier: lm.tier,
      worldRealm: 'mortal',
      title: `Reach Divination Level ${lm.level}`,
      target: lm.level,
      getProgress: (s) => levelFromXp(s.skills.divination.xp),
    });
  }
  const rankTiers: { tier: MasteryRankId; count: number }[] = [
    { tier: 'initiate', count: 2 },
    { tier: 'apprentice', count: 6 },
    { tier: 'adept', count: 14 },
    { tier: 'master', count: 25 },
    { tier: 'grandmaster', count: 40 },
    { tier: 'saint', count: 60 },
  ];
  for (const rt of rankTiers) {
    tasks.push({
      id: `mt_divination_ranks_${rt.count}`,
      skill: 'divination',
      tier: rt.tier,
      worldRealm: 'mortal',
      title: `Unlock ${rt.count} Total Constellation Modifier Ranks`,
      target: rt.count,
      getProgress: (s) => Object.values(s.divinationRanks).reduce((a, b) => a + b, 0),
    });
  }
  CONSTELLATIONS.forEach((c, idx) => {
    const tier: MasteryRankId =
      idx === 0
        ? 'initiate'
        : idx === 1
          ? 'apprentice'
          : idx === 2
            ? 'adept'
            : idx === 3
              ? 'master'
              : idx === 4
                ? 'grandmaster'
                : 'saint';
    const count = idx === 0 ? 30 : idx === 1 ? 100 : idx === 2 ? 300 : idx === 3 ? 750 : 1500;
    tasks.push({
      id: `mt_divination_const_${c.id}`,
      skill: 'divination',
      tier,
      worldRealm: c.worldRealm,
      title: `Study ${c.name} ${count.toLocaleString()} times`,
      target: count,
      getProgress: (s) => s.stats.actionCompletions[c.id] ?? 0,
    });
  });
  return tasks;
}

function buildPassiveTasks(skill: 'farming' | 'beastTaming'): MasteryTaskDef[] {
  const tasks: MasteryTaskDef[] = [];
  const meta = SKILLS[skill];

  for (const lm of LEVEL_MILESTONES) {
    tasks.push({
      id: `mt_${skill}_lvl_${lm.level}`,
      skill,
      tier: lm.tier,
      worldRealm: 'mortal',
      title: `Reach ${meta.name} Level ${lm.level}`,
      target: lm.level,
      getProgress: (s) => levelFromXp(s.skills[skill].xp),
    });
  }

  if (skill === 'farming') {
    const hTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 3 },
      { tier: 'apprentice', count: 15 },
      { tier: 'adept', count: 60 },
      { tier: 'master', count: 200 },
      { tier: 'grandmaster', count: 600 },
      { tier: 'saint', count: 1500 },
    ];
    for (const ht of hTiers) {
      tasks.push({
        id: `mt_farming_harv_${ht.count}`,
        skill,
        tier: ht.tier,
        worldRealm: 'mortal',
        title: `Harvest ${ht.count.toLocaleString()} Spirit Herb Plots`,
        target: ht.count,
        getProgress: (s) => s.stats.totalCropsHarvested,
      });
    }
    FARMING_CROPS.slice(0, 6).forEach((crop, idx) => {
      const tier: MasteryRankId =
        idx === 0 ? 'initiate' : idx === 1 ? 'apprentice' : idx === 2 ? 'adept' : idx === 3 ? 'master' : idx === 4 ? 'grandmaster' : 'saint';
      const count = idx === 0 ? 15 : idx === 1 ? 60 : idx === 2 ? 200 : 500;
      tasks.push({
        id: `mt_farming_crop_${crop.id}`,
        skill,
        tier,
        worldRealm: crop.worldRealm,
        title: `Harvest ${count.toLocaleString()} ${ITEMS[crop.harvestItemId]?.name ?? crop.name}`,
        target: count,
        getProgress: (s) => s.stats.itemsObtained[crop.harvestItemId] ?? 0,
      });
    });
  } else {
    const cTiers: { tier: MasteryRankId; count: number }[] = [
      { tier: 'initiate', count: 3 },
      { tier: 'apprentice', count: 15 },
      { tier: 'adept', count: 60 },
      { tier: 'master', count: 200 },
      { tier: 'grandmaster', count: 600 },
      { tier: 'saint', count: 1500 },
    ];
    for (const ct of cTiers) {
      tasks.push({
        id: `mt_beastTaming_col_${ct.count}`,
        skill,
        tier: ct.tier,
        worldRealm: 'mortal',
        title: `Collect from Spirit Beast Enclosures ${ct.count.toLocaleString()} times`,
        target: ct.count,
        getProgress: (s) => s.stats.totalBeastCollections,
      });
    }
    TAMED_BEASTS.slice(0, 5).forEach((b, idx) => {
      const tier: MasteryRankId =
        idx === 0 ? 'initiate' : idx === 1 ? 'apprentice' : idx === 2 ? 'adept' : idx === 3 ? 'master' : 'grandmaster';
      const count = idx === 0 ? 15 : idx === 1 ? 60 : idx === 2 ? 200 : 500;
      tasks.push({
        id: `mt_beastTaming_prod_${b.id}`,
        skill,
        tier,
        worldRealm: b.worldRealm,
        title: `Obtain ${count.toLocaleString()} ${ITEMS[b.produceItemId]?.name ?? b.name}`,
        target: count,
        getProgress: (s) => s.stats.itemsObtained[b.produceItemId] ?? 0,
      });
    });
    COMPANION_BEASTS.forEach((cb, idx) => {
      const tier: MasteryRankId = idx === 0 ? 'apprentice' : idx === 1 ? 'adept' : idx === 2 ? 'master' : idx === 3 ? 'grandmaster' : 'saint';
      tasks.push({
        id: `mt_beastTaming_comp_${cb.id}`,
        skill,
        tier,
        worldRealm: cb.worldRealm,
        title: `Bond Battle Companion: ${cb.name}`,
        target: 1,
        getProgress: (s) => (s.stats.itemsObtained[cb.itemId] ?? 0) + (s.inventory[cb.itemId] ?? 0),
      });
    });
  }

  return tasks;
}

const TASK_CACHE: Partial<Record<SkillId, MasteryTaskDef[]>> = {};

export function getMasteryTasksForSkill(skill: SkillId): MasteryTaskDef[] {
  if (TASK_CACHE[skill]) return TASK_CACHE[skill]!;
  let list: MasteryTaskDef[];
  if ((SIDEBAR_COMBAT_SKILLS as string[]).includes(skill)) {
    list = buildCombatTasks(skill as CombatSkillId);
  } else if (skill === 'qiCultivation' || skill === 'bodyCultivation' || skill === 'soulCultivation') {
    list = buildPathTasks(skill);
  } else if (skill === 'herbalism' || skill === 'fishing' || skill === 'mining') {
    list = buildGatheringTasks(skill);
  } else if (skill === 'divination') {
    list = buildDivinationTasks();
  } else if (skill === 'farming' || skill === 'beastTaming') {
    list = buildPassiveTasks(skill);
  } else {
    list = buildArtisanTasks(
      skill as 'cooking' | 'forging' | 'alchemy' | 'inscription' | 'arrays' | 'puppetry'
    );
  }
  TASK_CACHE[skill] = list;
  return list;
}

// Only the mastery panel needs individual task details. Ticks and headers just need the score.
export function getMasteryProgress(
  state: GameState,
  skill: SkillId,
  byTier?: MasteryGuildSummary['byTier']
) {
  let points = state.stats.masteryBonusPoints?.[skill] ?? 0;
  let totalCompleted = 0;
  let totalTasks = 0;

  for (const t of getMasteryTasksForSkill(skill)) {
    if (!isWorldRealmUnlocked(state.worldRealm, t.worldRealm)) continue;
    totalTasks++;
    const rawCur = Math.max(0, Math.floor(t.getProgress(state)));
    const completed = rawCur >= t.target;
    const pts = MASTERY_RANK_BY_ID[t.tier].pointsPerTask;
    if (completed) {
      totalCompleted += 1;
      points += pts;
    }
    if (byTier) {
      const tier = byTier[t.tier];
      const current = Math.min(t.target, rawCur);
      tier.tasks.push({
        ...t,
        current,
        completed,
        pct: Math.min(100, Math.round((current / Math.max(1, t.target)) * 100)),
        points: pts,
      });
      tier.totalCount++;
      if (completed) tier.completedCount++;
    }
  }

  let currentRank = MASTERY_RANKS[0];
  for (const r of MASTERY_RANKS) {
    if (points >= r.pointsRequired) {
      currentRank = r;
    }
  }
  return { points, currentRank, totalCompleted, totalTasks };
}

// Rank effects are static; progress is always evaluated against the current save.
const RANK_BONUSES: Partial<Record<SkillId, Readonly<MasteryGuildBonusEffect>[]>> = {};

function getRankBonuses(skill: SkillId, currentRank: MasteryRankMeta) {
  const ranks = (RANK_BONUSES[skill] ??= []);
  const cached = ranks[currentRank.order];
  if (cached) return cached;
  const bonuses: MasteryGuildBonusEffect = {};
  for (const u of getSkillRankUnlocks(skill)) {
    if (currentRank.order >= MASTERY_RANK_BY_ID[u.rank].order) {
      const e = u.effect;
      bonuses.skillXpPct = (bonuses.skillXpPct ?? 0) + (e.skillXpPct ?? 0);
      bonuses.speedPct = (bonuses.speedPct ?? 0) + (e.speedPct ?? 0);
      bonuses.doubleYieldPct = (bonuses.doubleYieldPct ?? 0) + (e.doubleYieldPct ?? 0);
      bonuses.preservationPct = (bonuses.preservationPct ?? 0) + (e.preservationPct ?? 0);
      bonuses.pathEssencePct = (bonuses.pathEssencePct ?? 0) + (e.pathEssencePct ?? 0);
      bonuses.breakthroughPct = (bonuses.breakthroughPct ?? 0) + (e.breakthroughPct ?? 0);
      bonuses.mentalResistance = (bonuses.mentalResistance ?? 0) + (e.mentalResistance ?? 0);
      bonuses.maxHpPct = (bonuses.maxHpPct ?? 0) + (e.maxHpPct ?? 0);
      bonuses.foodHealPct = (bonuses.foodHealPct ?? 0) + (e.foodHealPct ?? 0);
      bonuses.attackPct = (bonuses.attackPct ?? 0) + (e.attackPct ?? 0);
      bonuses.strengthPct = (bonuses.strengthPct ?? 0) + (e.strengthPct ?? 0);
      bonuses.critDamagePct = (bonuses.critDamagePct ?? 0) + (e.critDamagePct ?? 0);
      bonuses.defensePct = (bonuses.defensePct ?? 0) + (e.defensePct ?? 0);
      bonuses.damageReduction = (bonuses.damageReduction ?? 0) + (e.damageReduction ?? 0);
      bonuses.critChance = (bonuses.critChance ?? 0) + (e.critChance ?? 0);
      bonuses.qiBarrierPct = (bonuses.qiBarrierPct ?? 0) + (e.qiBarrierPct ?? 0);
      bonuses.qiRegenPct = (bonuses.qiRegenPct ?? 0) + (e.qiRegenPct ?? 0);
      bonuses.qiMightPct = (bonuses.qiMightPct ?? 0) + (e.qiMightPct ?? 0);
      bonuses.talismanPreservationPct = (bonuses.talismanPreservationPct ?? 0) + (e.talismanPreservationPct ?? 0);
      bonuses.chainInvocationPct = (bonuses.chainInvocationPct ?? 0) + (e.chainInvocationPct ?? 0);
      bonuses.auraCostReductionPct = (bonuses.auraCostReductionPct ?? 0) + (e.auraCostReductionPct ?? 0);
      bonuses.formationPreservationPct = (bonuses.formationPreservationPct ?? 0) + (e.formationPreservationPct ?? 0);
      bonuses.slaughterTaskXpPct = (bonuses.slaughterTaskXpPct ?? 0) + (e.slaughterTaskXpPct ?? 0);
      bonuses.slaughterTokenPct = (bonuses.slaughterTokenPct ?? 0) + (e.slaughterTokenPct ?? 0);
      bonuses.combatLootPct = (bonuses.combatLootPct ?? 0) + (e.combatLootPct ?? 0);
      bonuses.puppetDamagePct = (bonuses.puppetDamagePct ?? 0) + (e.puppetDamagePct ?? 0);
      bonuses.combatSpeedPct = (bonuses.combatSpeedPct ?? 0) + (e.combatSpeedPct ?? 0);
    }
  }
  ranks[currentRank.order] = Object.freeze(bonuses);
  return ranks[currentRank.order];
}

export function getMasteryBonuses(state: GameState, skill: SkillId) {
  return getRankBonuses(skill, getMasteryProgress(state, skill).currentRank);
}

export function getMasteryGuildSummary(state: GameState, skill: SkillId): MasteryGuildSummary {
  const byTier = {} as MasteryGuildSummary['byTier'];
  for (const rank of MASTERY_RANKS) {
    byTier[rank.id] = {
      rank,
      completedCount: 0,
      totalCount: 0,
      pct: 0,
      tasks: [],
    };
  }

  const { points, currentRank, totalCompleted, totalTasks } = getMasteryProgress(state, skill, byTier);
  for (const r of MASTERY_RANKS) {
    const ts = byTier[r.id];
    ts.pct = ts.totalCount > 0 ? Math.round((ts.completedCount / ts.totalCount) * 100) : 0;
    // Sort tasks: in-progress highest % first, then 0%, then completed at bottom
    ts.tasks.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.pct - a.pct;
    });
  }

  const nextRank = MASTERY_RANKS[currentRank.order + 1] ?? null;
  const pointsIntoNext = nextRank ? points - currentRank.pointsRequired : 0;
  const pointsNeededForNext = nextRank ? nextRank.pointsRequired - currentRank.pointsRequired : 0;
  const pctToNext = nextRank
    ? Math.min(100, Number(((points / nextRank.pointsRequired) * 100).toFixed(2)))
    : 100;

  const unlocks = getSkillRankUnlocks(skill).map((u) => ({
    ...u,
    unlocked: currentRank.order >= MASTERY_RANK_BY_ID[u.rank].order,
    fullTitle: formatGuildRankTitle(skill, MASTERY_RANK_BY_ID[u.rank].label),
  }));

  return {
    skill,
    guildTitle: `${SKILLS[skill].name} Mastery`,
    rankTitle: formatGuildRankTitle(skill, currentRank.label),
    nextRankTitle: nextRank ? formatGuildRankTitle(skill, nextRank.label) : null,
    points,
    currentRank,
    nextRank,
    pointsIntoNext,
    pointsNeededForNext,
    pctToNext,
    unlocks,
    byTier,
    totalCompleted,
    totalTasks,
    bonuses: { ...getRankBonuses(skill, currentRank) },
  };
}

export function getAllCombatMasteryBonuses(state: GameState): MasteryGuildBonusEffect {
  const sum: MasteryGuildBonusEffect = {
    maxHpPct: 0,
    foodHealPct: 0,
    attackPct: 0,
    strengthPct: 0,
    critDamagePct: 0,
    defensePct: 0,
    damageReduction: 0,
    critChance: 0,
    qiBarrierPct: 0,
    qiRegenPct: 0,
    qiMightPct: 0,
    talismanPreservationPct: 0,
    chainInvocationPct: 0,
    auraCostReductionPct: 0,
    formationPreservationPct: 0,
    slaughterTaskXpPct: 0,
    slaughterTokenPct: 0,
    combatLootPct: 0,
    puppetDamagePct: 0,
    combatSpeedPct: 0,
  };
  for (const cid of SIDEBAR_COMBAT_SKILLS) {
    const b = getMasteryBonuses(state, cid);
    sum.maxHpPct! += b.maxHpPct ?? 0;
    sum.foodHealPct! += b.foodHealPct ?? 0;
    sum.attackPct! += b.attackPct ?? 0;
    sum.strengthPct! += b.strengthPct ?? 0;
    sum.critDamagePct! += b.critDamagePct ?? 0;
    sum.defensePct! += b.defensePct ?? 0;
    sum.damageReduction! += b.damageReduction ?? 0;
    sum.critChance! += b.critChance ?? 0;
    sum.qiBarrierPct! += b.qiBarrierPct ?? 0;
    sum.qiRegenPct! += b.qiRegenPct ?? 0;
    sum.qiMightPct! += b.qiMightPct ?? 0;
    sum.talismanPreservationPct! += b.talismanPreservationPct ?? 0;
    sum.chainInvocationPct! += b.chainInvocationPct ?? 0;
    sum.auraCostReductionPct! += b.auraCostReductionPct ?? 0;
    sum.formationPreservationPct! += b.formationPreservationPct ?? 0;
    sum.slaughterTaskXpPct! += b.slaughterTaskXpPct ?? 0;
    sum.slaughterTokenPct! += b.slaughterTokenPct ?? 0;
    sum.combatLootPct! += b.combatLootPct ?? 0;
    sum.puppetDamagePct! += b.puppetDamagePct ?? 0;
    sum.combatSpeedPct! += b.combatSpeedPct ?? 0;
  }
  return sum;
}
