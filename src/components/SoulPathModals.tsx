import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  Crown,
  Eye,
  Flame,
  Lock,
  Play,
  Shield,
  Skull,
  Sparkles,
  Square,
  Wind,
  Zap,
} from 'lucide-react';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import {
  computeInnerAbyssBossWinChance,
  DAO_STELES,
  findBlockerItemInInventory,
  FOG_OMEN_IDS,
  getDivineSenseSightRadius,
  getHexDistance,
  getInnerAbyssDepthMultiplier,
  getInnerAbyssTierForLayer,
  getSoulForgingGlobalBonuses,
  getSoulSubPathProgress,
  INNER_ABYSS_HAZARDS,
  INNER_ABYSS_RECOVERY_MS,
  INNER_ABYSS_TIERS,
  isDivinationCounteringFog,
  REEF_TALISMAN_IDS,
  SOUL_SEA_ORDER,
  SOUL_SEAS,
  SoulHexTileDef,
  WILL_STANCE_META,
  WILL_TEMPERING_TIERS,
  WILL_TIER_ORDER,
} from '../data/soulForging';
import { getActionModifiers, getPlayerCombatStats } from '../engine/modifiers';
import { isSoulSeaUnlocked, isWillTierUnlocked } from '../engine/soulForging';
import { formatNumber, formatSecondsDecimal } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { WillStanceId } from '../types/game';

// =========================================================================
// 1. INNER ABYSS MODAL BODY
// =========================================================================
export const InnerAbyssModalBody: React.FC = () => {
  const {
    state,
    onStartInnerAbyss,
    onExtractInnerAbyss,
    onUpdateInnerAbyssConfig,
    onStopAction,
  } = useGame();

  const ia = state.soulForging.innerAbyss;
  const prog = getSoulSubPathProgress(ia.xp, state.worldRealm);
  const combatStats = getPlayerCombatStats(state);
  const isRunning =
    state.activeAction.type === 'soulCultivation' &&
    state.activeAction.subPath === 'innerAbyss';
  const activeLayer = isRunning
    ? Math.max(1, ia.currentLayer || ia.startingCheckpoint)
    : ia.startingCheckpoint;
  const activeTier = getInnerAbyssTierForLayer(activeLayer);
  const hazardDef = ia.activeHazard ? INNER_ABYSS_HAZARDS[ia.activeHazard] : null;
  const divCountersFog = isDivinationCounteringFog(state);
  const instabilityHidden = Boolean(hazardDef?.hidesInstability && !divCountersFog);

  const layersClearedThisRun =
    isRunning && ia.currentLayer > 0 ? Math.max(0, ia.currentLayer - ia.startingCheckpoint) : 0;
  const depthMult = getInnerAbyssDepthMultiplier(layersClearedThisRun + 1);

  const layerDurMs = Math.max(
    900,
    Math.round(
      activeTier.baseLayerMs *
        (1 -
          Math.min(
            72,
            Math.max(
              0,
              getActionModifiers(state, 'soulCultivation', 'soul_global', 2500).speedReductionPct -
                (hazardDef?.speedPenaltyPct ?? 0)
            )
          ) /
            100) *
        (activeLayer === 11 || activeLayer === 22 || activeLayer === 33 ? 1.45 : 1)
    )
  );
  const layerPct =
    isRunning && state.activeAction.type === 'soulCultivation'
      ? ia.recoveryRemainingMs > 0
        ? Math.max(0, 100 - (ia.recoveryRemainingMs / INNER_ABYSS_RECOVERY_MS) * 100)
        : Math.min(100, (state.activeAction.elapsedMs / Math.max(1, layerDurMs)) * 100)
      : 0;

  const bossWinChance = computeInnerAbyssBossWinChance(
    state,
    activeTier.bossLayer,
    combatStats.mentalResistance
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Independent 0-33 Sub-Path Level Bar */}
      <div className="m2-sf-subbar">
        <div className="meta-row" style={{ marginBottom: 4 }}>
          <span style={{ fontWeight: 700, fontSize: 13, color: '#f472b6' }}>
            Inner Abyss Lv {prog.level} / 33
            {prog.isRealmCapped && (
              <span className="badge gold" style={{ marginLeft: 8, fontSize: 10 }}>
                Capped at Lv {prog.cap} ({WORLD_REALMS[state.worldRealm].name})
              </span>
            )}
          </span>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
            {prog.isMax
              ? 'MAX'
              : prog.isRealmCapped
                ? 'Ascend Realm to unlock next 11 levels'
                : `${formatNumber(prog.xpIntoLevel)} / ${formatNumber(prog.xpNeededForNext)} XP`}
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${prog.pct}%`, background: 'linear-gradient(90deg, #be185d, #f472b6)' }}
          />
        </div>
      </div>

      {/* 33-Layer Visual Progression Strip (3 Tiers x 11 Layers) */}
      <div className="m2-sf-abyss-tiers">
        {INNER_ABYSS_TIERS.map((t) => {
          const unlocked = isWorldRealmUnlocked(state.worldRealm, t.worldRealm);
          const bossBeaten = ia.bossesDefeated.includes(t.bossLayer);
          const layers = Array.from({ length: 11 }, (_, i) => t.startLayer + i);
          return (
            <div
              key={t.tier}
              className="m2-sf-abyss-tier-card"
              style={{ opacity: unlocked ? 1 : 0.48, borderColor: `${t.color}44` }}
            >
              <div className="meta-row" style={{ marginBottom: 6 }}>
                <strong style={{ fontSize: 12, color: t.color }}>
                  Tier {t.tier} - {t.name} ({t.startLayer}-{t.endLayer})
                </strong>
                {!unlocked ? (
                  <span className="badge crimson" style={{ fontSize: 9.5 }}>
                    <Lock size={9} /> {WORLD_REALMS[t.worldRealm].name}
                  </span>
                ) : bossBeaten ? (
                  <span className="badge jade" style={{ fontSize: 9.5 }}>
                    Boss Cleared
                  </span>
                ) : (
                  <span className="badge gold" style={{ fontSize: 9.5 }}>
                    <Skull size={9} /> {t.bossName}
                  </span>
                )}
              </div>
              <div className="m2-sf-layer-dots">
                {layers.map((ly) => {
                  const isBoss = ly === t.bossLayer;
                  const isNow = isRunning && ia.currentLayer === ly && ia.recoveryRemainingMs <= 0;
                  const cleared = ia.highestLayerCleared >= ly;
                  return (
                    <div
                      key={ly}
                      className={`m2-sf-layer-dot mono ${isNow ? 'now' : ''} ${cleared ? 'cleared' : ''} ${isBoss ? 'boss' : ''}`}
                      data-tooltip={isBoss ? `Layer ${ly} Boss: ${t.bossName}` : `Layer ${ly} (${t.name})`}
                    >
                      {isBoss ? <Crown size={10} /> : ly}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Live Delve Monitor (Left) + AFK Config & Boss Intel (Right) */}
      <div className="m2-sf-split">
        {/* Live Delve Monitor */}
        <div className="m2-sf-card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div className="meta-row">
            <strong style={{ fontSize: 13.5, color: '#f8fafc' }}>
              {ia.recoveryRemainingMs > 0
                ? 'Recovering from Qi Deviation...'
                : isRunning
                  ? `Delving Layer ${activeLayer} - ${activeTier.name}`
                  : `Ready at Layer ${ia.startingCheckpoint} Checkpoint`}
            </strong>
            <span className="badge gold mono" style={{ fontSize: 10.5 }}>
              Depth Mult {depthMult.toFixed(2)}x
            </span>
          </div>

          {/* Layer / Recovery Progress Bar */}
          <div>
            <div className="meta-row" style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
              <span>
                {ia.recoveryRemainingMs > 0
                  ? 'Calming Mental Meridians'
                  : activeLayer === activeTier.bossLayer
                    ? `Boss Encounter: ${activeTier.bossName}`
                    : `Clearing Layer ${activeLayer}`}
              </span>
              <span className="mono">
                {ia.recoveryRemainingMs > 0
                  ? `${(ia.recoveryRemainingMs / 1000).toFixed(1)}s left`
                  : formatSecondsDecimal(layerDurMs)}
              </span>
            </div>
            <div className="progress-track lg">
              <div
                className="progress-fill"
                style={{
                  width: `${layerPct}%`,
                  background:
                    ia.recoveryRemainingMs > 0
                      ? 'linear-gradient(90deg, #dc2626, #fb7185)'
                      : 'linear-gradient(90deg, #9333ea, #f472b6)',
                }}
              />
            </div>
          </div>

          {/* Mental Instability Bar */}
          <div>
            <div className="meta-row" style={{ fontSize: 11.5, marginBottom: 4 }}>
              <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <AlertTriangle size={12} color={ia.instabilityPct >= 45 ? '#fb7185' : '#f5c85c'} />
                Mental Instability
              </span>
              <span
                className="mono"
                style={{
                  fontWeight: 700,
                  color: instabilityHidden
                    ? '#c084fc'
                    : ia.instabilityPct >= 50
                      ? '#fb7185'
                      : ia.instabilityPct >= 25
                        ? '#f5c85c'
                        : '#34d399',
                }}
              >
                {instabilityHidden ? '???% (Illusion Fog)' : `${ia.instabilityPct.toFixed(1)}%`}
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${instabilityHidden ? 50 : ia.instabilityPct}%`,
                  background: instabilityHidden
                    ? 'linear-gradient(90deg, #6b21a8, #c084fc)'
                    : ia.instabilityPct >= 50
                      ? 'linear-gradient(90deg, #b91c1c, #fb7185)'
                      : 'linear-gradient(90deg, #d97706, #f5c85c)',
                }}
              />
            </div>
          </div>

          {/* Active Mental Hazard Alert (Tier 2+) */}
          {hazardDef && (
            <div
              style={{
                padding: '7px 10px',
                borderRadius: 6,
                background: 'rgba(192, 132, 252, 0.1)',
                border: '1px solid rgba(192, 132, 252, 0.35)',
                fontSize: 11.5,
                color: '#e9d5ff',
              }}
            >
              <strong>Hazard: {hazardDef.name}</strong> - {hazardDef.description}
              {hazardDef.hidesInstability && divCountersFog && (
                <span style={{ color: '#6ee7b7', marginLeft: 6 }}>(Countered by Divination!)</span>
              )}
            </div>
          )}

          {/* Unbanked Pool */}
          <div className="grid-2" style={{ gap: 8 }}>
            <div className="stat-box" style={{ padding: '8px 10px' }}>
              <div className="stat-label" style={{ fontSize: 10 }}>Unbanked Inner Abyss XP</div>
              <div className="stat-value mono" style={{ fontSize: 16, color: '#f472b6' }}>
                +{formatNumber(Math.round(ia.unbankedXp))}
              </div>
            </div>
            <div className="stat-box" style={{ padding: '8px 10px' }}>
              <div className="stat-label" style={{ fontSize: 10 }}>Unbanked Soul Shards</div>
              <div className="stat-value mono" style={{ fontSize: 16, color: 'var(--gold)' }}>
                +{formatNumber(Math.floor(ia.unbankedShards))}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {!isRunning ? (
              <button type="button" className="btn btn-jade" style={{ flex: 1 }} onClick={onStartInnerAbyss}>
                <Play size={14} /> Begin Delve (Layer {ia.startingCheckpoint})
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ flex: 1 }}
                  disabled={ia.unbankedXp <= 0 && ia.unbankedShards <= 0}
                  onClick={onExtractInnerAbyss}
                >
                  <Sparkles size={14} /> Extract &amp; Bank Now
                </button>
                <button type="button" className="btn btn-crimson" onClick={onStopAction}>
                  <Square size={14} /> Stop
                </button>
              </>
            )}
          </div>

          {ia.lastRunSummary && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', paddingTop: 4, borderTop: '1px solid var(--border-subtle)' }}>
              Last Run: {ia.lastRunSummary}
            </div>
          )}
        </div>

        {/* AFK Automation & Boss Intel */}
        <div className="m2-sf-card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <strong style={{ fontSize: 13, color: 'var(--gold)' }}>AFK Delve Automation</strong>

          {/* Starting Checkpoint */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Starting Checkpoint</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {([1, 12, 23] as const).map((cp) => {
                const tier = getInnerAbyssTierForLayer(cp);
                const cpUnlocked =
                  ia.unlockedCheckpoints.includes(cp) &&
                  isWorldRealmUnlocked(state.worldRealm, tier.worldRealm);
                const selected = ia.startingCheckpoint === cp;
                return (
                  <button
                    key={cp}
                    type="button"
                    className={`btn btn-xs ${selected ? 'btn-gold' : ''}`}
                    style={{ flex: 1 }}
                    disabled={!cpUnlocked}
                    onClick={() => onUpdateInnerAbyssConfig({ startingCheckpoint: cp })}
                  >
                    {cpUnlocked ? `Layer ${cp}` : <><Lock size={10} /> L{cp}</>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Extract Trigger Mode */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Auto-Extract Trigger</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-xs ${ia.extractMode === 'layer' ? 'btn-jade' : ''}`}
                style={{ flex: 1 }}
                onClick={() => onUpdateInnerAbyssConfig({ extractMode: 'layer' })}
              >
                Target Layer
              </button>
              <button
                type="button"
                className={`btn btn-xs ${ia.extractMode === 'instability' ? 'btn-jade' : ''}`}
                style={{ flex: 1 }}
                onClick={() => onUpdateInnerAbyssConfig({ extractMode: 'instability' })}
              >
                Max Instability %
              </button>
            </div>

            {ia.extractMode === 'layer' ? (
              <div className="meta-row" style={{ gap: 8, marginTop: 2 }}>
                <span style={{ fontSize: 11.5 }}>Extract after Layer:</span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="range"
                    min={1}
                    max={33}
                    value={ia.targetLayer}
                    onChange={(e) => onUpdateInnerAbyssConfig({ targetLayer: Number(e.target.value) })}
                  />
                  <strong className="mono" style={{ minWidth: 32, textAlign: 'right', color: 'var(--gold)' }}>
                    L{ia.targetLayer}
                  </strong>
                </div>
              </div>
            ) : (
              <div className="meta-row" style={{ gap: 8, marginTop: 2 }}>
                <span style={{ fontSize: 11.5 }}>Extract at Instability &gt;=:</span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    step={5}
                    value={ia.maxInstabilityPct}
                    onChange={(e) =>
                      onUpdateInnerAbyssConfig({ maxInstabilityPct: Number(e.target.value) })
                    }
                  />
                  <strong className="mono" style={{ minWidth: 36, textAlign: 'right', color: 'var(--gold)' }}>
                    {ia.maxInstabilityPct}%
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* Toggles */}
          <label className="m2-ring-setting-row" style={{ cursor: 'pointer' }}>
            <div>
              <div className="m2-ring-setting-title">Auto-Restart Run</div>
              <div className="m2-ring-setting-sub">Automatically restarts from checkpoint after extraction or Qi Deviation recovery.</div>
            </div>
            <input
              type="checkbox"
              checked={ia.autoRestart}
              onChange={(e) => onUpdateInnerAbyssConfig({ autoRestart: e.target.checked })}
            />
          </label>

          <label className="m2-ring-setting-row" style={{ cursor: 'pointer' }}>
            <div>
              <div className="m2-ring-setting-title">Auto-Challenge Undefeated Boss</div>
              <div className="m2-ring-setting-sub">OFF by default: auto-extracts safely before undefeated tier bosses.</div>
            </div>
            <input
              type="checkbox"
              checked={ia.autoChallengeBoss}
              onChange={(e) => onUpdateInnerAbyssConfig({ autoChallengeBoss: e.target.checked })}
            />
          </label>

          {/* Current Tier Boss Card */}
          <div
            style={{
              padding: '8px 10px',
              borderRadius: 7,
              background: 'var(--bg-inset)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div className="meta-row">
              <span style={{ fontWeight: 700, fontSize: 12, color: activeTier.color }}>
                <Skull size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Layer {activeTier.bossLayer} Boss: {activeTier.bossName}
              </span>
              <span
                className="badge mono"
                style={{
                  fontSize: 10.5,
                  color: bossWinChance >= 70 ? '#6ee7b7' : bossWinChance >= 45 ? '#fde68a' : '#fca5a5',
                }}
              >
                Win Odds: {bossWinChance}%
              </span>
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
              Your Mental Resistance ({combatStats.mentalResistance}) &amp; Inner Abyss Lv ({prog.level}) boost boss odds and reduce layer instability.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 2. SPIRIT CHARTING MODAL BODY (HEX-GRID SOUL SEA EXPLORATION)
// =========================================================================
function axialToPixel(q: number, r: number, size: number): { x: number; y: number } {
  const x = size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const y = size * ((3 / 2) * r);
  return { x, y };
}

function hexPolygonPoints(cx: number, cy: number, size: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + size * Math.cos(angle)).toFixed(1)},${(cy + size * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function terrainSymbol(terrain: SoulHexTileDef['terrain']): string {
  switch (terrain) {
    case 'origin':
      return '★';
    case 'soul_lotus':
      return '❀';
    case 'dao_stele':
      return '❖';
    case 'sunken_echo':
      return '◎';
    case 'sea_beacon':
      return '☀';
    case 'reef':
      return '▲';
    case 'fog_bank':
      return '≈';
    case 'maelstrom':
      return '✺';
    default:
      return '';
  }
}

export const SpiritChartingModalBody: React.FC = () => {
  const {
    state,
    onSelectSoulSea,
    onClickSpiritChartingHex,
    onStartSpiritChartingAuto,
    onUpdateSpiritChartingConfig,
    onStopAction,
  } = useGame();

  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const sc = state.soulForging.spiritCharting;
  const prog = getSoulSubPathProgress(sc.xp, state.worldRealm);
  const sea = SOUL_SEAS[sc.activeSeaId];
  const clearedSet = useMemo(
    () => new Set(sc.clearedTilesBySea[sea.id] ?? ['0,0']),
    [sc.clearedTilesBySea, sea.id]
  );
  const queueSet = useMemo(() => new Set(sc.waypointQueue), [sc.waypointQueue]);
  const sightRadius = getDivineSenseSightRadius(state);

  const isRunning =
    state.activeAction.type === 'soulCultivation' &&
    state.activeAction.subPath === 'spiritCharting';
  const activeTileKey =
    isRunning && state.activeAction.type === 'soulCultivation'
      ? state.activeAction.targetTileKey ?? sc.harvestingTileKey
      : null;

  const clearedCount = clearedSet.size;
  const totalTiles = sea.tiles.length;
  const mapPct = Math.round((clearedCount / Math.max(1, totalTiles)) * 100);
  const isMapComplete = sc.completedSeas.includes(sea.id);

  const reefTalismanCount = REEF_TALISMAN_IDS.reduce((s, id) => s + (state.inventory[id] ?? 0), 0);
  const fogOmenCount = FOG_OMEN_IDS.reduce((s, id) => s + (state.inventory[id] ?? 0), 0);

  // Precompute visibility distance from nearest cleared tile for every hex
  const minDistMap = useMemo(() => {
    const out: Record<string, number> = {};
    const clearedArr = Array.from(clearedSet).map((k) => sea.tileMap[k]).filter(Boolean);
    for (const t of sea.tiles) {
      if (clearedSet.has(t.key)) {
        out[t.key] = 0;
        continue;
      }
      let best = 99;
      for (const c of clearedArr) {
        const d = getHexDistance(t.q, t.r, c.q, c.r);
        if (d < best) best = d;
        if (best === 1) break;
      }
      out[t.key] = best;
    }
    return out;
  }, [sea, clearedSet]);

  const hexSize = sea.radius === 3 ? 26 : sea.radius === 4 ? 21 : 17.5;
  const viewExtent = hexSize * (sea.radius * 2 + 1.45) * 1.04;

  const inspectedTile =
    (hoveredKey ? sea.tileMap[hoveredKey] : null) ??
    (activeTileKey ? sea.tileMap[activeTileKey] : null);
  const sfBonuses = getSoulForgingGlobalBonuses(state);
  const baseSpeedRed = getActionModifiers(state, 'soulCultivation', 'soul_global', 2500).speedReductionPct;
  const surveySpeedMult = 1 - Math.min(72, baseSpeedRed + sfBonuses.surveySpeedPct) / 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Independent 0-33 Level Bar */}
      <div className="m2-sf-subbar">
        <div className="meta-row" style={{ marginBottom: 4 }}>
          <span style={{ fontWeight: 700, fontSize: 13, color: '#38bdf8' }}>
            Spirit Charting Lv {prog.level} / 33
            {prog.isRealmCapped && (
              <span className="badge gold" style={{ marginLeft: 8, fontSize: 10 }}>
                Capped at Lv {prog.cap} ({WORLD_REALMS[state.worldRealm].name})
              </span>
            )}
          </span>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
            {prog.isMax
              ? 'MAX'
              : prog.isRealmCapped
                ? 'Ascend Realm to unlock next 11 levels'
                : `${formatNumber(prog.xpIntoLevel)} / ${formatNumber(prog.xpNeededForNext)} XP`}
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${prog.pct}%`, background: 'linear-gradient(90deg, #0284c7, #38bdf8)' }}
          />
        </div>
      </div>

      {/* 3 Soul Sea Tabs + Completion & Sight Radius */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {SOUL_SEA_ORDER.map((seaId) => {
            const sDef = SOUL_SEAS[seaId];
            const unlocked = isSoulSeaUnlocked(state, seaId);
            const active = sea.id === seaId;
            const done = sc.completedSeas.includes(seaId);
            return (
              <button
                key={seaId}
                type="button"
                className={`btn btn-xs ${active ? 'btn-gold' : ''}`}
                disabled={!unlocked}
                onClick={() => onSelectSoulSea(seaId)}
              >
                {!unlocked && <Lock size={10} />}
                <span>{sDef.name}</span>
                {done && <span style={{ color: '#6ee7b7' }}>100%</span>}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge azure" style={{ fontSize: 10.5 }}>
            <Eye size={11} /> Divine Sense Sight: {sightRadius} Hex{sightRadius > 1 ? 'es' : ''}
          </span>
          <span className={`badge mono ${isMapComplete ? 'jade' : ''}`} style={{ fontSize: 10.5 }}>
            Charted: {clearedCount}/{totalTiles} ({mapPct}%)
          </span>
        </div>
      </div>

      {/* Main Split: SVG Hex Map (Left) + Controls & Inspector (Right) */}
      <div className="m2-sf-chart-split">
        {/* Hex Map Canvas */}
        <div className="m2-sf-hex-canvas">
          <svg
            viewBox={`${-viewExtent} ${-viewExtent} ${viewExtent * 2} ${viewExtent * 2}`}
            style={{ width: '100%', height: '100%', maxHeight: 410, display: 'block' }}
          >
            {sea.tiles.map((t) => {
              const { x, y } = axialToPixel(t.q, t.r, hexSize);
              const isCleared = clearedSet.has(t.key);
              const dist = minDistMap[t.key] ?? 99;
              const isAdjacent = dist === 1;
              const isSighted = !isCleared && dist <= sightRadius;
              const isActiveTarget = activeTileKey === t.key && (sc.harvestingSeaId ?? sc.activeSeaId) === sea.id;
              const isQueued = queueSet.has(t.key);
              const isHarvesting = isActiveTarget && sc.harvestingTileKey === t.key;

              let fill = '#0b1019';
              let stroke = 'rgba(148, 163, 184, 0.14)';
              let textColor = '#cbd5e1';
              let showSymbol = false;

              if (isCleared) {
                showSymbol = true;
                if (t.terrain === 'origin') {
                  fill = 'rgba(245, 200, 92, 0.25)';
                  stroke = '#f5c85c';
                  textColor = '#fde68a';
                } else if (t.terrain === 'soul_lotus') {
                  fill = 'rgba(52, 211, 153, 0.24)';
                  stroke = '#34d399';
                  textColor = '#6ee7b7';
                } else if (t.terrain === 'dao_stele') {
                  fill = 'rgba(192, 132, 252, 0.28)';
                  stroke = '#c084fc';
                  textColor = '#e9d5ff';
                } else if (t.terrain === 'sunken_echo') {
                  fill = 'rgba(56, 189, 248, 0.24)';
                  stroke = '#38bdf8';
                  textColor = '#bae6fd';
                } else if (t.terrain === 'sea_beacon') {
                  fill = 'rgba(251, 191, 36, 0.26)';
                  stroke = '#fbbf24';
                  textColor = '#fef08a';
                } else {
                  fill = 'rgba(30, 58, 95, 0.45)';
                  stroke = 'rgba(56, 189, 248, 0.35)';
                }
              } else if (isSighted) {
                fill = isAdjacent ? 'rgba(30, 41, 59, 0.85)' : 'rgba(17, 24, 39, 0.9)';
                stroke = isAdjacent ? 'rgba(56, 189, 248, 0.55)' : 'rgba(148, 163, 184, 0.28)';
                showSymbol = t.terrain !== 'water';
                textColor =
                  t.terrain === 'reef' || t.terrain === 'fog_bank' || t.terrain === 'maelstrom'
                    ? '#fb7185'
                    : '#94a3b8';
              }

              if (isQueued && !isCleared) {
                stroke = '#f5c85c';
                fill = 'rgba(245, 200, 92, 0.16)';
              }
              if (isActiveTarget) {
                stroke = isHarvesting ? '#34d399' : '#38bdf8';
              }

              const clickable =
                isSighted ||
                (isCleared && (t.terrain === 'soul_lotus' || t.terrain === 'sunken_echo'));

              return (
                <g
                  key={t.key}
                  style={{ cursor: clickable ? 'pointer' : 'default' }}
                  onMouseEnter={() => setHoveredKey(t.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => {
                    if (clickable) onClickSpiritChartingHex(t.key);
                  }}
                >
                  <polygon
                    points={hexPolygonPoints(x, y, hexSize - 1.5)}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isActiveTarget ? 2.4 : isQueued ? 1.8 : 1.1}
                  />
                  {showSymbol && terrainSymbol(t.terrain) && (
                    <text
                      x={x}
                      y={y + 4}
                      textAnchor="middle"
                      fontSize={hexSize * 0.58}
                      fill={textColor}
                      opacity={isCleared ? 1 : 0.72}
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {terrainSymbol(t.terrain)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Compact Map Legend */}
          <div className="m2-sf-hex-legend">
            <span><strong style={{ color: '#6ee7b7' }}>❀</strong> Soul Lotus</span>
            <span><strong style={{ color: '#e9d5ff' }}>❖</strong> Dao Stele</span>
            <span><strong style={{ color: '#bae6fd' }}>◎</strong> Sunken Echo</span>
            <span><strong style={{ color: '#fef08a' }}>☀</strong> Sea Beacon</span>
            <span><strong style={{ color: '#fb7185' }}>▲/≈/✺</strong> Hazard</span>
          </div>
        </div>

        {/* Right Controls, Inspector & Bonuses */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Controls */}
          <div className="m2-sf-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {isRunning ? (
                <button type="button" className="btn btn-crimson btn-sm" style={{ flex: 1 }} onClick={onStopAction}>
                  <Square size={13} /> Stop Charting
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-jade btn-sm"
                  style={{ flex: 1 }}
                  onClick={onStartSpiritChartingAuto}
                >
                  <Compass size={13} /> Start Auto-Survey
                </button>
              )}
              {sc.waypointQueue.length > 0 && (
                <button
                  type="button"
                  className="btn btn-xs"
                  onClick={() => onUpdateSpiritChartingConfig({ clearWaypoints: true })}
                >
                  Clear Queue ({sc.waypointQueue.length})
                </button>
              )}
            </div>

            <label className="m2-ring-setting-row" style={{ cursor: 'pointer' }}>
              <div>
                <div className="m2-ring-setting-title">Auto-Survey &amp; Auto-Fallback</div>
                <div className="m2-ring-setting-sub">Expands outward automatically; falls back to highest Soul Lotus when no fog remains.</div>
              </div>
              <input
                type="checkbox"
                checked={sc.autoSurvey}
                onChange={(e) => onUpdateSpiritChartingConfig({ autoSurvey: e.target.checked })}
              />
            </label>

            <label className="m2-ring-setting-row" style={{ cursor: 'pointer' }}>
              <div>
                <div className="m2-ring-setting-title">Auto-Use Talismans / Omens</div>
                <div className="m2-ring-setting-sub">
                  Push through Reefs ({reefTalismanCount} Talismans) &amp; Fog Banks ({fogOmenCount} Omens) while AFK.
                </div>
              </div>
              <input
                type="checkbox"
                checked={sc.autoUseBlockers}
                onChange={(e) => onUpdateSpiritChartingConfig({ autoUseBlockers: e.target.checked })}
              />
            </label>
          </div>

          {/* Tile Inspector */}
          <div className="m2-sf-card" style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
              Tile Inspector
            </div>
            {inspectedTile ? (
              (() => {
                const isClr = clearedSet.has(inspectedTile.key);
                const dist = minDistMap[inspectedTile.key] ?? 99;
                const canSee = isClr || dist <= sightRadius;
                if (!canSee) {
                  return (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Uncharted Fog ({inspectedTile.key}) - Survey closer tiles to reveal with Divine Sense.
                    </div>
                  );
                }
                const estDur = isClr
                  ? Math.max(900, Math.round(sea.lotusHarvestMs * surveySpeedMult))
                  : Math.max(850, Math.round(inspectedTile.surveyMs * surveySpeedMult));
                const stele = inspectedTile.steleId ? DAO_STELES[inspectedTile.steleId] : null;
                return (
                  <>
                    <div className="meta-row">
                      <strong style={{ fontSize: 13, color: '#f8fafc' }}>{inspectedTile.label}</strong>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatSecondsDecimal(estDur)}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      {isClr
                        ? inspectedTile.terrain === 'soul_lotus' || inspectedTile.terrain === 'sunken_echo'
                          ? 'Discovered Repeatable Node - Click to park & harvest for steady XP + Soul materials!'
                          : 'Surveyed & cleared.'
                        : dist === 1
                          ? `Adjacent Fogged Hex (+${formatNumber(inspectedTile.baseXp)} base XP) - Click to survey.`
                          : `Within Divine Sense (${dist} hexes away) - Click to Queue shortest Waypoint path!`}
                    </div>
                    {inspectedTile.blockerKind && !isClr && (
                      <div style={{ fontSize: 11, color: '#fca5a5' }}>
                        Requires 1x {inspectedTile.blockerKind === 'talisman' ? 'Crafted Talisman' : 'Divination Omen / Ward Talisman'} (
                        {findBlockerItemInInventory(state.inventory, inspectedTile.blockerKind) ? 'Ready' : 'Missing'})
                      </div>
                    )}
                    {stele && (
                      <div style={{ fontSize: 11, color: '#e9d5ff' }}>
                        Dao Stele Passive: {stele.summary}
                      </div>
                    )}
                  </>
                );
              })()
            ) : (
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                Hover any hex to inspect. Click adjacent fog to survey, click a sighted POI to queue a Waypoint route, or click a cleared Soul Lotus to farm it!
              </div>
            )}
          </div>

          {/* 100% Chart Bonus & Claimed Steles */}
          <div className="m2-sf-card" style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div className="meta-row">
              <strong style={{ fontSize: 12, color: 'var(--gold)' }}>Chart Mastery Bonus</strong>
              <span className={`badge ${isMapComplete ? 'jade' : ''}`} style={{ fontSize: 9.5 }}>
                {isMapComplete ? 'Active' : `${mapPct}%`}
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: isMapComplete ? '#6ee7b7' : 'var(--text-secondary)' }}>
              {sea.completionBonusText}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
              Dao Steles Claimed: <strong style={{ color: '#e9d5ff' }}>{sc.claimedSteles.length} / {Object.keys(DAO_STELES).length}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// 3. WILL TEMPERING MODAL BODY (PRESSURE GAUGE & 3 STANCES)
// =========================================================================
export const WillTemperingModalBody: React.FC = () => {
  const {
    state,
    onStartWillTempering,
    onSetWillStance,
    onSetWillTier,
    onStopAction,
  } = useGame();

  const wt = state.soulForging.willTempering;
  const prog = getSoulSubPathProgress(wt.xp, state.worldRealm);
  const tier = WILL_TEMPERING_TIERS[wt.activeTier] ?? WILL_TEMPERING_TIERS.mortal_will;
  const isRunning =
    state.activeAction.type === 'soulCultivation' &&
    state.activeAction.subPath === 'willTempering';

  const inSweetSpot = wt.pressure >= tier.sweetMin && wt.pressure <= tier.sweetMax;
  const activeSweetMult = inSweetSpot
    ? tier.tier === 3
      ? Math.min(tier.maxResonanceMult, tier.sweetSpotMult + wt.resonanceStreak * 0.05)
      : tier.sweetSpotMult
    : 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Independent 0-33 Level Bar */}
      <div className="m2-sf-subbar">
        <div className="meta-row" style={{ marginBottom: 4 }}>
          <span style={{ fontWeight: 700, fontSize: 13, color: '#c084fc' }}>
            Will Tempering Lv {prog.level} / 33
            {prog.isRealmCapped && (
              <span className="badge gold" style={{ marginLeft: 8, fontSize: 10 }}>
                Capped at Lv {prog.cap} ({WORLD_REALMS[state.worldRealm].name})
              </span>
            )}
          </span>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
            {prog.isMax
              ? 'MAX'
              : prog.isRealmCapped
                ? 'Ascend Realm to unlock next 11 levels'
                : `${formatNumber(prog.xpIntoLevel)} / ${formatNumber(prog.xpNeededForNext)} XP`}
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${prog.pct}%`, background: 'linear-gradient(90deg, #7e22ce, #c084fc)' }}
          />
        </div>
      </div>

      {/* 3 Tempering Tier Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {WILL_TIER_ORDER.map((tid) => {
          const tDef = WILL_TEMPERING_TIERS[tid];
          const unlocked = isWillTierUnlocked(state, tid);
          const selected = wt.activeTier === tid;
          return (
            <button
              key={tid}
              type="button"
              className={`m2-sf-will-tier ${selected ? 'selected' : ''}`}
              style={{
                borderColor: selected ? tDef.color : undefined,
                opacity: unlocked ? 1 : 0.52,
              }}
              disabled={!unlocked}
              onClick={() => onSetWillTier(tid)}
            >
              <div className="meta-row">
                <strong style={{ fontSize: 12.5, color: tDef.color }}>{tDef.name}</strong>
                {!unlocked ? (
                  <span className="badge crimson" style={{ fontSize: 9.5 }}>
                    <Lock size={9} /> {WORLD_REALMS[tDef.worldRealm].name.split(' ')[0]} Lv {tDef.minLevel}
                  </span>
                ) : (
                  <span className="badge mono" style={{ fontSize: 9.5 }}>
                    {tDef.sweetMin}-{tDef.sweetMax}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textAlign: 'left', marginTop: 4 }}>
                {tDef.mechanicSummary}
              </div>
            </button>
          );
        })}
      </div>

      {/* Mental Pressure Focus-Balance Gauge (0 - 100) */}
      <div
        className="m2-sf-card"
        style={{
          borderColor:
            wt.overheatFlashMs > 0
              ? 'rgba(251, 113, 133, 0.85)'
              : inSweetSpot && isRunning
                ? 'rgba(52, 211, 153, 0.65)'
                : undefined,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div className="meta-row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: 14.5 }}>Mental Pressure</strong>
            <span
              className="mono"
              style={{
                fontSize: 18,
                fontWeight: 800,
                color:
                  wt.pressure >= 90
                    ? '#fb7185'
                    : inSweetSpot
                      ? '#34d399'
                      : '#e2e8f0',
              }}
            >
              {wt.pressure.toFixed(1)} / 100
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {wt.overheatFlashMs > 0 && (
              <span className="badge crimson">Overheated! Focus Shattered</span>
            )}
            {wt.lastSpikeMs > 0 && (
              <span className="badge gold">Impurity Spike!</span>
            )}
            {inSweetSpot ? (
              <span className="badge jade mono">
                <Sparkles size={11} /> Sweet Spot Active ({activeSweetMult.toFixed(2)}x XP)
              </span>
            ) : (
              <span className="badge" style={{ fontSize: 10.5 }}>
                Sweet Spot: {tier.sweetMin} - {tier.sweetMax} ({tier.sweetSpotMult}x XP)
              </span>
            )}
            {tier.tier === 3 && wt.resonanceStreak > 0 && (
              <span className="badge violet mono">
                Resonance Streak x{wt.resonanceStreak}
              </span>
            )}
          </div>
        </div>

        {/* Visual Pressure Track with Sweet Spot Highlight & Live Needle */}
        <div className="m2-will-gauge-wrap">
          <div className="m2-will-gauge-track">
            {/* Highlighted Sweet Spot Zone */}
            <div
              className="m2-will-sweet-zone"
              style={{
                left: `${tier.sweetMin}%`,
                width: `${tier.sweetMax - tier.sweetMin}%`,
              }}
            />
            {/* Danger Overheat Zone */}
            <div className="m2-will-danger-zone" />
            {/* Moving Pressure Fill */}
            <div
              className="m2-will-pressure-fill"
              style={{
                width: `${wt.pressure}%`,
                background:
                  wt.pressure >= 90
                    ? 'linear-gradient(90deg, rgba(220,38,38,0.45), rgba(251,113,133,0.75))'
                    : inSweetSpot
                      ? 'linear-gradient(90deg, rgba(16,185,129,0.28), rgba(52,211,153,0.62))'
                      : 'linear-gradient(90deg, rgba(126,34,206,0.25), rgba(192,132,252,0.5))',
              }}
            />
            {/* Crisp Moving Needle */}
            <div className="m2-will-needle" style={{ left: `${wt.pressure}%` }} />
          </div>
          <div className="meta-row mono" style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
            <span>0 (Calm)</span>
            <span style={{ color: '#6ee7b7' }}>Sweet Spot ({tier.sweetMin}-{tier.sweetMax})</span>
            <span style={{ color: '#fca5a5' }}>100 (Overheat!)</span>
          </div>
        </div>

        {/* 3 Toggleable Stances */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {(['exert', 'center', 'calm'] as WillStanceId[]).map((sid) => {
            const sm = WILL_STANCE_META[sid];
            const active = wt.stance === sid;
            return (
              <button
                key={sid}
                type="button"
                className={`m2-will-stance-btn ${active ? 'active' : ''}`}
                style={{
                  borderColor: active ? sm.color : undefined,
                  background: active ? `${sm.color}1e` : undefined,
                }}
                onClick={() => onSetWillStance(sid)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13, color: sm.color }}>
                  {sid === 'exert' ? <Flame size={14} /> : sid === 'calm' ? <Wind size={14} /> : <Shield size={14} />}
                  <span>{sm.name}</span>
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', textAlign: 'left', marginTop: 3 }}>
                  {sm.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Telemetry + Start / Stop */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 4 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 11.5, color: 'var(--text-secondary)' }}>
            <span>
              Sweet-Spot Ticks: <strong className="mono">{formatNumber(wt.totalSweetSpotTicks)}</strong>
            </span>
            <span>
              Condensed Crystals: <strong className="mono" style={{ color: '#e9d5ff' }}>{formatNumber(wt.totalMaterialsCondensed)}</strong>
            </span>
            <span>
              Condense Chance: <strong className="mono" style={{ color: 'var(--gold)' }}>{Math.round(tier.condenseChancePerSweetTick * 100)}%/tick</strong>
            </span>
          </div>

          {isRunning ? (
            <button type="button" className="btn btn-crimson" style={{ minWidth: 190 }} onClick={onStopAction}>
              <Square size={14} /> Stop Will Tempering
            </button>
          ) : (
            <button type="button" className="btn btn-jade" style={{ minWidth: 190 }} onClick={onStartWillTempering}>
              <Zap size={14} /> Begin Will Tempering
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
