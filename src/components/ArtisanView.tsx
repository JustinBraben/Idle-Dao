import React, { useMemo, useState } from 'react';
import {
  Clock,
  Gem,
  Hexagon,
  Lock,
  Play,
  RefreshCw,
  Square,
} from 'lucide-react';
import { FORMATION_ROLE_META, getCombatArrayAura } from '../data/combatAuras';
import { BLANK_ARRAY_PLATE_ID, CONSUMABLE_PLATE_BY_AURA, ITEMS, RARITY_META } from '../data/items';
import {
  DAO_PATHS,
  isWorldRealmUnlocked,
  WORLD_REALM_ORDER,
  WORLD_REALMS,
} from '../data/realms';
import { getRecipesBySkill } from '../data/recipes';
import { SKILLS } from '../data/skills';
import {
  computeFormationSwapRefund,
  getActionModifiers,
  getActiveLoadout,
  getArrayToolSlots,
  getEffectiveEngravingInputs,
  getFormationUsesRemaining,
  getOwnedSlottedArrayTools,
  getSkillLevel,
  resolveTargetEngravingToolId,
} from '../engine/modifiers';
import { hasIngredients } from '../engine/state';
import {
  formatNumber,
  formatSecondsDecimal,
} from '../engine/xp';
import { useGame } from '../state/GameContext';
import { ArtisanSkillId, WorldRealmId } from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

interface ArtisanViewProps {
  skill: ArtisanSkillId;
}

const SKILL_VERB: Record<ArtisanSkillId, string> = {
  cooking: 'Cook',
  forging: 'Forge',
  alchemy: 'Refine',
  inscription: 'Inscribe',
  arrays: 'Engrave',
  puppetry: 'Assemble',
};

export const ArtisanView: React.FC<ArtisanViewProps> = ({ skill }) => {
  const {
    state,
    onStartRecipe,
    onEquipItem,
    onEquipPill,
    onConsumeQiPill,
    onSelectEngravingTool,
    onSwapOutArrayToolFormation,
  } = useGame();
  const [realmFilter, setRealmFilter] = useState<'all' | WorldRealmId>('all');
  const [hoveredItem, setHoveredItem] = useState<HoveredDropState | null>(null);

  const skillLevel = getSkillLevel(state, skill);
  const isArraysSkill = skill === 'arrays';
  const ownedSlottedTools = useMemo(
    () => (isArraysSkill ? getOwnedSlottedArrayTools(state) : []),
    [isArraysSkill, state]
  );
  const targetEngravingToolId = isArraysSkill ? resolveTargetEngravingToolId(state) : null;
  const isBlankPlateTarget = targetEngravingToolId === BLANK_ARRAY_PLATE_ID;
  const blankPlateQty = state.inventory[BLANK_ARRAY_PLATE_ID] ?? 0;
  const targetEngravingTool =
    targetEngravingToolId && !isBlankPlateTarget ? ITEMS[targetEngravingToolId] : null;
  const targetEngravingSlots = useMemo(
    () =>
      targetEngravingToolId && !isBlankPlateTarget
        ? getArrayToolSlots(state, targetEngravingToolId)
        : [],
    [state, targetEngravingToolId, isBlankPlateTarget]
  );
  const equippedArrayToolId = getActiveLoadout(state).equipped.arrayPlate;
  const unlockedWorldRealms = useMemo(
    () => WORLD_REALM_ORDER.filter((wid) => isWorldRealmUnlocked(state.worldRealm, wid)),
    [state.worldRealm]
  );
  const effectiveRealmFilter =
    realmFilter === 'all' || isWorldRealmUnlocked(state.worldRealm, realmFilter)
      ? realmFilter
      : 'all';
  const recipes = useMemo(
    () =>
      getRecipesBySkill(skill).filter((r) => isWorldRealmUnlocked(state.worldRealm, r.worldRealm)),
    [skill, state.worldRealm]
  );

  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const r of recipes) {
      if (!seen.includes(r.subCategory)) seen.push(r.subCategory);
    }
    return seen;
  }, [recipes]);

  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0] ?? '');
  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : categories[0] ?? '';

  const filteredRecipes = useMemo(
    () =>
      recipes.filter(
        (r) =>
          r.subCategory === activeCategory &&
          (effectiveRealmFilter === 'all' || r.worldRealm === effectiveRealmFilter)
      ),
    [recipes, activeCategory, effectiveRealmFilter]
  );

  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(recipes[0]?.id ?? '');
  const selectedRecipe =
    filteredRecipes.find((r) => r.id === selectedRecipeId) ??
    recipes.find((r) => r.id === selectedRecipeId) ??
    filteredRecipes[0] ??
    recipes[0] ??
    null;

  // Which recipe is shown in the 4th "Creating" panel: the actively running one (if in this skill), else selected
  const activeAct = state.activeAction;
  const activeRunningRecipe =
    activeAct.type === skill && 'recipeId' in activeAct
      ? recipes.find((r) => r.id === activeAct.recipeId) ?? null
      : null;
  const creatingRecipe = activeRunningRecipe ?? selectedRecipe;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Top Realm Filter (only shown once Immortal/Divine realms are unlocked) */}
      {unlockedWorldRealms.length > 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${effectiveRealmFilter === 'all' ? 'active' : ''}`}
              onClick={() => setRealmFilter('all')}
            >
              All Realms
            </button>
            {unlockedWorldRealms.map((wid) => (
              <button
                key={wid}
                type="button"
                className={`tab-btn ${effectiveRealmFilter === wid ? 'active' : ''}`}
                onClick={() => setRealmFilter(wid)}
              >
                {WORLD_REALMS[wid].name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Array Tool Engraving Bench (Always visible in Array Engraving from Lv 1!) */}
      {isArraysSkill && (
        <section
          className="panel"
          style={{
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            borderColor: 'rgba(45, 212, 191, 0.35)',
          }}
        >
          <div className="meta-row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Hexagon size={16} color="var(--jade)" />
              <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
                Array Tool Engraving Bench
              </strong>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Select Blank Array Plates (forged in Artifact Forging) for 1-cast consumables, or any owned Slotted Array Tool (50% refund on swap)
              </span>
            </div>
          </div>

          {/* Target Selector Pills: Blank Array Plates + All Owned Slotted Array Tools */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-xs ${isBlankPlateTarget ? 'btn-jade' : ''}`}
              style={{
                padding: '5px 9px',
                fontSize: 11.5,
                borderColor: isBlankPlateTarget ? 'var(--jade)' : 'rgba(245, 200, 92, 0.4)',
                gap: 6,
              }}
              onClick={() => onSelectEngravingTool(BLANK_ARRAY_PLATE_ID)}
            >
              <ItemGlyph icon="array" size={13} color={isBlankPlateTarget ? '#ecfdf5' : '#f5c85c'} />
              <span style={{ color: isBlankPlateTarget ? '#ecfdf5' : '#f5c85c', fontWeight: 600 }}>
                Blank Array Plates
              </span>
              <span
                className="mono"
                style={{
                  fontSize: 10,
                  color: blankPlateQty > 0 ? '#fde68a' : '#fda4af',
                }}
              >
                ×{formatNumber(blankPlateQty)}
              </span>
              <span
                style={{
                  fontSize: 9,
                  padding: '1px 4px',
                  borderRadius: 3,
                  background: 'rgba(245, 200, 92, 0.16)',
                  color: '#fde68a',
                  fontWeight: 700,
                }}
              >
                1-Cast
              </span>
            </button>

            {ownedSlottedTools.map((tool) => {
              const rar = RARITY_META[tool.rarity];
              const isSel = targetEngravingToolId === tool.id;
              const isEq = equippedArrayToolId === tool.id;
              const tSlots = getArrayToolSlots(state, tool.id);
              const filled = tSlots.filter(Boolean).length;
              return (
                <button
                  key={tool.id}
                  type="button"
                  className={`btn btn-xs ${isSel ? 'btn-jade' : ''}`}
                  style={{
                    padding: '5px 9px',
                    fontSize: 11.5,
                    borderColor: isSel ? 'var(--jade)' : rar.border,
                    gap: 6,
                  }}
                  onClick={() => onSelectEngravingTool(tool.id)}
                >
                  <ItemGlyph icon={tool.icon} size={13} color={rar.color} />
                  <span style={{ color: isSel ? '#ecfdf5' : rar.color, fontWeight: 600 }}>
                    {tool.name}
                  </span>
                  <span className="mono" style={{ fontSize: 10, color: 'var(--gold)' }}>
                    {filled}/{tSlots.length}
                  </span>
                  {isEq && (
                    <span
                      style={{
                        fontSize: 9,
                        padding: '1px 4px',
                        borderRadius: 3,
                        background: 'rgba(52, 211, 153, 0.2)',
                        color: '#6ee7b7',
                        fontWeight: 700,
                      }}
                    >
                      Equipped
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Slotted Tool's 1-3 Formation Slots */}
          {!isBlankPlateTarget && targetEngravingTool && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.max(1, targetEngravingSlots.length)}, minmax(0, 1fr))`,
                gap: 8,
              }}
            >
              {targetEngravingSlots.map((slotEntry, idx) => {
                const aura = slotEntry ? getCombatArrayAura(slotEntry.auraId) : null;
                const roleMeta = aura ? FORMATION_ROLE_META[aura.role] : null;
                const refund =
                  slotEntry && aura
                    ? computeFormationSwapRefund(slotEntry.auraId, slotEntry.uses)
                    : [];
                const refundText =
                  refund.length > 0
                    ? refund
                        .map((r) => `${formatNumber(r.qty)}x ${ITEMS[r.itemId]?.name ?? r.itemId}`)
                        .join(', ')
                    : 'None';

                return (
                  <div
                    key={idx}
                    style={{
                      padding: '9px 10px',
                      borderRadius: 7,
                      background: aura ? `${aura.accentColor}12` : 'var(--bg-inset)',
                      border: `1px solid ${aura ? `${aura.accentColor}66` : 'var(--border-subtle)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div className="meta-row" style={{ gap: 6 }}>
                      <span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>
                        SLOT {idx + 1}
                      </span>
                      {roleMeta && (
                        <span
                          style={{
                            fontSize: 9,
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: 4,
                            color: roleMeta.color,
                            background: roleMeta.bg,
                            border: `1px solid ${roleMeta.border}`,
                          }}
                        >
                          {roleMeta.label}
                        </span>
                      )}
                    </div>

                    {aura && slotEntry ? (
                      <>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: aura.accentColor }}>
                          {aura.name}
                        </div>
                        <div className="meta-row" style={{ fontSize: 10.5 }}>
                          <span className="mono" style={{ color: '#fde68a', fontWeight: 700 }}>
                            {formatNumber(slotEntry.uses)} uses
                          </span>
                          <span className="mono" style={{ color: 'var(--text-muted)' }}>
                            -{aura.stoneDrainPerAttack} Stones/cast
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-xs"
                          style={{ marginTop: 2, fontSize: 10.5, color: '#fda4af', borderColor: 'rgba(251, 113, 133, 0.35)' }}
                          onClick={() => onSwapOutArrayToolFormation(targetEngravingTool.id, idx)}
                          data-tooltip={`Swap Out ${aura.name}`}
                          data-tooltip-sub={`Clears Slot ${idx + 1} and refunds 50% of remaining cost: ${refundText}`}
                          data-tooltip-tone="crimson"
                        >
                          <RefreshCw size={11} /> Swap Out (50% Refund)
                        </button>
                      </>
                    ) : (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', padding: '8px 0' }}>
                        Empty Slot - Engrave a Formation below to slot it here.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==============================================================
           MELVOR IDLE 2 4-COLUMN WORKBENCH
           [Choose Category] [Choose Recipe] [Selected] [Creating]
      ============================================================== */}
      <div className="m2-artisan-grid">
          {/* COLUMN 1: CHOOSE CATEGORY */}
          <section className="m2-panel-col">
            <div className="m2-ribbon">Choose Category</div>
            <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {categories.map((cat) => {
                const catRecipes = recipes.filter((r) => r.subCategory === cat);
                const unlockedCount = catRecipes.filter(
                  (r) =>
                    isWorldRealmUnlocked(state.worldRealm, r.worldRealm) &&
                    skillLevel >= r.levelReq
                ).length;
                const isSelected = activeCategory === cat;
                const sampleItem =
                  catRecipes[0] && catRecipes[0].outputItemId
                    ? ITEMS[catRecipes[0].outputItemId]
                    : null;
                const sampleAura =
                  catRecipes[0]?.engravesFormationId
                    ? getCombatArrayAura(catRecipes[0].engravesFormationId)
                    : null;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`m2-cat-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory(cat);
                      const first = recipes.find((r) => r.subCategory === cat);
                      if (first) setSelectedRecipeId(first.id);
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, width: '100%' }}>
                      <span style={{ display: 'inline-flex', flexShrink: 0 }}>
                        {sampleItem ? (
                          <ItemGlyph
                            icon={sampleItem.icon}
                            size={14}
                            color={isSelected ? '#6ee7b7' : RARITY_META[sampleItem.rarity].color}
                          />
                        ) : sampleAura ? (
                          <Hexagon
                            size={14}
                            color={isSelected ? '#6ee7b7' : sampleAura.accentColor}
                          />
                        ) : null}
                      </span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          minWidth: 0,
                        }}
                      >
                        {cat}
                      </span>
                    </div>
                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                      Unlocked: {unlockedCount} / {catRecipes.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* COLUMN 2: CHOOSE RECIPE (2-Column Card Grid) */}
          <section className="m2-panel-col">
            <div className="m2-ribbon">Choose Recipe</div>
            <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  textAlign: 'center',
                  padding: '5px 10px',
                  borderRadius: 6,
                  background: 'rgba(45, 212, 191, 0.14)',
                  border: '1px solid rgba(45, 212, 191, 0.35)',
                  color: 'var(--jade)',
                  fontWeight: 700,
                  fontSize: 12.5,
                }}
              >
                {activeCategory}
              </div>

              {filteredRecipes.length === 0 ? (
                <div style={{ padding: 26, textAlign: 'center', fontSize: 12.5, color: 'var(--text-muted)' }}>
                  No recipes match this realm filter.
                </div>
              ) : (
                <div className="m2-recipe-grid">
                  {filteredRecipes.map((rec) => {
                    const outItem = rec.outputItemId ? ITEMS[rec.outputItemId] : null;
                    const engravedAura = rec.engravesFormationId
                      ? getCombatArrayAura(rec.engravesFormationId)
                      : null;
                    const rar = outItem
                      ? RARITY_META[outItem.rarity]
                      : RARITY_META[
                          rec.worldRealm === 'divine'
                            ? 'divine'
                            : rec.worldRealm === 'immortal'
                              ? 'immortal'
                              : 'spirit'
                        ];
                    const accentCol = engravedAura ? engravedAura.accentColor : rar.color;
                    const planeUnlocked = isWorldRealmUnlocked(state.worldRealm, rec.worldRealm);
                    const planeDef = WORLD_REALMS[rec.worldRealm];
                    const locked = !planeUnlocked || skillLevel < rec.levelReq;
                    const isSelected = selectedRecipe?.id === rec.id;
                    const isRunning =
                      state.activeAction.type === skill && state.activeAction.recipeId === rec.id;
                    const mods = getActionModifiers(state, skill, rec.id, rec.baseIntervalMs);
                    const xpGain = Math.round(rec.xp * mods.xpMultiplier);

                    return (
                      <button
                        key={rec.id}
                        type="button"
                        className={`m2-recipe-card ${isSelected ? 'selected' : ''} ${isRunning ? 'running' : ''} ${locked ? 'locked' : ''}`}
                        onClick={() => setSelectedRecipeId(rec.id)}
                      >
                        {locked ? (
                          <div style={{ padding: '12px 4px', textAlign: 'center' }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: '#e06c53' }}>
                              <Lock size={11} style={{ marginRight: 4, verticalAlign: -1 }} />
                              {!planeUnlocked
                                ? planeDef.name
                                : `${SKILLS[skill].name} Lv ${rec.levelReq}`}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                              {rec.name}
                            </div>
                          </div>
                        ) : (
                          <>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                                <div
                                  className="item-icon-box sm"
                                  style={{ borderColor: rar.border, background: rar.bg, width: 26, height: 26, flexShrink: 0 }}
                                >
                                  {outItem ? (
                                    <ItemGlyph icon={outItem.icon} size={14} color={accentCol} />
                                  ) : (
                                    <Hexagon size={14} color={accentCol} />
                                  )}
                                </div>
                                <span
                                  style={{
                                    fontSize: 11.5,
                                    fontWeight: 600,
                                    color: accentCol,
                                    lineHeight: 1.2,
                                    overflowWrap: 'break-word',
                                  }}
                                >
                                  {rec.name}
                                </span>
                              </div>
                              <span className="mono" style={{ fontSize: 10.5, color: 'var(--jade)', flexShrink: 0 }}>
                                +{formatNumber(xpGain)}
                              </span>
                            </div>

                            {/* Compact Ingredient Count Badges (like Melvor 2!) */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {getEffectiveEngravingInputs(state, rec).map((ing) => {
                                const mat = ITEMS[ing.itemId];
                                const owned = state.inventory[ing.itemId] ?? 0;
                                const ok = owned >= ing.qty;
                                return (
                                  <span
                                    key={ing.itemId}
                                    className="mono"
                                    data-tooltip={mat.name}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                      padding: '2px 5px',
                                      borderRadius: 4,
                                      fontSize: 10.5,
                                      background: ok
                                        ? 'rgba(15, 118, 110, 0.25)'
                                        : 'rgba(153, 27, 27, 0.28)',
                                      color: ok ? '#a7f3d0' : '#fca5a5',
                                      border: `1px solid ${ok ? 'rgba(52,211,153,0.35)' : 'rgba(251,113,133,0.35)'}`,
                                    }}
                                  >
                                    <ItemGlyph
                                      icon={mat.icon}
                                      size={11}
                                      color={RARITY_META[mat.rarity].color}
                                    />
                                    {formatNumber(owned)}/{ing.qty}
                                  </span>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* COLUMN 3: SELECTED RECIPE DETAILS */}
          <section className="m2-panel-col">
            <div className="m2-ribbon">Selected</div>
            {selectedRecipe ? (
              (() => {
                const outItem = selectedRecipe.outputItemId
                  ? ITEMS[selectedRecipe.outputItemId]
                  : null;
                const engravedAura = selectedRecipe.engravesFormationId
                  ? getCombatArrayAura(selectedRecipe.engravesFormationId)
                  : null;
                const rar = outItem
                  ? RARITY_META[outItem.rarity]
                  : RARITY_META[
                      selectedRecipe.worldRealm === 'divine'
                        ? 'divine'
                        : selectedRecipe.worldRealm === 'immortal'
                          ? 'immortal'
                          : 'spirit'
                    ];
                const accentCol = engravedAura ? engravedAura.accentColor : rar.color;
                const mods = getActionModifiers(
                  state,
                  skill,
                  selectedRecipe.id,
                  selectedRecipe.baseIntervalMs
                );
                const engravedPlateItem =
                  selectedRecipe.engravesFormationId && isBlankPlateTarget
                    ? ITEMS[CONSUMABLE_PLATE_BY_AURA[selectedRecipe.engravesFormationId]] ?? null
                    : null;
                const xpGain = Math.round(selectedRecipe.xp * mods.xpMultiplier);
                const ownedOut = selectedRecipe.engravesFormationId
                  ? isBlankPlateTarget && engravedPlateItem
                    ? state.inventory[engravedPlateItem.id] ?? 0
                    : getFormationUsesRemaining(
                        state,
                        selectedRecipe.engravesFormationId,
                        targetEngravingToolId
                      )
                  : state.inventory[selectedRecipe.outputItemId] ?? 0;
                const effectiveSelectedInputs = getEffectiveEngravingInputs(state, selectedRecipe);
                const toolFullForSelected = Boolean(
                  selectedRecipe.engravesFormationId &&
                    !isBlankPlateTarget &&
                    targetEngravingTool &&
                    targetEngravingSlots.length > 0 &&
                    !targetEngravingSlots.some((s) => s?.auraId === selectedRecipe.engravesFormationId) &&
                    !targetEngravingSlots.some((s) => s === null)
                );
                const targetPathMeta = outItem?.qiGain
                  ? DAO_PATHS[outItem.qiPath ?? 'cultivation']
                  : null;
                const cleanItemDesc = outItem
                  ? outItem.description.replace(/\s*\(\s*[+-][^)]+\)/g, '').replace(/\s+\./g, '.').trim()
                  : '';

                return (
                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 11 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        className="item-icon-box"
                        style={{
                          borderColor: rar.border,
                          background: rar.bg,
                          cursor: outItem || engravedPlateItem ? 'help' : undefined,
                        }}
                        onMouseEnter={(e) => {
                          const targetId = outItem?.id ?? engravedPlateItem?.id;
                          if (!targetId) return;
                          setHoveredItem({
                            itemId: targetId,
                            anchorRect: e.currentTarget.getBoundingClientRect(),
                          });
                        }}
                        onMouseLeave={() => setHoveredItem(null)}
                      >
                        {outItem ? (
                          <ItemGlyph icon={outItem.icon} size={20} color={accentCol} />
                        ) : (
                          <Hexagon size={20} color={accentCol} />
                        )}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: accentCol }}>
                          {outItem ? outItem.name : engravedAura?.name ?? selectedRecipe.name}
                        </div>
                        <div style={{ display: 'flex', gap: 8, fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                          {outItem ? (
                            <span className="mono" style={{ color: 'var(--gold)' }}>
                              <Gem size={10} style={{ verticalAlign: -1 }} /> {outItem.sellValue}
                            </span>
                          ) : (
                            <span className="mono" style={{ color: 'var(--gold)' }}>
                              +1 Use / Engraving
                            </span>
                          )}
                          <span className="mono" style={{ color: 'var(--jade)' }}>
                            +{formatNumber(xpGain)} XP
                          </span>
                          <span className="mono">
                            <Clock size={10} style={{ verticalAlign: -1 }} /> {formatSecondsDecimal(mods.intervalMs)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      {outItem
                        ? cleanItemDesc
                        : isBlankPlateTarget
                          ? `${engravedAura?.description ?? ''} Consumes 1 Blank Array Plate to craft ${engravedPlateItem?.name ?? 'a 1-cast Array Plate'} (Requires Formations Lv ${engravedAura?.levelReq ?? 1}).`
                          : `${engravedAura?.description ?? ''} Each engraving adds +1 use onto ${targetEngravingTool ? targetEngravingTool.name : 'your chosen Slotted Array Tool'} (Requires Formations Lv ${engravedAura?.levelReq ?? 1}).`}
                    </p>

                    {toolFullForSelected && targetEngravingTool && (
                      <div
                        style={{
                          padding: '8px 9px',
                          borderRadius: 6,
                          background: 'rgba(251, 146, 60, 0.1)',
                          border: '1px solid rgba(251, 146, 60, 0.4)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 5,
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#fdba74' }}>
                          {targetEngravingTool.name} slots are full ({targetEngravingSlots.length}/{targetEngravingSlots.length})
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                          Swap out a slotted Formation below (50% material refund) to engrave {engravedAura?.name}:
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {targetEngravingSlots.map((slotEntry, idx) => {
                            const existingAura = slotEntry
                              ? getCombatArrayAura(slotEntry.auraId)
                              : null;
                            if (!slotEntry || !existingAura) return null;
                            return (
                              <button
                                key={idx}
                                type="button"
                                className="btn btn-xs"
                                style={{ justifyContent: 'space-between', fontSize: 10.5 }}
                                onClick={() =>
                                  onSwapOutArrayToolFormation(targetEngravingTool.id, idx)
                                }
                              >
                                <span>
                                  Swap Slot {idx + 1}: {existingAura.name} ({formatNumber(slotEntry.uses)} uses)
                                </span>
                                <span style={{ color: '#6ee7b7' }}>50% Refund</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Item / Formation Badges */}
                    {(engravedAura ||
                      outItem?.arrayToolType ||
                      outItem?.healAmount ||
                      outItem?.qiGain ||
                      outItem?.breakthroughBonus ||
                      outItem?.stats) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {engravedAura && (
                          <span
                            className="badge"
                            style={{
                              color: FORMATION_ROLE_META[engravedAura.role].color,
                              background: FORMATION_ROLE_META[engravedAura.role].bg,
                              borderColor: FORMATION_ROLE_META[engravedAura.role].border,
                            }}
                          >
                            {FORMATION_ROLE_META[engravedAura.role].label}
                          </span>
                        )}
                        {engravedAura && (
                          <span className="badge gold">
                            Engraved Uses: {formatNumber(ownedOut)}
                          </span>
                        )}
                        {engravedAura && (
                          <span className="badge gold">
                            -{engravedAura.stoneDrainPerAttack} Stones / Cast
                          </span>
                        )}
                        {engravedAura && (
                          <span className="badge jade">
                            +{engravedAura.xpPerDrain} Formations XP / Cast
                          </span>
                        )}
                        {outItem?.arrayToolType === 'consumable_plate' && (
                          <span className="badge gold">1-Cast Consumable Plate</span>
                        )}
                        {outItem?.arrayToolType === 'slotted_tool' && outItem.formationSlots && (
                          <span className="badge jade">
                            {outItem.formationSlots} Formation Slot{outItem.formationSlots === 1 ? '' : 's'}
                          </span>
                        )}
                        {outItem?.stats?.formationPreservationPct && (
                          <span className="badge gold">
                            +{outItem.stats.formationPreservationPct}% Formation Preserve
                          </span>
                        )}
                        {outItem?.healAmount && <span className="badge jade">+{outItem.healAmount} HP</span>}
                        {outItem?.qiGain && targetPathMeta && (
                          <span className="badge violet">
                            +{formatNumber(outItem.qiGain)} {targetPathMeta.essenceName}
                          </span>
                        )}
                        {outItem?.breakthroughBonus && (
                          <span className="badge gold">+{outItem.breakthroughBonus}% BT</span>
                        )}
                        {outItem?.stats?.attack && <span className="badge azure">+{outItem.stats.attack} Atk</span>}
                        {outItem?.stats?.strength && <span className="badge gold">+{outItem.stats.strength} Might</span>}
                        {outItem?.stats?.defense && <span className="badge jade">+{outItem.stats.defense} Armor</span>}
                        {outItem?.stats?.damageReduction && (
                          <span className="badge jade">+{outItem.stats.damageReduction}% DR</span>
                        )}
                        {outItem?.stats?.maxHp && <span className="badge crimson">+{outItem.stats.maxHp} HP</span>}
                        {outItem?.stats?.puppetBonusDamage && (
                          <span className="badge gold">+{outItem.stats.puppetBonusDamage} Companion Dmg</span>
                        )}
                        {outItem?.stats?.skillSpeedBonus && (
                          <span className="badge jade">+{outItem.stats.skillSpeedBonus}% Haste</span>
                        )}
                        {outItem?.stats?.doubleYieldBonus && (
                          <span className="badge gold">+{outItem.stats.doubleYieldBonus}% Double</span>
                        )}
                        {outItem?.stats?.meditationQiBonus && (
                          <span className="badge violet">+{outItem.stats.meditationQiBonus}% Essence</span>
                        )}
                      </div>
                    )}

                    {/* Input Table */}
                    <div>
                      <div className="meta-row" style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                        <span>Input</span>
                        <span>Qty / You Have</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {effectiveSelectedInputs.map((ing) => {
                          const mat = ITEMS[ing.itemId];
                          const owned = state.inventory[ing.itemId] ?? 0;
                          const ok = owned >= ing.qty;
                          return (
                            <div
                              key={ing.itemId}
                              className="meta-row"
                              style={{
                                padding: '6px 8px',
                                borderRadius: 5,
                                background: 'var(--bg-inset)',
                                border: '1px solid var(--border-subtle)',
                                fontSize: 11.5,
                                cursor: 'help',
                              }}
                              onMouseEnter={(e) =>
                                setHoveredItem({
                                  itemId: ing.itemId,
                                  anchorRect: e.currentTarget.getBoundingClientRect(),
                                })
                              }
                              onMouseLeave={() => setHoveredItem(null)}
                            >
                              <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                                <ItemGlyph icon={mat.icon} size={13} color={RARITY_META[mat.rarity].color} />
                                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {mat.name}
                                </span>
                              </span>
                              <span className="mono" style={{ color: ok ? 'var(--emerald)' : 'var(--crimson-soft)', fontWeight: 600 }}>
                                {ing.qty} / {formatNumber(owned)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Output Table */}
                    <div>
                      <div className="meta-row" style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
                        <span>Output</span>
                        <span>{engravedAura && !isBlankPlateTarget ? 'Uses / Slotted' : 'Qty / Owned'}</span>
                      </div>
                      <div
                        className="meta-row"
                        style={{
                          padding: '6px 8px',
                          borderRadius: 5,
                          background: 'var(--bg-inset)',
                          border: '1px solid var(--border-subtle)',
                          fontSize: 11.5,
                          cursor: outItem || engravedPlateItem ? 'help' : undefined,
                        }}
                        onMouseEnter={(e) => {
                          const targetId = outItem?.id ?? engravedPlateItem?.id;
                          if (!targetId) return;
                          setHoveredItem({
                            itemId: targetId,
                            anchorRect: e.currentTarget.getBoundingClientRect(),
                          });
                        }}
                        onMouseLeave={() => setHoveredItem(null)}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: accentCol, fontWeight: 600 }}>
                          {outItem ? (
                            <ItemGlyph icon={outItem.icon} size={13} color={accentCol} />
                          ) : engravedPlateItem ? (
                            <ItemGlyph icon={engravedPlateItem.icon} size={13} color={accentCol} />
                          ) : (
                            <Hexagon size={13} color={accentCol} />
                          )}
                          {outItem
                            ? outItem.name
                            : engravedPlateItem
                              ? engravedPlateItem.name
                              : `${engravedAura?.name ?? selectedRecipe.name} Use`}
                        </span>
                        <span className="mono">
                          +{selectedRecipe.outputQty} ({formatNumber(ownedOut)})
                        </span>
                      </div>
                    </div>

                    {/* Quick Equip / Use Actions */}
                    {engravedPlateItem && ownedOut > 0 && (
                      <button
                        type="button"
                        className="btn btn-xs btn-gold"
                        onClick={() => onEquipItem(engravedPlateItem.id)}
                      >
                        Equip {engravedPlateItem.name}
                      </button>
                    )}
                    {outItem && ownedOut > 0 && (outItem.slot || outItem.category === 'array' || outItem.category === 'puppet') && (
                      <button
                        type="button"
                        className="btn btn-xs btn-gold"
                        onClick={() => onEquipItem(outItem.id)}
                      >
                        Equip {outItem.name}
                      </button>
                    )}
                    {outItem && ownedOut > 0 && (outItem.category === 'food' || outItem.category === 'healing_pill') && (
                      <button
                        type="button"
                        className="btn btn-xs btn-jade"
                        onClick={() => onEquipPill(outItem.id)}
                      >
                        Equip to Combat Healing Pouch
                      </button>
                    )}
                    {outItem && ownedOut > 0 && outItem.category === 'cultivation_pill' && (
                      <button
                        type="button"
                        className="btn btn-xs btn-gold"
                        onClick={() => onConsumeQiPill(outItem.id, 1)}
                      >
                        Consume 1 Essence Pill
                      </button>
                    )}
                  </div>
                );
              })()
            ) : (
              <div style={{ padding: 20, fontSize: 12, color: 'var(--text-muted)' }}>
                Select a recipe to inspect.
              </div>
            )}
          </section>

          {/* COLUMN 4: CREATING PANEL (Melvor 2 Green/Jade Active Card!) */}
          <section className="m2-creating-panel">
            <div className="m2-ribbon">Creating</div>
            {creatingRecipe ? (
              (() => {
                const targetRecipe = selectedRecipe ?? creatingRecipe;
                const isRunningSelected =
                  state.activeAction.type === skill &&
                  state.activeAction.recipeId === targetRecipe.id;
                const displayRec = isRunningSelected
                  ? targetRecipe
                  : activeRunningRecipe ?? targetRecipe;
                const isActuallyRunning =
                  state.activeAction.type === skill &&
                  state.activeAction.recipeId === displayRec.id;

                const outItem = displayRec.outputItemId ? ITEMS[displayRec.outputItemId] : null;
                const displayAura = displayRec.engravesFormationId
                  ? getCombatArrayAura(displayRec.engravesFormationId)
                  : null;
                const rar = outItem
                  ? RARITY_META[outItem.rarity]
                  : RARITY_META[
                      displayRec.worldRealm === 'divine'
                        ? 'divine'
                        : displayRec.worldRealm === 'immortal'
                          ? 'immortal'
                          : 'spirit'
                    ];
                const displayAccent = displayAura ? displayAura.accentColor : rar.color;
                const planeUnlocked = isWorldRealmUnlocked(state.worldRealm, displayRec.worldRealm);
                const locked = !planeUnlocked || skillLevel < displayRec.levelReq;
                const canCraft =
                  !locked &&
                  hasIngredients(state.inventory, getEffectiveEngravingInputs(state, displayRec));
                const mods = getActionModifiers(state, skill, displayRec.id, displayRec.baseIntervalMs);
                const xpGain = Math.round(displayRec.xp * mods.xpMultiplier);
                const progressPct =
                  isActuallyRunning && state.activeAction.type === skill
                    ? Math.min(100, (state.activeAction.elapsedMs / mods.intervalMs) * 100)
                    : 0;

                const selectedCanCraft =
                  selectedRecipe &&
                  isWorldRealmUnlocked(state.worldRealm, selectedRecipe.worldRealm) &&
                  skillLevel >= selectedRecipe.levelReq &&
                  hasIngredients(
                    state.inventory,
                    getEffectiveEngravingInputs(state, selectedRecipe)
                  );

                return (
                  <div style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 11 }}>
                    <div
                      style={{
                        textAlign: 'center',
                        padding: '6px 8px',
                        borderRadius: 6,
                        background: 'rgba(15, 118, 110, 0.35)',
                        border: '1px solid rgba(45, 212, 191, 0.4)',
                        fontWeight: 700,
                        fontSize: 13,
                        color: '#ecfdf5',
                      }}
                    >
                      {displayRec.name}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'center', gap: 12, fontSize: 11.5 }}>
                      <span className="mono" style={{ color: 'var(--gold)' }}>
                        {outItem
                          ? `Value: ${outItem.sellValue}`
                          : isBlankPlateTarget && displayRec.engravesFormationId
                            ? `Plates: ${formatNumber(
                                state.inventory[
                                  CONSUMABLE_PLATE_BY_AURA[displayRec.engravesFormationId]
                                ] ?? 0
                              )}`
                            : `Uses: ${formatNumber(
                                getFormationUsesRemaining(
                                  state,
                                  displayRec.engravesFormationId!,
                                  targetEngravingToolId
                                )
                              )}`}
                      </span>
                      <span className="mono" style={{ color: '#6ee7b7' }}>
                        +{formatNumber(xpGain)} XP
                      </span>
                    </div>

                    {/* Circular Item Emblem */}
                    <div className="m2-creating-circle" style={{ borderColor: rar.border }}>
                      {outItem ? (
                        <ItemGlyph icon={outItem.icon} size={40} color={displayAccent} />
                      ) : (
                        <Hexagon size={40} color={displayAccent} />
                      )}
                    </div>

                    {/* Live Progress Bar & Cycle Time */}
                    <div>
                      <div className="progress-track lg">
                        <div className="progress-fill jade" style={{ width: `${progressPct}%` }} />
                      </div>
                      <div className="meta-row" style={{ marginTop: 5, fontSize: 11 }}>
                        <span style={{ color: '#a7f3d0' }}>
                          {isActuallyRunning ? 'Crafting...' : 'Ready'}
                        </span>
                        <span className="mono">{formatSecondsDecimal(mods.intervalMs)}</span>
                      </div>
                    </div>

                    {/* Modifiers Summary */}
                    <div className="grid-2" style={{ gap: 6 }}>
                      <div className="stat-box" style={{ padding: '7px 8px' }}>
                        <div className="stat-label" style={{ fontSize: 9.5 }}>Preserve</div>
                        <div className="stat-value" style={{ fontSize: 13, color: 'var(--gold)' }}>
                          {Math.round(mods.preservationChance * 100)}%
                        </div>
                      </div>
                      <div className="stat-box" style={{ padding: '7px 8px' }}>
                        <div className="stat-label" style={{ fontSize: 9.5 }}>Double</div>
                        <div className="stat-value" style={{ fontSize: 13, color: 'var(--jade)' }}>
                          {Math.round(mods.doubleYieldChance * 100)}%
                        </div>
                      </div>
                    </div>

                    {/* Action Button(s) */}
                    {isActuallyRunning ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-crimson"
                          style={{ width: '100%' }}
                          onClick={() => onStartRecipe(skill, displayRec.id)}
                        >
                          <Square size={13} /> Stop
                        </button>
                        {selectedRecipe && selectedRecipe.id !== displayRec.id && (
                          <button
                            type="button"
                            className="btn btn-sm btn-jade"
                            disabled={!selectedCanCraft}
                            onClick={() => onStartRecipe(skill, selectedRecipe.id)}
                          >
                            <Play size={12} /> Switch to {selectedRecipe.name}
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-jade"
                        style={{ width: '100%' }}
                        disabled={!canCraft}
                        onClick={() => onStartRecipe(skill, displayRec.id)}
                      >
                        {!planeUnlocked ? (
                          <>
                            <Lock size={13} /> Ascend Realm
                          </>
                        ) : locked ? (
                          <>
                            <Lock size={13} /> Lv {displayRec.levelReq} Req
                          </>
                        ) : !canCraft ? (
                          'Missing Materials'
                        ) : (
                          <>
                            <Play size={13} /> {SKILL_VERB[skill]}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })()
            ) : null}
          </section>
      </div>
      <ItemHoverTooltip hovered={hoveredItem} state={state} />
    </div>
  );
};
