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
import { ITEMS, RARITY_META } from '../data/items';
import { isWorldRealmUnlocked } from '../data/realms';
import { SKILLS } from '../data/skills';
import { getActiveLoadout, getAllItemRequirements, getSkillLevel } from '../engine/modifiers';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { EquipmentSlot, ItemDef, ItemEquipSlot } from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

interface EquipmentSlotPickerModalProps {
  slot: EquipmentSlot;
  onClose: () => void;
}

const SLOT_FULL_TITLE: Record<EquipmentSlot, string> = {
  mainHand: 'Main Hand',
  offHand: 'Off-Hand',
  head: 'Head',
  chest: 'Chest',
  legs: 'Legs',
  boots: 'Boots',
  talismanPouch: 'Talisman Pouch',
  arrayPlate: 'Array Tool',
  consumable: 'Consumable',
  companion: 'Companion',
  utility1: 'Utility 1',
  utility2: 'Utility 2',
  utility3: 'Utility 3',
};

function getItemSlotType(slot: EquipmentSlot): ItemEquipSlot {
  if (slot === 'utility1' || slot === 'utility2' || slot === 'utility3') return 'utility';
  return slot;
}

export const EquipmentSlotPickerModal: React.FC<EquipmentSlotPickerModalProps> = ({
  slot,
  onClose,
}) => {
  const { state, onEquipItem, onUnequipSlot } = useGame();

  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<'bank' | 'az'>('bank');
  const [hidePlaceholders, setHidePlaceholders] = useState(true);
  const [hideLocked, setHideLocked] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [hoveredItem, setHoveredItem] = useState<HoveredDropState | null>(null);

  const activeLoadout = getActiveLoadout(state);
  const currentlyEquippedId = activeLoadout.equipped[slot];
  const itemSlotType = getItemSlotType(slot);

  const { visibleItems, hiddenCount } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allSlotItems = Object.values(ITEMS).filter((it) => it.slot === itemSlotType);

    let hidden = 0;
    const list: { item: ItemDef; ownedQty: number; locked: boolean; isEquipped: boolean }[] = [];

    for (const item of allSlotItems) {
      const ownedQty = state.inventory[item.id] ?? 0;
      const isEquipped = currentlyEquippedId === item.id;
      // Hide unowned Immortal / Divine gear until the player ascends to that World Realm
      if (
        ownedQty <= 0 &&
        !isEquipped &&
        !isWorldRealmUnlocked(state.worldRealm, item.worldRealm)
      ) {
        continue;
      }
      const allReqs = getAllItemRequirements(item);
      const locked = allReqs.some((r) => getSkillLevel(state, r.skill) < r.level);
      const isManuallyHidden = Boolean(hiddenIds[item.id]);

      if (q && !item.name.toLowerCase().includes(q)) {
        hidden++;
        continue;
      }
      if (!showHidden && isManuallyHidden) {
        hidden++;
        continue;
      }
      if (hidePlaceholders && ownedQty <= 0 && !isEquipped) {
        hidden++;
        continue;
      }
      if (hideLocked && locked) {
        hidden++;
        continue;
      }

      list.push({ item, ownedQty, locked, isEquipped });
    }

    list.sort((a, b) => {
      // Favorites always bubble to top
      const favDiff = Number(Boolean(favorites[b.item.id])) - Number(Boolean(favorites[a.item.id]));
      if (favDiff !== 0) return favDiff;
      if (sortMode === 'az') {
        return a.item.name.localeCompare(b.item.name);
      }
      // Bank mode: equipped & owned first, then by sellValue desc
      const ownedDiff = Number(b.ownedQty > 0 || b.isEquipped) - Number(a.ownedQty > 0 || a.isEquipped);
      if (ownedDiff !== 0) return ownedDiff;
      return b.item.sellValue - a.item.sellValue;
    });

    return { visibleItems: list, hiddenCount: hidden };
  }, [
    itemSlotType,
    query,
    state,
    currentlyEquippedId,
    hidePlaceholders,
    hideLocked,
    showHidden,
    favorites,
    hiddenIds,
    sortMode,
  ]);

  const handleEquip = (itemId: string) => {
    setHoveredItem(null);
    onEquipItem(
      itemId,
      slot === 'utility1' || slot === 'utility2' || slot === 'utility3' ? slot : undefined
    );
    onClose();
  };

  return (
    <div className="modal-backdrop m2-picker-backdrop" onClick={onClose}>
      <div
        className="m2-equip-picker"
        role="dialog"
        aria-label={`${SLOT_FULL_TITLE[slot]} Equipment Selector`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Centered Title Header */}
        <div className="m2-equip-picker-header">
          <h3>{SLOT_FULL_TITLE[slot]}</h3>
          <button
            type="button"
            className="m2-equip-picker-close"
            onClick={onClose}
            aria-label="Close Equipment Selector"
          >
            <X size={15} />
          </button>
        </div>

        {/* Search Bar + Bank / A-Z Sort Buttons (Matches Melvor 2 Image!) */}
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

        {/* 3-Column Equipment Cards Grid */}
        <div
          className="m2-equip-grid-wrap"
          onScroll={() => setHoveredItem(null)}
        >
          {visibleItems.length === 0 ? (
            <div className="m2-equip-empty">
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-secondary)' }}>
                No matching {SLOT_FULL_TITLE[slot].toLowerCase()} gear found.
              </p>
              <p style={{ margin: '5px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
                {slot === 'companion'
                  ? 'Assemble Spirit Puppets in Puppetry or bond Battle Companions in Beast Taming, or uncheck "Hide Placeholders" to preview all companions.'
                  : slot === 'consumable'
                    ? 'Brew Combat Elixirs in Alchemy, or uncheck "Hide Placeholders" to preview available elixirs.'
                    : 'Forge gear, inscribe talismans, defeat foes, or uncheck "Hide Placeholders" to preview all gear for this slot.'}
              </p>
            </div>
          ) : (
            <div className="m2-equip-grid">
              {visibleItems.map(({ item, ownedQty, locked, isEquipped }) => {
                const rar = RARITY_META[item.rarity];
                const canEquip = ownedQty > 0 && !locked && !isEquipped;
                const isFav = Boolean(favorites[item.id]);
                const isHid = Boolean(hiddenIds[item.id]);

                return (
                  <div
                    key={item.id}
                    className={`m2-equip-card ${isEquipped ? 'equipped' : ''} ${ownedQty <= 0 && !isEquipped ? 'placeholder' : ''} ${locked ? 'locked' : ''}`}
                    style={{
                      borderColor: isEquipped ? '#34d399' : ownedQty > 0 ? rar.border : undefined,
                    }}
                    onClick={() => {
                      if (canEquip) handleEquip(item.id);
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
                      {isEquipped ? (
                        <span className="badge jade" style={{ fontSize: 9.5, padding: '1px 5px', alignSelf: 'flex-start' }}>
                          Equipped
                        </span>
                      ) : locked && getAllItemRequirements(item).length > 0 ? (
                        <span style={{ fontSize: 10, color: '#f87171', display: 'inline-flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
                          <Lock size={10} />
                          {getAllItemRequirements(item)
                            .map((r) => `${SKILLS[r.skill].name} Lv ${r.level}`)
                            .join(' • ')}
                        </span>
                      ) : (
                        <div className="m2-equip-card-stats">
                          {item.arrayToolType === 'consumable_plate' ? '1-Cast Plate • ' : ''}
                          {item.arrayToolType === 'slotted_tool' && item.formationSlots
                            ? `${item.formationSlots} Slot${item.formationSlots === 1 ? '' : 's'} • `
                            : ''}
                          {item.stats?.formationPreservationPct
                            ? `+${item.stats.formationPreservationPct}% Form. Pres • `
                            : ''}
                          {item.stats?.qiBarrier ? `+${item.stats.qiBarrier} Barrier ` : ''}
                          {item.stats?.puppetBonusDamage ? `+${item.stats.puppetBonusDamage} Comp ` : ''}
                          {item.stats?.attack ? `+${item.stats.attack} Atk ` : ''}
                          {item.stats?.strength ? `+${item.stats.strength} Mgt ` : ''}
                          {item.stats?.defense ? `+${item.stats.defense} Armor ` : ''}
                          {item.stats?.damageReduction ? `+${item.stats.damageReduction}% DR ` : ''}
                          {item.stats?.qiPool ? `+${item.stats.qiPool} Qi ` : ''}
                          {item.stats?.qiMightPct ? `+${item.stats.qiMightPct}% Qi Mgt ` : ''}
                          {item.stats?.combatLootBonusPct ? `+${item.stats.combatLootBonusPct}% Loot` : ''}
                        </div>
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
              })}
            </div>
          )}
        </div>

        {/* Bottom Wide Crimson Unequip Button (Matches Melvor 2 Image!) */}
        <div className="m2-equip-picker-footer">
          <button
            type="button"
            className="m2-equip-unequip-btn"
            disabled={!currentlyEquippedId}
            onClick={() => {
              onUnequipSlot(slot);
              onClose();
            }}
          >
            Unequip
          </button>
        </div>
      </div>

      <ItemHoverTooltip hovered={hoveredItem} state={state} />
    </div>
  );
};
