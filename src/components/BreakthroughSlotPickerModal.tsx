import React, { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Package,
  Search,
  Star,
  X,
} from 'lucide-react';
import {
  BREAKTHROUGH_SLOTS,
  BREAKTHROUGH_TYPE_META,
  getAllBreakthroughPrepItems,
  isBreakthroughItemValidForStage,
} from '../data/breakthrough';
import { ITEMS, RARITY_META } from '../data/items';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import {
  BreakthroughLoadout,
  BreakthroughSlotId,
  ItemDef,
  RealmStageDef,
} from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

interface BreakthroughSlotPickerModalProps {
  slotIndex: number;
  currentStage: RealmStageDef;
  effectiveSlots: BreakthroughLoadout;
  onSelect: (itemId: string | null) => void;
  onClose: () => void;
}

function summarizePrepEffect(item: ItemDef): string {
  const p = item.breakthroughPrep;
  if (!p) return '';
  const parts: string[] = [];
  if (p.guaranteesMinor) parts.push('100% Minor');
  if (p.majorBonusPct) parts.push(`+${p.majorBonusPct}% Major`);
  if (p.successBonusPct) parts.push(`+${p.successBonusPct}% Odds`);
  if (p.pillRelicMultiplierPct) parts.push(`+${p.pillRelicMultiplierPct}% Pill/Relic`);
  if (p.failureReserveSavePct) parts.push(`Save ${p.failureReserveSavePct}%`);
  if (p.failureInsightBonus) parts.push(`+${p.failureInsightBonus}% Insight`);
  if (p.rerollOnFail) parts.push('Reroll');
  return parts.join(' • ');
}

export const BreakthroughSlotPickerModal: React.FC<BreakthroughSlotPickerModalProps> = ({
  slotIndex,
  currentStage,
  effectiveSlots,
  onSelect,
  onClose,
}) => {
  const { state } = useGame();

  const [activeTab, setActiveTab] = useState<'all' | BreakthroughSlotId>('all');
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<'bank' | 'az'>('bank');
  const [hidePlaceholders, setHidePlaceholders] = useState(true);
  const [hideLocked, setHideLocked] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [hoveredItem, setHoveredItem] = useState<HoveredDropState | null>(null);

  const currentlyEquippedId = effectiveSlots[slotIndex] ?? null;

  // Count owned items per material tab for crisp badge counts
  const ownedCountsByType = useMemo(() => {
    const all = getAllBreakthroughPrepItems();
    const counts: Record<string, number> = { all: 0 };
    for (const s of BREAKTHROUGH_SLOTS) counts[s.id] = 0;
    for (const it of all) {
      if ((state.inventory[it.id] ?? 0) > 0 && it.breakthroughPrep) {
        counts.all++;
        counts[it.breakthroughPrep.slot] = (counts[it.breakthroughPrep.slot] ?? 0) + 1;
      }
    }
    return counts;
  }, [state.inventory]);

  const { visibleItems, hiddenCount } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allItems = getAllBreakthroughPrepItems();

    let hidden = 0;
    const list: {
      item: ItemDef;
      ownedQty: number;
      locked: boolean;
      lockReason: string | null;
      isEquippedHere: boolean;
      otherSlotIdx: number;
    }[] = [];

    for (const item of allItems) {
      const prep = item.breakthroughPrep!;
      const ownedQty = state.inventory[item.id] ?? 0;
      const isEquippedHere = currentlyEquippedId === item.id;

      // Hide unowned Immortal / Divine items until player ascends to that World Realm
      if (
        ownedQty <= 0 &&
        !isEquippedHere &&
        !isWorldRealmUnlocked(state.worldRealm, item.worldRealm)
      ) {
        continue;
      }

      if (activeTab !== 'all' && prep.slot !== activeTab) {
        continue;
      }

      const validForStage = isBreakthroughItemValidForStage(item, currentStage);
      const locked = !validForStage;
      const lockReason =
        !validForStage && prep.requiredWorldRealm
          ? `${WORLD_REALMS[prep.requiredWorldRealm].name} Only`
          : null;
      const isManuallyHidden = Boolean(hiddenIds[item.id]);

      if (q && !item.name.toLowerCase().includes(q)) {
        hidden++;
        continue;
      }
      if (!showHidden && isManuallyHidden) {
        hidden++;
        continue;
      }
      if (hidePlaceholders && ownedQty <= 0 && !isEquippedHere) {
        hidden++;
        continue;
      }
      if (hideLocked && locked) {
        hidden++;
        continue;
      }

      const otherSlotIdx = effectiveSlots.findIndex(
        (sid, i) =>
          i !== slotIndex &&
          sid !== null &&
          ITEMS[sid]?.breakthroughPrep?.slot === prep.slot
      );

      list.push({
        item,
        ownedQty,
        locked,
        lockReason,
        isEquippedHere,
        otherSlotIdx,
      });
    }

    list.sort((a, b) => {
      const favDiff =
        Number(Boolean(favorites[b.item.id])) - Number(Boolean(favorites[a.item.id]));
      if (favDiff !== 0) return favDiff;
      if (sortMode === 'az') {
        return a.item.name.localeCompare(b.item.name);
      }
      const ownedDiff =
        Number(b.ownedQty > 0 || b.isEquippedHere) -
        Number(a.ownedQty > 0 || a.isEquippedHere);
      if (ownedDiff !== 0) return ownedDiff;
      return b.item.sellValue - a.item.sellValue;
    });

    return { visibleItems: list, hiddenCount: hidden };
  }, [
    activeTab,
    query,
    state.inventory,
    state.worldRealm,
    currentlyEquippedId,
    currentStage,
    effectiveSlots,
    slotIndex,
    hidePlaceholders,
    hideLocked,
    showHidden,
    favorites,
    hiddenIds,
    sortMode,
  ]);

  const handlePick = (itemId: string) => {
    setHoveredItem(null);
    onSelect(itemId);
    onClose();
  };

  return (
    <div className="modal-backdrop m2-picker-backdrop" onClick={onClose}>
      <div
        className="m2-equip-picker"
        role="dialog"
        aria-label={`Breakthrough Slot ${slotIndex + 1} Selector`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Centered Title Header */}
        <div className="m2-equip-picker-header">
          <h3>Breakthrough Slot #{slotIndex + 1}</h3>
          <button
            type="button"
            className="m2-equip-picker-close"
            onClick={onClose}
            aria-label="Close Breakthrough Slot Selector"
          >
            <X size={15} />
          </button>
        </div>

        {/* Material Category Tabs: All + Each of the 8 Breakthrough Material Types */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 4,
            padding: '8px 12px 6px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'rgba(9, 13, 20, 0.55)',
          }}
        >
          <button
            type="button"
            className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            style={{ fontSize: 11, padding: '4px 9px' }}
            onClick={() => setActiveTab('all')}
          >
            All{ownedCountsByType.all > 0 ? ` (${ownedCountsByType.all})` : ''}
          </button>
          {BREAKTHROUGH_SLOTS.map((meta) => {
            const isActive = activeTab === meta.id;
            const cnt = ownedCountsByType[meta.id] ?? 0;
            return (
              <button
                key={meta.id}
                type="button"
                className={`tab-btn ${isActive ? 'active' : ''}`}
                style={{
                  fontSize: 11,
                  padding: '4px 8px',
                  borderColor: isActive ? meta.accentColor : undefined,
                  color: isActive ? meta.accentColor : undefined,
                }}
                onClick={() => setActiveTab(meta.id)}
                data-tooltip={`${meta.label} (${meta.sourceSkill})`}
                data-tooltip-sub={meta.effectSummary}
              >
                {meta.shortLabel}
                {cnt > 0 ? ` (${cnt})` : ''}
              </button>
            );
          })}
        </div>

        {/* Search Bar + Ring / A-Z Sort Buttons */}
        <div className="m2-equip-picker-toolbar">
          <div className="m2-equip-search-wrap">
            <input
              type="text"
              className="m2-equip-search"
              placeholder="Search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Search size={14} className="m2-equip-search-icon" />
          </div>

          <button
            type="button"
            className={`m2-equip-sort-btn ${sortMode === 'bank' ? 'active' : ''}`}
            onClick={() => setSortMode('bank')}
            data-tooltip="Sort by Spatial Ring"
            data-tooltip-sub="Orders by ownership & tier"
          >
            Ring
          </button>
          <button
            type="button"
            className={`m2-equip-sort-btn ${sortMode === 'az' ? 'active' : ''}`}
            onClick={() => setSortMode('az')}
            data-tooltip="Sort Alphabetically (A-Z)"
          >
            A-Z
          </button>
        </div>

        {/* Filter Checkboxes Strip */}
        <div className="m2-equip-filters">
          <div className="m2-equip-filter-pills">
            <label className="m2-equip-filter-chk">
              <span>Hide Placeholders</span>
              <input
                type="checkbox"
                checked={hidePlaceholders}
                onChange={(e) => setHidePlaceholders(e.target.checked)}
              />
            </label>
            <label className="m2-equip-filter-chk">
              <span>Hide Locked</span>
              <input
                type="checkbox"
                checked={hideLocked}
                onChange={(e) => setHideLocked(e.target.checked)}
              />
            </label>
            <label className="m2-equip-filter-chk">
              <span>Show Hidden</span>
              <input
                type="checkbox"
                checked={showHidden}
                onChange={(e) => setShowHidden(e.target.checked)}
              />
            </label>
          </div>
          <div className="m2-equip-filter-count">
            {hiddenCount} item{hiddenCount === 1 ? '' : 's'} hidden by filter settings
          </div>
        </div>

        {/* 3-Column Breakthrough Material Cards Grid */}
        <div
          className="m2-equip-grid-wrap"
          onScroll={() => setHoveredItem(null)}
        >
          {visibleItems.length === 0 ? (
            <div className="m2-equip-empty">
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-secondary)' }}>
                No matching{' '}
                {activeTab === 'all'
                  ? 'breakthrough materials'
                  : BREAKTHROUGH_TYPE_META[activeTab].label.toLowerCase()}{' '}
                found.
              </p>
              <p style={{ margin: '5px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
                {activeTab === 'all'
                  ? 'Craft breakthrough materials across Alchemy, Spirit Cooking, Forging, Inscription, Array Engraving, Puppetry, Divination, or uncheck "Hide Placeholders" to preview them.'
                  : activeTab === 'treasure'
                    ? 'Ultra-rare Heavenly Treasures drop rarely from Combat bosses and Spirit Fishing. Uncheck "Hide Placeholders" to preview.'
                    : `Craft or attune ${BREAKTHROUGH_TYPE_META[activeTab].label}s via ${BREAKTHROUGH_TYPE_META[activeTab].sourceSkill}, or uncheck "Hide Placeholders" to preview.`}
              </p>
            </div>
          ) : (
            <div className="m2-equip-grid">
              {visibleItems.map(
                ({ item, ownedQty, locked, lockReason, isEquippedHere, otherSlotIdx }) => {
                  const rar = RARITY_META[item.rarity];
                  const typeMeta = BREAKTHROUGH_TYPE_META[item.breakthroughPrep!.slot];
                  const canEquip = ownedQty > 0 && !locked && !isEquippedHere;
                  const isFav = Boolean(favorites[item.id]);
                  const isHid = Boolean(hiddenIds[item.id]);

                  return (
                    <div
                      key={item.id}
                      className={`m2-equip-card ${isEquippedHere ? 'equipped' : ''} ${ownedQty <= 0 && !isEquippedHere ? 'placeholder' : ''} ${locked ? 'locked' : ''}`}
                      style={{
                        borderColor: isEquippedHere
                          ? '#34d399'
                          : ownedQty > 0
                            ? rar.border
                            : undefined,
                      }}
                      onClick={() => {
                        if (canEquip) handlePick(item.id);
                      }}
                      onMouseEnter={(e) => {
                        setHoveredItem({
                          itemId: item.id,
                          anchorRect: e.currentTarget.getBoundingClientRect(),
                        });
                      }}
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      <div className="m2-equip-card-icon-col">
                        <div
                          className="m2-equip-card-icon"
                          style={{ borderColor: rar.border, background: rar.bg }}
                        >
                          <ItemGlyph icon={item.icon} size={22} color={rar.color} />
                        </div>
                        <span className="m2-equip-card-qty mono">
                          <Package size={10} color="#f5c85c" /> {formatNumber(ownedQty)}
                        </span>
                      </div>

                      <div className="m2-equip-card-info">
                        <div className="m2-equip-card-name" style={{ color: rar.color }}>
                          {item.name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: 9,
                              fontWeight: 700,
                              color: typeMeta.accentColor,
                              padding: '0 4px',
                              borderRadius: 3,
                              background: 'rgba(0,0,0,0.35)',
                            }}
                          >
                            {typeMeta.shortLabel}
                          </span>
                          {isEquippedHere ? (
                            <span
                              className="badge jade"
                              style={{ fontSize: 9, padding: '0px 4px' }}
                            >
                              Slotted
                            </span>
                          ) : otherSlotIdx >= 0 ? (
                            <span style={{ fontSize: 9.5, color: 'var(--gold)' }}>
                              Slot #{otherSlotIdx + 1}
                            </span>
                          ) : null}
                        </div>

                        {locked && lockReason ? (
                          <span
                            style={{
                              fontSize: 9.5,
                              color: '#f87171',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                            }}
                          >
                            <Lock size={9} /> {lockReason}
                          </span>
                        ) : (
                          <div className="m2-equip-card-stats">{summarizePrepEffect(item)}</div>
                        )}
                      </div>

                      <div
                        className="m2-equip-card-tools"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className={`m2-equip-mini-btn ${isFav ? 'fav' : ''}`}
                          data-tooltip={isFav ? 'Remove Favorite' : 'Favorite'}
                          aria-label={isFav ? 'Remove Favorite' : 'Favorite'}
                          onClick={() =>
                            setFavorites((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                        >
                          <Star size={12} fill={isFav ? '#f5c85c' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className="m2-equip-mini-btn"
                          data-tooltip={isHid ? 'Unhide Item' : 'Hide Item'}
                          aria-label={isHid ? 'Unhide Item' : 'Hide Item'}
                          onClick={() =>
                            setHiddenIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                        >
                          {isHid ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>

        {/* Bottom Wide Crimson Unequip Button */}
        <div className="m2-equip-picker-footer">
          <button
            type="button"
            className="m2-equip-unequip-btn"
            disabled={!currentlyEquippedId}
            onClick={() => {
              onSelect(null);
              onClose();
            }}
          >
            Unequip
          </button>
        </div>

        {hoveredItem && <ItemHoverTooltip hovered={hoveredItem} state={state} />}
      </div>
    </div>
  );
};
