import React, { useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  Gem,
  Layers,
  Sparkles,
  Swords,
} from 'lucide-react';
import { ITEMS } from '../data/items';
import { isWorldRealmUnlocked } from '../data/realms';
import {
  getMaxAffordableUpgradeCount,
  getUpgradeBatchCost,
  SHOP_CATEGORIES,
  SHOP_CATEGORY_MAP,
  SHOP_UPGRADES,
  ShopCategoryMeta,
} from '../data/shop';
import { SKILLS } from '../data/skills';
import { getSkillLevel } from '../engine/modifiers';
import { formatNumber } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { GameState, ShopCategoryId, ShopUpgradeDef } from '../types/game';
import { ItemGlyph, SkillIcon } from './Icons';

function renderCategoryIcon(meta: ShopCategoryMeta, size = 16) {
  if (meta.skill) {
    return <SkillIcon skill={meta.skill} size={size} color={meta.accentColor} />;
  }
  switch (meta.iconKey) {
    case 'ring':
      return <Backpack size={size} color={meta.accentColor} />;
    case 'seals':
      return <Layers size={size} color={meta.accentColor} />;
    case 'combat':
      return <Swords size={size} color={meta.accentColor} />;
    default:
      return <Sparkles size={size} color={meta.accentColor} />;
  }
}

interface EvaluatedUpgrade {
  upgrade: ShopUpgradeDef;
  owned: number;
  maxed: boolean;
  missingUpgradeReq: boolean;
  reqUpgrade: ShopUpgradeDef | null;
  missingSkillReq: boolean;
  missingRealmReq: boolean;
  locked: boolean;
  effectiveQty: number;
  stonesCost: number;
  itemCosts: { itemId: string; qty: number }[];
  canAffordSingle: boolean;
  canAffordBatch: boolean;
}

function evaluateUpgrade(
  state: GameState,
  u: ShopUpgradeDef,
  buyQtyMode: number | 'max'
): EvaluatedUpgrade {
  const owned = u.effect.grantItem && state.soulForging.scriptures.includes(u.effect.grantItem.itemId)
    ? 1 : state.shopPurchases[u.id] ?? 0;
  const loadoutAlreadyUnlocked = Boolean(
    u.effect.unlockLoadoutIndex !== undefined &&
      state.loadouts[u.effect.unlockLoadoutIndex]?.unlocked
  );
  const utilityAlreadyUnlocked = Boolean(
    u.effect.unlockUtilitySlotIndex !== undefined &&
      state.unlockedUtilitySlots >= u.effect.unlockUtilitySlotIndex
  );
  const skillUtilityAlreadyUnlocked = Boolean(
    u.effect.unlockSkillUtilitySlotIndex !== undefined &&
      state.unlockedSkillUtilitySlots >= u.effect.unlockSkillUtilitySlotIndex
  );
  const maxed =
    owned >= u.maxPurchases ||
    loadoutAlreadyUnlocked ||
    utilityAlreadyUnlocked ||
    skillUtilityAlreadyUnlocked;

  const reqUpgrade = u.requiresUpgradeId
    ? SHOP_UPGRADES.find((x) => x.id === u.requiresUpgradeId) ?? null
    : null;
  const missingUpgradeReq = Boolean(
    u.requiresUpgradeId && (state.shopPurchases[u.requiresUpgradeId] ?? 0) < 1
  );
  const missingRealmReq = Boolean(
    u.requiresWorldRealm && !isWorldRealmUnlocked(state.worldRealm, u.requiresWorldRealm)
  );
  const missingSkillReq = Boolean(
    u.requiresSkillLevel &&
      getSkillLevel(state, u.requiresSkillLevel.skill) < u.requiresSkillLevel.level
  );
  const locked = missingUpgradeReq || missingRealmReq || missingSkillReq;

  const remaining = Math.max(0, u.maxPurchases - owned);
  let effectiveQty = 1;
  if (!maxed) {
    if (buyQtyMode === 'max') {
      const affordable = getMaxAffordableUpgradeCount(state, u, owned, remaining);
      effectiveQty = Math.max(1, affordable);
    } else {
      effectiveQty = Math.max(1, Math.min(remaining, buyQtyMode));
    }
  }

  const batch = maxed
    ? { stones: 0, items: [], count: 0 }
    : getUpgradeBatchCost(u, owned, effectiveQty);
  const single = maxed
    ? { stones: 0, items: [], count: 0 }
    : getUpgradeBatchCost(u, owned, 1);

  const hasSingleItems = single.items.every(
    (ic) => (state.inventory[ic.itemId] ?? 0) >= ic.qty
  );
  const canAffordSingle = !maxed && state.spiritStones >= single.stones && hasSingleItems;

  const hasBatchItems = batch.items.every(
    (ic) => (state.inventory[ic.itemId] ?? 0) >= ic.qty
  );
  const canAffordBatch =
    !maxed && batch.count > 0 && state.spiritStones >= batch.stones && hasBatchItems;

  return {
    upgrade: u,
    owned,
    maxed,
    missingUpgradeReq,
    reqUpgrade,
    missingSkillReq,
    missingRealmReq,
    locked,
    effectiveQty: batch.count,
    stonesCost: batch.stones,
    itemCosts: batch.items,
    canAffordSingle,
    canAffordBatch,
  };
}

export const ShopView: React.FC = () => {
  const { state, shopCategory, setShopCategory, onBuyUpgrade } = useGame();
  const [showPurchased, setShowPurchased] = useState(false);
  const [showLocked, setShowLocked] = useState(true);
  const [buyQtyInput, setBuyQtyInput] = useState<number>(1);
  const [buyMaxMode, setBuyMaxMode] = useState<boolean>(false);

  const buyQtyMode: number | 'max' = buyMaxMode ? 'max' : Math.max(1, buyQtyInput);

  // Determine which categories have at least 1 unlocked, affordable, unpurchased item (green dot!)
  const categoryBadges = useMemo(() => {
    const map: Record<ShopCategoryId, { affordable: boolean; visibleCount: number }> = {} as Record<
      ShopCategoryId,
      { affordable: boolean; visibleCount: number }
    >;
    for (const cat of SHOP_CATEGORIES) {
      map[cat.id] = { affordable: false, visibleCount: 0 };
    }
    for (const u of SHOP_UPGRADES) {
      if (u.requiresWorldRealm && !isWorldRealmUnlocked(state.worldRealm, u.requiresWorldRealm)) {
        continue;
      }
      const ev = evaluateUpgrade(state, u, 1);
      map[u.category].visibleCount += 1;
      if (!ev.maxed && !ev.locked && ev.canAffordSingle) {
        map[u.category].affordable = true;
      }
    }
    return map;
  }, [state]);

  const activeCategoryMeta = SHOP_CATEGORY_MAP[shopCategory] ?? SHOP_CATEGORIES[0];

  // Filter upgrades in the selected category and group by subsection
  const sections = useMemo(() => {
    const list = SHOP_UPGRADES.filter(
      (u) =>
        u.category === shopCategory &&
        (!u.requiresWorldRealm || isWorldRealmUnlocked(state.worldRealm, u.requiresWorldRealm))
    )
      .map((u) => evaluateUpgrade(state, u, buyQtyMode))
      .filter((ev) => {
        if (!showPurchased && ev.maxed) return false;
        if (!showLocked && ev.locked && !ev.maxed) return false;
        return true;
      });

    const grouped: { title: string; id: string; items: EvaluatedUpgrade[] }[] = [];
    for (const ev of list) {
      const secTitle = ev.upgrade.section;
      let sec = grouped.find((g) => g.title === secTitle);
      if (!sec) {
        sec = {
          title: secTitle,
          id: `shop-sec-${secTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          items: [],
        };
        grouped.push(sec);
      }
      sec.items.push(ev);
    }
    return grouped;
  }, [state, shopCategory, buyQtyMode, showPurchased, showLocked]);

  const totalCategoryUpgrades = categoryBadges[shopCategory]?.visibleCount ?? 0;

  return (
    <div className="m2-shop-layout">
      {/* LEFT SIDEBAR: SELECT CATEGORY (Melvor Idle 2 Style) */}
      <aside className="m2-shop-sidebar">
        <div className="m2-ribbon">Select Category</div>
        <div className="m2-shop-cat-list">
          {SHOP_CATEGORIES.map((cat) => {
            const isActive = shopCategory === cat.id;
            const info = categoryBadges[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                className={`m2-shop-cat-btn ${isActive ? 'active' : ''}`}
                onClick={() => setShopCategory(cat.id)}
              >
                <span className="m2-shop-cat-ico">{renderCategoryIcon(cat, 15)}</span>
                <span className="m2-shop-cat-label">{cat.label}</span>
                {info?.affordable && (
                  <span
                    className="m2-shop-cat-dot"
                    data-tooltip="Affordable Upgrade Available"
                    data-tooltip-tone="emerald"
                  />
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* RIGHT CONTENT: TOOLBAR + SUBSECTIONS + 4-COLUMN MELVOR 2 CARDS */}
      <section className="m2-shop-main">
        {/* Top Controls Bar */}
        <div className="m2-shop-toolbar">
          <div className="m2-shop-jump">
            <span className="m2-shop-jump-lbl">Jump to:</span>
            {sections.length > 0 ? (
              sections.map((sec, idx) => (
                <button
                  key={sec.id}
                  type="button"
                  className="m2-shop-jump-btn"
                  data-tooltip={sec.title}
                  aria-label={sec.title}
                  onClick={() => {
                    document
                      .getElementById(sec.id)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                >
                  {idx === 0 ? (
                    renderCategoryIcon(activeCategoryMeta, 14)
                  ) : (
                    <Sparkles size={13} color={activeCategoryMeta.accentColor} />
                  )}
                </button>
              ))
            ) : (
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>-</span>
            )}
          </div>

          <div className="m2-shop-controls">
            <label className="m2-shop-toggle">
              <input
                type="checkbox"
                checked={showPurchased}
                onChange={(e) => setShowPurchased(e.target.checked)}
              />
              <span>Show purchased</span>
            </label>

            <label className="m2-shop-toggle">
              <input
                type="checkbox"
                checked={showLocked}
                onChange={(e) => setShowLocked(e.target.checked)}
              />
              <span>Show locked</span>
            </label>

            <div className="m2-shop-qty-group">
              <span className="m2-shop-qty-lbl">Buy Quantity:</span>
              <input
                type="number"
                min={1}
                max={999}
                className="m2-shop-qty-input mono"
                value={buyMaxMode ? 99 : buyQtyInput}
                onChange={(e) => {
                  const v = Math.max(1, Math.min(999, Number(e.target.value) || 1));
                  setBuyMaxMode(false);
                  setBuyQtyInput(v);
                }}
              />
              {([1, 10, 100] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`m2-shop-qty-btn ${!buyMaxMode && buyQtyInput === preset ? 'active' : ''}`}
                  onClick={() => {
                    setBuyMaxMode(false);
                    setBuyQtyInput(preset);
                  }}
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                className={`m2-shop-qty-btn ${buyMaxMode ? 'active' : ''}`}
                onClick={() => setBuyMaxMode(true)}
              >
                Max
              </button>
            </div>
          </div>
        </div>

        {/* Category Content */}
        <div className="m2-shop-scroll">
          {sections.length === 0 ? (
            <div className="m2-shop-empty">
              <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>
                {totalCategoryUpgrades > 0
                  ? 'All available treasures in this category are purchased or hidden.'
                  : 'No treasures available in this category yet.'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Toggle <strong>Show purchased</strong> or <strong>Show locked</strong> above to review completed or higher-tier items.
              </div>
            </div>
          ) : (
            sections.map((sec) => (
              <div key={sec.id} id={sec.id} className="m2-shop-section">
                <div className="m2-shop-section-head">
                  {renderCategoryIcon(activeCategoryMeta, 15)}
                  <span>{sec.title}</span>
                </div>

                <div className="m2-shop-grid">
                  {sec.items.map((ev) => {
                    const u = ev.upgrade;
                    const provides = u.providesLines ?? [u.effectSummary];
                    const canBuy = !ev.maxed && !ev.locked && ev.canAffordBatch;

                    return (
                      <div
                        key={u.id}
                        className={`m2-shop-card ${ev.maxed ? 'maxed' : ''} ${ev.locked ? 'locked' : ''} ${canBuy ? 'affordable' : ''}`}
                      >
                        {/* Top Content */}
                        <div className="m2-shop-card-body">
                          <div className="m2-shop-limit mono">
                            Buy limit: {ev.maxed ? u.maxPurchases : ev.owned} / {u.maxPurchases}
                          </div>

                          <div className="m2-shop-card-title">{u.name}</div>

                          {/* Provides */}
                          <div className="m2-shop-divider">
                            <span>Provides</span>
                          </div>
                          <div className="m2-shop-provides">
                            {provides.map((line, i) => (
                              <div key={i} className="m2-shop-provide-line">
                                {line}
                              </div>
                            ))}
                          </div>

                          {/* Costs & Requirements */}
                          <div className="m2-shop-divider">
                            <span>Costs &amp; Requirements</span>
                          </div>

                          <div className="m2-shop-reqs">
                            {u.requiresSkillLevel && (
                              <div
                                className={`m2-shop-req-line ${ev.missingSkillReq ? 'unmet' : 'met'}`}
                              >
                                <SkillIcon
                                  skill={u.requiresSkillLevel.skill}
                                  size={12}
                                  color={SKILLS[u.requiresSkillLevel.skill].accentColor}
                                />
                                <span>
                                  {SKILLS[u.requiresSkillLevel.skill].name} Level{' '}
                                  {u.requiresSkillLevel.level}
                                </span>
                              </div>
                            )}

                            {ev.reqUpgrade && (
                              <div
                                className={`m2-shop-req-line ${ev.missingUpgradeReq ? 'unmet' : 'met'}`}
                              >
                                <Gem size={11} color="#f5c85c" style={{ flexShrink: 0 }} />
                                <span>
                                  Purchase {SHOP_CATEGORY_MAP[ev.reqUpgrade.category]?.label} &rarr;{' '}
                                  {ev.reqUpgrade.name} in the Shop
                                </span>
                              </div>
                            )}

                            {/* Cost Pills */}
                            {!ev.maxed && (
                              <div className="m2-shop-costs-row">
                                <span
                                  className={`m2-shop-cost-pill mono ${state.spiritStones >= ev.stonesCost ? 'met' : 'unmet'}`}
                                  data-tooltip="Spirit Stones"
                                  data-tooltip-tone="gold"
                                >
                                  <Gem size={11} color="#f5c85c" />
                                  <span>
                                    {formatNumber(state.spiritStones)} / {formatNumber(ev.stonesCost)}
                                  </span>
                                </span>

                                {ev.itemCosts.map((ic) => {
                                  const itemDef = ITEMS[ic.itemId];
                                  const haveQty = state.inventory[ic.itemId] ?? 0;
                                  const met = haveQty >= ic.qty;
                                  return (
                                    <span
                                      key={ic.itemId}
                                      className={`m2-shop-cost-pill mono ${met ? 'met' : 'unmet'}`}
                                      data-tooltip={itemDef?.name ?? ic.itemId}
                                    >
                                      <ItemGlyph
                                        icon={itemDef?.icon ?? 'orb'}
                                        size={12}
                                        color={met ? '#4ade80' : '#fb923c'}
                                      />
                                      <span>
                                        {formatNumber(haveQty)} / {formatNumber(ic.qty)}
                                      </span>
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Bottom Buy Button */}
                        <button
                          type="button"
                          className={`m2-shop-buy-btn ${ev.maxed ? 'purchased' : canBuy ? 'ready' : ''}`}
                          disabled={!canBuy}
                          onClick={() => onBuyUpgrade(u.id, ev.effectiveQty)}
                        >
                          {ev.maxed ? (
                            <>
                              <Check size={13} /> Purchased
                            </>
                          ) : ev.effectiveQty > 1 ? (
                            `Buy ×${ev.effectiveQty}`
                          ) : (
                            'Buy'
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
