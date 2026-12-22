import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Crown,
  Flame,
  Heart,
  Hexagon,
  Lock,
  Sparkles,
  Square,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { ITEMS, RARITY_META } from '../data/items';
import { WORLD_REALMS } from '../data/realms';
import { SKILLS } from '../data/skills';
import {
  computeHitChance,
  computeMonsterMaxHit,
} from '../engine/modifiers';
import { formatNumber, formatSecondsDecimal } from '../engine/xp';
import { useGame } from '../state/GameContext';
import { CombatZoneDef, MonsterDef, WeaponStyle } from '../types/game';
import { ItemGlyph, SkillIcon } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

interface MonsterInspectorModalProps {
  monster: MonsterDef;
  zone: CombatZoneDef;
  zoneUnlocked: boolean;
  onClose: () => void;
  onFightMonster: (monsterId: string, zoneId: string) => void;
}

const STYLE_INFO: Record<
  WeaponStyle,
  { label: string; stance: string; color: string }
> = {
  physical: { label: 'Physical', stance: 'Aggressive', color: '#f59e0b' },
  qi: { label: 'Qi Arts', stance: 'Channeling', color: '#38bdf8' },
  talisman: { label: 'Invocation', stance: 'Accurate', color: '#fb923c' },
};

const ELEMENT_COLORS: Record<string, string> = {
  Earth: '#a3e635',
  Wind: '#2dd4bf',
  Illusion: '#c084fc',
  Venom: '#4ade80',
  'Sword Qi': '#60a5fa',
  Fire: '#fb923c',
  Blood: '#fb7185',
  Wood: '#34d399',
  Array: '#2dd4bf',
  Metal: '#cbd5e1',
  Spirit: '#e879f9',
  Jade: '#34d399',
  Thunder: '#facc15',
  Void: '#a78bfa',
  Starlight: '#38bdf8',
  'Blood-Star': '#f43f5e',
  Chaos: '#fb7185',
  'Endless Dao': '#fde68a',
  Neutral: '#94a3b8',
};

function formatDropPctPrecise(chance: number): string {
  const pct = chance * 100;
  if (pct >= 10) return `${pct.toFixed(2)}%`;
  if (pct >= 1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(3)}%`;
}

function formatDropQuantity(min: number, max: number): string {
  return min === max ? min.toLocaleString() : `${min.toLocaleString()}–${max.toLocaleString()}`;
}

export const MonsterInspectorModal: React.FC<MonsterInspectorModalProps> = ({
  monster,
  zone,
  zoneUnlocked,
  onClose,
  onFightMonster,
}) => {
  const { state, combatStats: playerStats } = useGame();
  const [attacksOpen, setAttacksOpen] = useState(true);
  const [passivesOpen, setPassivesOpen] = useState(true);
  const [dropsOpen, setDropsOpen] = useState(true);
  const [hoveredDrop, setHoveredDrop] = useState<HoveredDropState | null>(null);

  const activeCombat = state.activeAction.type === 'combat' ? state.activeAction.combat : null;
  const isFighting = activeCombat?.monsterId === monster.id;

  const style: WeaponStyle = monster.enemyStyle ?? 'physical';
  const styleMeta = STYLE_INFO[style];
  const elementName = monster.element ?? 'Neutral';
  const elColor = ELEMENT_COLORS[elementName] ?? zone.themeColor;

  const maxHit = computeMonsterMaxHit(monster.strength);
  const minHit = Math.max(1, Math.round(maxHit * 0.35));
  const specialMaxHit = Math.max(maxHit + 1, Math.round(maxHit * 1.15));
  const accuracyRating = Math.round(monster.attack * 25);
  const enemyHitChance = Math.round(computeHitChance(monster.attack, playerStats.defense) * 100);
  const playerHitChance = Math.round(computeHitChance(playerStats.attack, monster.defense) * 100);
  const powerRating = Math.round(monster.strength * 20);

  // Style-aligned defensive evasions (purely informative breakdown anchored to monster.defense)
  const baseEv = Math.round(monster.defense * 24);
  const physEv = Math.round(baseEv * (style === 'physical' ? 1.12 : 0.96));
  const qiEv = Math.round(baseEv * (style === 'qi' ? 1.15 : 0.95));
  const invEv = Math.round(baseEv * (style === 'talisman' ? 1.14 : 0.94));

  const slainCount = state.stats.monsterKills[monster.id] ?? 0;

  return (
    <div className="modal-backdrop m2-inspector-backdrop" onClick={onClose}>
      <div className="m2-inspector-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="m2-inspector-close-btn"
          onClick={onClose}
          aria-label="Close Monster Stats & Drops"
          data-tooltip="Close"
        >
          <X size={17} />
        </button>

        <div className="m2-inspector-grid">
          {/* ============================================================
              COLUMN 1: LEFT MONSTER SHOWCASE CARD (Matches Melvor 2 Image 2!)
          ============================================================ */}
          <div className="m2-inspector-left-col">
            <div
              className="m2-inspector-art-card"
              style={{
                borderColor: monster.isBoss ? 'rgba(245, 200, 92, 0.55)' : `${elColor}44`,
                background: `radial-gradient(circle at 50% 42%, ${elColor}24 0%, #131820 72%)`,
              }}
            >
              {/* Top-left compact stat icon badges (matching exact Combat sidebar skill icons & colors) */}
              <div className="m2-inspector-corner-stats">
                <div className="m2-corner-stat" data-tooltip="Fortitude (Defense)">
                  <SkillIcon skill="fortitude" size={13} color={SKILLS.fortitude.accentColor} />
                  <span className="mono">{monster.defense}</span>
                </div>
                <div className="m2-corner-stat" data-tooltip="Might (Physical)">
                  <SkillIcon skill="might" size={13} color={SKILLS.might.accentColor} />
                  <span className="mono">{style === 'physical' ? monster.strength : Math.max(1, Math.round(monster.strength * 0.45))}</span>
                </div>
                <div className="m2-corner-stat" data-tooltip="Qi Arts">
                  <SkillIcon skill="qiArts" size={13} color={SKILLS.qiArts.accentColor} />
                  <span className="mono">{style === 'qi' ? monster.strength : Math.max(1, Math.round(monster.strength * 0.4))}</span>
                </div>
                <div className="m2-corner-stat" data-tooltip="Invocation">
                  <SkillIcon skill="invocation" size={13} color={SKILLS.invocation.accentColor} />
                  <span className="mono">{style === 'talisman' ? monster.strength : Math.max(1, Math.round(monster.strength * 0.35))}</span>
                </div>
                <div className="m2-corner-stat" data-tooltip="Vitality">
                  <SkillIcon skill="vitality" size={13} color={SKILLS.vitality.accentColor} />
                  <span className="mono">{Math.max(1, Math.round(monster.maxHp / 10))}</span>
                </div>
              </div>

              {/* Large Stylized Xianxia Monster Sigil */}
              <div className="m2-inspector-artwork">
                <svg
                  viewBox="0 0 220 220"
                  width="184"
                  height="184"
                  aria-hidden="true"
                  className="m2-inspector-sigil-svg"
                >
                  <defs>
                    <radialGradient id={`insp-glow-${monster.id}`} cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={elColor} stopOpacity="0.38" />
                      <stop offset="100%" stopColor={elColor} stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <circle cx="110" cy="110" r="92" fill={`url(#insp-glow-${monster.id})`} />
                  <polygon
                    points="110,16 190,62 190,158 110,204 30,158 30,62"
                    fill="rgba(10, 14, 21, 0.55)"
                    stroke={monster.isBoss ? '#f5c85c' : elColor}
                    strokeWidth="2.2"
                  />
                  <polygon
                    points="110,32 176,70 176,150 110,188 44,150 44,70"
                    fill="none"
                    stroke={elColor}
                    strokeWidth="1.2"
                    strokeDasharray="6 4"
                    opacity="0.7"
                  />
                  <circle
                    cx="110"
                    cy="110"
                    r="54"
                    fill="rgba(14, 20, 29, 0.78)"
                    stroke={monster.isBoss ? '#fde68a' : elColor}
                    strokeWidth="1.5"
                    opacity="0.85"
                  />
                </svg>

                <div className="m2-inspector-center-icon">
                  {monster.isBoss ? (
                    <Crown size={54} color="#f5c85c" />
                  ) : style === 'qi' ? (
                    <Flame size={54} color={elColor} />
                  ) : style === 'talisman' ? (
                    <Zap size={54} color={elColor} />
                  ) : (
                    <Swords size={54} color={elColor} />
                  )}
                </div>
              </div>
              <div
                className="mono"
                style={{
                  textAlign: 'center',
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: monster.isBoss ? '#fde68a' : elColor,
                  textTransform: 'uppercase',
                  letterSpacing: '0.09em',
                  paddingBottom: 10,
                }}
              >
                {monster.title}
              </div>

              {/* Bottom Name & Meta Strip */}
              <div className="m2-inspector-art-footer">
                <div className="m2-inspector-art-icon" style={{ borderColor: `${zone.themeColor}66` }}>
                  <Swords size={18} color={zone.themeColor} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 15, color: monster.isBoss ? '#f5c85c' : '#f8fafc' }}>
                      {monster.name}
                    </strong>
                    <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12, color: '#cbd5e1' }}>
                      <Swords size={12} /> {monster.combatLevel}
                    </span>
                    <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12, color: '#fb7185' }}>
                      <Heart size={12} /> {formatNumber(monster.maxHp)}
                    </span>
                  </div>
                  <div className="m2-mob-meta-bar" style={{ borderBottom: 'none', paddingBottom: 0, marginTop: 3 }}>
                    <span style={{ color: styleMeta.color, fontWeight: 600 }}>
                      {styleMeta.label} | {styleMeta.stance}
                    </span>
                    <span className="m2-mob-meta-sep">•</span>
                    <span style={{ color: elColor, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Hexagon size={10} /> {elementName}
                    </span>
                    <span className="m2-mob-meta-sep">•</span>
                    <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
                      <Clock size={11} /> {formatSecondsDecimal(monster.attackIntervalMs)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Lore + Essence Rewards + Direct Fight Action */}
            <div className="m2-inspector-lore-box">
              <div className="meta-row" style={{ fontSize: 11.5 }}>
                <span style={{ color: WORLD_REALMS[monster.worldRealm].color, fontWeight: 600 }}>
                  {zone.name} • {WORLD_REALMS[monster.worldRealm].name}
                </span>
                <span className="mono" style={{ color: 'var(--text-muted)' }}>
                  Slain: {formatNumber(slainCount)}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {monster.description}
              </p>

              <button
                type="button"
                className={`m2-fight-btn ${isFighting ? 'stop' : ''} ${!zoneUnlocked ? 'disabled' : ''}`}
                disabled={!zoneUnlocked}
                style={{ width: '100%', marginTop: 4 }}
                onClick={() => {
                  onFightMonster(monster.id, zone.id);
                  onClose();
                }}
              >
                {!zoneUnlocked ? (
                  <>
                    <Lock size={14} /> Area Locked
                  </>
                ) : isFighting ? (
                  <>
                    <Square size={13} /> Stop Fighting
                  </>
                ) : (
                  <>
                    <Swords size={15} /> Fight {monster.name}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ============================================================
              COLUMN 2: OFFENSIVE & DEFENSIVE STATS SHEET (Matches Image 2!)
          ============================================================ */}
          <div className="m2-inspector-stats-col">
            <div className="m2-stat-divider" style={{ paddingTop: 2 }}>
              Offensive Stats
            </div>
            <div className="m2-stat-line">
              <span>Combat Level</span>
              <span className="m2-stat-val">{monster.combatLevel}</span>
            </div>
            <div className="m2-stat-line">
              <span>Combat Style</span>
              <span className="m2-stat-val" style={{ color: styleMeta.color }}>
                {styleMeta.label}
              </span>
            </div>
            <div className="m2-stat-line">
              <span>Attack Stance</span>
              <span className="m2-stat-val">{styleMeta.stance}</span>
            </div>
            <div className="m2-stat-line">
              <span>Element</span>
              <span className="m2-stat-val" style={{ color: elColor }}>
                {elementName}
              </span>
            </div>
            <div className="m2-stat-line">
              <span>Min Hit</span>
              <span className="m2-stat-val">{formatNumber(minHit)}</span>
            </div>
            <div className="m2-stat-line">
              <span>Max Hit</span>
              <span className="m2-stat-val" style={{ color: '#fb7185' }}>
                {formatNumber(maxHit)}
              </span>
            </div>
            <div className="m2-stat-line">
              <span>Accuracy Rating</span>
              <span className="m2-stat-val">{formatNumber(accuracyRating)}</span>
            </div>
            <div className="m2-stat-line">
              <span>Chance to Hit You</span>
              <span className="m2-stat-val" style={{ color: '#fb7185' }}>
                {enemyHitChance}%
              </span>
            </div>
            <div className="m2-stat-line">
              <span>Your Hit Chance</span>
              <span className="m2-stat-val" style={{ color: '#38bdf8' }}>
                {playerHitChance}%
              </span>
            </div>
            <div className="m2-stat-line">
              <span>Power ({elementName})</span>
              <span className="m2-stat-val">{formatNumber(powerRating)}</span>
            </div>

            <div className="m2-stat-divider" style={{ marginTop: 10 }}>
              Defensive Stats
            </div>
            <div className="m2-stat-line">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <SkillIcon skill="might" size={12} color={SKILLS.might.accentColor} /> Physical Evasion
              </span>
              <span className="m2-stat-val">{formatNumber(physEv)}</span>
            </div>
            <div className="m2-stat-line">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <SkillIcon skill="qiArts" size={12} color={SKILLS.qiArts.accentColor} /> Qi Arts Evasion
              </span>
              <span className="m2-stat-val">{formatNumber(qiEv)}</span>
            </div>
            <div className="m2-stat-line">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <SkillIcon skill="invocation" size={12} color={SKILLS.invocation.accentColor} /> Invocation Evasion
              </span>
              <span className="m2-stat-val">{formatNumber(invEv)}</span>
            </div>
            <div className="m2-stat-line">
              <span>Protection (Defense)</span>
              <span className="m2-stat-val" style={{ color: '#34d399' }}>
                {formatNumber(monster.defense)}
              </span>
            </div>
            <div className="m2-stat-line">
              <span>Attack Interval</span>
              <span className="m2-stat-val">{formatSecondsDecimal(monster.attackIntervalMs)}</span>
            </div>
          </div>

          {/* ============================================================
              COLUMN 3: ATTACKS, PASSIVES & DROPS ACCORDIONS (Matches Image 2!)
          ============================================================ */}
          <div className="m2-inspector-right-col">
            {/* ATTACKS ACCORDION */}
            <div className="m2-accordion">
              <button
                type="button"
                className="m2-accordion-head"
                onClick={() => setAttacksOpen((o) => !o)}
              >
                <span>Attacks</span>
                {attacksOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {attacksOpen && (
                <div className="m2-accordion-body">
                  <div className="m2-attack-box">
                    <div className="m2-attack-title">
                      {monster.specialAbility ? '75%' : '100%'} Normal Attack
                    </div>
                    <div className="m2-attack-sub">Attacks:</div>
                    <div className="m2-attack-row">
                      <span>[1 time] Up to 100% of attacker&apos;s Max Hit</span>
                      <span className="m2-attack-range mono">
                        {formatNumber(minHit)} - {formatNumber(maxHit)}
                      </span>
                    </div>
                  </div>

                  {monster.specialAbility && (
                    <div className="m2-attack-box special">
                      <div className="m2-attack-title" style={{ color: '#fde68a' }}>
                        25% {monster.specialAbility}
                      </div>
                      <div className="m2-attack-sub">Attacks:</div>
                      <div className="m2-attack-row">
                        <span>[1 time] Empowered {elementName} technique</span>
                        <span className="m2-attack-range mono">
                          {formatNumber(minHit)} - {formatNumber(specialMaxHit)}
                        </span>
                      </div>
                      <div className="m2-attack-onhit">
                        <span className="m2-onhit-tag">On-Hit</span>
                        <span>
                          Channels {elementName} {styleMeta.label} pressure against your guard.
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* PASSIVES ACCORDION */}
            <div className="m2-accordion">
              <button
                type="button"
                className="m2-accordion-head"
                onClick={() => setPassivesOpen((o) => !o)}
              >
                <span>Passives</span>
                {passivesOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {passivesOpen && (
                <div className="m2-accordion-body">
                  {monster.passiveTrait ? (
                    <div className="m2-passive-box">
                      <div className="m2-attack-title" style={{ color: '#ddd6fe' }}>
                        {monster.passiveTrait}
                      </div>
                      <div className="m2-attack-sub">Innate Trait:</div>
                      <div style={{ fontSize: 11.5, color: '#e2e8f0', lineHeight: 1.4 }}>
                        <Sparkles size={11} color="#c084fc" style={{ marginRight: 5, verticalAlign: -1 }} />
                        Sustains a constant {elementName.toLowerCase()} aura throughout combat, fortifying its {styleMeta.label.toLowerCase()} stance.
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '4px 2px' }}>
                      None
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* DROPS ACCORDION (With Melvor 2 Hover Tooltips on every row!) */}
            <div className="m2-accordion">
              <button
                type="button"
                className="m2-accordion-head"
                onClick={() => setDropsOpen((o) => !o)}
              >
                <span>Drops</span>
                {dropsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {dropsOpen && (
                <div className="m2-accordion-body">
                  <div className="m2-drop-table-label">Always drops</div>
                  <div className="m2-drop-table">
                    <div className="m2-drop-table-row">
                      <span className="m2-drop-item-cell" style={{ color: '#f5c85c' }}>
                        <Coins size={15} color="#f5c85c" />
                        <span>Spirit Stones</span>
                      </span>
                      <span className="m2-drop-qty-cell mono">
                        {formatDropQuantity(...monster.spiritStones)}
                      </span>
                      <span className="m2-drop-pct-cell mono">100.00%</span>
                    </div>
                  </div>

                  <div className="m2-drop-table-label" style={{ marginTop: 8 }}>
                    Chance for one of the following:
                  </div>
                  <div className="m2-drop-table">
                    {monster.drops.map((d) => {
                      const item = ITEMS[d.itemId];
                      if (!item) return null;
                      const rar = RARITY_META[item.rarity];
                      const qtyText = formatDropQuantity(d.minQty, d.maxQty);
                      const pctText = formatDropPctPrecise(d.chance);

                      return (
                        <div
                          key={d.itemId}
                          className="m2-drop-table-row hoverable"
                          onMouseEnter={(e) => {
                            setHoveredDrop({
                              itemId: item.id,
                              anchorRect: e.currentTarget.getBoundingClientRect(),
                              dropChanceLabel: pctText,
                              dropQtyLabel: qtyText,
                            });
                          }}
                          onMouseLeave={() => setHoveredDrop(null)}
                        >
                          <span className="m2-drop-item-cell" style={{ color: rar.color }}>
                            <ItemGlyph icon={item.icon} size={15} color={rar.color} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.name}
                            </span>
                            {item.icon === 'map' && (
                              <span className="badge jade" style={{ fontSize: 9, padding: '1px 5px', flexShrink: 0 }}>
                                Map
                              </span>
                            )}
                          </span>
                          <span className="m2-drop-qty-cell mono">{qtyText}</span>
                          <span className="m2-drop-pct-cell mono">{pctText}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <ItemHoverTooltip hovered={hoveredDrop} state={state} />
      </div>
    </div>
  );
};
