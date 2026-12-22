import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Brain, Flame, Lock, Orbit, Shield, Swords, Zap } from 'lucide-react';
import { ITEMS } from '../data/items';
import { DAO_PATHS, getPathStage, WORLD_REALMS } from '../data/realms';
import {
  abyssTier, getSoulForgingGlobalBonuses, PROJECTION_REALMS, SOUL_REALMS, SOUL_SUBPATH_META,
} from '../data/soulForging';
import {
  abyssEncounter, abyssRequirement, cloneCount, deflectDamage, getSoulCap, getSoulStats,
  missionPreview, missionRequirement, SoulStats,
} from '../engine/soulForging';
import { formatNumber, getLevelProgress } from '../engine/xp';
import { useGame } from '../state/GameContext';
import type { AbyssStrike, SoulSubPathId } from '../types/game';
import { ManualPicker } from './ManualPicker';
import { PathProgressBar, PathStageHeader } from './PathProgress';
import { MeditatingSilhouetteStage } from './QiMeditationChamber';
import { RealmRoadmap } from './RealmRoadmap';
import '../styles/soulForging.css';

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

function Meter({ value, max = 100, color, label, loop = false }: {
  value: number; max?: number; color: string; label: string; loop?: boolean;
}) {
  const pct = Math.min(100, Math.max(0, value * 100 / max));
  const fill = useRef<HTMLDivElement>(null);
  const previous = useRef(pct);
  useLayoutEffect(() => {
    if (fill.current) {
      fill.current.style.transitionDuration = loop && pct < previous.current ? '0s' : '';
    }
    previous.current = pct;
  }, [pct, loop]);

  return (
    <div className="sf-meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)}>
      <div ref={fill} key={label} style={{ transform: `scaleX(${pct / 100})`, background: color }} />
    </div>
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

function DemonMask({ boss, variant }: { boss: boolean; variant: number }) {
  return (
    <svg viewBox="-75 -65 150 130" className="sf-mask" aria-hidden="true" stroke="currentColor" fill="#150f25">
      <circle r="55" fill="none" opacity=".32" />
      <circle r="50" fill="none" strokeDasharray="1 5" />
      {boss && <path d="M-36 -23 L-40 -53 -15 -35 0 -62 15 -35 40 -53 36 -23Z" />}
      {[1, -1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d={`M10 -20 Q${56 + variant * 4} -26 50 -53 Q64 -22 29 0 L12 5Z`} />
          <path d="M0 -28 L15 -23 37 -14 30 11 23 14 18 34 0 47" />
          <path d="M4 8 L30 -5 17 9 7 12Z" fill="currentColor" />
          <path d="M6 25 L16 21 10 38Z M32 10 L53 2 31 24 27 44 22 25Z" />
          <path d="M3 -17 L12 -9 27 -13 M4 18 L19 14 M0 41 L3 29" fill="none" />
        </g>
      ))}
      <path d="M0 -24 L5 -12 0 0 -5 -12Z" fill="currentColor" />
    </svg>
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
      <div className={`sf-arena${casting ? ' casting' : ''}`}>
        <div className="sf-row">
          <span className="badge">Layer {layer} / 33</span>
          <span>{a.highestLayerCleared} cleared</span>
        </div>
        <div className="sf-target">
          <DemonMask boss={layer % 11 === 0} variant={running ? a.enemyIndex : 0} />
          <DamageNumbers strike={a.lastStrike} />
          <DamageNumbers strike={a.lastSoulHit} />
        </div>
        <h3 className="serif">{running ? enemy.name : `${farm ? 'Farm' : 'Push from'} Layer ${layer}`}</h3>
        {running ? <>
          <div className="sf-row">
            <span>{boss ? 'Boss' : 'Heart Demon'} • {enemy.min}–{enemy.max} damage</span>
            <strong>{a.hp} / {maxHp} HP</strong>
          </div>
          <Meter key={a.kills} label="Heart Demon health" value={a.hp} max={maxHp} color="#ef718e" />
          <div className="sf-row sf-cast" role="status">
            {casting ? <><strong>{skill.name} • {skill.damage} damage</strong><strong>Deflect! {seconds(a.castMs)}</strong></>
              : a.stunMs ? `Stunned • ${seconds(a.stunMs)}` : <>Next hit • {seconds(enemy.interval - a.attackMs)} <span>{a.attacks}/3 to charge</span></>}
          </div>
          <Meter loop={!casting} label={casting ? 'Deflect window' : 'Enemy attack'} color={casting ? '#fcd34d' : '#ac87ed'}
            value={casting ? a.castMs : a.attackMs} max={casting ? skill.ms * (1 + stats.window / 100) : enemy.interval} />
          <small>{a.lastHit || 'Soul Lash attacks automatically.'} {a.debuffMs > 0 && `• Debuffed ${seconds(a.debuffMs)}`}</small>
        </> : <>
          <span>{farm ? 'Repeat this cleared layer, even after automatic recovery.' : 'Defeat ten Heart Demons and a boss. Forced recovery resets the push to your checkpoint.'}</span>
          <small>{lock || (a.highestLayerCleared ? `Last clear: Layer ${a.highestLayerCleared}` : 'Clear a layer to unlock Farm mode.')}</small>
        </>}
      </div>
      <div className="sf-skills">
        <div className="sf-lash"><Zap size={17} /> Soul Lash<small>{stats.lashMin}–{stats.lashMax} / {seconds(stats.lashMs)}</small>
          <Meter loop label="Soul Lash" color="var(--jade)" max={stats.lashMs} value={running ? a.lashMs : 0} />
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

function Projection({ stats, running }: PanelProps) {
  const { state, onSoulCommand, onStopAction } = useGame();
  const sf = state.soulForging;
  const count = cloneCount(stats.level);
  const [realm, setRealm] = useState(() => PROJECTION_REALMS.find(m => m.id === sf.clones[0].mission)?.realm ?? 'mortal');
  const cores = state.inventory.demon_core ?? 0;
  return (
    <>
      <div className="sf-row">
        <strong>Soul Clones • {count} / 3</strong>
        <button className={`btn btn-sm ${running ? '' : 'btn-jade'}`} disabled={sf.injured || !sf.clones.slice(0, count).some(c => c.mission)}
          onClick={running ? onStopAction : () => onSoulCommand({ type: 'start', path: 'projection' })}>
          {running ? 'Recall Clones' : 'Dispatch Clones'}
        </button>
      </div>
      {sf.clones.slice(0, count).map((clone, i) => {
        const mission = PROJECTION_REALMS.find(m => m.id === clone.mission);
        const preview = mission && missionPreview(state, mission, stats);
        return (
          <div key={i} className="sf-well sf-stack">
            <label className="sf-row">Clone {i + 1}
              <select value={clone.mission ?? ''} onChange={e => onSoulCommand({ type: 'assign', clone: i, mission: e.target.value || null })}>
                <option value="">Unassigned</option>
                {PROJECTION_REALMS.map(m => (
                  <option key={m.id} value={m.id} disabled={!!missionRequirement(state, m)}>{m.name} • Lv {m.level}</option>
                ))}
              </select>
            </label>
            {preview && <>
              <div className="sf-row">
                <span>{preview.chance}% success • +{preview.failure} on failure</span>
                <span>{clone.reformMs ? `Re-forming • ${seconds(clone.reformMs)}` : `${running ? '' : 'Ready • '}${seconds(Math.max(0, preview.duration - clone.elapsedMs))}`}</span>
              </div>
              <Meter loop label={`Clone ${i + 1}`} value={clone.reformMs ? preview.reform - clone.reformMs : clone.elapsedMs}
                max={clone.reformMs ? preview.reform : preview.duration} color={clone.reformMs ? '#fb7185' : 'var(--jade)'} />
              {clone.reformMs > 0 && clone.result && <small>{clone.result}</small>}
            </>}
          </div>
        );
      })}
      {count < sf.clones.length && (
        <div className="sf-locked-clones">
          {sf.clones.slice(count).map((_, i) => (
            <div key={count + i} className="sf-well sf-locked-clone">
              <Lock size={15} aria-hidden="true" />
              <div>
                <strong>Clone {count + i + 1}</strong>
                <small>Unlocks at Lv {count + i === 1 ? 40 : 75}</small>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="sf-row">
        <strong>Demon Cores: {cores} • Upgrades {sf.upgradeLevel}/10</strong>
        {sf.upgradeLevel < 10 && <button className="btn btn-xs btn-gold" disabled={cores < stats.upgradeCost} onClick={() => onSoulCommand({ type: 'upgrade' })}>
          {sf.upgradeLevel % 2 ? '−4% failure damage' : '+2% success'} • {stats.upgradeCost} cores
        </button>}
      </div>
      <div className="sf-tabs">
        {SOUL_REALMS.map(r => <button className="btn btn-sm" key={r} aria-pressed={realm === r}
          onClick={() => setRealm(r)}>{WORLD_REALMS[r].name.split(' ')[0]}</button>)}
      </div>
      {PROJECTION_REALMS.filter(m => m.realm === realm).map(m => {
        const requirement = missionRequirement(state, m);
        const preview = missionPreview(state, m, stats);
        return (
          <div key={m.id} className={`sf-realm${preview.count ? ' assigned' : ''}`}>
            <div className="sf-row"><strong>Lv {m.level} • {m.name}</strong>
              {m.key && <span className="badge gold">Secret</span>}
            </div>
            <span>{preview.chance}% • {seconds(preview.duration)} • {formatNumber(Math.round(m.xp * stats.xp))} XP • +{preview.failure} damage{m.backlash && ` (incl. ${m.backlash} backlash)`}</span>
            <small>{m.drops.map(id => ITEMS[id].name).join(' • ')}</small>
            {requirement ? <small className="sf-warn">Requires {requirement}</small> :
              <div className="sf-tags">{sf.clones.slice(0, count).map((c, i) =>
                <button key={i} className="btn btn-xs" aria-pressed={c.mission === m.id}
                  onClick={() => onSoulCommand({ type: 'assign', clone: i, mission: c.mission === m.id ? null : m.id })}>
                  {c.mission === m.id ? 'Remove' : 'Assign'} #{i + 1}
                </button>)}</div>}
          </div>
        );
      })}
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
  const cap = getSoulCap(state);
  const capped = !progress.isMax && level >= cap.level;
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
          <PathProgressBar label={`Soul Forging XP • Lv ${level} / 99`} color={DAO_PATHS.soul.color} pct={progress.pct}
            value={progress.isMax ? 'Eternal Apex Reached' : capped ? 'XP paused'
              : `${formatNumber(progress.xpIntoLevel)} / ${formatNumber(progress.xpNeededForNext)} (${Math.floor(progress.pct)}%)`} />
          <div className="sf-row">
            <span>Body Refining Lv {cap.bodyLevel}</span>
            <span>Soul limit (+25%) • Lv {cap.bodyCap}</span>
          </div>
          {cap.requirement && <small className={capped ? 'sf-warn' : ''}>Beyond Lv {Math.max(level, cap.level)}: {cap.requirement}.</small>}
          <PathProgressBar label={sf.injured ? 'Soul Injury • −30% recovery' : 'Soul Damage'}
            value={`${Math.ceil(sf.damage)} / 100`} pct={sf.damage} color={sf.injured ? '#fb7185' : '#f472b6'} />
        </section>
        <ManualPicker skill="soulCultivation" manual={ITEMS[book.id]} />
        <section className="panel sf-stack">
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
      <div className="sf-stack">
        <section className="panel sf-stack sf-workbench">
          <ActivityTitle path="innerAbyss" running={active === 'innerAbyss'} />
          <Abyss stats={stats} running={active === 'innerAbyss'} />
        </section>
        <SoulGearBonuses stats={stats} />
        <Automation stats={stats} />
      </div>
      <section className="panel sf-stack sf-workbench sf-projection">
        <ActivityTitle path="projection" running={active === 'projection'} />
        <Projection stats={stats} running={active === 'projection'} />
      </section>
      <section className="panel sf-stack sf-roadmap">
        <RealmRoadmap key={stage.worldRealm} path="soul" stageIndex={stage.index}
          progressPct={progress.pct} initialPlane={stage.worldRealm} />
      </section>
    </div>
  );
}
