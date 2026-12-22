import { describe, expect, it } from 'vitest';
import { ITEMS } from '../../data/items';
import { SOUL_STAGES } from '../../data/realms';
import { emptySkillLoadoutGear } from '../../data/skillGear';
import { PROJECTION_REALMS, SCRIPTURES, SOUL_KEYS, SOUL_REALMS, soulLevelForStage, soulStageIndex } from '../../data/soulForging';
import { SOUL_GEAR_RECIPES } from '../../data/soulGear';
import type { GameState, SoulSubPathId } from '../../types/game';
import { adminGrantSoulKit, adminItemUnlocked, adminSetSkillLevel, adminSpawnItem } from '../admin';
import { getMaxInventorySlots, getSkillLevel } from '../modifiers';
import { simulateOfflineProgress } from '../offline';
import { migrateSaveState } from '../save';
import { abyssEncounter, adminSetSoulDamage, getSoulCap, getSoulStats, missionPreview, missionRequirement, soulCommand, tickSoulForging } from '../soulForging';
import {
  buyShopUpgrade, consumeCultivationPill, createInitialState, equipSkillItem, startCombatWithMonster, startPathTraining, startRecipe,
  stopActiveAction,
} from '../state';
import { tickGameState } from '../tick';
import { xpForLevel } from '../xp';

function start(state: GameState, path: SoulSubPathId) {
  const result = soulCommand(state, { type: 'start', path }, () => 0);
  expect(result.error).toBeUndefined();
  return result.state;
}

function tick(state: GameState, ms: number, roll = 0) {
  return tickGameState(state, ms, () => roll).state;
}

function leveled(level: number) {
  const state = adminSetSkillLevel(createInitialState(), 'soulCultivation', level);
  state.worldRealm = level >= 81 ? 'divine' : level >= 51 ? 'immortal' : 'mortal';
  return state;
}

describe('Soul Forging admin controls', () => {
  it('interrupts training only on injury and keeps the penalty until fully healed', () => {
    const training = startPathTraining(createInitialState(), 'med_azure_cloud');
    const near = adminSetSoulDamage(training, 99);
    expect(near.activeAction).toEqual(training.activeAction);
    expect(near.soulForging).toMatchObject({ damage: 99, injured: false });
    const injured = adminSetSoulDamage(near, 101);
    expect(injured.activeAction.type).toBe('idle');
    expect(injured.soulForging).toMatchObject({ damage: 100, injured: true });
    const healing = adminSetSoulDamage(start(injured, 'meditation'), 40);
    expect(getSoulStats(healing).recovery).toBeCloseTo(getSoulStats(near).recovery * .7);
    const healed = adminSetSoulDamage(healing, 0);
    expect(healed.activeAction.type).toBe('idle');
    expect(healed.soulForging).toMatchObject({ damage: 0, injured: false });
    expect(training.soulForging.damage).toBe(0);
  });

  it('uses live Abyss checkpoints, meditation thresholds and projection resume coverage', () => {
    const s = leveled(51);
    s.shopPurchases = { soul_threshold_mortal: 1, soul_resume_mortal: 1 };
    const run = start(s, 'innerAbyss');
    run.soulForging.innerAbyss.currentLayer = 3;
    const threshold = adminSetSoulDamage(run, 85);
    expect(threshold.activeAction).toMatchObject({ subPath: 'meditation', resume: 'innerAbyss' });
    expect(threshold.soulForging.innerAbyss).toMatchObject({ currentLayer: 1, hp: 0 });
    expect(threshold.soulForging.injured).toBe(false);
    expect(run.soulForging.innerAbyss.currentLayer).toBe(3);
    const covered = adminSetSoulDamage(start(s, 'projection'), 100);
    expect(covered.activeAction).toMatchObject({ subPath: 'meditation', resume: 'projection' });
    expect(covered.soulForging.injured).toBe(true);
    s.soulForging.clones[1].mission = 'cloud';
    expect(adminSetSoulDamage(start(s, 'projection'), 100).activeAction.type).toBe('idle');
  });

  it('grants all gear and crafting inputs while unlocking scriptures and keys just once', () => {
    const initial = leveled(99);
    let s = adminGrantSoulKit(initial, 'skill_gear');
    s = adminGrantSoulKit(s, 'material');
    s = adminGrantSoulKit(s, 'mind_scripture');
    s = adminGrantSoulKit(s, 'mind_scripture');
    for (const recipe of SOUL_GEAR_RECIPES) {
      expect(s.inventory[recipe.outputItemId]).toBe(1);
      for (const input of recipe.inputs) expect(s.inventory[input.itemId]).toBe(50);
    }
    expect(s.inventory.demon_core).toBe(50);
    expect(s.soulForging.scriptures).toEqual(SCRIPTURES.map(book => book.id));
    for (const id of [...SOUL_KEYS, ...s.soulForging.scriptures]) {
      s = adminSpawnItem(s, id, 10);
      expect(adminItemUnlocked(s, ITEMS[id])).toBe(true);
      expect(s.stats.itemsObtained[id]).toBe(1);
      expect(s.inventory[id]).toBeUndefined();
    }
    const saved = migrateSaveState(JSON.parse(JSON.stringify(s)))!;
    for (const mission of PROJECTION_REALMS.filter(m => m.key)) {
      expect(missionRequirement(initial, mission)).not.toBe('');
      expect(missionRequirement(saved, mission)).toBe('');
    }
  });
});

describe('Soul Damage and Meditation', () => {
  it('allows voluntary switching but requires uninterrupted, 30% slower recovery after injury', () => {
    const s = createInitialState();
    s.soulForging.damage = 96;
    const voluntary = tick(start(s, 'meditation'), 1000);
    expect(startPathTraining(voluntary, 'med_azure_cloud').activeAction.type).toBe('qiCultivation');
    expect(stopActiveAction(voluntary).activeAction.type).toBe('idle');
    const injured = tick(start(s, 'projection'), 15000, .999);
    expect(injured.soulForging).toMatchObject({ damage: 100, injured: true });
    expect(injured.activeAction.type).toBe('idle');
    expect(soulCommand(injured, { type: 'start', path: 'innerAbyss' }).error).toContain('Soul Injury');
    expect(startPathTraining(injured, 'med_azure_cloud')).toBe(injured);
    const healing = tick(start(injured, 'meditation'), 1000);
    expect(100 - healing.soulForging.damage).toBeCloseTo((96 - voluntary.soulForging.damage) * .7);
    expect(stopActiveAction(healing)).toBe(healing);
    expect(startCombatWithMonster(healing, 'spirit_rat')).toBe(healing);
    const healed = tick(healing, 65000);
    expect(healed.soulForging).toMatchObject({ damage: 0, injured: false });
    expect(startPathTraining(healed, 'med_azure_cloud').activeAction.type).toBe('qiCultivation');
    expect(s.soulForging.damage).toBe(96);
  });

  it('handles simultaneous failures, saves an injured resume, and simulates the same recovery offline', () => {
    const s = leveled(75);
    s.soulForging.damage = 70;
    s.shopPurchases = { soul_resume_mortal: 1, soul_threshold_mortal: 1 };
    for (const c of s.soulForging.clones) c.mission = 'ruin';
    const running = start(s, 'projection');
    const injured = tick(running, missionPreview(s, PROJECTION_REALMS[3]).duration, .999);
    expect(injured.soulForging).toMatchObject({ injured: true, damage: 100 });
    expect(injured.activeAction).toMatchObject({ subPath: 'meditation', resume: 'projection' });
    const saved = migrateSaveState(JSON.parse(JSON.stringify(injured)))!;
    const offline = simulateOfflineProgress(saved, 85, () => .999).state;
    expect(offline.activeAction).toMatchObject({ subPath: 'projection' });
    expect(offline.soulForging.damage).toBe(0);
    expect(offline.soulForging.clones[0].elapsedMs).toBeCloseTo(tick(injured, 85000, .999).soulForging.clones[0].elapsedMs);
  });

  it('buys 85/80/75% thresholds, resets a push and preserves a farm route on resume', () => {
    let s = leveled(96);
    s.spiritStones = 10_000_000;
    for (const [i, realm] of SOUL_REALMS.entries()) {
      s = buyShopUpgrade(s, `soul_threshold_${realm}`).state;
      s = buyShopUpgrade(s, `soul_resume_${realm}`).state;
      expect(getSoulStats(s)).toMatchObject({ threshold: 85 - i * 5, resumeTier: i + 1 });
    }
    s.soulForging.innerAbyss.highestLayerCleared = 25;
    for (const mode of ['push', 'farm'] as const) {
      const route = soulCommand(s, mode === 'push' ? { type: 'push', checkpoint: 12 } : { type: 'farm', layer: 24 }).state;
      const run = start(route, 'innerAbyss');
      run.soulForging.damage = 74;
      if (mode === 'push') run.soulForging.innerAbyss.currentLayer = 15;
      const reset = tick(run, abyssEncounter(run.soulForging.innerAbyss).enemy.interval);
      expect(reset.activeAction).toMatchObject({ subPath: 'meditation', resume: 'innerAbyss' });
      expect(reset.soulForging.injured).toBe(false);
      const resumed = tick(reset, Math.ceil(reset.soulForging.damage * 1000 / getSoulStats(reset).recovery));
      expect(resumed.activeAction).toMatchObject({ subPath: 'innerAbyss' });
      expect(resumed.soulForging.innerAbyss.currentLayer).toBe(mode === 'push' ? 12 : 24);
    }
  });

  it('keeps an earlier meditation threshold through upgrades and saves and applies it to both paths', () => {
    let s = leveled(96);
    s.spiritStones = 1_000_000;
    s = buyShopUpgrade(s, 'soul_threshold_mortal').state;
    s = buyShopUpgrade(s, 'soul_threshold_immortal').state;
    expect(soulCommand(s, { type: 'threshold', value: 75 }).error).toBeTruthy();
    expect(getSoulStats(s).threshold).toBe(80);
    s = soulCommand(s, { type: 'threshold', value: 85 }).state;
    s = buyShopUpgrade(s, 'soul_threshold_divine').state;
    const saved = migrateSaveState(JSON.parse(JSON.stringify(s)))!;
    expect(getSoulStats(saved)).toMatchObject({ threshold: 85, thresholds: [85, 80, 75] });

    saved.soulForging.damage = 73;
    const { duration, reform } = missionPreview(saved, PROJECTION_REALMS[0]);
    const first = tick(start(saved, 'projection'), duration, .999);
    expect(first.soulForging.damage).toBe(81);
    expect(first.activeAction).toMatchObject({ subPath: 'projection' });
    expect(tick(first, reform + duration, .999).activeAction).toMatchObject({ subPath: 'meditation' });

    const earlier = soulCommand(saved, { type: 'threshold', value: 80 }).state;
    earlier.soulForging.damage = 78;
    const fight = start(earlier, 'innerAbyss');
    const hit = tick(fight, abyssEncounter(fight.soulForging.innerAbyss).enemy.interval);
    expect(hit.soulForging.damage).toBe(80);
    expect(hit.activeAction).toMatchObject({ subPath: 'meditation' });
  });

  it('does not let Mortal resume automation restart Immortal projections', () => {
    const state = leveled(51);
    state.shopPurchases.soul_resume_mortal = 1;
    state.soulForging.clones[0].mission = 'cloud';
    state.soulForging.damage = 99;
    const result = tick(start(state, 'projection'), 40000, .999);
    expect(result.soulForging.injured).toBe(true);
    expect(result.activeAction.type).toBe('idle');
  });
});

describe('Inner Abyss', () => {
  it('reports incoming damage after armor separately from a simultaneous Soul Lash', () => {
    const s = leveled(10);
    s.skillEquipment.soulCultivation = { ...emptySkillLoadoutGear(), head: 'soul_head_1', tool: 'soul_tool_1' };
    s.soulForging.innerAbyss.highestLayerCleared = 11;
    const fight = start(soulCommand(s, { type: 'farm', layer: 11 }).state, 'innerAbyss');
    const hit = tick(fight, 2400);
    expect(hit.soulForging.damage).toBe(3);
    expect(hit.soulForging.innerAbyss.lastSoulHit).toMatchObject({ source: 'incoming', damage: 3 });
    expect(hit.soulForging.innerAbyss.lastStrike?.source).toBe('lash');
    const repeated = tick(hit, 2400);
    expect(repeated.soulForging.innerAbyss.lastSoulHit?.id).not.toBe(hit.soulForging.innerAbyss.lastSoulHit?.id);
  });

  it.each([[2, 0], [3, .4], [4, .99]])('charges after %i normal hits and keeps the full Deflect window across saves', (hits, roll) => {
    const s = createInitialState();
    s.soulForging.innerAbyss.highestLayerCleared = 11;
    const combat = start(soulCommand(s, { type: 'farm', layer: 11 }).state, 'innerAbyss');
    const { enemy } = abyssEncounter(combat.soulForging.innerAbyss);
    const before = tick(combat, hits * enemy.interval - 1, roll);
    expect(before.soulForging.innerAbyss).toMatchObject({ attacks: hits - 1, castMs: 0 });
    const casting = tick(migrateSaveState(before)!, 1, roll);
    const { skill } = abyssEncounter(casting.soulForging.innerAbyss);
    expect(casting.soulForging.innerAbyss.castMs).toBe(skill.ms);
    const lastMoment = tick(migrateSaveState(casting)!, skill.ms - 1);
    expect(abyssEncounter(lastMoment.soulForging.innerAbyss).skill).toBe(skill);
    expect(lastMoment.soulForging.damage).toBe(casting.soulForging.damage);
    const hit = tick(lastMoment, 1);
    expect(hit.soulForging.damage).toBe(casting.soulForging.damage + skill.damage);
    expect(hit.soulForging.innerAbyss).toMatchObject({ attacks: 0, castMs: 0 });
  });

  it.each([11, 22, 33])('lets the layer %i boss open with any skill and repeat it after a Deflect', layer => {
    const s = leveled(99);
    s.soulForging.innerAbyss.highestLayerCleared = layer;
    const combat = start(soulCommand(s, { type: 'farm', layer }).state, 'innerAbyss');
    const { enemy } = abyssEncounter(combat.soulForging.innerAbyss);
    for (const [index, skill] of enemy.skills.entries()) {
      const roll = (index + .5) / enemy.skills.length;
      let fight = combat;
      for (let i = 0; i < 2; i++) {
        const before = tick(fight, 2 * enemy.interval - 1);
        const rolls = [0, 0, roll];
        const casting = tickSoulForging(before, 1, [], () => rolls.shift()!);
        expect(abyssEncounter(casting.soulForging.innerAbyss).skill).toBe(skill);
        expect(casting.soulForging.innerAbyss.castMs).toBe(skill.ms);
        fight = soulCommand(casting, { type: 'technique', skill: 'deflect' }).state;
      }
    }
  });

  it('keeps Mental Lockout active when the next random charge starts before it wears off', () => {
    const s = leveled(99);
    s.soulForging.innerAbyss.highestLayerCleared = 33;
    const fight = start(soulCommand(s, { type: 'farm', layer: 33 }).state, 'innerAbyss');
    Object.assign(fight.soulForging.innerAbyss, { castIndex: 2, castMs: 1 });
    const locked = tick(fight, 1);
    const charging = tick(locked, 4200, 0);
    expect(abyssEncounter(charging.soulForging.innerAbyss).skill.name).toBe('Void-Gaze');
    const deflected = soulCommand(charging, { type: 'technique', skill: 'deflect' }).state;
    const expired = tick(migrateSaveState(deflected)!, 800);
    expect(expired.soulForging.innerAbyss.lashMs).toBe(locked.soulForging.innerAbyss.lashMs);
    expect(tick(expired, 1).soulForging.innerAbyss.lashMs).toBe(locked.soulForging.innerAbyss.lashMs + 1);
  });

  it('resolves a cast, Deflect and Mind Lock differently and enforces skill cooldowns', () => {
    const s = createInitialState();
    s.soulForging.innerAbyss.highestLayerCleared = 11;
    const combat = start(soulCommand(s, { type: 'farm', layer: 11 }).state, 'innerAbyss');
    const casting = tick(combat, 4800);
    expect(casting.soulForging.innerAbyss.castMs).toBe(2500);
    const unblocked = tick(casting, 2500);
    expect(unblocked.soulForging.damage).toBe(26);
    expect(unblocked.soulForging.innerAbyss.lastSoulHit?.damage).toBe(16);
    const deflected = soulCommand(casting, { type: 'technique', skill: 'deflect' }).state;
    const reflected = Math.round(1.2 * getSoulStats(s).lash);
    expect(deflected.soulForging.damage).toBe(10);
    expect(deflected.soulForging.innerAbyss.lastSoulHit).toBe(casting.soulForging.innerAbyss.lastSoulHit);
    expect(deflected.soulForging.innerAbyss.hp).toBe(casting.soulForging.innerAbyss.hp - reflected);
    expect(deflected.soulForging.innerAbyss.lastStrike).toMatchObject({ source: 'deflect', damage: reflected });
    expect(soulCommand(deflected, { type: 'technique', skill: 'deflect' }).error).toBeTruthy();
    const locked = soulCommand(casting, { type: 'technique', skill: 'lock' }).state;
    expect(tick(locked, 4000).soulForging.damage).toBe(10);
    expect(locked.soulForging.innerAbyss).toMatchObject({ lockMs: 30000, stunMs: 4000, castMs: 0 });
    const pierced = soulCommand(locked, { type: 'technique', skill: 'pierce' }).state;
    expect(pierced.soulForging.innerAbyss.pierceMs).toBe(15000);
    expect(soulCommand(pierced, { type: 'technique', skill: 'pierce' }).error).toBeTruthy();
  });

  it('scales the reduced Dao-Heart Collapse counter with scripture and mantle bonuses', () => {
    const s = leveled(99);
    s.soulForging.equippedScripture = 'mind_ward';
    s.skillEquipment.soulCultivation = { ...emptySkillLoadoutGear(), chest: 'soul_chest_5' };
    s.soulForging.innerAbyss.highestLayerCleared = 33;
    const fight = start(soulCommand(s, { type: 'farm', layer: 33 }).state, 'innerAbyss');
    Object.assign(fight.soulForging.innerAbyss, { castIndex: 1, castMs: 2800, attacks: 3 });
    const deflected = soulCommand(fight, { type: 'technique', skill: 'deflect' }).state;
    const damage = Math.round(getSoulStats(s).lash * 3.6 * 1.3);
    expect(deflected.soulForging.innerAbyss.hp).toBe(fight.soulForging.innerAbyss.hp - damage);
    expect(deflected.soulForging.damage).toBe(0);
  });

  it('rolls Soul Lash across the displayed range and shows full damage on overkill', () => {
    const s = start(createInitialState(), 'innerAbyss');
    const { lashMs, lash, lashMin, lashMax } = getSoulStats(s);
    const first = tick(s, lashMs, 0);
    const next = tick(first, lashMs, .999);
    expect(lashMin).toBeLessThan(lash);
    expect((lashMin + lashMax) / 2).toBe(lash);
    expect(first.soulForging.innerAbyss.lastStrike).toMatchObject({ source: 'lash', damage: lashMin });
    expect(next.soulForging.innerAbyss.lastStrike).toMatchObject({ source: 'lash', damage: lashMax });
    expect(next.soulForging.innerAbyss.hp).toBe(s.soulForging.innerAbyss.hp - lashMin - lashMax);
    expect(next.soulForging.innerAbyss.lastStrike?.id).not.toBe(first.soulForging.innerAbyss.lastStrike?.id);
    expect(next.soulForging.innerAbyss.hp).toBeLessThan(lash * 3);
    const cleared = soulCommand(next, { type: 'technique', skill: 'pierce' }).state;
    expect(cleared.soulForging.innerAbyss.currentLayer).toBe(2);
    expect(cleared.soulForging.innerAbyss.lastStrike).toMatchObject({
      source: 'pierce', damage: lash * 3,
    });
  });

  it.each([11, 22, 33])('grants permanent key and scripture on boss %i without a gear check', layer => {
    const i = layer / 11 - 1;
    const s = leveled([50, 80, 99][i]);
    const mission = PROJECTION_REALMS.find(m => m.key === SOUL_KEYS[i])!;
    expect(missionRequirement(s, mission)).toContain(ITEMS[SOUL_KEYS[i]].name);
    s.soulForging.innerAbyss.highestLayerCleared = layer - 1;
    const fight = start(s, 'innerAbyss');
    Object.assign(fight.soulForging.innerAbyss, { currentLayer: layer, enemyIndex: 3, hp: 1 });
    const cleared = soulCommand(fight, { type: 'technique', skill: 'pierce' }).state;
    expect(cleared.soulForging.innerAbyss.hp).toBe(0);
    expect(cleared.soulForging.innerAbyss.highestLayerCleared).toBe(layer);
    expect(cleared.inventory[`soul_blueprint_${2 * (i + 1)}`]).toBe(1);
    expect(cleared.soulForging.scriptures).toContain(SCRIPTURES[2 * i + 1].id);
    expect(missionRequirement(migrateSaveState(cleared)!, mission)).toBe('');
    expect(cleared.inventory.demon_core).toBe(1);
    expect(cleared.activeAction.type).toBe('idle');
  });

  it.each([50, 80, 99])('can clear the full tier at level %i from its checkpoint', level => {
    const s = leveled(level);
    const tier = level === 50 ? 0 : level === 80 ? 1 : 2;
    const gear = 2 * (tier + 1);
    const checkpoint = ([1, 12, 23] as const)[tier];
    s.soulForging.innerAbyss.highestLayerCleared = checkpoint - 1;
    s.soulForging.innerAbyss.startingCheckpoint = checkpoint;
    s.skillEquipment.soulCultivation = { ...emptySkillLoadoutGear(), tool: `soul_tool_${gear}`,
      head: `soul_head_${gear}`, chest: `soul_chest_${gear}` };
    let fight = start(s, 'innerAbyss');
    for (let i = 0; i < 1800 && fight.activeAction.type === 'soulCultivation'; i++) {
      const a = fight.soulForging.innerAbyss;
      if (a.castMs) fight = soulCommand(fight, { type: 'technique', skill: 'deflect' }, () => .5).state;
      else if (!a.pierceMs) fight = soulCommand(fight, { type: 'technique', skill: 'pierce' }, () => .5).state;
      fight = tick(fight, 200, .5);
    }
    expect(fight.soulForging.innerAbyss.highestLayerCleared).toBe(checkpoint + 10);
  });
});

describe('Soul Projection and progression', () => {
  it('shows all remaining secret realm requirements even before ascending', () => {
    const s = createInitialState();
    const mission = PROJECTION_REALMS.find(m => m.key === 'astral_vault_key')!;
    const locked = missionRequirement(s, mission);
    expect(locked).toContain('Immortal Realm');
    expect(locked).toContain(`Soul Lv ${mission.level}`);
    expect(locked).toContain('Astral Vault Key');
    expect(locked).toContain('Abyss L22');

    s.worldRealm = 'immortal';
    s.inventory.astral_vault_key = 1;
    expect(missionRequirement(s, mission)).toBe(`Soul Lv ${mission.level}`);
    s.skills.soulCultivation.xp = xpForLevel(mission.level);
    expect(missionRequirement(s, mission)).toBe('');
  });

  it('rolls each failed clone independently across the displayed damage range', () => {
    const s = leveled(40);
    s.soulForging.clones[0].mission = s.soulForging.clones[1].mission = 'river';
    const { duration, failureMin, failureMax } = missionPreview(s, PROJECTION_REALMS[1]);
    expect([failureMin, failureMax]).toEqual([6, 10]);
    const rolls = [.999, 0, .999, .999];
    const failed = tickSoulForging(start(s, 'projection'), duration, [], () => rolls.shift()!);
    expect(failed.soulForging.clones[0].result).toBe(`Failed • +${failureMin} damage`);
    expect(failed.soulForging.clones[1].result).toBe(`Failed • +${failureMax} damage`);
    expect(failed.soulForging.damage).toBe(failureMin + failureMax);
  });

  it('starts only the selected clone and keeps other clones running through switches, recalls and reloads', () => {
    const s = leveled(75);
    const dispatch = (state: GameState, clone: number, mission: string) =>
      soulCommand(state, { type: 'dispatch', clone, mission }).state;
    const solo = tick(dispatch(s, 1, 'woods'), 5000);
    expect(solo.soulForging.clones.map(c => c.elapsedMs)).toEqual([0, 5000, 0]);
    expect(missionPreview(solo, PROJECTION_REALMS[0]).chance).toBe(91);
    const saved = migrateSaveState(JSON.parse(JSON.stringify(solo)))!;
    const dual = tick(dispatch(saved, 2, 'woods'), 1000);
    expect(missionPreview(dual, PROJECTION_REALMS[0]).chance).toBe(97);
    expect(dual.soulForging.clones.map(c => c.elapsedMs)).toEqual([0, 6000, 1000]);
    const split = tick(dispatch(dual, 2, 'river'), 1000);
    expect(split.soulForging.clones.map(c => c.elapsedMs)).toEqual([0, 7000, 1000]);
    const recalled = soulCommand(split, { type: 'assign', clone: 2, mission: null }).state;
    expect(tick(dispatch(recalled, 2, 'river'), 500).soulForging.clones.map(c => c.elapsedMs)).toEqual([0, 7500, 500]);
    expect(tick(recalled, 8000).inventory.spirit_dust).toBe(1);
    expect(soulCommand(recalled, { type: 'assign', clone: 1, mission: null }).state.activeAction.type).toBe('idle');
    expect(soulCommand(s, { type: 'dispatch', clone: 0, mission: 'origin' }).state).toBe(s);
  });

  it.each(['Recall All', 'entering the Inner Abyss'])('%s discards partial attempts but keeps assignments and cooldowns', action => {
    const s = leveled(75);
    s.soulForging.clones[1].mission = 'river';
    s.soulForging.clones[2].mission = 'court';
    const { duration, reform } = missionPreview(s, PROJECTION_REALMS[0]);
    const running = tick(start(s, 'projection'), duration + 1000, .999);
    const recalled = action === 'Recall All' ? stopActiveAction(running) : start(running, 'innerAbyss');
    expect(recalled.activeAction).toMatchObject(action === 'Recall All' ? { type: 'idle' } : { subPath: 'innerAbyss' });
    expect(recalled.soulForging.clones.every(c => !c.dispatched && !c.elapsedMs && !c.result)).toBe(true);
    expect(running.soulForging.clones[1].elapsedMs).toBe(duration + 1000);
    const restarted = start(migrateSaveState(recalled)!, 'projection');
    const wait = duration + reform - 1000;
    const beforeFirstReward = tick(restarted, wait - 1);
    expect(beforeFirstReward.soulForging.successes).toBe(0);
    expect(beforeFirstReward.soulForging.clones.map(c => c.elapsedMs)).toEqual([duration - 1, wait - 1, wait - 1]);
    expect(tick(beforeFirstReward, 1).inventory.spirit_dust).toBe(1);
  });

  it('keeps projection running when the selected Abyss checkpoint is locked', () => {
    const s = createInitialState();
    s.soulForging.innerAbyss.startingCheckpoint = 12;
    const running = tick(start(s, 'projection'), 1000);
    const blocked = soulCommand(running, { type: 'start', path: 'innerAbyss' });
    expect(blocked.error).toBeTruthy();
    expect(blocked.state).toBe(running);
    expect(blocked.state.soulForging.clones[0]).toMatchObject({ dispatched: true, elapsedMs: 1000 });
  });

  it('preserves solo dispatch through automatic meditation and resumes old saves with all assignments', () => {
    const s = leveled(51);
    s.shopPurchases.soul_resume_mortal = 1;
    s.soulForging.clones[0].mission = 'cloud';
    const solo = soulCommand(s, { type: 'dispatch', clone: 1, mission: 'woods' }).state;
    const healing = adminSetSoulDamage(solo, 100);
    expect(healing.activeAction).toMatchObject({ subPath: 'meditation', resume: 'projection' });
    const recoveryMs = Math.ceil(100000 / getSoulStats(healing).recovery);
    const resumed = tick(migrateSaveState(healing)!, recoveryMs + 15000);
    expect(resumed.soulForging.clones[0].elapsedMs).toBe(0);
    expect(resumed.inventory.spirit_dust).toBe(1);
    const legacy = JSON.parse(JSON.stringify(solo, (key, value) => key === 'dispatched' ? undefined : value));
    const old = tick(migrateSaveState(legacy)!, 35000, .5);
    expect(old.inventory).toMatchObject({ spirit_dust: 2, star_silk: 1 });
  });

  it('awards guaranteed loot and rolls each bonus independently on success', () => {
    const s = leveled(51);
    s.soulForging.clones[0].mission = 'cloud';
    const rolls = [0, .2, .039, 0, .199, .04];
    const first = tickSoulForging(start(s, 'projection'), 35000, [], () => rolls.shift()!);
    expect(first.inventory).toMatchObject({ star_silk: 1, immortal_paper: 1 });
    expect(first.soulForging.scriptures).toContain('mind_tether');
    expect(first.inventory.mat_soul_lotus_petal).toBeUndefined();
    const second = tickSoulForging(first, 35000, [], () => rolls.shift()!);
    expect(second.inventory).toMatchObject({ star_silk: 2, immortal_paper: 2, mat_soul_lotus_petal: 1 });
  });

  it('advances through every Soul realm automatically at the displayed level', () => {
    for (const stage of SOUL_STAGES.slice(1)) {
      const level = soulLevelForStage(stage.index);
      expect(soulStageIndex(level - 1)).toBe(stage.index - 1);
      expect(stage.autoBreakthrough).toBe(true);
      expect(stage.isMajorBreakthrough).toBe(false);
      const s = adminSetSkillLevel(leveled(level - 1), 'bodyCultivation', 80);
      s.worldRealm = stage.worldRealm;
      s.soulForging.innerAbyss.highestLayerCleared = 22;
      s.soulForging.completedMissions = ['woods', 'cloud'];
      s.skills.soulCultivation.xp = xpForLevel(level) - 1;
      const next = tick(start(s, 'projection'), 15000, .5);
      expect(next.paths.soul.stageIndex).toBe(stage.index);
    }
  });

  it('allows ten extra Soul levels at the start and rounds down the Body Refining multiplier', () => {
    expect(getSoulCap(createInitialState()).level).toBe(11);
    expect(getSoulCap(adminSetSkillLevel(createInitialState(), 'bodyCultivation', 8)).level).toBe(18);
    expect(getSoulCap(adminSetSkillLevel(createInitialState(), 'bodyCultivation', 9)).level).toBe(20);
  });

  it('caps both active and offline XP without stopping loot', () => {
    const s = adminSetSkillLevel(leveled(14), 'bodyCultivation', 5);
    s.skills.soulCultivation.xp = xpForLevel(15) - 1;
    expect(getSoulCap(s).level).toBe(15);
    const fight = tick(start(s, 'innerAbyss'), 10000);
    expect(fight.skills.soulCultivation.xp).toBe(xpForLevel(15));
    expect(fight.inventory.demon_core).toBeGreaterThan(0);
    const offline = simulateOfflineProgress(start(fight, 'projection'), 30, () => .5).state;
    expect(offline.skills.soulCultivation.xp).toBe(xpForLevel(15));
    expect(offline.inventory.spirit_dust).toBe(2);
    expect(getSoulCap(offline).requirements).toEqual([{ type: 'body', level: 6, met: false }]);
    const raised = adminSetSkillLevel(offline, 'bodyCultivation', 6);
    expect(tick(raised, 15000).skills.soulCultivation.xp).toBeGreaterThan(xpForLevel(15));
  });

  it('preserves over-cap saves and applies the same limits to Spirit-Mirror Soul Pills', () => {
    const s = leveled(23);
    s.inventory.pill_soul_clarity = 10;
    const saved = migrateSaveState(JSON.parse(JSON.stringify(s)))!;
    const paused = tick(start(saved, 'projection'), 15000);
    expect(paused.skills.soulCultivation.xp).toBe(xpForLevel(23));
    expect(paused.paths.soul.stageIndex).toBe(s.paths.soul.stageIndex);
    expect(getSoulCap(paused).requirements).toEqual([{ type: 'body', level: 13, met: false }]);
    expect(consumeCultivationPill(paused, 'pill_soul_clarity').consumed).toBe(0);
    const raised = adminSetSkillLevel(paused, 'bodyCultivation', 13);
    const result = consumeCultivationPill(raised, 'pill_soul_clarity', 10);
    expect(result.state.skills.soulCultivation.xp).toBe(xpForLevel(24));
    expect(result.state.paths.soul.stageIndex).toBe(soulStageIndex(24));
    expect(result.consumed).toBe(Math.ceil((xpForLevel(24) - xpForLevel(23)) / 280));
  });

  it('unlocks clones, stacks bonuses, splits assignments and preserves re-form cooldown on reassignment', () => {
    const s = leveled(39);
    expect(soulCommand(s, { type: 'assign', clone: 1, mission: 'river' }).error).toBeTruthy();
    const dual = soulCommand(leveled(40), { type: 'assign', clone: 1, mission: 'woods' }).state;
    expect(missionPreview(dual, PROJECTION_REALMS[0]).chance).toBe(97);
    const split = soulCommand(dual, { type: 'assign', clone: 1, mission: 'river' }).state;
    const done = tick(start(split, 'projection'), 20000, .5);
    expect(done.inventory).toMatchObject({ spirit_dust: 1, clear_dew: 1 });
    expect(done.soulForging.completedMissions).toEqual(['woods', 'river']);
    const failed = tick(done, 10000, .999);
    expect(failed.soulForging.clones[0].reformMs).toBe(5000);
    const changed = soulCommand(failed, { type: 'assign', clone: 0, mission: 'court' }).state;
    expect(tick(changed, 6000).soulForging.clones[0]).toMatchObject({ elapsedMs: 1000, reformMs: 0 });
  });

  it('requires both paths and world ascension to pass 50 and 80', () => {
    for (const [i, level] of [50, 80].entries()) {
      const bodyLevel = i ? 63 : 36;
      const s = adminSetSkillLevel(leveled(level), 'bodyCultivation', bodyLevel + 1);
      s.worldRealm = SOUL_REALMS[i + 1];
      s.soulForging.clones[0].mission = i ? 'cloud' : 'woods';
      const goals = getSoulCap(s).requirements;
      expect(goals).toEqual([
        { type: 'body', level: bodyLevel + 1, met: true },
        { type: 'abyss', layer: 11 * (i + 1), met: false },
        { type: 'projection', realm: SOUL_REALMS[i], met: false },
        { type: 'ascension', realm: SOUL_REALMS[i + 1], met: true },
      ]);
      const done = tick(start(s, 'projection'), 35000);
      expect(done.skills.soulCultivation.xp).toBe(xpForLevel(level));
      expect(getSoulCap(done).requirements).toEqual(goals.map(goal => goal.type === 'projection' ? { ...goal, met: true } : goal));
      done.soulForging.innerAbyss.highestLayerCleared = 11 * (i + 1);
      done.worldRealm = SOUL_REALMS[i];
      expect(getSoulCap(done).requirements.filter(goal => !goal.met)).toEqual([{ type: 'ascension', realm: SOUL_REALMS[i + 1], met: false }]);
      done.worldRealm = SOUL_REALMS[i + 1];
      const limited = adminSetSkillLevel(done, 'bodyCultivation', bodyLevel);
      expect(getSoulCap(limited).requirements.filter(goal => !goal.met)).toEqual([{ type: 'body', level: bodyLevel + 1, met: false }]);
      expect(tick(limited, 35000).skills.soulCultivation.xp).toBe(xpForLevel(level));
      const next = tick(done, 35000);
      expect(next.skills.soulCultivation.xp).toBeGreaterThan(xpForLevel(level));
    }
  });

  it('spends cores on alternating upgrades and applies scripture modifiers to missions', () => {
    let s = leveled(95);
    s.inventory.demon_core = 275;
    for (let i = 0; i < 10; i++) {
      const before = getSoulStats(s);
      s = soulCommand(s, { type: 'upgrade' }).state;
      expect(getSoulStats(s).success).toBe(before.success + (i % 2 ? 0 : 2));
      expect(getSoulStats(s).failureDR).toBe(before.failureDR + (i % 2 ? 4 : 0));
    }
    expect(s.inventory.demon_core ?? 0).toBe(0);
    expect(soulCommand(s, { type: 'upgrade' }).error).toBeTruthy();
    s.soulForging.scriptures.push('mind_origin');
    const origin = soulCommand(s, { type: 'scripture', id: 'mind_origin' }).state;
    expect(getSoulStats(origin)).toMatchObject({ success: 30, allDR: 20 });
    expect(missionPreview(origin, PROJECTION_REALMS[11])).toMatchObject({ failureMin: 16, failureMax: 28 });
  });

  it('applies flat protection to backlash and reaches the final stage without banking excess XP', () => {
    const s = adminSetSkillLevel(leveled(98), 'bodyCultivation', 80);
    s.skills.soulCultivation.xp = xpForLevel(99) - 1;
    s.skillEquipment.soulCultivation = { ...emptySkillLoadoutGear(), head: 'soul_head_6' };
    s.stats.itemsObtained.dao_heart_sigil = 1;
    s.soulForging.clones[0].mission = 'origin';
    const preview = missionPreview(s, PROJECTION_REALMS[11]);
    const failed = tick(start(s, 'projection'), preview.duration, .999);
    expect(preview).toMatchObject({ failureMin: 12, failureMax: 20 });
    expect(failed.soulForging.damage).toBe(preview.failureMax);
    const done = tick(failed, preview.reform + preview.duration, .25);
    expect(done.skills.soulCultivation.xp).toBe(xpForLevel(99));
    expect(done.paths.soul.stageIndex).toBe(72);
    expect(done.soulForging.scriptures).toContain('mind_origin');
  });

  it('forges a Soul Vessel with actual loot from both paths and applies its combat stats', () => {
    const s = adminSetSkillLevel(leveled(10), 'forging', 10);
    const cleared = tick(start(s, 'innerAbyss'), 10000);
    const projected = tick(start(cleared, 'projection'), 45000);
    const recipe = SOUL_GEAR_RECIPES[0];
    const crafting = startRecipe(projected, 'forging', recipe.id);
    expect(crafting.error).toBeUndefined();
    const forged = tick(crafting.state, recipe.baseIntervalMs, .99);
    const equipped = equipSkillItem(forged, 'soulCultivation', recipe.outputItemId);
    expect(equipped.error).toBeUndefined();
    expect(getSoulStats(equipped.state).dps).toBeGreaterThan(getSoulStats(forged).dps);
    expect(getSoulStats(equipped.state).lashMs).toBeLessThan(getSoulStats(forged).lashMs);
    expect(equipped.state.inventory.spirit_dust ?? 0).toBe(0);
  });

  it('does not record missed drops when the Spatial Ring is full', () => {
    const s = createInitialState();
    s.inventory = Object.fromEntries(Object.keys(ITEMS).filter(id => !['spirit_dust', 'spirit_paper'].includes(id))
      .slice(0, getMaxInventorySlots(s)).map(id => [id, 1]));
    const result = tickGameState(start(s, 'projection'), 15000, () => .5);
    expect(result.state.inventory).toEqual(s.inventory);
    expect(result.state.stats.itemsObtained.spirit_dust).toBeUndefined();
    expect(result.events.some(e => e.kind === 'warning')).toBe(true);
  });

  it('keeps legacy skill XP and cleared checkpoints but drops retired actions', () => {
    const legacy = { ...leveled(66), soulForging: { innerAbyss: { highestLayerCleared: 22, startingCheckpoint: 12 } },
      activeAction: { type: 'soulCultivation', subPath: 'willTempering' } };
    const saved = migrateSaveState(legacy)!;
    expect(getSkillLevel(saved, 'soulCultivation')).toBe(66);
    expect(saved.soulForging.innerAbyss).toMatchObject({ highestLayerCleared: 22, startingCheckpoint: 12 });
    expect(saved.activeAction.type).toBe('idle');
    expect(saved.soulForging.scriptures).toEqual(['mind_pond']);
  });
});
