import React, { useState } from 'react';
import { Lock, Play, Sparkles, Sprout, Square } from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import {
  isWorldRealmUnlocked,
  WORLD_REALM_ORDER,
  WORLD_REALMS,
} from '../data/realms';
import { getGatheringActions, SKILLS } from '../data/skills';
import { getActionModifiers, getSkillLevel } from '../engine/modifiers';
import {
  formatNumber,
  formatSecondsDecimal,
} from '../engine/xp';
import { useGame } from '../state/GameContext';
import { GatheringSkillId, WorldRealmId } from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';
import { SkillHeader } from './SkillHeader';

interface GatheringViewProps {
  skill: GatheringSkillId;
}

export const GatheringView: React.FC<GatheringViewProps> = ({ skill }) => {
  const { state, onStartGathering } = useGame();
  const [realmFilter, setRealmFilter] = useState<'all' | WorldRealmId>('all');
  const [hoveredItem, setHoveredItem] = useState<HoveredDropState | null>(null);

  const skillLevel = getSkillLevel(state, skill);
  const unlockedWorldRealms = WORLD_REALM_ORDER.filter((wid) =>
    isWorldRealmUnlocked(state.worldRealm, wid)
  );
  const effectiveRealmFilter =
    realmFilter === 'all' || isWorldRealmUnlocked(state.worldRealm, realmFilter)
      ? realmFilter
      : 'all';
  const actions = getGatheringActions(skill).filter(
    (a) =>
      isWorldRealmUnlocked(state.worldRealm, a.worldRealm) &&
      (effectiveRealmFilter === 'all' || a.worldRealm === effectiveRealmFilter)
  );

  const verb = skill === 'fishing' ? 'Fish' : skill === 'mining' ? 'Mine' : 'Gather';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SkillHeader skill={skill} />

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
          <Sparkles size={13} color={SKILLS[skill].accentColor} />
          {SKILLS[skill].name} Nodes
        </span>

        {unlockedWorldRealms.length > 1 && (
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
        )}
      </div>

      <div className="grid-cards">
          {actions.map((act) => {
            const planeUnlocked = isWorldRealmUnlocked(state.worldRealm, act.worldRealm);
            const planeDef = WORLD_REALMS[act.worldRealm];
            const locked = !planeUnlocked || skillLevel < act.levelReq;
            const isActive =
              state.activeAction.type === skill && state.activeAction.actionId === act.id;

            const item = ITEMS[act.itemId];
            const rarity = RARITY_META[item.rarity];
            const owned = state.inventory[act.itemId] ?? 0;

            const mods = getActionModifiers(state, skill, act.id, act.baseIntervalMs);
            const xpGain = Math.round(act.xp * mods.xpMultiplier);
            const itemsPerHr = Math.round(
              (3_600_000 / mods.intervalMs) * (1 + mods.doubleYieldChance)
            );

            const progressPct =
              isActive && state.activeAction.type === skill
                ? Math.min(100, (state.activeAction.elapsedMs / mods.intervalMs) * 100)
                : 0;

            return (
              <div
                key={act.id}
                className={`action-card ${isActive ? 'active' : ''} ${locked ? 'locked' : ''}`}
                onClick={() => {
                  if (!locked) onStartGathering(skill, act.id);
                }}
              >
                <div className="action-card-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div
                      className="item-icon-box"
                      style={{
                        borderColor: rarity.border,
                        background: rarity.bg,
                        color: rarity.color,
                        cursor: 'help',
                      }}
                      onMouseEnter={(e) =>
                        setHoveredItem({
                          itemId: item.id,
                          anchorRect: e.currentTarget.getBoundingClientRect(),
                        })
                      }
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      <ItemGlyph icon={item.icon} size={19} color={rarity.color} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h3 className="action-card-title" style={{ color: rarity.color }}>
                        {item.name}
                      </h3>
                      <div className="action-card-sub">
                        {act.name} • <span style={{ color: planeDef.color }}>{planeDef.name}</span>
                      </div>
                    </div>
                  </div>

                  <span className={`badge ${isActive ? 'jade' : ''}`}>
                    {!planeUnlocked ? (
                      <>
                        <Lock size={11} /> {planeDef.name.split(' ')[0]}
                      </>
                    ) : locked ? (
                      <>
                        <Lock size={11} /> Lv {act.levelReq}
                      </>
                    ) : isActive ? (
                      <>
                        <Square size={10} /> Active
                      </>
                    ) : (
                      <>
                        <Play size={10} /> {verb}
                      </>
                    )}
                  </span>
                </div>

                {!planeUnlocked && (
                  <div className="badge gold" style={{ alignSelf: 'flex-start' }}>
                    Ascend to {planeDef.name} to unlock
                  </div>
                )}

                <div className="meta-row">
                  <span>
                    +{formatNumber(xpGain)} XP •{' '}
                    <span style={{ color: 'var(--jade)' }}>~{formatNumber(itemsPerHr)}/hr</span>
                  </span>
                  <span className="mono">{formatSecondsDecimal(mods.intervalMs)}</span>
                </div>

                <div className="meta-row" style={{ fontSize: 11.5 }}>
                  <span>
                    Owned:{' '}
                    <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                      {formatNumber(owned)}
                    </strong>
                  </span>
                  <span>
                    Double:{' '}
                    <strong className="mono" style={{ color: 'var(--gold)' }}>
                      {Math.round(mods.doubleYieldChance * 100)}%
                    </strong>
                  </span>
                </div>

                {act.seedDrop && (
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--emerald)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      alignSelf: 'flex-start',
                      cursor: 'help',
                    }}
                    onMouseEnter={(e) =>
                      setHoveredItem({
                        itemId: act.seedDrop!.itemId,
                        anchorRect: e.currentTarget.getBoundingClientRect(),
                        dropChanceLabel: `${Math.round(act.seedDrop!.chance * 100)}%`,
                      })
                    }
                    onMouseLeave={() => setHoveredItem(null)}
                  >
                    <Sprout size={12} /> {Math.round(act.seedDrop.chance * 100)}% Seed Drop:{' '}
                    {ITEMS[act.seedDrop.itemId]?.name}
                  </div>
                )}

                {act.rareGearDrops && act.rareGearDrops.length > 0 && (
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--gold)',
                      alignSelf: 'flex-start',
                      cursor: 'help',
                    }}
                    onMouseEnter={(e) =>
                      setHoveredItem({
                        itemId: act.rareGearDrops![0].itemId,
                        anchorRect: e.currentTarget.getBoundingClientRect(),
                        dropChanceLabel: `${(act.rareGearDrops![0].chance * 100).toFixed(2)}%`,
                      })
                    }
                    onMouseLeave={() => setHoveredItem(null)}
                  >
                    Rare Gear: {ITEMS[act.rareGearDrops[0].itemId]?.name}
                  </div>
                )}

                <div className="progress-track">
                  <div className="progress-fill jade" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            );
          })}
      </div>
      <ItemHoverTooltip hovered={hoveredItem} state={state} />
    </div>
  );
};
