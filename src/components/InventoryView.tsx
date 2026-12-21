import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Copy,
  Gem,
  Lock,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { getItemUsageInfo } from '../data/itemSources';
import { SKILLS } from '../data/skills';
import { getMaxInventorySlots, getUsedInventorySlots } from '../engine/modifiers';
import {
  addRingTab,
  compareRingItems,
  deleteRingTab,
  exportRingConfigString,
  getItemTabId,
  importRingConfigString,
  lockAllRingItems,
  MAX_RING_TABS,
  moveItemsToRingTab,
  placeholderAllRingItems,
  renameRingTab,
  setRingTabIcon,
  sortRingItems,
  toggleRingPlaceholder,
  updateRingSettings,
} from '../engine/ring';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { RingSortType } from '../types/game';
import { ItemGlyph, SkillIcon } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

const SORT_LABELS: Record<RingSortType, string> = {
  default: 'Default',
  name: 'Name (A-Z)',
  rarity: 'Rarity',
  stack_value: 'Stack Value',
  unit_value: 'Unit Value',
  quantity: 'Quantity',
  category: 'Category',
};

export const InventoryView: React.FC = () => {
  const {
    state,
    onEquipItem,
    onEquipSkillItem,
    onEquipBodyManual,
    onEquipPill,
    onConsumeQiPill,
    onSellItem,
    onSellBulkItems,
    onToggleLockItem,
    onUpdateRingState,
  } = useGame();

  const cfg = state.ringConfig;
  const [activeTabId, setActiveTabId] = useState<string>(cfg.tabs[0]?.id ?? 'tab_1');
  const [rightMode, setRightMode] = useState<'item' | 'settings'>('item');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [lastClickedId, setLastClickedId] = useState<string | null>(null);
  const [sellQty, setSellQty] = useState<number>(1);
  const [hoveredItem, setHoveredItem] = useState<HoveredDropState | null>(null);

  // Inline tab rename state
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [editingTabName, setEditingTabName] = useState<string>('');
  const [dragOverTabId, setDragOverTabId] = useState<string | null>(null);

  // Ring Settings export/import state
  const [configName, setConfigName] = useState('');
  const [exportedConfig, setExportedConfig] = useState('');
  const [importConfigText, setImportConfigText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const tabInputRef = useRef<HTMLInputElement | null>(null);

  // Keep activeTabId valid if a tab is deleted
  const effectiveTabId = cfg.tabs.some((t) => t.id === activeTabId)
    ? activeTabId
    : cfg.tabs[0]?.id ?? 'tab_1';
  const activeTab = cfg.tabs.find((t) => t.id === effectiveTabId) ?? cfg.tabs[0];

  useEffect(() => {
    if (editingTabId && tabInputRef.current) {
      tabInputRef.current.focus();
      tabInputRef.current.select();
    }
  }, [editingTabId]);

  const usedSlots = getUsedInventorySlots(state);
  const maxSlots = getMaxInventorySlots(state);

  // Build list of all present items (owned > 0 OR placeholder enabled)
  const allRingItemIds = useMemo(() => {
    const idSet = new Set<string>();
    for (const [id, qty] of Object.entries(state.inventory)) {
      if (qty > 0 && ITEMS[id]) idSet.add(id);
    }
    for (const [id, enabled] of Object.entries(cfg.placeholders)) {
      if (enabled && ITEMS[id]) idSet.add(id);
    }
    return Array.from(idSet);
  }, [state.inventory, cfg.placeholders]);

  // Total ring value & active tab value
  const { totalRingValue, activeTabValue } = useMemo(() => {
    let total = 0;
    let tabVal = 0;
    for (const id of allRingItemIds) {
      const qty = state.inventory[id] ?? 0;
      const val = qty * (ITEMS[id]?.sellValue ?? 0);
      total += val;
      if (getItemTabId(cfg, id) === effectiveTabId) {
        tabVal += val;
      }
    }
    return { totalRingValue: total, activeTabValue: tabVal };
  }, [allRingItemIds, state.inventory, cfg, effectiveTabId]);

  // Order & filter items for current view (search searches across all tabs; otherwise shows active tab)
  const displayedItemIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allRingItemIds.filter((id) => {
      const item = ITEMS[id];
      if (!item) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return getItemTabId(cfg, id) === effectiveTabId;
    });

    if (cfg.autoSort) {
      list.sort((a, b) => compareRingItems(a, b, cfg.sortType, state.inventory));
    } else if (cfg.itemOrder.length > 0) {
      const orderIndex = new Map<string, number>();
      cfg.itemOrder.forEach((id, i) => orderIndex.set(id, i));
      list.sort((a, b) => {
        const ai = orderIndex.get(a) ?? 99999;
        const bi = orderIndex.get(b) ?? 99999;
        if (ai !== bi) return ai - bi;
        return compareRingItems(a, b, cfg.sortType, state.inventory);
      });
    } else {
      list.sort((a, b) => compareRingItems(a, b, cfg.sortType, state.inventory));
    }

    return list;
  }, [allRingItemIds, search, cfg, effectiveTabId, state.inventory]);

  // Keep selection synced to existing items; default to first displayed item if nothing selected
  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => allRingItemIds.includes(id)),
    [selectedIds, allRingItemIds]
  );
  const primarySelectedId =
    validSelectedIds.length > 0
      ? validSelectedIds[validSelectedIds.length - 1]
      : displayedItemIds[0] ?? null;

  const primaryItem = primarySelectedId ? ITEMS[primarySelectedId] ?? null : null;
  const primaryQty = primarySelectedId ? state.inventory[primarySelectedId] ?? 0 : 0;

  // Reset sell slider quantity when switching primary selected item
  useEffect(() => {
    if (primaryQty > 1) {
      setSellQty(primaryQty - 1);
    } else {
      setSellQty(Math.max(1, primaryQty));
    }
  }, [primarySelectedId, primaryQty]);

  // Ctrl+A keyboard shortcut to select all items in current tab
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedIds(displayedItemIds);
        setRightMode('item');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [displayedItemIds]);

  const handleTileClick = (e: React.MouseEvent, itemId: string) => {
    setRightMode('item');
    if (e.shiftKey && lastClickedId && displayedItemIds.includes(lastClickedId)) {
      const a = displayedItemIds.indexOf(lastClickedId);
      const b = displayedItemIds.indexOf(itemId);
      const [start, end] = a < b ? [a, b] : [b, a];
      const range = displayedItemIds.slice(start, end + 1);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...range])));
    } else if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) =>
        prev.includes(itemId) ? prev.filter((x) => x !== itemId) : [...prev, itemId]
      );
      setLastClickedId(itemId);
    } else {
      setSelectedIds([itemId]);
      setLastClickedId(itemId);
    }
  };

  const handleAddTab = () => {
    if (cfg.lockedConfig || cfg.tabs.length >= MAX_RING_TABS) return;
    const nextNum = cfg.tabs.length + 1;
    onUpdateRingState((s) => addRingTab(s, `Tab ${nextNum}`), `Created Tab ${nextNum}`);
  };

  const commitTabRename = () => {
    if (editingTabId && editingTabName.trim()) {
      onUpdateRingState((s) => renameRingTab(s, editingTabId, editingTabName));
    }
    setEditingTabId(null);
  };

  const handleDeleteTab = (tabId: string) => {
    if (cfg.lockedConfig || cfg.tabs.length <= 1) return;
    onUpdateRingState((s) => deleteRingTab(s, tabId), 'Tab deleted (items moved to Tab 1)');
  };

  const handleDragStartItem = (e: React.DragEvent, itemId: string) => {
    if (cfg.lockedConfig) {
      e.preventDefault();
      return;
    }
    const moving = validSelectedIds.includes(itemId) ? validSelectedIds : [itemId];
    e.dataTransfer.setData('application/json', JSON.stringify(moving));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnTab = (e: React.DragEvent, targetTabId: string) => {
    e.preventDefault();
    setDragOverTabId(null);
    if (cfg.lockedConfig) return;
    try {
      const raw = e.dataTransfer.getData('application/json');
      const ids = JSON.parse(raw) as string[];
      if (Array.isArray(ids) && ids.length > 0) {
        onUpdateRingState(
          (s) => moveItemsToRingTab(s, ids, targetTabId),
          `Moved ${ids.length} item${ids.length === 1 ? '' : 's'} to ${
            cfg.tabs.find((t) => t.id === targetTabId)?.name ?? 'Tab'
          }`
        );
      }
    } catch {
      // ignore invalid drag payload
    }
  };

  // Resolve icon item for each tab
  const getTabDisplayIcon = (tabId: string, explicitIconId: string | null) => {
    if (explicitIconId && ITEMS[explicitIconId]) return ITEMS[explicitIconId];
    const firstInTab = allRingItemIds.find((id) => getItemTabId(cfg, id) === tabId);
    return firstInTab ? ITEMS[firstInTab] : null;
  };

  const isMultiSelect = validSelectedIds.length > 1;
  const multiSelectValue = useMemo(() => {
    let sum = 0;
    for (const id of validSelectedIds) {
      if (state.lockedItems[id]) continue;
      sum += (state.inventory[id] ?? 0) * (ITEMS[id]?.sellValue ?? 0);
    }
    return sum;
  }, [validSelectedIds, state.inventory, state.lockedItems]);

  const usageInfo = primaryItem ? getItemUsageInfo(primaryItem.id) : null;
  const primaryLocked = primarySelectedId ? Boolean(state.lockedItems[primarySelectedId]) : false;
  const primaryPlaceholder = primarySelectedId ? Boolean(cfg.placeholders[primarySelectedId]) : false;
  const isTabIcon = Boolean(primarySelectedId && activeTab?.iconItemId === primarySelectedId);

  const clampedSellQty = Math.min(Math.max(1, sellQty), Math.max(1, primaryQty));

  return (
    <div className="m2-ring-shell">
      {/* ================================================================
          LEFT COLUMN: SPATIAL RING VAULT (Melvor Idle 2 Bank Layout)
      ================================================================ */}
      <div className="m2-ring-main">
        {/* Top Stats, Sort Controls & Search Bar */}
        <div className="m2-ring-topbar">
          <div className="m2-ring-metrics">
            <div className="m2-ring-metric">
              <span className="m2-ring-metric-lbl">Ring Space</span>
              <strong className="mono">{usedSlots} / {maxSlots}</strong>
            </div>
            <div className="m2-ring-metric">
              <span className="m2-ring-metric-lbl">Ring Value</span>
              <strong className="mono" style={{ color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Gem size={12} /> {formatNumber(totalRingValue)}
              </strong>
            </div>
            <div className="m2-ring-metric">
              <span className="m2-ring-metric-lbl">Tab Value</span>
              <strong className="mono" style={{ color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Gem size={12} /> {formatNumber(activeTabValue)}
              </strong>
            </div>
          </div>

          <div className="m2-ring-sort-controls">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 600 }}>
                Sort Items:
              </span>
              <button
                type="button"
                className="btn btn-xs"
                onClick={() =>
                  onUpdateRingState(
                    (s) => sortRingItems(s, 'tab', effectiveTabId),
                    `Sorted ${activeTab?.name ?? 'Tab'}`
                  )
                }
              >
                This Tab only
              </button>
              <button
                type="button"
                className="btn btn-xs"
                onClick={() =>
                  onUpdateRingState(
                    (s) => sortRingItems(s, 'all', effectiveTabId),
                    'Sorted All Spatial Ring Tabs'
                  )
                }
              >
                All Tabs
              </button>
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
              Sorting Type: <strong style={{ color: 'var(--text-secondary)' }}>{SORT_LABELS[cfg.sortType]}</strong>{' '}
              {cfg.autoSort && (
                <span style={{ color: '#f59e0b' }}>Auto sorting is enabled.</span>
              )}
            </div>
          </div>

          <div className="m2-ring-search-box">
            <input
              type="text"
              className="m2-ring-search-input"
              placeholder="Search for item..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Search size={14} className="m2-ring-search-icon" />
          </div>
        </div>

        {/* Custom Tabs Strip + Green Add Tab Button */}
        <div className="m2-ring-tabs-row">
          <div className="m2-ring-tabs-list">
            {cfg.tabs.map((tab) => {
              const isActive = tab.id === effectiveTabId && !search.trim();
              const isEditing = editingTabId === tab.id;
              const isDragOver = dragOverTabId === tab.id;
              const iconItem = getTabDisplayIcon(tab.id, tab.iconItemId);
              const iconRar = iconItem ? RARITY_META[iconItem.rarity] : null;

              return (
                <div
                  key={tab.id}
                  className={`m2-ring-tab ${isActive ? 'active' : ''} ${isDragOver ? 'drag-over' : ''}`}
                  onClick={() => {
                    if (search) setSearch('');
                    setActiveTabId(tab.id);
                    setSelectedIds([]);
                  }}
                  onDoubleClick={() => {
                    if (cfg.lockedConfig) return;
                    setEditingTabId(tab.id);
                    setEditingTabName(tab.name);
                  }}
                  onMouseDown={(e) => {
                    // Middle mouse click deletes tab (matches Melvor 2!)
                    if (e.button === 1) {
                      e.preventDefault();
                      handleDeleteTab(tab.id);
                    }
                  }}
                  onDragOver={(e) => {
                    if (cfg.lockedConfig) return;
                    e.preventDefault();
                    setDragOverTabId(tab.id);
                  }}
                  onDragLeave={() => setDragOverTabId(null)}
                  onDrop={(e) => handleDropOnTab(e, tab.id)}
                  data-tooltip={tab.name}
                  data-tooltip-sub={
                    cfg.lockedConfig
                      ? 'Ring Configuration Locked'
                      : 'Double-click to rename, drop items to move, middle-click to delete'
                  }
                >
                  <div className="m2-ring-tab-icon">
                    {iconItem ? (
                      <ItemGlyph icon={iconItem.icon} size={18} color={iconRar?.color ?? '#cbd5e1'} />
                    ) : (
                      <Package size={16} color="var(--text-muted)" />
                    )}
                  </div>

                  {isEditing ? (
                    <input
                      ref={tabInputRef}
                      type="text"
                      className="m2-ring-tab-input"
                      maxLength={20}
                      value={editingTabName}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setEditingTabName(e.target.value)}
                      onBlur={commitTabRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitTabRename();
                        if (e.key === 'Escape') setEditingTabId(null);
                      }}
                    />
                  ) : (
                    <span className="m2-ring-tab-label">{tab.name}</span>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="m2-ring-add-tab-btn"
            disabled={cfg.lockedConfig || cfg.tabs.length >= MAX_RING_TABS}
            onClick={handleAddTab}
            data-tooltip={
              cfg.lockedConfig
                ? 'Tab Creation Locked'
                : cfg.tabs.length >= MAX_RING_TABS
                  ? `Maximum ${MAX_RING_TABS} Tabs Reached`
                  : 'Add New Spatial Ring Tab'
            }
            data-tooltip-sub={
              cfg.lockedConfig
                ? 'Unlock Ring Configuration in Ring Settings to add tabs'
                : undefined
            }
            data-tooltip-tone={cfg.lockedConfig ? 'crimson' : undefined}
            aria-label="Add New Spatial Ring Tab"
          >
            <Plus size={18} />
          </button>
        </div>

        {/* Dense Square Item Grid */}
        <div
          className="m2-ring-grid-panel"
          onScroll={() => setHoveredItem(null)}
        >
          {search.trim() && (
            <div style={{ fontSize: 11, color: 'var(--gold)', marginBottom: 8 }}>
              Searching all tabs for &ldquo;{search.trim()}&rdquo; ({displayedItemIds.length} found)
            </div>
          )}

          {displayedItemIds.length === 0 ? (
            <div className="m2-ring-empty">
              {search.trim()
                ? 'No items match your search.'
                : 'This tab is empty. Drag items onto this tab or use "Move to Tab" on any selected item.'}
            </div>
          ) : (
            <div className="m2-ring-grid">
              {displayedItemIds.map((id) => {
                const item = ITEMS[id];
                if (!item) return null;
                const qty = state.inventory[id] ?? 0;
                const rar = RARITY_META[item.rarity];
                const isSelected = validSelectedIds.includes(id) || primarySelectedId === id;
                const isLocked = Boolean(state.lockedItems[id]);
                const isPlaceholderEmpty = qty <= 0;

                return (
                  <button
                    key={id}
                    type="button"
                    draggable={!cfg.lockedConfig}
                    onDragStart={(e) => handleDragStartItem(e, id)}
                    className={`m2-ring-tile ${isSelected ? 'selected' : ''} ${isPlaceholderEmpty ? 'placeholder' : ''}`}
                    style={{
                      borderColor: isSelected ? '#34d399' : undefined,
                    }}
                    onClick={(e) => handleTileClick(e, id)}
                    onMouseEnter={(e) => {
                      setHoveredItem({
                        itemId: id,
                        anchorRect: e.currentTarget.getBoundingClientRect(),
                      });
                    }}
                    onMouseLeave={() => setHoveredItem(null)}
                  >
                    {isLocked && (
                      <span className="m2-ring-tile-lock" data-tooltip="Item Locked" data-tooltip-tone="gold">
                        <Lock size={9} />
                      </span>
                    )}
                    <div className="m2-ring-tile-icon">
                      <ItemGlyph icon={item.icon} size={26} color={rar.color} />
                    </div>
                    <span
                      className="m2-ring-tile-qty mono"
                      style={{ color: isPlaceholderEmpty ? 'var(--crimson-soft)' : '#f8fafc' }}
                    >
                      {formatNumber(qty)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Keyboard / Mouse Shortcuts Legend (Hideable via Ring Settings or Hide button) */}
        {!cfg.hideShortcutsBar && (
          <div className="m2-ring-shortcuts">
            <div>
              <strong>Ctrl + A</strong>
              <span>Select all Items in Tab</span>
            </div>
            <div>
              <strong>Shift + Left Click</strong>
              <span>Select bulk Items</span>
            </div>
            <div>
              <strong>Ctrl + Left Click</strong>
              <span>Select additional Item</span>
            </div>
            <div>
              <strong>Middle Click on Tab</strong>
              <span>Delete Tab</span>
            </div>
            <div>
              <strong>Double Click on Tab</strong>
              <span>Edit Tab Label</span>
            </div>
            <button
              type="button"
              className="btn btn-xs btn-ghost"
              style={{ marginLeft: 'auto', fontSize: 10.5, padding: '3px 8px' }}
              onClick={() =>
                onUpdateRingState((s) => updateRingSettings(s, { hideShortcutsBar: true }))
              }
            >
              Hide
            </button>
          </div>
        )}
      </div>

      {/* ================================================================
          RIGHT COLUMN: SELECTED ITEM / RING SETTINGS SIDEBAR
      ================================================================ */}
      <aside className="m2-ring-sidebar">
        <div className="m2-ring-side-tabs">
          <button
            type="button"
            className={`m2-ring-side-tab ${rightMode === 'item' ? 'active' : ''}`}
            onClick={() => setRightMode('item')}
          >
            Selected Item
          </button>
          <button
            type="button"
            className={`m2-ring-side-tab ${rightMode === 'settings' ? 'active' : ''}`}
            onClick={() => setRightMode('settings')}
          >
            Ring Settings
          </button>
        </div>

        <div className="m2-ring-side-body">
          {rightMode === 'item' ? (
            isMultiSelect ? (
              /* MULTI-SELECT BULK ACTIONS PANEL */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="m2-ring-card">
                  <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--gold)' }}>
                    {validSelectedIds.length} Items Selected
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    Unlocked sellable value:{' '}
                    <strong className="mono" style={{ color: 'var(--gold)' }}>
                      {formatNumber(multiSelectValue)} Spirit Stones
                    </strong>
                  </div>
                </div>

                {cfg.tabs.length > 1 && !cfg.lockedConfig && (
                  <div className="m2-ring-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Move Selected to Tab
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {cfg.tabs.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className="btn btn-xs"
                          onClick={() => {
                            onUpdateRingState(
                              (s) => moveItemsToRingTab(s, validSelectedIds, t.id),
                              `Moved ${validSelectedIds.length} items to ${t.name}`
                            );
                            setSelectedIds([]);
                          }}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="m2-ring-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-crimson"
                    disabled={multiSelectValue <= 0}
                    onClick={() => {
                      onSellBulkItems(validSelectedIds);
                      setSelectedIds([]);
                    }}
                  >
                    <Gem size={14} /> Sell Unlocked Selected ({formatNumber(multiSelectValue)})
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => setSelectedIds([])}
                  >
                    Clear Selection
                  </button>
                </div>
              </div>
            ) : primaryItem ? (
              /* SINGLE ITEM INSPECTOR (Matches Image 1!) */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                {/* Item Header Card */}
                <div className="m2-ring-card" style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <div
                      className="item-icon-box"
                      style={{
                        width: 50,
                        height: 50,
                        borderColor: RARITY_META[primaryItem.rarity].border,
                        background: RARITY_META[primaryItem.rarity].bg,
                      }}
                    >
                      <ItemGlyph
                        icon={primaryItem.icon}
                        size={26}
                        color={RARITY_META[primaryItem.rarity].color}
                      />
                    </div>
                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Package size={10} color="var(--gold)" /> {formatNumber(primaryQty)}
                    </span>
                  </div>

                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <strong style={{ fontSize: 13.5, color: RARITY_META[primaryItem.rarity].color }}>
                        {primaryItem.name}
                      </strong>
                      <span className="mono" style={{ fontSize: 11.5, color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                        <Gem size={11} /> {formatNumber(primaryItem.sellValue)}
                      </span>
                    </div>

                    {usageInfo && usageInfo.foundIn.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, fontSize: 10.5, color: 'var(--text-muted)' }}>
                        <ArrowDownToLine size={11} color="#4ade80" />
                        <span>Found in:</span>
                        {usageInfo.foundIn.slice(0, 4).map((t) => (
                          <span key={t.key} style={{ color: t.color, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                            {t.skill && <SkillIcon skill={t.skill} size={11} color={t.color} />}
                            {t.label}
                          </span>
                        ))}
                      </div>
                    )}

                    {usageInfo && usageInfo.usedIn.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, fontSize: 10.5, color: 'var(--text-muted)' }}>
                        <ArrowUpFromLine size={11} color="#fb923c" />
                        <span>Used in:</span>
                        {usageInfo.usedIn.slice(0, 4).map((t) => (
                          <span key={t.key} style={{ color: t.color, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                            {t.skill && <SkillIcon skill={t.skill} size={11} color={t.color} />}
                            {t.label}
                          </span>
                        ))}
                      </div>
                    )}

                    <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                      {primaryItem.description}
                    </p>
                  </div>
                </div>

                {/* Stack Value + Placeholder / Lock / Set as Tab Icon Checkboxes */}
                <div className="m2-ring-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="meta-row" style={{ fontSize: 11.5 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Stack Value:</span>
                    <strong className="mono" style={{ color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Gem size={11} /> {formatNumber(primaryQty * primaryItem.sellValue)}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <label className="m2-ring-chk-pill">
                      <input
                        type="checkbox"
                        checked={primaryPlaceholder}
                        onChange={() =>
                          onUpdateRingState((s) => toggleRingPlaceholder(s, primaryItem.id))
                        }
                      />
                      <span>Placeholder</span>
                    </label>
                    <label className="m2-ring-chk-pill">
                      <input
                        type="checkbox"
                        checked={primaryLocked}
                        onChange={() => onToggleLockItem(primaryItem.id)}
                      />
                      <span>Lock</span>
                    </label>
                    <label className="m2-ring-chk-pill">
                      <input
                        type="checkbox"
                        disabled={cfg.lockedConfig}
                        checked={isTabIcon}
                        onChange={() =>
                          onUpdateRingState((s) =>
                            setRingTabIcon(s, effectiveTabId, isTabIcon ? null : primaryItem.id)
                          )
                        }
                      />
                      <span>Set as Tab Icon</span>
                    </label>
                  </div>
                </div>

                {/* Contextual Xianxia Item Actions & Move to Tab */}
                <div className="m2-ring-card" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {primaryItem.slot && primaryQty > 0 && (
                      <button
                        type="button"
                        className="btn btn-xs btn-jade"
                        onClick={() => onEquipItem(primaryItem.id)}
                      >
                        Equip in Combat Loadout
                      </button>
                    )}
                    {primaryItem.category === 'skill_gear' &&
                      primaryItem.skillGearSkill &&
                      primaryItem.skillGearSkill !== 'all' &&
                      primaryQty > 0 && (
                        <button
                          type="button"
                          className="btn btn-xs btn-jade"
                          onClick={() =>
                            onEquipSkillItem(
                              primaryItem.skillGearSkill as Exclude<
                                typeof primaryItem.skillGearSkill,
                                'all' | undefined
                              >,
                              primaryItem.id
                            )
                          }
                        >
                          Equip on {SKILLS[primaryItem.skillGearSkill].name}
                        </button>
                      )}
                    {primaryItem.category === 'body_manual' && primaryQty > 0 && (
                      <button
                        type="button"
                        className="btn btn-xs btn-gold"
                        onClick={() => onEquipBodyManual(primaryItem.id)}
                      >
                        Slot in Body Refining
                      </button>
                    )}
                    {(primaryItem.category === 'healing_pill' || primaryItem.category === 'food') &&
                      primaryQty > 0 && (
                        <button
                          type="button"
                          className="btn btn-xs btn-jade"
                          onClick={() => onEquipPill(primaryItem.id)}
                        >
                          Set Combat Heal Slot
                        </button>
                      )}
                    {primaryItem.category === 'cultivation_pill' && primaryQty > 0 && (
                      <>
                        <button
                          type="button"
                          className="btn btn-xs btn-gold"
                          onClick={() => onConsumeQiPill(primaryItem.id, 1)}
                        >
                          <Sparkles size={11} /> Infuse +1
                        </button>
                        {primaryQty > 1 && (
                          <button
                            type="button"
                            className="btn btn-xs"
                            onClick={() => onConsumeQiPill(primaryItem.id, primaryQty)}
                          >
                            Infuse All
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {/* Move to Tab + Quick Rename/Delete Active Tab */}
                  {!cfg.lockedConfig && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {cfg.tabs.length > 1 && (
                        <div className="meta-row" style={{ gap: 6 }}>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Item Tab:</span>
                          <select
                            className="input"
                            style={{ fontSize: 11.5, padding: '3px 6px', flex: 1, minWidth: 0 }}
                            value={getItemTabId(cfg, primaryItem.id)}
                            onChange={(e) => {
                              const target = e.target.value;
                              onUpdateRingState(
                                (s) => moveItemsToRingTab(s, [primaryItem.id], target),
                                `Moved ${primaryItem.name}`
                              );
                            }}
                          >
                            {cfg.tabs.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-xs"
                          style={{ flex: 1 }}
                          onClick={() => {
                            setEditingTabId(effectiveTabId);
                            setEditingTabName(activeTab?.name ?? 'Tab');
                          }}
                        >
                          <Pencil size={11} /> Rename &ldquo;{activeTab?.name}&rdquo;
                        </button>
                        {cfg.tabs.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-xs btn-crimson"
                            onClick={() => handleDeleteTab(effectiveTabId)}
                            data-tooltip="Delete Current Tab"
                            data-tooltip-sub="Moves all items back to Tab 1"
                            data-tooltip-tone="crimson"
                            aria-label="Delete current tab"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Sell Item Card (Slider + All but 1 + All - Matches Image 1!) */}
                <div className="m2-ring-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <div className="meta-row">
                    <strong style={{ fontSize: 13, color: 'var(--emerald)' }}>Sell Item</strong>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Gem size={11} /> {formatNumber(primaryItem.sellValue)}
                    </span>
                  </div>

                  {primaryLocked ? (
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Lock size={12} color="var(--crimson-soft)" />
                      Item is locked. Uncheck &ldquo;Lock&rdquo; above to sell.
                    </div>
                  ) : primaryQty <= 0 ? (
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      Placeholder slot (0 owned).
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                        <input
                          type="range"
                          min={1}
                          max={primaryQty}
                          value={clampedSellQty}
                          onChange={(e) => setSellQty(Number(e.target.value))}
                          style={{ flex: '1 1 0', minWidth: 0, width: '100%', accentColor: '#34d399' }}
                        />
                        <input
                          type="number"
                          className="input mono"
                          min={1}
                          max={primaryQty}
                          value={clampedSellQty}
                          onChange={(e) => setSellQty(Number(e.target.value))}
                          style={{ width: 52, minWidth: 0, flexShrink: 0, fontSize: 11.5, padding: '3px 5px' }}
                        />
                        <button
                          type="button"
                          className="btn btn-xs"
                          style={{ flexShrink: 0, whiteSpace: 'nowrap', padding: '3px 6px' }}
                          disabled={primaryQty <= 1}
                          onClick={() => setSellQty(Math.max(1, primaryQty - 1))}
                        >
                          All but 1
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs"
                          style={{ flexShrink: 0, whiteSpace: 'nowrap', padding: '3px 7px' }}
                          onClick={() => setSellQty(primaryQty)}
                        >
                          All
                        </button>
                      </div>

                      <div className="meta-row" style={{ gap: 8 }}>
                        <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          Sell <strong className="mono">{formatNumber(clampedSellQty)}</strong> for{' '}
                          <strong className="mono" style={{ color: 'var(--gold)' }}>
                            {formatNumber(clampedSellQty * primaryItem.sellValue)}
                          </strong>
                        </span>
                        <button
                          type="button"
                          className="btn btn-xs btn-gold"
                          onClick={() => onSellItem(primaryItem.id, clampedSellQty)}
                        >
                          Sell Items
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="m2-ring-empty" style={{ padding: 24 }}>
                Select an item in your Spatial Ring to view details, organize tabs, or sell.
              </div>
            )
          ) : (
            /* RING SETTINGS TAB (Matches Image 2!) */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="m2-ring-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>General Options</strong>

                <div className="m2-ring-setting-row">
                  <div>
                    <div className="m2-ring-setting-title">Item Sorting Type</div>
                    <div className="m2-ring-setting-sub">Preferred sorting order for items in your Spatial Ring.</div>
                  </div>
                  <select
                    className="input"
                    style={{ fontSize: 11.5, padding: '4px 7px', width: 120 }}
                    value={cfg.sortType}
                    onChange={(e) =>
                      onUpdateRingState((s) =>
                        updateRingSettings(s, { sortType: e.target.value as RingSortType })
                      )
                    }
                  >
                    {(Object.keys(SORT_LABELS) as RingSortType[]).map((st) => (
                      <option key={st} value={st}>
                        {SORT_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="m2-ring-setting-row" style={{ cursor: 'pointer' }}>
                  <div>
                    <div className="m2-ring-setting-title">Enable Auto Sort</div>
                    <div className="m2-ring-setting-sub">Automatically sorts your Spatial Ring when items are added.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={cfg.autoSort}
                    onChange={(e) =>
                      onUpdateRingState((s) => updateRingSettings(s, { autoSort: e.target.checked }))
                    }
                  />
                </label>

                <label className="m2-ring-setting-row" style={{ cursor: 'pointer' }}>
                  <div>
                    <div className="m2-ring-setting-title">Automatic Item Placeholder</div>
                    <div className="m2-ring-setting-sub">Keep depleted items visible at 0 qty so slots stay organized.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={cfg.autoPlaceholder}
                    onChange={(e) =>
                      onUpdateRingState((s) =>
                        updateRingSettings(s, { autoPlaceholder: e.target.checked })
                      )
                    }
                  />
                </label>

                <label className="m2-ring-setting-row" style={{ cursor: 'pointer' }}>
                  <div>
                    <div className="m2-ring-setting-title">Hide Bottom Shortcuts Bar</div>
                    <div className="m2-ring-setting-sub">Hides the keyboard &amp; mouse shortcut legend at the bottom of the Spatial Ring.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(cfg.hideShortcutsBar)}
                    onChange={(e) =>
                      onUpdateRingState((s) =>
                        updateRingSettings(s, { hideShortcutsBar: e.target.checked })
                      )
                    }
                  />
                </label>

                <div className="m2-ring-setting-row">
                  <div>
                    <div className="m2-ring-setting-title">Placeholder all Items</div>
                    <div className="m2-ring-setting-sub">Enables Placeholder for every item currently in your Ring.</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() =>
                      onUpdateRingState(
                        (s) => placeholderAllRingItems(s),
                        'Placeholders enabled for all Ring items'
                      )
                    }
                  >
                    Placeholder All
                  </button>
                </div>

                <div className="m2-ring-setting-row">
                  <div>
                    <div className="m2-ring-setting-title">Lock all Items</div>
                    <div className="m2-ring-setting-sub">Protects every item in your Spatial Ring from being sold.</div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={() =>
                        onUpdateRingState((s) => lockAllRingItems(s, true), 'Locked all Ring items')
                      }
                    >
                      Lock All
                    </button>
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={() =>
                        onUpdateRingState((s) => lockAllRingItems(s, false), 'Unlocked all Ring items')
                      }
                    >
                      Unlock
                    </button>
                  </div>
                </div>
              </div>

              {/* Ring Configuration Export / Import / Lock */}
              <div className="m2-ring-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>Ring Configuration</strong>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div className="m2-ring-setting-title">Generate Ring Configuration</div>
                  <div className="m2-ring-setting-sub">
                    Export your custom tabs, labels, icons, item assignments, locks &amp; placeholders as a base64 string.
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <input
                      type="text"
                      className="input"
                      style={{ flex: 1, minWidth: 0, fontSize: 11.5, padding: '4px 7px' }}
                      placeholder="Name your config..."
                      value={configName}
                      onChange={(e) => setConfigName(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-xs btn-jade"
                      onClick={() => setExportedConfig(exportRingConfigString(state, configName))}
                    >
                      Generate
                    </button>
                  </div>
                  {exportedConfig && (
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={() => navigator.clipboard?.writeText(exportedConfig).catch(() => {})}
                    >
                      <Copy size={11} /> Copy to clipboard
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="m2-ring-setting-title">Import Ring Configuration</div>
                  <input
                    type="text"
                    className="input"
                    style={{ fontSize: 11.5, padding: '4px 7px' }}
                    placeholder="Paste base64 Ring config string here..."
                    value={importConfigText}
                    onChange={(e) => setImportConfigText(e.target.value)}
                  />
                  <div className="meta-row">
                    {importFeedback ? (
                      <span style={{ fontSize: 10.5, color: 'var(--emerald)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Check size={11} /> {importFeedback}
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      className="btn btn-xs btn-gold"
                      disabled={!importConfigText.trim()}
                      onClick={() => {
                        const res = importRingConfigString(state, importConfigText);
                        if (res.ok) {
                          onUpdateRingState(() => res.state, 'Imported Spatial Ring Configuration');
                          setImportConfigText('');
                          setImportFeedback('Imported!');
                        } else {
                          setImportFeedback('Invalid config string.');
                        }
                      }}
                    >
                      Import Config
                    </button>
                  </div>
                </div>

                <label
                  className="m2-ring-setting-row"
                  style={{ cursor: 'pointer', paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div>
                    <div className="m2-ring-setting-title">Lock Ring Configuration</div>
                    <div className="m2-ring-setting-sub">
                      Prevents accidentally adding, deleting, or renaming tabs or moving items between tabs.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={cfg.lockedConfig}
                    onChange={(e) =>
                      onUpdateRingState((s) =>
                        updateRingSettings(s, { lockedConfig: e.target.checked })
                      )
                    }
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </aside>

      {hoveredItem && <ItemHoverTooltip hovered={hoveredItem} state={state} />}
    </div>
  );
};
