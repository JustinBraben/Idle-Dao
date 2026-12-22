import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  emptyBreakthroughLoadout,
  getBreakthroughSlotStatuses,
  isBreakthroughItemValidForStage,
} from '../data/breakthrough';
import { ITEMS, RARITY_META } from '../data/items';
import {
  DAO_PATHS,
  getPathStage,
  getPathStages,
  isWorldRealmUnlocked,
  REALM_TIER_COLORS,
  WORLD_REALMS,
} from '../data/realms';
import {
  PATH_SKILL_BY_PATH,
  SKILLS,
} from '../data/skills';
import {
  getBreakthroughBreakdown,
  isAutoBreakthroughUnlockedForStage,
} from '../engine/modifiers';
import { BreakthroughOutcome } from '../engine/state';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import {
  BreakthroughLoadout,
  DaoPathId,
} from '../types/game';
import { BodyRefiningView } from './BodyRefiningView';
import { BreakthroughSlotPickerModal } from './BreakthroughSlotPickerModal';
import { QiMeditationChamber } from './QiMeditationChamber';
import { RealmRoadmap } from './RealmRoadmap';
import { SoulForgingView } from './SoulForgingView';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

interface DaoPathViewProps {
  path: DaoPathId;
}

const slotQuantity = new Intl.NumberFormat('en', { notation: 'compact' });

const CULTIVATION_PILL_IDS = [
  'pill_qi_gathering',
  'pill_blood_tempering',
  'pill_soul_clarity',
  'pill_spirit_convergence',
  'pill_golden_marrow',
  'pill_astral_soul',
  'pill_heavenly_dao',
];

export const DaoPathView: React.FC<DaoPathViewProps> = ({ path }) => {
  if (path === 'body') {
    return <BodyRefiningView />;
  }
  if (path === 'soul') {
    return <SoulForgingView />;
  }
  return <QiOrSoulPathView path={path} />;
};

const QiOrSoulPathView: React.FC<DaoPathViewProps> = ({ path }) => {
  const {
    state,
    setActiveView,
    openShop,
    onConsumeQiPill,
    onAttemptPathBreakthrough,
    onToggleAutoBreakthrough,
    onSetBreakthroughSlotItem,
  } = useGame();

  const [pickingSlotIndex, setPickingSlotIndex] = useState<number | null>(null);
  const [hoveredPrep, setHoveredPrep] = useState<HoveredDropState | null>(null);
  const [lastOutcome, setLastOutcome] = useState<BreakthroughOutcome | null>(null);

  const prepSlots = state.breakthroughLoadouts?.[path] ?? emptyBreakthroughLoadout();

  useEffect(() => {
    setLastOutcome(null);
    setPickingSlotIndex(null);
    setHoveredPrep(null);
  }, [path]);

  const skillId = PATH_SKILL_BY_PATH[path];
  const skillMeta = SKILLS[skillId];
  const pathMeta = DAO_PATHS[path];
  const worldDef = WORLD_REALMS[state.worldRealm];
  const pathState = state.paths[path];
  const pathStages = getPathStages(path);
  const currentStage = getPathStage(path, pathState.stageIndex);
  const isMaxStage = pathState.stageIndex >= pathStages.length - 1;
  const nextStage = !isMaxStage ? getPathStage(path, pathState.stageIndex + 1) : null;
  const blockedByPlaneAscension = Boolean(
    nextStage && !isWorldRealmUnlocked(state.worldRealm, nextStage.worldRealm)
  );
  const essencePct = Math.min(100, (pathState.essence / currentStage.qiRequired) * 100);
  const canBreakthrough =
    !isMaxStage && !blockedByPlaneAscension && pathState.essence >= currentStage.qiRequired;

  const slotStatuses = getBreakthroughSlotStatuses(state);
  const unlockedSlotCount = slotStatuses.filter((s) => s.unlocked).length;

  // Sanitize generic 8-slot array so locked, depleted, or realm-mismatched items don't show active
  const effectiveSlots: BreakthroughLoadout = slotStatuses.map((st, idx) => {
    if (!st.unlocked) return null;
    const id = prepSlots[idx];
    if (!id || (state.inventory[id] ?? 0) <= 0) return null;
    if (!isBreakthroughItemValidForStage(ITEMS[id], currentStage)) return null;
    return id;
  });
  const breakdown = getBreakthroughBreakdown(state, path, effectiveSlots);

  const ownedPathPills = CULTIVATION_PILL_IDS.filter((id) => {
    if ((state.inventory[id] ?? 0) <= 0) return false;
    return (ITEMS[id]?.qiPath ?? 'cultivation') === path;
  });

  const handleBreakthrough = () => {
    const res = onAttemptPathBreakthrough(path, effectiveSlots);
    setLastOutcome(res);
  };

  const handleSelectSlotItem = (slotIndex: number, itemId: string | null) => {
    onSetBreakthroughSlotItem(path, slotIndex, itemId);
    setPickingSlotIndex(null);
  };

  const autoBtUnlockedForStage = isAutoBreakthroughUnlockedForStage(state, currentStage);
  const autoBtOn = Boolean(state.autoBreakthroughEnabled?.[path]);
  const stageWorldLabel =
    currentStage.worldRealm === 'divine'
      ? 'Divine'
      : currentStage.worldRealm === 'immortal'
        ? 'Immortal'
        : 'Mortal';

  return (
    <div className="m2-qi-path">
      {/* Path Cultivation Stage & Breakthrough Chamber */}
      <div
        className="panel m2-path-progress"
        style={{ borderColor: canBreakthrough ? 'var(--border-gold)' : `${pathMeta.color}44` }}
      >
        <div className="m2-path-stage">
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
              <span className="badge" style={{ color: pathMeta.color, borderColor: `${pathMeta.color}55` }}>
                {pathMeta.name} Path
              </span>
              {currentStage.isMajorBreakthrough && !blockedByPlaneAscension && (
                <span className="badge gold">Major Bottleneck</span>
              )}
            </div>
            <h2 className="serif" style={{ margin: '7px 0 3px', fontSize: 21, color: pathMeta.color }}>
              {currentStage.fullTitle}
            </h2>
            <p className="panel-subtitle">{currentStage.flavor}</p>
          </div>

          <div className="m2-path-next">
            {nextStage && (
              <span className="badge" style={{ color: REALM_TIER_COLORS[nextStage.tier] }}>
                Next <ArrowRight size={11} /> {nextStage.fullTitle}
              </span>
            )}
            <span className="badge">+{formatNumber(currentStage.bonuses.maxQi ?? 0)} Qi Pool</span>
            <span className="badge">+{currentStage.bonuses.qiRegen ?? 0} Qi/s</span>
            {(currentStage.bonuses.qiMightPct ?? 0) > 0 && (
              <span className="badge gold">+{currentStage.bonuses.qiMightPct}% Qi Might</span>
            )}
          </div>
        </div>

        {/* Essence Reserve Bar */}
        <div>
          <div className="meta-row" style={{ marginBottom: 5 }}>
            <span
              style={{ fontWeight: 600, fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 7 }}
              data-tooltip={
                !isMaxStage && !currentStage.autoBreakthrough
                  ? `${pathMeta.essenceName} Reserve Overcharge`
                  : undefined
              }
              data-tooltip-sub={
                !isMaxStage && !currentStage.autoBreakthrough
                  ? `2x+ reserve grants +${breakdown.reserveBonusPerMultiple}% per extra multiple (capped at 100%)`
                  : undefined
              }
              data-tooltip-tone="gold"
            >
              {pathMeta.essenceName} Reserve
              {!isMaxStage && !currentStage.autoBreakthrough && breakdown.reserveOverchargeBonus > 0 && (
                <span className="badge gold" style={{ fontSize: 10 }}>
                  {breakdown.reserveMultiples}x (+{breakdown.reserveOverchargeBonus}%)
                </span>
              )}
            </span>
            <span className="mono" style={{ color: pathMeta.color, fontWeight: 600 }}>
              {formatNumber(pathState.essence)} / {formatNumber(currentStage.qiRequired)} ({Math.floor(essencePct)}%)
            </span>
          </div>
          <div className="progress-track lg">
            <div
              className="progress-fill"
              style={{
                width: `${essencePct}%`,
                background: canBreakthrough
                  ? 'linear-gradient(90deg, #b45309, #f5c85c)'
                  : `linear-gradient(90deg, ${pathMeta.color}88, ${pathMeta.color})`,
              }}
            />
          </div>
        </div>

        {/* Plane Ascension Gate OR Breakthrough Preparation */}
        {!isMaxStage && nextStage && blockedByPlaneAscension ? (
          <div
            style={{
              padding: 14,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-gold)',
              background: 'rgba(245, 200, 92, 0.08)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ maxWidth: 640 }}>
              <strong className="serif" style={{ color: 'var(--gold)', fontSize: 15 }}>
                Plane Ascension Required: {WORLD_REALMS[nextStage.worldRealm].name}
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Your {pathMeta.name} Path stands at the ceiling of the {worldDef.name}. Complete the overarching Ascension Questline to enter the{' '}
                <strong style={{ color: WORLD_REALMS[nextStage.worldRealm].color }}>
                  {WORLD_REALMS[nextStage.worldRealm].name}
                </strong>
                .
              </p>
            </div>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => setActiveView('quests')}
            >
              <Crown size={15} /> Open Quests
            </button>
          </div>
        ) : !isMaxStage && nextStage && !currentStage.autoBreakthrough ? (
            <div
              style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-inset)',
                border: `1px solid ${canBreakthrough ? 'var(--border-gold)' : 'var(--border-subtle)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              {/* Chamber Header */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                  <Zap size={15} color="var(--gold)" />
                  {pathMeta.name} Breakthrough Chamber
                  <span className={`badge ${currentStage.isMajorBreakthrough ? 'gold' : ''}`}>
                    {currentStage.isMajorBreakthrough ? 'Major Breakthrough' : 'Minor Breakthrough'}
                  </span>
                  <span className="badge" style={{ fontSize: 10.5 }}>
                    {unlockedSlotCount}/8 Slots
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {unlockedSlotCount < 8 && (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Next slot: {slotStatuses.find((s) => !s.unlocked)?.unlockHint}
                    </span>
                  )}
                  {autoBtUnlockedForStage ? (
                    <button
                      type="button"
                      className={`btn btn-xs ${autoBtOn ? 'btn-jade' : 'btn-ghost'}`}
                      onClick={() => onToggleAutoBreakthrough(path)}
                      data-tooltip={`Auto-Breakthrough: ${autoBtOn ? 'ON' : 'OFF'}`}
                      data-tooltip-sub="Auto-attempts at 100% reserve using chamber slots. Turn OFF to stockpile multiples."
                      data-tooltip-tone={autoBtOn ? 'emerald' : 'default'}
                    >
                      <Zap size={12} />
                      Auto-Breakthrough: {autoBtOn ? 'ON' : 'OFF'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-xs btn-ghost"
                      onClick={() => openShop('general')}
                      data-tooltip={`${stageWorldLabel} Auto-Breakthrough (Locked)`}
                      data-tooltip-sub={`Purchase ${stageWorldLabel} Auto-Breakthrough Array in Sect Pavilion`}
                      data-tooltip-tone="crimson"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Lock size={11} />
                      Auto-Breakthrough ({stageWorldLabel})
                    </button>
                  )}
                </div>
              </div>

              <div className="m2-breakthrough-row">
                <div className="m2-breakthrough-slots">
                  {slotStatuses.map((slotStatus) => {
                    const idx = slotStatus.index;
                    const equippedId = effectiveSlots[idx];
                    const equippedItem = equippedId ? ITEMS[equippedId] : null;
                    const equippedQty = equippedId ? state.inventory[equippedId] ?? 0 : 0;
                    const rar = equippedItem ? RARITY_META[equippedItem.rarity] : null;
                    const isPicking = pickingSlotIndex === idx;

                    if (!slotStatus.unlocked) {
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (slotStatus.goToShop) openShop('general');
                          }}
                          data-tooltip={`Breakthrough Slot #${idx + 1} (Locked)`}
                          data-tooltip-sub={slotStatus.unlockHint}
                          data-tooltip-tone="crimson"
                          style={{
                            border: '1px solid rgba(251, 113, 133, 0.3)',
                            background: 'rgba(20, 14, 18, 0.72)',
                            cursor: slotStatus.goToShop ? 'pointer' : 'help',
                            opacity: 0.72,
                          }}
                        >
                          <Lock size={16} color="rgba(251, 113, 133, 0.72)" />
                          <span
                            className="mono"
                            style={{
                              position: 'absolute',
                              top: 2,
                              left: 4,
                              fontSize: 8.5,
                              color: 'var(--text-muted)',
                            }}
                          >
                            {idx + 1}
                          </span>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setHoveredPrep(null);
                          setPickingSlotIndex(idx);
                        }}
                        onMouseEnter={(e) => {
                          if (equippedItem) {
                            setHoveredPrep({
                              itemId: equippedItem.id,
                              anchorRect: e.currentTarget.getBoundingClientRect(),
                            });
                          }
                        }}
                        onMouseLeave={() => setHoveredPrep(null)}
                        data-tooltip={!equippedItem ? `Breakthrough Slot #${idx + 1}` : undefined}
                        data-tooltip-sub={
                          !equippedItem ? 'Empty - Click to slot any Breakthrough Prep item' : undefined
                        }
                        style={{
                          border: `1.5px solid ${
                            isPicking
                              ? 'var(--gold)'
                              : equippedItem
                                ? rar?.border ?? 'var(--border-gold)'
                                : 'var(--border-strong)'
                          }`,
                          background: equippedItem
                            ? rar?.bg ?? 'rgba(255,255,255,0.06)'
                            : 'rgba(13, 18, 26, 0.85)',
                          boxShadow: isPicking ? '0 0 0 2px rgba(245, 200, 92, 0.25)' : undefined,
                          cursor: 'pointer',
                          transition: 'border-color 0.14s ease, transform 0.08s ease',
                        }}
                      >
                        <span
                          className="mono"
                          style={{
                            position: 'absolute',
                            top: 2,
                            left: 4,
                            fontSize: 8.5,
                            color: isPicking ? 'var(--gold)' : 'var(--text-muted)',
                          }}
                        >
                          {idx + 1}
                        </span>
                        {equippedItem ? (
                          <>
                            <ItemGlyph icon={equippedItem.icon} size={20} color={rar?.color} />
                            <span className="mono m2-breakthrough-qty" title={equippedQty.toLocaleString()}>
                              {slotQuantity.format(equippedQty)}
                            </span>
                          </>
                        ) : (
                          <Sparkles size={16} color="rgba(148, 163, 184, 0.42)" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="m2-breakthrough-action">
                  <div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                      {breakdown.hasRerollOmen
                        ? `Roll ${breakdown.totalChance}% • w/ Omen`
                        : 'Success Chance'}
                    </div>
                    <div
                      className="mono"
                      style={{
                        fontSize: 20,
                        fontWeight: 700,
                        lineHeight: 1.1,
                        color:
                          breakdown.effectiveChanceWithReroll >= 85
                            ? 'var(--emerald)'
                            : breakdown.effectiveChanceWithReroll >= 65
                              ? 'var(--gold)'
                              : 'var(--crimson-soft)',
                      }}
                    >
                      {breakdown.treasureGuaranteesMinor
                        ? '100% Guaranteed'
                        : `${breakdown.effectiveChanceWithReroll}%`}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn ${canBreakthrough ? 'btn-gold' : ''}`}
                    disabled={!canBreakthrough}
                    onClick={handleBreakthrough}
                  >
                    <Sparkles size={15} />
                    {canBreakthrough
                      ? `Break Through`
                      : `Need ${formatNumber(Math.max(0, currentStage.qiRequired - pathState.essence))}`}
                  </button>
                </div>
              </div>

              {/* Melvor 2 Pop-Out Breakthrough Slot Picker Modal */}
              {pickingSlotIndex !== null && (
                <BreakthroughSlotPickerModal
                  slotIndex={pickingSlotIndex}
                  currentStage={currentStage}
                  effectiveSlots={effectiveSlots}
                  onSelect={(itemId) => handleSelectSlotItem(pickingSlotIndex, itemId)}
                  onClose={() => setPickingSlotIndex(null)}
                />
              )}

              {hoveredPrep && <ItemHoverTooltip hovered={hoveredPrep} state={state} />}

              {/* Transparent Modifier & Failure Penalty Strip */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px 12px',
                  paddingTop: 6,
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: 11,
                  color: 'var(--text-muted)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 9px' }}>
                  <span>Base {breakdown.baseRate}%</span>
                  {breakdown.pathSkillBonus > 0 && (
                    <span style={{ color: 'var(--jade)' }}>+{breakdown.pathSkillBonus}% {skillMeta.name}</span>
                  )}
                  {breakdown.soulPathBonus > 0 && (
                    <span style={{ color: 'var(--violet)' }}>+{breakdown.soulPathBonus}% Soul Path</span>
                  )}
                  {breakdown.skillGearBonus > 0 && (
                    <span style={{ color: 'var(--azure)' }}>+{breakdown.skillGearBonus}% Gear</span>
                  )}
                  {breakdown.divinationBonus > 0 && (
                    <span style={{ color: 'var(--violet)' }}>+{breakdown.divinationBonus}% Divination</span>
                  )}
                  {breakdown.poolBonus > 0 && (
                    <span style={{ color: 'var(--gold)' }}>+{breakdown.poolBonus}% Mastery</span>
                  )}
                  {breakdown.insightBonus > 0 && (
                    <span style={{ color: 'var(--azure)' }}>+{breakdown.insightBonus}% Insight</span>
                  )}
                  {breakdown.pillBonus > 0 && (
                    <span style={{ color: '#34d399' }}>+{breakdown.pillBonus}% Pill</span>
                  )}
                  {breakdown.feastBonus > 0 && (
                    <span style={{ color: '#fb923c' }}>+{breakdown.feastBonus}% Feast</span>
                  )}
                  {breakdown.relicBonus > 0 && (
                    <span style={{ color: '#f59e0b' }}>+{breakdown.relicBonus}% Relic</span>
                  )}
                  {breakdown.talismanBonus > 0 && (
                    <span style={{ color: '#38bdf8' }}>+{breakdown.talismanBonus}% Talisman</span>
                  )}
                  {breakdown.arrayBonus > 0 && (
                    <span style={{ color: '#2dd4bf' }}>
                      +{breakdown.arrayBonus}% Array ({breakdown.arrayMultiplierPct}%)
                    </span>
                  )}
                  {breakdown.omenBonus > 0 && (
                    <span style={{ color: '#c084fc' }}>+{breakdown.omenBonus}% Omen + Reroll</span>
                  )}
                  {breakdown.treasureGuaranteesMinor && (
                    <span style={{ color: 'var(--gold)', fontWeight: 700 }}>
                      Heavenly Treasure: 100% Minor Guarantee
                    </span>
                  )}
                  {breakdown.treasureBonus > 0 && (
                    <span style={{ color: 'var(--gold)', fontWeight: 700 }}>
                      +{breakdown.treasureBonus}% Heavenly Treasure
                    </span>
                  )}
                  {breakdown.reserveOverchargeBonus > 0 && (
                    <span style={{ color: 'var(--gold)', fontWeight: 600 }}>
                      +{breakdown.reserveOverchargeBonus}% Reserve ({breakdown.reserveMultiples}x)
                    </span>
                  )}
                </div>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    color: breakdown.failureReserveSavePct > 0 ? '#6ee7b7' : 'var(--crimson-soft)',
                    fontWeight: 600,
                  }}
                >
                  <ShieldAlert size={12} />
                  {breakdown.failureReserveSavePct > 0
                    ? `Fail Protection: keeps ${breakdown.failureReserveSavePct}% of base reserve`
                    : 'Fail Risk: 100% reserve lost (must regather)'}
                </span>
              </div>

              {lastOutcome && lastOutcome.path === path && !lastOutcome.blockedByAscensionQuest && (
                <div
                  style={{
                    padding: '8px 11px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${lastOutcome.succeeded ? 'rgba(52, 211, 153, 0.45)' : 'rgba(224, 90, 71, 0.45)'}`,
                    background: lastOutcome.succeeded
                      ? 'rgba(52, 211, 153, 0.1)'
                      : 'rgba(224, 90, 71, 0.1)',
                    fontSize: 12.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <CheckCircle2
                    size={15}
                    color={lastOutcome.succeeded ? 'var(--emerald)' : 'var(--crimson-soft)'}
                  />
                  {lastOutcome.succeeded ? (
                    <span>
                      Success!{lastOutcome.rerolled ? ' (Saved by Auspicious Omen reroll!)' : ''} Ascended to{' '}
                      <strong style={{ color: 'var(--gold)' }}>{lastOutcome.newStageTitle}</strong>!
                    </span>
                  ) : (
                    <span>
                      Breakthrough failed{lastOutcome.rerolled ? ' (even after Omen reroll)' : ''}: lost{' '}
                      <strong className="mono">{formatNumber(lastOutcome.essenceLost ?? 0)}</strong>{' '}
                      {pathMeta.essenceName}
                      {(lastOutcome.reserveSavedPct ?? 0) > 0
                        ? ` (${lastOutcome.reserveSavedPct}% reserve protected)`
                        : ' (regather reserve to try again)'}
                      , granting{' '}
                      <strong>+{lastOutcome.insightGained ?? 3}% Dao Insight</strong>.
                    </span>
                  )}
                </div>
              )}
            </div>
        ) : null}

        {/* Grouped 18-Realm Roadmap (Mortal 1-9 / Immortal 10-14 / Divine 15-18) + Quick Pills */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <RealmRoadmap key={state.worldRealm} path={path} stageIndex={pathState.stageIndex}
            progressPct={essencePct} initialPlane={state.worldRealm} />

          {ownedPathPills.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Flame size={13} color={pathMeta.color} /> Quick Infuse Pills:
              </span>
              {ownedPathPills.map((pid) => {
                const item = ITEMS[pid];
                const count = state.inventory[pid] ?? 0;
                const rar = RARITY_META[item.rarity];
                return (
                  <div
                    key={pid}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                      border: `1px solid ${rar.border}`,
                      background: rar.bg,
                      fontSize: 12,
                    }}
                  >
                    <ItemGlyph icon={item.icon} size={14} color={rar.color} />
                    <span style={{ color: rar.color, fontWeight: 600 }}>
                      {item.name} ×{count}
                    </span>
                    <button
                      type="button"
                      className="btn btn-xs btn-jade"
                      onClick={() => onConsumeQiPill(pid, 1)}
                    >
                      +1
                    </button>
                    {count > 1 && (
                      <button
                        type="button"
                        className="btn btn-xs"
                        onClick={() => onConsumeQiPill(pid, count)}
                      >
                        All
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Qi Cultivation Manual Selection + Meditating Silhouette Sanctuary */}
      <QiMeditationChamber />
    </div>
  );
};
