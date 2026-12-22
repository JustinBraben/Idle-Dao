import React from 'react';
import { Crown, Heart, Sparkles, X } from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { QUESTS } from '../data/quests';
import {
  DAO_PATH_ORDER,
  DAO_PATHS,
  getPathStage,
  WORLD_REALMS,
} from '../data/realms';
import {
  countEquippedSkillGear,
  EQUIPABLE_SKILL_IDS,
  getSkillLoadout,
  SKILL_LOADOUT_SLOTS,
} from '../data/skillGear';
import { SKILL_ORDER, SKILLS } from '../data/skills';
import {
  getAllThreePathBonuses,
  getDivinationBonuses,
  getSkillLevel,
} from '../engine/modifiers';
import { formatDuration, formatNumber, getLevelProgress } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { ViewId } from '../types/game';
import { SkillIcon } from './Icons';

export const StatisticsView: React.FC = () => {
  const { state, combatStats, setActiveView, onUnequipSkillGear } = useGame();
  const worldDef = WORLD_REALMS[state.worldRealm];
  const allBonuses = getAllThreePathBonuses(state);
  const div = getDivinationBonuses(state);
  const totalLevel = SKILL_ORDER.reduce((sum, s) => sum + getSkillLevel(state, s), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Daoist Summary Banner */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                className="badge"
                style={{
                  color: worldDef.color,
                  borderColor: `${worldDef.color}55`,
                  background: `${worldDef.color}16`,
                }}
              >
                <Crown size={11} /> {worldDef.name}
              </span>
              <span className="badge">Cultivator {state.daoistName}</span>
              <span className="badge gold">Total Level {totalLevel}</span>
              <span className="badge">
                Quests {state.completedQuestIds.length}/{QUESTS.length}
              </span>
            </div>
            <h2 className="serif" style={{ margin: '7px 0 2px', fontSize: 21 }}>
              Dao Record &amp; Cultivator Statistics
            </h2>
            <p className="panel-subtitle">
              Track your Three Dao Paths, all 19 skills, passive bonuses, and equipped activity relics.
            </p>
          </div>
          <span className="mono" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {formatDuration(state.stats.playTimeSeconds)} played
          </span>
        </div>

        {/* 3 Path Stage Cards */}
        <div className="grid-3">
          {DAO_PATH_ORDER.map((pid) => {
            const meta = DAO_PATHS[pid];
            const ps = state.paths[pid];
            const st = getPathStage(pid, ps.stageIndex);
            const soul = pid === 'soul' ? getLevelProgress(state.skills.soulCultivation.xp) : null;
            const pct = soul?.pct ?? Math.min(100, (ps.essence / st.qiRequired) * 100);
            const targetView: ViewId =
              pid === 'cultivation'
                ? 'qiCultivation'
                : pid === 'body'
                  ? 'bodyCultivation'
                  : 'soulCultivation';

            return (
              <button
                key={pid}
                type="button"
                onClick={() => setActiveView(targetView)}
                style={{
                  padding: 13,
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${meta.color}44`,
                  background: 'var(--bg-inset)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                }}
              >
                <div className="meta-row">
                  <strong className="serif" style={{ color: meta.color, fontSize: 14 }}>
                    {meta.name} Path
                  </strong>
                  <span className="badge">{Math.floor(pct)}%</span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>{st.fullTitle}</div>
                <div className="mono" style={{ fontSize: 11.5, color: meta.color }}>
                  {soul ? `Lv ${soul.level} • ${Math.ceil(state.soulForging.damage)} / 100 Soul Damage`
                    : `${formatNumber(ps.essence)} / ${formatNumber(st.qiRequired)} ${meta.essenceName}`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bonuses & Lifetime Records */}
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <Heart size={16} color="var(--crimson-soft)" /> Combined Path &amp; Star Bonuses
            </h3>
          </div>
          <div className="grid-2" style={{ gap: 9 }}>
            <div className="stat-box">
              <div className="stat-label">Combat Power / Max Hit</div>
              <div className="stat-value" style={{ fontSize: 14 }}>
                Lv {combatStats.combatLevel} ({combatStats.minHit}–{combatStats.maxHit})
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Total Vitality / DR</div>
              <div className="stat-value" style={{ fontSize: 14 }}>
                {formatNumber(combatStats.maxHp)} HP ({combatStats.damageReduction}% DR)
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Soul Accuracy / Crit</div>
              <div className="stat-value" style={{ fontSize: 14, color: 'var(--violet)' }}>
                +{allBonuses.accuracyMultPct}% Acc / +{allBonuses.critChance}% Crit
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Global Skill Haste</div>
              <div className="stat-value" style={{ fontSize: 14, color: 'var(--jade)' }}>
                +{allBonuses.skillSpeedPct + worldDef.ascensionBonus.skillSpeedPct + div.skillSpeedPct}%
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Lifetime Cultivation Milestones</h3>
          </div>
          <div className="grid-2" style={{ gap: 9 }}>
            <div className="stat-box">
              <div className="stat-label">Foes Slain / Breakthroughs</div>
              <div className="stat-value" style={{ fontSize: 14 }}>
                {formatNumber(state.stats.totalMonstersSlain)} / {state.stats.totalBreakthroughs}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Spirit Stones Earned</div>
              <div className="stat-value" style={{ fontSize: 14, color: 'var(--gold)' }}>
                {formatNumber(state.stats.totalSpiritStonesEarned)}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Pills Refined / Artifacts Forged</div>
              <div className="stat-value" style={{ fontSize: 14 }}>
                {formatNumber(state.stats.totalPillsRefined)} / {formatNumber(state.stats.totalArtifactsForged)}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Crops Harvested / Beast Collections</div>
              <div className="stat-value" style={{ fontSize: 14, color: 'var(--emerald)' }}>
                {formatNumber(state.stats.totalCropsHarvested)} / {formatNumber(state.stats.totalBeastCollections)}
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Deaths / Gear Lost</div>
              <div className="stat-value" style={{ fontSize: 14, color: 'var(--crimson-soft)' }}>
                {formatNumber(state.stats.deaths ?? 0)} / {formatNumber(state.stats.gearLostOnDeath ?? 0)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* All 23 Skills Grid */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">All {SKILL_ORDER.length} Dao Skills</h3>
          <span className="panel-subtitle">Click any skill to navigate directly to it</span>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
            gap: 9,
          }}
        >
          {SKILL_ORDER.map((sid) => {
            const meta = SKILLS[sid];
            const lvl = getSkillLevel(state, sid);
            const targetView: ViewId =
              meta.group === 'combat' ? 'combat' : (sid as ViewId);
            return (
              <button
                key={sid}
                type="button"
                className="recipe-row"
                onClick={() => setActiveView(targetView)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <SkillIcon skill={sid} size={15} color={meta.accentColor} />
                  <span>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>{meta.name}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{meta.subtitle}</div>
                  </span>
                </span>
                <span className="mono" style={{ fontWeight: 700, color: meta.accentColor }}>
                  {lvl}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Per-Activity Skill Equipment Matrix */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="panel-title">
              <Sparkles size={16} color="var(--gold)" /> Per-Activity Skill Equipment Matrix
            </h3>
            <p className="panel-subtitle">
              All 15 path, passive, and non-combat activities have their own dedicated Skill Equipment page.
            </p>
          </div>
        </div>

        <div className="grid-3">
          {EQUIPABLE_SKILL_IDS.map((skillId) => {
            const meta = SKILLS[skillId];
            const loadout = getSkillLoadout(state, skillId);
            const filled = countEquippedSkillGear(state, skillId);
            const totalSlots = state.unlockedSkillUtilitySlots >= 2 ? 9 : 8;
            const equippedSlots = SKILL_LOADOUT_SLOTS.filter((sd) => Boolean(loadout[sd.slot]));

            return (
              <div
                key={skillId}
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-inset)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                }}
              >
                <div className="meta-row">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: 12.5 }}>
                    <SkillIcon skill={skillId} size={14} color={meta.accentColor} />
                    {meta.name}
                  </span>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => setActiveView(skillId as ViewId)}
                  >
                    Open ({filled}/{totalSlots})
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {equippedSlots.length === 0 ? (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      No gear equipped - open {meta.name} to configure its 9-slot Loadout pop-up.
                    </span>
                  ) : (
                    equippedSlots.map((sd) => {
                      const eqId = loadout[sd.slot];
                      const item = eqId ? ITEMS[eqId] : null;
                      const rar = item ? RARITY_META[item.rarity] : null;
                      return (
                        <div key={sd.slot} className="meta-row" style={{ fontSize: 11 }}>
                          <span style={{ color: 'var(--text-muted)' }}>{sd.shortLabel}:</span>
                          {item && rar ? (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <strong style={{ color: rar.color }}>{item.name}</strong>
                              <button
                                type="button"
                                className="btn btn-xs btn-ghost"
                                style={{ padding: 2 }}
                                onClick={() => onUnequipSkillGear(skillId, sd.slot)}
                                data-tooltip="Unequip"
                                aria-label="Unequip"
                              >
                                <X size={10} />
                              </button>
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', opacity: 0.55 }}>Empty</span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
