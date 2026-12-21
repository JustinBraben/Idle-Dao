import React, { useState } from 'react';
import {
  Gem,
  Heart,
  Lock,
  PawPrint,
  RefreshCw,
  Sparkles,
  Swords,
  Utensils,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import {
  BEAST_LAND_UNLOCKS,
  COMPANION_BEASTS,
  getTamedBeast,
  TAMED_BEASTS,
} from '../data/passive';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import {
  getActiveLoadout,
  getCompanionCombatScaling,
  getSkillEquipmentStats,
  getSkillLevel,
} from '../engine/modifiers';
import { formatDuration, formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { ItemGlyph } from './Icons';

export const BeastTamingView: React.FC = () => {
  const {
    state,
    onUnlockBeastLand,
    onAssignBeast,
    onBondAllBeasts,
    onCollectBeast,
    onCollectAllBeasts,
    onTameBattleCompanion,
    onEquipItem,
  } = useGame();

  const [tab, setTab] = useState<'sanctuary' | 'companions'>('sanctuary');
  const [pickingLandId, setPickingLandId] = useState<number | null>(null);

  const skillLevel = getSkillLevel(state, 'beastTaming');
  const gearSummary = getSkillEquipmentStats(state, 'beastTaming');
  const activeLoadout = getActiveLoadout(state);

  const activeEnclosures = state.beastEnclosures.filter(
    (e) => e.unlocked && e.beastId !== null
  );
  const needBondCount = activeEnclosures.filter((e) => e.bondPct < 99.5).length;
  const totalStoredItems = activeEnclosures.reduce((sum, e) => sum + e.storedYieldQty, 0);
  const totalStoredStones = activeEnclosures.reduce((sum, e) => sum + e.storedStones, 0);
  const totalStoredXp = activeEnclosures.reduce((sum, e) => sum + e.storedXp, 0);
  const hasAnythingToCollect = totalStoredItems > 0 || totalStoredStones > 0 || totalStoredXp > 0;

  // Aggregate feed items used by active beasts
  const activeFeedIds = Array.from(
    new Set(
      activeEnclosures
        .map((e) => (e.beastId ? getTamedBeast(e.beastId)?.feedItemId : null))
        .filter((x): x is string => Boolean(x))
    )
  );

  // Aggregate producing outputs per cycle
  const producingByItem: Record<string, number> = {};
  let totalXpPerCycle = 0;
  for (const e of activeEnclosures) {
    const b = e.beastId ? getTamedBeast(e.beastId) : null;
    if (!b) continue;
    const avgYield = Math.round((b.produceMin + b.produceMax) / 2);
    producingByItem[b.produceItemId] = (producingByItem[b.produceItemId] ?? 0) + avgYield;
    totalXpPerCycle += Math.round(b.xpPerCycle * (1 + gearSummary.xpBonusPct / 100));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top Tab Switcher: Beast Sanctuary vs Battle Companions */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'sanctuary' ? 'active' : ''}`}
            onClick={() => setTab('sanctuary')}
          >
            <PawPrint size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
            Beast Sanctuary ({activeEnclosures.length} Active)
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'companions' ? 'active' : ''}`}
            onClick={() => setTab('companions')}
          >
            <Swords size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
            Battle Companions ({COMPANION_BEASTS.length})
          </button>
        </div>

        <span className="badge gold">
          {tab === 'sanctuary'
            ? 'Passive Sanctuary • Beasts produce Monster Cores, Spirit Motes & Stones offline!'
            : 'Bond Spirit Beasts here, then equip them in your Combat Companion slot!'}
        </span>
      </div>

      {tab === 'companions' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="panel" style={{ padding: '12px 14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <strong style={{ fontSize: 14, color: 'var(--gold)' }}>
                Tamed Beast Battle Companions
              </strong>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                Bond ferocious spirit beasts to fight alongside you in your Combat <strong>Companion</strong> slot for extra companion strikes and combat bonuses!
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
              <div>
                Active Companion:{' '}
                <strong style={{ color: activeLoadout.equipped.companion ? 'var(--jade)' : 'var(--text-muted)' }}>
                  {activeLoadout.equipped.companion
                    ? ITEMS[activeLoadout.equipped.companion]?.name ?? 'Equipped'
                    : 'None'}
                </strong>
              </div>
              {(() => {
                const comp = getCompanionCombatScaling(state);
                return (
                  <span className="badge" style={{ color: '#c084fc', borderColor: 'rgba(192, 132, 252, 0.45)', background: 'rgba(192, 132, 252, 0.12)', fontSize: 10.5 }}>
                    Combat Level: Lv {comp.level} (Soul Forging • +{comp.bonusPct}% Power)
                  </span>
                );
              })()}
            </div>
          </div>

          <div className="grid-cards">
            {COMPANION_BEASTS.filter((cb) =>
              isWorldRealmUnlocked(state.worldRealm, cb.worldRealm)
            ).map((cb) => {
              const item = ITEMS[cb.itemId];
              const rar = item ? RARITY_META[item.rarity] : RARITY_META.mortal;
              const planeOk = isWorldRealmUnlocked(state.worldRealm, cb.worldRealm);
              const lvlOk = skillLevel >= cb.levelReq;
              const unlocked = planeOk && lvlOk;
              const ownedQty = state.inventory[cb.itemId] ?? 0;
              const isEquipped = activeLoadout.equipped.companion === cb.itemId;
              const hasStones = state.spiritStones >= cb.costStones;
              const hasMats = cb.inputs.every((ing) => (state.inventory[ing.itemId] ?? 0) >= ing.qty);
              const canBond = unlocked && hasStones && hasMats;

              return (
                <div
                  key={cb.id}
                  className={`action-card ${isEquipped ? 'active' : ''} ${!unlocked ? 'locked' : ''}`}
                  style={{ borderColor: isEquipped ? 'var(--jade)' : unlocked ? rar.border : undefined }}
                >
                  <div className="action-card-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        className="item-icon-box"
                        style={{ borderColor: rar.border, background: rar.bg }}
                      >
                        <ItemGlyph icon="tame" size={20} color={rar.color} />
                      </div>
                      <div>
                        <strong style={{ fontSize: 14, color: rar.color }}>{cb.name}</strong>
                        <div className="action-card-sub">
                          {cb.title} • Beast Taming Lv {cb.levelReq}
                        </div>
                      </div>
                    </div>
                    <span
                      className="badge"
                      style={{
                        color: WORLD_REALMS[cb.worldRealm].color,
                        borderColor: `${WORLD_REALMS[cb.worldRealm].color}55`,
                      }}
                    >
                      {WORLD_REALMS[cb.worldRealm].name.split(' ')[0]}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {cb.description}
                  </p>

                  {item?.stats && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {item.stats.puppetBonusDamage && (
                        <span className="badge gold">+{item.stats.puppetBonusDamage} Companion Dmg</span>
                      )}
                      {item.stats.attack && (
                        <span className="badge azure">+{item.stats.attack} Atk</span>
                      )}
                      {item.stats.defense && (
                        <span className="badge jade">+{item.stats.defense} Def</span>
                      )}
                      {item.stats.damageReduction && (
                        <span className="badge jade">+{item.stats.damageReduction}% DR</span>
                      )}
                      {item.stats.critChance && (
                        <span className="badge crimson">+{item.stats.critChance}% Crit</span>
                      )}
                      {item.stats.combatLootBonusPct && (
                        <span className="badge gold">+{item.stats.combatLootBonusPct}% Loot</span>
                      )}
                      {item.stats.maxHp && (
                        <span className="badge crimson">+{formatNumber(item.stats.maxHp)} HP</span>
                      )}
                    </div>
                  )}

                  {/* Bonding Cost */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '7px 9px', borderRadius: 6, background: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', fontSize: 11 }}>
                    <div className="meta-row">
                      <span style={{ color: 'var(--text-muted)' }}>Spirit Stones</span>
                      <span className="mono" style={{ color: hasStones ? 'var(--gold)' : 'var(--crimson-soft)', fontWeight: 700 }}>
                        {formatNumber(cb.costStones)}
                      </span>
                    </div>
                    {cb.inputs.map((ing) => {
                      const have = state.inventory[ing.itemId] ?? 0;
                      const ok = have >= ing.qty;
                      return (
                        <div key={ing.itemId} className="meta-row">
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {ITEMS[ing.itemId]?.name ?? ing.itemId}
                          </span>
                          <span className="mono" style={{ color: ok ? 'var(--emerald)' : 'var(--crimson-soft)', fontWeight: 700 }}>
                            {formatNumber(have)} / {ing.qty}
                          </span>
                        </div>
                      );
                    })}
                    <div className="meta-row" style={{ marginTop: 2, paddingTop: 4, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Bonding XP</span>
                      <span className="mono" style={{ color: 'var(--jade)' }}>+{formatNumber(cb.xpReward)} XP</span>
                    </div>
                  </div>

                  {/* Actions: Bond + Equip to Companion Slot */}
                  <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                    <button
                      type="button"
                      className={`btn btn-xs ${canBond ? 'btn-gold' : ''}`}
                      style={{ flex: 1 }}
                      disabled={!canBond}
                      onClick={() => onTameBattleCompanion(cb.id)}
                    >
                      {!unlocked ? (
                        <>
                          <Lock size={11} />{' '}
                          {!planeOk ? WORLD_REALMS[cb.worldRealm].name : `Lv ${cb.levelReq}`}
                        </>
                      ) : (
                        <>
                          <PawPrint size={12} /> Bond Companion
                        </>
                      )}
                    </button>

                    {(ownedQty > 0 || isEquipped) && (
                      <button
                        type="button"
                        className={`btn btn-xs ${isEquipped ? '' : 'btn-jade'}`}
                        disabled={isEquipped}
                        onClick={() => onEquipItem(cb.itemId)}
                      >
                        {isEquipped ? 'Equipped' : `Equip (${ownedQty})`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="m2-passive-layout">
          {/* LEFT: 4-COLUMN SANCTUARY LAND GRID (12 Lands) */}
          <div className="m2-land-grid">
            {state.beastEnclosures.map((enc) => {
              const unlockDef = BEAST_LAND_UNLOCKS[enc.landId];
              const meetsLevel = skillLevel >= unlockDef.levelReq;
              const canBuyLand = meetsLevel && state.spiritStones >= unlockDef.costStones;

              if (!enc.unlocked) {
                return (
                  <div key={enc.landId} className="m2-land-card locked">
                    {!meetsLevel ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                        <PawPrint size={20} color="#e06c53" />
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: '#e06c53' }}>
                          Beast Taming Level {unlockDef.levelReq}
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
                        <div className="mono" style={{ fontSize: 11.5, color: canBuyLand ? 'var(--gold)' : 'var(--crimson-soft)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Gem size={12} color="var(--gold)" />
                          {formatNumber(state.spiritStones)} / {formatNumber(unlockDef.costStones)}
                        </div>
                        <button
                          type="button"
                          className={`btn btn-xs ${canBuyLand ? 'btn-gold' : ''}`}
                          disabled={!canBuyLand}
                          onClick={() => onUnlockBeastLand(enc.landId)}
                        >
                          Purchase
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              const beast = enc.beastId ? getTamedBeast(enc.beastId) : null;
              const produceItem = beast ? ITEMS[beast.produceItemId] : null;
              const produceRar = produceItem ? RARITY_META[produceItem.rarity] : null;
              const hasYield = enc.storedYieldQty > 0 || enc.storedStones > 0 || enc.storedXp > 0;
              const cyclePct = beast ? Math.min(100, (enc.elapsedSeconds / beast.cycleSeconds) * 100) : 0;

              return (
                <div
                  key={enc.landId}
                  className={`m2-land-card ${hasYield ? 'ready' : ''}`}
                >
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{unlockDef.label}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: beast ? 'var(--gold)' : 'var(--text-primary)', marginTop: 1 }}>
                      {beast ? beast.enclosureTitle : 'Empty Sanctuary Land'}
                    </div>
                    {beast && (
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {beast.name}
                      </div>
                    )}
                  </div>

                  {beast && produceItem && produceRar ? (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                        <div
                          className="item-icon-box"
                          style={{ borderColor: produceRar.border, background: produceRar.bg }}
                        >
                          <ItemGlyph icon={produceItem.icon} size={22} color={produceRar.color} />
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: hasYield ? 'var(--emerald)' : 'var(--text-muted)' }}>
                          {hasYield
                            ? `+${formatNumber(enc.storedYieldQty)} ${produceItem.name.split(' ')[0]} • +${formatNumber(enc.storedStones)} Stones`
                            : `Producing ${produceItem.name}`}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div className="progress-track sm">
                          <div className="progress-fill gold" style={{ width: `${cyclePct}%` }} />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 5 }}>
                          <button
                            type="button"
                            className={`btn btn-xs ${hasYield ? 'btn-jade' : ''}`}
                            disabled={!hasYield}
                            onClick={() => onCollectBeast(enc.landId)}
                          >
                            {hasYield ? 'Collect' : 'Growing'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs"
                            onClick={() => setPickingLandId(enc.landId)}
                            data-tooltip="Replace Spirit Beast"
                          >
                            <RefreshCw size={11} /> Replace
                          </button>
                        </div>

                        {/* Bottom Stats Strip (Bond % & Fed Status like Melvor 2!) */}
                        <div className="meta-row" style={{ fontSize: 10.5, paddingTop: 3, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <span style={{ color: enc.bondPct >= 90 ? 'var(--gold)' : 'var(--crimson-soft)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Heart size={10} /> {Math.round(enc.bondPct)}%
                          </span>
                          <span style={{ color: enc.fed ? 'var(--emerald)' : 'var(--crimson-soft)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Utensils size={10} /> {enc.fed ? 'Fed (100%)' : 'Hungry (50%)'}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, margin: 'auto 0' }}>
                      <PawPrint size={26} color="var(--text-muted)" style={{ opacity: 0.45 }} />
                      <button
                        type="button"
                        className="btn btn-xs btn-jade"
                        onClick={() => setPickingLandId(enc.landId)}
                      >
                        House Spirit Beast
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* RIGHT: SANCTUARY OVERVIEW PANEL (Matches Melvor 2 Ranching Land Overview!) */}
          <aside className="m2-overview-panel">
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 8 }}>
              Sanctuary Overview
            </div>

            {/* Bond All Row */}
            <div className="meta-row">
              <span style={{ fontSize: 12, color: needBondCount > 0 ? 'var(--gold)' : 'var(--text-secondary)' }}>
                {needBondCount} Beast{needBondCount === 1 ? '' : 's'} want Bonding
              </span>
              <button
                type="button"
                className={`btn btn-xs ${needBondCount > 0 ? 'btn-gold' : ''}`}
                disabled={needBondCount === 0}
                onClick={onBondAllBeasts}
              >
                Bond All
              </button>
            </div>

            {/* Collect All Button */}
            <button
              type="button"
              className={`btn btn-sm ${hasAnythingToCollect ? 'btn-jade' : ''}`}
              disabled={!hasAnythingToCollect}
              onClick={onCollectAllBeasts}
            >
              <Sparkles size={13} /> Collect All ({formatNumber(totalStoredItems)} items • {formatNumber(totalStoredStones)} Stones)
            </button>

            {/* Total Feed Supply */}
            <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Feed Supply</span>
              {activeFeedIds.length === 0 ? (
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  House a Spirit Beast to track its preferred herbs or cooked dishes.
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {activeFeedIds.map((fid) => {
                    const item = ITEMS[fid];
                    const owned = state.inventory[fid] ?? 0;
                    const rar = RARITY_META[item.rarity];
                    return (
                      <span
                        key={fid}
                        className="badge"
                        style={{
                          color: owned > 0 ? rar.color : 'var(--crimson-soft)',
                          borderColor: owned > 0 ? rar.border : 'rgba(251,113,133,0.4)',
                          background: 'var(--bg-inset)',
                        }}
                        data-tooltip={item.name}
                      >
                        <ItemGlyph icon={item.icon} size={11} color={rar.color} />
                        {item.name.split(' ')[0]}: <strong className="mono">{formatNumber(owned)}</strong>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Total Producing Per Cycle */}
            <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Total Producing / Cycle</span>
              {Object.keys(producingByItem).length === 0 ? (
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>No active beasts yet.</div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Object.entries(producingByItem).map(([id, qty]) => {
                    const item = ITEMS[id];
                    const rar = RARITY_META[item.rarity];
                    return (
                      <span
                        key={id}
                        className="badge"
                        style={{ color: rar.color, borderColor: rar.border, background: rar.bg }}
                      >
                        <ItemGlyph icon={item.icon} size={11} color={rar.color} />
                        ~{qty} {item.name}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Total Grants XP */}
            <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Total Grants</span>
              <div className="mono" style={{ fontSize: 12, color: 'var(--emerald)', fontWeight: 700 }}>
                +{formatNumber(totalXpPerCycle)} Beast Taming XP / cycle
              </div>
              {totalStoredXp > 0 && (
                <div className="mono" style={{ fontSize: 11, color: 'var(--gold)' }}>
                  Pending XP ready: +{formatNumber(totalStoredXp)}
                </div>
              )}
              {activeEnclosures.map((e) => {
                const b = e.beastId ? getTamedBeast(e.beastId) : null;
                if (!b) return null;
                return (
                  <div key={e.landId} className="meta-row" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    <span>{b.name}:</span>
                    <span className="mono">+{b.xpPerCycle} XP</span>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* Beast Picker Modal */}
      {pickingLandId !== null && (
        <div className="modal-backdrop" onClick={() => setPickingLandId(null)}>
          <div className="modal-card" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <div>
                <h3 className="panel-title">
                  <PawPrint size={17} color="var(--gold)" /> Choose Spirit Beast for Land {pickingLandId + 1}
                </h3>
                <p className="panel-subtitle">
                  Spirit Beasts produce resources passively at 100% speed when fed their favorite herb or cooked dish (50% speed if unfed).
                </p>
              </div>
              <button type="button" className="btn btn-xs" onClick={() => setPickingLandId(null)}>
                Close
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {TAMED_BEASTS.filter((beast) =>
                isWorldRealmUnlocked(state.worldRealm, beast.worldRealm)
              ).map((beast) => {
                const planeOk = isWorldRealmUnlocked(state.worldRealm, beast.worldRealm);
                const lvlOk = skillLevel >= beast.levelReq;
                const unlocked = planeOk && lvlOk;
                const canAfford = state.spiritStones >= beast.tameCostStones;
                const produce = ITEMS[beast.produceItemId];
                const feed = ITEMS[beast.feedItemId];

                return (
                  <div
                    key={beast.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-inset)',
                      opacity: unlocked ? 1 : 0.55,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 13.5, color: 'var(--gold)' }}>{beast.name}</strong>
                        <span className="badge">{beast.enclosureTitle}</span>
                        <span className="badge" style={{ color: WORLD_REALMS[beast.worldRealm].color }}>
                          {WORLD_REALMS[beast.worldRealm].name.split(' ')[0]}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                        Produces: <strong>{beast.produceMin}–{beast.produceMax} {produce?.name}</strong> + {beast.bonusStones[0]}–{beast.bonusStones[1]} Stones every {formatDuration(beast.cycleSeconds)}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        Preferred Feed: {beast.feedQtyPerCycle}× {feed?.name} (Owned: {formatNumber(state.inventory[beast.feedItemId] ?? 0)})
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`btn btn-xs ${unlocked && canAfford ? 'btn-gold' : ''}`}
                      disabled={!unlocked || !canAfford}
                      onClick={() => {
                        onAssignBeast(pickingLandId, beast.id);
                        setPickingLandId(null);
                      }}
                    >
                      {!planeOk ? (
                        <>
                          <Lock size={11} /> {WORLD_REALMS[beast.worldRealm].name.split(' ')[0]}
                        </>
                      ) : !lvlOk ? (
                        <>
                          <Lock size={11} /> Lv {beast.levelReq}
                        </>
                      ) : (
                        <>
                          <Gem size={11} /> {formatNumber(beast.tameCostStones)}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}

              {state.beastEnclosures[pickingLandId]?.beastId && (
                <button
                  type="button"
                  className="btn btn-xs btn-crimson"
                  style={{ alignSelf: 'flex-start', marginTop: 4 }}
                  onClick={() => {
                    onAssignBeast(pickingLandId, null);
                    setPickingLandId(null);
                  }}
                >
                  Clear Enclosure
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
