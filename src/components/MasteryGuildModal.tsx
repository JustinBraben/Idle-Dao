import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart3,
  Check,
  Trophy,
  X,
} from 'lucide-react';
import {
  getMasteryGuildSummary,
  getMasteryProgress,
  MASTERY_RANKS,
} from '../data/masteryGuild';
import { SIDEBAR_COMBAT_SKILLS, SKILLS } from '../data/skills';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { CombatSkillId, MasteryRankId, SkillId } from '../types/game';
import { SkillIcon } from './Icons';

interface MasteryGuildModalProps {
  mode: 'combat' | 'skill';
  initialSkill: SkillId;
  onClose: () => void;
}

const GuildTrophyRing: React.FC<{ pct: number; color: string }> = ({ pct, color }) => {
  const r = 56;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - Math.min(100, Math.max(0, pct)) / 100);
  return (
    <div className="m2-guild-ring-wrap">
      <svg width="132" height="132" viewBox="0 0 132 132">
        <circle
          cx="66"
          cy="66"
          r={r}
          fill="#0b0f16"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="9"
        />
        <circle
          cx="66"
          cy="66"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(-90 66 66)"
        />
      </svg>
      <div className="m2-guild-ring-center">
        <Trophy size={42} color="#f5c85c" strokeWidth={1.9} />
        <span className="m2-guild-ring-pct mono">{pct.toFixed(pct === 100 ? 0 : 1)}%</span>
      </div>
    </div>
  );
};

export const MasteryGuildModal: React.FC<MasteryGuildModalProps> = ({
  mode,
  initialSkill,
  onClose,
}) => {
  const { state } = useGame();
  const [selectedSkill, setSelectedSkill] = useState<SkillId>(
    mode === 'combat' && !(SIDEBAR_COMBAT_SKILLS as string[]).includes(initialSkill)
      ? 'vitality'
      : initialSkill
  );
  const [selectedTier, setSelectedTier] = useState<MasteryRankId>('initiate');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const summary = getMasteryGuildSummary(state, selectedSkill);
  const tierData = summary.byTier[selectedTier];

  const inProgressTasks = tierData.tasks.filter((t) => !t.completed && t.current > 0);
  const notStartedTasks = tierData.tasks.filter((t) => !t.completed && t.current === 0);
  const completedTasks = tierData.tasks.filter((t) => t.completed);

  const renderTaskCard = (task: (typeof tierData.tasks)[number]) => (
    <div
      key={task.id}
      className={`m2-guild-task-card ${task.completed ? 'completed' : ''}`}
    >
      <div className="meta-row" style={{ gap: 8, alignItems: 'flex-start' }}>
        <div className="m2-guild-task-title">
          {task.completed && (
            <Check
              size={13}
              color="#4ade80"
              style={{ display: 'inline', marginRight: 5, verticalAlign: -2 }}
            />
          )}
          <span>{task.title}</span>
        </div>
        <span
          className="mono"
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            color: task.completed ? '#4ade80' : '#f5c85c',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          +{task.points} pt{task.points === 1 ? '' : 's'}
        </span>
      </div>

      {task.conditions && task.conditions.length > 0 && (
        <div className="m2-guild-task-conds">
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2 }}>
            Progress Conditions:
          </div>
          {task.conditions.map((cond, idx) => (
            <div key={idx} className="m2-guild-task-cond-line">
              • {cond}
            </div>
          ))}
        </div>
      )}

      <div className="m2-guild-task-bar-row">
        <div className="progress-track" style={{ flex: 1, height: 8 }}>
          <div
            className="progress-fill"
            style={{
              width: `${task.pct}%`,
              background: task.completed
                ? 'linear-gradient(90deg, #16a34a, #4ade80)'
                : 'linear-gradient(90deg, #b45309, #f5c85c)',
            }}
          />
        </div>
        <span className="mono m2-guild-task-pct">
          {formatNumber(task.current)} / {formatNumber(task.target)} ({task.pct}%)
        </span>
      </div>
    </div>
  );

  return createPortal(
    <div className="modal-backdrop m2-guild-backdrop" onClick={onClose}>
      <div
        className={`m2-guild-modal ${mode === 'combat' ? 'combat-mode' : ''}`}
        role="dialog"
        aria-label={summary.guildTitle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Centered Ribbon Title + Crimson Close */}
        <div className="m2-guild-topbar">
          <div className="m2-guild-main-ribbon">{summary.guildTitle}</div>
          <button
            type="button"
            className="m2-guild-close"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close Mastery"
          >
            <X size={17} />
          </button>
        </div>

        {/* 3-Column (Skill) or 4-Column (Combat) Body */}
        <div className={`m2-guild-body ${mode === 'combat' ? 'combat-mode' : ''}`}>
          {/* COLUMN 0 (COMBAT ONLY): SELECT GUILD */}
          {mode === 'combat' && (
            <section className="m2-guild-col m2-guild-select-col">
              <div className="m2-ribbon">Select Skill</div>
              <div className="m2-guild-select-list">
                {SIDEBAR_COMBAT_SKILLS.map((cid: CombatSkillId) => {
                  const meta = SKILLS[cid];
                  const cSum = selectedSkill === cid ? summary : getMasteryProgress(state, cid);
                  const active = selectedSkill === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      className={`m2-guild-select-btn ${active ? 'active' : ''}`}
                      onClick={() => setSelectedSkill(cid)}
                    >
                      <div
                        className="m2-guild-select-icon"
                        style={{
                          borderColor: `${meta.accentColor}55`,
                          background: `${meta.accentColor}16`,
                        }}
                      >
                        <SkillIcon skill={cid} size={18} color={meta.accentColor} />
                      </div>
                      <div style={{ minWidth: 0, textAlign: 'left' }}>
                        <div className="m2-guild-select-name">{meta.name}</div>
                        <div
                          className="m2-guild-select-rank"
                          style={{ color: cSum.currentRank.color }}
                        >
                          {cSum.currentRank.label} • {cSum.points} pts
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* COLUMN 1: TROPHY RANK RING + MASTERY GUILD UNLOCKS */}
          <section className="m2-guild-col m2-guild-rank-col">
            <div className="m2-guild-rank-hero">
              <GuildTrophyRing pct={summary.pctToNext} color={summary.currentRank.color} />
              <div className="m2-guild-rank-title" style={{ color: summary.currentRank.color }}>
                {summary.rankTitle}
              </div>
              <div className="m2-guild-rank-sub">
                {summary.nextRank ? (
                  <>
                    <strong className="mono" style={{ color: '#f8fafc' }}>
                      {summary.points} / {summary.nextRank.pointsRequired}
                    </strong>{' '}
                    Points until{' '}
                    <strong style={{ color: summary.nextRank.color }}>
                      {summary.nextRankTitle}
                    </strong>
                  </>
                ) : (
                  <strong style={{ color: '#f5c85c' }}>
                    Peak Mastery Reached ({summary.points} Points)
                  </strong>
                )}
              </div>
            </div>

            <div className="m2-guild-unlocks-divider">Mastery Unlocks</div>

            <div className="m2-guild-unlocks-list">
              {summary.unlocks.map((u) => {
                const rankMeta = MASTERY_RANKS.find((r) => r.id === u.rank)!;
                return (
                  <div
                    key={u.rank}
                    className={`m2-guild-unlock-row ${u.unlocked ? 'unlocked' : ''}`}
                  >
                    <div className="m2-guild-unlock-header">
                      <span
                        className={`m2-guild-diamond ${u.unlocked ? 'unlocked' : ''}`}
                        style={{
                          borderColor: u.unlocked ? rankMeta.color : undefined,
                          background: u.unlocked ? `${rankMeta.color}33` : undefined,
                        }}
                      >
                        {u.unlocked && <Check size={9} color={rankMeta.color} />}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                        Achieve
                      </span>
                      <Trophy size={12} color={rankMeta.color} style={{ flexShrink: 0 }} />
                      <strong
                        className="m2-guild-unlock-title"
                        style={{ color: u.unlocked ? rankMeta.color : 'var(--text-secondary)' }}
                        data-tooltip={u.fullTitle}
                      >
                        {u.fullTitle}
                      </strong>
                      <span className="mono m2-guild-unlock-pts">
                        {rankMeta.pointsRequired} pts
                      </span>
                    </div>
                    <div className="m2-guild-unlock-perks">
                      {u.perkLines.map((line, i) => (
                        <div key={i} className="m2-guild-perk-line">
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* COLUMN 2: TASK CATEGORIES (6 UNGATED TIERS) */}
          <section className="m2-guild-col m2-guild-cats-col">
            <div className="m2-ribbon">Task Categories</div>
            <div className="m2-guild-cats-list">
              {MASTERY_RANKS.map((r) => {
                const ts = summary.byTier[r.id];
                const isSelected = selectedTier === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`m2-guild-cat-card ${isSelected ? 'active' : ''}`}
                    style={{
                      borderColor: isSelected ? r.color : undefined,
                      background: isSelected ? `${r.color}18` : undefined,
                    }}
                    onClick={() => setSelectedTier(r.id)}
                  >
                    <div className="m2-guild-cat-top">
                      <BarChart3 size={18} color={r.color} style={{ flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="meta-row" style={{ marginBottom: 4, flexWrap: 'nowrap', gap: 6 }}>
                          <strong style={{ fontSize: 12.5, color: isSelected ? r.color : '#f1f5f9', whiteSpace: 'nowrap' }}>
                            {r.label}
                          </strong>
                          <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                            {ts.completedCount} / {ts.totalCount}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="progress-track sm" style={{ flex: 1 }}>
                            <div
                              className="progress-fill"
                              style={{ width: `${ts.pct}%`, background: r.color }}
                            />
                          </div>
                          <span className="mono" style={{ fontSize: 10.5, color: '#fde68a', minWidth: 28, textAlign: 'right' }}>
                            {ts.pct}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="m2-guild-cat-pts">
                      +{r.pointsPerTask} Point{r.pointsPerTask === 1 ? '' : 's'} per completion
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* COLUMN 3: TASKS LIST FOR SELECTED TIER */}
          <section className="m2-guild-col m2-guild-tasks-col">
            <div className="m2-ribbon">Tasks - {tierData.rank.label}</div>
            <div className="m2-guild-tasks-scroll">
              {tierData.tasks.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                  Ascend to higher realms to reveal tasks in this tier.
                </div>
              ) : (
                <>
                  {inProgressTasks.length > 0 && (
                    <div className="m2-guild-task-group">
                      <div className="m2-guild-group-label">In Progress</div>
                      {inProgressTasks.map(renderTaskCard)}
                    </div>
                  )}

                  {notStartedTasks.length > 0 && (
                    <div className="m2-guild-task-group">
                      <div className="m2-guild-group-label">Available Tasks</div>
                      {notStartedTasks.map(renderTaskCard)}
                    </div>
                  )}

                  {completedTasks.length > 0 && (
                    <div className="m2-guild-task-group">
                      <div className="m2-guild-group-label" style={{ color: '#4ade80' }}>
                        Completed ({completedTasks.length})
                      </div>
                      {completedTasks.map(renderTaskCard)}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
};
