import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Lock,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { SOUL_GEAR_BY_ID, SOUL_SLOTS } from '../data/soulGear';
import {
  countEquippedSkillGear,
  EquipableSkillId,
  getSkillLoadout,
  getSlotMeta,
  SKILL_LOADOUT_SLOTS,
} from '../data/skillGear';
import { SKILLS } from '../data/skills';
import { getSkillEquipmentStats, getSkillLevel } from '../engine/modifiers';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { SkillLoadoutSlot } from '../types/game';
import { getScaledViewport, getUiScale } from '../utils/uiScale';
import { EquipmentSlotIcon, ItemGlyph, SkillIcon } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

interface SkillEquipmentPopupProps {
  skill: EquipableSkillId;
}

const DOCK_MIN_PCT = 20;
const DOCK_MAX_PCT = 84;
const DOCK_DEFAULT_PCT = 56;
const TOP_SAFE_PX = 68;
const BOTTOM_SAFE_PX = 14;

function clampDockPct(pct: number): number {
  return Math.max(DOCK_MIN_PCT, Math.min(DOCK_MAX_PCT, Math.round(pct * 10) / 10));
}

export const SkillEquipmentPopup: React.FC<SkillEquipmentPopupProps> = ({ skill }) => {
  const {
    state,
    openShop,
    onEquipSkillItem,
    onUnequipSkillGear,
    onUpdateSettings,
  } = useGame();

  const [open, setOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<SkillLoadoutSlot | null>(null);
  const [hoveredEquip, setHoveredEquip] = useState<HoveredDropState | null>(null);

  const savedDockPct =
    typeof state.settings.skillDockTopPct === 'number'
      ? clampDockPct(state.settings.skillDockTopPct)
      : DOCK_DEFAULT_PCT;
  const [dockTopPct, setDockTopPct] = useState<number>(savedDockPct);
  const [dragging, setDragging] = useState(false);
  const [viewportVersion, setViewportVersion] = useState(0);

  const railRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const popupOpeningHeight = useRef(0);
  const suppressClickRef = useRef(false);
  const [railTopPx, setRailTopPx] = useState<number | null>(null);
  const [popupTopPx, setPopupTopPx] = useState<number | null>(null);

  useEffect(() => {
    if (!dragging) {
      setDockTopPct(savedDockPct);
    }
  }, [savedDockPct, dragging]);

  useEffect(() => {
    const onResize = () => setViewportVersion((v) => v + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Reset slot picker when switching between skills
  useEffect(() => {
    setSelectedSlot(null);
    setHoveredEquip(null);
  }, [skill]);

  // Keep the same anchor while the slot picker expands and while dragging the rail.
  useLayoutEffect(() => {
    if (open && popupRef.current) {
      popupOpeningHeight.current = popupRef.current.getBoundingClientRect().height / getUiScale();
    }
  }, [open]);

  useLayoutEffect(() => {
    const { vh } = getScaledViewport();
    const scale = getUiScale();
    const railH = railRef.current
      ? railRef.current.getBoundingClientRect().height / scale
      : 112;
    const minRailCenter = TOP_SAFE_PX + railH / 2;
    const maxRailCenter = Math.max(minRailCenter, vh - BOTTOM_SAFE_PX - railH / 2);
    const desiredCenter = (dockTopPct / 100) * vh;
    const clampedCenter = Math.max(minRailCenter, Math.min(maxRailCenter, desiredCenter));
    setRailTopPx(clampedCenter - railH / 2);

    if (open && popupRef.current) {
      const expandedHeight = parseFloat(getComputedStyle(popupRef.current).maxHeight);
      const maxPopTop = vh - BOTTOM_SAFE_PX - expandedHeight;
      const desiredPopTop = clampedCenter - popupOpeningHeight.current / 2;
      setPopupTopPx(Math.max(TOP_SAFE_PX, Math.min(maxPopTop, desiredPopTop)));
    }
  }, [dockTopPct, open, viewportVersion]);

  const handleRailPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const startClientY = e.clientY;
      const startPct = dockTopPct;
      let latestPct = startPct;
      let didDrag = false;
      const prevBodyUserSelect = document.body.style.userSelect;
      const prevBodyWebkitSelect = (document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string }).webkitUserSelect ?? '';

      const onMove = (ev: PointerEvent) => {
        if (!didDrag && Math.abs(ev.clientY - startClientY) < 4) return;
        if (!didDrag) {
          didDrag = true;
          suppressClickRef.current = true;
          setHoveredEquip(null);
          setDragging(true);
          document.body.style.userSelect = 'none';
          (document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string }).webkitUserSelect = 'none';
          window.getSelection()?.removeAllRanges();
        }
        ev.preventDefault();
        const { vh } = getScaledViewport();
        const scale = getUiScale();
        const deltaUiY = (ev.clientY - startClientY) / scale;
        const deltaPct = (deltaUiY / Math.max(1, vh)) * 100;
        latestPct = clampDockPct(startPct + deltaPct);
        setDockTopPct(latestPct);
      };

      const onUp = () => {
        if (didDrag) {
          setDragging(false);
          document.body.style.userSelect = prevBodyUserSelect;
          (document.body.style as CSSStyleDeclaration & { webkitUserSelect?: string }).webkitUserSelect = prevBodyWebkitSelect;
          window.getSelection()?.removeAllRanges();
          onUpdateSettings({ skillDockTopPct: latestPct });
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 0);
        }
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [dockTopPct, onUpdateSettings]
  );

  const skillMeta = SKILLS[skill];
  const loadout = getSkillLoadout(state, skill);
  const summary = getSkillEquipmentStats(state, skill);
  const equippedCount = countEquippedSkillGear(state, skill);
  const utility2Locked = state.unlockedSkillUtilitySlots < 2;

  const soulSlots: Partial<Record<SkillLoadoutSlot, string>> = skill === 'soulCultivation' ? SOUL_SLOTS : {};
  const slotLabel = (slot: SkillLoadoutSlot) => soulSlots[slot] ?? getSlotMeta(slot).label;
  const selectedSlotMeta = selectedSlot ? getSlotMeta(selectedSlot) : null;

  // Matching equipable items from Spatial Ring for the currently selected slot
  const matchingItems = useMemo(() => {
    if (!selectedSlotMeta) return [];
    return Object.entries(state.inventory)
      .filter(([id, qty]) => {
        if (qty <= 0) return false;
        const item = ITEMS[id];
        if (!item || item.category !== 'skill_gear') return false;
        if (item.skillGearSlot !== selectedSlotMeta.itemSlotType) return false;
        if (item.skillGearSkill !== skill && item.skillGearSkill !== 'all') return false;
        return true;
      })
      .map(([id, qty]) => ({ item: ITEMS[id], qty }));
  }, [state.inventory, selectedSlotMeta, skill]);

  const handleSlotClick = (slot: SkillLoadoutSlot) => {
    if (slot === 'utility2' && utility2Locked) {
      setOpen(false);
      openShop('general');
      return;
    }
    setSelectedSlot((prev) => (prev === slot ? null : slot));
  };

  const renderSlotButton = (slot: SkillLoadoutSlot) => {
    const label = slotLabel(slot);
    const isLocked = slot === 'utility2' && utility2Locked;
    const itemId = isLocked ? null : loadout[slot];
    const item = itemId ? ITEMS[itemId] : null;
    const rar = item ? RARITY_META[item.rarity] : null;
    const isConsumable = Boolean(item?.isSkillConsumable);
    const consQty = isConsumable && itemId ? state.inventory[itemId] ?? 0 : 0;
    const isSelected = selectedSlot === slot;

    return (
      <button
        key={slot}
        type="button"
        aria-label={item ? `${label}: ${item.name}` : label}
        className={`m2-sk-slot ${isSelected ? 'selected' : ''} ${isLocked ? 'locked' : ''} ${item ? 'filled' : ''}`}
        style={
          !isLocked && rar
            ? { borderColor: rar.border, background: rar.bg }
            : undefined
        }
        data-tooltip={
          isLocked
            ? 'Utility Slot 2 (Locked)'
            : !item
              ? `${label} Slot`
              : undefined
        }
        data-tooltip-sub={
          isLocked
            ? 'Purchase Skill Utility Seal II in Sect Pavilion'
            : !item
              ? 'Empty - Click to equip'
              : undefined
        }
        data-tooltip-tone={isLocked ? 'crimson' : undefined}
        onMouseEnter={(e) => {
          if (!isLocked && item) {
            setHoveredEquip({
              itemId: item.id,
              anchorRect: e.currentTarget.getBoundingClientRect(),
            });
          }
        }}
        onMouseLeave={() => setHoveredEquip(null)}
        onClick={() => {
          setHoveredEquip(null);
          handleSlotClick(slot);
        }}
      >
        {isLocked ? (
          <Lock size={20} color="#ffffff" strokeWidth={2.3} />
        ) : item && rar ? (
          <>
            <ItemGlyph icon={item.icon} size={23} color={rar.color} />
            {isConsumable && (
              <span
                className="m2-gear-qty"
                style={{ color: consQty > 0 ? '#fde68a' : '#f87171' }}
              >
                {formatNumber(consQty)}
              </span>
            )}
          </>
        ) : (
          <EquipmentSlotIcon slot={slot} color="rgba(148, 163, 184, 0.54)" />
        )}
      </button>
    );
  };

  const activeBonusBadges: { label: string; color: string }[] = [];
  if (summary.skillSpeedBonus > 0)
    activeBonusBadges.push({ label: `-${summary.skillSpeedBonus}% Time`, color: '#38bdf8' });
  if (summary.doubleYieldBonus > 0)
    activeBonusBadges.push({ label: `+${summary.doubleYieldBonus}% Double`, color: '#34d399' });
  if (summary.preservationBonus > 0)
    activeBonusBadges.push({ label: `+${summary.preservationBonus}% Preserve`, color: '#f5c85c' });
  if (summary.xpBonusPct > 0)
    activeBonusBadges.push({ label: `+${summary.xpBonusPct}% XP`, color: '#c084fc' });
  if (summary.meditationQiBonus > 0)
    activeBonusBadges.push({ label: `+${summary.meditationQiBonus}% Essence`, color: '#2dd4bf' });
  if (summary.breakthroughBonusPct > 0)
    activeBonusBadges.push({ label: `+${summary.breakthroughBonusPct}% Breakthrough`, color: '#f59e0b' });

  const totalUnlockedSlots = utility2Locked ? 8 : 9;

  return (
    <>
      {/* Floating Pop-up Card (Clamped independently so it NEVER clips top or bottom!) */}
      {open && (
        <div
          ref={popupRef}
          className="m2-sk-popup m2-sk-popup-fixed"
          style={
            popupTopPx !== null
              ? { top: `${popupTopPx}px`, transform: 'none' }
              : { top: `${dockTopPct}%`, transform: 'translateY(-50%)' }
          }
          role="dialog"
          aria-label={`${skillMeta.name} Equipment Loadout`}
        >
          <div className="m2-sk-popup-ribbon">
            <span>Equipment Loadout</span>
            <button
              type="button"
              className="m2-sk-popup-close"
              onClick={() => setOpen(false)}
              data-tooltip="Hide Equipment Loadout"
              aria-label="Hide Equipment Loadout"
            >
              <X size={13} />
            </button>
          </div>

          <div className="m2-sk-popup-body">
            <div className="m2-sk-popup-sub">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, color: skillMeta.accentColor }}>
                <SkillIcon skill={skill} size={13} color={skillMeta.accentColor} />
                <span>{skillMeta.name}</span>
              </div>
              <span>Each Skill uses its own unique Equipment Loadout.</span>
            </div>

            {/* 9-Slot Melvor Idle 2 Silhouette Paperdoll Grid */}
            <div className="m2-sk-paperdoll">
              <div />
              {renderSlotButton('head')}
              <div />

              {renderSlotButton('tool')}
              {renderSlotButton('chest')}
              {renderSlotButton('gloves')}

              <div />
              {renderSlotButton('legs')}
              <div />

              <div />
              {renderSlotButton('boots')}
              <div />
            </div>

            <div className="m2-sk-divider" />

            {/* Bottom Row: 1 Consumable + 2 Utility Slots (1 Unlocked, 1 Locked) */}
            <div className="m2-sk-paperdoll">
              {renderSlotButton('consumable')}
              {renderSlotButton('utility1')}
              {renderSlotButton('utility2')}
            </div>

            {/* Active Skill Loadout Bonuses Strip */}
            {activeBonusBadges.length > 0 && (
              <div className="m2-sk-bonus-strip">
                {activeBonusBadges.map((b) => (
                  <span
                    key={b.label}
                    className="m2-sk-bonus-chip mono"
                    style={{ color: b.color, borderColor: `${b.color}44` }}
                  >
                    {b.label}
                  </span>
                ))}
              </div>
            )}

            {/* Inline Slot Picker when a slot is clicked */}
            {selectedSlot && selectedSlotMeta && (
              <div className="m2-sk-picker">
                <div className="meta-row" style={{ marginBottom: 5 }}>
                  <strong style={{ fontSize: 11.5, color: 'var(--gold)' }}>
                    {slotLabel(selectedSlot)}
                  </strong>
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    style={{ padding: '1px 4px' }}
                    onClick={() => setSelectedSlot(null)}
                  >
                    <X size={11} />
                  </button>
                </div>

                {/* Currently equipped in this slot */}
                {loadout[selectedSlot] && ITEMS[loadout[selectedSlot]!] && (
                  <div className="m2-sk-picker-cur">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <ItemGlyph
                        icon={ITEMS[loadout[selectedSlot]!].icon}
                        size={14}
                        color={RARITY_META[ITEMS[loadout[selectedSlot]!].rarity].color}
                      />
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: RARITY_META[ITEMS[loadout[selectedSlot]!].rarity].color,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {ITEMS[loadout[selectedSlot]!].name}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-xs btn-crimson"
                      style={{ padding: '2px 6px', fontSize: 10 }}
                      onClick={() => onUnequipSkillGear(skill, selectedSlot)}
                    >
                      Remove
                    </button>
                  </div>
                )}

                {/* Matching Spatial Ring Items */}
                <div className="m2-sk-picker-list">
                  {matchingItems.length === 0 ? (
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)', padding: '6px 2px', lineHeight: 1.35 }}>
                      No matching {slotLabel(selectedSlot).toLowerCase()} in Spatial Ring.
                      {soulSlots[selectedSlot]
                        ? ' Craft Soul Gear in Artifact Forging.'
                        : selectedSlot === 'consumable'
                          ? ' Brew Focusing Spirit Incense or Oils in Alchemy!'
                          : ' Craft Skill Attire in Artifact Forging or claim drops from Combat & Skills.'}
                    </div>
                  ) : (
                    matchingItems.map(({ item, qty }) => {
                      const rar = RARITY_META[item.rarity];
                      const isEquippedHere = loadout[selectedSlot] === item.id;
                      const soulGear = SOUL_GEAR_BY_ID[item.id];
                      const requirement = soulGear && !isWorldRealmUnlocked(state.worldRealm, item.worldRealm)
                        ? WORLD_REALMS[item.worldRealm].name
                        : soulGear && getSkillLevel(state, 'soulCultivation') < soulGear.level
                          ? `Lv ${soulGear.level}` : null;
                      return (
                        <div
                          key={item.id}
                          className="m2-sk-picker-row"
                          style={{ borderColor: rar.border }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                            <ItemGlyph icon={item.icon} size={14} color={rar.color} />
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: rar.color,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {item.name} ×{formatNumber(qty)}
                              </div>
                              <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                                {soulGear && item.description}
                                {item.stats?.skillSpeedBonus ? `-${item.stats.skillSpeedBonus}% Time ` : ''}
                                {item.stats?.doubleYieldBonus ? `+${item.stats.doubleYieldBonus}% Dbl ` : ''}
                                {item.stats?.preservationBonus ? `+${item.stats.preservationBonus}% Pres ` : ''}
                                {item.stats?.xpBonusPct ? `+${item.stats.xpBonusPct}% XP ` : ''}
                                {item.stats?.meditationQiBonus ? `+${item.stats.meditationQiBonus}% Ess ` : ''}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            className={`btn btn-xs ${isEquippedHere ? '' : 'btn-jade'}`}
                            style={{ padding: '2px 7px', fontSize: 10 }}
                            disabled={isEquippedHere || !!requirement}
                            onClick={() => onEquipSkillItem(skill, item.id, selectedSlot)}
                          >
                            {isEquippedHere ? 'On' : requirement ?? 'Equip'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Slim Right-Edge Toggle Dock Rail (Original Minimal Look - Click & Drag anywhere to move vertically!) */}
      <div
        ref={railRef}
        className={`m2-sk-dock-rail m2-sk-dock-fixed ${dragging ? 'dragging' : ''}`}
        onPointerDown={handleRailPointerDown}
        style={
          railTopPx !== null
            ? { top: `${railTopPx}px`, transform: 'none' }
            : { top: `${dockTopPct}%`, transform: 'translateY(-50%)' }
        }
      >
        <button
          type="button"
          className={`m2-sk-dock-btn ${open ? 'active' : ''}`}
          onClick={() => {
            if (suppressClickRef.current) return;
            setOpen((v) => !v);
          }}
          data-tooltip={open ? `Hide ${skillMeta.name} Equipment` : `${skillMeta.name} Equipment`}
          data-tooltip-sub={`${equippedCount}/${totalUnlockedSlots} slots equipped • Drag rail to move`}
          aria-label="Toggle Skill Equipment Loadout"
        >
          {open ? (
            <ChevronRight size={17} />
          ) : (
            <Shield size={17} color={equippedCount > 0 ? '#34d399' : '#e2e8f0'} />
          )}
          <span className="m2-sk-dock-badge mono">{equippedCount}</span>
        </button>

        <div
          className="m2-sk-dock-hint"
          data-tooltip={`${skillMeta.name} Loadout`}
          data-tooltip-sub={`${totalUnlockedSlots}/${SKILL_LOADOUT_SLOTS.length} slots unlocked • Drag to reposition`}
        >
          <Sparkles size={13} color={skillMeta.accentColor} />
        </div>
      </div>
      {hoveredEquip && <ItemHoverTooltip hovered={hoveredEquip} state={state} />}
    </>
  );
};
