import React from 'react';
import { Trophy } from 'lucide-react';
import { getMasteryGuildSummary } from '../data/masteryGuild';
import { SKILLS } from '../data/skills';
import { formatNumber, getLevelProgress } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { NonCombatSkillId } from '../types/game';
import { SkillIcon } from './Icons';

interface SkillHeaderProps {
  skill: NonCombatSkillId;
  compact?: boolean;
}

export const SkillHeader: React.FC<SkillHeaderProps> = ({ skill, compact = false }) => {
  const { state } = useGame();
  const meta = SKILLS[skill];
  const progress = getLevelProgress(state.skills[skill].xp);
  const guild = getMasteryGuildSummary(state, skill);

  return (
    <div
      className="panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 10 : 12,
        padding: compact ? '12px 16px' : '15px 18px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
          <div
            className={`item-icon-box ${compact ? '' : 'lg'}`}
            style={{
              borderColor: `${meta.accentColor}55`,
              background: `${meta.accentColor}16`,
              color: meta.accentColor,
            }}
          >
            <SkillIcon skill={skill} size={compact ? 20 : 24} color={meta.accentColor} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="panel-title" style={{ fontSize: compact ? 16 : 18 }}>
                {meta.name}
              </h2>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {meta.subtitle}
              </span>
            </div>
            {!compact && <p className="panel-subtitle">{meta.description}</p>}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="stat-box" style={{ minWidth: 118, padding: '6px 10px', textAlign: 'right' }}>
            <div className="stat-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Trophy size={10} color="#f5c85c" /> Mastery Rank
            </div>
            <div className="stat-value" style={{ color: guild.currentRank.color, fontSize: 13 }}>
              {guild.currentRank.label}
              <span className="mono" style={{ color: 'var(--text-muted)', fontSize: 10.5, marginLeft: 5 }}>
                {guild.points} pts
              </span>
            </div>
          </div>
          <div className="stat-box" style={{ minWidth: 96, padding: '6px 10px', textAlign: 'right' }}>
            <div className="stat-label">Skill Level</div>
            <div className="stat-value" style={{ color: meta.accentColor, fontSize: 14 }}>
              {progress.level} <span style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>/ 99</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="meta-row" style={{ marginBottom: 5, fontSize: 11.5 }}>
          <span>Skill Experience</span>
          <span className="mono">
            {progress.isMax
              ? `${formatNumber(state.skills[skill].xp)} XP (Max)`
              : `${formatNumber(progress.xpIntoLevel)} / ${formatNumber(progress.xpNeededForNext)} XP`}
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill jade"
            style={{
              width: `${progress.pct}%`,
              background: `linear-gradient(90deg, ${meta.accentColor}99, ${meta.accentColor})`,
            }}
          />
        </div>
      </div>
    </div>
  );
};
