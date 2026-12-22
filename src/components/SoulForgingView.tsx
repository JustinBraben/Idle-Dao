import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Brain, Check, ChevronsUp, CirclePause, Crown, Dumbbell, Flame, Lock, Orbit, Shield, Swords, Zap } from 'lucide-react';
import { ITEMS } from '../data/items';
import { DAO_PATHS, getPathStage, WORLD_REALMS } from '../data/realms';
import {
  abyssTier, getSoulForgingGlobalBonuses, PROJECTION_REALMS, SOUL_REALMS, SOUL_SUBPATH_META,
} from '../data/soulForging';
import {
  abyssEncounter, abyssRequirement, cloneCount, cloneUpgradeBonuses, deflectDamage, getSoulCap, getSoulStats,
  missionRequirement, SoulStats,
} from '../engine/soulForging';
import { formatNumber, getLevelProgress } from '../engine/xp';
import { useGame } from '../state/GameContext';
import type { AbyssStrike, SoulSubPathId } from '../types/game';
import { AbyssGate, HeartDemonPortrait } from './HeartDemonPortrait';
import { ItemGlyph, SkillIcon } from './Icons';
import { ManualPicker } from './ManualPicker';
import { PathProgressBar, PathStageHeader } from './PathProgress';
import { ProjectionRealmCard } from './ProjectionRealmCard';
import { MeditatingSilhouetteStage } from './QiMeditationChamber';
import { RealmRoadmap } from './RealmRoadmap';
import { SoulMeter } from './SoulMeter';
import '../styles/soulForging.css';

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

const CAP_TARGETS = {
  body: { icon: Dumbbell, label: 'Body Refining' },
  abyss: { icon: Flame, label: 'Inner Abyss' },
  projection: { icon: Orbit, label: 'Projection' },
  ascension: { icon: Crown, label: 'Ascend to' },
};

function SoulLimit({ level }: { level: number }) {
  const { state } = useGame();
  const cap = getSoulCap(state);
  return (
    <section className="sf-limit" aria-label="Soul Forging level limit">
      <div className="sf-limit-levels">
        <div style={{ color: DAO_PATHS.body.color }}>
          <SkillIcon skill="bodyCultivation" size={18} />
          <span>Body Refining</span>
          <b>Lv {cap.bodyLevel}</b>
        </div>
        <ArrowRight size={16} aria-hidden="true" />
        <div style={{ color: DAO_PATHS.soul.color }}>
          <SkillIcon skill="soulCultivation" size={18} />
          <span>Soul limit</span>
          <b>Lv {cap.bodyCap}</b>
        </div>
      </div>
      <div className="sf-limit-goals">
        {cap.requirements.length ? <>
          <div className="sf-row">
            <strong>To reach Soul Lv {Math.max(level, cap.level) + 1}</strong>
            {level >= cap.level && <span className="badge"><CirclePause size={12} /> XP paused</span>}
          </div>
          <ul>
            {cap.requirements.map(goal => {
              const { icon: Icon, label } = CAP_TARGETS[goal.type];
              const target = goal.type === 'body' ? `Lv ${goal.level}` : goal.type === 'abyss'
                ? `Layer ${goal.layer}` : WORLD_REALMS[goal.realm].name;
              return (
                <li key={goal.type} className={goal.met ? 'met' : ''}>
                  {goal.met ? <Check size={14} aria-label="Completed" /> : <Icon size={14} />}
                  {label} <b>{target}</b>
                </li>
              );
            })}
          </ul>
        </> : <strong className="sf-goals-complete"><Check size={16} /> All level requirements met</strong>}
      </div>
    </section>
  );
}

function SoulGearBonuses({ stats }: { stats: SoulStats }) {
  return (
    <section className="panel sf-stack">
      <h3 className="panel-title">Soul Gear Bonuses</h3>
      <div className="sf-tags">
        <span className="badge">{stats.dps} total DPS</span>
        <span className="badge">{stats.flatDR} damage reduction</span>
        <span className="badge">{stats.evade}% debuff evasion</span>
        {stats.allDR > 0 && <span className="badge">−{stats.allDR}% all damage</span>}
      </div>
    </section>
  );
}

function Automation({ stats }: { stats: SoulStats }) {
  const { state, onSoulCommand, openShop } = useGame();
  const sf = state.soulForging;
  return (
    <section className="panel sf-stack">
      <div className="sf-row">
        <h3 className="panel-title">Auto-Meditation</h3>
        <button className="btn btn-xs btn-gold" onClick={() => openShop('soulCultivation')}>Sect Pavilion</button>
      </div>
      <label className="sf-row">
        <span><input type="checkbox" checked={sf.autoResume && !!stats.resumeTier} disabled={!stats.resumeTier}
          onChange={() => onSoulCommand({ type: 'toggle', setting: 'autoResume' })} /> Recover & resume</span>
        {stats.resumeTier ? WORLD_REALMS[SOUL_REALMS[stats.resumeTier - 1]].name : 'Locked'}
      </label>
      <div className="sf-row">
        <label><input type="checkbox" checked={sf.autoThreshold && !!stats.threshold} disabled={!stats.threshold}
          onChange={() => onSoulCommand({ type: 'toggle', setting: 'autoThreshold' })} /> Early meditation</label>
        {stats.thresholds.length > 1 ? (
          <select aria-label="Early meditation threshold" value={stats.threshold}
            onChange={e => onSoulCommand({ type: 'threshold', value: Number(e.target.value) })}>
            {stats.thresholds.map(value => <option key={value} value={value}>{value}%</option>)}
          </select>
        ) : stats.threshold ? `${stats.threshold}%` : 'Locked'}
      </div>
    </section>
  );
}

const STRIKE_LABELS = { lash: 'Soul Lash', pierce: 'Mind Pierce', deflect: 'Deflect', incoming: 'Soul Damage' };

function DamageNumbers({ strike }: { strike?: AbyssStrike }) {
  const previous = useRef(strike);
  const [hits, setHits] = useState<AbyssStrike[]>([]);
  useEffect(() => {
    if (strike && strike !== previous.current) {
      setHits(current => [...current.filter(hit => hit.source !== strike.source), strike]);
    }
    previous.current = strike;
  }, [strike]);

  return hits.map(hit => (
    <span key={hit.id} className={`sf-hit ${hit.source}`}
      onAnimationEnd={() => setHits(current => current.filter(h => h.id !== hit.id))}>
      {STRIKE_LABELS[hit.source]} <b>{hit.source === 'incoming' ? '+' : '−'}{formatNumber(hit.damage)}</b>
    </span>
  ));
}

function ActivityTitle({ path, running }: { path: SoulSubPathId; running: boolean }) {
  const Icon = { innerAbyss: Flame, projection: Orbit, meditation: Brain }[path];
  return (
    <h3 className="panel-title sf-activity">
      <Icon size={17} /> {SOUL_SUBPATH_META[path].name}
      {running && <span className="badge jade">Active</span>}
    </h3>
  );
}

interface PanelProps { stats: SoulStats; running: boolean }

function Abyss({ stats, running }: PanelProps) {
  const { state, onSoulCommand, onStopAction } = useGame();
  const sf = state.soulForging;
  const a = sf.innerAbyss;
  const farm = a.mode === 'farm';
  const layer = running ? a.currentLayer : farm ? a.farmLayer : a.startingCheckpoint;
  const realm = SOUL_REALMS[abyssTier(layer)];
  const { enemy, skill, boss, maxHp } = abyssEncounter(a);
  const casting = running && a.castMs > 0;
  const routeLocked = running || (state.activeAction.type === 'soulCultivation' && state.activeAction.resume === 'innerAbyss');
  const lock = abyssRequirement(state, layer);
  return (
    <>
      <div className="sf-row">
        <div className="sf-tags">
          <button className="btn btn-sm" aria-pressed={!farm} disabled={routeLocked}
            onClick={() => onSoulCommand({ type: 'push', checkpoint: a.startingCheckpoint })}>Push</button>
          <button className="btn btn-sm" aria-pressed={farm} disabled={routeLocked || !a.highestLayerCleared}
            onClick={() => onSoulCommand({ type: 'farm', layer: a.farmLayer })}>Farm</button>
        </div>
        {farm ? (
          <select aria-label="Farm layer" value={a.farmLayer} disabled={routeLocked}
            onChange={e => onSoulCommand({ type: 'farm', layer: Number(e.target.value) })}>
            {Array.from({ length: a.highestLayerCleared }, (_, i) => (
              <option key={i} value={i + 1}>Layer {i + 1}{(i + 1) % 11 === 0 && ' • Boss'}</option>
            ))}
          </select>
        ) : (
          <select aria-label="Starting checkpoint" value={a.startingCheckpoint} disabled={routeLocked}
            onChange={e => onSoulCommand({ type: 'push', checkpoint: e.target.value === '23' ? 23 : e.target.value === '12' ? 12 : 1 })}>
            {([1, 12, 23] as const).map(n => (
              <option key={n} value={n} disabled={!!abyssRequirement(state, n)}>L{n} • {WORLD_REALMS[SOUL_REALMS[abyssTier(n)]].name} • Lv {[1, 51, 81][abyssTier(n)]}</option>
            ))}
          </select>
        )}
      </div>
      <div className={`sf-arena${casting ? ' casting' : ''}`} data-gate={running ? undefined : realm}
        data-boss={running && boss ? true : undefined}>
        <div className="sf-arena-header">
          <span className="badge">Layer {layer} / 33</span>
          {running && (boss
            ? <span className="badge sf-boss-badge">Boss</span>
            : <span className="badge"><Swords size={13} aria-hidden="true" />Regular</span>)}
          <span>{a.highestLayerCleared} cleared</span>
        </div>
        <div className="sf-target">
          {running ? <>
            <HeartDemonPortrait portrait={enemy.portrait} boss={boss} />
            <DamageNumbers strike={a.lastStrike} />
            <DamageNumbers strike={a.lastSoulHit} />
          </> : <AbyssGate realm={realm} />}
        </div>
        <h3 className="serif">{running ? enemy.name : `${farm ? 'Farm' : 'Push from'} Layer ${layer}`}</h3>
        <div className="sf-encounter">
          {running ? <>
            <div className="sf-row">
              <span>{enemy.min}–{enemy.max} damage per hit</span>
              <strong>{a.hp} / {maxHp} HP</strong>
            </div>
            <SoulMeter key={a.kills} label={boss ? 'Boss health' : 'Heart Demon health'} value={a.hp} max={maxHp} color="#ef718e" />
            <div className="sf-row sf-cast" role="status">
              {casting ? <><strong>{skill.name} • {skill.damage} damage</strong><strong>Deflect! {seconds(a.castMs)}</strong></>
                : a.stunMs ? `Stunned • ${seconds(a.stunMs)}` : <>Next hit • {seconds(enemy.interval - a.attackMs)} <span>Charges after 2–4 hits</span></>}
            </div>
            <SoulMeter loop={!casting} label={casting ? 'Deflect window' : 'Enemy attack'} color={casting ? '#fcd34d' : '#ac87ed'}
              value={casting ? a.castMs : a.attackMs} max={casting ? skill.ms * (1 + stats.window / 100) : enemy.interval} />
            <small>{a.lastHit || 'Soul Lash attacks automatically.'} {a.debuffMs > 0 && `• Debuffed ${seconds(a.debuffMs)}`}</small>
          </> : <>
            <span>{farm ? 'Repeat this cleared layer, even after automatic recovery.' : 'Defeat ten Heart Demons and a boss. Forced recovery resets the push to your checkpoint.'}</span>
            <small>{lock || (a.highestLayerCleared ? `Last clear: Layer ${a.highestLayerCleared}` : 'Clear a layer to unlock Farm mode.')}</small>
          </>}
        </div>
      </div>
      <div className="sf-skills">
        <div className="sf-lash"><Zap size={17} /> Soul Lash<small>{stats.lashMin}–{stats.lashMax} / {seconds(stats.lashMs)}</small>
          <SoulMeter loop label="Soul Lash" color="var(--jade)" max={stats.lashMs} value={running ? a.lashMs : 0} />
        </div>
        <button className={`btn ${casting ? 'btn-gold' : ''}`} disabled={!casting}
          onClick={() => onSoulCommand({ type: 'technique', skill: 'deflect' })}>
          <Shield size={17} /> Deflect<small>{casting ? `Block • ${deflectDamage(stats, skill)} hit` : 'Block & reflect'}</small>
        </button>
        <button className="btn" disabled={!running || a.pierceMs > 0}
          onClick={() => onSoulCommand({ type: 'technique', skill: 'pierce' })}>
          <Swords size={17} /> Mind Pierce<small>{a.pierceMs ? seconds(a.pierceMs) : `${stats.lash * 3} hit • 15s`}</small>
        </button>
        <button className="btn" disabled={!running || a.lockMs > 0}
          onClick={() => onSoulCommand({ type: 'technique', skill: 'lock' })}>
          <Lock size={17} /> Mind Lock<small>{a.lockMs ? seconds(a.lockMs) : `Stun • ${stats.lockMs / 1000}s`}</small>
        </button>
      </div>
      <button className={`btn ${running ? '' : 'btn-jade'}`} disabled={sf.injured || !!lock}
        onClick={running ? onStopAction : () => onSoulCommand({ type: 'start', path: 'innerAbyss' })}>
        {running ? 'Leave Abyss' : farm ? `Farm Layer ${layer}` : `Enter Layer ${layer}`}
      </button>
    </>
  );
}

function CloneUpgrades({ cost }: { cost: number }) {
  const { state, onSoulCommand } = useGame();
  const cores = state.inventory.demon_core ?? 0;
  const rank = state.soulForging.upgradeLevel;
  const maxed = rank >= 10;
  const current = cloneUpgradeBonuses(rank);
  const next = cloneUpgradeBonuses(maxed ? rank : rank + 1);
  return (
    <section className="sf-upgrades" aria-label="Clone upgrades">
      <div className="sf-row">
        <strong><ChevronsUp size={18} /> Clone Upgrades</strong>
        <span className="sf-core-balance">
          <ItemGlyph icon={ITEMS.demon_core.icon} size={16} color="var(--gold)" />
          {formatNumber(cores)} Demon {cores === 1 ? 'Core' : 'Cores'}
        </span>
      </div>
      <div className="sf-upgrade-rank">
        Lv {rank} / 10
        <div aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => <span key={i} className={i < rank ? 'filled' : undefined} />)}
        </div>
      </div>
      <div className="sf-row sf-upgrade-bonuses">
        <span>Success <b>{current.success ? `+${current.success}%` : '0%'}</b>{next.success > current.success && <em> → +{next.success}%</em>}</span>
        <span>Failure damage <b>{current.failureDR ? `−${current.failureDR}%` : '0%'}</b>{next.failureDR > current.failureDR && <em> → −{next.failureDR}%</em>}</span>
      </div>
      <button type="button" className="btn btn-gold" disabled={maxed || cores < cost}
        onClick={() => onSoulCommand({ type: 'upgrade' })}>
        {maxed ? 'All clones fully upgraded' : `Upgrade All Clones • ${cost} cores`}
      </button>
    </section>
  );
}

function Projection({ stats, running }: PanelProps) {
  const { state, onSoulCommand, onStopAction } = useGame();
  const sf = state.soulForging;
  const count = cloneCount(stats.level);
  const [realm, setRealm] = useState(() => PROJECTION_REALMS.find(m => m.id === sf.clones[0].mission)?.realm ?? 'mortal');
  const missions = PROJECTION_REALMS.map(mission => ({ mission, requirement: missionRequirement(state, mission) }));
  return (
    <>
      <div className="sf-row">
        <ActivityTitle path="projection" running={running} />
        <button className={`btn btn-sm ${running ? '' : 'btn-jade'}`} disabled={sf.injured || !sf.clones.slice(0, count).some(c => c.mission)}
          onClick={running ? onStopAction : () => onSoulCommand({ type: 'start', path: 'projection' })}>
          {running ? 'Recall All' : 'Dispatch All'}
        </button>
      </div>
      <CloneUpgrades cost={stats.upgradeCost} />
      {sf.clones.slice(0, count).map((clone, i) => (
        <label key={i} className="sf-clone">Clone {i + 1}
          <select value={clone.mission ?? ''} onChange={e => onSoulCommand({ type: 'assign', clone: i, mission: e.target.value || null })}>
            <option value="">Unassigned</option>
            {missions.map(({ mission, requirement }) => {
              if (mission.key && requirement) {
                return clone.mission === mission.id
                  ? <option key={mission.id} value={mission.id} disabled>Locked Secret Realm</option>
                  : null;
              }
              return <option key={mission.id} value={mission.id} disabled={!!requirement}>{mission.name} • Lv {mission.level}</option>;
            })}
          </select>
        </label>
      ))}
      {count < sf.clones.length && (
        <div className="sf-locked-clones">
          {sf.clones.slice(count).map((_, i) => (
            <div key={count + i} className="sf-locked-clone">
              <Lock size={15} aria-hidden="true" />
              <div>
                <strong>Clone {count + i + 1}</strong>
                <small>Unlocks at Lv {count + i === 1 ? 40 : 75}</small>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="sf-tabs">
        {SOUL_REALMS.map(r => <button className="btn btn-sm" key={r} aria-pressed={realm === r}
          onClick={() => setRealm(r)}>{WORLD_REALMS[r].name.split(' ')[0]}</button>)}
      </div>
      {missions.filter(({ mission }) => mission.realm === realm).map(({ mission, requirement }) => (
        <ProjectionRealmCard key={mission.id} mission={mission} requirement={requirement} stats={stats} running={running} />
      ))}
    </>
  );
}

export function SoulForgingView() {
  const { state, onSoulCommand, onStopAction } = useGame();
  const sf = state.soulForging;
  const stats = getSoulStats(state);
  const { book, level } = stats;
  const progress = getLevelProgress(state.skills.soulCultivation.xp);
  const bonuses = getSoulForgingGlobalBonuses(state);
  const action = state.activeAction.type === 'soulCultivation' ? state.activeAction : null;
  const active = action?.subPath;
  const meditating = active === 'meditation';
  const stage = getPathStage('soul', state.paths.soul.stageIndex);
  return (
    <div className="sf-page">
      <div className="sf-stack sf-summary">
        <section className="panel m2-path-progress m2-natural-path" style={{ borderColor: `${DAO_PATHS.soul.color}44` }}>
          <PathStageHeader path="soul" worldRealm={state.worldRealm} stage={stage}>
            <span className="badge">+{bonuses.accuracyMultPct}% Accuracy</span>
            <span className="badge">+{bonuses.critChance}% Crit</span>
            <span className="badge">+{bonuses.mentalResistance} Mental Resistance</span>
          </PathStageHeader>
          <SoulLimit level={level} />
          <PathProgressBar label={sf.injured ? 'Soul Injury • −30% recovery' : 'Soul Damage'}
            value={`${Math.ceil(sf.damage)} / 100`} pct={sf.damage} color={sf.injured ? '#fb7185' : '#f472b6'} />
        </section>
        <ManualPicker skill="soulCultivation" manual={ITEMS[book.id]} />
        <section className="panel sf-stack sf-meditation">
          <div className="sf-row">
            <ActivityTitle path="meditation" running={meditating} />
            {sf.damage > 0 && !(meditating && sf.injured) && (
              <button className={`btn btn-sm ${meditating ? '' : 'btn-jade'}`}
                onClick={meditating ? onStopAction : () => onSoulCommand({ type: 'start', path: 'meditation' })}>
                {meditating ? 'Stop Meditation' : 'Begin Meditation'}
              </button>
            )}
          </div>
          <MeditatingSilhouetteStage theme="mind" tier={book.tier} manualName={book.name}
            accentColor={book.accentColor} isTraining={meditating} />
          <div className="sf-row">
            <strong>{stats.recovery.toFixed(2)} recovered / s</strong>
            <span>{sf.damage ? `${Math.ceil(sf.damage / stats.recovery)}s to full recovery` : 'Soul at peace'}</span>
          </div>
          {action?.resume && <small>Resuming {SOUL_SUBPATH_META[action.resume].name} at zero Soul Damage.</small>}
        </section>
      </div>
      <div className="sf-stack sf-abyss">
        <section className="panel sf-stack sf-workbench">
          <ActivityTitle path="innerAbyss" running={active === 'innerAbyss'} />
          <Abyss stats={stats} running={active === 'innerAbyss'} />
        </section>
        <SoulGearBonuses stats={stats} />
        <Automation stats={stats} />
      </div>
      <section className="panel sf-stack sf-workbench sf-projection">
        <Projection stats={stats} running={active === 'projection'} />
      </section>
      <section className="panel sf-stack sf-roadmap">
        <RealmRoadmap key={stage.worldRealm} path="soul" stageIndex={stage.index}
          progressPct={progress.pct} initialPlane={stage.worldRealm} />
      </section>
    </div>
  );
}
