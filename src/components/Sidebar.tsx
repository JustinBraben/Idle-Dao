import React, { useState } from 'react';
import { getFarmingCrop } from '../data/passive';
import {
  getPathStage,
  getPathStages,
  isWorldRealmUnlocked,
} from '../data/realms';
import {
  PATH_BY_PATH_SKILL,
  SIDEBAR_COMBAT_SKILLS,
  SIDEBAR_CULTIVATION_SKILLS,
  SIDEBAR_NON_COMBAT_SKILLS,
  SIDEBAR_PASSIVE_SKILLS,
  SKILLS,
} from '../data/skills';
import { getPlayerCombatStats } from '../engine/modifiers';
import { getLevelProgress } from '../engine/xp';
import { useGame } from '../state/GameContext';
import {
  CombatSkillId,
  NonCombatSkillId,
  PassiveSkillId,
  PathSkillId,
  SkillId,
  ViewId,
} from '../types/game';
import { SkillIcon } from './Icons';
import { HoveredSkillState, SkillHoverTooltip } from './SkillHoverTooltip';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { state, activeView, setActiveView } = useGame();
  const [hoveredSkill, setHoveredSkill] = useState<HoveredSkillState | null>(null);
  const combatStats = getPlayerCombatStats(state);

  const navigate = (view: ViewId) => {
    setHoveredSkill(null);
    setActiveView(view);
    onCloseMobile();
  };

  const handleSkillEnter = (skillId: SkillId, e: React.MouseEvent<HTMLButtonElement>) => {
    setHoveredSkill({
      skillId,
      anchorRect: e.currentTarget.getBoundingClientRect(),
    });
  };

  // Passive ready indicators
  const readyFarmCount = state.farmingPlots.filter((p) => {
    if (!p.unlocked || !p.cropId) return false;
    const crop = getFarmingCrop(p.cropId);
    return crop ? p.elapsedSeconds >= crop.growTimeSeconds : false;
  }).length;

  const readyBeastCount = state.beastEnclosures.filter(
    (e) => e.unlocked && e.beastId && (e.storedYieldQty > 0 || e.storedStones > 0)
  ).length;

  const isPathBreakthroughReady = (skillId: PathSkillId): boolean => {
    const pathId = PATH_BY_PATH_SKILL[skillId];
    const ps = state.paths[pathId];
    const stages = getPathStages(pathId);
    if (ps.stageIndex >= stages.length - 1) return false;
    const cur = getPathStage(pathId, ps.stageIndex);
    if (cur.autoBreakthrough) return false;
    const next = getPathStage(pathId, ps.stageIndex + 1);
    if (!isWorldRealmUnlocked(state.worldRealm, next.worldRealm)) return false;
    return ps.essence >= cur.qiRequired;
  };

  const renderCombatSkillRow = (skillId: CombatSkillId) => {
    const meta = SKILLS[skillId];
    const prog = getLevelProgress(state.skills[skillId].xp);

    return (
      <button
        key={skillId}
        type="button"
        className="m2-skill-row"
        onClick={() => navigate('combat')}
        onMouseEnter={(e) => handleSkillEnter(skillId, e)}
        onMouseLeave={() => setHoveredSkill(null)}
      >
        <div className="m2-skill-row-top">
          <span className="m2-skill-row-left">
            <SkillIcon skill={skillId} size={14} color={meta.accentColor} />
            <span className="m2-skill-row-name">{meta.name}</span>
          </span>
          <span className="m2-skill-row-right">
            <span className="m2-skill-row-lvl">{prog.level}/99</span>
          </span>
        </div>
        <div className="m2-skill-xp-track">
          <div
            className="m2-skill-xp-fill"
            style={{
              width: `${prog.pct}%`,
              background: meta.accentColor,
              opacity: 0.72,
            }}
          />
        </div>
      </button>
    );
  };

  const renderSkillRow = (
    skillId: NonCombatSkillId | PassiveSkillId,
    badgeDot?: 'gold' | 'jade' | null
  ) => {
    const meta = SKILLS[skillId];
    const prog = getLevelProgress(state.skills[skillId].xp);
    const isRunning = state.activeAction.type === skillId;

    return (
      <button
        key={skillId}
        type="button"
        className={`m2-skill-row ${activeView === skillId ? 'active' : ''} ${isRunning ? 'running' : ''}`}
        onClick={() => navigate(skillId)}
        onMouseEnter={(e) => handleSkillEnter(skillId, e)}
        onMouseLeave={() => setHoveredSkill(null)}
      >
        <div className="m2-skill-row-top">
          <span className="m2-skill-row-left">
            <SkillIcon skill={skillId} size={14} color={meta.accentColor} />
            <span className="m2-skill-row-name">{meta.name}</span>
          </span>
          <span className="m2-skill-row-right">
            {isRunning && <span className="pulse-dot" />}
            {!isRunning && badgeDot === 'gold' && (
              <span className="pulse-dot gold" />
            )}
            {!isRunning && badgeDot === 'jade' && (
              <span className="pulse-dot" />
            )}
            <span className="m2-skill-row-lvl">{prog.level}/99</span>
          </span>
        </div>
        <div className="m2-skill-xp-track">
          <div
            className="m2-skill-xp-fill"
            style={{
              width: `${prog.pct}%`,
              background: isRunning ? '#4ade80' : meta.accentColor,
              opacity: isRunning ? 0.95 : 0.72,
            }}
          />
        </div>
      </button>
    );
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside
        className={`sidebar ${mobileOpen ? 'open' : ''}`}
        onScroll={() => setHoveredSkill(null)}
      >
        <nav className="sidebar-nav">
          {/* 1. COMBAT - 8 Melvor-mapped skills, clicking any opens Combat! */}
          <div>
            <div className="nav-section-title">
              <span>Combat</span>
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--crimson-soft)' }}>
                Lv {combatStats.combatLevel}
              </span>
            </div>
            <div className="nav-list">
              {SIDEBAR_COMBAT_SKILLS.map(renderCombatSkillRow)}
            </div>
          </div>

          {/* 2. CULTIVATION - Separated 3 Dao Paths in their own category! */}
          <div>
            <div className="nav-section-title">Cultivation</div>
            <div className="nav-list">
              {SIDEBAR_CULTIVATION_SKILLS.map((skillId) =>
                renderSkillRow(skillId, isPathBreakthroughReady(skillId) ? 'gold' : null)
              )}
            </div>
          </div>

          {/* 3. PASSIVE - Spirit Farming & Beast Taming */}
          <div>
            <div className="nav-section-title">Passive</div>
            <div className="nav-list">
              {SIDEBAR_PASSIVE_SKILLS.map((skillId) =>
                renderSkillRow(
                  skillId,
                  skillId === 'farming'
                    ? readyFarmCount > 0
                      ? 'jade'
                      : null
                    : readyBeastCount > 0
                      ? 'gold'
                      : null
                )
              )}
            </div>
          </div>

          {/* 4. NON-COMBAT - All 10 Gathering, Artisan & Arcane Skills */}
          <div>
            <div className="nav-section-title">Non-Combat</div>
            <div className="nav-list">
              {SIDEBAR_NON_COMBAT_SKILLS.map((skillId) => renderSkillRow(skillId, null))}
            </div>
          </div>
        </nav>
      </aside>
      <SkillHoverTooltip
        hovered={hoveredSkill}
        xp={hoveredSkill ? state.skills[hoveredSkill.skillId].xp : 0}
      />
    </>
  );
};
