import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Flame,
  Heart,
  Hexagon,
  Lock,
  Map as MapIcon,
  ScrollText,
  Skull,
  Sparkles,
  Square,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  COMBAT_AREA_CATEGORIES,
  COMBAT_ZONES,
  getMonster,
  getMonstersByZone,
  getZone,
  getZonesByCategory,
} from '../data/combat';
import { ITEMS, RARITY_META } from '../data/items';
import { QUESTS } from '../data/quests';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { formatNumber, formatSecondsDecimal } from '../engine/xp';
import { EvaluatedZoneCondition, evaluateZoneUnlock } from '../engine/zones';
import { useGame } from '../state/GameContext';
import {
  CombatAreaCategory,
  MonsterDef,
  WeaponStyle,
} from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';
import { MonsterInspectorModal } from './MonsterInspectorModal';

interface CombatAreaModalProps {
  initialZoneId?: string;
  onClose: () => void;
  onSelectMonsterToFight: (monsterId: string, zoneId: string) => void;
}

const STYLE_LABELS: Record<WeaponStyle, { label: string; color: string }> = {
  physical: { label: 'Physical', color: '#f59e0b' },
  qi: { label: 'Qi Arts', color: '#38bdf8' },
  talisman: { label: 'Invocation', color: '#fb923c' },
};

const ELEMENT_COLORS: Record<string, string> = {
  Earth: '#a3e635',
  Wind: '#2dd4bf',
  Illusion: '#c084fc',
  Venom: '#4ade80',
  'Sword Qi': '#60a5fa',
  Fire: '#fb923c',
  Blood: '#fb7185',
  Wood: '#34d399',
  Array: '#2dd4bf',
  Metal: '#cbd5e1',
  Spirit: '#e879f9',
  Jade: '#34d399',
  Thunder: '#facc15',
  Void: '#a78bfa',
  Starlight: '#38bdf8',
  'Blood-Star': '#f43f5e',
  Chaos: '#fb7185',
  'Endless Dao': '#fde68a',
  Neutral: '#94a3b8',
};

function renderCategoryIcon(category: CombatAreaCategory, size = 18, color?: string) {
  switch (category) {
    case 'combat_areas':
      return <Swords size={size} color={color ?? '#34d399'} />;
    case 'slaughter_zones':
      return <Skull size={size} color={color ?? '#fb7185'} />;
    case 'forbidden_realms':
      return <Flame size={size} color={color ?? '#c084fc'} />;
    case 'secret_trials':
      return <Crown size={size} color={color ?? '#f5c85c'} />;
  }
}

function renderConditionIcon(cond: EvaluatedZoneCondition) {
  const color = cond.met ? '#34d399' : '#f87171';
  if (cond.met) return <CheckCircle2 size={12} color={color} />;
  switch (cond.condition.type) {
    case 'quest':
      return <ScrollText size={12} color={color} />;
    case 'item_owned':
      return <MapIcon size={12} color={color} />;
    case 'skill_level':
      return <Sparkles size={12} color={color} />;
    case 'monster_kills':
      return <Skull size={12} color={color} />;
    case 'world_realm':
      return <Crown size={12} color={color} />;
  }
}

function formatDropChance(chance: number): string {
  const pct = chance * 100;
  if (pct >= 10) return `${Math.round(pct)}%`;
  if (pct >= 1) return `${pct.toFixed(1).replace(/\.0$/, '')}%`;
  return `${pct.toFixed(2)}%`;
}

function formatCompactTileQty(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}K`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

const MonsterEmblem: React.FC<{ monster: MonsterDef; accent: string }> = ({
  monster,
  accent,
}) => {
  const style = monster.enemyStyle ?? 'physical';
  const elColor = ELEMENT_COLORS[monster.element ?? 'Neutral'] ?? accent;
  return (
    <div
      className={`m2-mob-emblem ${monster.isBoss ? 'boss' : ''}`}
      style={{
        borderColor: monster.isBoss ? 'rgba(245, 200, 92, 0.55)' : `${elColor}44`,
        background: `radial-gradient(circle at 50% 35%, ${elColor}2a 0%, rgba(12, 18, 26, 0.96) 76%)`,
      }}
    >
      <svg
        viewBox="0 0 80 80"
        width="64"
        height="64"
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          opacity: 0.48,
          pointerEvents: 'none',
          display: 'block',
        }}
      >
        <polygon
          points="40,5 70,22 70,58 40,75 10,58 10,22"
          fill="none"
          stroke={monster.isBoss ? '#f5c85c' : elColor}
          strokeWidth="1.6"
        />
        <circle
          cx="40"
          cy="40"
          r="22"
          fill="none"
          stroke={elColor}
          strokeWidth="1"
          strokeDasharray="3 3"
        />
      </svg>
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          textAlign: 'center',
        }}
      >
        {monster.isBoss ? (
          <Crown size={24} color="#f5c85c" />
        ) : style === 'qi' ? (
          <Flame size={24} color={elColor} />
        ) : style === 'talisman' ? (
          <Zap size={24} color={elColor} />
        ) : (
          <Swords size={24} color={elColor} />
        )}
        <span
          className="mono"
          style={{
            fontSize: 9,
            lineHeight: 1,
            fontWeight: 700,
            color: monster.isBoss ? '#fde68a' : elColor,
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
          }}
        >
          {monster.isBoss ? 'BOSS' : (monster.element ?? 'Spirit').slice(0, 7)}
        </span>
      </div>
    </div>
  );
};

export const CombatAreaModal: React.FC<CombatAreaModalProps> = ({
  initialZoneId,
  onClose,
  onSelectMonsterToFight,
}) => {
  const { state, setActiveView } = useGame();

  const initialZone = initialZoneId ? getZone(initialZoneId) : COMBAT_ZONES[0];
  const [selectedCategory, setSelectedCategory] = useState<CombatAreaCategory>(
    initialZone?.category ?? 'combat_areas'
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    initialZone?.id ?? COMBAT_ZONES[0].id
  );
  const [hoveredDrop, setHoveredDrop] = useState<HoveredDropState | null>(null);
  const [inspectedMonsterId, setInspectedMonsterId] = useState<string | null>(null);

  const activeCombat = state.activeAction.type === 'combat' ? state.activeAction.combat : null;

  // Evaluate unlock status for every zone once per render
  const unlockMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof evaluateZoneUnlock>> = {};
    for (const z of COMBAT_ZONES) {
      map[z.id] = evaluateZoneUnlock(state, z);
    }
    return map;
  }, [state]);

  // Available quests count for top-left Quests shortcut tab
  const availableQuestsCount = useMemo(() => {
    return QUESTS.filter(
      (q) =>
        !state.completedQuestIds.includes(q.id) &&
        isWorldRealmUnlocked(state.worldRealm, q.worldRealm) &&
        (!q.prerequisiteQuestId || state.completedQuestIds.includes(q.prerequisiteQuestId))
    ).length;
  }, [state.completedQuestIds, state.worldRealm]);

  // Count unlocked zones per category
  const availableByCategory = useMemo(() => {
    const counts: Record<CombatAreaCategory, number> = {
      combat_areas: 0,
      slaughter_zones: 0,
      forbidden_realms: 0,
      secret_trials: 0,
    };
    for (const z of COMBAT_ZONES) {
      if (unlockMap[z.id]?.unlocked) counts[z.category] += 1;
    }
    return counts;
  }, [unlockMap]);

  const categoryZones = useMemo(
    () =>
      getZonesByCategory(selectedCategory).filter((z) =>
        isWorldRealmUnlocked(state.worldRealm, z.worldRealm)
      ),
    [selectedCategory, state.worldRealm]
  );

  const selectedZone =
    categoryZones.find((z) => z.id === selectedZoneId) ?? categoryZones[0] ?? COMBAT_ZONES[0];
  const selectedZoneStatus = unlockMap[selectedZone.id];
  const zoneMonsters = useMemo(
    () => getMonstersByZone(selectedZone.id),
    [selectedZone.id]
  );
  const categoryMeta =
    COMBAT_AREA_CATEGORIES.find((c) => c.id === selectedCategory) ?? COMBAT_AREA_CATEGORIES[0];

  const inspectedMonster = inspectedMonsterId ? getMonster(inspectedMonsterId) ?? null : null;

  const handleSelectCategory = (cat: CombatAreaCategory) => {
    setHoveredDrop(null);
    setSelectedCategory(cat);
    const list = getZonesByCategory(cat).filter((z) =>
      isWorldRealmUnlocked(state.worldRealm, z.worldRealm)
    );
    const firstUnlocked = list.find((z) => unlockMap[z.id]?.unlocked);
    if (firstUnlocked) {
      setSelectedZoneId(firstUnlocked.id);
    } else if (list[0]) {
      setSelectedZoneId(list[0].id);
    }
  };

  return (
    <div className="modal-backdrop m2-area-backdrop" onClick={onClose}>
      <div className="m2-area-modal" onClick={(e) => e.stopPropagation()}>
        {/* ============================================================
            TOP CATEGORY TAB BAR (Melvor Idle 2 Style!)
        ============================================================ */}
        <div className="m2-area-topbar">
          <div className="m2-area-cat-tabs">
            {/* Quests Shortcut Tab */}
            <button
              type="button"
              className="m2-area-cat-tab"
              onClick={() => {
                onClose();
                setActiveView('quests');
              }}
              data-tooltip="Realm Chronicles & Quests"
              data-tooltip-sub="Open quests to fulfill area prerequisites"
              data-tooltip-tone="gold"
            >
              <ScrollText size={18} color="#f5c85c" />
              <div className="m2-area-cat-tab-text">
                <strong>Quests</strong>
                <span>{availableQuestsCount} Available</span>
              </div>
            </button>

            {COMBAT_AREA_CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.id;
              const avail = availableByCategory[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`m2-area-cat-tab ${isActive ? 'active' : ''}`}
                  style={
                    isActive
                      ? {
                          borderColor: `${cat.accentColor}99`,
                          boxShadow: `inset 0 -2px 0 ${cat.accentColor}`,
                        }
                      : undefined
                  }
                  onClick={() => handleSelectCategory(cat.id)}
                >
                  {renderCategoryIcon(cat.id, 18, cat.accentColor)}
                  <div className="m2-area-cat-tab-text">
                    <strong>{cat.name}</strong>
                    <span>{avail} Available</span>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="m2-area-close-btn"
            onClick={onClose}
            aria-label="Close Area Selection"
            data-tooltip="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* ============================================================
            TWO-COLUMN BODY: LEFT AREA LIST + RIGHT MONSTER CARDS
        ============================================================ */}
        <div className="m2-area-body">
          {/* LEFT COLUMN */}
          <aside className="m2-area-sidebar">
            <div
              className="m2-area-cat-banner"
              style={{
                borderColor: `${categoryMeta.accentColor}66`,
                background: `linear-gradient(135deg, ${categoryMeta.accentColor}26 0%, rgba(16, 26, 37, 0.95) 100%)`,
              }}
            >
              <div className="m2-area-cat-banner-icon">
                {renderCategoryIcon(categoryMeta.id, 24, categoryMeta.accentColor)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="meta-row" style={{ alignItems: 'baseline' }}>
                  <strong style={{ fontSize: 13.5, color: '#f1f5f9' }}>{categoryMeta.name}</strong>
                  <span
                    className="mono"
                    style={{ fontSize: 11, color: categoryMeta.accentColor, fontWeight: 700 }}
                  >
                    {availableByCategory[categoryMeta.id]} Available
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3, lineHeight: 1.35 }}>
                  {categoryMeta.description}
                </div>
              </div>
            </div>

            <div className="m2-area-list">
              {categoryZones.map((zone) => {
                const status = unlockMap[zone.id];
                const isSelected = selectedZone.id === zone.id;
                const isActiveZone = activeCombat?.zoneId === zone.id;
                const hasConditions = status.conditions.length > 0;

                return (
                  <button
                    key={zone.id}
                    type="button"
                    className={`m2-area-row ${isSelected ? 'selected' : ''} ${!status.unlocked ? 'locked' : ''}`}
                    onClick={() => {
                      setHoveredDrop(null);
                      setSelectedZoneId(zone.id);
                    }}
                  >
                    <div className="m2-area-row-main">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <span className="m2-area-row-icon" style={{ borderColor: `${zone.themeColor}55` }}>
                          {!status.unlocked ? (
                            <Lock size={14} color="#f87171" />
                          ) : (
                            renderCategoryIcon(zone.category, 14, zone.themeColor)
                          )}
                        </span>
                        <div style={{ minWidth: 0, textAlign: 'left' }}>
                          <div className="m2-area-row-name">
                            {zone.name}
                            {isActiveZone && <span className="m2-area-live-dot" data-tooltip="Currently Fighting Here" data-tooltip-tone="emerald" />}
                          </div>
                          <div style={{ fontSize: 10, color: WORLD_REALMS[zone.worldRealm].color, opacity: 0.9 }}>
                            {WORLD_REALMS[zone.worldRealm].name}
                          </div>
                        </div>
                      </div>

                      <span className="m2-area-lvl-range mono">
                        <Swords size={11} /> {zone.levelRange}
                      </span>
                    </div>

                    {/* Inline Requirements Box (matches Melvor Idle 2 locked areas!) */}
                    {hasConditions && !status.unlocked && (
                      <div className="m2-area-req-box">
                        <div className="m2-area-req-title">Requirements</div>
                        {status.conditions.map((cond, idx) => (
                          <div
                            key={idx}
                            className={`m2-area-req-line ${cond.met ? 'met' : 'unmet'}`}
                          >
                            {renderConditionIcon(cond)}
                            <span>{cond.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* RIGHT COLUMN: SELECTED AREA HEADER + MONSTER CARDS */}
          <section className="m2-area-detail" onScroll={() => setHoveredDrop(null)}>
            <div className="m2-area-detail-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
                  {selectedZone.name}
                </h3>
                <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
                  <Swords size={13} color="var(--gold)" /> {selectedZone.levelRange}
                </span>
                <span
                  className="badge"
                  style={{
                    color: WORLD_REALMS[selectedZone.worldRealm].color,
                    borderColor: `${WORLD_REALMS[selectedZone.worldRealm].color}55`,
                  }}
                >
                  {WORLD_REALMS[selectedZone.worldRealm].name}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: selectedZoneStatus.unlocked ? '#34d399' : '#f87171', fontWeight: 600 }}>
                {selectedZoneStatus.unlocked ? 'Unlocked' : 'Locked Area'}
              </div>
            </div>

            {/* Area Lore + Lock Banner if Locked */}
            <div className="m2-area-subbar">
              <span>{selectedZone.description}</span>
              {!selectedZoneStatus.unlocked && (
                <div className="m2-area-lock-pills">
                  {selectedZoneStatus.conditions.map((cond, idx) => (
                    <span
                      key={idx}
                      className={`m2-area-lock-pill ${cond.met ? 'met' : 'unmet'}`}
                    >
                      {renderConditionIcon(cond)}
                      {cond.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Horizontal Monster Cards Stack */}
            <div className="m2-area-monsters">
              {zoneMonsters.map((mob) => {
                const style = mob.enemyStyle ?? 'physical';
                const styleInfo = STYLE_LABELS[style];
                const elColor = ELEMENT_COLORS[mob.element ?? 'Neutral'] ?? '#94a3b8';
                const isFighting = activeCombat?.monsterId === mob.id;
                const isBounty = state.slaughterTask?.monsterId === mob.id;
                const slainCount = state.stats.monsterKills[mob.id] ?? 0;

                return (
                  <div
                    key={mob.id}
                    className={`m2-mob-card ${isFighting ? 'fighting' : ''} ${!selectedZoneStatus.unlocked ? 'locked' : ''}`}
                  >
                    <div className="m2-mob-card-top">
                      {/* Left Monster Artwork Emblem */}
                      <MonsterEmblem monster={mob} accent={selectedZone.themeColor} />

                      {/* Center Monster Stats + Loot Tiles */}
                      <div className="m2-mob-card-center">
                        <div className="m2-mob-title-row">
                          <strong style={{ fontSize: 15, color: mob.isBoss ? '#f5c85c' : '#f1f5f9' }}>
                            {mob.name}
                          </strong>
                          <span className="m2-mob-stat-chip mono" data-tooltip="Combat Level">
                            <Swords size={12} color="#cbd5e1" /> {mob.combatLevel}
                          </span>
                          <span className="m2-mob-stat-chip mono" data-tooltip="Max Vitality">
                            <Heart size={12} color="#fb7185" /> {formatNumber(mob.maxHp)}
                          </span>
                          {mob.isBoss && <span className="badge gold">Boss</span>}
                          {isBounty && <span className="badge crimson">Slaughter Bounty</span>}
                        </div>

                        <div className="m2-mob-meta-bar">
                          <span style={{ color: styleInfo.color, fontWeight: 600 }}>
                            {styleInfo.label}
                          </span>
                          <span className="m2-mob-meta-sep">|</span>
                          <span style={{ color: elColor, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Hexagon size={10} /> {mob.element ?? 'Neutral'}
                          </span>
                          <span className="m2-mob-meta-sep">|</span>
                          <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
                            <Clock size={11} /> {formatSecondsDecimal(mob.attackIntervalMs)}
                          </span>
                          {slainCount > 0 && (
                            <>
                              <span className="m2-mob-meta-sep">|</span>
                              <span className="mono" style={{ color: 'var(--text-muted)' }}>
                                Slain {formatNumber(slainCount)}
                              </span>
                            </>
                          )}
                        </div>

                        {/* Melvor 2 4-Block Section: Special Abilities | Passives | Always drops | Chance for one of these */}
                        <div className="m2-mob-loot-grid">
                          <div className="m2-mob-mini-col">
                            <div className="m2-mob-mini-label">Special Abilities</div>
                            {mob.specialAbility ? (
                              <div
                                className="m2-mob-ability-box compact"
                                data-tooltip="Special Ability"
                                data-tooltip-sub={mob.specialAbility}
                                data-tooltip-tone="gold"
                              >
                                <span className="m2-mob-ability-count">1</span>
                              </div>
                            ) : (
                              <div className="m2-mob-none">None</div>
                            )}
                          </div>

                          <div className="m2-mob-mini-col">
                            <div className="m2-mob-mini-label">Passives</div>
                            {mob.passiveTrait ? (
                              <div
                                className="m2-mob-passive-box compact"
                                data-tooltip="Passive Trait"
                                data-tooltip-sub={mob.passiveTrait}
                                data-tooltip-tone="violet"
                              >
                                <span className="m2-mob-passive-count">1</span>
                              </div>
                            ) : (
                              <div className="m2-mob-none">None</div>
                            )}
                          </div>

                          <div className="m2-mob-mini-col">
                            <div className="m2-mob-mini-label">Always Drops</div>
                            <div
                              className="m2-loot-tile gold"
                              data-tooltip="Spirit Stones"
                              data-tooltip-sub={`${formatNumber(mob.spiritStones[0])}-${formatNumber(mob.spiritStones[1])} guaranteed per kill`}
                              data-tooltip-tone="gold"
                            >
                              <span className="m2-loot-pct">100%</span>
                              <Coins size={13} color="#f5c85c" />
                              <span className="m2-loot-qty">
                                {formatCompactTileQty(mob.spiritStones[0])}-{formatCompactTileQty(mob.spiritStones[1])}
                              </span>
                            </div>
                          </div>

                          <div className="m2-mob-mini-col" style={{ flex: 1, minWidth: 160 }}>
                            <div className="m2-mob-mini-label">Chance for One of These</div>
                            <div className="m2-loot-strip">
                              {mob.drops.map((d) => {
                                const item = ITEMS[d.itemId];
                                if (!item) return null;
                                const rar = RARITY_META[item.rarity];
                                const isMap = item.icon === 'map';
                                const qtyLabel =
                                  d.minQty === d.maxQty
                                    ? `${d.minQty}`
                                    : `${d.minQty}-${d.maxQty}`;
                                const chanceLabel = formatDropChance(d.chance);
                                return (
                                  <div
                                    key={d.itemId}
                                    className={`m2-loot-tile interactive ${isMap ? 'map-drop' : ''}`}
                                    style={{
                                      borderColor: isMap ? '#34d399' : rar.border,
                                      background: rar.bg,
                                    }}
                                    onMouseEnter={(e) => {
                                      setHoveredDrop({
                                        itemId: item.id,
                                        anchorRect: e.currentTarget.getBoundingClientRect(),
                                        dropChanceLabel: chanceLabel,
                                        dropQtyLabel: qtyLabel,
                                      });
                                    }}
                                    onMouseLeave={() => setHoveredDrop(null)}
                                  >
                                    <span className="m2-loot-pct">{chanceLabel}</span>
                                    <ItemGlyph icon={item.icon} size={13} color={rar.color} />
                                    <span className="m2-loot-qty">{qtyLabel}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Fight Button + Full Stats & Drops Page Trigger */}
                      <div className="m2-mob-card-actions">
                        <button
                          type="button"
                          className={`m2-fight-btn ${isFighting ? 'stop' : ''} ${!selectedZoneStatus.unlocked ? 'disabled' : ''}`}
                          disabled={!selectedZoneStatus.unlocked}
                          onClick={() => {
                            onSelectMonsterToFight(mob.id, selectedZone.id);
                            onClose();
                          }}
                        >
                          {!selectedZoneStatus.unlocked ? (
                            <>
                              <Lock size={14} /> Locked
                            </>
                          ) : isFighting ? (
                            <>
                              <Square size={13} /> Stop
                            </>
                          ) : (
                            'Fight'
                          )}
                        </button>

                        <button
                          type="button"
                          className="m2-expand-stats-btn"
                          onClick={() => {
                            setHoveredDrop(null);
                            setInspectedMonsterId(mob.id);
                          }}
                        >
                          <span>View all Stats &amp; Drops</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Rich Hover Pop-up for Drop Tiles (Matches Melvor 2 Image 1!) */}
      <ItemHoverTooltip hovered={hoveredDrop} state={state} />

      {/* Dedicated 3-Column Monster Stats & Drops Overlay (Matches Melvor 2 Image 2!) */}
      {inspectedMonster && (
        <MonsterInspectorModal
          monster={inspectedMonster}
          zone={selectedZone}
          zoneUnlocked={selectedZoneStatus.unlocked}
          onClose={() => setInspectedMonsterId(null)}
          onFightMonster={(monsterId, zoneId) => {
            onSelectMonsterToFight(monsterId, zoneId);
            setInspectedMonsterId(null);
            onClose();
          }}
        />
      )}
    </div>
  );
};
