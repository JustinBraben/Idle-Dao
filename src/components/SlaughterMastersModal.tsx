import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronRight,
  Coins,
  Flame,
  Lock,
  RefreshCw,
  Shield,
  Skull,
  Swords,
  X,
} from 'lucide-react';
import { getMonster, getMonstersByZone, getZone } from '../data/combat';
import {
  isWorldRealmUnlocked,
  WORLD_REALM_ORDER,
  WORLD_REALMS,
} from '../data/realms';
import {
  getSlaughterMaster,
  getSlaughterMastersByRealm,
} from '../data/slaughter';
import { getSkillLevel } from '../engine/modifiers';
import { isSlaughterMasterUnlocked } from '../engine/state';
import { formatNumber } from '../engine/xp';
import { isZoneUnlocked } from '../engine/zones';
import { useGame } from '../state/GameContext';
import { MonsterDef, WorldRealmId } from '../types/game';
import { SkillIcon } from './Icons';

interface SlaughterMastersModalProps {
  onClose: () => void;
  onStartMasterFight: (masterId: string, monsterId: string, zoneId: string) => void;
}

const STYLE_COLORS: Record<string, string> = {
  physical: '#f59e0b',
  qi: '#38bdf8',
  talisman: '#fb923c',
};

const MonsterMiniEmblem: React.FC<{ monster: MonsterDef }> = ({ monster }) => {
  const color = STYLE_COLORS[monster.enemyStyle ?? 'physical'] ?? '#fb7185';
  const Icon =
    monster.isBoss
      ? Skull
      : monster.enemyStyle === 'qi'
        ? Flame
        : monster.enemyStyle === 'talisman'
          ? Shield
          : Swords;
  return (
    <div
      className="m2-sl-emblem"
      style={{
        borderColor: `${color}66`,
        background: `radial-gradient(circle at 50% 35%, ${color}2e, rgba(12,16,24,0.92))`,
      }}
    >
      <Icon size={26} color={color} strokeWidth={1.9} />
    </div>
  );
};

export const SlaughterMastersModal: React.FC<SlaughterMastersModalProps> = ({
  onClose,
  onStartMasterFight,
}) => {
  const {
    state,
    onToggleSlaughterAuto,
    onExtendSlaughterTask,
    onRerollSlaughterTask,
    onFightSlaughterMaster,
  } = useGame();

  const [selectedMasterId, setSelectedMasterId] = useState<string | null>(null);
  const [collapsedRealms, setCollapsedRealms] = useState<Record<WorldRealmId, boolean>>({
    mortal: false,
    immortal: !isWorldRealmUnlocked(state.worldRealm, 'immortal'),
    divine: !isWorldRealmUnlocked(state.worldRealm, 'divine'),
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const slaughterLevel = getSkillLevel(state, 'slaughterPath');
  const toggleRealm = (realm: WorldRealmId) => {
    setCollapsedRealms((prev) => ({ ...prev, [realm]: !prev[realm] }));
  };

  const selectedMaster = selectedMasterId ? getSlaughterMaster(selectedMasterId) : null;
  const selectedTask = selectedMasterId
    ? state.slaughterTasksByMaster[selectedMasterId] ?? null
    : null;
  const selectedZone = selectedMaster ? getZone(selectedMaster.zoneId) : null;
  const selectedMonster = selectedTask ? getMonster(selectedTask.monsterId) : null;
  const selectedUnlocked = selectedMaster
    ? isSlaughterMasterUnlocked(state, selectedMaster.id)
    : false;
  const selectedAreaMonsters = selectedMaster ? getMonstersByZone(selectedMaster.zoneId) : [];

  return createPortal(
    <div className="modal-backdrop m2-sl-backdrop" onClick={onClose}>
      <div
        className="m2-sl-modal"
        role="dialog"
        aria-label="Slaughter Masters & Tasks"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="m2-guild-close m2-sl-close"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label="Close Slaughter Masters"
        >
          <X size={17} />
        </button>

        <div className="m2-sl-body">
          {/* LEFT PANEL: HEADER + COLLAPSIBLE MORTAL / IMMORTAL / DIVINE REALM TABS */}
          <section className="m2-sl-left">
            <div className="m2-sl-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <SkillIcon skill="slaughterPath" size={18} color="#fb7185" />
                <span className="m2-sl-header-title">Slaughter Masters &amp; Tasks</span>
              </div>
              <div
                className="m2-sl-token-badge mono"
                data-tooltip="Slaughter Tokens"
                data-tooltip-sub="Earned from Slaughter Tasks (used to Extend and Reroll)"
                data-tooltip-tone="azure"
              >
                <Coins size={14} color="#38bdf8" />
                <span>{formatNumber(state.slaughterTokens ?? 0)}</span>
              </div>
            </div>

            <div className="m2-sl-scroll">
              {WORLD_REALM_ORDER.map((realmId) => {
                const realmMeta = WORLD_REALMS[realmId];
                const realmUnlocked = isWorldRealmUnlocked(state.worldRealm, realmId);
                const masters = getSlaughterMastersByRealm(realmId);
                const unlockedCount = masters.filter((m) =>
                  isSlaughterMasterUnlocked(state, m.id)
                ).length;
                const isCollapsed = collapsedRealms[realmId];

                return (
                  <div key={realmId} className="m2-sl-realm-group">
                    <button
                      type="button"
                      className={`m2-sl-realm-tab ${isCollapsed ? 'collapsed' : ''}`}
                      onClick={() => toggleRealm(realmId)}
                      aria-expanded={!isCollapsed}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        {isCollapsed ? (
                          <ChevronRight size={15} color={realmMeta.color} />
                        ) : (
                          <ChevronDown size={15} color={realmMeta.color} />
                        )}
                        <strong style={{ color: realmMeta.color, fontSize: 13 }}>
                          {realmMeta.name} Slaughter Tasks
                        </strong>
                      </span>
                      <span className="m2-sl-realm-meta mono">
                        {!realmUnlocked ? (
                          <span style={{ color: '#fb923c', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Lock size={11} /> Ascend to Unlock
                          </span>
                        ) : (
                          <span>
                            {unlockedCount} / {masters.length} Unlocked
                          </span>
                        )}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div className="m2-sl-grid">
                        {masters.map((master) => {
                          const zone = getZone(master.zoneId);
                          const task = state.slaughterTasksByMaster[master.id];
                          const monster = task ? getMonster(task.monsterId) : null;
                          const unlocked = isSlaughterMasterUnlocked(state, master.id);
                          const levelMet = slaughterLevel >= master.slaughterLevelReq;
                          const zoneMet = isZoneUnlocked(state, master.zoneId);
                          const isSelected = selectedMasterId === master.id;
                          const isActiveMaster = state.activeSlaughterMasterId === master.id;
                          const canExtend = (state.slaughterTokens ?? 0) >= master.extendCost;
                          const canReroll = (state.slaughterTokens ?? 0) >= master.rerollCost;

                          if (!unlocked || !task || !monster) {
                            return (
                              <div
                                key={master.id}
                                className={`m2-sl-card locked ${isSelected ? 'selected' : ''}`}
                                onClick={() => setSelectedMasterId(master.id)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setSelectedMasterId(master.id);
                                  }
                                }}
                              >
                                <div className="m2-sl-master-name">{master.name}</div>
                                <div className="m2-sl-area-sub">{zone?.name ?? master.zoneId}</div>

                                <div className="m2-sl-locked-center">
                                  <div className="m2-sl-locked-title">Locked</div>
                                  <div className="m2-sl-locked-sub">Unlock Requirements:</div>
                                  {!realmUnlocked && (
                                    <div className="m2-sl-req-bad">
                                      <Lock size={11} /> {realmMeta.name}
                                    </div>
                                  )}
                                  <div className={levelMet ? 'm2-sl-req-ok' : 'm2-sl-req-bad'}>
                                    <SkillIcon skill="slaughterPath" size={12} color={levelMet ? '#4ade80' : '#fb7185'} />
                                    Slaughter Level {master.slaughterLevelReq}
                                  </div>
                                  {!zoneMet && zone && (
                                    <div className="m2-sl-req-bad">
                                      <Lock size={11} /> Unlock {zone.name}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={master.id}
                              className={`m2-sl-card unlocked ${isSelected ? 'selected' : ''} ${isActiveMaster ? 'active-master' : ''}`}
                              onClick={() => setSelectedMasterId(master.id)}
                            >
                              <div className="m2-sl-master-name">{master.name}</div>
                              <div className="m2-sl-mob-name" data-tooltip={monster.name}>
                                {monster.name}
                              </div>
                              <div className="m2-sl-area-name">{zone?.name ?? master.zoneId}</div>

                              <div className="m2-sl-emblem-wrap">
                                <MonsterMiniEmblem monster={monster} />
                                <div className="m2-sl-count mono">
                                  {task.killedCount} / {task.targetCount}
                                </div>
                              </div>

                              <label
                                className="m2-sl-auto-row"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <span>Enable Auto Slaughter</span>
                                <input
                                  type="checkbox"
                                  checked={task.autoSlaughter}
                                  onChange={() => onToggleSlaughterAuto(master.id)}
                                />
                              </label>

                              <button
                                type="button"
                                className="m2-sl-fight-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onFightSlaughterMaster(master.id);
                                  onStartMasterFight(master.id, monster.id, master.zoneId);
                                  onClose();
                                }}
                              >
                                Fight Now
                              </button>

                              <div
                                className="m2-sl-actions-row"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  className={`m2-sl-sub-btn ${canExtend ? 'ready' : ''}`}
                                  disabled={!canExtend}
                                  data-tooltip={`Extend Task (${master.extendCost} Tokens)`}
                                  data-tooltip-sub="+50% kills & boosted completion rewards"
                                  data-tooltip-tone="azure"
                                  onClick={() => onExtendSlaughterTask(master.id)}
                                >
                                  <span className="m2-sl-cost-tag mono">
                                    <Coins size={10} color="#38bdf8" />
                                    {formatNumber(master.extendCost)}
                                  </span>
                                  <span>Extend</span>
                                </button>
                                <button
                                  type="button"
                                  className={`m2-sl-sub-btn ${canReroll ? 'ready' : ''}`}
                                  disabled={!canReroll}
                                  data-tooltip={`Reroll Task (${master.rerollCost} Tokens)`}
                                  data-tooltip-sub={`Assigns a different enemy from ${zone?.name}`}
                                  data-tooltip-tone="azure"
                                  onClick={() => onRerollSlaughterTask(master.id)}
                                >
                                  <span className="m2-sl-cost-tag mono">
                                    <Coins size={10} color="#38bdf8" />
                                    {formatNumber(master.rerollCost)}
                                  </span>
                                  <span>Reroll</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* RIGHT INSPECTOR PANEL (Matches Melvor 2 "No Slayer Master Selected") */}
          <aside className="m2-sl-right">
            {!selectedMaster || !selectedZone ? (
              <div className="m2-sl-empty-inspector">
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#cbd5e1' }}>
                  No Slaughter Master Selected
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', maxWidth: 220, lineHeight: 1.45 }}>
                  Click any Slaughter Master card on the left to inspect area bounties, rewards, and eligible targets.
                </div>
              </div>
            ) : (
              <div className="m2-sl-inspector-content">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ fontSize: 11, color: WORLD_REALMS[selectedMaster.worldRealm].color, fontWeight: 700 }}>
                    {WORLD_REALMS[selectedMaster.worldRealm].name} - {selectedZone.name}
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-serif)' }}>
                    {selectedMaster.name}
                  </div>
                  <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {selectedMaster.description}
                  </p>
                </div>

                {selectedUnlocked && selectedTask && selectedMonster ? (
                  <>
                    <div className="m2-sl-insp-box">
                      <div className="meta-row" style={{ marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Active Target</span>
                        <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)' }}>
                          {selectedTask.killedCount} / {selectedTask.targetCount}
                        </span>
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc', marginBottom: 6 }}>
                        {selectedMonster.name}
                      </div>
                      <div className="progress-track sm">
                        <div
                          className="progress-fill jade"
                          style={{
                            width: `${Math.min(100, (selectedTask.killedCount / Math.max(1, selectedTask.targetCount)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="m2-sl-insp-box">
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 5 }}>
                        Task Modifiers &amp; Rewards
                      </div>
                      <div className="m2-sl-insp-line">
                        <span>vs Target Bonus</span>
                        <span style={{ color: '#4ade80' }}>+10% Dmg, +15% Stones</span>
                      </div>
                      <div className="m2-sl-insp-line">
                        <span>Per Kill</span>
                        <span className="mono" style={{ color: '#38bdf8' }}>
                          +{selectedTask.xpPerKill} XP / +{selectedTask.tokensPerKill} Tokens
                        </span>
                      </div>
                      <div className="m2-sl-insp-line">
                        <span>Completion Bonus</span>
                        <span className="mono" style={{ color: 'var(--gold)' }}>
                          +{formatNumber(selectedTask.completionBonusXp)} XP / +{formatNumber(selectedTask.completionBonusTokens)} Tokens
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="m2-sl-fight-btn"
                        style={{ flex: 1 }}
                        onClick={() => {
                          onFightSlaughterMaster(selectedMaster.id);
                          onStartMasterFight(selectedMaster.id, selectedMonster.id, selectedMaster.zoneId);
                          onClose();
                        }}
                      >
                        Fight Now
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs"
                        disabled={(state.slaughterTokens ?? 0) < selectedMaster.rerollCost}
                        onClick={() => onRerollSlaughterTask(selectedMaster.id)}
                        data-tooltip={`Reroll (${selectedMaster.rerollCost} Tokens)`}
                        data-tooltip-tone="azure"
                        aria-label="Reroll Slaughter Task"
                      >
                        <RefreshCw size={12} />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="m2-sl-insp-box" style={{ borderColor: 'rgba(251, 113, 133, 0.35)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#fb7185', marginBottom: 4 }}>
                      Slaughter Master Locked
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      Reach <strong>Slaughter Path Level {selectedMaster.slaughterLevelReq}</strong> and unlock <strong>{selectedZone.name}</strong> in {WORLD_REALMS[selectedMaster.worldRealm].name}.
                    </div>
                  </div>
                )}

                <div className="m2-sl-insp-box">
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                    Area Targets ({selectedAreaMonsters.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {selectedAreaMonsters.map((m) => (
                      <div key={m.id} className="m2-sl-insp-line">
                        <span style={{ color: selectedTask?.monsterId === m.id ? 'var(--gold)' : '#e2e8f0' }}>
                          {m.name}
                        </span>
                        <span className="mono" style={{ color: 'var(--text-muted)' }}>
                          Lv {m.combatLevel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: 'auto', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
                  Total Tasks Completed:{' '}
                  <strong className="mono" style={{ color: 'var(--gold)' }}>
                    {state.stats.slaughterTasksCompleted}
                  </strong>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>,
    document.body
  );
};
