import React from 'react';
import { Lock, Play, Sparkles, Square, Stars } from 'lucide-react';
import { DIVINATION_OMEN_OFFERINGS } from '../data/breakthrough';
import { CONSTELLATIONS, getDivinationUpgradeCost } from '../data/divination';
import { ITEMS, RARITY_META } from '../data/items';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import {
  getActionModifiers,
  getDivinationBonuses,
  getSkillLevel,
} from '../engine/modifiers';
import {
  formatNumber,
  formatSecondsDecimal,
} from '../engine/xp';
import { useGame } from '../state/GameContext';
import { SkillHeader } from './SkillHeader';

export const DivinationView: React.FC = () => {
  const {
    state,
    onStartDivination,
    onUpgradeDivination,
    onAttuneDivinationOmen,
  } = useGame();

  const skillLevel = getSkillLevel(state, 'divination');
  const divBonuses = getDivinationBonuses(state);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SkillHeader skill="divination" />

      {/* Starlight Motes Balance + Total Active Star Modifiers */}
      <div
        className="panel"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          borderColor: 'rgba(167, 139, 250, 0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            className="item-icon-box"
            style={{ borderColor: 'rgba(167, 139, 250, 0.5)', background: 'rgba(167, 139, 250, 0.14)' }}
          >
            <Stars size={20} color="#c084fc" />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Starlight Motes</div>
            <div className="mono" style={{ fontSize: 19, fontWeight: 700, color: '#c084fc' }}>
              {formatNumber(state.starlightMotes)} Motes
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span className="badge jade">+{divBonuses.pathEssencePct}% Path Essence</span>
          <span className="badge azure">+{divBonuses.attackPct}% Attack</span>
          <span className="badge crimson">+{divBonuses.maxHpPct}% Max HP</span>
          <span className="badge gold">+{divBonuses.skillSpeedPct}% Skill Haste</span>
          <span className="badge gold">+{divBonuses.doubleYieldPct}% Double Yield</span>
          <span className="badge azure">+{divBonuses.preservationPct}% Preserve</span>
          <span className="badge violet">+{divBonuses.breakthroughPct}% Breakthrough</span>
          <span className="badge gold">+{divBonuses.combatLootPct}% Combat Loot</span>
        </div>
      </div>

      {/* Auspicious Omens (Breakthrough Chamber Slot 7 Consumables) */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="meta-row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13.5, color: '#c084fc' }}>
            <Sparkles size={15} /> Auspicious Omens (Breakthrough RNG Manipulation)
          </div>
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            Spend Starlight Motes to attune consumable Omens that grant a second roll on breakthrough failure.
          </span>
        </div>

        <div className="grid-cards">
          {DIVINATION_OMEN_OFFERINGS.filter((o) =>
            isWorldRealmUnlocked(state.worldRealm, o.worldRealm)
          ).map((offer) => {
            const item = ITEMS[offer.itemId];
            const rar = RARITY_META[item.rarity];
            const owned = state.inventory[offer.itemId] ?? 0;
            const lvlOk = skillLevel >= offer.levelReq;
            const canAfford = lvlOk && state.starlightMotes >= offer.moteCost;

            return (
              <div
                key={offer.itemId}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${rar.border}`,
                  background: 'var(--bg-inset)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div className="meta-row">
                  <strong style={{ fontSize: 13, color: rar.color }}>{item.name}</strong>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    Owned: {owned}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  {item.description}
                </p>
                <div className="meta-row" style={{ marginTop: 2 }}>
                  <span style={{ fontSize: 11, color: lvlOk ? 'var(--text-muted)' : 'var(--crimson-soft)' }}>
                    Divination Lv {offer.levelReq}
                  </span>
                  <button
                    type="button"
                    className={`btn btn-xs ${canAfford ? 'btn-gold' : ''}`}
                    disabled={!canAfford}
                    onClick={() => onAttuneDivinationOmen(offer.itemId)}
                  >
                    Attune ({offer.moteCost} Motes)
                  </button>
                </div>
                {offer.fateShard && (
                  <button className="btn btn-xs" disabled={!lvlOk || !state.inventory[offer.fateShard]}
                    onClick={() => onAttuneDivinationOmen(offer.itemId, true)}>
                    Attune with {ITEMS[offer.fateShard].name} ({state.inventory[offer.fateShard] ?? 0} owned)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2">
          {CONSTELLATIONS.filter((c) => isWorldRealmUnlocked(state.worldRealm, c.worldRealm)).map((c) => {
            const planeUnlocked = isWorldRealmUnlocked(state.worldRealm, c.worldRealm);
            const planeDef = WORLD_REALMS[c.worldRealm];
            const locked = !planeUnlocked || skillLevel < c.levelReq;
            const isActive =
              state.activeAction.type === 'divination' &&
              state.activeAction.constellationId === c.id;

            const mods = getActionModifiers(state, 'divination', c.id, c.baseIntervalMs);
            const xpGain = Math.round(c.xp * mods.xpMultiplier);
            const progressPct =
              isActive && state.activeAction.type === 'divination'
                ? Math.min(100, (state.activeAction.elapsedMs / mods.intervalMs) * 100)
                : 0;

            return (
              <div
                key={c.id}
                className="panel"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  opacity: locked ? 0.58 : 1,
                  borderColor: isActive ? c.accentColor : 'var(--border-subtle)',
                }}
              >
                <div className="panel-header" style={{ marginBottom: 0 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <h3 className="panel-title" style={{ color: c.accentColor }}>
                        <Stars size={16} color={c.accentColor} /> {c.name}
                      </h3>
                      <span
                        className="badge"
                        style={{ color: planeDef.color, borderColor: `${planeDef.color}45` }}
                      >
                        {planeDef.name.split(' ')[0]}
                      </span>
                    </div>
                    <p className="panel-subtitle">{c.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm ${isActive ? 'btn-crimson' : 'btn-jade'}`}
                    disabled={locked}
                    onClick={() => onStartDivination(c.id)}
                  >
                    {!planeUnlocked ? (
                      <>
                        <Lock size={12} /> {planeDef.name.split(' ')[0]}
                      </>
                    ) : locked ? (
                      <>
                        <Lock size={12} /> Lv {c.levelReq}
                      </>
                    ) : isActive ? (
                      <>
                        <Square size={11} /> Stop
                      </>
                    ) : (
                      <>
                        <Play size={11} /> Study
                      </>
                    )}
                  </button>
                </div>

                <div className="meta-row" style={{ fontSize: 12 }}>
                  <span>
                    +{formatNumber(xpGain)} XP •{' '}
                    <strong style={{ color: '#c084fc' }}>+{c.moteYield} Motes</strong>
                  </span>
                  <span className="mono">{formatSecondsDecimal(mods.intervalMs)}</span>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${progressPct}%`,
                      background: `linear-gradient(90deg, ${c.accentColor}88, ${c.accentColor})`,
                    }}
                  />
                </div>

                {c.rareGearDrops && c.rareGearDrops.length > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--gold)' }}>
                    Rare Gear: {ITEMS[c.rareGearDrops[0].itemId]?.name}
                  </div>
                )}

                {/* 3 Permanent Star Modifiers */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {c.modifiers.map((m) => {
                    const rank = state.divinationRanks[m.id] ?? 0;
                    const maxed = rank >= m.maxRank;
                    const cost = getDivinationUpgradeCost(m.moteCostBase, rank);
                    const canBuy = !locked && !maxed && state.starlightMotes >= cost;

                    return (
                      <div
                        key={m.id}
                        className="meta-row"
                        style={{
                          padding: '7px 10px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-inset)',
                          border: `1px solid ${rank > 0 ? `${c.accentColor}44` : 'var(--border-subtle)'}`,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                            {m.label}{' '}
                            <span style={{ color: c.accentColor }}>
                              +{rank * m.perRank}%
                            </span>
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                            Rank {rank} / {m.maxRank} (+{m.perRank}% per rank)
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`btn btn-xs ${canBuy ? 'btn-gold' : ''}`}
                          disabled={!canBuy}
                          onClick={() => onUpgradeDivination(m.id)}
                        >
                          {maxed ? 'Maxed' : `${formatNumber(cost)} Motes`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};
