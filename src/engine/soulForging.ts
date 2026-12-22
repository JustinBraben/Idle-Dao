import { ITEMS } from '../data/items';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import {
  abyssTier, advanceSoulPath, blueprintTier, cappedSoulXp, getTotalSoulForgingLevel, HEART_DEMONS, PROJECTION_REALMS,
  MentalAttack, PROJECTION_BONUS_DROPS, ProjectionRealm, SCRIPTURES, SOUL_ESSENCES, SOUL_INJURY_MESSAGE, SOUL_KEYS, SOUL_REALMS, SOUL_THRESHOLDS,
} from '../data/soulForging';
import { SOUL_GEAR_BY_ID, SoulSlot } from '../data/soulGear';
import type { AbyssStrike, GameEvent, GameState, InnerAbyssState, SoulCheckpoint, SoulSubPathId, SoulTechnique } from '../types/game';
import { getActionModifiers, getMaxInventorySlots } from './modifiers';
import { randomInt } from './random';
import { addItemToInventory, removeItemFromInventory, stopActiveAction } from './state';
import { awardSkillAndMasteryXp, consumeSkillConsumableCharge } from './skillRewards';
export { getSoulCap } from '../data/soulForging';

export type SoulCommand =
  | { type: 'start'; path: SoulSubPathId }
  | { type: 'scripture'; id: string }
  | { type: 'push'; checkpoint: SoulCheckpoint }
  | { type: 'farm'; layer: number }
  | { type: 'assign'; clone: number; mission: string | null }
  | { type: 'dispatch'; clone: number; mission: string }
  | { type: 'technique'; skill: SoulTechnique }
  | { type: 'toggle'; setting: 'autoResume' | 'autoThreshold' }
  | { type: 'threshold'; value: number }
  | { type: 'upgrade' };

export function cloneCount(level: number) {
  return level >= 75 ? 3 : level >= 40 ? 2 : 1;
}

export function cloneUpgradeBonuses(rank: number) {
  return { success: Math.ceil(rank / 2) * 2, failureDR: Math.floor(rank / 2) * 4 };
}

export function getSoulStats(state: GameState) {
  const sf = state.soulForging;
  const upgrades = cloneUpgradeBonuses(sf.upgradeLevel);
  const level = getTotalSoulForgingLevel(state);
  const gear = (slot: SoulSlot) => {
    const id = state.skillEquipment.soulCultivation?.[slot];
    const piece = id && SOUL_GEAR_BY_ID[id];
    return piece && piece.level <= level && isWorldRealmUnlocked(state.worldRealm, ITEMS[id].worldRealm) ? piece : undefined;
  };
  const vessel = gear('tool');
  const anchor = gear('head');
  const mantle = gear('chest');
  const book = SCRIPTURES.find(s => s.id === sf.equippedScripture && s.levelReq <= level &&
    isWorldRealmUnlocked(state.worldRealm, ITEMS[s.id].worldRealm)) ?? SCRIPTURES[0];
  const mods = getActionModifiers(state, 'soulCultivation', 'innerAbyss', 2500);
  const speed = 1 - mods.speedReductionPct / 100;
  const interval = vessel?.interval ?? 2600;
  const dps = (7 + level * 0.36 + (vessel?.dps ?? 0)) * (1 + (book.dps ?? 0) / 100);
  const lash = Math.round(dps * interval / 1000);
  const lashSpread = Math.round(lash * .1);
  const lashMs = Math.round(interval * speed);
  const resumeTier = SOUL_REALMS.filter(r => state.shopPurchases[`soul_resume_${r}`] > 0).length;
  const thresholds = SOUL_THRESHOLDS.filter((_, i) => state.shopPurchases[`soul_threshold_${SOUL_REALMS[i]}`] > 0);
  const threshold = thresholds.find(value => value === sf.preferredThreshold) ?? thresholds[thresholds.length - 1] ?? 0;
  return {
    level, book, speed, lash, lashMin: lash - lashSpread, lashMax: lash + lashSpread,
    lashMs, dps: Math.round(lash * 1000 / lashMs),
    recovery: 2 * (1 + book.recovery / 100) * (sf.injured ? 0.7 : 1) / speed,
    xp: mods.xpMultiplier, flatDR: (anchor?.flatDR ?? 0) + (book.flatDR ?? 0),
    allDR: (book.allDR ?? 0) + (mantle?.allDR ?? 0),
    failureDR: (book.failureDR ?? 0) + (mantle?.failureDR ?? 0) + upgrades.failureDR,
    evade: mantle?.evade ?? 0, window: mantle?.window ?? 0, lockMs: 30000 - (book.lockReduction ?? 0) * 1000,
    reflect: .6 * (1 + ((book.reflect ?? 0) + (mantle?.reflect ?? 0)) / 100),
    success: (book.success ?? 0) + upgrades.success,
    resumeTier, thresholds, threshold,
    upgradeCost: 5 * (sf.upgradeLevel + 1),
  };
}
export type SoulStats = ReturnType<typeof getSoulStats>;

export function missionRequirement(state: GameState, mission: ProjectionRealm) {
  const realm = isWorldRealmUnlocked(state.worldRealm, mission.realm) ? '' : WORLD_REALMS[mission.realm].name;
  const level = getTotalSoulForgingLevel(state) < mission.level ? `Lv ${mission.level}` : '';
  if (!mission.key) return realm || level;

  const key = state.stats.itemsObtained[mission.key] || state.inventory[mission.key]
    ? '' : `${ITEMS[mission.key].name} (Abyss L${(SOUL_KEYS.indexOf(mission.key) + 1) * 11} boss)`;
  return [realm, level && `Soul ${level}`, key].filter(Boolean).join(' • ');
}

export function missionPreview(state: GameState, mission: ProjectionRealm, stats = getSoulStats(state), dispatchClone?: number) {
  const running = state.activeAction.type === 'soulCultivation' && state.activeAction.subPath === 'projection';
  const count = state.soulForging.clones.slice(0, cloneCount(stats.level)).filter((clone, index) => {
    if (index === dispatchClone) return true;
    if (clone.mission !== mission.id) return false;
    // An idle card starts one clone; Dispatch All previews the full assigned team.
    return running ? clone.dispatched : dispatchClone === undefined;
  }).length;
  const damage = (mission.damage + (mission.backlash ?? 0) - stats.flatDR) * (1 - stats.failureDR / 100);
  const failure = Math.max(1, Math.round(damage * (1 - stats.allDR / 100)));
  const spread = Math.round(failure * .25);
  return {
    count, chance: Math.min(98, mission.chance + stats.success + Math.max(0, count - 1) * 6),
    duration: Math.round(mission.seconds * 1000 * stats.speed),
    failureMin: failure - spread, failureMax: failure + spread,
    reform: Math.round((5000 + Math.floor(mission.level / 10) * 550) * (1 - (stats.book.reform ?? 0) / 100)),
  };
}

export function abyssEncounter(a: InnerAbyssState) {
  const tier = abyssTier(a.currentLayer);
  const boss = a.currentLayer % 11 === 0;
  const enemy = HEART_DEMONS[tier][boss ? 3 : a.enemyIndex];
  const skill = enemy.skills[a.castIndex % enemy.skills.length];
  const maxHp = Math.round(enemy.hp * (boss ? 1 : 1 + ((a.currentLayer - 1) % 11) * .16));
  return { enemy, skill, boss, maxHp, tier };
}

export function abyssRequirement(state: GameState, layer: number) {
  const tier = abyssTier(layer);
  const level = [1, 51, 81][tier];
  if (!Number.isInteger(layer) || layer < 1 || layer > 33 || layer > state.soulForging.innerAbyss.highestLayerCleared + 1) return 'Clear the preceding layer first.';
  if (getTotalSoulForgingLevel(state) < level) return `Requires Soul Forging Lv ${level}.`;
  if (!isWorldRealmUnlocked(state.worldRealm, SOUL_REALMS[tier])) return `Requires ${WORLD_REALMS[SOUL_REALMS[tier]].name}.`;
  return '';
}

// Only mutate this private copy during an action or a batch of offline events.
function draft(state: GameState): GameState {
  const soul = state.soulForging;
  return { ...state, soulForging: { ...soul, innerAbyss: { ...soul.innerAbyss }, clones: soul.clones.map(c => ({ ...c })) } };
}

function beginEncounter(a: InnerAbyssState, layer: number, rng: () => number) {
  a.currentLayer = layer;
  a.enemyIndex = layer % 11 === 0 ? 3 : Math.min(2, Math.floor(rng() * 3));
  a.hp = abyssEncounter(a).maxHp;
  a.lashMs = a.attackMs = a.attacks = a.castMs = a.castIndex = a.stunMs = a.debuffMs = 0;
  a.lastHit = '';
}

function start(state: GameState, path: SoulSubPathId, rng: () => number): string | undefined {
  const sf = state.soulForging;
  if (sf.injured && path !== 'meditation') return SOUL_INJURY_MESSAGE;
  if (path === 'meditation' && !sf.damage) return 'Your soul is already at peace.';
  if (path === 'innerAbyss') {
    const a = sf.innerAbyss;
    const layer = a.mode === 'farm' ? a.farmLayer : a.startingCheckpoint;
    const reason = abyssRequirement(state, layer);
    if (reason) return reason;
    beginEncounter(a, layer, rng);
  }
  if (path === 'projection' && !activeMissions(state).length) return 'Assign a clone to an unlocked realm first.';
  state.activeAction = { type: 'soulCultivation', subPath: path, actionId: path, elapsedMs: 0 };
}

function activeMissions(state: GameState) {
  return state.soulForging.clones.slice(0, cloneCount(getTotalSoulForgingLevel(state))).flatMap(clone => {
    if (!clone.dispatched) return [];
    const mission = PROJECTION_REALMS.find(m => m.id === clone.mission);
    return mission && !missionRequirement(state, mission) ? [{ clone, mission }] : [];
  });
}

function notify(events: GameEvent[], title: string, kind: GameEvent['kind'] = 'info') {
  events.push({ id: `soul-${Date.now()}-${events.length}`, title, kind });
}

function award(state: GameState, xp: number, interval: number, items: string[], events: GameEvent[]) {
  if (state.activeAction.type !== 'soulCultivation') return;
  const sf = state.soulForging;
  const gain = cappedSoulXp(state, xp);
  state.skills = awardSkillAndMasteryXp(state, 'soulCultivation', state.activeAction.subPath, gain, interval, events);
  state.inventory = consumeSkillConsumableCharge(state, 'soulCultivation', state.inventory);
  state.paths = advanceSoulPath(state.paths, getTotalSoulForgingLevel(state));
  const obtained = { ...state.stats.itemsObtained };
  const rewards: string[] = [];
  const slots = getMaxInventorySlots(state);
  for (const id of items) {
    const item = ITEMS[id];
    if (item.mindScripture) {
      if (sf.scriptures.includes(id)) continue;
      sf.scriptures = [...sf.scriptures, id];
      notify(events, `Discovered ${item.name}`, 'rare_drop');
    } else if (SOUL_KEYS.includes(id)) {
      if (obtained[id]) continue;
      notify(events, `${item.name} • Secret realm unlocked`, 'rare_drop');
    } else {
      const result = addItemToInventory(state.inventory, id, 1, slots);
      if (!result.added) {
        notify(events, `Spatial Ring full: missed ${item.name}.`, 'warning');
        continue;
      }
      state.inventory = result.inventory;
    }
    obtained[id] = (obtained[id] ?? 0) + 1;
    rewards.push(item.name);
  }
  const totals = state.stats.skillActionTotals;
  const path = state.activeAction.subPath;
  state.stats = { ...state.stats, itemsObtained: obtained, totalActionsCompleted: state.stats.totalActionsCompleted + 1,
    actionCompletions: { ...state.stats.actionCompletions, [path]: (state.stats.actionCompletions[path] ?? 0) + 1 },
    skillActionTotals: { ...totals, soulCultivation: (totals.soulCultivation ?? 0) + 1 } };
  sf.lastReward = [`+${gain} XP`, ...rewards].join(' • ');
}

function clearLayer(state: GameState, stats: SoulStats, events: GameEvent[], rng: () => number) {
  const a = state.soulForging.innerAbyss;
  const { tier, boss } = abyssEncounter(a);
  const layer = a.currentLayer;
  const first = layer > a.highestLayerCleared;
  a.highestLayerCleared = Math.max(a.highestLayerCleared, layer);
  a.kills++;
  const items = ['demon_core', 'mat_soul_shard'];
  if (boss || rng() < .32) items.push(SOUL_ESSENCES[tier], 'mat_will_crystal');
  if (first || boss || rng() < .24) items.push(`soul_blueprint_${blueprintTier(layer)}`);
  if (boss) items.push(SOUL_KEYS[tier], SCRIPTURES[tier * 2 + 1].id);
  else if (tier > 0 && rng() < .04) items.push(tier === 1 ? 'mind_ward' : 'mind_avatar');
  const xp = [40, 450, 2600][tier] * (boss ? 6 : 1 + ((layer - 1) % 11) * .14);
  award(state, xp * stats.xp, stats.lashMs, items, events);
  if (boss && first) notify(events, layer === 33 ? 'Inner Abyss conquered!' : `Layer ${layer + 1} checkpoint unlocked.`);
  if (a.mode === 'push' && (layer === 33 || abyssRequirement(state, layer + 1))) {
    state.activeAction = { type: 'idle' };
    a.lastHit = `Layer ${layer} cleared.`;
    return;
  }
  beginEncounter(a, a.mode === 'farm' ? layer : layer + 1, rng);
}

function finishCast(a: InnerAbyssState) {
  a.castMs = a.attacks = a.attackMs = 0;
}

export function deflectDamage(stats: SoulStats, attack: MentalAttack) {
  return Math.round(stats.lash * stats.reflect * (attack.effect === 'collapse' ? 6 : 2));
}

function strikeDemon(a: InnerAbyssState, source: Exclude<AbyssStrike['source'], 'incoming'>, damage: number) {
  a.hp = Math.max(0, a.hp - damage);
  a.lastStrike = { id: (a.lastStrike?.id ?? 0) + 1, source, damage };
  return damage;
}

function technique(state: GameState, skill: SoulTechnique, events: GameEvent[], rng: () => number) {
  if (state.activeAction.type !== 'soulCultivation' || state.activeAction.subPath !== 'innerAbyss') return 'Enter the Inner Abyss first.';
  const a = state.soulForging.innerAbyss;
  const stats = getSoulStats(state);
  if (skill === 'lock') {
    if (a.lockMs > 0) return 'Mind Lock is cooling down.';
    if (a.castMs > 0) finishCast(a);
    a.stunMs = 4000;
    a.lockMs = stats.lockMs;
    a.lastHit = 'Mind Lock • stunned for 4s';
  } else if (skill === 'deflect') {
    if (a.castMs <= 0) return 'Deflect during a charged attack.';
    const attack = abyssEncounter(a).skill;
    const hit = strikeDemon(a, skill, deflectDamage(stats, attack));
    a.lastHit = `Deflected ${attack.name} • ${hit} reflected`;
    finishCast(a);
  } else {
    if (a.pierceMs > 0) return 'Mind Pierce is cooling down.';
    const hit = strikeDemon(a, skill, stats.lash * 3);
    a.pierceMs = 15000;
    a.lastHit = `Mind Pierce • ${hit} damage`;
  }
  if (a.hp <= 0) clearLayer(state, stats, events, rng);
}

export function soulCommand(input: GameState, command: SoulCommand, rng: () => number = Math.random) {
  const running = input.activeAction.type === 'soulCultivation' ? input.activeAction.subPath : null;
  const recallClones = running === 'projection' && command.type === 'start' && command.path === 'innerAbyss';
  const state = draft(recallClones ? stopActiveAction(input) : input);
  const sf = state.soulForging;
  const a = sf.innerAbyss;
  const events: GameEvent[] = [];
  const stats = getSoulStats(state);
  let error: string | undefined;
  switch (command.type) {
    case 'start':
      if (command.path === running) error = 'Already active.';
      else {
        if (command.path === 'projection') {
          for (const clone of sf.clones) clone.dispatched = !!clone.mission;
        }
        error = start(state, command.path, rng);
      }
      break;
    case 'technique':
      error = technique(state, command.skill, events, rng);
      break;
    case 'scripture': {
      const item = ITEMS[command.id];
      if (!item?.mindScripture || !sf.scriptures.includes(command.id) || stats.level < item.mindScripture.levelReq ||
          !isWorldRealmUnlocked(state.worldRealm, item.worldRealm)) error = 'Mind Scripture requirements not met.';
      else sf.equippedScripture = command.id;
      break;
    }
    case 'push':
    case 'farm': {
      if (running === 'innerAbyss' || (state.activeAction.type === 'soulCultivation' && state.activeAction.resume === 'innerAbyss')) {
        error = 'Leave the Abyss or cancel auto-resume before changing route.';
      }
      else if (command.type === 'push') {
        error = abyssRequirement(state, command.checkpoint);
        a.mode = 'push';
        a.startingCheckpoint = command.checkpoint;
      } else {
        error = command.layer > a.highestLayerCleared ? 'Clear this layer first.' : abyssRequirement(state, command.layer);
        a.mode = 'farm';
        a.farmLayer = command.layer;
      }
      break;
    }
    case 'dispatch':
    case 'assign': {
      const clone = sf.clones[command.clone];
      const mission = PROJECTION_REALMS.find(m => m.id === command.mission);
      if (!clone || command.clone >= cloneCount(stats.level)) error = 'Clone not unlocked.';
      else if (command.mission !== null && !mission) error = 'Unknown projection realm.';
      else if (mission && missionRequirement(state, mission)) error = missionRequirement(state, mission);
      else {
        if (clone.mission !== command.mission) {
          clone.mission = command.mission;
          clone.elapsedMs = 0;
          clone.result = '';
        }
        if (running === 'projection') {
          clone.dispatched = !!clone.mission;
          if (!activeMissions(state).length) state.activeAction = { type: 'idle' };
        } else if (command.type === 'dispatch') {
          for (const other of sf.clones) other.dispatched = other === clone;
          error = start(state, 'projection', rng);
        } else if (!clone.mission) {
          clone.dispatched = false;
        }
      }
      break;
    }
    case 'threshold':
      if (!stats.thresholds.includes(command.value)) error = 'Early meditation threshold not unlocked.';
      else sf.preferredThreshold = command.value;
      break;
    case 'toggle':
      sf[command.setting] = !sf[command.setting];
      if (!sf.autoResume && state.activeAction.type === 'soulCultivation' && state.activeAction.resume) {
        state.activeAction = { ...state.activeAction, resume: undefined };
      }
      break;
    case 'upgrade':
      if (sf.upgradeLevel >= 10) error = 'Clones fully upgraded.';
      else if ((state.inventory.demon_core ?? 0) < stats.upgradeCost) error = 'Not enough Demon Cores.';
      else {
        sf.upgradeLevel++;
        state.inventory = removeItemFromInventory(state.inventory, 'demon_core', stats.upgradeCost);
      }
  }
  return { state: error ? input : state, events, error };
}

function soulActivityTier(state: GameState, path: 'innerAbyss' | 'projection') {
  return path === 'innerAbyss' ? abyssTier(state.soulForging.innerAbyss.currentLayer)
    : Math.max(...activeMissions(state).map(({ mission }) => SOUL_REALMS.indexOf(mission.realm)));
}

export function adminSetSoulDamage(input: GameState, damage: number): GameState {
  if (!Number.isFinite(damage)) throw new RangeError('Soul Damage must be a finite number.');
  const state = draft(input);
  const sf = state.soulForging;
  const action = state.activeAction;
  sf.damage = Math.max(0, Math.min(100, Math.round(damage)));
  if (!sf.damage) {
    sf.injured = false;
    if (action.type === 'soulCultivation' && action.subPath === 'meditation') {
      state.activeAction = { type: 'idle' };
    }
  } else if (action.type === 'soulCultivation' && action.subPath !== 'meditation') {
    checkDamage(state, getSoulStats(state), soulActivityTier(state, action.subPath), []);
  } else if (sf.damage === 100) {
    sf.injured = true;
    if (action.type !== 'soulCultivation') state.activeAction = { type: 'idle' };
  }
  return state;
}

function checkDamage(state: GameState, stats: SoulStats, tier: number, events: GameEvent[]) {
  const sf = state.soulForging;
  const action = state.activeAction;
  if (action.type !== 'soulCultivation' || action.subPath === 'meditation') return;
  sf.damage = Math.min(100, sf.damage);
  const injury = sf.damage >= 100;
  const threshold = !injury && sf.autoThreshold && stats.threshold > 0 && sf.damage >= stats.threshold;
  if (!injury && !threshold) return;
  sf.injured = injury;
  if (action.subPath === 'innerAbyss') {
    const a = sf.innerAbyss;
    a.currentLayer = a.mode === 'farm' ? a.farmLayer : a.startingCheckpoint;
    a.hp = a.castMs = a.stunMs = a.debuffMs = 0;
    a.lastHit = injury ? 'Soul Injury' : 'Meditation threshold reached';
  }
  const resume = sf.autoResume && stats.resumeTier > tier ? action.subPath : undefined;
  state.activeAction = threshold || resume
    ? { type: 'soulCultivation', subPath: 'meditation', actionId: 'meditation', elapsedMs: 0, resume }
    : { type: 'idle' };
  if (injury) notify(events, resume ? 'Soul Injury • Automatic recovery started.' : SOUL_INJURY_MESSAGE, 'warning');
}

function enemyHit(state: GameState, stats: SoulStats, charged: boolean, rng: () => number) {
  const sf = state.soulForging;
  const a = sf.innerAbyss;
  const { enemy, skill } = abyssEncounter(a);
  const raw = charged ? skill.damage : randomInt(enemy.min, enemy.max, rng);
  const dr = stats.flatDR * (charged && skill.effect === 'pierce' ? .5 : 1);
  const damage = Math.max(1, Math.round((raw - dr) * (1 - stats.allDR / 100)));
  sf.damage += damage;
  a.lastSoulHit = { id: (a.lastSoulHit?.id ?? 0) + 1, source: 'incoming', damage };
  a.lastHit = `${charged ? skill.name : enemy.name} • +${damage} Soul Damage`;
  a.attackMs = 0;
  if (charged) {
    if (skill.effect === 'siphon') a.hp = Math.min(abyssEncounter(a).maxHp, a.hp + 250);
    if (skill.effect === 'lockout' || skill.effect === 'slow' || skill.effect === 'accuracy') {
      if (rng() * 100 >= stats.evade) {
        a.debuffSkillIndex = a.castIndex;
        a.debuffMs = 5000;
      } else a.lastHit += ' • debuff evaded';
    }
    finishCast(a);
  } else {
    a.attacks++;
    // Equal odds for hits 2, 3 and 4: roll one third, then half of the remaining cases.
    if (a.attacks === 1 || (a.attacks === 2 && rng() >= 1 / 3) || (a.attacks === 3 && rng() >= .5)) return;
    a.attacks = 0;
    a.castIndex = enemy.skills.length > 1 ? randomInt(0, enemy.skills.length - 1, rng) : 0;
    a.castMs = Math.round(enemy.skills[a.castIndex].ms * (1 + stats.window / 100));
  }
}

function project(state: GameState, stats: SoulStats, events: GameEvent[], rng: () => number, remaining: number) {
  const sf = state.soulForging;
  const active = activeMissions(state).map(({ clone, mission }) => ({ clone, mission, ...missionPreview(state, mission, stats) }));
  if (!active.length) {
    state.activeAction = { type: 'idle' };
    return 0;
  }
  const time = Math.min(remaining, ...active.map(m => m.clone.reformMs || Math.max(0, m.duration - m.clone.elapsedMs)));
  // Resolve simultaneous arrivals together: several failures can burst past a safe threshold.
  for (const { clone, mission, duration, chance, reform, failureMin, failureMax } of active) {
    if (clone.reformMs > 0) {
      clone.reformMs -= time;
      continue;
    }
    clone.elapsedMs += time;
    if (clone.elapsedMs < duration) continue;
    clone.elapsedMs = 0;
    if (rng() * 100 >= chance) {
      const failure = randomInt(failureMin, failureMax, rng);
      clone.reformMs = reform;
      clone.result = `Failed • +${failure} damage`;
      sf.damage += failure;
      continue;
    }
    sf.successes++;
    if (!sf.completedMissions.includes(mission.id)) sf.completedMissions = [...sf.completedMissions, mission.id];
    const loot = [...mission.drops];
    for (const { id, chance } of PROJECTION_BONUS_DROPS[mission.realm]) {
      if (rng() < chance) loot.push(id);
    }
    award(state, mission.xp * stats.xp, duration, loot, events);
    clone.result = sf.lastReward;
  }
  checkDamage(state, stats, Math.max(...active.map(m => SOUL_REALMS.indexOf(m.mission.realm))), events);
  return time;
}

function fight(state: GameState, stats: SoulStats, events: GameEvent[], rng: () => number, remaining: number) {
  const a = state.soulForging.innerAbyss;
  const { enemy, tier } = abyssEncounter(a);
  const stunned = a.stunMs > 0;
  const casting = a.castMs > 0;
  const debuff = a.debuffMs > 0 ? enemy.skills[a.debuffSkillIndex % enemy.skills.length].effect : null;
  const rate = debuff === 'slow' ? .5 : debuff === 'lockout' ? 0 : 1;
  const time = Math.min(remaining, a.debuffMs || Infinity, rate ? Math.max(0, stats.lashMs - a.lashMs) / rate : Infinity,
    stunned ? a.stunMs : casting ? a.castMs : Math.max(0, enemy.interval - a.attackMs));
  a.lashMs += time * rate;
  a.debuffMs = Math.max(0, a.debuffMs - time);
  if (stunned) a.stunMs -= time;
  else if (casting) a.castMs -= time;
  else a.attackMs += time;
  if (a.lashMs >= stats.lashMs) {
    a.lashMs = 0;
    if (debuff !== 'accuracy' || rng() >= .4) {
      strikeDemon(a, 'lash', randomInt(stats.lashMin, stats.lashMax, rng));
    } else a.lastHit = 'Soul Lash missed';
    if (a.hp <= 0) {
      clearLayer(state, stats, events, rng);
      return time;
    }
  }
  if (!stunned && (casting ? a.castMs <= 0 : a.attackMs >= enemy.interval)) enemyHit(state, stats, casting, rng);
  checkDamage(state, stats, tier, events);
  return time;
}

export function tickSoulForging(input: GameState, deltaMs: number, events: GameEvent[], rng: () => number = Math.random) {
  const state = draft(input);
  const sf = state.soulForging;
  const a = sf.innerAbyss;
  let remaining = deltaMs;
  let stats = getSoulStats(state);
  // Advance to the next event rather than simulating frames. Offline ticks can span many runs.
  while (remaining > 0 && state.activeAction.type === 'soulCultivation') {
    const action = state.activeAction;
    const skills = state.skills;
    const injured = sf.injured;
    let time: number;
    if (action.subPath === 'meditation') {
      const duration = sf.damage * 1000 / stats.recovery;
      time = Math.min(remaining, duration);
      if (time >= duration) {
        sf.damage = 0;
        sf.injured = false;
        state.activeAction = { type: 'idle' };
        if (action.resume && sf.autoResume) {
          const tier = soulActivityTier(state, action.resume);
          if (stats.resumeTier > tier) {
            const error = start(state, action.resume, rng);
            if (error) notify(events, error, 'warning');
          } else notify(events, 'Auto-resume does not cover this realm.', 'warning');
        }
      } else sf.damage -= stats.recovery * time / 1000;
    } else if (sf.injured) {
      state.activeAction = { type: 'idle' };
      break;
    } else if (action.subPath === 'projection') {
      time = project(state, stats, events, rng, remaining);
    } else {
      time = fight(state, stats, events, rng, remaining);
    }
    a.lockMs = Math.max(0, a.lockMs - time);
    a.pierceMs = Math.max(0, a.pierceMs - time);
    remaining -= time;
    if (remaining > 0 && (state.skills !== skills || sf.injured !== injured)) stats = getSoulStats(state);
  }
  return state;
}
