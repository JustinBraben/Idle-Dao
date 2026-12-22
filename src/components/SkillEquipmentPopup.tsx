import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Lock,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { SOUL_SLOTS } from '../data/soulGear';
import {
  countEquippedSkillGear,
  EquipableSkillId,
  getSkillLoadout,
  getSlotMeta,
  SKILL_LOADOUT_SLOTS,
} from '../data/skillGear';
import { SKILLS } from '../data/skills';
import { getSkillEquipmentStats } from '../engine/modifiers';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { SkillLoadoutSlot } from '../types/game';
import { getScaledViewport, getUiScale } from '../utils/uiScale';
import { EquipmentSlotPickerModal, SkillGearBonuses } from './EquipmentSlotPickerModal';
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

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedSlot) setSelectedSlot(null);
      else setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, selectedSlot]);

  // Keep the same anchor when equipping gear changes the bonus strip.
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
  const closeLoadout = () => {
    setOpen(false);
    setSelectedSlot(null);
    setHoveredEquip(null);
  };

  const handleSlotClick = (slot: SkillLoadoutSlot) => {
    if (slot === 'utility2' && utility2Locked) {
      closeLoadout();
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
        aria-expanded={isLocked ? undefined : isSelected}
        aria-haspopup={isLocked ? undefined : 'dialog'}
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
              skillTarget: { skill, slot },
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
              onClick={closeLoadout}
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

            <SkillGearBonuses stats={summary} />
          </div>
        </div>
      )}

      {open && selectedSlot && (
        <EquipmentSlotPickerModal
          key={`${skill}:${selectedSlot}`}
          skill={skill}
          slot={selectedSlot}
          title={soulSlots[selectedSlot] ?? `${skillMeta.name} ${selectedSlot === 'tool' ? 'Tool' : slotLabel(selectedSlot)}`}
          top={popupTopPx}
          onClose={() => setSelectedSlot(null)}
        />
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
            if (open) closeLoadout();
            else setOpen(true);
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
      {open && hoveredEquip && <ItemHoverTooltip hovered={hoveredEquip} state={state} />}
    </>
  );
};
