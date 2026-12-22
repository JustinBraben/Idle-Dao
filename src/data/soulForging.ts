import { levelFromXp, MAX_LEVEL, xpForLevel } from '../engine/xp';
import type { GameState, MindScripture, SoulForgingState, WorldRealmId } from '../types/game';
import { isWorldRealmUnlocked, WORLD_REALM_ORDER } from './realms';

export const SOUL_REALMS = WORLD_REALM_ORDER;
export const SOUL_THRESHOLDS = [85, 80, 75];
export const SOUL_SUBPATH_META = {
  innerAbyss: { name: 'Inner Abyss' },
  projection: { name: 'Soul Projection' },
  meditation: { name: 'Meditation' },
};
export const SOUL_INJURY_MESSAGE = 'Soul Injury: meditate in Soul Forging until Soul Damage reaches zero.';

export const SCRIPTURES: (MindScripture & { id: string; name: string; description: string })[] = [
  { id: 'mind_pond', name: 'Tranquil Pond Sutra', tier: 1, levelReq: 1, recovery: 15, success: 6,
    description: 'Still the mind until each thought is a ripple on a quiet pond.',
    accentColor: '#8bddff', sourceHint: 'Starter / Pavilion' },
  { id: 'mind_lotus', name: 'Clear-Heart Lotus Scripture', tier: 2, levelReq: 35, recovery: 35, dps: 10, flatDR: 2,
    description: 'Let a lotus bloom in the heart, shedding doubt with each petal.',
    accentColor: '#f9a8d4', sourceHint: 'Abyss L11 boss or Heart-Mirror Sanctum (Lv 45)' },
  { id: 'mind_tether', name: 'Astral Tether Codex', tier: 3, levelReq: 51, recovery: 60, success: 12, reform: 15,
    description: 'Weave silver threads to guide wandering soul clones home.',
    accentColor: '#c7dfff', sourceHint: 'Immortal Soul Projection realms (Lv 51+)' },
  { id: 'mind_ward', name: 'Demon-Quelling Heart Sutra', tier: 4, levelReq: 68, recovery: 85, dps: 15, reflect: 15, lockReduction: 2,
    description: 'Raise a golden ward that turns heart demons against themselves.',
    accentColor: '#fcd775', sourceHint: 'Abyss L12–22 or Nine-Heavens Astral Vault (Lv 76)' },
  { id: 'mind_avatar', name: 'Abyssal Sovereign Canon', tier: 5, levelReq: 81, recovery: 120, dps: 18, success: 15, failureDR: 12,
    description: 'Call forth a towering spirit avatar to command the Inner Abyss.',
    accentColor: '#c084fc', sourceHint: 'Abyss L23–32 or Divine Soul Projection realms' },
  { id: 'mind_origin', name: 'Primordial Dao-Heart Scripture', tier: 6, levelReq: 95, recovery: 160, dps: 22, success: 20, allDR: 20,
    description: 'Awaken the Primordial Spirit in the depths of the Sea of Consciousness.',
    accentColor: '#fff0b5', sourceHint: 'Abyss L33 boss or Origin of the Dao (Lv 95)' },
];

export const SOUL_KEYS = ['mirror_shard', 'astral_vault_key', 'dao_heart_sigil'];
export const SOUL_ESSENCES = ['essence_lesser', 'essence_greater', 'essence_pinnacle'];
export interface ProjectionRealm {
  id: string;
  name: string;
  realm: WorldRealmId;
  level: number;
  chance: number;
  seconds: number;
  damage: number;
  backlash?: number;
  key?: string;
  drops: string[];
  xp: number;
}

export const PROJECTION_REALMS: ProjectionRealm[] = [
  { id: 'woods', name: 'Whispering Woods', realm: 'mortal', level: 1, chance: 85, seconds: 15, damage: 6,
    drops: ['spirit_dust', 'spirit_paper'], xp: 75 },
  { id: 'river', name: 'Misty Riverbank', realm: 'mortal', level: 12, chance: 80, seconds: 20, damage: 8,
    drops: ['clear_dew', 'mind_herbs'], xp: 140 },
  { id: 'court', name: 'Abandoned Sect Courtyard', realm: 'mortal', level: 25, chance: 75, seconds: 25, damage: 10,
    drops: ['flickering_wick', 'astral_ink'], xp: 250 },
  { id: 'ruin', name: 'Sunken Spirit Ruin', realm: 'mortal', level: 38, chance: 70, seconds: 30, damage: 12,
    drops: ['illusion_silk', 'minor_fate'], xp: 440 },
  { id: 'mirror', name: 'Heart-Mirror Sanctum', realm: 'mortal', level: 45, chance: 65, seconds: 35, damage: 15,
    backlash: 3, key: SOUL_KEYS[0], drops: ['soul_blueprint_2', 'mind_lotus'], xp: 880 },
  { id: 'cloud', name: 'Cloud-Sea Pavilion', realm: 'immortal', level: 51, chance: 68, seconds: 35, damage: 14,
    drops: ['star_silk', 'immortal_paper'], xp: 980 },
  { id: 'peaks', name: 'Jade-Mist Peaks', realm: 'immortal', level: 62, chance: 62, seconds: 40, damage: 16,
    drops: ['resonance_amber', 'soul_dew'], xp: 1600 },
  { id: 'starfield', name: 'Shattered Starfield', realm: 'immortal', level: 72, chance: 58, seconds: 45, damage: 18,
    drops: ['void_fragments', 'spirit_crystals'], xp: 2800 },
  { id: 'vault', name: 'Nine-Heavens Astral Vault', realm: 'immortal', level: 76, chance: 52, seconds: 50, damage: 21,
    backlash: 4, key: SOUL_KEYS[1], drops: ['soul_blueprint_4', 'mind_ward'], xp: 5500 },
  { id: 'rift', name: 'Eternal Rift', realm: 'divine', level: 81, chance: 55, seconds: 50, damage: 20,
    drops: ['nebula_essence', 'divine_ink'], xp: 6100 },
  { id: 'sea', name: 'Primordial Chaos Sea', realm: 'divine', level: 90, chance: 48, seconds: 60, damage: 24,
    drops: ['chaos_fiber', 'celestial_fate'], xp: 9300 },
  { id: 'origin', name: 'Origin of the Dao', realm: 'divine', level: 95, chance: 42, seconds: 65, damage: 28,
    backlash: 6, key: SOUL_KEYS[2], drops: ['soul_blueprint_6', 'mind_origin'], xp: 18000 },
];

const lotusPetal = { id: 'mat_soul_lotus_petal', chance: .2 };
export const PROJECTION_BONUS_DROPS: Record<WorldRealmId, { id: string; chance: number }[]> = {
  mortal: [lotusPetal],
  immortal: [lotusPetal, { id: 'mind_tether', chance: .04 }],
  divine: [lotusPetal, { id: 'mind_avatar', chance: .04 }],
};

export interface MentalAttack {
  name: string;
  ms: number;
  damage: number;
  effect?: 'slow' | 'accuracy' | 'pierce' | 'siphon' | 'collapse' | 'lockout';
}
export interface HeartDemon {
  name: string;
  portrait: 'doubt' | 'greed' | 'regret' | 'reflection'
    | 'specter' | 'weaver' | 'asura' | 'mire'
    | 'wraith' | 'shade' | 'nightmare' | 'sovereign';
  hp: number;
  interval: number;
  min: number;
  max: number;
  skills: MentalAttack[];
}

// Three possible encounters followed by one fixed boss in each realm.
export const HEART_DEMONS: HeartDemon[][] = [
  [
    { name: 'Whispering Doubt', portrait: 'doubt', hp: 55, interval: 1800, min: 2, max: 4,
      skills: [{ name: 'Seed of Hesitation', ms: 2500, damage: 8, effect: 'slow' }] },
    { name: 'Phantom of Greed', portrait: 'greed', hp: 70, interval: 2400, min: 3, max: 5,
      skills: [{ name: 'Obsession Strike', ms: 2500, damage: 11 }] },
    { name: 'Echo of Regret', portrait: 'regret', hp: 88, interval: 3200, min: 4, max: 6,
      skills: [{ name: 'Memory Crush', ms: 3000, damage: 13 }] },
    { name: 'The Fractured Reflection', portrait: 'reflection', hp: 1300, interval: 2400, min: 5, max: 8,
      skills: [{ name: 'Obsession Strike', ms: 2500, damage: 16 }, { name: 'Shattered Psyche', ms: 3000, damage: 20 }] },
  ],
  [
    { name: 'Karmic Specter', portrait: 'specter', hp: 330, interval: 1700, min: 5, max: 8,
      skills: [{ name: 'Debt of Blood', ms: 2200, damage: 15 }] },
    { name: 'Illusion Weaver', portrait: 'weaver', hp: 400, interval: 2200, min: 6, max: 9,
      skills: [{ name: 'Mirage Collapse', ms: 2500, damage: 17, effect: 'accuracy' }] },
    { name: 'Wrathful Asura-Thought', portrait: 'asura', hp: 510, interval: 2900, min: 7, max: 11,
      skills: [{ name: 'Fury Rend', ms: 2800, damage: 21 }] },
    { name: 'Lord of the Astral Mire', portrait: 'mire', hp: 4100, interval: 2200, min: 9, max: 13,
      skills: [{ name: 'Soul Siphon', ms: 2200, damage: 24, effect: 'siphon' }, { name: 'Astral Crush', ms: 2800, damage: 28 }] },
  ],
  [
    { name: 'Void-Gaze Wraith', portrait: 'wraith', hp: 820, interval: 1650, min: 9, max: 13,
      skills: [{ name: 'Abyssal Stare', ms: 2000, damage: 22, effect: 'accuracy' }] },
    { name: 'Dao-Eroding Shade', portrait: 'shade', hp: 1250, interval: 2400, min: 10, max: 14,
      skills: [{ name: 'Law Unraveling', ms: 2400, damage: 26, effect: 'pierce' }] },
    { name: 'Celestial Nightmare', portrait: 'nightmare', hp: 1020, interval: 2600, min: 11, max: 16,
      skills: [{ name: 'Mind Shatter', ms: 2600, damage: 30 }] },
    { name: 'The Sovereign Heart-Demon', portrait: 'sovereign', hp: 10800, interval: 2100, min: 13, max: 18,
      skills: [{ name: 'Void-Gaze', ms: 2000, damage: 32 }, { name: 'Dao-Heart Collapse', ms: 2800, damage: 40, effect: 'collapse' },
        { name: 'Mental Lockout', ms: 2400, damage: 36, effect: 'lockout' }] },
  ],
];

export function abyssTier(layer: number) {
  return Math.floor((layer - 1) / 11);
}

export function blueprintTier(layer: number) {
  return [5, 11, 17, 22, 28, 33].findIndex((end) => layer <= end) + 1;
}

export function getTotalSoulForgingLevel(state: GameState) {
  return levelFromXp(state.skills.soulCultivation.xp);
}

// Preserve the Dao Path stage milestones used by quests and breakthroughs.
export function soulStageIndex(level: number) {
  if (level <= 50) return Math.round((level - 1) * 36 / 49);
  if (level <= 80) return 37 + Math.round((level - 51) * 19 / 29);
  return 57 + Math.round((level - 81) * 15 / 18);
}

export function soulLevelForStage(index: number) {
  let level = 1;
  while (level < MAX_LEVEL && soulStageIndex(level) < index) level++;
  return level;
}

const SOUL_BODY_RATIO = 1.12;
const SOUL_CAP_BONUS = 10;

function requiredBodyLevel(soulLevel: number) {
  return Math.ceil((soulLevel - SOUL_CAP_BONUS) / SOUL_BODY_RATIO);
}

type SoulRequirement = (
  | { type: 'body'; level: number }
  | { type: 'abyss'; layer: number }
  | { type: 'projection' | 'ascension'; realm: WorldRealmId }
) & { met: boolean };

export function getSoulCap(state: GameState) {
  const current = getTotalSoulForgingLevel(state);
  const bodyLevel = levelFromXp(state.skills.bodyCultivation.xp);
  const bodyCap = Math.min(MAX_LEVEL, Math.floor(bodyLevel * SOUL_BODY_RATIO) + SOUL_CAP_BONUS);
  let level = bodyCap;
  let requirements: SoulRequirement[] = [];
  for (const [i, gate] of [50, 80].entries()) {
    if (current > gate || Math.max(current, bodyCap) < gate) continue;
    const realm = SOUL_REALMS[i];
    const boss = (i + 1) * 11;
    const next = SOUL_REALMS[i + 1];
    const requiredBody = requiredBodyLevel(gate + 1);
    const goals: SoulRequirement[] = [
      { type: 'body', level: requiredBody, met: bodyLevel >= requiredBody },
      { type: 'abyss', layer: boss, met: state.soulForging.innerAbyss.highestLayerCleared >= boss },
      { type: 'projection', realm, met: PROJECTION_REALMS.some(m => m.realm === realm && state.soulForging.completedMissions.includes(m.id)) },
      { type: 'ascension', realm: next, met: isWorldRealmUnlocked(state.worldRealm, next) },
    ];
    if (goals.some(goal => !goal.met)) {
      level = Math.min(bodyCap, gate);
      requirements = goals;
      break;
    }
  }
  if (!requirements.length && Math.max(current, level) < MAX_LEVEL) {
    requirements.push({ type: 'body', level: requiredBodyLevel(Math.max(current, level) + 1), met: false });
  }
  return { level, bodyLevel, bodyCap, requirements };
}

export function cappedSoulXp(state: GameState, amount: number) {
  const remaining = xpForLevel(getSoulCap(state).level) - state.skills.soulCultivation.xp;
  return Math.max(0, Math.min(Math.round(amount), remaining));
}

export function advanceSoulPath(paths: GameState['paths'], level: number) {
  const stageIndex = soulStageIndex(level);
  if (stageIndex <= paths.soul.stageIndex) return paths;
  return { ...paths, soul: { ...paths.soul, stageIndex } };
}

export function getSoulForgingGlobalBonuses(state: GameState) {
  const totalLevel = getTotalSoulForgingLevel(state);
  return { totalLevel, accuracyMultPct: totalLevel * 12 / 10, critChance: totalLevel * 3 / 10, mentalResistance: totalLevel * 2 };
}

export function createInitialSoulForgingState(): SoulForgingState {
  return {
    damage: 0, injured: false, autoResume: true, autoThreshold: true,
    equippedScripture: SCRIPTURES[0].id, scriptures: [SCRIPTURES[0].id],
    innerAbyss: {
      mode: 'push', startingCheckpoint: 1, farmLayer: 1, highestLayerCleared: 0, currentLayer: 1,
      enemyIndex: 0, hp: 0, lashMs: 0, attackMs: 0, attacks: 0, castMs: 0, castIndex: 0,
      stunMs: 0, debuffMs: 0, debuffSkillIndex: 0, pierceMs: 0, lockMs: 0, kills: 0, lastHit: '',
    },
    clones: [0, 1, 2].map((i) => ({ mission: i === 0 ? 'woods' : null, dispatched: false, elapsedMs: 0, reformMs: 0, result: '' })),
    upgradeLevel: 0, successes: 0, completedMissions: [], lastReward: '',
  };
}
