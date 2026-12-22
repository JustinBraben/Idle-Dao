import { useLayoutEffect, useRef, useState } from 'react';
import {
  Atom, Castle, Check, Clock, CloudMoon, Eclipse, Gift, Landmark, Lock, MountainSnow,
  Orbit, Sparkles, Trees, Users, Vault, Waves, Wind, X, type LucideIcon,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { PROJECTION_BONUS_DROPS, type ProjectionRealm } from '../data/soulForging';
import { cloneCount, missionPreview, type SoulStats } from '../engine/soulForging';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import type { SoulClone } from '../types/game';
import { ItemGlyph } from './Icons';
import { type HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';
import { SoulMeter } from './SoulMeter';

const REALM_ART: Record<string, [LucideIcon, string]> = {
  woods: [Trees, '#5eead4'], river: [Waves, '#7dd3fc'], court: [Landmark, '#fbbf77'],
  ruin: [Castle, '#93c5fd'], mirror: [Eclipse, '#f0abfc'], cloud: [CloudMoon, '#c4b5fd'],
  peaks: [MountainSnow, '#6ee7b7'], starfield: [Sparkles, '#a5b4fc'], vault: [Vault, '#fde68a'],
  rift: [Orbit, '#d8b4fe'], sea: [Wind, '#67e8f9'], origin: [Atom, '#fcd34d'],
};

function projectionDamageRange({ failureMin, failureMax }: ReturnType<typeof missionPreview>) {
  return failureMin === failureMax ? `${failureMin}` : `${failureMin}–${failureMax}`;
}

function RealmEmblem({ mission }: { mission: ProjectionRealm }) {
  const [Icon, color] = REALM_ART[mission.id];
  return (
    <span className="sf-emblem" aria-hidden="true" style={{ color }}>
      <Icon size={26} strokeWidth={1.5} />
    </span>
  );
}

function ProjectionRewards({ mission, close }: { mission: ProjectionRealm; close: () => void }) {
  const { state } = useGame();
  const dialog = useRef<HTMLDialogElement>(null);
  const [hovered, setHovered] = useState<HoveredDropState | null>(null);
  useLayoutEffect(() => { dialog.current?.showModal(); }, []);
  const groups = [
    { label: 'Guaranteed', drops: mission.drops.map(id => ({ id, chance: 1 })) },
    { label: 'Bonus rolls', drops: PROJECTION_BONUS_DROPS[mission.realm] },
  ];

  return (
    <dialog ref={dialog} className="modal-card sf-rewards" aria-label={`Possible rewards: ${mission.name}`}
      onClose={close} onClick={e => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}>
      <div className="sf-rewards-content">
        <button type="button" className="m2-inspector-close-btn" aria-label="Close possible rewards" onClick={() => dialog.current?.close()}>
          <X size={16} />
        </button>
        <header>
          <RealmEmblem mission={mission} />
          <div>
            <span>Possible Rewards</span>
            <h3 className="serif">{mission.name}</h3>
          </div>
        </header>
        <div className="sf-reward-groups">
          {groups.map(({ label, drops }) => (
            <div key={label}>
              <h4>{label}</h4>
              {drops.map(({ id, chance }) => {
                const item = ITEMS[id];
                const rarity = RARITY_META[item.rarity];
                const learned = item.mindScripture && state.soulForging.scriptures.includes(id);
                const odds = `${chance * 100}%`;
                const showDetails = (target: HTMLElement) => setHovered({
                  itemId: id, anchorRect: target.getBoundingClientRect(), dropChanceLabel: odds, dropQtyLabel: '1',
                });
                return (
                  <div key={id} className="sf-reward-item" tabIndex={0}
                    onMouseEnter={e => showDetails(e.currentTarget)} onMouseLeave={() => setHovered(null)}
                    onFocus={e => showDetails(e.currentTarget)} onBlur={() => setHovered(null)}>
                    <span className="mono">1×</span>
                    <ItemGlyph icon={item.icon} size={18} color={rarity.color} />
                    <strong style={{ color: rarity.color }}>{item.name}</strong>
                    <span className="mono">{learned ? 'Learned' : odds}</span>
                    {(learned || !!state.inventory[id]) && <Check size={15} color="var(--jade)" aria-label="Owned" />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <footer>Per successful clone. Bonus drops roll independently. <Check size={13} /> Owned</footer>
        {hovered && <ItemHoverTooltip hovered={hovered} state={state} inline />}
      </div>
    </dialog>
  );
}

interface ProjectionRealmCardProps {
  mission: ProjectionRealm;
  requirement: string;
  stats: SoulStats;
  running: boolean;
}

function cloneProgress(clone: SoulClone | undefined, running: boolean, preview: ReturnType<typeof missionPreview>) {
  const reforming = !!clone?.reformMs;
  const duration = reforming ? preview.reform : preview.duration;
  const remaining = clone?.reformMs || Math.max(0, duration - (clone?.elapsedMs ?? 0));
  const status = running && clone?.dispatched ? (reforming ? 'Re-forming' : 'Projecting')
    : reforming ? 'Cooldown' : clone?.elapsedMs ? 'Paused' : 'Ready';
  return {
    status, time: `${(remaining / 1000).toFixed(1)}s`,
    meter: { value: duration - remaining, max: duration, color: reforming ? '#fb7185' : 'var(--jade)' },
  };
}

export function ProjectionRealmCard({ mission, requirement, stats, running }: ProjectionRealmCardProps) {
  const { state, onSoulCommand } = useGame();
  const [selected, setSelected] = useState<number | null>(null);
  const [showRewards, setShowRewards] = useState(false);
  if (mission.key && requirement) {
    return (
      <article className="sf-mission sf-secret-locked" aria-label="Locked secret realm">
        <span className="sf-emblem" aria-hidden="true"><Lock size={18} /></span>
        <div>
          <strong>Secret Realm</strong>
          <small>{requirement}</small>
        </div>
      </article>
    );
  }

  const sf = state.soulForging;
  const clones = sf.clones.slice(0, cloneCount(stats.level));
  const assigned = clones.flatMap((c, i) => c.mission === mission.id ? [i] : []);
  const dispatched = running ? assigned.filter(i => clones[i].dispatched) : [];
  const available = clones.findIndex(c => !running || !c.dispatched);
  const index = selected !== null && clones[selected] ? selected : dispatched[0] ?? assigned[0] ?? Math.max(0, available);
  const clone = clones[index];
  const active = running && clone.dispatched;
  const here = clone.mission === mission.id;
  const projecting = active && here;
  const preview = missionPreview(state, mission, stats, index);
  const showTeam = clones.length > 1 && !requirement;
  const progress = cloneProgress(here && !requirement ? clone : undefined, running, preview);
  const joining = dispatched.length > 0 && !projecting;

  return (
    <article className={`sf-mission${dispatched.length ? ' active' : ''}`} aria-label={mission.name}>
      <header>
        <RealmEmblem mission={mission} />
        <div>
          <div className="sf-tags">
            <strong>{mission.name}</strong>
            <span>Lv {mission.level}</span>
            {mission.key && <span className="badge gold">Secret</span>}
          </div>
          <div className="sf-mission-risk">
            {here && clone.reformMs > 0 && clone.result ? <b>{clone.result}</b>
              : <span>Failure damage <b>{projectionDamageRange(preview)}</b></span>}
            <span>+{formatNumber(Math.round(mission.xp * stats.xp))} XP</span>
          </div>
        </div>
        <div className="sf-mission-odds">
          <span><b>{preview.chance}%</b> {joining ? `with C${index + 1}` : 'success'}</span>
          <span className="mono"><Clock size={11} /> {(preview.duration / 1000).toFixed(1)}s</span>
        </div>
      </header>
      {showTeam && (
        <div className="sf-team" role="group" aria-label={`Select a clone for ${mission.name}`}>
          {clones.map((c, i) => {
            const timer = c.mission === mission.id ? cloneProgress(c, running, preview) : null;
            const away = running && c.dispatched;
            return (
              <div key={i} className={`sf-teammate${dispatched.includes(i) ? ' active' : ''}`}>
                <button type="button" aria-pressed={i === index} onClick={() => setSelected(i)}>
                  <strong aria-label={`Clone ${i + 1}`}>C{i + 1}</strong>
                  <span className={timer && c.reformMs ? 'sf-warn' : undefined}>
                    {timer ? timer.status : away ? 'Elsewhere' : 'Available'}
                  </span>
                  {timer && <span className="mono">{timer.time}</span>}
                </button>
                {timer && <SoulMeter loop label={`${mission.name} • Clone ${i + 1} progress`} {...timer.meter} />}
              </div>
            );
          })}
        </div>
      )}
      <div className="sf-mission-body">
        {requirement ? (
          <span className="sf-requirement"><Lock size={12} /> Requires {requirement}</span>
        ) : showTeam ? (
          <span className="sf-team-count"><Users size={14} />
            {dispatched.length ? `${dispatched.length} active` : `${assigned.length} assigned`}
          </span>
        ) : (
          <div className="sf-mission-stats">
            <div className="sf-row">
              {progress.status}
              {progress.status !== 'Ready' && <span className="mono">{progress.time}</span>}
            </div>
            <SoulMeter loop label={`${mission.name} progress`} {...progress.meter} />
          </div>
        )}
        <button type="button" className="btn btn-xs" aria-haspopup="dialog" onClick={() => setShowRewards(true)}>
          <Gift size={13} /> View Possible Rewards
        </button>
        {!requirement && (
          <button type="button" className={`btn btn-sm ${projecting ? '' : 'btn-jade'}`} disabled={sf.injured}
            onClick={() => onSoulCommand(projecting
              ? { type: 'assign', clone: index, mission: null }
              : { type: 'dispatch', clone: index, mission: mission.id })}>
            {projecting ? 'Recall' : active ? 'Switch' : 'Start'}{showTeam && ` Clone ${index + 1}`}
          </button>
        )}
      </div>
      {showRewards && <ProjectionRewards mission={mission} close={() => setShowRewards(false)} />}
    </article>
  );
}
