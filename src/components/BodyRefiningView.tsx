import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Crown,
  Flame,
  Lock,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  X,
  Zap,
} from 'lucide-react';
import {
  BODY_MANUAL_IDS,
  BODY_MANUAL_SYNERGY_BONUS_PCT,
  BODY_TRAINING_METHODS,
  getBodyEffectivenessTier,
  getBodyMethodEffectiveness,
  getBodyTrainingMethod,
} from '../data/bodyRefining';
import { ITEMS, RARITY_META } from '../data/items';
import {
  DAO_PATHS,
  getMajorRealmGroups,
  getPathStage,
  getPathStages,
  isWorldRealmUnlocked,
  REALM_TIER_COLORS,
  WORLD_REALM_ORDER,
  WORLD_REALMS,
} from '../data/realms';
import {
  getBodyRefiningModifiers,
  getEquippedBodyManual,
  getShopBonuses,
  getSkillLevel,
  isAutoSwitchBodyUnlockedForWorldRealm,
  isBodyManualUnlocked,
} from '../engine/modifiers';
import { hasIngredients } from '../engine/state';
import { formatNumber, formatSecondsDecimal } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { WorldRealmId } from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';
import { SkillHeader } from './SkillHeader';

const BODY_CULTIVATION_PILL_IDS = ['pill_blood_tempering', 'pill_golden_marrow'];

export const BodyRefiningView: React.FC = () => {
  const {
    state,
    setActiveView,
    openShop,
    onStartBodyTraining,
    onEquipBodyManual,
    onToggleAutoSwitchBodyMethod,
    onConsumeQiPill,
  } = useGame();

  const [realmFilter, setRealmFilter] = useState<'all' | WorldRealmId>('all');
  const [roadmapPlane, setRoadmapPlane] = useState<WorldRealmId>(state.worldRealm);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<HoveredDropState | null>(null);

  const activeMethodId =
    state.activeAction.type === 'bodyCultivation' ? state.activeAction.actionId : null;
  const [selectedMethodId, setSelectedMethodId] = useState<string>(
    activeMethodId ?? BODY_TRAINING_METHODS[0].id
  );

  useEffect(() => {
    setRoadmapPlane(state.worldRealm);
  }, [state.worldRealm]);

  useEffect(() => {
    if (activeMethodId) {
      setSelectedMethodId(activeMethodId);
    }
  }, [activeMethodId]);

  const pathMeta = DAO_PATHS.body;
  const worldDef = WORLD_REALMS[state.worldRealm];
  const pathState = state.paths.body;
  const pathStages = getPathStages('body');
  const currentStage = getPathStage('body', pathState.stageIndex);
  const isMaxStage = pathState.stageIndex >= pathStages.length - 1;
  const nextStage = !isMaxStage ? getPathStage('body', pathState.stageIndex + 1) : null;
  const blockedByPlaneAscension = Boolean(
    nextStage && !isWorldRealmUnlocked(state.worldRealm, nextStage.worldRealm)
  );
  const essencePct = Math.min(100, (pathState.essence / Math.max(1, currentStage.qiRequired)) * 100);
  const bodyLevel = getSkillLevel(state, 'bodyCultivation');

  const unlockedWorldRealms = WORLD_REALM_ORDER.filter((wid) =>
    isWorldRealmUnlocked(state.worldRealm, wid)
  );
  const effectiveRoadmapPlane = isWorldRealmUnlocked(state.worldRealm, roadmapPlane)
    ? roadmapPlane
    : state.worldRealm;
  const effectiveRealmFilter =
    realmFilter === 'all' || isWorldRealmUnlocked(state.worldRealm, realmFilter)
      ? realmFilter
      : 'all';

  const visibleMethods = useMemo(
    () =>
      BODY_TRAINING_METHODS.filter(
        (m) =>
          isWorldRealmUnlocked(state.worldRealm, m.worldRealm) &&
          (effectiveRealmFilter === 'all' || m.worldRealm === effectiveRealmFilter)
      ),
    [state.worldRealm, effectiveRealmFilter]
  );

  const selectedMethod =
    visibleMethods.find((m) => m.id === selectedMethodId) ??
    getBodyTrainingMethod(selectedMethodId) ??
    visibleMethods[0] ??
    BODY_TRAINING_METHODS[0];

  const equippedManual = getEquippedBodyManual(state);
  const manualMeta = equippedManual?.bodyManual ?? null;
  const manualRar = equippedManual ? RARITY_META[equippedManual.rarity] : RARITY_META.mortal;
  const manualPairedMethod = manualMeta ? getBodyTrainingMethod(manualMeta.pairedMethodId) : null;

  const mods = getBodyRefiningModifiers(state, selectedMethod);
  const effTier = getBodyEffectivenessTier(mods.effectiveness);
  const isSelectedActive =
    state.activeAction.type === 'bodyCultivation' &&
    state.activeAction.actionId === selectedMethod.id;
  const activeStepIndex =
    isSelectedActive && state.activeAction.type === 'bodyCultivation'
      ? state.activeAction.stepIndex ?? 0
      : -1;
  const activeCycleIndex =
    isSelectedActive && state.activeAction.type === 'bodyCultivation'
      ? state.activeAction.cycleIndex ?? 0
      : 0;
  const activeElapsedMs =
    isSelectedActive && state.activeAction.type === 'bodyCultivation'
      ? state.activeAction.elapsedMs
      : 0;

  const planeUnlocked = isWorldRealmUnlocked(state.worldRealm, selectedMethod.worldRealm);
  const levelLocked = bodyLevel < selectedMethod.levelReq;
  const exhausted = mods.effectiveness <= 0;
  const canAfford = hasIngredients(state.inventory, selectedMethod.inputs);
  const canStart = planeUnlocked && !levelLocked && !exhausted && canAfford;

  const majorRealmGroups = getMajorRealmGroups('body', effectiveRoadmapPlane);
  const ownedPathPills = BODY_CULTIVATION_PILL_IDS.filter((id) => (state.inventory[id] ?? 0) > 0);
  const ownedManualCount = BODY_MANUAL_IDS.filter((id) => isBodyManualUnlocked(state, id)).length;

  const essPerMin =
    mods.totalBatchMs > 0 ? Math.round((mods.essencePerBatch * 60_000) / mods.totalBatchMs) : 0;
  const xpPerMin =
    mods.totalBatchMs > 0 ? Math.round((mods.xpPerBatch * 60_000) / mods.totalBatchMs) : 0;

  const autoSwitchMaxRealm = getShopBonuses(state).autoSwitchBodyWorldRealm;
  const autoSwitchUnlockedAny = Boolean(autoSwitchMaxRealm);
  const autoSwitchUnlockedCurrent = isAutoSwitchBodyUnlockedForWorldRealm(state, state.worldRealm);
  const autoSwitchOn = Boolean(state.autoSwitchBodyMethod);
  const autoSwitchRealmLabel =
    autoSwitchMaxRealm === 'divine'
      ? 'Mortal - Divine'
      : autoSwitchMaxRealm === 'immortal'
        ? 'Mortal - Immortal'
        : 'Mortal';
  const nextAutoSwitchTierLabel =
    state.worldRealm === 'divine'
      ? 'Divine'
      : state.worldRealm === 'immortal'
        ? 'Immortal'
        : 'Mortal';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SkillHeader skill="bodyCultivation" />

      {/* Natural Body Refining Realm Progress (No Bottlenecks, No Advance Button!) */}
      <div
        className="panel"
        style={{
          borderColor: `${pathMeta.color}44`,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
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
              <span
                className="badge"
                style={{ color: pathMeta.color, borderColor: `${pathMeta.color}55` }}
              >
                Body Refining Path
              </span>
              <span className="badge jade">Natural Advancement</span>
            </div>
            <h2 className="serif" style={{ margin: '7px 0 3px', fontSize: 21, color: pathMeta.color }}>
              {currentStage.fullTitle}
            </h2>
            <p className="panel-subtitle">{currentStage.flavor}</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            {nextStage && (
              <span className="badge" style={{ color: REALM_TIER_COLORS[nextStage.tier] }}>
                Next <ArrowRight size={11} /> {nextStage.fullTitle}
              </span>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, justifyContent: 'flex-end' }}>
              <span className="badge" style={{ fontSize: 10.5 }}>
                +{currentStage.bonuses.maxHpMultPct ?? 0}% Max HP
              </span>
              <span className="badge" style={{ fontSize: 10.5 }}>
                +{formatNumber(currentStage.bonuses.armor ?? 0)} Armor
              </span>
              {(currentStage.bonuses.damageReduction ?? 0) > 0 && (
                <span className="badge jade" style={{ fontSize: 10.5 }}>
                  +{currentStage.bonuses.damageReduction}% DR
                </span>
              )}
              {(currentStage.bonuses.physicalDamagePct ?? 0) > 0 && (
                <span className="badge gold" style={{ fontSize: 10.5 }}>
                  +{currentStage.bonuses.physicalDamagePct}% Phys Dmg
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Blood Essence Natural Progression Bar */}
        <div>
          <div className="meta-row" style={{ marginBottom: 5 }}>
            <span style={{ fontWeight: 600, fontSize: 12.5 }}>
              Blood Essence Progress
            </span>
            <span className="mono" style={{ color: pathMeta.color, fontWeight: 600 }}>
              {isMaxStage
                ? 'Eternal Apex Reached'
                : `${formatNumber(pathState.essence)} / ${formatNumber(currentStage.qiRequired)} (${Math.floor(essencePct)}%)`}
            </span>
          </div>
          <div className="progress-track lg">
            <div
              className="progress-fill"
              style={{
                width: `${isMaxStage ? 100 : essencePct}%`,
                background: `linear-gradient(90deg, ${pathMeta.color}88, ${pathMeta.color})`,
              }}
            />
          </div>
        </div>

        {/* Plane Ascension Gate (only shown at peak of Mortal/Immortal plane prior to ascending) */}
        {!isMaxStage && nextStage && blockedByPlaneAscension && (
          <div
            style={{
              padding: 13,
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
              <strong className="serif" style={{ color: 'var(--gold)', fontSize: 14.5 }}>
                Plane Ascension Required: {WORLD_REALMS[nextStage.worldRealm].name}
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                Your Body Refining stands at the ceiling of the {worldDef.name}. Complete the overarching Ascension Questline to enter the{' '}
                <strong style={{ color: WORLD_REALMS[nextStage.worldRealm].color }}>
                  {WORLD_REALMS[nextStage.worldRealm].name}
                </strong>
                .
              </p>
            </div>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => setActiveView('quests')}
            >
              <Crown size={14} /> Open Quests
            </button>
          </div>
        )}

        {/* Body Refining Realms Roadmap */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 700 }}>
              Body Refining Realms
            </span>
            {unlockedWorldRealms.length > 1 && (
              <div className="tabs">
                {unlockedWorldRealms.map((wid) => (
                  <button
                    key={wid}
                    type="button"
                    className={`tab-btn ${effectiveRoadmapPlane === wid ? 'active' : ''}`}
                    style={{ fontSize: 11, padding: '3px 9px' }}
                    onClick={() => setRoadmapPlane(wid)}
                  >
                    {WORLD_REALMS[wid].name.split(' ')[0]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))',
              gap: 7,
            }}
          >
            {majorRealmGroups.map((grp) => {
              const completed = pathState.stageIndex > grp.endIndex;
              const isCurrent =
                pathState.stageIndex >= grp.startIndex && pathState.stageIndex <= grp.endIndex;
              const activeSub = isCurrent
                ? grp.stages.find((s) => s.index === pathState.stageIndex)
                : null;
              const isSingleRealm = grp.stages.length === 1;

              return (
                <div
                  key={grp.realmName}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${
                      isCurrent
                        ? 'var(--border-gold)'
                        : completed
                          ? 'rgba(52, 211, 153, 0.35)'
                          : 'var(--border-subtle)'
                    }`,
                    background: isCurrent
                      ? 'rgba(245, 200, 92, 0.1)'
                      : completed
                        ? 'rgba(52, 211, 153, 0.07)'
                        : 'rgba(10, 14, 21, 0.65)',
                    opacity: isCurrent || completed ? 1 : 0.64,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  <div className="meta-row" style={{ gap: 6, alignItems: 'flex-start' }}>
                    <strong
                      style={{
                        fontSize: 11.5,
                        lineHeight: 1.25,
                        color: isCurrent
                          ? 'var(--gold)'
                          : completed
                            ? '#6ee7b7'
                            : 'var(--text-secondary)',
                      }}
                      data-tooltip={grp.realmName}
                    >
                      {completed ? '✓ ' : isCurrent ? '★ ' : ''}
                      {grp.realmName}
                    </strong>
                    <span
                      className="mono"
                      style={{
                        fontSize: 9.5,
                        color: isCurrent ? '#fde68a' : 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {isSingleRealm
                        ? completed
                          ? ''
                          : `${Math.floor(essencePct)}%`
                        : completed
                          ? 'Peak'
                          : activeSub
                            ? activeSub.stageLabel
                            : '4 stages'}
                    </span>
                  </div>

                  {isSingleRealm ? (
                    <div className="progress-track sm">
                      <div
                        className={`progress-fill ${completed ? 'jade' : 'gold'}`}
                        style={{ width: `${completed ? 100 : essencePct}%` }}
                      />
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 3 }}>
                      {grp.stages.map((st, sIdx) => {
                        const stDone = pathState.stageIndex > st.index;
                        const stNow = pathState.stageIndex === st.index;
                        const shortLbl = ['E', 'M', 'L', 'P'][sIdx] ?? st.stageLabel[0];
                        return (
                          <div
                            key={st.index}
                            data-tooltip={st.fullTitle}
                            className="mono"
                            style={{
                              fontSize: 9,
                              fontWeight: 700,
                              textAlign: 'center',
                              padding: '1px 0',
                              borderRadius: 3,
                              background: stNow
                                ? 'rgba(245, 200, 92, 0.28)'
                                : stDone
                                  ? 'rgba(52, 211, 153, 0.25)'
                                  : 'rgba(255, 255, 255, 0.05)',
                              color: stNow
                                ? '#fde68a'
                                : stDone
                                  ? '#6ee7b7'
                                  : 'var(--text-muted)',
                              border: stNow
                                ? '1px solid rgba(245, 200, 92, 0.6)'
                                : '1px solid transparent',
                            }}
                          >
                            {shortLbl}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {ownedPathPills.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                alignItems: 'center',
                paddingTop: 6,
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Flame size={13} color={pathMeta.color} /> Quick Infuse Blood Pills:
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

      {/* SLOTTED BODY REFINING MANUAL PEDESTAL */}
      <div className="panel m2-body-manual-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
          <button
            type="button"
            className="m2-body-manual-slot"
            style={{ borderColor: manualRar.border, background: manualRar.bg }}
            onClick={() => setPickerOpen(true)}
            onMouseEnter={(e) => {
              if (!equippedManual) return;
              setHoveredItem({
                itemId: equippedManual.id,
                anchorRect: e.currentTarget.getBoundingClientRect(),
              });
            }}
            onMouseLeave={() => setHoveredItem(null)}
          >
            <ItemGlyph icon={equippedManual?.icon ?? 'scroll'} size={24} color={manualRar.color} />
            {manualMeta && <span className="m2-body-manual-tier mono">T{manualMeta.tier}</span>}
          </button>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', fontWeight: 700 }}>
                Slotted Body Manual
              </span>
              <span className="badge" style={{ fontSize: 10 }}>
                {ownedManualCount}/{BODY_MANUAL_IDS.length} Discovered
              </span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: manualRar.color, marginTop: 2 }}>
              {equippedManual?.name ?? 'No Manual Slotted'}
            </div>
            {manualMeta && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 5 }}>
                <span className="badge jade" style={{ fontSize: 10.5 }}>
                  +{manualMeta.efficiencyBonusPct}% Efficiency
                </span>
                <span className="badge azure" style={{ fontSize: 10.5 }}>
                  -{manualMeta.speedBonusPct}% Step Time
                </span>
                <span className="badge gold" style={{ fontSize: 10.5 }}>
                  +{manualMeta.preservationBonusPct}% Preserve
                </span>
                {manualMeta.bonusCycles > 0 && (
                  <span className="badge violet" style={{ fontSize: 10.5 }}>
                    +{manualMeta.bonusCycles} Bonus Cycle{manualMeta.bonusCycles === 1 ? '' : 's'}
                  </span>
                )}
                {manualPairedMethod && (
                  <span
                    className="badge"
                    style={{
                      fontSize: 10.5,
                      color: mods.hasManualSynergy ? '#fde68a' : 'var(--text-secondary)',
                      borderColor: mods.hasManualSynergy ? 'rgba(245, 200, 92, 0.55)' : undefined,
                      background: mods.hasManualSynergy ? 'rgba(245, 200, 92, 0.14)' : undefined,
                    }}
                  >
                    <Sparkles size={10} /> Synergy: {manualPairedMethod.name} (+{BODY_MANUAL_SYNERGY_BONUS_PCT}%)
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-gold"
          onClick={() => setPickerOpen(true)}
        >
          <BookOpen size={14} /> Change Manual
        </button>
      </div>

      {/* BODY REFINING MULTI-STEP TRAINING WORKBENCH */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
            <Flame size={14} color={pathMeta.color} />
            Body Refining Training Methods
          </span>

          {autoSwitchUnlockedAny ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-xs ${autoSwitchOn ? 'btn-jade' : 'btn-ghost'}`}
                onClick={onToggleAutoSwitchBodyMethod}
                data-tooltip={`Auto-Switch Training Method: ${autoSwitchOn ? 'ON' : 'OFF'}`}
                data-tooltip-sub={`Automatically advances to the next eligible method (${autoSwitchRealmLabel}) when reaching 0% Exhausted, if materials are available.`}
                data-tooltip-tone={autoSwitchOn ? 'emerald' : 'default'}
              >
                <Zap size={12} />
                Auto-Switch: {autoSwitchOn ? 'ON' : 'OFF'}
              </button>
              {!autoSwitchUnlockedCurrent && (
                <button
                  type="button"
                  className="btn btn-xs btn-ghost"
                  style={{ color: 'var(--text-muted)' }}
                  onClick={() => openShop('bodyCultivation')}
                  data-tooltip={`Upgrade Auto-Switch (${nextAutoSwitchTierLabel})`}
                  data-tooltip-sub={`Purchase ${nextAutoSwitchTierLabel} Auto-Tempering Array in Sect Pavilion`}
                  data-tooltip-tone="gold"
                >
                  <Lock size={11} /> {nextAutoSwitchTierLabel} Tier
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-xs btn-ghost"
              style={{ color: 'var(--text-muted)' }}
              onClick={() => openShop('bodyCultivation')}
              data-tooltip={`Auto-Switch Training Method (Locked)`}
              data-tooltip-sub="Purchase Mortal Auto-Tempering Array in Sect Pavilion (Body Refining) to auto-advance on exhaustion"
              data-tooltip-tone="crimson"
            >
              <Lock size={11} />
              Auto-Switch ({nextAutoSwitchTierLabel})
            </button>
          )}
        </div>

        {unlockedWorldRealms.length > 1 && (
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${effectiveRealmFilter === 'all' ? 'active' : ''}`}
              onClick={() => setRealmFilter('all')}
            >
              All Realms
            </button>
            {unlockedWorldRealms.map((wid) => (
              <button
                key={wid}
                type="button"
                className={`tab-btn ${effectiveRealmFilter === wid ? 'active' : ''}`}
                onClick={() => setRealmFilter(wid)}
              >
                {WORLD_REALMS[wid].name.split(' ')[0]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="m2-body-workbench">
        {/* LEFT COLUMN: TRAINING METHOD LIST */}
        <section className="m2-body-list-panel">
          <div className="m2-ribbon">Training Methods</div>
          <div className="m2-body-method-list">
            {visibleMethods.map((method) => {
              const eff = getBodyMethodEffectiveness(method, bodyLevel);
              const tier = getBodyEffectivenessTier(eff);
              const mLocked = bodyLevel < method.levelReq;
              const isSel = selectedMethod.id === method.id;
              const isAct = activeMethodId === method.id;
              const hasSyn = manualMeta?.pairedMethodId === method.id;
              const planeDef = WORLD_REALMS[method.worldRealm];

              return (
                <button
                  key={method.id}
                  type="button"
                  className={`m2-body-method-row ${isSel ? 'selected' : ''} ${isAct ? 'active' : ''} ${mLocked || eff <= 0 ? 'dimmed' : ''}`}
                  onClick={() => setSelectedMethodId(method.id)}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, textAlign: 'left', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: planeDef.color,
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 12.5,
                          color: isSel ? '#f8fafc' : 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {method.name}
                      </span>
                      {hasSyn && (
                        <Sparkles
                          size={12}
                          color="#f5c85c"
                          style={{ flexShrink: 0 }}
                        />
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, color: 'var(--text-muted)' }}>
                      <span className="mono">Lv {method.levelReq}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, flexShrink: 0 }}>
                    {mLocked ? (
                      <span className="badge crimson" style={{ fontSize: 10 }}>
                        <Lock size={10} /> Lv {method.levelReq}
                      </span>
                    ) : (
                      <span
                        className="badge mono"
                        style={{
                          fontSize: 10,
                          color: tier.color,
                          background: tier.bg,
                          borderColor: tier.border,
                        }}
                      >
                        {tier.label}
                      </span>
                    )}
                    {isAct && (
                      <span className="badge jade" style={{ fontSize: 9.5 }}>
                        Active
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* RIGHT COLUMN: SELECTED METHOD PROCESS & RESOURCES (Image 3 Multi-Step Style!) */}
        <section className="m2-body-detail-panel">
          <div className="m2-ribbon">Selected Method</div>
          <div style={{ padding: '14px 36px 14px 14px', display: 'flex', flexDirection: 'column', gap: 13, flex: 1 }}>
            {/* Method Header */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                  <h3 className="serif" style={{ margin: 0, fontSize: 18, color: selectedMethod.accentColor }}>
                    {selectedMethod.name}
                  </h3>
                  <span
                    className="badge mono"
                    style={{
                      color: effTier.color,
                      background: effTier.bg,
                      borderColor: effTier.border,
                      fontSize: 10.5,
                    }}
                  >
                    {effTier.label}
                  </span>
                  {mods.hasManualSynergy && (
                    <span className="badge gold" style={{ fontSize: 10.5 }}>
                      <Sparkles size={11} /> Manual Synergy (+{BODY_MANUAL_SYNERGY_BONUS_PCT}%)
                    </span>
                  )}
                </div>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {selectedMethod.subtitle}
                </p>
              </div>

              <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-muted)' }}>
                <div>
                  Requires <strong className="mono" style={{ color: 'var(--text-primary)' }}>Body Lv {selectedMethod.levelReq}</strong>
                </div>
                <div style={{ marginTop: 2 }}>
                  {selectedMethod.zeroEffectLevel === null
                    ? 'Never loses effectiveness'
                    : `Optimal Lv ${selectedMethod.levelReq}-${selectedMethod.optimalMaxLevel} • 0% at Lv ${selectedMethod.zeroEffectLevel}`}
                </div>
              </div>
            </div>

            {/* MULTI-STEP HORIZONTAL PIPELINE (Zero height jitter & zero empty space across 2-6 steps!) */}
            <div className="m2-body-steps-box">
              <div className="meta-row" style={{ marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={12} color="var(--gold)" /> Tempering Process ({selectedMethod.steps.length} Steps + {mods.totalCycles} Cycles)
                </span>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Full Batch: <strong style={{ color: 'var(--text-primary)' }}>{formatSecondsDecimal(mods.totalBatchMs)}</strong>
                  {mods.speedReductionPct > 0 ? ` (-${Math.round(mods.speedReductionPct)}% Haste)` : ''}
                </span>
              </div>

              <div className="m2-body-pipeline-row">
                {selectedMethod.steps.map((st, idx) => {
                  const durMs = mods.stepDurationsMs[idx] ?? st.durationMs;
                  const isRunningThisStep = isSelectedActive && activeStepIndex === idx;
                  const isCompletedThisBatch = isSelectedActive && activeStepIndex > idx;
                  const stepPct = isRunningThisStep
                    ? Math.min(100, (activeElapsedMs / Math.max(1, durMs)) * 100)
                    : isCompletedThisBatch
                      ? 100
                      : 0;

                  return (
                    <div
                      key={st.name}
                      className={`m2-body-pipe-tile ${isRunningThisStep ? 'running' : isCompletedThisBatch ? 'done' : ''}`}
                      data-tooltip={`Step ${idx + 1}: ${st.name}`}
                      data-tooltip-sub={`Duration: ${formatSecondsDecimal(durMs)}`}
                    >
                      <div className="m2-body-step-fill" style={{ width: `${stepPct}%` }} />
                      <div className="m2-body-pipe-inner">
                        <div className="m2-body-pipe-top">
                          <span className="m2-body-step-num mono">
                            {isCompletedThisBatch ? <Check size={10} /> : idx + 1}
                          </span>
                          <span className="mono m2-body-pipe-time">
                            {formatSecondsDecimal(durMs)}
                          </span>
                        </div>
                        <div className="m2-body-pipe-name">{st.name}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Final Repeating Tempering Cycles Bar */}
              {(() => {
                const isCycleStep =
                  isSelectedActive && activeStepIndex >= selectedMethod.steps.length;
                const cyclePct = isCycleStep
                  ? Math.min(100, (activeElapsedMs / Math.max(1, mods.cycleDurationMs)) * 100)
                  : 0;

                return (
                  <div className={`m2-body-step-row final-cycle ${isCycleStep ? 'running' : ''}`} style={{ marginTop: 7 }}>
                    <div className="m2-body-step-fill cycle" style={{ width: `${cyclePct}%` }} />
                    <div className="m2-body-step-content">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, color: '#fde68a' }}>
                        <span className="m2-body-step-num cycle mono">
                          <RefreshCw size={10} />
                        </span>
                        <span>{selectedMethod.cycleStep.name}</span>
                        {isCycleStep && (
                          <span className="badge gold mono" style={{ fontSize: 10 }}>
                            Cycle {Math.min(mods.totalCycles, activeCycleIndex + 1)} / {mods.totalCycles}
                          </span>
                        )}
                      </span>
                      <span className="mono m2-body-step-time" style={{ color: '#fde68a' }}>
                        <Clock size={11} /> {formatSecondsDecimal(mods.cycleDurationMs)} ({mods.totalCycles} cycles
                        {mods.bonusCycles > 0 ? `, +${mods.bonusCycles} manual` : ''})
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* REQUIRED RESOURCES (Single Horizontal Row across 1-4 Inputs!) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="meta-row" style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                <span>Resources / Batch</span>
                <span style={{ color: 'var(--gold)' }}>
                  Preserve: {Math.round(mods.preservationChance * 100)}%
                </span>
              </div>
              <div className="m2-body-inputs-row">
                {selectedMethod.inputs.map((ing) => {
                  const mat = ITEMS[ing.itemId];
                  if (!mat) return null;
                  const owned = state.inventory[ing.itemId] ?? 0;
                  const ok = owned >= ing.qty;
                  return (
                    <div
                      key={ing.itemId}
                      className="m2-body-input-chip"
                      style={{
                        borderColor: ok ? 'var(--border-subtle)' : 'rgba(251, 113, 133, 0.38)',
                      }}
                      onMouseEnter={(e) =>
                        setHoveredItem({
                          itemId: ing.itemId,
                          anchorRect: e.currentTarget.getBoundingClientRect(),
                        })
                      }
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        <ItemGlyph icon={mat.icon} size={14} color={RARITY_META[mat.rarity].color} />
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 11.5 }}>
                          {mat.name}
                        </span>
                      </span>
                      <span
                        className="mono"
                        style={{
                          color: ok ? 'var(--emerald)' : 'var(--crimson-soft)',
                          fontWeight: 600,
                          fontSize: 11.5,
                          flexShrink: 0,
                        }}
                      >
                        {ing.qty} / {formatNumber(owned)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* TEMPERING YIELDS (2-Column Balanced Row!) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="meta-row" style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                <span>Yields ({mods.totalCycles} End Cycles)</span>
                <span>Cycle &amp; Batch Rate</span>
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="stat-box" style={{ padding: '8px 10px' }}>
                  <div className="meta-row" style={{ fontSize: 11.5 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Blood Essence / Cycle</span>
                    <strong className="mono" style={{ color: pathMeta.color }}>
                      +{formatNumber(mods.essencePerCycle)}
                    </strong>
                  </div>
                  <div className="meta-row" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                    <span>Full Batch ({mods.totalCycles}×)</span>
                    <span className="mono">
                      +{formatNumber(mods.essencePerBatch)} ({formatNumber(essPerMin)}/m)
                    </span>
                  </div>
                </div>
                <div className="stat-box" style={{ padding: '8px 10px' }}>
                  <div className="meta-row" style={{ fontSize: 11.5 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Body Refining XP / Cycle</span>
                    <strong className="mono" style={{ color: 'var(--jade)' }}>
                      +{formatNumber(mods.xpPerCycle)}
                    </strong>
                  </div>
                  <div className="meta-row" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                    <span>Full Batch ({mods.totalCycles}×)</span>
                    <span className="mono">
                      +{formatNumber(mods.xpPerBatch)} ({formatNumber(xpPerMin)}/m)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Start / Stop Action Button */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 4, marginTop: 'auto' }}>
              {isSelectedActive ? (
                <button
                  type="button"
                  className="btn btn-crimson"
                  style={{ minWidth: 210 }}
                  onClick={() => onStartBodyTraining(selectedMethod.id)}
                >
                  <Square size={14} /> Stop Tempering
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-jade"
                  style={{ minWidth: 210 }}
                  disabled={!canStart}
                  onClick={() => onStartBodyTraining(selectedMethod.id)}
                >
                  {!planeUnlocked ? (
                    <>
                      <Lock size={14} /> Ascend Realm
                    </>
                  ) : levelLocked ? (
                    <>
                      <Lock size={14} /> Requires Body Lv {selectedMethod.levelReq}
                    </>
                  ) : exhausted ? (
                    <>
                      <AlertTriangle size={14} /> Method Exhausted (0%)
                    </>
                  ) : !canAfford ? (
                    'Insufficient Materials'
                  ) : (
                    <>
                      <Play size={14} /> Begin {selectedMethod.name}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* BODY REFINING MANUAL PICKER MODAL */}
      {pickerOpen && (
        <div className="modal-backdrop" onClick={() => setPickerOpen(false)}>
          <div
            className="m2-equip-picker m2-manual-picker"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="m2-equip-picker-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookOpen size={16} color="var(--gold)" />
                <strong className="serif" style={{ fontSize: 16 }}>
                  Body Refining Manuals ({ownedManualCount}/{BODY_MANUAL_IDS.length})
                </strong>
              </div>
              <button
                type="button"
                className="m2-equip-picker-close"
                aria-label="Close Body Refining Manuals"
                onClick={() => setPickerOpen(false)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="m2-manual-picker-grid">
              {BODY_MANUAL_IDS.map((manualId) => {
                const item = ITEMS[manualId];
                const meta = item?.bodyManual;
                if (!item || !meta) return null;
                const rar = RARITY_META[item.rarity];
                const owned = isBodyManualUnlocked(state, manualId);
                const isEquipped = equippedManual?.id === manualId;
                const lvOk = bodyLevel >= meta.levelReq;
                const paired = getBodyTrainingMethod(meta.pairedMethodId);

                return (
                  <button
                    key={manualId}
                    type="button"
                    className={`m2-manual-pick-card ${isEquipped ? 'equipped' : ''} ${!owned ? 'unowned' : ''}`}
                    style={{ borderColor: isEquipped ? 'var(--emerald)' : owned ? rar.border : undefined }}
                    disabled={!owned || !lvOk}
                    onClick={() => {
                      if (!owned || !lvOk) return;
                      onEquipBodyManual(manualId);
                      setPickerOpen(false);
                    }}
                    onMouseEnter={(e) =>
                      setHoveredItem({
                        itemId: manualId,
                        anchorRect: e.currentTarget.getBoundingClientRect(),
                      })
                    }
                    onMouseLeave={() => setHoveredItem(null)}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, width: '100%' }}>
                      <div
                        className="item-icon-box"
                        style={{
                          borderColor: owned ? rar.border : 'var(--border-subtle)',
                          background: owned ? rar.bg : 'rgba(255,255,255,0.03)',
                          flexShrink: 0,
                        }}
                      >
                        {owned ? (
                          <ItemGlyph icon={item.icon} size={18} color={rar.color} />
                        ) : (
                          <Lock size={15} color="var(--text-muted)" />
                        )}
                      </div>

                      <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <strong style={{ fontSize: 12.5, color: owned ? rar.color : 'var(--text-muted)' }}>
                            T{meta.tier} • {item.name}
                          </strong>
                          {isEquipped ? (
                            <span className="badge jade" style={{ fontSize: 9.5 }}>
                              Slotted
                            </span>
                          ) : !owned ? (
                            <span className="badge" style={{ fontSize: 9.5 }}>
                              Undiscovered
                            </span>
                          ) : !lvOk ? (
                            <span className="badge crimson" style={{ fontSize: 9.5 }}>
                              Lv {meta.levelReq}
                            </span>
                          ) : (
                            <span className="badge gold" style={{ fontSize: 9.5 }}>
                              Slot
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 5 }}>
                          <span className="badge jade" style={{ fontSize: 9.5 }}>
                            +{meta.efficiencyBonusPct}% Eff
                          </span>
                          <span className="badge azure" style={{ fontSize: 9.5 }}>
                            -{meta.speedBonusPct}% Time
                          </span>
                          <span className="badge gold" style={{ fontSize: 9.5 }}>
                            +{meta.preservationBonusPct}% Pres
                          </span>
                          {meta.bonusCycles > 0 && (
                            <span className="badge violet" style={{ fontSize: 9.5 }}>
                              +{meta.bonusCycles} Cycles
                            </span>
                          )}
                        </div>

                        {paired && (
                          <div style={{ fontSize: 10.5, color: '#fde68a', marginTop: 4 }}>
                            Synergy: {paired.name} (+{BODY_MANUAL_SYNERGY_BONUS_PCT}% Eff)
                          </div>
                        )}
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.3 }}>
                          {meta.sourceHint}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <ItemHoverTooltip hovered={hoveredItem} state={state} />
    </div>
  );
};
