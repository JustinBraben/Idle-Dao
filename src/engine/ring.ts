import { ITEMS } from '../data/items';
import {
  GameState,
  ItemRarity,
  RingConfig,
  RingSortType,
  RingTabDef,
} from '../types/game';
import { removeItemFromInventory } from './state';

export const MAX_RING_TABS = 12;

const RARITY_RANK: Record<ItemRarity, number> = {
  mortal: 1,
  spirit: 2,
  earth: 3,
  heaven: 4,
  immortal: 5,
  divine: 6,
};

const CATEGORY_ORDER: Record<string, number> = {
  equipment: 1,
  skill_gear: 2,
  body_manual: 3,
  qi_manual: 3,
  array: 4,
  puppet: 5,
  talisman: 6,
  breakthrough_pill: 7,
  cultivation_pill: 8,
  healing_pill: 9,
  food: 10,
  herb: 11,
  seed: 12,
  fish: 13,
  ore: 14,
  material: 15,
  beast_core: 16,
};

export function createDefaultRingConfig(): RingConfig {
  return {
    tabs: [{ id: 'tab_1', name: 'Tab 1', iconItemId: null }],
    itemTabs: {},
    itemOrder: [],
    placeholders: {},
    sortType: 'default',
    autoSort: true,
    autoPlaceholder: false,
    lockedConfig: false,
    hideShortcutsBar: false,
  };
}

export function getItemTabId(config: RingConfig, itemId: string): string {
  const defaultTabId = config.tabs[0]?.id ?? 'tab_1';
  const assigned = config.itemTabs[itemId];
  if (assigned && config.tabs.some((t) => t.id === assigned)) {
    return assigned;
  }
  return defaultTabId;
}

export function compareRingItems(
  aId: string,
  bId: string,
  sortType: RingSortType,
  inventory: Record<string, number>
): number {
  const a = ITEMS[aId];
  const b = ITEMS[bId];
  if (!a || !b) return aId.localeCompare(bId);
  const aQty = inventory[aId] ?? 0;
  const bQty = inventory[bId] ?? 0;

  switch (sortType) {
    case 'name':
      return a.name.localeCompare(b.name);
    case 'rarity': {
      const rDiff = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
      return rDiff !== 0 ? rDiff : b.sellValue - a.sellValue;
    }
    case 'stack_value': {
      const sDiff = bQty * b.sellValue - aQty * a.sellValue;
      return sDiff !== 0 ? sDiff : b.sellValue - a.sellValue;
    }
    case 'unit_value': {
      const uDiff = b.sellValue - a.sellValue;
      return uDiff !== 0 ? uDiff : a.name.localeCompare(b.name);
    }
    case 'quantity': {
      const qDiff = bQty - aQty;
      return qDiff !== 0 ? qDiff : a.name.localeCompare(b.name);
    }
    case 'category': {
      const cDiff = (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99);
      return cDiff !== 0 ? cDiff : a.name.localeCompare(b.name);
    }
    case 'default':
    default: {
      const cDiff = (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99);
      if (cDiff !== 0) return cDiff;
      const rDiff = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
      if (rDiff !== 0) return rDiff;
      return a.name.localeCompare(b.name);
    }
  }
}

export function addRingTab(state: GameState, name?: string): GameState {
  const cfg = state.ringConfig;
  if (cfg.lockedConfig || cfg.tabs.length >= MAX_RING_TABS) return state;
  const nextNum = cfg.tabs.length + 1;
  const id = `tab_${Date.now().toString(36)}_${nextNum}`;
  const label = (name?.trim() || `Tab ${nextNum}`).slice(0, 20);
  const newTab: RingTabDef = { id, name: label, iconItemId: null };
  return {
    ...state,
    ringConfig: {
      ...cfg,
      tabs: [...cfg.tabs, newTab],
    },
  };
}

export function renameRingTab(state: GameState, tabId: string, newName: string): GameState {
  const cfg = state.ringConfig;
  if (cfg.lockedConfig) return state;
  const clean = newName.trim().slice(0, 20);
  if (!clean) return state;
  return {
    ...state,
    ringConfig: {
      ...cfg,
      tabs: cfg.tabs.map((t) => (t.id === tabId ? { ...t, name: clean } : t)),
    },
  };
}

export function deleteRingTab(state: GameState, tabId: string): GameState {
  const cfg = state.ringConfig;
  if (cfg.lockedConfig || cfg.tabs.length <= 1) return state;
  const remaining = cfg.tabs.filter((t) => t.id !== tabId);
  if (remaining.length === cfg.tabs.length) return state;
  const fallbackId = remaining[0].id;
  const nextItemTabs: Record<string, string> = {};
  for (const [itemId, tId] of Object.entries(cfg.itemTabs)) {
    nextItemTabs[itemId] = tId === tabId ? fallbackId : tId;
  }
  return {
    ...state,
    ringConfig: {
      ...cfg,
      tabs: remaining,
      itemTabs: nextItemTabs,
    },
  };
}

export function moveItemsToRingTab(
  state: GameState,
  itemIds: string[],
  targetTabId: string
): GameState {
  const cfg = state.ringConfig;
  if (cfg.lockedConfig) return state;
  if (!cfg.tabs.some((t) => t.id === targetTabId)) return state;
  const nextItemTabs = { ...cfg.itemTabs };
  for (const id of itemIds) {
    nextItemTabs[id] = targetTabId;
  }
  return {
    ...state,
    ringConfig: {
      ...cfg,
      itemTabs: nextItemTabs,
    },
  };
}

export function setRingTabIcon(
  state: GameState,
  tabId: string,
  itemId: string | null
): GameState {
  const cfg = state.ringConfig;
  if (cfg.lockedConfig) return state;
  return {
    ...state,
    ringConfig: {
      ...cfg,
      tabs: cfg.tabs.map((t) => (t.id === tabId ? { ...t, iconItemId: itemId } : t)),
    },
  };
}

export function toggleRingPlaceholder(state: GameState, itemId: string): GameState {
  const cfg = state.ringConfig;
  const nextPh = { ...cfg.placeholders };
  if (nextPh[itemId]) {
    delete nextPh[itemId];
  } else {
    nextPh[itemId] = true;
  }
  return {
    ...state,
    ringConfig: {
      ...cfg,
      placeholders: nextPh,
    },
  };
}

export function placeholderAllRingItems(state: GameState): GameState {
  const cfg = state.ringConfig;
  const nextPh = { ...cfg.placeholders };
  for (const [id, qty] of Object.entries(state.inventory)) {
    if (qty > 0 && ITEMS[id]) {
      nextPh[id] = true;
    }
  }
  return {
    ...state,
    ringConfig: {
      ...cfg,
      placeholders: nextPh,
    },
  };
}

export function lockAllRingItems(state: GameState, lock: boolean): GameState {
  if (!lock) {
    return { ...state, lockedItems: {} };
  }
  const nextLocked = { ...state.lockedItems };
  for (const [id, qty] of Object.entries(state.inventory)) {
    if (qty > 0 && ITEMS[id]) {
      nextLocked[id] = true;
    }
  }
  return { ...state, lockedItems: nextLocked };
}

export function updateRingSettings(
  state: GameState,
  patch: Partial<
    Pick<
      RingConfig,
      'sortType' | 'autoSort' | 'autoPlaceholder' | 'lockedConfig' | 'hideShortcutsBar'
    >
  >
): GameState {
  let nextPh = state.ringConfig.placeholders;
  if (patch.autoPlaceholder) {
    nextPh = { ...nextPh };
    for (const [id, qty] of Object.entries(state.inventory)) {
      if (qty > 0 && ITEMS[id]) nextPh[id] = true;
    }
  }
  return {
    ...state,
    ringConfig: {
      ...state.ringConfig,
      ...patch,
      placeholders: nextPh,
    },
  };
}

export function sortRingItems(
  state: GameState,
  scope: 'tab' | 'all',
  activeTabId: string
): GameState {
  const cfg = state.ringConfig;
  const allVisibleIds = Array.from(
    new Set([
      ...Object.entries(state.inventory)
        .filter(([, q]) => q > 0)
        .map(([id]) => id),
      ...Object.keys(cfg.placeholders).filter((id) => cfg.placeholders[id]),
    ])
  ).filter((id) => Boolean(ITEMS[id]));

  if (scope === 'all') {
    const sorted = [...allVisibleIds].sort((a, b) =>
      compareRingItems(a, b, cfg.sortType, state.inventory)
    );
    return {
      ...state,
      ringConfig: {
        ...cfg,
        itemOrder: sorted,
      },
    };
  }

  // Sort only items belonging to activeTabId while preserving other tabs' relative order
  const inTab = allVisibleIds.filter((id) => getItemTabId(cfg, id) === activeTabId);
  const notInTab = allVisibleIds.filter((id) => getItemTabId(cfg, id) !== activeTabId);
  inTab.sort((a, b) => compareRingItems(a, b, cfg.sortType, state.inventory));
  return {
    ...state,
    ringConfig: {
      ...cfg,
      itemOrder: [...inTab, ...notInTab],
    },
  };
}

export function sellBulkRingItems(
  state: GameState,
  itemIds: string[]
): { state: GameState; soldCount: number; stonesGained: number } {
  let nextInv = state.inventory;
  let stonesGained = 0;
  let soldCount = 0;

  for (const id of itemIds) {
    if (state.lockedItems[id]) continue;
    const item = ITEMS[id];
    const qty = nextInv[id] ?? 0;
    if (!item || qty <= 0) continue;
    nextInv = removeItemFromInventory(nextInv, id, qty);
    stonesGained += item.sellValue * qty;
    soldCount++;
  }

  if (soldCount === 0) {
    return { state, soldCount: 0, stonesGained: 0 };
  }

  return {
    state: {
      ...state,
      spiritStones: state.spiritStones + stonesGained,
      inventory: nextInv,
      stats: {
        ...state.stats,
        totalSpiritStonesEarned: state.stats.totalSpiritStonesEarned + stonesGained,
      },
    },
    soldCount,
    stonesGained,
  };
}

export function exportRingConfigString(state: GameState, configName?: string): string {
  const payload = {
    name: configName?.trim() || 'Spatial Ring Config',
    ringConfig: state.ringConfig,
    lockedItems: state.lockedItems,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function importRingConfigString(
  state: GameState,
  encoded: string
): { state: GameState; ok: boolean } {
  try {
    const trimmed = encoded.trim();
    if (!trimmed) return { state, ok: false };
    let json = trimmed;
    if (!trimmed.startsWith('{')) {
      const bin = atob(trimmed);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      json = new TextDecoder().decode(bytes);
    }
    const parsed = JSON.parse(json) as {
      ringConfig?: Partial<RingConfig>;
      lockedItems?: Record<string, boolean>;
    };
    const rc = parsed.ringConfig;
    if (!rc || !Array.isArray(rc.tabs) || rc.tabs.length === 0) {
      return { state, ok: false };
    }
    const cleanTabs: RingTabDef[] = rc.tabs
      .slice(0, MAX_RING_TABS)
      .filter((t) => t && typeof t.id === 'string' && typeof t.name === 'string')
      .map((t) => ({
        id: t.id,
        name: t.name.slice(0, 20) || 'Tab',
        iconItemId: typeof t.iconItemId === 'string' && ITEMS[t.iconItemId] ? t.iconItemId : null,
      }));
    if (cleanTabs.length === 0) return { state, ok: false };

    const merged: RingConfig = {
      ...createDefaultRingConfig(),
      ...rc,
      tabs: cleanTabs,
      itemTabs: rc.itemTabs && typeof rc.itemTabs === 'object' ? { ...rc.itemTabs } : {},
      itemOrder: Array.isArray(rc.itemOrder) ? [...rc.itemOrder] : [],
      placeholders:
        rc.placeholders && typeof rc.placeholders === 'object' ? { ...rc.placeholders } : {},
      lockedConfig: true,
    };

    return {
      state: {
        ...state,
        ringConfig: merged,
        lockedItems:
          parsed.lockedItems && typeof parsed.lockedItems === 'object'
            ? { ...parsed.lockedItems }
            : state.lockedItems,
      },
      ok: true,
    };
  } catch {
    return { state, ok: false };
  }
}
