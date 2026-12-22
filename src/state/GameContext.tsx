import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ITEMS } from '../data/items';
import { DAO_PATHS } from '../data/realms';
import { getShopCategoryForView } from '../data/shop';
import { getPlayerCombatStats, PlayerCombatStats } from '../engine/modifiers';
import { simulateOfflineProgress } from '../engine/offline';
import { respawnFromDeath } from '../engine/death';
import {
  assignBeastToLand,
  bondAllBeasts,
  buyFarmingSeeds,
  collectBeastEnclosures,
  hasActivePassiveWork,
  harvestFarmPlots,
  plantAllEmptyPlots,
  plantFarmPlot,
  tameBattleCompanion,
  unlockBeastLand,
  unlockFarmPlot,
} from '../engine/passive';
import { sellBulkRingItems } from '../engine/ring';
import { soulCommand, SoulCommand } from '../engine/soulForging';
import { SOUL_INJURY_MESSAGE } from '../data/soulForging';
import {
  clearStoredSave,
  exportSaveString,
  importSaveString,
  loadGameFromStorage,
  saveGameToStorage,
} from '../engine/save';
import {
  assignNewSlaughterTask,
  attemptPathBreakthrough,
  attuneDivinationOmen,
  BreakthroughOutcome,
  buyShopUpgrade,
  claimQuestReward,
  consumeCultivationPill,
  createInitialState,
  eatEquippedPillManual,
  equipBodyManual,
  equipQiManual,
  equipHealingPill,
  equipItem,
  equipSkillItem,
  extendSlaughterMasterTask,
  fightSlaughterMasterTask,
  giveQuestStepItem,
  renameCharacterLoadout,
  rerollSlaughterMasterTask,
  selectActiveSpell,
  selectEngravingTool,
  sellInventoryItem,
  setBreakthroughSlotItem,
  setCombatStance,
  spendMasteryPoolOnAction,
  startCombatWithMonster,
  startBodyTraining,
  startDivination,
  startGathering,
  startPathTraining,
  startRecipe,
  stopActiveAction,
  swapOutArrayToolFormation,
  switchCharacterLoadout,
  toggleAutoBreakthrough,
  toggleAutoSwitchBodyMethod,
  toggleCombatArrayAura,
  toggleLockItem,
  togglePauseCombat,
  toggleQiBarrier,
  toggleSlaughterMasterAuto,
  unequipSkillGearSlot,
  unequipSlot,
  upgradeDivinationModifier,
} from '../engine/state';
import { tickGameState } from '../engine/tick';
import { buildToasts, mergeToasts, ToastItem, TOAST_DURATION_MS } from './toasts';
import {
  ArtisanSkillId,
  BreakthroughLoadout,
  CombatStance,
  DaoPathId,
  EquipableSkillId,
  EquipmentSlot,
  GameEvent,
  GameState,
  GatheringSkillId,
  NonCombatSkillId,
  OfflineSummary,
  PlayerSettings,
  ShopCategoryId,
  SkillLoadoutSlot,
  ViewId,
  WorldRealmId,
} from '../types/game';

interface GameContextValue {
  state: GameState;
  combatStats: PlayerCombatStats;
  activeView: ViewId;
  setActiveView: (view: ViewId) => void;
  shopCategory: ShopCategoryId;
  setShopCategory: (category: ShopCategoryId) => void;
  openShop: (category?: ShopCategoryId) => void;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  offlineSummary: OfflineSummary | null;
  dismissOfflineSummary: () => void;
  lastSavedAt: number;
  // Core Actions
  onStartPathTraining: (actionId: string) => void;
  onEquipQiManual: (manualId: string) => void;
  onStartBodyTraining: (methodId: string) => void;
  onEquipBodyManual: (manualId: string) => void;
  onToggleAutoSwitchBodyMethod: () => void;
  onSoulCommand: (command: SoulCommand) => void;
  onStartGathering: (skill: GatheringSkillId, actionId: string) => void;
  onStartRecipe: (skill: ArtisanSkillId, recipeId: string) => void;
  onStartDivination: (constellationId: string) => void;
  onUpgradeDivination: (modifierId: string) => void;
  onAttuneDivinationOmen: (itemId: string, useShard?: boolean) => void;
  onStartCombat: (monsterId: string) => void;
  onTogglePauseCombat: () => void;
  onStopAction: () => void;
  onRespawn: () => void;
  onSetCombatStance: (stance: CombatStance) => void;
  onSelectSpell: (spellId: string | null) => void;
  onToggleQiBarrier: () => void;
  onToggleArrayAura: (auraId: string) => void;
  onSelectEngravingTool: (toolId: string | null) => void;
  onSwapOutArrayToolFormation: (toolId: string, slotIndex: number) => void;
  onAssignSlaughterTask: (tier: WorldRealmId) => void;
  onToggleSlaughterAuto: (masterId: string) => void;
  onExtendSlaughterTask: (masterId: string) => void;
  onRerollSlaughterTask: (masterId: string) => void;
  onFightSlaughterMaster: (masterId: string) => void;
  // Equipment & Loadouts
  onSwitchLoadout: (index: number) => void;
  onRenameLoadout: (index: number, name: string) => void;
  onEquipItem: (itemId: string, preferredSlot?: EquipmentSlot) => void;
  onUnequipSlot: (slot: EquipmentSlot) => void;
  onEquipSkillItem: (
    skill: EquipableSkillId,
    itemId: string,
    preferredSlot?: SkillLoadoutSlot
  ) => void;
  onUnequipSkillGear: (skill: EquipableSkillId, slot: SkillLoadoutSlot) => void;
  onEquipPill: (itemId: string | null) => void;
  onEatPill: () => void;
  onConsumeQiPill: (itemId: string, count?: number) => void;
  // Passive: Spirit Farming & Beast Taming
  onUnlockFarmPlot: (plotId: number) => void;
  onBuySeeds: (cropId: string, qty: number) => void;
  onPlantPlot: (plotId: number, cropId: string) => void;
  onPlantAllPlots: (cropId: string) => void;
  onHarvestPlot: (plotId: number) => void;
  onHarvestAllPlots: () => void;
  onUnlockBeastLand: (landId: number) => void;
  onAssignBeast: (landId: number, beastId: string | null) => void;
  onBondAllBeasts: () => void;
  onCollectBeast: (landId: number) => void;
  onCollectAllBeasts: () => void;
  onTameBattleCompanion: (companionId: string) => void;
  // Inventory, Shop, Mastery, Quests
  onSellItem: (itemId: string, count: number) => void;
  onSellBulkItems: (itemIds: string[]) => void;
  onToggleLockItem: (itemId: string) => void;
  onUpdateRingState: (mutator: (prev: GameState) => GameState, toastTitle?: string) => void;
  onBuyUpgrade: (upgradeId: string, quantity?: number) => void;
  onSpendMasteryPool: (skill: NonCombatSkillId, actionId: string) => void;
  onAttemptPathBreakthrough: (
    path: DaoPathId,
    loadout: BreakthroughLoadout
  ) => BreakthroughOutcome;
  onToggleAutoBreakthrough: (path: DaoPathId) => void;
  onSetBreakthroughSlotItem: (path: DaoPathId, slotIndex: number, itemId: string | null) => void;
  onGiveQuestItem: (questId: string) => boolean;
  onClaimQuest: (questId: string) => { ok: boolean; ascendedTo?: string };
  // Settings, Save & Admin Testing
  onUpdateSettings: (patch: Partial<PlayerSettings>) => void;
  onRenameDaoist: (name: string) => void;
  onSaveNow: () => void;
  onExportSave: () => string;
  onImportSave: (encoded: string) => boolean;
  onResetSave: () => void;
  onSimulateTime: (seconds: number) => void;
  onRunAdmin: (mutator: (prev: GameState) => GameState, toastTitle: string, toastDetail?: string) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function bootInitialState(): { state: GameState; offline: OfflineSummary | null } {
  const loaded = loadGameFromStorage();
  if (!loaded) {
    return { state: createInitialState(), offline: null };
  }
  const now = Date.now();
  const elapsedSeconds = Math.max(0, (now - loaded.lastSavedAt) / 1000);
  if (
    elapsedSeconds >= 20 &&
    (loaded.activeAction.type !== 'idle' || hasActivePassiveWork(loaded))
  ) {
    const sim = simulateOfflineProgress(loaded, elapsedSeconds);
    saveGameToStorage(sim.state);
    return { state: sim.state, offline: sim.summary };
  }
  return { state: { ...loaded, lastSavedAt: now }, offline: null };
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const bootRef = useRef<{ state: GameState; offline: OfflineSummary | null } | null>(null);
  if (!bootRef.current) {
    bootRef.current = bootInitialState();
  }

  const [state, setState] = useState<GameState>(bootRef.current.state);
  const combatStats = useMemo(() => getPlayerCombatStats(state), [state]);
  const [activeView, setActiveViewState] = useState<ViewId>('qiCultivation');
  const [shopCategory, setShopCategory] = useState<ShopCategoryId>('ring_slots');
  const activeViewRef = useRef<ViewId>(activeView);
  activeViewRef.current = activeView;

  const setActiveView = useCallback((nextView: ViewId) => {
    if (nextView === 'shop') {
      const contextual = getShopCategoryForView(activeViewRef.current);
      if (contextual) {
        setShopCategory(contextual);
      }
    }
    setActiveViewState(nextView);
  }, []);

  const openShop = useCallback((category?: ShopCategoryId) => {
    if (category) {
      setShopCategory(category);
    } else {
      const contextual = getShopCategoryForView(activeViewRef.current);
      if (contextual) setShopCategory(contextual);
    }
    setActiveViewState('shop');
  }, []);
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(
    bootRef.current.offline
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<number>(bootRef.current.state.lastSavedAt);

  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  // Synchronously keeps stateRef.current fresh so rapid clicks and the 100ms tick loop
  // never read stale state or emit duplicate events, and keeps setState updaters 100% pure
  // under React StrictMode.
  const replaceState = useCallback((next: GameState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const pushToasts = useCallback((events: GameEvent[], previousInventory?: GameState['inventory']) => {
    const { settings, inventory } = stateRef.current;
    if (!settings.showToasts) return;
    const incoming = buildToasts(events, Date.now(), inventory, previousInventory);
    if (incoming.length) setToasts((prev) => mergeToasts(prev, incoming));
  }, []);

  const commitState = useCallback((next: GameState, events?: GameEvent[]) => {
    const previousInventory = stateRef.current.inventory;
    replaceState(next);
    if (events?.length || previousInventory !== next.inventory) {
      pushToasts(events ?? [], previousInventory);
    }
  }, [replaceState, pushToasts]);

  const pushInfoToast = useCallback(
    (kind: GameEvent['kind'], title: string, detail?: string) => {
      pushToasts([
        {
          id: `ui-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          title,
          detail,
        },
      ]);
    },
    [pushToasts]
  );

  useEffect(() => {
    if (toasts.length === 0) return;
    const expiresAt = Math.min(...toasts.map((toast) => toast.createdAt)) + TOAST_DURATION_MS;
    const timer = window.setTimeout(() => {
      const cutoff = Date.now() - TOAST_DURATION_MS;
      setToasts((prev) => prev.filter((toast) => toast.createdAt > cutoff));
    }, expiresAt - Date.now());
    return () => window.clearTimeout(timer);
  }, [toasts]);

  useEffect(() => {
    let lastTick = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const rawDelta = now - lastTick;
      lastTick = now;

      if (
        rawDelta >= 20_000 &&
        (stateRef.current.activeAction.type !== 'idle' || hasActivePassiveWork(stateRef.current))
      ) {
        const sim = simulateOfflineProgress(stateRef.current, rawDelta / 1000);
        replaceState(sim.state);
        if (sim.summary && sim.summary.simulatedSeconds >= 20) {
          setOfflineSummary(sim.summary);
        }
        return;
      }

      const clampedDelta = Math.min(rawDelta, 1500);
      const speed = Math.max(1, stateRef.current.settings.gameSpeedMultiplier || 1);
      const res = tickGameState(stateRef.current, clampedDelta * speed);
      if (res.state !== stateRef.current || res.events.length) {
        commitState(res.state, res.events);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [commitState, replaceState]);

  useEffect(() => {
    const saveInterval = window.setInterval(() => {
      if (saveGameToStorage(stateRef.current)) {
        setLastSavedAt(Date.now());
      }
    }, 5000);

    const handleBeforeUnload = () => {
      saveGameToStorage(stateRef.current);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.clearInterval(saveInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissOfflineSummary = useCallback(() => {
    setOfflineSummary(null);
  }, []);

  const onSoulCommand = useCallback((command: SoulCommand) => {
    const result = soulCommand(stateRef.current, command);
    if (result.error) pushInfoToast('warning', 'Soul Forging', result.error);
    else commitState(result.state, result.events);
  }, [commitState, pushInfoToast]);

  const beginActivity = useCallback((next: GameState) => {
    if (stateRef.current.soulForging.injured) pushInfoToast('warning', 'Cannot start activity', SOUL_INJURY_MESSAGE);
    else commitState(next);
  }, [commitState, pushInfoToast]);

  const onStartPathTraining = useCallback(
    (actionId: string) => {
      beginActivity(startPathTraining(stateRef.current, actionId));
    },
    [beginActivity]
  );

  const onStartBodyTraining = useCallback(
    (methodId: string) => {
      const res = startBodyTraining(stateRef.current, methodId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Begin Tempering', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onEquipBodyManual = useCallback(
    (manualId: string) => {
      const res = equipBodyManual(stateRef.current, manualId);
      if (res.state !== stateRef.current) {
        commitState(res.state);
      } else if (res.error) {
        pushInfoToast('warning', 'Cannot Slot Manual', res.error);
      }
    },
    [commitState, pushInfoToast]
  );

  const onEquipQiManual = useCallback(
    (manualId: string) => {
      const res = equipQiManual(stateRef.current, manualId);
      if (res.state !== stateRef.current) {
        commitState(res.state);
      } else if (res.error) {
        pushInfoToast('warning', 'Cannot Slot Manual', res.error);
      }
    },
    [commitState, pushInfoToast]
  );

  const onToggleAutoSwitchBodyMethod = useCallback(() => {
    commitState(toggleAutoSwitchBodyMethod(stateRef.current));
  }, [commitState]);

  const onStartGathering = useCallback(
    (skill: GatheringSkillId, actionId: string) => {
      beginActivity(startGathering(stateRef.current, skill, actionId));
    },
    [beginActivity]
  );

  const onStartRecipe = useCallback(
    (skill: ArtisanSkillId, recipeId: string) => {
      const res = startRecipe(stateRef.current, skill, recipeId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Begin Crafting', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onStartDivination = useCallback(
    (constellationId: string) => {
      beginActivity(startDivination(stateRef.current, constellationId));
    },
    [beginActivity]
  );

  const onUpgradeDivination = useCallback(
    (modifierId: string) => {
      const res = upgradeDivinationModifier(stateRef.current, modifierId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Attune Star', res.error);
      else pushInfoToast('info', 'Constellation Attuned', 'Permanent star modifier upgraded.');
    },
    [commitState, pushInfoToast]
  );

  const onStartCombat = useCallback(
    (monsterId: string) => {
      beginActivity(startCombatWithMonster(stateRef.current, monsterId));
    },
    [beginActivity]
  );

  const onTogglePauseCombat = useCallback(() => {
    commitState(togglePauseCombat(stateRef.current));
  }, [commitState]);

  const onStopAction = useCallback(() => {
    commitState(stopActiveAction(stateRef.current));
  }, [commitState]);

  const onRespawn = useCallback(() => {
    commitState(respawnFromDeath(stateRef.current));
  }, [commitState]);

  const onSetCombatStance = useCallback(
    (stance: CombatStance) => {
      commitState(setCombatStance(stateRef.current, stance));
    },
    [commitState]
  );

  const onSelectSpell = useCallback(
    (spellId: string | null) => {
      const res = selectActiveSpell(stateRef.current, spellId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Spell Locked', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onToggleQiBarrier = useCallback(() => {
    commitState(toggleQiBarrier(stateRef.current));
  }, [commitState]);

  const onSelectEngravingTool = useCallback(
    (toolId: string | null) => {
      commitState(selectEngravingTool(stateRef.current, toolId));
    },
    [commitState]
  );

  const onSwapOutArrayToolFormation = useCallback(
    (toolId: string, slotIndex: number) => {
      const res = swapOutArrayToolFormation(stateRef.current, toolId, slotIndex);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) {
        pushInfoToast('warning', 'Cannot Swap Formation', res.error);
      } else if (res.removedAuraName) {
        const refundSummary =
          res.refunded.length > 0
            ? res.refunded
                .map((r) => `${r.qty.toLocaleString()}x ${ITEMS[r.itemId]?.name ?? r.itemId}`)
                .join(', ')
            : 'No materials to refund';
        pushInfoToast(
          'info',
          `Removed ${res.removedAuraName} (${res.removedUses ?? 0} uses)`,
          `50% Refund: ${refundSummary}`
        );
      }
    },
    [commitState, pushInfoToast]
  );

  const onToggleArrayAura = useCallback(
    (auraId: string) => {
      const res = toggleCombatArrayAura(stateRef.current, auraId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Formation Aura', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onAssignSlaughterTask = useCallback(
    (tier: WorldRealmId) => {
      const res = assignNewSlaughterTask(stateRef.current, tier);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Slaughter Master', res.error);
      else pushInfoToast('info', 'New Slaughter Bounty Accepted');
    },
    [commitState, pushInfoToast]
  );

  const onToggleSlaughterAuto = useCallback(
    (masterId: string) => {
      commitState(toggleSlaughterMasterAuto(stateRef.current, masterId));
    },
    [commitState]
  );

  const onExtendSlaughterTask = useCallback(
    (masterId: string) => {
      const res = extendSlaughterMasterTask(stateRef.current, masterId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) {
        pushInfoToast('warning', 'Cannot Extend Task', res.error);
      } else {
        pushInfoToast('info', 'Slaughter Task Extended', '+50% kills & boosted completion rewards.');
      }
    },
    [commitState, pushInfoToast]
  );

  const onRerollSlaughterTask = useCallback(
    (masterId: string) => {
      const res = rerollSlaughterMasterTask(stateRef.current, masterId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) {
        pushInfoToast('warning', 'Cannot Reroll Task', res.error);
      } else {
        pushInfoToast('info', 'Slaughter Task Rerolled');
      }
    },
    [commitState, pushInfoToast]
  );

  const onFightSlaughterMaster = useCallback(
    (masterId: string) => {
      const res = fightSlaughterMasterTask(stateRef.current, masterId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) {
        pushInfoToast('warning', 'Slaughter Master Locked', res.error);
      }
    },
    [commitState, pushInfoToast]
  );

  const onSwitchLoadout = useCallback(
    (index: number) => {
      const res = switchCharacterLoadout(stateRef.current, index);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Loadout Locked', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onRenameLoadout = useCallback(
    (index: number, name: string) => {
      commitState(renameCharacterLoadout(stateRef.current, index, name));
    },
    [commitState]
  );

  const onEquipItem = useCallback(
    (itemId: string, preferredSlot?: EquipmentSlot) => {
      const res = equipItem(stateRef.current, itemId, preferredSlot);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Equip', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onUnequipSlot = useCallback(
    (slot: EquipmentSlot) => {
      const res = unequipSlot(stateRef.current, slot);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Unequip', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onEquipSkillItem = useCallback(
    (skill: EquipableSkillId, itemId: string, preferredSlot?: SkillLoadoutSlot) => {
      const res = equipSkillItem(stateRef.current, skill, itemId, preferredSlot);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Equip', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onUnequipSkillGear = useCallback(
    (skill: EquipableSkillId, slot: SkillLoadoutSlot) => {
      const res = unequipSkillGearSlot(stateRef.current, skill, slot);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Unequip', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onEquipPill = useCallback(
    (itemId: string | null) => {
      commitState(equipHealingPill(stateRef.current, itemId));
    },
    [commitState]
  );

  const onEatPill = useCallback(() => {
    commitState(eatEquippedPillManual(stateRef.current).state);
  }, [commitState]);

  const onConsumeQiPill = useCallback(
    (itemId: string, count = 1) => {
      const res = consumeCultivationPill(stateRef.current, itemId, count);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.consumed > 0) {
        pushInfoToast(
          'info',
          `Absorbed +${res.qiGained.toLocaleString()} ${DAO_PATHS[res.path].essenceName}`,
          `Applied to your ${DAO_PATHS[res.path].name} Path.`
        );
      } else if (res.path === 'soul') {
        pushInfoToast('warning', 'Soul Forging level capped', 'No Soul Pills consumed. Check your Soul Forging requirements.');
      }
    },
    [commitState, pushInfoToast]
  );

  // === PASSIVE: SPIRIT FARMING ===
  const onUnlockFarmPlot = useCallback(
    (plotId: number) => {
      const res = unlockFarmPlot(stateRef.current, plotId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Unlock Plot', res.error);
      else pushInfoToast('info', `Spirit Plot ${plotId + 1} Cleared!`);
    },
    [commitState, pushInfoToast]
  );

  const onBuySeeds = useCallback(
    (cropId: string, qty: number) => {
      const res = buyFarmingSeeds(stateRef.current, cropId, qty);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Buy Seeds', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onPlantPlot = useCallback(
    (plotId: number, cropId: string) => {
      const res = plantFarmPlot(stateRef.current, plotId, cropId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Plant', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onPlantAllPlots = useCallback(
    (cropId: string) => {
      const res = plantAllEmptyPlots(stateRef.current, cropId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Plant', res.error);
      else if (res.plantedCount > 0) {
        pushInfoToast('info', `Planted ${res.plantedCount} Spirit Plot${res.plantedCount > 1 ? 's' : ''}`);
      }
    },
    [commitState, pushInfoToast]
  );

  const onHarvestPlot = useCallback(
    (plotId: number) => {
      const res = harvestFarmPlots(stateRef.current, plotId);
      commitState(res.state, res.events);
    },
    [commitState]
  );

  const onHarvestAllPlots = useCallback(() => {
    const res = harvestFarmPlots(stateRef.current);
    commitState(res.state, res.events);
    if (res.harvestedCount > 0) {
      pushInfoToast(
        'info',
        `Harvested ${res.harvestedCount} Spirit Plot${res.harvestedCount > 1 ? 's' : ''}`
      );
    }
  }, [commitState, pushInfoToast]);

  // === PASSIVE: BEAST TAMING ===
  const onUnlockBeastLand = useCallback(
    (landId: number) => {
      const res = unlockBeastLand(stateRef.current, landId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Purchase Land', res.error);
      else pushInfoToast('info', `Sanctuary Land ${landId + 1} Purchased!`);
    },
    [commitState, pushInfoToast]
  );

  const onAssignBeast = useCallback(
    (landId: number, beastId: string | null) => {
      const res = assignBeastToLand(stateRef.current, landId, beastId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Cannot Assign Beast', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onTameBattleCompanion = useCallback(
    (companionId: string) => {
      const res = tameBattleCompanion(stateRef.current, companionId);
      commitState(res.state, res.events);
      if (res.error) {
        pushInfoToast('warning', 'Cannot Bond Companion', res.error);
      } else {
        pushInfoToast('rare_drop', 'Battle Companion Bonded!', 'Equip it in your Combat Companion slot.');
      }
    },
    [commitState, pushInfoToast]
  );

  const onBondAllBeasts = useCallback(() => {
    const res = bondAllBeasts(stateRef.current);
    if (res.state !== stateRef.current) commitState(res.state);
    if (res.bondedCount > 0) {
      pushInfoToast('info', `Bonded with ${res.bondedCount} Spirit Beast enclosure${res.bondedCount > 1 ? 's' : ''}`);
    }
  }, [commitState, pushInfoToast]);

  const onCollectBeast = useCallback(
    (landId: number) => {
      const res = collectBeastEnclosures(stateRef.current, landId);
      commitState(res.state, res.events);
    },
    [commitState]
  );

  const onCollectAllBeasts = useCallback(() => {
    const res = collectBeastEnclosures(stateRef.current);
    commitState(res.state, res.events);
    if (res.collectedCount > 0) {
      pushInfoToast(
        'info',
        `Collected from ${res.collectedCount} Beast Enclosure${res.collectedCount > 1 ? 's' : ''}`
      );
    }
  }, [commitState, pushInfoToast]);

  const onSellItem = useCallback(
    (itemId: string, count: number) => {
      commitState(sellInventoryItem(stateRef.current, itemId, count).state);
    },
    [commitState]
  );

  const onToggleLockItem = useCallback(
    (itemId: string) => {
      commitState(toggleLockItem(stateRef.current, itemId));
    },
    [commitState]
  );

  const onBuyUpgrade = useCallback(
    (upgradeId: string, quantity = 1) => {
      const res = buyShopUpgrade(stateRef.current, upgradeId, quantity);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) {
        pushInfoToast('warning', 'Purchase Failed', res.error);
      } else {
        const cnt = res.purchasedCount ?? 1;
        pushInfoToast(
          'info',
          cnt > 1 ? `Acquired x${cnt} Pavilion Upgrades` : 'Sect Pavilion Upgrade Acquired'
        );
      }
    },
    [commitState, pushInfoToast]
  );

  const onSpendMasteryPool = useCallback(
    (skill: NonCombatSkillId, actionId: string) => {
      const res = spendMasteryPoolOnAction(stateRef.current, skill, actionId);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.error) pushInfoToast('warning', 'Mastery Infusion', res.error);
    },
    [commitState, pushInfoToast]
  );

  const onAttuneDivinationOmen = useCallback(
    (itemId: string, useShard = false) => {
      const res = attuneDivinationOmen(stateRef.current, itemId, useShard);
      if (res.error) {
        pushInfoToast('warning', 'Cannot Attune Omen', res.error);
        return;
      }
      commitState(res.state, res.events);
      saveGameToStorage(res.state);
      setLastSavedAt(Date.now());
    },
    [commitState, pushInfoToast]
  );

  const onAttemptPathBreakthrough = useCallback(
    (
      path: DaoPathId,
      loadout: BreakthroughLoadout
    ): BreakthroughOutcome => {
      const outcome = attemptPathBreakthrough(stateRef.current, path, loadout);
      commitState(outcome.state, outcome.events);
      saveGameToStorage(outcome.state);
      setLastSavedAt(Date.now());
      return outcome;
    },
    [commitState]
  );

  const onToggleAutoBreakthrough = useCallback(
    (path: DaoPathId) => {
      const next = toggleAutoBreakthrough(stateRef.current, path);
      commitState(next);
      saveGameToStorage(next);
    },
    [commitState]
  );

  const onSetBreakthroughSlotItem = useCallback(
    (path: DaoPathId, slotIndex: number, itemId: string | null) => {
      const next = setBreakthroughSlotItem(stateRef.current, path, slotIndex, itemId);
      commitState(next);
      saveGameToStorage(next);
    },
    [commitState]
  );

  const onGiveQuestItem = useCallback(
    (questId: string): boolean => {
      const res = giveQuestStepItem(stateRef.current, questId);
      if (res.error) {
        pushInfoToast('warning', 'Cannot Deliver Items', res.error);
        return false;
      }
      commitState(res.state, res.events);
      saveGameToStorage(res.state);
      setLastSavedAt(Date.now());
      return true;
    },
    [commitState, pushInfoToast]
  );

  const onClaimQuest = useCallback(
    (questId: string): { ok: boolean; ascendedTo?: string } => {
      const res = claimQuestReward(stateRef.current, questId);
      if (res.error) {
        pushInfoToast('warning', 'Quest Incomplete', res.error);
        return { ok: false };
      }
      commitState(res.state, res.events);
      saveGameToStorage(res.state);
      setLastSavedAt(Date.now());
      return { ok: true, ascendedTo: res.ascendedTo };
    },
    [commitState, pushInfoToast]
  );

  const onUpdateSettings = useCallback(
    (patch: Partial<PlayerSettings>) => {
      const prev = stateRef.current;
      if (patch.showToasts === false) setToasts([]);
      commitState({
        ...prev,
        settings: { ...prev.settings, ...patch },
      });
    },
    [commitState]
  );

  const onRenameDaoist = useCallback(
    (name: string) => {
      const clean = name.trim().slice(0, 24) || 'Lin Feng';
      commitState({ ...stateRef.current, daoistName: clean });
    },
    [commitState]
  );

  const onSaveNow = useCallback(() => {
    if (saveGameToStorage(stateRef.current)) {
      setLastSavedAt(Date.now());
      pushInfoToast('info', 'Dao Scroll Saved', 'Progress saved to local storage.');
    }
  }, [pushInfoToast]);

  const onExportSave = useCallback(() => exportSaveString(stateRef.current), []);

  const onImportSave = useCallback(
    (encoded: string) => {
      const parsed = importSaveString(encoded);
      if (!parsed) {
        pushInfoToast('warning', 'Invalid Save String', 'Could not parse imported Dao Scroll.');
        return false;
      }
      replaceState(parsed);
      setToasts([]);
      saveGameToStorage(parsed);
      setLastSavedAt(Date.now());
      pushInfoToast('info', 'Dao Scroll Restored', `Welcome back, ${parsed.daoistName}.`);
      return true;
    },
    [replaceState, pushInfoToast]
  );

  const onResetSave = useCallback(() => {
    clearStoredSave();
    const fresh = createInitialState();
    replaceState(fresh);
    setToasts([]);
    saveGameToStorage(fresh);
    setLastSavedAt(Date.now());
    setActiveView('qiCultivation');
    pushInfoToast('info', 'Reincarnation Complete', 'A fresh cultivation journey begins.');
  }, [replaceState, pushInfoToast, setActiveView]);

  const onSimulateTime = useCallback(
    (seconds: number) => {
      if (
        stateRef.current.activeAction.type === 'idle' &&
        !hasActivePassiveWork(stateRef.current)
      ) {
        pushInfoToast(
          'warning',
          'No Active Cultivation',
          'Start a skill, combat, farming plot, or beast enclosure first.'
        );
        return;
      }
      const sim = simulateOfflineProgress(stateRef.current, seconds);
      replaceState(sim.state);
      saveGameToStorage(sim.state);
      if (sim.summary) setOfflineSummary(sim.summary);
    },
    [replaceState, pushInfoToast]
  );

  const onRunAdmin = useCallback(
    (mutator: (prev: GameState) => GameState, toastTitle: string, toastDetail?: string) => {
      const next = mutator(stateRef.current);
      commitState(next);
      saveGameToStorage(next);
      setLastSavedAt(Date.now());
      pushInfoToast('info', `[Admin] ${toastTitle}`, toastDetail);
    },
    [commitState, pushInfoToast]
  );

  const onUpdateRingState = useCallback(
    (mutator: (prev: GameState) => GameState, toastTitle?: string) => {
      const prev = stateRef.current;
      const next = mutator(prev);
      if (next !== prev) {
        commitState(next);
        saveGameToStorage(next);
        if (toastTitle) pushInfoToast('info', toastTitle);
      }
    },
    [commitState, pushInfoToast]
  );

  const onSellBulkItems = useCallback(
    (itemIds: string[]) => {
      const res = sellBulkRingItems(stateRef.current, itemIds);
      if (res.state !== stateRef.current) commitState(res.state);
      if (res.soldCount > 0) {
        saveGameToStorage(res.state);
        pushInfoToast(
          'info',
          `Sold ${res.soldCount} item stack${res.soldCount === 1 ? '' : 's'}`,
          `Received +${res.stonesGained.toLocaleString()} Spirit Stones.`
        );
      } else {
        pushInfoToast('warning', 'Nothing Sold', 'Selected items are locked or depleted.');
      }
    },
    [commitState, pushInfoToast]
  );

  return (
    <GameContext.Provider
      value={{
        state,
        combatStats,
        activeView,
        setActiveView,
        shopCategory,
        setShopCategory,
        openShop,
        toasts,
        dismissToast,
        offlineSummary,
        dismissOfflineSummary,
        lastSavedAt,
        onStartPathTraining,
        onEquipQiManual,
        onStartBodyTraining,
        onEquipBodyManual,
        onToggleAutoSwitchBodyMethod,
        onSoulCommand,
        onStartGathering,
        onStartRecipe,
        onStartDivination,
        onUpgradeDivination,
        onAttuneDivinationOmen,
        onStartCombat,
        onTogglePauseCombat,
        onStopAction,
        onRespawn,
        onSetCombatStance,
        onSelectSpell,
        onToggleQiBarrier,
        onToggleArrayAura,
        onSelectEngravingTool,
        onSwapOutArrayToolFormation,
        onAssignSlaughterTask,
        onToggleSlaughterAuto,
        onExtendSlaughterTask,
        onRerollSlaughterTask,
        onFightSlaughterMaster,
        onSwitchLoadout,
        onRenameLoadout,
        onEquipItem,
        onUnequipSlot,
        onEquipSkillItem,
        onUnequipSkillGear,
        onEquipPill,
        onEatPill,
        onConsumeQiPill,
        onUnlockFarmPlot,
        onBuySeeds,
        onPlantPlot,
        onPlantAllPlots,
        onHarvestPlot,
        onHarvestAllPlots,
        onUnlockBeastLand,
        onAssignBeast,
        onBondAllBeasts,
        onCollectBeast,
        onCollectAllBeasts,
        onTameBattleCompanion,
        onSellItem,
        onSellBulkItems,
        onToggleLockItem,
        onUpdateRingState,
        onBuyUpgrade,
        onSpendMasteryPool,
        onAttemptPathBreakthrough,
        onToggleAutoBreakthrough,
        onSetBreakthroughSlotItem,
        onGiveQuestItem,
        onClaimQuest,
        onUpdateSettings,
        onRenameDaoist,
        onSaveNow,
        onExportSave,
        onImportSave,
        onResetSave,
        onSimulateTime,
        onRunAdmin,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within a GameProvider');
  return ctx;
}
