import React, { memo, useCallback, useState } from 'react';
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
import { getLevelProgress } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { PathSkillId, SkillId, ViewId } from '../types/game';
import { SkillIcon } from './Icons';
import { HoveredSkillState, SkillHoverTooltip } from './SkillHoverTooltip';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SkillRowProps {
  skillId: SkillId;
  view: ViewId;
  xp: number;
  active: boolean;
  running: boolean;
  badgeDot?: 'gold' | 'jade' | null;
  onNavigate: (view: ViewId) => void;
  onHover: (hovered: HoveredSkillState | null) => void;
}

const SkillRow = memo(function SkillRow({
  skillId, view, xp, active, running, badgeDot, onNavigate, onHover,
}: SkillRowProps) {
  const meta = SKILLS[skillId];
  const prog = getLevelProgress(xp);
  return (
    <button
      type="button"
      className={`m2-skill-row${active ? ' active' : ''}${running ? ' running' : ''}`}
      onClick={() => onNavigate(view)}
      onMouseEnter={(e) => onHover({ skillId, anchorRect: e.currentTarget.getBoundingClientRect() })}
      onMouseLeave={() => onHover(null)}
    >
      <div className="m2-skill-row-top">
        <span className="m2-skill-row-left">
          <SkillIcon skill={skillId} size={14} color={meta.accentColor} />
          <span className="m2-skill-row-name">{meta.name}</span>
        </span>
        <span className="m2-skill-row-right">
          {(running || badgeDot) && (
            <span className={!running && badgeDot === 'gold' ? 'pulse-dot gold' : 'pulse-dot'} />
          )}
          <span className="m2-skill-row-lvl">{prog.level}/99</span>
        </span>
      </div>
      <div className="m2-skill-xp-track">
        <div
          className="m2-skill-xp-fill"
          style={{
            width: `${prog.pct}%`,
            background: running ? '#4ade80' : meta.accentColor,
            opacity: running ? 0.95 : 0.72,
          }}
        />
      </div>
    </button>
  );
});

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { state, combatStats, activeView, setActiveView } = useGame();
  const [hoveredSkill, setHoveredSkill] = useState<HoveredSkillState | null>(null);

  const navigate = useCallback((view: ViewId) => {
    setHoveredSkill(null);
    setActiveView(view);
    onCloseMobile();
  }, [setActiveView, onCloseMobile]);

  // Passive ready indicators
  const farmReady = state.farmingPlots.some((p) => {
    if (!p.unlocked || !p.cropId) return false;
    const crop = getFarmingCrop(p.cropId);
    return crop ? p.elapsedSeconds >= crop.growTimeSeconds : false;
  });

  const beastReady = state.beastEnclosures.some(
    (e) => e.unlocked && e.beastId && (e.storedYieldQty > 0 || e.storedStones > 0)
  );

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

  const renderSkillRow = (
    skillId: SkillId,
    view: ViewId,
    badgeDot?: SkillRowProps['badgeDot']
  ) => (
    <SkillRow
      key={skillId}
      skillId={skillId}
      view={view}
      xp={state.skills[skillId].xp}
      active={activeView === skillId}
      running={state.activeAction.type === skillId}
      badgeDot={badgeDot}
      onNavigate={navigate}
      onHover={setHoveredSkill}
    />
  );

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
          {/* Combat skills share a single view. */}
          <div>
            <div className="nav-section-title">
              <span>Combat</span>
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--crimson-soft)' }}>
                Lv {combatStats.combatLevel}
              </span>
            </div>
            <div className="nav-list">
              {SIDEBAR_COMBAT_SKILLS.map((skillId) => renderSkillRow(skillId, 'combat'))}
            </div>
          </div>

          {/* 2. CULTIVATION - Separated 3 Dao Paths in their own category! */}
          <div>
            <div className="nav-section-title">Cultivation</div>
            <div className="nav-list">
              {SIDEBAR_CULTIVATION_SKILLS.map((skillId) =>
                renderSkillRow(skillId, skillId, isPathBreakthroughReady(skillId) ? 'gold' : null)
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
                  skillId,
                  skillId === 'farming'
                    ? farmReady
                      ? 'jade'
                      : null
                    : beastReady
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
              {SIDEBAR_NON_COMBAT_SKILLS.map((skillId) => renderSkillRow(skillId, skillId))}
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
