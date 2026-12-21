import React, { useEffect, useState } from 'react';
import { Gem, Menu, Save, Square, Swords, Trophy, Wrench } from 'lucide-react';
import { getBodyTrainingMethod } from '../data/bodyRefining';
import { getMonster } from '../data/combat';
import {
  getInnerAbyssTierForLayer,
  getSoulForgingGlobalBonuses,
  SOUL_SEAS,
  WILL_STANCE_META,
  WILL_TEMPERING_TIERS,
} from '../data/soulForging';
import { getConstellation } from '../data/divination';
import { getMasteryGuildSummary } from '../data/masteryGuild';
import { QUESTS } from '../data/quests';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { getRecipe } from '../data/recipes';
import { getGatheringAction, getPathTrainingAction, SKILLS } from '../data/skills';
import {
  getActionModifiers,
  getBodyRefiningModifiers,
  getMaxInventorySlots,
  getPlayerCombatStats,
  getUsedInventorySlots,
} from '../engine/modifiers';
import { getActiveQuestStatus } from '../engine/quests';
import { formatNumber, getLevelProgress } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { SkillId, ViewId } from '../types/game';
import { DaoEmblem, NavIcons, SkillIcon } from './Icons';
import { MasteryGuildModal } from './MasteryGuildModal';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

const VIEW_SKILL_MAP: Partial<Record<ViewId, SkillId>> = {
  qiCultivation: 'qiCultivation',
  bodyCultivation: 'bodyCultivation',
  soulCultivation: 'soulCultivation',
  farming: 'farming',
  beastTaming: 'beastTaming',
  herbalism: 'herbalism',
  fishing: 'fishing',
  cooking: 'cooking',
  mining: 'mining',
  forging: 'forging',
  alchemy: 'alchemy',
  inscription: 'inscription',
  arrays: 'arrays',
  puppetry: 'puppetry',
  divination: 'divination',
};

const UTILITY_TITLES: Partial<Record<ViewId, { title: string; subtitle: string }>> = {
  quests: { title: 'Ascension Quests', subtitle: 'Realm Chronicles & Trials' },
  inventory: { title: 'Spatial Ring', subtitle: 'Storage & Spirit Stone Exchange' },
  shop: { title: 'Sect Pavilion', subtitle: 'Loadouts & Permanent Upgrades' },
  stats: { title: 'Dao Record', subtitle: 'Statistics & All 19 Skills' },
  settings: { title: 'Settings & Scroll', subtitle: 'Saves & Simulation Options' },
};

const LevelRing: React.FC<{ level: number; max?: number | null; pct: number; color: string }> = ({
  level,
  max = 99,
  pct,
  color,
}) => {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, pct)) / 100);

  return (
    <div className="m2-level-ring">
      <svg width="36" height="36" viewBox="0 0 36 36">
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="#0b1017"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="2.5"
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(-90 18 18)"
        />
      </svg>
      <div className="m2-level-ring-text">
        <span style={{ fontSize: max == null ? 12 : 11, fontWeight: 700, color: '#edf2f7' }}>
          {level}
        </span>
        {max != null && (
          <span style={{ fontSize: 8.5, color: 'var(--text-muted)' }}>{max}</span>
        )}
      </div>
    </div>
  );
};

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const { state, activeView, setActiveView, onStopAction, onSaveNow } = useGame();
  const [masteryOpen, setMasteryOpen] = useState(false);
  const [lastActivity, setLastActivity] = useState<{ mode: 'combat' | 'skill'; skill: SkillId }>({
    mode: 'skill',
    skill: 'qiCultivation',
  });

  useEffect(() => {
    if (activeView === 'combat') {
      setLastActivity({ mode: 'combat', skill: 'might' });
    } else if (VIEW_SKILL_MAP[activeView]) {
      setLastActivity({ mode: 'skill', skill: VIEW_SKILL_MAP[activeView]! });
    }
  }, [activeView]);

  const masteryTarget: { mode: 'combat' | 'skill'; skill: SkillId } =
    activeView === 'combat'
      ? { mode: 'combat', skill: 'might' }
      : VIEW_SKILL_MAP[activeView]
        ? { mode: 'skill', skill: VIEW_SKILL_MAP[activeView]! }
        : lastActivity;

  const currentMasterySummary = getMasteryGuildSummary(state, masteryTarget.skill);

  const worldDef = WORLD_REALMS[state.worldRealm];
  const usedSlots = getUsedInventorySlots(state);
  const maxSlots = getMaxInventorySlots(state);
  const questStatus = getActiveQuestStatus(state);
  const combatStats = getPlayerCombatStats(state);

  // Resolve currently active task metadata
  let runningText = '';
  let runningPct = 0;
  let runningView: ViewId | null = null;
  let runningCombat = false;

  const act = state.activeAction;
  if (act.type === 'bodyCultivation') {
    const method = getBodyTrainingMethod(act.actionId);
    if (method) {
      const mods = getBodyRefiningModifiers(state, method);
      const stepIdx = act.stepIndex ?? 0;
      const cycleIdx = act.cycleIndex ?? 0;
      if (stepIdx < method.steps.length) {
        const stepDef = method.steps[stepIdx];
        const stepDur = mods.stepDurationsMs[stepIdx] ?? stepDef.durationMs;
        runningText = `${method.name}: ${stepDef.name}`;
        runningPct = Math.min(100, (act.elapsedMs / Math.max(1, stepDur)) * 100);
      } else {
        runningText = `${method.name}: ${method.cycleStep.name} (${Math.min(mods.totalCycles, cycleIdx + 1)}/${mods.totalCycles})`;
        runningPct = Math.min(100, (act.elapsedMs / Math.max(1, mods.cycleDurationMs)) * 100);
      }
      runningView = 'bodyCultivation';
    }
  } else if (act.type === 'soulCultivation') {
    const sf = state.soulForging;
    if (act.subPath === 'innerAbyss') {
      const ia = sf.innerAbyss;
      if (ia.recoveryRemainingMs > 0) {
        runningText = `Inner Abyss: Recovering (${(ia.recoveryRemainingMs / 1000).toFixed(1)}s)`;
        runningPct = Math.max(0, 100 - (ia.recoveryRemainingMs / 6000) * 100);
      } else {
        const layer = Math.max(1, ia.currentLayer || ia.startingCheckpoint);
        const tier = getInnerAbyssTierForLayer(layer);
        runningText = `Inner Abyss: Layer ${layer}`;
        runningPct = Math.min(100, (act.elapsedMs / Math.max(1, tier.baseLayerMs)) * 100);
      }
    } else if (act.subPath === 'spiritCharting') {
      const sc = sf.spiritCharting;
      const sea = SOUL_SEAS[sc.harvestingSeaId ?? sc.activeSeaId];
      const tile = act.targetTileKey ? sea.tileMap[act.targetTileKey] : null;
      const sfBonuses = getSoulForgingGlobalBonuses(state);
      const mods = getActionModifiers(state, 'soulCultivation', 'soul_global', 2500);
      const spd = 1 - Math.min(72, mods.speedReductionPct + sfBonuses.surveySpeedPct) / 100;
      const dur = sc.harvestingTileKey
        ? Math.max(900, sea.lotusHarvestMs * spd)
        : Math.max(850, (tile?.surveyMs ?? 2400) * spd);
      runningText = sc.harvestingTileKey
        ? `Spirit Charting: ${tile?.label ?? 'Harvesting'}`
        : `Spirit Charting: ${tile?.label ?? sea.name}`;
      runningPct = Math.min(100, (act.elapsedMs / Math.max(1, dur)) * 100);
    } else {
      const wt = sf.willTempering;
      const tier = WILL_TEMPERING_TIERS[wt.activeTier];
      runningText = `Will Tempering: ${WILL_STANCE_META[wt.stance].name} (${Math.round(wt.pressure)}%)`;
      runningPct = Math.min(100, (act.elapsedMs / Math.max(1, tier.tickMs)) * 100);
    }
    runningView = 'soulCultivation';
  } else if (act.type === 'qiCultivation') {
    const def = getPathTrainingAction(act.actionId);
    if (def) {
      const mods = getActionModifiers(state, act.type, def.id, def.baseIntervalMs);
      runningText = def.name;
      runningPct = Math.min(100, (act.elapsedMs / mods.intervalMs) * 100);
      runningView = act.type;
    }
  } else if (act.type === 'herbalism' || act.type === 'fishing' || act.type === 'mining') {
    const def = getGatheringAction(act.type, act.actionId);
    if (def) {
      const mods = getActionModifiers(state, act.type, def.id, def.baseIntervalMs);
      runningText = def.name;
      runningPct = Math.min(100, (act.elapsedMs / mods.intervalMs) * 100);
      runningView = act.type;
    }
  } else if (
    act.type === 'cooking' ||
    act.type === 'forging' ||
    act.type === 'alchemy' ||
    act.type === 'inscription' ||
    act.type === 'arrays' ||
    act.type === 'puppetry'
  ) {
    const rec = getRecipe(act.recipeId);
    if (rec) {
      const mods = getActionModifiers(state, act.type, rec.id, rec.baseIntervalMs);
      runningText = rec.name;
      runningPct = Math.min(100, (act.elapsedMs / mods.intervalMs) * 100);
      runningView = act.type;
    }
  } else if (act.type === 'divination') {
    const c = getConstellation(act.constellationId);
    if (c) {
      const mods = getActionModifiers(state, 'divination', c.id, c.baseIntervalMs);
      runningText = c.name;
      runningPct = Math.min(100, (act.elapsedMs / mods.intervalMs) * 100);
      runningView = 'divination';
    }
  } else if (act.type === 'combat') {
    const mob = getMonster(act.combat.monsterId);
    runningCombat = true;
    runningView = 'combat';
    if (mob) {
      runningText = `Fighting ${mob.name}`;
      runningPct = Math.min(
        100,
        (act.combat.playerAttackElapsedMs / combatStats.attackIntervalMs) * 100
      );
    }
  }

  const viewedSkillId = VIEW_SKILL_MAP[activeView];

  const renderCenterBanner = () => {
    if (viewedSkillId) {
      const meta = SKILLS[viewedSkillId];
      const prog = getLevelProgress(state.skills[viewedSkillId].xp);
      return (
        <div className="m2-skill-banner">
          <div
            className="m2-skill-banner-icon"
            style={{ borderColor: `${meta.accentColor}55`, background: `${meta.accentColor}16` }}
          >
            <SkillIcon skill={viewedSkillId} size={17} color={meta.accentColor} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="m2-skill-banner-name">{meta.name}</div>
          </div>
          <div className="m2-skill-banner-xp">
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Skill XP</span>
            <span className="mono" style={{ fontSize: 11.5, fontWeight: 600, color: '#edf2f7' }}>
              {prog.isMax
                ? `${formatNumber(state.skills[viewedSkillId].xp)} (Max)`
                : `${formatNumber(prog.xpIntoLevel)} / ${formatNumber(prog.xpNeededForNext)}`}
            </span>
          </div>
          <LevelRing level={prog.level} max={99} pct={prog.pct} color={meta.accentColor} />
        </div>
      );
    }

    if (activeView === 'combat') {
      const hpPct = Math.min(100, (state.currentHp / combatStats.maxHp) * 100);
      return (
        <div className="m2-skill-banner">
          <div
            className="m2-skill-banner-icon"
            style={{ borderColor: 'rgba(251,113,133,0.45)', background: 'rgba(251,113,133,0.14)' }}
          >
            <Swords size={17} color="var(--crimson-soft)" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="m2-skill-banner-name">Combat</div>
          </div>
          <div className="m2-skill-banner-xp">
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Vitality</span>
            <span className="mono" style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--emerald)' }}>
              {formatNumber(Math.ceil(state.currentHp))} / {formatNumber(combatStats.maxHp)} HP
            </span>
          </div>
          <LevelRing level={combatStats.combatLevel} max={null} pct={hpPct} color="var(--crimson-soft)" />
        </div>
      );
    }

    const util = UTILITY_TITLES[activeView];
    return (
      <div className="m2-skill-banner">
        <div
          className="m2-skill-banner-icon"
          style={{ borderColor: `${worldDef.color}55`, background: `${worldDef.color}15` }}
        >
          <DaoEmblem size={17} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="m2-skill-banner-name">{util?.title ?? 'Idle Dao'}</div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            {util?.subtitle ?? worldDef.name}
          </div>
        </div>
      </div>
    );
  };

  return (
    <header className="m2-topbar">
      {/* Left: Brand Emblem + Top Utility Navigation (Spatial Ring, Sect Pavilion, Quests) */}
      <div className="m2-topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open Skills Menu"
        >
          <Menu size={17} />
        </button>

        <button
          type="button"
          className="m2-brand"
          onClick={() => setActiveView('stats')}
          data-tooltip="Dao Record & Overview"
        >
          <div className="brand-seal">
            <DaoEmblem size={19} />
          </div>
          <div>
            <div className="brand-title">Idle Dao</div>
            <div className="brand-sub" style={{ color: worldDef.color }}>
              {worldDef.name}
            </div>
          </div>
        </button>

        <button
          type="button"
          className={`m2-util-btn ${activeView === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveView('inventory')}
          data-tooltip="Spatial Ring Storage"
          data-tooltip-sub={`${usedSlots} / ${maxSlots} slots used`}
        >
          <NavIcons.Backpack size={15} color="#cbd5e1" />
          <span className="m2-util-label">Spatial Ring</span>
          <span className="m2-util-sub">
            {usedSlots}/{maxSlots}
          </span>
        </button>

        <button
          type="button"
          className={`m2-util-btn ${activeView === 'shop' ? 'active' : ''}`}
          onClick={() => setActiveView('shop')}
          data-tooltip="Sect Pavilion Shop"
          data-tooltip-tone="gold"
        >
          <NavIcons.Store size={15} color="var(--gold)" />
          <span className="m2-util-label">Pavilion</span>
          <span className="m2-util-sub" style={{ color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            <Gem size={9} /> {formatNumber(state.spiritStones)}
          </span>
        </button>

        <button
          type="button"
          className={`m2-util-btn ${activeView === 'quests' ? 'active' : ''}`}
          onClick={() => setActiveView('quests')}
          data-tooltip="Realm Quest Chronicles"
          data-tooltip-tone="gold"
        >
          {questStatus.readyToClaim && <span className="m2-util-dot" />}
          <NavIcons.BookOpen size={15} color="var(--gold)" />
          <span className="m2-util-label">Quests</span>
          <span
            className="m2-util-sub"
            style={{ color: questStatus.readyToClaim ? 'var(--gold)' : undefined }}
          >
            {questStatus.readyToClaim
              ? 'Claim!'
              : `${
                  QUESTS.filter(
                    (q) =>
                      isWorldRealmUnlocked(state.worldRealm, q.worldRealm) &&
                      state.completedQuestIds.includes(q.id)
                  ).length
                }/${QUESTS.filter((q) => isWorldRealmUnlocked(state.worldRealm, q.worldRealm)).length}`}
          </span>
        </button>
      </div>

      {/* Center: Melvor 2 Contextual Skill XP Banner + Active Task Chip */}
      <div className="m2-topbar-center">
        {renderCenterBanner()}

        {runningView && (
          <div
            className={`m2-running-chip ${runningCombat ? 'combat' : ''}`}
            onClick={() => setActiveView(runningView!)}
            data-tooltip="Jump to Active Skill"
          >
            <span className={`pulse-dot ${runningCombat ? 'crimson' : ''}`} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#edf2f7',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {runningText}
              </div>
              <div className="activity-mini-bar">
                <div
                  className={`activity-mini-fill ${runningCombat ? 'combat' : ''}`}
                  style={{ width: `${runningPct}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              className="btn btn-xs btn-ghost"
              style={{ padding: 3 }}
              onClick={(e) => {
                e.stopPropagation();
                onStopAction();
              }}
              data-tooltip="Stop Active Task"
              data-tooltip-tone="crimson"
              aria-label="Stop active task"
            >
              <Square size={11} />
            </button>
          </div>
        )}
      </div>

      {/* Right: Mastery Guild, Admin Shortcut (if enabled), Statistics, Settings, Save */}
      <div className="m2-topbar-right">
        <button
          type="button"
          className={`m2-util-btn ${masteryOpen ? 'active' : ''}`}
          onClick={() => setMasteryOpen(true)}
          data-tooltip={
            masteryTarget.mode === 'combat'
              ? 'Combat Mastery'
              : `${SKILLS[masteryTarget.skill].name} Mastery`
          }
          data-tooltip-sub="View tasks & rank bonuses"
          data-tooltip-tone="gold"
        >
          <Trophy size={15} color="#f5c85c" />
          <span className="m2-util-label">Mastery</span>
          <span className="m2-util-sub" style={{ color: currentMasterySummary.currentRank.color }}>
            {masteryTarget.mode === 'combat' ? 'Combat' : currentMasterySummary.currentRank.label}
          </span>
        </button>

        {state.settings.adminMode && (
          <button
            type="button"
            className={`m2-util-btn ${activeView === 'settings' ? 'active' : ''}`}
            style={{ borderColor: 'rgba(251, 113, 133, 0.55)', background: 'rgba(251, 113, 133, 0.12)' }}
            onClick={() => setActiveView('settings')}
            data-tooltip="Admin Testing Console Active"
            data-tooltip-sub="Click to open Admin controls"
            data-tooltip-tone="crimson"
          >
            <Wrench size={14} color="#fda4af" />
            <span className="m2-util-label" style={{ color: '#fda4af' }}>Admin</span>
            <span className="m2-util-sub" style={{ color: '#fecdd3' }}>Active</span>
          </button>
        )}

        <button
          type="button"
          className={`m2-util-btn ${activeView === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveView('stats')}
          data-tooltip="Cultivator Statistics"
          data-tooltip-sub="Records & all 22 skills"
        >
          <NavIcons.BarChart3 size={15} color="var(--azure)" />
          <span className="m2-util-label">Statistics</span>
          <span className="m2-util-sub">{state.daoistName}</span>
        </button>

        <button
          type="button"
          className={`m2-util-btn ${activeView === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveView('settings')}
          data-tooltip="Settings & Save Management"
        >
          <NavIcons.Settings size={15} color="#94a3b8" />
          <span className="m2-util-label">Settings</span>
          <span className="m2-util-sub">
            {state.settings.gameSpeedMultiplier > 1
              ? `${state.settings.gameSpeedMultiplier}x Speed`
              : 'Options'}
          </span>
        </button>

        <button
          type="button"
          className="btn btn-sm"
          style={{ height: 34, padding: '0 9px' }}
          onClick={onSaveNow}
          data-tooltip="Save Progress Now"
          aria-label="Save progress now"
        >
          <Save size={14} />
        </button>
      </div>

      {masteryOpen && (
        <MasteryGuildModal
          mode={masteryTarget.mode}
          initialSkill={masteryTarget.skill}
          onClose={() => setMasteryOpen(false)}
        />
      )}
    </header>
  );
};
