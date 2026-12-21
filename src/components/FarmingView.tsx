import React, { useState } from 'react';
import {
  CheckCircle2,
  Gem,
  Lock,
  Sparkles,
  Sprout,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import {
  FARM_PLOT_UNLOCKS,
  FARMING_CROPS,
  getFarmingCrop,
} from '../data/passive';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { getSkillEquipmentStats, getSkillLevel } from '../engine/modifiers';
import { formatDuration, formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { ItemGlyph } from './Icons';

export const FarmingView: React.FC = () => {
  const {
    state,
    onUnlockFarmPlot,
    onBuySeeds,
    onPlantPlot,
    onPlantAllPlots,
    onHarvestPlot,
    onHarvestAllPlots,
  } = useGame();

  const [selectedCropId, setSelectedCropId] = useState<string>(FARMING_CROPS[0].id);

  const skillLevel = getSkillLevel(state, 'farming');
  const gearSummary = getSkillEquipmentStats(state, 'farming');

  const readyCount = state.farmingPlots.filter((p) => {
    if (!p.unlocked || !p.cropId) return false;
    const crop = getFarmingCrop(p.cropId);
    return crop ? p.elapsedSeconds >= crop.growTimeSeconds : false;
  }).length;

  const emptyUnlockedCount = state.farmingPlots.filter(
    (p) => p.unlocked && !p.cropId
  ).length;

  const activeGrowingCount = state.farmingPlots.filter(
    (p) => p.unlocked && p.cropId
  ).length;

  const expectedXp = state.farmingPlots.reduce((sum, p) => {
    if (!p.unlocked || !p.cropId) return sum;
    const crop = getFarmingCrop(p.cropId);
    if (!crop) return sum;
    return sum + Math.round(crop.xp * (1 + gearSummary.xpBonusPct / 100));
  }, 0);

  const unlockedCrops = FARMING_CROPS.filter(
    (c) =>
      isWorldRealmUnlocked(state.worldRealm, c.worldRealm) &&
      skillLevel >= c.levelReq
  );

  const selectedCrop =
    unlockedCrops.find((c) => c.id === selectedCropId) ?? unlockedCrops[0] ?? FARMING_CROPS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top Banner */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#4ade80' }}>
          <Sprout size={15} /> Spirit Plots ({activeGrowingCount} Growing)
        </span>

        <span className="badge jade">
          Passive Activity • Grows automatically while you train other skills
        </span>
      </div>

      <div className="m2-passive-layout">
          {/* LEFT: 4-COLUMN SPIRIT FARMING PLOT GRID (12 Plots) */}
          <div className="m2-land-grid">
            {state.farmingPlots.map((plot) => {
              const unlockDef = FARM_PLOT_UNLOCKS[plot.plotId];
              const meetsLevel = skillLevel >= unlockDef.levelReq;
              const canBuy = meetsLevel && state.spiritStones >= unlockDef.costStones;

              if (!plot.unlocked) {
                return (
                  <div key={plot.plotId} className="m2-land-card locked">
                    {!meetsLevel ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                        <Sprout size={20} color="#e06c53" />
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: '#e06c53' }}>
                          Spirit Farming Lv {unlockDef.levelReq}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {unlockDef.label}
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                          Purchase {unlockDef.label}
                        </div>
                        <div className="mono" style={{ fontSize: 11.5, color: canBuy ? 'var(--gold)' : 'var(--crimson-soft)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Gem size={12} color="var(--gold)" />
                          {formatNumber(state.spiritStones)} / {formatNumber(unlockDef.costStones)}
                        </div>
                        <button
                          type="button"
                          className={`btn btn-xs ${canBuy ? 'btn-gold' : ''}`}
                          disabled={!canBuy}
                          onClick={() => onUnlockFarmPlot(plot.plotId)}
                        >
                          Purchase
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              const crop = plot.cropId ? getFarmingCrop(plot.cropId) : null;
              const harvestItem = crop ? ITEMS[crop.harvestItemId] : null;
              const rar = harvestItem ? RARITY_META[harvestItem.rarity] : null;
              const isReady = crop ? plot.elapsedSeconds >= crop.growTimeSeconds : false;
              const pct = crop ? Math.min(100, (plot.elapsedSeconds / crop.growTimeSeconds) * 100) : 0;
              const remainingSec = crop ? Math.max(0, Math.ceil(crop.growTimeSeconds - plot.elapsedSeconds)) : 0;
              const selectedSeedOwned = state.inventory[selectedCrop.seedItemId] ?? 0;

              return (
                <div
                  key={plot.plotId}
                  className={`m2-land-card ${isReady ? 'ready' : ''}`}
                >
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{unlockDef.label}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: rar ? rar.color : 'var(--text-primary)', marginTop: 2 }}>
                      {crop ? crop.name : 'Empty Spirit Soil'}
                    </div>
                  </div>

                  {crop && harvestItem && rar ? (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                        <div
                          className="item-icon-box"
                          style={{ borderColor: rar.border, background: rar.bg }}
                        >
                          <ItemGlyph icon={harvestItem.icon} size={22} color={rar.color} />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          Yield: {crop.minYield}–{crop.maxYield} {harvestItem.name}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div className="progress-track">
                          <div
                            className={`progress-fill ${isReady ? 'gold' : 'jade'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {isReady ? (
                          <button
                            type="button"
                            className="btn btn-xs btn-jade"
                            style={{ width: '100%' }}
                            onClick={() => onHarvestPlot(plot.plotId)}
                          >
                            <CheckCircle2 size={12} /> Harvest Now
                          </button>
                        ) : (
                          <div className="meta-row" style={{ fontSize: 11 }}>
                            <span style={{ color: 'var(--emerald)' }}>Growing</span>
                            <span className="mono">{formatDuration(remainingSec)} left</span>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, margin: 'auto 0' }}>
                      <Sprout size={26} color="var(--text-muted)" style={{ opacity: 0.45 }} />
                      <button
                        type="button"
                        className={`btn btn-xs ${selectedSeedOwned > 0 ? 'btn-jade' : ''}`}
                        disabled={selectedSeedOwned <= 0}
                        onClick={() => onPlantPlot(plot.plotId, selectedCrop.id)}
                      >
                        Plant {selectedCrop.name.split(' ')[0]} ({selectedSeedOwned})
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* RIGHT: GARDEN OVERVIEW SIDE PANEL (Melvor 2 Style) */}
          <aside className="m2-overview-panel">
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 8 }}>
              Garden Overview
            </div>

            <button
              type="button"
              className={`btn btn-sm ${readyCount > 0 ? 'btn-gold' : ''}`}
              disabled={readyCount === 0}
              onClick={onHarvestAllPlots}
            >
              <Sparkles size={13} /> Harvest All Ready ({readyCount})
            </button>

            {/* Quick Plant Selector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Active Seed Selection
              </span>
              <select
                className="input"
                style={{ padding: '6px 8px', fontSize: 12 }}
                value={selectedCrop.id}
                onChange={(e) => setSelectedCropId(e.target.value)}
              >
                {unlockedCrops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Owned: {state.inventory[c.seedItemId] ?? 0})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-sm btn-jade"
                disabled={
                  emptyUnlockedCount === 0 ||
                  (state.inventory[selectedCrop.seedItemId] ?? 0) <= 0
                }
                onClick={() => onPlantAllPlots(selectedCrop.id)}
              >
                Plant All Empty ({emptyUnlockedCount})
              </button>
            </div>

            {/* Active Growth Summary */}
            <div style={{ paddingTop: 6, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div className="meta-row" style={{ fontSize: 11.5 }}>
                <span>Growing Plots</span>
                <strong className="mono">{activeGrowingCount} / {state.farmingPlots.filter((p) => p.unlocked).length}</strong>
              </div>
              <div className="meta-row" style={{ fontSize: 11.5 }}>
                <span>Pending Farming XP</span>
                <strong className="mono" style={{ color: 'var(--emerald)' }}>+{formatNumber(expectedXp)} XP</strong>
              </div>
              <div className="meta-row" style={{ fontSize: 11.5 }}>
                <span>Growth Speed Bonus</span>
                <strong className="mono" style={{ color: 'var(--jade)' }}>+{gearSummary.skillSpeedBonus}%</strong>
              </div>
            </div>

            {/* Seed Pouch & Quick Seed Market */}
            <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 7 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)' }}>
                Spirit Seed Market
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
                {FARMING_CROPS.filter((crop) =>
                  isWorldRealmUnlocked(state.worldRealm, crop.worldRealm)
                ).map((crop) => {
                  const planeOk = isWorldRealmUnlocked(state.worldRealm, crop.worldRealm);
                  const lvlOk = skillLevel >= crop.levelReq;
                  const unlocked = planeOk && lvlOk;
                  const ownedSeeds = state.inventory[crop.seedItemId] ?? 0;
                  return (
                    <div
                      key={crop.id}
                      style={{
                        padding: '7px 8px',
                        borderRadius: 6,
                        background: 'var(--bg-inset)',
                        border: '1px solid var(--border-subtle)',
                        opacity: unlocked ? 1 : 0.52,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                      }}
                    >
                      <div className="meta-row" style={{ fontSize: 11.5 }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{crop.name}</strong>
                        <span className="mono" style={{ color: 'var(--emerald)' }}>
                          ×{formatNumber(ownedSeeds)}
                        </span>
                      </div>
                      <div className="meta-row" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        <span>
                          {!planeOk
                            ? WORLD_REALMS[crop.worldRealm].name
                            : !lvlOk
                              ? `Lv ${crop.levelReq}`
                              : `${formatDuration(crop.growTimeSeconds)} • ${crop.seedCostStones} Stones`}
                        </span>
                        {unlocked ? (
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="btn btn-xs"
                              disabled={state.spiritStones < crop.seedCostStones}
                              onClick={() => onBuySeeds(crop.id, 1)}
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              className="btn btn-xs btn-gold"
                              disabled={state.spiritStones < crop.seedCostStones * 5}
                              onClick={() => onBuySeeds(crop.id, 5)}
                            >
                              +5
                            </button>
                          </div>
                        ) : (
                          <Lock size={11} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
      </div>
    </div>
  );
};
