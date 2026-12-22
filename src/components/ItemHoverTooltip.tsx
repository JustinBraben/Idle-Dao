import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Award,
  Check,
  Coins,
  Hexagon,
  Map as MapIcon,
  Package,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  BODY_MANUAL_SYNERGY_BONUS_PCT,
  getBodyTrainingMethod,
} from '../data/bodyRefining';
import { FORMATION_ROLE_META, getCombatArrayAura } from '../data/combatAuras';
import { formatItemCategory, ITEMS, RARITY_META } from '../data/items';
import { getItemUsageInfo, ItemActivityTag } from '../data/itemSources';
import { QI_MEDITATION_THEME_META } from '../data/qiCultivation';
import { getPathStage, WORLD_REALMS } from '../data/realms';
import { getSkillLoadout } from '../data/skillGear';
import { SKILLS } from '../data/skills';
import {
  getAllItemRequirements,
  getArrayToolSlots,
  getCombatEquipSlot,
  getCompanionCombatScaling,
  getQiTrainingPreview,
  getSkillEquipSlot,
  getSkillLevel,
  isBodyManualUnlocked,
  isQiManualUnlocked,
} from '../engine/modifiers';
import { formatNumber, formatSecondsDecimal } from '../engine/xp';
import {
  EquipableSkillId,
  GameState,
  ItemDef,
  ItemEquipSlot,
  SkillItemSlotType,
  SkillLoadoutSlot,
} from '../types/game';
import { getScaledViewport, toUiRect } from '../utils/uiScale';
import { ItemGlyph, SkillIcon } from './Icons';

export interface HoveredDropState {
  itemId: string;
  anchorRect: DOMRect;
  dropChanceLabel?: string;
  dropQtyLabel?: string;
  skillTarget?: { skill: EquipableSkillId; slot: SkillLoadoutSlot };
}

interface ItemHoverTooltipProps {
  hovered: HoveredDropState | null;
  state: GameState;
  inline?: boolean;
}

const COMBAT_SLOT_LABEL: Record<ItemEquipSlot, string> = {
  mainHand: 'Main Hand',
  offHand: 'Off-Hand',
  head: 'Head',
  chest: 'Chest',
  legs: 'Legs',
  boots: 'Boots',
  talismanPouch: 'Talisman Pouch',
  arrayPlate: 'Array Tool',
  consumable: 'Combat Consumable',
  companion: 'Companion',
  utility: 'Utility',
};

const SKILL_SLOT_LABEL: Record<SkillItemSlotType, string> = {
  tool: 'Skill Tool',
  head: 'Head',
  chest: 'Chest',
  legs: 'Legs',
  boots: 'Boots',
  gloves: 'Gloves',
  utility: 'Utility',
  consumable: 'Skill Consumable',
};

const WEAPON_STYLE_LABEL: Record<string, string> = {
  physical: 'Physical',
  qi: 'Qi Arts',
  talisman: 'Invocation',
};

function renderActivityTagIcon(tag: ItemActivityTag) {
  if (tag.skill) {
    return <SkillIcon skill={tag.skill} size={13} color={tag.color} />;
  }
  switch (tag.specialIcon) {
    case 'combat':
      return <Swords size={13} color={tag.color} />;
    case 'quest':
      return <ScrollText size={13} color={tag.color} />;
    case 'map':
      return <MapIcon size={13} color={tag.color} />;
    case 'breakthrough':
      return <Sparkles size={13} color={tag.color} />;
    case 'equip':
      return <Shield size={13} color={tag.color} />;
    default:
      return <Sparkles size={13} color={tag.color} />;
  }
}

function stripInlineStatParenthetical(desc: string): string {
  return desc
    .replace(/\s*\(\s*[+-][^)]+\)/g, '')
    .replace(/\s+\./g, '.')
    .trim();
}

function isEquippableItem(item: ItemDef): boolean {
  return Boolean(item.slot || item.skillGearSlot);
}

function isConsumableEquipment(item: ItemDef): boolean {
  return Boolean(
    item.isInvocationAmmo ||
      item.isCombatConsumable ||
      item.isSkillConsumable ||
      item.arrayToolType === 'consumable_plate'
  );
}

function getSlotLabel(item: ItemDef): string {
  if (item.slot) return COMBAT_SLOT_LABEL[item.slot];
  if (item.skillGearSlot) {
    const skillName =
      item.skillGearSkill && item.skillGearSkill !== 'all'
        ? `${SKILLS[item.skillGearSkill].name} `
        : '';
    return `${skillName}${SKILL_SLOT_LABEL[item.skillGearSlot]}`;
  }
  return formatItemCategory(item.category);
}

export function nextComparisonLoadout(loadouts: GameState['loadouts'], current: number): number {
  const next = loadouts.findIndex((loadout, index) => index > current && loadout.unlocked);
  return next >= 0 ? next : loadouts.findIndex((loadout) => loadout.unlocked);
}

export function resolveComparedItem(
  state: GameState,
  item: ItemDef,
  compareLoadoutIndex: number,
  universalSkill?: EquipableSkillId,
  preferredSlot?: SkillLoadoutSlot
) {
  if (item.slot) {
    const loadout =
      state.loadouts[compareLoadoutIndex] ??
      state.loadouts[state.activeLoadoutIndex] ??
      state.loadouts[0];
    const targetSlot = getCombatEquipSlot(item.slot, loadout.equipped, state.unlockedUtilitySlots);
    const equippedId = loadout.equipped[targetSlot];
    return {
      slot: targetSlot,
      slotLabel: item.slot === 'utility' ? `Utility ${targetSlot.slice(-1)}` : getSlotLabel(item),
      comparedItem: equippedId ? ITEMS[equippedId] ?? null : null,
      loadoutLabel: loadout.name,
      canCycleLoadouts: state.loadouts.some((l) => l.unlocked && l !== loadout),
    };
  }

  const skill = item.skillGearSkill === 'all' ? universalSkill : item.skillGearSkill;
  if (item.skillGearSlot && skill) {
    const skLoadout = getSkillLoadout(state, skill);
    const skSlot = getSkillEquipSlot(item.skillGearSlot, skLoadout, state.unlockedSkillUtilitySlots, preferredSlot);
    const equippedId = skLoadout[skSlot];
    return {
      slot: skSlot,
      slotLabel: item.skillGearSlot === 'utility' ? `Utility ${skSlot.slice(-1)}` : SKILL_SLOT_LABEL[item.skillGearSlot],
      comparedItem: equippedId ? ITEMS[equippedId] ?? null : null,
      loadoutLabel: `${SKILLS[skill].name} Gear`,
      canCycleLoadouts: false,
    };
  }

  return { slot: null, slotLabel: getSlotLabel(item), comparedItem: null, loadoutLabel: 'Equipped', canCycleLoadouts: false };
}

interface StatCellProps {
  label: string;
  value: number;
  comparedValue: number;
  suffix?: string;
  decimals?: number;
  lowerIsBetter?: boolean;
  showDiff: boolean;
}

const StatCell: React.FC<StatCellProps> = ({
  label,
  value,
  comparedValue,
  suffix = '',
  decimals = 0,
  lowerIsBetter = false,
  showDiff,
}) => {
  const diff = Number((value - comparedValue).toFixed(decimals));
  const isBetter = lowerIsBetter ? diff < 0 : diff > 0;
  const isWorse = lowerIsBetter ? diff > 0 : diff < 0;
  const fmt = (n: number) =>
    decimals > 0 ? n.toFixed(decimals) : formatNumber(Math.round(n));

  return (
    <div className="m2-cmp-cell">
      <div className="m2-cmp-cell-label">{label}</div>
      <div className="m2-cmp-cell-val mono">
        <span style={{ color: value !== 0 ? '#f5c85c' : '#64748b' }}>
          {fmt(value)}
          {suffix}
        </span>
        {showDiff && diff !== 0 && (
          <span
            className={`m2-cmp-delta ${isBetter ? 'pos' : isWorse ? 'neg' : ''}`}
          >
            {diff > 0 ? `+${fmt(diff)}` : fmt(diff)}
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
};

export const ItemHoverTooltip: React.FC<ItemHoverTooltipProps> = ({ hovered, state, inline }) => {
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ left: number; top: number } | null>(null);
  const [shiftHeld, setShiftHeld] = useState(false);
  const [compareLoadoutIndex, setCompareLoadoutIndex] = useState(state.activeLoadoutIndex);

  // Track Shift key globally & Q to cycle unlocked combat loadouts while comparing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setShiftHeld(true);
      } else if (
        (e.key === 'q' || e.key === 'Q') &&
        e.shiftKey &&
        hovered &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        )
      ) {
        e.preventDefault();
        setCompareLoadoutIndex((prev) => nextComparisonLoadout(state.loadouts, prev));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(false);
    };
    const onPointerMove = (e: PointerEvent) => {
      setShiftHeld((prev) => (prev === e.shiftKey ? prev : e.shiftKey));
    };
    const onBlur = () => setShiftHeld(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', onBlur);
    };
  }, [hovered, state.loadouts]);

  // Reset compared loadout to active loadout whenever hovering a new item
  useEffect(() => {
    setCompareLoadoutIndex(state.activeLoadoutIndex);
  }, [hovered?.itemId, state.activeLoadoutIndex]);

  const item = hovered ? ITEMS[hovered.itemId] ?? null : null;
  const equippable = item ? isEquippableItem(item) : false;
  const showDetailedCompare = Boolean(item && equippable && shiftHeld);
  const usage = item ? getItemUsageInfo(item.id) : null;
  const maxSourceIcons = usage ? Math.max(usage.foundIn.length, usage.usedIn.length) : 0;

  const compactW = item?.qiManual || item?.bodyManual || item?.mindScripture
    ? Math.min(430, getScaledViewport().vw - 24)
    : Math.max(326, 178 + maxSourceIcons * 24);
  const expandedW = compactW + 470;

  useLayoutEffect(() => {
    if (!hovered) {
      setCoords(null);
      return;
    }
    const { vw, vh } = getScaledViewport();
    const anchor = toUiRect(hovered.anchorRect);
    const el = tooltipRef.current;
    const measured = el ? toUiRect(el.getBoundingClientRect()) : null;
    const actualH = measured ? measured.height : showDetailedCompare ? 360 : 185;
    const actualW = measured ? measured.width : showDetailedCompare ? expandedW : compactW;

    let left = anchor.left + anchor.width / 2 - actualW / 2;
    left = Math.max(12, Math.min(vw - actualW - 12, left));

    let top = anchor.bottom + 10;
    if (top + actualH > vh - 12) {
      const aboveTop = anchor.top - actualH - 10;
      if (aboveTop >= 12) {
        top = aboveTop;
      } else {
        top = Math.max(12, vh - actualH - 12);
      }
    }
    setCoords({ left, top });
  }, [hovered, showDetailedCompare, compareLoadoutIndex]);

  if (!hovered || !item || !usage) return null;

  const rar = RARITY_META[item.rarity];
  const manualUnlocked = Boolean(
    (item.bodyManual && isBodyManualUnlocked(state, item.id)) ||
      (item.qiManual && isQiManualUnlocked(state, item.id)) ||
      (item.mindScripture && state.soulForging.scriptures.includes(item.id))
  );
  const qiPreview = manualUnlocked && item.qiManual
    ? getQiTrainingPreview(state, item.qiManual.actionId)
    : null;
  const ownedQty =
    item.bodyManual || item.qiManual || item.mindScripture ? (manualUnlocked ? 1 : 0) : state.inventory[item.id] ?? 0;
  const discovered =
    manualUnlocked || ownedQty > 0 || (state.stats.itemsObtained[item.id] ?? 0) > 0;
  const allReqs = getAllItemRequirements(item);
  const cleanedDesc = stripInlineStatParenthetical(item.description);
  const scripture = item.mindScripture;
  const scriptureEffects = scripture ? [
    `+${scripture.recovery}% Meditation recovery`,
    scripture.success && `+${scripture.success}% Projection success`,
    scripture.dps && `+${scripture.dps}% Abyss DPS`,
    scripture.flatDR && `−${scripture.flatDR} Soul Damage`,
    scripture.reform && `−${scripture.reform}% re-form time`,
    scripture.reflect && `+${scripture.reflect}% Deflect damage`,
    scripture.lockReduction && `−${scripture.lockReduction}s Mind Lock cooldown`,
    scripture.failureDR && `−${scripture.failureDR}% failure damage`,
    scripture.allDR && `−${scripture.allDR}% all Soul Damage`,
  ].filter(Boolean) : [];

  const slottedToolSlots =
    item.arrayToolType === 'slotted_tool' ? getArrayToolSlots(state, item.id) : null;
  const consumablePlateAura =
    item.arrayToolType === 'consumable_plate' && item.engravedFormationId
      ? getCombatArrayAura(item.engravedFormationId)
      : null;

  // Non-equipment concise effect badges (pills, food, breakthrough items)
  const nonEquipBadges: string[] = [];
  if (!equippable) {
    if (item.healAmount) nonEquipBadges.push(`Heals +${formatNumber(item.healAmount)} Vitality`);
    if (item.qiGain) nonEquipBadges.push(`+${formatNumber(item.qiGain)} ${item.qiPath === 'soul' ? 'Soul Forging XP' : 'Essence'}`);
    if (item.breakthroughBonus) nonEquipBadges.push(`+${item.breakthroughBonus}% Breakthrough`);
  }

  // Initial safe fallback before layout measurement kicks in
  const { vw, vh } = getScaledViewport();
  const anchor = toUiRect(hovered.anchorRect);
  const estW = showDetailedCompare ? expandedW : compactW;
  const fallbackLeft = Math.max(
    12,
    Math.min(vw - estW - 12, anchor.left + anchor.width / 2 - estW / 2)
  );
  const fallbackTop =
    anchor.bottom + 240 > vh - 12
      ? Math.max(12, anchor.top - 240)
      : anchor.bottom + 10;

  const left = coords?.left ?? fallbackLeft;
  const top = coords?.top ?? fallbackTop;

  const content = (
    <div
      ref={tooltipRef}
      className="m2-tooltip-compound"
      style={{ left, top }}
      role="tooltip"
    >
      {/* LEFT CARD: Clean Melvor 2 Compact Item Summary (Image 1 & Left Side of Image 2) */}
      <div
        className="m2-item-tooltip"
        style={{
          width: compactW,
          borderColor: rar.border,
        }}
      >
        <div className="m2-tooltip-left">
          <div
            className="m2-tooltip-icon-frame"
            style={{ borderColor: rar.border, background: rar.bg }}
          >
            <ItemGlyph icon={item.icon} size={28} color={rar.color} />
          </div>
          <div className="m2-tooltip-meta-stats">
            <Package size={12} color="#f5c85c" />
            <span className="mono">{formatNumber(ownedQty)}</span>
            <Award size={12} color="#f59e0b" />
            {discovered ? (
              <Check size={13} color="#34d399" strokeWidth={3} />
            ) : (
              <X size={13} color="#ef4444" strokeWidth={3} />
            )}
          </div>
        </div>

        <div className="m2-tooltip-right">
          <div className="m2-tooltip-header">
            <div style={{ minWidth: 0 }}>
              <div className="m2-tooltip-name" style={{ color: rar.color }}>
                {item.name}
              </div>
              {(hovered.dropChanceLabel || hovered.dropQtyLabel) && (
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  {hovered.dropChanceLabel ? `Drop ${hovered.dropChanceLabel}` : ''}
                  {hovered.dropQtyLabel ? ` (×${hovered.dropQtyLabel})` : ''}
                </div>
              )}
            </div>

            <div className="m2-tooltip-price mono">
              <Coins size={13} color="#f5c85c" />
              <span>{formatNumber(item.sellValue)}</span>
            </div>
          </div>

          <div className="m2-tooltip-divider" />

          {/* Equippable Metadata Block (Matches Left Card of Image 2!) */}
          {equippable && (
            <div className="m2-tooltip-equip-meta">
              <div className="m2-tooltip-equip-cat">
                {formatItemCategory(item.category)}
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                  {' '}• {rar.label}
                </span>
              </div>
              <div className="m2-tooltip-kv">
                <span className="k">Primary Slot:</span>
                <span className="v">{getSlotLabel(item)}</span>
              </div>
              <div className="m2-tooltip-kv">
                <span className="k">Is Consumable:</span>
                <span
                  className="v"
                  style={{ color: isConsumableEquipment(item) ? '#fde68a' : '#f8fafc' }}
                >
                  {isConsumableEquipment(item) ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
          )}

          {/* Found In Row (Compact Melvor 2 Activity Icons!) */}
          <div className="m2-tooltip-source-row">
            <span className="m2-tooltip-source-label">
              <ArrowDownToLine size={13} color="#4ade80" /> Found in:
            </span>
            <div className="m2-tooltip-icon-strip">
              {usage.foundIn.length > 0 ? (
                usage.foundIn.map((tag) => (
                  <span
                    key={tag.key}
                    className="m2-tooltip-ico-pill"
                    style={{ borderColor: `${tag.color}44`, background: `${tag.color}14` }}
                  >
                    {renderActivityTagIcon(tag)}
                  </span>
                ))
              ) : (
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Special</span>
              )}
            </div>
          </div>

          {/* Used In Row (Compact Melvor 2 Activity Icons!) */}
          <div className="m2-tooltip-source-row">
            <span className="m2-tooltip-source-label">
              <ArrowUpFromLine size={13} color="#fb7185" /> Used in:
            </span>
            <div className="m2-tooltip-icon-strip">
              {usage.usedIn.length > 0 ? (
                usage.usedIn.map((tag) => (
                  <span
                    key={tag.key}
                    className="m2-tooltip-ico-pill"
                    style={{ borderColor: `${tag.color}44`, background: `${tag.color}14` }}
                  >
                    {renderActivityTagIcon(tag)}
                  </span>
                ))
              ) : (
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Sell / Collectible</span>
              )}
            </div>
          </div>

          {usage.unlocksAreas.length > 0 && (
            <div className="m2-tooltip-unlock-note">
              <MapIcon size={12} color="#34d399" />
              <span>Unlocks: {usage.unlocksAreas.join(', ')}</span>
            </div>
          )}

          {allReqs.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 1 }}>
              {allReqs.map((req) => {
                const met = getSkillLevel(state, req.skill) >= req.level;
                return (
                  <span
                    key={`${req.skill}-${req.level}`}
                    className="mono"
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: '1px 5px',
                      borderRadius: 4,
                      border: `1px solid ${met ? 'rgba(52, 211, 153, 0.35)' : 'rgba(248, 113, 113, 0.45)'}`,
                      background: met ? 'rgba(52, 211, 153, 0.08)' : 'rgba(248, 113, 113, 0.1)',
                      color: met ? '#6ee7b7' : '#fca5a5',
                    }}
                  >
                    Req: {SKILLS[req.skill].name} Lv {req.level}
                  </span>
                );
              })}
            </div>
          )}

          {nonEquipBadges.length > 0 && (
            <div className="m2-tooltip-effects">
              {nonEquipBadges.map((t) => (
                <span key={t} className="m2-tooltip-effect-pill">
                  {t}
                </span>
              ))}
            </div>
          )}

          {/* Companion / Combat Puppet Soul Forging Level Scaling */}
          {item.slot === 'companion' && (() => {
            const comp = getCompanionCombatScaling(state);
            return (
              <div className="m2-tooltip-array-box">
                <div className="m2-tooltip-array-title">
                  <span style={{ color: '#c084fc' }}>Combat Level: Lv {comp.level}</span>
                  <span style={{ color: '#e9d5ff' }}>+{comp.bonusPct}% Power</span>
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                  Determined by Soul Forging Lv {comp.level} (scales Companion Strike, Atk, Str, Def &amp; HP).
                </div>
              </div>
            );
          })()}

          {scripture && (
            <div className="m2-tooltip-array-box">
              <div className="m2-tooltip-array-title m2-manual-tooltip-title">
                <span style={{ color: scripture.accentColor }}>
                  Mind Scripture • Tier {scripture.tier} (Req Lv {scripture.levelReq})
                </span>
                <span style={{ color: manualUnlocked ? '#6ee7b7' : 'var(--text-muted)' }}>
                  {manualUnlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
              <div className="m2-tooltip-effects">
                {scriptureEffects.map(effect => (
                  <span className="m2-tooltip-effect-pill" key={effect}>{effect}</span>
                ))}
              </div>
              <div className="m2-manual-source">{scripture.sourceHint}</div>
            </div>
          )}

          {/* Body Refining Manual Stats */}
          {item.bodyManual && (
            <div className="m2-tooltip-array-box">
              <div className="m2-tooltip-array-title m2-manual-tooltip-title">
                <span>Body Manual • Tier {item.bodyManual.tier} (Req Lv {item.bodyManual.levelReq})</span>
                <span style={{ color: manualUnlocked ? '#6ee7b7' : 'var(--text-muted)' }}>
                  {manualUnlocked ? 'Unlocked' : 'One-Time Drop'}
                </span>
              </div>
              <div className="m2-tooltip-effects" style={{ marginTop: 2 }}>
                <span className="m2-tooltip-effect-pill">+{item.bodyManual.efficiencyBonusPct}% Efficiency</span>
                <span className="m2-tooltip-effect-pill">-{item.bodyManual.speedBonusPct}% Step Time</span>
                <span className="m2-tooltip-effect-pill">+{item.bodyManual.preservationBonusPct}% Preserve</span>
                {item.bodyManual.bonusCycles > 0 && (
                  <span className="m2-tooltip-effect-pill">+{item.bodyManual.bonusCycles} Bonus Cycles</span>
                )}
              </div>
              {(() => {
                const paired = getBodyTrainingMethod(item.bodyManual.pairedMethodId);
                return paired ? (
                  <div style={{ fontSize: 10, color: '#fde68a', marginTop: 3 }}>
                    Synergy: {paired.name} (+{BODY_MANUAL_SYNERGY_BONUS_PCT}% Eff)
                  </div>
                ) : null;
              })()}
              <div className="m2-manual-source">{item.bodyManual.sourceHint}</div>
            </div>
          )}

          {/* Qi Cultivation Manual Stats */}
          {item.qiManual && (
            <div className="m2-tooltip-array-box">
              <div className="m2-tooltip-array-title m2-manual-tooltip-title">
                <span style={{ color: item.qiManual.accentColor }}>
                  Qi Manual • Tier {item.qiManual.tier} (Req Lv {item.qiManual.levelReq})
                </span>
                <span style={{ color: manualUnlocked ? '#6ee7b7' : 'var(--text-muted)' }}>
                  {manualUnlocked ? 'Unlocked' : 'One-Time Unlock'}
                </span>
              </div>
              {qiPreview?.mods && (
                <>
                  <div style={{ fontSize: 11, color: item.qiManual.accentColor }}>
                    {QI_MEDITATION_THEME_META[item.qiManual.animationTheme].label}
                  </div>
                  <div className="m2-tooltip-effects">
                    <span className="m2-tooltip-effect-pill">+{formatNumber(qiPreview.qiGain)} Qi</span>
                    <span className="m2-tooltip-effect-pill">+{formatNumber(qiPreview.xpGain)} XP</span>
                    <span className="m2-tooltip-effect-pill">{formatSecondsDecimal(qiPreview.mods.intervalMs)} / cycle</span>
                  </div>
                  {item.qiManual.minPathStageIndex > 0 && (
                    <div className="m2-manual-source">
                      Requires {getPathStage('cultivation', item.qiManual.minPathStageIndex).fullTitle}
                    </div>
                  )}
                </>
              )}
              <div className="m2-manual-source">{item.qiManual.sourceHint}</div>
            </div>
          )}

          {/* Engraved Formation Slots on Slotted Array Tools & Consumable Plates */}
          {slottedToolSlots && slottedToolSlots.length > 0 && (
            <div className="m2-tooltip-array-slots">
              <div className="m2-tooltip-array-head">
                <Hexagon size={10} color="#2dd4bf" />
                Engraved Formation Slots ({slottedToolSlots.filter(Boolean).length}/
                {slottedToolSlots.length})
              </div>
              {slottedToolSlots.map((slotEntry, idx) => {
                const aura = slotEntry ? getCombatArrayAura(slotEntry.auraId) : null;
                const roleMeta = aura ? FORMATION_ROLE_META[aura.role] : null;
                return (
                  <div
                    key={idx}
                    className="m2-tooltip-array-row"
                    style={{
                      borderColor: aura ? `${aura.accentColor}44` : 'rgba(148,163,184,0.14)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                      <span className="mono" style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                        #{idx + 1}
                      </span>
                      {aura && roleMeta ? (
                        <>
                          <span
                            style={{
                              color: aura.accentColor,
                              fontWeight: 700,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {aura.name}
                          </span>
                          <span
                            style={{
                              fontSize: 8.5,
                              fontWeight: 700,
                              padding: '0 4px',
                              borderRadius: 3,
                              color: roleMeta.color,
                              background: roleMeta.bg,
                              border: `1px solid ${roleMeta.border}`,
                              flexShrink: 0,
                            }}
                          >
                            {roleMeta.label}
                          </span>
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                          Empty Slot
                        </span>
                      )}
                    </div>
                    {slotEntry && aura && (
                      <span className="mono" style={{ fontSize: 9.5, color: '#fde68a', fontWeight: 700, flexShrink: 0 }}>
                        {formatNumber(slotEntry.uses)} uses
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {consumablePlateAura && (
            <div
              className="m2-tooltip-array-row"
              style={{ borderColor: `${consumablePlateAura.accentColor}44`, padding: '4px 6px' }}
            >
              <span style={{ color: consumablePlateAura.accentColor, fontWeight: 700 }}>
                Engraved: {consumablePlateAura.name}
              </span>
              <span className="mono" style={{ fontSize: 9.5, color: '#fde68a', fontWeight: 700 }}>
                {formatNumber(ownedQty)} uses
              </span>
            </div>
          )}

          {cleanedDesc && !showDetailedCompare && (
            <div className="m2-tooltip-desc">{cleanedDesc}</div>
          )}

          {equippable && !showDetailedCompare && (
            <div className="m2-tooltip-shift-hint">
              Hold <kbd>Shift</kbd> for detailed stats &amp; comparison
            </div>
          )}
        </div>
      </div>

      {showDetailedCompare && (
        <EquipmentComparison item={item} target={resolveComparedItem(
          state, item, compareLoadoutIndex, hovered.skillTarget?.skill, hovered.skillTarget?.slot
        )} />
      )}
    </div>
  );

  if (inline || typeof document === 'undefined') return content;
  return createPortal(content, document.body);
};

export const EquipmentComparison: React.FC<{
  item: ItemDef;
  target: ReturnType<typeof resolveComparedItem>;
  onCycle?: () => void;
}> = ({ item, target, onCycle }) => {
  const { comparedItem, loadoutLabel, canCycleLoadouts, slotLabel } = target;
  const showDiff = comparedItem?.id !== item.id;
  const s = item.stats ?? {};
  const cs = comparedItem?.stats ?? {};
  const isWeapon = item.slot === 'mainHand';
  const baseInterval = isWeapon ? 2600 : 0;
  const showWeaponRow = isWeapon || s.attackIntervalMs !== undefined || cs.attackIntervalMs !== undefined;
  const showArraySection = Boolean(
    item.slot === 'arrayPlate' || comparedItem?.slot === 'arrayPlate' ||
    s.formationPreservationPct || cs.formationPreservationPct
  );
  const showSkillStats = Boolean(
    item.skillGearSlot || s.skillSpeedBonus || cs.skillSpeedBonus || s.doubleYieldBonus ||
    cs.doubleYieldBonus || s.preservationBonus || cs.preservationBonus || s.xpBonusPct ||
    cs.xpBonusPct || s.meditationQiBonus || cs.meditationQiBonus
  );

  return (
    <div className="m2-equip-compare-panel">
      <div className="m2-cmp-header">
        <span style={{ color: 'var(--text-secondary)' }}>Comparing to:</span>
        {comparedItem ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              color: RARITY_META[comparedItem.rarity].color,
              fontWeight: 700,
            }}
          >
            <ItemGlyph
              icon={comparedItem.icon}
              size={13}
              color={RARITY_META[comparedItem.rarity].color}
            />
            {comparedItem.name}
          </span>
        ) : (
          <span style={{ color: '#94a3b8', fontWeight: 700 }}>
            Empty ({slotLabel})
          </span>
        )}
        {canCycleLoadouts && onCycle ? (
          <button type="button" className="btn btn-xs" onClick={onCycle}>
            {loadoutLabel} · Cycle Loadouts (Q)
          </button>
        ) : (
          <span className="m2-cmp-loadout-note">
            {canCycleLoadouts ? `(${loadoutLabel} - Press Q to cycle)` : `(${loadoutLabel})`}
          </span>
        )}
      </div>

      <div className="m2-cmp-cols">
        {/* LEFT COLUMN: Weapon / Offense / Qi / Formations */}
        <div className="m2-cmp-col">
          {showWeaponRow && (
            <div className="m2-cmp-section">
              <div className="m2-cmp-sec-title">{isWeapon ? 'Weapon' : 'Attack Speed'}</div>
              <div className="m2-cmp-grid-2">
                <StatCell
                  label={isWeapon ? 'Attack Interval' : 'Interval Modifier'}
                  value={(s.attackIntervalMs ?? baseInterval) / 1000}
                  comparedValue={(cs.attackIntervalMs ?? baseInterval) / 1000}
                  suffix="s"
                  decimals={2}
                  lowerIsBetter
                  showDiff={showDiff}
                />
                {isWeapon && (
                  <div className="m2-cmp-cell">
                    <div className="m2-cmp-cell-label">Style</div>
                    <div className="m2-cmp-cell-val" style={{ color: '#38bdf8' }}>
                      {item.weaponStyle ? WEAPON_STYLE_LABEL[item.weaponStyle] : 'General'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="m2-cmp-section">
            <div className="m2-cmp-sec-title">Offensive Stats</div>
            <div className="m2-cmp-grid-2">
              <StatCell
                label="Attack"
                value={s.attack ?? 0}
                comparedValue={cs.attack ?? 0}
                showDiff={showDiff}
              />
              <StatCell
                label="Might"
                value={s.strength ?? 0}
                comparedValue={cs.strength ?? 0}
                showDiff={showDiff}
              />
              <StatCell
                label="Crit Chance"
                value={s.critChance ?? 0}
                comparedValue={cs.critChance ?? 0}
                suffix="%"
                showDiff={showDiff}
              />
              <StatCell
                label="Crit Damage"
                value={s.critDamagePct ?? 0}
                comparedValue={cs.critDamagePct ?? 0}
                suffix="%"
                showDiff={showDiff}
              />
            </div>
          </div>

          <div className="m2-cmp-section">
            <div className="m2-cmp-sec-title">Qi &amp; Companion</div>
            <div className="m2-cmp-grid-2">
              <StatCell
                label="Qi Might"
                value={s.qiMightPct ?? 0}
                comparedValue={cs.qiMightPct ?? 0}
                suffix="%"
                showDiff={showDiff}
              />
              <StatCell
                label="Qi Pool"
                value={s.qiPool ?? 0}
                comparedValue={cs.qiPool ?? 0}
                showDiff={showDiff}
              />
              <StatCell
                label="Qi Recovery"
                value={s.qiRegen ?? 0}
                comparedValue={cs.qiRegen ?? 0}
                suffix="/s"
                decimals={1}
                showDiff={showDiff}
              />
              <StatCell
                label="Companion Dmg"
                value={s.puppetBonusDamage ?? 0}
                comparedValue={cs.puppetBonusDamage ?? 0}
                showDiff={showDiff}
              />
            </div>
          </div>

          {showArraySection && (
            <div className="m2-cmp-section">
              <div className="m2-cmp-sec-title">Array &amp; Formations</div>
              <div className="m2-cmp-grid-2">
                <StatCell
                  label="Formation Slots"
                  value={item.formationSlots ?? 0}
                  comparedValue={comparedItem?.formationSlots ?? 0}
                  showDiff={showDiff}
                />
                <StatCell
                  label="Form. Preserve"
                  value={s.formationPreservationPct ?? 0}
                  comparedValue={cs.formationPreservationPct ?? 0}
                  suffix="%"
                  showDiff={showDiff}
                />
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Defense / Qi Barrier / Utility & Skill Bonuses */}
        <div className="m2-cmp-col">
          <div className="m2-cmp-section">
            <div className="m2-cmp-sec-title">Defense &amp; Vitality</div>
            <div className="m2-cmp-grid-2">
              <StatCell
                label="Flat Armor"
                value={s.defense ?? 0}
                comparedValue={cs.defense ?? 0}
                showDiff={showDiff}
              />
              <StatCell
                label="Base DR"
                value={s.damageReduction ?? 0}
                comparedValue={cs.damageReduction ?? 0}
                suffix="%"
                showDiff={showDiff}
              />
              <StatCell
                label="Base HP"
                value={s.maxHp ?? 0}
                comparedValue={cs.maxHp ?? 0}
                showDiff={showDiff}
              />
              <StatCell
                label="Qi Barrier"
                value={s.qiBarrier ?? 0}
                comparedValue={cs.qiBarrier ?? 0}
                showDiff={showDiff}
              />
            </div>
          </div>

          <div className="m2-cmp-section">
            <div className="m2-cmp-sec-title">Utility &amp; Cultivation</div>
            <div className="m2-cmp-grid-2">
              <StatCell
                label="Combat Loot"
                value={s.combatLootBonusPct ?? 0}
                comparedValue={cs.combatLootBonusPct ?? 0}
                suffix="%"
                showDiff={showDiff}
              />
              <StatCell
                label="Path Essence"
                value={s.meditationQiBonus ?? 0}
                comparedValue={cs.meditationQiBonus ?? 0}
                suffix="%"
                showDiff={showDiff}
              />
              {(s.breakthroughBonusPct || cs.breakthroughBonusPct) ? (
                <StatCell
                  label="Breakthrough"
                  value={s.breakthroughBonusPct ?? 0}
                  comparedValue={cs.breakthroughBonusPct ?? 0}
                  suffix="%"
                  showDiff={showDiff}
                />
              ) : null}
              {showSkillStats && (
                <>
                  <StatCell
                    label="Skill Speed"
                    value={s.skillSpeedBonus ?? 0}
                    comparedValue={cs.skillSpeedBonus ?? 0}
                    suffix="%"
                    showDiff={showDiff}
                  />
                  <StatCell
                    label="Double Yield"
                    value={s.doubleYieldBonus ?? 0}
                    comparedValue={cs.doubleYieldBonus ?? 0}
                    suffix="%"
                    showDiff={showDiff}
                  />
                  <StatCell
                    label="Preservation"
                    value={s.preservationBonus ?? 0}
                    comparedValue={cs.preservationBonus ?? 0}
                    suffix="%"
                    showDiff={showDiff}
                  />
                  <StatCell
                    label="Skill XP"
                    value={s.xpBonusPct ?? 0}
                    comparedValue={cs.xpBonusPct ?? 0}
                    suffix="%"
                    showDiff={showDiff}
                  />
                </>
              )}
            </div>
          </div>

          <div className="m2-cmp-footer-bar">
            <div className="m2-cmp-footer-row">
              <span>Realm Tier</span>
              <strong style={{ color: WORLD_REALMS[item.worldRealm].color }}>
                {WORLD_REALMS[item.worldRealm].name}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
