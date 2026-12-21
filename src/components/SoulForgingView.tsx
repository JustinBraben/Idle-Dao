import React, { useState } from 'react';
import {
  Compass,
  Crown,
  Flame,
  Shield,
  Sparkles,
  Square,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { WORLD_REALMS } from '../data/realms';
import {
  DAO_STELES,
  getDivineSenseSightRadius,
  getSoulForgingGlobalBonuses,
  getSoulSubPathCap,
  getSoulSubPathProgress,
  getSoulTotalCap,
  SOUL_SEAS,
  SOUL_SUBPATH_META,
  WILL_STANCE_META,
  WILL_TEMPERING_TIERS,
} from '../data/soulForging';
import { getPlayerCombatStats } from '../engine/modifiers';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { SoulSubPathId } from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';
import { SkillHeader } from './SkillHeader';
import {
  InnerAbyssModalBody,
  SpiritChartingModalBody,
  WillTemperingModalBody,
} from './SoulPathModals';

const SOUL_MAT_IDS = ['mat_soul_shard', 'mat_soul_lotus_petal', 'mat_will_crystal'];

export const SoulForgingView: React.FC = () => {
  const { state, onStopAction } = useGame();
  const [openPath, setOpenPath] = useState<SoulSubPathId | null>(null);
  const [hoveredItem, setHoveredItem] = useState<HoveredDropState | null>(null);

  const sf = state.soulForging;
  const bonuses = getSoulForgingGlobalBonuses(state);
  const combatStats = getPlayerCombatStats(state);
  const worldDef = WORLD_REALMS[state.worldRealm];
  const totalCap = getSoulTotalCap(state.worldRealm);
  const subCap = getSoulSubPathCap(state.worldRealm);

  const iaProg = getSoulSubPathProgress(sf.innerAbyss.xp, state.worldRealm);
  const scProg = getSoulSubPathProgress(sf.spiritCharting.xp, state.worldRealm);
  const wtProg = getSoulSubPathProgress(sf.willTempering.xp, state.worldRealm);

  const activeSubPath: SoulSubPathId | null =
    state.activeAction.type === 'soulCultivation' ? state.activeAction.subPath : null;

  const activeSea = SOUL_SEAS[sf.spiritCharting.activeSeaId];
  const seaCleared = (sf.spiritCharting.clearedTilesBySea[activeSea.id] ?? ['0,0']).length;
  const seaPct = Math.round((seaCleared / Math.max(1, activeSea.tiles.length)) * 100);
  const willTier = WILL_TEMPERING_TIERS[sf.willTempering.activeTier] ?? WILL_TEMPERING_TIERS.mortal_will;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SkillHeader skill="soulCultivation" />

      {/* Soul Forging Total Level & Per-Level Stat Overview (Zero Breakthroughs!) */}
      <div
        className="panel"
        style={{
          borderColor: 'rgba(192, 132, 252, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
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
              <span className="badge violet">3-Path Soul System</span>
              <span className="badge jade">No Bottlenecks</span>
            </div>
            <h2 className="serif" style={{ margin: '7px 0 3px', fontSize: 22, color: '#c084fc' }}>
              Soul Forging Level {bonuses.totalLevel} / 99
            </h2>
            <p className="panel-subtitle">
              Sum of Inner Abyss ({iaProg.level}) + Spirit Charting ({scProg.level}) + Will Tempering ({wtProg.level}).
              Current plane cap: {totalCap}/99 ({subCap} per path).
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'flex-end' }}>
            <div className="stat-box" style={{ padding: '7px 11px', minWidth: 120 }}>
              <div className="stat-label" style={{ fontSize: 9.5 }}>Mental Resistance</div>
              <div className="stat-value mono" style={{ fontSize: 16, color: '#c084fc' }}>
                <Shield size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {formatNumber(combatStats.mentalResistance)}
              </div>
            </div>
            <div className="stat-box" style={{ padding: '7px 11px', minWidth: 112 }}>
              <div className="stat-label" style={{ fontSize: 9.5 }}>Global Accuracy</div>
              <div className="stat-value mono" style={{ fontSize: 16, color: '#38bdf8' }}>
                +{bonuses.accuracyMultPct}%
              </div>
            </div>
            <div className="stat-box" style={{ padding: '7px 11px', minWidth: 100 }}>
              <div className="stat-label" style={{ fontSize: 9.5 }}>Crit Chance</div>
              <div className="stat-value mono" style={{ fontSize: 16, color: 'var(--gold)' }}>
                +{bonuses.critChance}%
              </div>
            </div>
          </div>
        </div>

        {/* Active Soul Forging Banner + Soul Materials Strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {SOUL_MAT_IDS.map((id) => {
              const it = ITEMS[id];
              if (!it) return null;
              const rar = RARITY_META[it.rarity];
              const qty = state.inventory[id] ?? 0;
              return (
                <div
                  key={id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 9px',
                    borderRadius: 6,
                    border: `1px solid ${rar.border}`,
                    background: rar.bg,
                    fontSize: 11.5,
                    cursor: 'help',
                  }}
                  onMouseEnter={(e) =>
                    setHoveredItem({
                      itemId: id,
                      anchorRect: e.currentTarget.getBoundingClientRect(),
                    })
                  }
                  onMouseLeave={() => setHoveredItem(null)}
                >
                  <ItemGlyph icon={it.icon} size={13} color={rar.color} />
                  <span style={{ color: rar.color, fontWeight: 600 }}>{it.name}:</span>
                  <strong className="mono">{formatNumber(qty)}</strong>
                </div>
              );
            })}
            {bonuses.soulXpPct > 0 && (
              <span className="badge jade" style={{ fontSize: 10.5 }}>
                +{bonuses.soulXpPct}% Soul XP (Steles &amp; Charts)
              </span>
            )}
          </div>

          {activeSubPath && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="badge jade" style={{ fontSize: 10.5 }}>
                Active: {SOUL_SUBPATH_META[activeSubPath].name}
              </span>
              <button
                type="button"
                className="btn btn-xs btn-gold"
                onClick={() => setOpenPath(activeSubPath)}
              >
                Open Path
              </button>
              <button type="button" className="btn btn-xs btn-crimson" onClick={onStopAction}>
                <Square size={10} /> Stop
              </button>
            </div>
          )}
        </div>
      </div>

      {/* THREE INDEPENDENT 0-33 SOUL FORGING PATH CARDS (Click to Open Large Pop-Up Modal!) */}
      <div className="m2-sf-path-grid">
        {/* PATH 1: INNER ABYSS */}
        <div
          className={`panel m2-sf-path-card ${activeSubPath === 'innerAbyss' ? 'active' : ''}`}
          style={{ borderColor: activeSubPath === 'innerAbyss' ? '#f472b6' : 'rgba(244, 114, 182, 0.3)' }}
          onClick={() => setOpenPath('innerAbyss')}
        >
          <div className="meta-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div className="m2-sf-path-icon" style={{ borderColor: 'rgba(244,114,182,0.45)', background: 'rgba(244,114,182,0.12)' }}>
                <Swords size={19} color="#f472b6" />
              </div>
              <div>
                <h3 className="serif" style={{ margin: 0, fontSize: 17, color: '#f472b6' }}>
                  Inner Abyss
                </h3>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Risk-Reward Mind Dungeon
                </div>
              </div>
            </div>
            <span className="badge mono" style={{ color: '#f472b6', borderColor: 'rgba(244,114,182,0.4)' }}>
              Lv {iaProg.level} / 33
            </span>
          </div>

          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {SOUL_SUBPATH_META.innerAbyss.description}
          </p>

          <div>
            <div className="meta-row" style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>
              <span>Sub-Path Progress (Cap {iaProg.cap})</span>
              <span className="mono">{Math.floor(iaProg.pct)}%</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${iaProg.pct}%`, background: 'linear-gradient(90deg, #be185d, #f472b6)' }}
              />
            </div>
          </div>

          <div className="m2-sf-path-meta">
            <span>Highest Layer: <strong className="mono">{sf.innerAbyss.highestLayerCleared}/33</strong></span>
            <span>Bosses: <strong className="mono">{sf.innerAbyss.bossesDefeated.length}/3</strong></span>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-gold"
            style={{ width: '100%', marginTop: 'auto' }}
            onClick={(e) => {
              e.stopPropagation();
              setOpenPath('innerAbyss');
            }}
          >
            <Flame size={13} /> {activeSubPath === 'innerAbyss' ? 'Inspect Active Delve' : 'Enter Inner Abyss'}
          </button>
        </div>

        {/* PATH 2: SPIRIT CHARTING */}
        <div
          className={`panel m2-sf-path-card ${activeSubPath === 'spiritCharting' ? 'active' : ''}`}
          style={{ borderColor: activeSubPath === 'spiritCharting' ? '#38bdf8' : 'rgba(56, 189, 248, 0.3)' }}
          onClick={() => setOpenPath('spiritCharting')}
        >
          <div className="meta-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div className="m2-sf-path-icon" style={{ borderColor: 'rgba(56,189,248,0.45)', background: 'rgba(56,189,248,0.12)' }}>
                <Compass size={19} color="#38bdf8" />
              </div>
              <div>
                <h3 className="serif" style={{ margin: 0, fontSize: 17, color: '#38bdf8' }}>
                  Spirit Charting
                </h3>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Soul Sea Hex Exploration
                </div>
              </div>
            </div>
            <span className="badge mono" style={{ color: '#38bdf8', borderColor: 'rgba(56,189,248,0.4)' }}>
              Lv {scProg.level} / 33
            </span>
          </div>

          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {SOUL_SUBPATH_META.spiritCharting.description}
          </p>

          <div>
            <div className="meta-row" style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>
              <span>Sub-Path Progress (Cap {scProg.cap})</span>
              <span className="mono">{Math.floor(scProg.pct)}%</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${scProg.pct}%`, background: 'linear-gradient(90deg, #0284c7, #38bdf8)' }}
              />
            </div>
          </div>

          <div className="m2-sf-path-meta">
            <span>{activeSea.name}: <strong className="mono">{seaPct}%</strong></span>
            <span>Steles: <strong className="mono">{sf.spiritCharting.claimedSteles.length}/{Object.keys(DAO_STELES).length}</strong> • Sight {getDivineSenseSightRadius(state)}</span>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-gold"
            style={{ width: '100%', marginTop: 'auto' }}
            onClick={(e) => {
              e.stopPropagation();
              setOpenPath('spiritCharting');
            }}
          >
            <Compass size={13} /> {activeSubPath === 'spiritCharting' ? 'Open Active Sea Chart' : 'Enter Spirit Charting'}
          </button>
        </div>

        {/* PATH 3: WILL TEMPERING */}
        <div
          className={`panel m2-sf-path-card ${activeSubPath === 'willTempering' ? 'active' : ''}`}
          style={{ borderColor: activeSubPath === 'willTempering' ? '#c084fc' : 'rgba(192, 132, 252, 0.3)' }}
          onClick={() => setOpenPath('willTempering')}
        >
          <div className="meta-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div className="m2-sf-path-icon" style={{ borderColor: 'rgba(192,132,252,0.45)', background: 'rgba(192,132,252,0.12)' }}>
                <Zap size={19} color="#c084fc" />
              </div>
              <div>
                <h3 className="serif" style={{ margin: 0, fontSize: 17, color: '#c084fc' }}>
                  Will Tempering
                </h3>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Focus-Balance Minigame
                </div>
              </div>
            </div>
            <span className="badge mono" style={{ color: '#c084fc', borderColor: 'rgba(192,132,252,0.4)' }}>
              Lv {wtProg.level} / 33
            </span>
          </div>

          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {SOUL_SUBPATH_META.willTempering.description}
          </p>

          <div>
            <div className="meta-row" style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>
              <span>Sub-Path Progress (Cap {wtProg.cap})</span>
              <span className="mono">{Math.floor(wtProg.pct)}%</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${wtProg.pct}%`, background: 'linear-gradient(90deg, #7e22ce, #c084fc)' }}
              />
            </div>
          </div>

          <div className="m2-sf-path-meta">
            <span>{willTier.name} ({willTier.sweetMin}-{willTier.sweetMax})</span>
            <span>Stance: <strong>{WILL_STANCE_META[sf.willTempering.stance].name}</strong></span>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-gold"
            style={{ width: '100%', marginTop: 'auto' }}
            onClick={(e) => {
              e.stopPropagation();
              setOpenPath('willTempering');
            }}
          >
            <Sparkles size={13} /> {activeSubPath === 'willTempering' ? 'Open Active Focus Forge' : 'Enter Will Tempering'}
          </button>
        </div>
      </div>

      {/* LARGE POP-UP WINDOW MODAL FOR THE SELECTED SOUL FORGING PATH */}
      {openPath && (
        <div className="modal-backdrop" onClick={() => setOpenPath(null)}>
          <div
            className="m2-equip-picker-modal m2-sf-large-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="m2-equip-picker-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Sparkles size={16} color={SOUL_SUBPATH_META[openPath].accentColor} />
                <strong className="serif" style={{ fontSize: 17, color: SOUL_SUBPATH_META[openPath].accentColor }}>
                  {SOUL_SUBPATH_META[openPath].name}
                </strong>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  {SOUL_SUBPATH_META[openPath].subtitle}
                </span>
              </div>
              <button
                type="button"
                className="m2-equip-picker-close"
                aria-label={`Close ${SOUL_SUBPATH_META[openPath].name}`}
                onClick={() => setOpenPath(null)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="m2-sf-modal-scroll">
              {openPath === 'innerAbyss' && <InnerAbyssModalBody />}
              {openPath === 'spiritCharting' && <SpiritChartingModalBody />}
              {openPath === 'willTempering' && <WillTemperingModalBody />}
            </div>
          </div>
        </div>
      )}

      <ItemHoverTooltip hovered={hoveredItem} state={state} />
    </div>
  );
};
