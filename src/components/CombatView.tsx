import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart3,
  Clock,
  Compass,
  Crown,
  Edit3,
  FlaskConical,
  Footprints,
  Heart,
  Hexagon,
  Lock,
  Pause,
  PawPrint,
  Play,
  ScrollText,
  Settings,
  Shield,
  Shirt,
  Skull,
  Sparkles,
  Square,
  Sword,
  Swords,
} from 'lucide-react';
import {
  getMonster,
  getMonstersByZone,
  getZone,
  COMBAT_ZONES,
} from '../data/combat';
import {
  computeFormationStoneCost,
  FORMATION_ROLE_META,
  getCombatArrayAura,
  STANCES_BY_WEAPON_STYLE,
  StanceOptionDef,
} from '../data/combatAuras';
import { ITEMS, RARITY_META } from '../data/items';
import {
  WORLD_REALMS,
} from '../data/realms';
import { getSlaughterMaster } from '../data/slaughter';
import { SIDEBAR_COMBAT_SKILLS, SKILLS } from '../data/skills';
import {
  getQiSpell,
  getSpellsBySchool,
  SPELL_SCHOOL_MAP,
  SPELL_SCHOOLS,
} from '../data/spells';
import {
  computeHitChance,
  computeMonsterMaxHit,
  getActiveLoadout,
  getArrayToolSlots,
  getEquippedArrayToolInfo,
  getPlayerCombatStats,
} from '../engine/modifiers';
import { formatNumber, formatSecondsDecimal, getLevelProgress } from '../engine/xp';
import { isZoneUnlocked } from '../engine/zones';
import { useGame } from '../state/GameContext';
import { getScaledViewport, toUiRect } from '../utils/uiScale';
import {
  EquipmentSlot,
  QiSpellDef,
  SpellSchoolId,
  WeaponStyle,
} from '../types/game';
import { CombatAreaModal } from './CombatAreaModal';
import { EquipmentSlotPickerModal } from './EquipmentSlotPickerModal';
import { ItemGlyph, SkillIcon, SpellGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';
import { SlaughterMastersModal } from './SlaughterMastersModal';

const WEAPON_STYLE_META: Record<
  WeaponStyle,
  { label: string; skillName: string; color: string }
> = {
  physical: { label: 'Physical', skillName: 'Might', color: '#f59e0b' },
  qi: { label: 'Qi Arts', skillName: 'Qi Arts', color: '#38bdf8' },
  talisman: { label: 'Invocation', skillName: 'Invocation', color: '#fb923c' },
};

const SLOT_LABELS: Record<EquipmentSlot, string> = {
  mainHand: 'Main',
  offHand: 'Off',
  head: 'Head',
  chest: 'Chest',
  legs: 'Legs',
  boots: 'Boots',
  talismanPouch: 'Pouch',
  arrayPlate: 'Array Tool',
  consumable: 'Cons.',
  companion: 'Comp.',
  utility1: 'Util 1',
  utility2: 'Util 2',
  utility3: 'Util 3',
};

function renderEmptyCombatSlotIcon(slot: EquipmentSlot) {
  const props = { size: 21, strokeWidth: 1.7, color: 'rgba(148, 163, 184, 0.52)' };
  switch (slot) {
    case 'head':
      return <Crown {...props} />;
    case 'talismanPouch':
      return <ScrollText {...props} />;
    case 'chest':
      return <Shirt {...props} />;
    case 'arrayPlate':
      return <Hexagon {...props} />;
    case 'mainHand':
      return <Sword {...props} />;
    case 'offHand':
      return <Shield {...props} />;
    case 'legs':
      return (
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="rgba(148, 163, 184, 0.52)"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 3h12l-1.5 18h-3.5l-1-9-1 9H7.5L6 3z" />
        </svg>
      );
    case 'boots':
      return <Footprints {...props} />;
    case 'consumable':
      return <FlaskConical {...props} />;
    case 'companion':
      return <PawPrint {...props} />;
    case 'utility1':
    case 'utility2':
    case 'utility3':
      return <Settings {...props} />;
  }
}

type PlayerPanelTab = 'stats' | 'spells' | 'skills';
type EnemyPanelTab = 'stats' | 'drops' | 'log';

export const CombatView: React.FC = () => {
  const {
    state,
    openShop,
    onStartCombat,
    onTogglePauseCombat,
    onStopAction,
    onSetCombatStance,
    onSelectSpell,
    onToggleQiBarrier,
    onToggleArrayAura,
    onSwitchLoadout,
    onRenameLoadout,
    onEquipPill,
    onEatPill,
    onUpdateSettings,
  } = useGame();

  const [playerTab, setPlayerTab] = useState<PlayerPanelTab>('stats');
  const [enemyTab, setEnemyTab] = useState<EnemyPanelTab>('stats');
  const [pickerSlot, setPickerSlot] = useState<EquipmentSlot | null>(null);
  const [spellSchool, setSpellSchool] = useState<SpellSchoolId>('mortal');
  const [hoveredSpell, setHoveredSpell] = useState<{
    spell: QiSpellDef;
    unlocked: boolean;
    rect: DOMRect;
  } | null>(null);
  const [hoveredStance, setHoveredStance] = useState<{
    opt: StanceOptionDef;
    rect: DOMRect;
  } | null>(null);
  const [hoveredEquip, setHoveredEquip] = useState<HoveredDropState | null>(null);
  const [areaModalOpen, setAreaModalOpen] = useState(false);
  const [slaughterModalOpen, setSlaughterModalOpen] = useState(false);
  const [renamingLoadout, setRenamingLoadout] = useState(false);
  const [loadoutNameDraft, setLoadoutNameDraft] = useState('');

  const activeCombat = state.activeAction.type === 'combat' ? state.activeAction.combat : null;
  const activeMonster = activeCombat ? getMonster(activeCombat.monsterId) : null;
  const activeLoadout = getActiveLoadout(state);

  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    activeCombat?.zoneId ?? COMBAT_ZONES[0].id
  );
  const effectiveZone = getZone(activeCombat?.zoneId ?? selectedZoneId) ?? COMBAT_ZONES[0];
  const zoneMonsters = getMonstersByZone(effectiveZone.id);
  const [previewMonsterId, setPreviewMonsterId] = useState<string>(
    activeCombat?.monsterId ?? zoneMonsters[0].id
  );

  const stats = getPlayerCombatStats(state);
  const styleMeta = WEAPON_STYLE_META[stats.weaponStyle];
  const stances = STANCES_BY_WEAPON_STYLE[stats.weaponStyle];

  const shownMonster = activeMonster ?? getMonster(previewMonsterId) ?? zoneMonsters[0];
  const hpPct = Math.min(100, (state.currentHp / stats.maxHp) * 100);
  const currentQi = Math.min(stats.maxQi, Math.max(0, state.currentQi ?? stats.maxQi));
  const qiPct = Math.min(100, (currentQi / Math.max(1, stats.maxQi)) * 100);
  const currentBarrier = Math.min(stats.maxQiBarrier, Math.max(0, state.currentQiBarrier ?? 0));
  const barrierPct =
    stats.maxQiBarrier > 0 ? Math.min(100, (currentBarrier / stats.maxQiBarrier) * 100) : 0;
  const barrierShatterSec =
    (state.qiBarrierShatterCooldownMs ?? 0) > 0
      ? ((state.qiBarrierShatterCooldownMs ?? 0) / 1000).toFixed(1)
      : null;
  const qiArtsLevel = getLevelProgress(state.skills.qiArts.xp).level;
  const activeSpell = getQiSpell(state.activeSpellId);
  const schoolSpells = getSpellsBySchool(spellSchool);
  const playerAttackPct = activeCombat
    ? Math.min(100, (activeCombat.playerAttackElapsedMs / stats.attackIntervalMs) * 100)
    : 0;

  const enemyHp = activeCombat ? activeCombat.enemyHp : shownMonster.maxHp;
  const enemyHpPct = Math.min(100, (enemyHp / shownMonster.maxHp) * 100);
  const enemyAttackPct = activeCombat
    ? Math.min(100, (activeCombat.enemyAttackElapsedMs / shownMonster.attackIntervalMs) * 100)
    : 0;
  const isRespawning = Boolean(activeCombat && activeCombat.respawnRemainingMs > 0);

  const playerHitChance = Math.round(computeHitChance(stats.attack, shownMonster.defense) * 100);
  const enemyHitChance = Math.round(computeHitChance(shownMonster.attack, stats.defense) * 100);
  const enemyRawMax = computeMonsterMaxHit(shownMonster.strength);
  const enemyMitigatedMax = Math.max(
    1,
    Math.round(enemyRawMax * (1 - stats.damageReduction / 100))
  );

  // Healing consumables (Alchemy Pills + Spirit Cooking Meals)
  const healingItemsOwned = Object.values(ITEMS).filter(
    (item) =>
      (item.category === 'healing_pill' || item.category === 'food') &&
      (state.inventory[item.id] ?? 0) > 0
  );
  const equippedPillId = activeLoadout.equippedPillId;
  const equippedPill = equippedPillId ? ITEMS[equippedPillId] : null;
  const equippedPillCount = equippedPillId ? state.inventory[equippedPillId] ?? 0 : 0;

  const activeSlaughterMaster = getSlaughterMaster(state.activeSlaughterMasterId);
  const activeAreaTask = activeSlaughterMaster
    ? state.slaughterTasksByMaster[activeSlaughterMaster.id]
    : null;
  const activeSlaughterZone = activeSlaughterMaster
    ? getZone(activeSlaughterMaster.zoneId)
    : null;
  const slaughterTargetMonster = activeAreaTask
    ? getMonster(activeAreaTask.monsterId)
    : state.slaughterTask
      ? getMonster(state.slaughterTask.monsterId)
      : null;

  const openSlotPicker = (slot: EquipmentSlot) => {
    if (slot === 'utility2' && state.unlockedUtilitySlots < 2) {
      openShop('combat');
      return;
    }
    if (slot === 'utility3' && state.unlockedUtilitySlots < 3) {
      openShop('combat');
      return;
    }
    setPickerSlot(slot);
  };

  const renderPaperdollSlot = (slot: EquipmentSlot, locked = false) => {
    const itemId = activeLoadout.equipped[slot];
    const item = itemId ? ITEMS[itemId] : null;
    const rar = item ? RARITY_META[item.rarity] : null;
    const isStackable = Boolean(
      item?.isInvocationAmmo ||
        item?.isCombatConsumable ||
        item?.arrayToolType === 'consumable_plate'
    );
    const stackQty = isStackable && itemId ? state.inventory[itemId] ?? 0 : 0;
    const isSel = pickerSlot === slot;

    return (
      <button
        key={slot}
        type="button"
        className={`m2-gear-slot ${isSel ? 'selected' : ''} ${locked ? 'locked' : ''}`}
        style={{
          borderColor: locked ? undefined : rar ? rar.border : undefined,
          background: locked ? undefined : rar ? rar.bg : undefined,
        }}
        data-tooltip={
          locked
            ? `${SLOT_LABELS[slot]} Slot (Locked)`
            : !item
              ? `${SLOT_LABELS[slot]} Slot`
              : undefined
        }
        data-tooltip-sub={
          locked
            ? 'Purchase Utility Belt Seal in Sect Pavilion'
            : !item
              ? 'Empty - Click to equip'
              : undefined
        }
        data-tooltip-tone={locked ? 'crimson' : undefined}
        onMouseEnter={(e) => {
          if (!locked && item) {
            setHoveredEquip({
              itemId: item.id,
              anchorRect: e.currentTarget.getBoundingClientRect(),
            });
          }
        }}
        onMouseLeave={() => setHoveredEquip(null)}
        onClick={() => {
          setHoveredEquip(null);
          openSlotPicker(slot);
        }}
      >
        {locked ? (
          <Lock size={19} />
        ) : item && rar ? (
          <>
            <ItemGlyph icon={item.icon} size={23} color={rar.color} />
            {isStackable && (
              <span
                className="m2-gear-qty"
                style={{ color: stackQty > 0 ? '#fde68a' : '#f87171' }}
              >
                {formatNumber(stackQty)}
              </span>
            )}
            {slot === 'companion' && (
              <span
                className="m2-gear-qty"
                style={{ color: '#c084fc' }}
              >
                Lv {stats.companionLevel}
              </span>
            )}
          </>
        ) : (
          renderEmptyCombatSlotIcon(slot)
        )}
      </button>
    );
  };

  return (
    <div className="m2-combat-wrap">
      {/* ============================================================
          TOP DUAL HP & ATTACK CADENCE HEADER (Matches Melvor 2 Image 1)
      ============================================================ */}
      <div className="m2-combat-bars">
        {/* Player HP & Speed */}
        <div className="m2-hp-block">
          <div className="m2-hp-name">
            <span>{state.daoistName}</span>
            <span
              className="badge"
              style={{
                color: styleMeta.color,
                borderColor: `${styleMeta.color}55`,
                fontSize: 10,
              }}
            >
              {styleMeta.label} • {stats.effectiveStance}
            </span>
          </div>
          <div className="m2-hp-bar-row">
            <div className="m2-hp-lvl-pill" data-tooltip="Combat Level">
              {stats.combatLevel}
            </div>
            <div className="m2-hp-bar-track">
              <div className="m2-hp-bar-fill" style={{ width: `${hpPct}%` }} />
              {state.settings.autoEatEnabled && (
                <div
                  className="m2-autoeat-tick"
                  style={{ left: `${stats.autoEatThresholdPct}%` }}
                  data-tooltip={`Auto-Consume Threshold (${stats.autoEatThresholdPct}%)`}
                  data-tooltip-tone="emerald"
                />
              )}
              <div className="m2-hp-bar-text">
                {formatNumber(Math.ceil(state.currentHp))} / {formatNumber(stats.maxHp)}
              </div>
            </div>
          </div>
          {/* Player Qi Spend & Regen Resource Bar */}
          <div
            className="m2-qi-bar-row"
            data-tooltip="Qi Resource Bar"
            data-tooltip-sub={
              stats.qiBarrierActive
                ? `Net +${stats.qiRegenPerSec} Qi/s (+${stats.rawQiRegenPerSec}/s base, -${stats.qiBarrierUpkeepPerSec}/s barrier upkeep)`
                : `Regenerates +${stats.qiRegenPerSec} Qi/s in combat`
            }
            data-tooltip-tone="azure"
          >
            <div className="m2-qi-pill">
              <Sparkles size={11} color="#38bdf8" />
            </div>
            <div className="m2-qi-bar-track">
              <div className="m2-qi-bar-fill" style={{ width: `${qiPct}%` }} />
              <div className="m2-qi-bar-text">
                {formatNumber(Math.floor(currentQi))} / {formatNumber(stats.maxQi)} Qi
                <span className="m2-qi-regen-tag">+{stats.qiRegenPerSec}/s</span>
              </div>
            </div>
          </div>
          {/* Player Qi Barrier Bar (shown when Qi Equipment is equipped) */}
          {stats.maxQiBarrier > 0 && (
            <div
              className={`m2-barrier-bar-row ${!stats.qiBarrierActive ? 'disabled' : ''} ${barrierShatterSec ? 'shattered' : ''}`}
              data-tooltip={
                !stats.qiBarrierActive
                  ? 'Qi Barrier (Disabled)'
                  : barrierShatterSec
                    ? `Qi Barrier Shattered (${barrierShatterSec}s lockout)`
                    : state.qiBarrierRebuilding
                      ? `Qi Barrier (Fast Rebuild +${stats.qiBarrierRebuildRegenPerSec}/s - Extra Qi Cost)`
                      : 'Qi Barrier Active'
              }
              data-tooltip-sub="Absorbs unmitigated damage before HP (DR does not apply). Slow steady regen costs Qi; shattering triggers a 6s lockout followed by a rapid high-Qi rebuild."
              data-tooltip-tone={barrierShatterSec ? 'crimson' : 'violet'}
            >
              <div className="m2-barrier-pill">
                <Shield size={11} color={barrierShatterSec ? '#fb7185' : '#a78bfa'} />
              </div>
              <div className="m2-barrier-bar-track">
                <div className="m2-barrier-bar-fill" style={{ width: `${stats.qiBarrierActive ? barrierPct : 0}%` }} />
                <div className="m2-barrier-bar-text">
                  {!stats.qiBarrierActive ? (
                    <span style={{ color: '#94a3b8' }}>Barrier OFF ({formatNumber(stats.maxQiBarrier)})</span>
                  ) : barrierShatterSec ? (
                    <span style={{ color: '#fda4af' }}>SHATTERED ({barrierShatterSec}s)</span>
                  ) : (
                    <>
                      {formatNumber(Math.floor(currentBarrier))} / {formatNumber(stats.maxQiBarrier)} Barrier
                      <span className="m2-barrier-regen-tag">
                        {state.qiBarrierRebuilding
                          ? `Rebuilding +${stats.qiBarrierRebuildRegenPerSec}/s`
                          : `+${stats.qiBarrierRegenPerSec}/s`}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={11} color="var(--azure)" /> {formatSecondsDecimal(stats.attackIntervalMs)}
            </span>
            <div className="progress-track sm" style={{ flex: 1 }}>
              <div className="progress-fill azure" style={{ width: `${playerAttackPct}%` }} />
            </div>
          </div>
        </div>

        {/* Enemy HP & Speed */}
        <div className="m2-hp-block">
          <div className="m2-hp-name">
            <span style={{ color: activeCombat ? '#edf2f7' : 'var(--text-muted)' }}>
              {activeCombat ? shownMonster.name : `${shownMonster.name} (Preview)`}
            </span>
            {shownMonster.isBoss && <span className="badge gold">Boss</span>}
          </div>
          <div className="m2-hp-bar-row">
            <div className="m2-hp-lvl-pill" style={{ color: 'var(--crimson-soft)' }}>
              {shownMonster.combatLevel}
            </div>
            <div className="m2-hp-bar-track">
              <div
                className={`m2-hp-bar-fill ${isRespawning ? 'respawn' : ''}`}
                style={{
                  width: `${
                    isRespawning && activeCombat
                      ? ((1750 - activeCombat.respawnRemainingMs) / 1750) * 100
                      : enemyHpPct
                  }%`,
                }}
              />
              <div className="m2-hp-bar-text">
                {isRespawning
                  ? 'Appearing...'
                  : `${formatNumber(Math.ceil(enemyHp))} / ${formatNumber(shownMonster.maxHp)}`}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={11} color="var(--crimson-soft)" />{' '}
              {formatSecondsDecimal(shownMonster.attackIntervalMs)}
            </span>
            <div className="progress-track sm" style={{ flex: 1 }}>
              <div className="progress-fill crimson" style={{ width: `${enemyAttackPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          MAIN MELVOR 2 COMBAT STAGE (Mountain Backdrop + 3 Panels)
      ============================================================ */}
      <div className="m2-combat-stage">
        {/* Decorative Atmospheric Xianxia Mountain Silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 500"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0.24,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        >
          <path d="M0 420 L180 240 L330 350 L540 130 L740 310 L920 180 L1200 370 L1200 500 L0 500 Z" fill="#1e3a4c" />
          <path d="M0 450 L240 310 L460 390 L690 220 L880 350 L1080 260 L1200 390 L1200 500 L0 500 Z" fill="#122634" />
          <path d="M0 480 L300 410 L620 450 L940 390 L1200 460 L1200 500 L0 500 Z" fill="#0b1721" />
        </svg>

        {/* COLUMN 1: LOADOUT + 11-SLOT PAPERDOLL + UTILITY BELT + STANCES + AURAS */}
        <section className="m2-stage-panel" style={{ padding: 10, gap: 10 }}>
          {/* Loadout Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {renamingLoadout ? (
              <div style={{ display: 'flex', gap: 4, flex: 1 }}>
                <input
                  type="text"
                  className="input"
                  style={{ padding: '4px 7px', fontSize: 12 }}
                  value={loadoutNameDraft}
                  maxLength={20}
                  onChange={(e) => setLoadoutNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (loadoutNameDraft.trim()) {
                        onRenameLoadout(state.activeLoadoutIndex, loadoutNameDraft);
                      }
                      setRenamingLoadout(false);
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-xs btn-jade"
                  onClick={() => {
                    if (loadoutNameDraft.trim()) {
                      onRenameLoadout(state.activeLoadoutIndex, loadoutNameDraft);
                    }
                    setRenamingLoadout(false);
                  }}
                >
                  OK
                </button>
              </div>
            ) : (
              <>
                <select
                  className="input"
                  style={{
                    padding: '5px 8px',
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--gold)',
                    borderColor: 'var(--border-gold)',
                    flex: 1,
                  }}
                  value={state.activeLoadoutIndex}
                  onChange={(e) => {
                    const idx = Number(e.target.value);
                    if (state.loadouts[idx]?.unlocked) onSwitchLoadout(idx);
                    else openShop('general');
                  }}
                >
                  {state.loadouts.map((l, idx) => (
                    <option key={l.id} value={idx}>
                      {l.unlocked ? l.name : `${l.name} (Locked)`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-xs"
                  style={{ padding: '5px 6px' }}
                  data-tooltip="Rename Active Loadout"
                  aria-label="Rename active Loadout"
                  onClick={() => {
                    setLoadoutNameDraft(activeLoadout.name);
                    setRenamingLoadout(true);
                  }}
                >
                  <Edit3 size={12} />
                </button>
              </>
            )}
          </div>

          {/* 8-Slot Core Paperdoll Grid */}
          <div>
            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
              Equipment
            </div>
            <div className="m2-paperdoll-grid">
              <div />
              {renderPaperdollSlot('head')}
              <div />

              {renderPaperdollSlot('talismanPouch')}
              {renderPaperdollSlot('chest')}
              {renderPaperdollSlot('arrayPlate')}

              {renderPaperdollSlot('mainHand')}
              {renderPaperdollSlot('legs')}
              {renderPaperdollSlot('offHand')}

              {renderPaperdollSlot('consumable')}
              {renderPaperdollSlot('boots')}
              {renderPaperdollSlot('companion')}
            </div>
          </div>

          {/* 3-Slot Utility Belt (Start with 1, Unlock 2!) */}
          <div style={{ paddingTop: 7, borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
              Utility Belt ({state.unlockedUtilitySlots}/3)
            </div>
            <div className="m2-paperdoll-grid">
              {renderPaperdollSlot('utility1', false)}
              {renderPaperdollSlot('utility2', state.unlockedUtilitySlots < 2)}
              {renderPaperdollSlot('utility3', state.unlockedUtilitySlots < 3)}
            </div>
          </div>

          {/* Dynamic Weapon Stance Toggle (Melvor 2 Hover Tooltip) */}
          <div style={{ paddingTop: 7, borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', marginBottom: 5, fontWeight: 600 }}>
              Stance
            </div>
            <div className="m2-stance-row">
              {stances.map((opt) => {
                const isActive = stats.effectiveStance === opt.stance;
                return (
                  <button
                    key={opt.stance}
                    type="button"
                    className={`m2-stance-btn ${isActive ? 'active' : ''}`}
                    onClick={() => onSetCombatStance(opt.stance)}
                    onMouseEnter={(e) =>
                      setHoveredStance({
                        opt,
                        rect: e.currentTarget.getBoundingClientRect(),
                      })
                    }
                    onMouseLeave={() => setHoveredStance(null)}
                    onFocus={(e) =>
                      setHoveredStance({
                        opt,
                        rect: e.currentTarget.getBoundingClientRect(),
                      })
                    }
                    onBlur={() => setHoveredStance(null)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Combat Formations Strip (Requires Equipped Array Tool!) */}
          <div style={{ paddingTop: 7, borderTop: '1px solid var(--border-subtle)' }}>
            <div className="meta-row" style={{ fontSize: 11, marginBottom: 5 }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Formations</span>
              <span
                className="mono"
                style={{
                  color:
                    stats.arrayToolSlots === 0
                      ? 'var(--amber)'
                      : stats.auraDrainPerAttack > 0
                        ? 'var(--gold)'
                        : 'var(--jade)',
                  fontSize: 10,
                }}
              >
                {stats.arrayToolSlots === 0
                  ? 'No Array Tool'
                  : stats.auraDrainPerAttack > 0
                    ? `-${formatNumber(stats.auraDrainPerAttack)}/hit${stats.formationStrainMult > 1 ? ` (${stats.formationStrainMult}x)` : ''}`
                    : stats.arrayToolIsConsumable
                      ? `Plate ×${formatNumber(stats.arrayToolPlateQty)}`
                      : `0/${stats.arrayToolSlots} Slot${stats.arrayToolSlots === 1 ? '' : 's'}`}
              </span>
            </div>
            {stats.arrayToolSlots === 0 ? (
              <button
                type="button"
                className="btn btn-xs"
                style={{ width: '100%', fontSize: 10.5, padding: '5px 6px', color: 'var(--amber)' }}
                onClick={() => openSlotPicker('arrayPlate')}
                data-tooltip="Array Tool Required"
                data-tooltip-sub="Equip a Consumable Array Plate or Slotted Array Tool to channel Formations in combat."
                data-tooltip-tone="gold"
              >
                <Hexagon size={11} /> Equip Array Tool
              </button>
            ) : (
              (() => {
                const toolInfo = getEquippedArrayToolInfo(state);
                const toolSlots =
                  toolInfo.tool && !toolInfo.isConsumablePlate
                    ? getArrayToolSlots(state, toolInfo.tool.id)
                    : [
                        toolInfo.engravedFormationId && toolInfo.plateQty > 0
                          ? { auraId: toolInfo.engravedFormationId, uses: toolInfo.plateQty }
                          : null,
                      ];

                return (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${Math.min(3, toolSlots.length)}, minmax(0, 1fr))`,
                      gap: 5,
                    }}
                  >
                    {toolSlots.map((slotEntry, idx) => {
                      const aura = slotEntry ? getCombatArrayAura(slotEntry.auraId) : null;
                      const isOn = Boolean(
                        aura && stats.effectiveActiveFormations.includes(aura.id)
                      );
                      const roleMeta = aura ? FORMATION_ROLE_META[aura.role] : null;
                      const projected =
                        aura && !isOn
                          ? computeFormationStoneCost(
                              toolInfo.isConsumablePlate
                                ? [aura.id]
                                : [...stats.effectiveActiveFormations, aura.id],
                              stats.auraCostReductionPct
                            )
                          : null;

                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`btn btn-xs ${isOn ? 'btn-gold' : ''}`}
                          style={{
                            fontSize: 10,
                            padding: '5px 4px',
                            overflow: 'hidden',
                            opacity: aura ? 1 : 0.55,
                          }}
                          disabled={!aura}
                          onClick={() => {
                            if (aura) onToggleArrayAura(aura.id);
                          }}
                          data-tooltip={
                            aura && slotEntry && roleMeta
                              ? `${aura.name} [${roleMeta.label}] (${formatNumber(slotEntry.uses)} uses)`
                              : `Formation Slot ${idx + 1} (Empty)`
                          }
                          data-tooltip-sub={
                            aura
                              ? isOn
                                ? `Active - Click to deactivate. ${aura.description}`
                                : `Click to activate${projected ? ` (Total -${projected.finalCost} Stones/hit${projected.strainMult > 1 ? ` @ ${projected.strainMult}x strain` : ''})` : ''}. ${aura.description}`
                              : 'Engrave a Formation onto this Array Tool in Array Engraving.'
                          }
                          data-tooltip-tone={isOn ? 'gold' : aura ? 'azure' : undefined}
                        >
                          <Hexagon size={10} color={aura ? aura.accentColor : undefined} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {aura && slotEntry
                              ? `${aura.name.split(' ')[0]} (${formatNumber(slotEntry.uses)})`
                              : `Empty`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })()
            )}
          </div>

          {/* Active Qi Spell & Cost Strip (Matches Melvor 2 Rune Costs below Prayers) */}
          <div style={{ paddingTop: 7, borderTop: '1px solid var(--border-subtle)' }}>
            <div className="meta-row" style={{ fontSize: 11, marginBottom: 5 }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Qi Spell</span>
              {activeSpell && (
                <span
                  className="mono"
                  style={{
                    color: currentQi >= activeSpell.qiCost ? '#38bdf8' : '#fb923c',
                    fontSize: 10.5,
                  }}
                >
                  -{activeSpell.qiCost} Qi/cast
                </span>
              )}
            </div>
            <button
              type="button"
              className={`m2-active-spell-strip ${activeSpell ? 'active' : ''}`}
              onClick={() => setPlayerTab('spells')}
              data-tooltip={activeSpell ? activeSpell.name : 'Qi Spell'}
              data-tooltip-sub={activeSpell ? 'Click to manage Qi Spells' : 'Select a Qi Spell to cast with Qi'}
              data-tooltip-tone={activeSpell ? 'azure' : undefined}
            >
              {activeSpell ? (
                <>
                  <SpellGlyph icon={activeSpell.icon} size={13} color={activeSpell.accentColor} />
                  <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {activeSpell.name}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles size={12} color="var(--text-muted)" />
                  <span style={{ flex: 1, textAlign: 'left', color: 'var(--text-muted)' }}>
                    Select Qi Spell
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Qi Barrier Toggle (Appears whenever Qi Equipment is equipped!) */}
          {stats.maxQiBarrier > 0 && (
            <div style={{ paddingTop: 7, borderTop: '1px solid var(--border-subtle)' }}>
              <div className="meta-row" style={{ fontSize: 11, marginBottom: 5 }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Qi Barrier</span>
                <span className="mono" style={{ color: stats.qiBarrierActive ? '#c084fc' : 'var(--text-muted)', fontSize: 10.5 }}>
                  {stats.qiBarrierActive ? `-${stats.qiBarrierUpkeepPerSec} Qi/s` : 'Off'}
                </span>
              </div>
              <button
                type="button"
                className={`m2-active-spell-strip ${stats.qiBarrierActive ? 'barrier-on' : ''}`}
                onClick={onToggleQiBarrier}
                data-tooltip={`Qi Barrier: ${stats.qiBarrierActive ? 'ON' : 'OFF'}`}
                data-tooltip-sub={`Max ${formatNumber(stats.maxQiBarrier)} Barrier (+${stats.qiBarrierRegenPerSec}/s). Absorbs unmitigated damage before HP; lowers Qi recovery while active.`}
                data-tooltip-tone={stats.qiBarrierActive ? 'violet' : 'default'}
              >
                <Shield size={13} color={stats.qiBarrierActive ? '#c084fc' : 'var(--text-muted)'} />
                <span style={{ flex: 1, textAlign: 'left' }}>
                  {stats.qiBarrierActive ? 'Qi Barrier Enabled' : 'Enable Qi Barrier'}
                </span>
                <span className="mono" style={{ fontSize: 10, color: stats.qiBarrierActive ? '#4ade80' : '#94a3b8' }}>
                  {stats.qiBarrierActive ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          )}
        </section>

        {/* COLUMN 2: PLAYER STATS / SPELLS / AURAS / SKILLS + SLAUGHTER TASK */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, zIndex: 2 }}>
          <section className="m2-stage-panel">
            <div className="m2-icon-tabs">
              <button
                type="button"
                className={`m2-icon-tab ${playerTab === 'stats' ? 'active' : ''}`}
                onClick={() => setPlayerTab('stats')}
                data-tooltip="Combat Stats"
                aria-label="Combat Stats"
              >
                <BarChart3 size={14} />
              </button>
              <button
                type="button"
                className={`m2-icon-tab ${playerTab === 'spells' ? 'active' : ''}`}
                onClick={() => setPlayerTab('spells')}
                data-tooltip="Qi Spells"
                data-tooltip-sub="Mortal, Immortal, Divine & Forbidden"
                data-tooltip-tone="azure"
                aria-label="Qi Spells"
              >
                <Sparkles size={14} color={playerTab === 'spells' || activeSpell ? '#38bdf8' : undefined} />
              </button>
              <button
                type="button"
                className={`m2-icon-tab ${playerTab === 'skills' ? 'active' : ''}`}
                onClick={() => setPlayerTab('skills')}
                data-tooltip="All 7 Combat Skills"
                aria-label="All 7 Combat Skills"
              >
                <Swords size={14} />
              </button>
            </div>

            {/* TAB A: VERTICAL COMBAT STATS SHEET (Melvor 2 Style) */}
            {playerTab === 'stats' && (
              <div className="m2-stat-sheet">
                <div className="m2-stat-divider" style={{ paddingTop: 2 }}>
                  Offensive Stats
                </div>
                <div className="m2-stat-line">
                  <span>Combat Level</span>
                  <span className="m2-stat-val">{stats.combatLevel}</span>
                </div>
                <div className="m2-stat-line">
                  <span>Combat Style</span>
                  <span className="m2-stat-val" style={{ color: styleMeta.color }}>
                    {styleMeta.label}
                  </span>
                </div>
                <div className="m2-stat-line">
                  <span>Attack Stance</span>
                  <span className="m2-stat-val" style={{ textTransform: 'capitalize' }}>
                    {stats.effectiveStance}
                  </span>
                </div>
                <div className="m2-stat-line">
                  <span>Min / Max Hit</span>
                  <span className="m2-stat-val">
                    {formatNumber(stats.minHit)} – {formatNumber(stats.maxHit)}
                  </span>
                </div>
                <div className="m2-stat-line">
                  <span>Accuracy Rating</span>
                  <span className="m2-stat-val">{formatNumber(stats.accuracyRating)}</span>
                </div>
                <div className="m2-stat-line">
                  <span>Chance to Hit</span>
                  <span className="m2-stat-val" style={{ color: 'var(--azure)' }}>
                    {playerHitChance}%
                  </span>
                </div>
                <div className="m2-stat-line">
                  <span>Crit Chance / Dmg</span>
                  <span className="m2-stat-val">
                    {stats.critChance}% / {stats.critDamagePct}%
                  </span>
                </div>
                {stats.physicalDamagePct > 0 && (
                  <div className="m2-stat-line">
                    <span>Physical Dmg Mult</span>
                    <span className="m2-stat-val" style={{ color: '#f59e0b' }}>
                      +{stats.physicalDamagePct}%
                    </span>
                  </div>
                )}
                {stats.qiMightPct > 0 && (
                  <div className="m2-stat-line">
                    <span>Qi Might Mult</span>
                    <span className="m2-stat-val" style={{ color: '#38bdf8' }}>
                      +{stats.qiMightPct}%
                    </span>
                  </div>
                )}
                {stats.globalAccuracyMultPct > 0 && (
                  <div className="m2-stat-line">
                    <span>Soul Accuracy Mult</span>
                    <span className="m2-stat-val" style={{ color: '#c084fc' }}>
                      +{stats.globalAccuracyMultPct}%
                    </span>
                  </div>
                )}
                {stats.talismanPreservationPct > 0 && (
                  <div className="m2-stat-line">
                    <span>Talisman Preserve</span>
                    <span className="m2-stat-val" style={{ color: '#fb923c' }}>
                      {stats.talismanPreservationPct}%
                    </span>
                  </div>
                )}
                {stats.chainInvocationPct > 0 && (
                  <div className="m2-stat-line">
                    <span>Chain Invocation</span>
                    <span className="m2-stat-val" style={{ color: '#fb923c' }}>
                      {stats.chainInvocationPct}%
                    </span>
                  </div>
                )}
                {stats.puppetBonusDamage > 0 && (
                  <div
                    className="m2-stat-line"
                    data-tooltip={`Companion & Puppet Level: Lv ${stats.companionLevel}`}
                    data-tooltip-sub={`Determined by your Soul Forging level (+${stats.companionPowerBonusPct}% Companion & Puppet combat stats and strike damage).`}
                    data-tooltip-tone="violet"
                  >
                    <span>Companion Strike (Lv {stats.companionLevel})</span>
                    <span className="m2-stat-val" style={{ color: '#c084fc' }}>
                      +{formatNumber(stats.puppetBonusDamage)}
                    </span>
                  </div>
                )}

                <div className="m2-stat-divider">Defense &amp; Evasion</div>
                <div className="m2-stat-line">
                  <span>Flat Armor</span>
                  <span
                    className="m2-stat-val"
                    data-tooltip="Armor to Damage Reduction"
                    data-tooltip-sub={`${formatNumber(stats.flatArmor)} Armor provides +${stats.armorDrPct}% DR against HP damage (does not affect Qi Barrier)`}
                  >
                    {formatNumber(stats.flatArmor)} (+{stats.armorDrPct}% DR)
                  </span>
                </div>
                <div className="m2-stat-line">
                  <span>Evasion Rating</span>
                  <span className="m2-stat-val">{formatNumber(stats.evasionRating)}</span>
                </div>
                <div className="m2-stat-line">
                  <span>Damage Reduction</span>
                  <span
                    className="m2-stat-val"
                    style={{ color: 'var(--emerald)' }}
                    data-tooltip={`Total HP Damage Reduction: ${stats.damageReduction}%`}
                    data-tooltip-sub={`Base ${stats.baseDrPct}% + Armor ${stats.armorDrPct}% (does not reduce Qi Barrier damage)`}
                    data-tooltip-tone="emerald"
                  >
                    {stats.damageReduction}%
                  </span>
                </div>
                {stats.maxQiBarrier > 0 && (
                  <div className="m2-stat-line">
                    <span>Max Qi Barrier</span>
                    <span className="m2-stat-val" style={{ color: '#a78bfa' }}>
                      {formatNumber(stats.maxQiBarrier)} ({stats.qiBarrierActive ? 'ON' : 'OFF'})
                    </span>
                  </div>
                )}
                <div className="m2-stat-line">
                  <span>Mental Resistance</span>
                  <span
                    className="m2-stat-val"
                    style={{ color: '#c084fc' }}
                    data-tooltip={`Mental Resistance: ${formatNumber(stats.mentalResistance)}`}
                    data-tooltip-sub="Gained from Soul Forging levels, Dao Steles, Inner Abyss Bosses & Mastery. Counters mental checks, Inner Abyss instability & heart tribulations."
                  >
                    {formatNumber(stats.mentalResistance)}
                  </span>
                </div>
                <div className="m2-stat-line">
                  <span>Auto-Consume</span>
                  <span className="m2-stat-val">
                    {state.settings.autoEatEnabled ? `≤ ${stats.autoEatThresholdPct}%` : 'Off'}
                  </span>
                </div>
                <div className="m2-stat-line">
                  <span>Loot &amp; Stones Bonus</span>
                  <span className="m2-stat-val">+{stats.combatLootPct}%</span>
                </div>
                <div className="m2-stat-divider">Qi &amp; Spells</div>
                <div className="m2-stat-line">
                  <span>Max Qi Pool</span>
                  <span className="m2-stat-val" style={{ color: '#38bdf8' }}>
                    {formatNumber(stats.maxQi)}
                  </span>
                </div>
                <div className="m2-stat-line">
                  <span>Qi Regeneration</span>
                  <span className="m2-stat-val" style={{ color: '#38bdf8' }}>
                    +{stats.qiRegenPerSec}/s
                  </span>
                </div>
              </div>
            )}

            {/* TAB S: QI SPELLS (Mortal, Immortal, Divine, Forbidden - Melvor Idle 2 Grid) */}
            {playerTab === 'spells' && (
              <div className="m2-spells-panel">
                <div className="m2-spells-heading">Qi Spells</div>

                <div className="m2-spell-schools">
                  {SPELL_SCHOOLS.map((sc) => {
                    const isActive = spellSchool === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        className={`m2-spell-school-btn ${isActive ? 'active' : ''}`}
                        onClick={() => setSpellSchool(sc.id)}
                      >
                        <Sparkles size={11} color={isActive ? '#86efac' : sc.accentColor} />
                        <span>{sc.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="m2-spell-grid">
                  {schoolSpells.map((sp) => {
                    const unlocked = qiArtsLevel >= sp.levelReq;
                    const selected = state.activeSpellId === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        className={`m2-spell-tile ${unlocked ? 'unlocked' : 'locked'} ${selected ? 'selected' : ''}`}
                        onClick={() => {
                          if (unlocked) onSelectSpell(sp.id);
                        }}
                        onMouseEnter={(e) =>
                          setHoveredSpell({
                            spell: sp,
                            unlocked,
                            rect: e.currentTarget.getBoundingClientRect(),
                          })
                        }
                        onMouseLeave={() => setHoveredSpell(null)}
                        onFocus={(e) =>
                          setHoveredSpell({
                            spell: sp,
                            unlocked,
                            rect: e.currentTarget.getBoundingClientRect(),
                          })
                        }
                        onBlur={() => setHoveredSpell(null)}
                        aria-label={unlocked ? sp.name : `Locked spell (Qi Arts Level ${sp.levelReq})`}
                      >
                        {unlocked ? (
                          <SpellGlyph
                            icon={sp.icon}
                            size={22}
                            color={selected ? '#f0fdf4' : sp.accentColor}
                          />
                        ) : (
                          <span className="m2-spell-qmark">?</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="m2-spell-footer">
                  {activeSpell ? (
                    <div className="meta-row" style={{ gap: 6 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: activeSpell.accentColor,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {activeSpell.name} (-{activeSpell.qiCost} Qi)
                      </span>
                      <button
                        type="button"
                        className="btn btn-xs"
                        style={{ padding: '2px 7px', fontSize: 10 }}
                        onClick={() => onSelectSpell(null)}
                      >
                        Clear
                      </button>
                    </div>
                  ) : (
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textAlign: 'center' }}>
                      Qi Arts Lv {qiArtsLevel} - Click an unlocked spell to cast with Qi
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB C: ALL 7 COMBAT SKILLS BREAKDOWN */}
            {playerTab === 'skills' && (
              <div style={{ padding: 9, display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
                {SIDEBAR_COMBAT_SKILLS.map((sid) => {
                  const meta = SKILLS[sid];
                  const prog = getLevelProgress(state.skills[sid].xp);
                  return (
                    <div
                      key={sid}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 5,
                        background: 'var(--bg-inset)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="meta-row" style={{ fontSize: 11.5 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                          <SkillIcon skill={sid} size={13} color={meta.accentColor} />
                          {meta.name}
                        </span>
                        <span className="mono" style={{ color: meta.accentColor, fontWeight: 700 }}>
                          Lv {prog.level}/99
                        </span>
                      </div>
                      <div className="progress-track sm" style={{ marginTop: 4 }}>
                        <div
                          className="progress-fill"
                          style={{ width: `${prog.pct}%`, background: meta.accentColor }}
                        />
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>
                        {meta.subtitle}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SLAUGHTER TASK CARD (Matches Melvor 2 Slayer Task card!) */}
          <section className="m2-stage-panel" style={{ padding: 10, gap: 8 }}>
            <div className="meta-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12.5, color: 'var(--crimson-soft)' }}>
                <Skull size={14} /> Slaughter Task
              </span>
              <button
                type="button"
                className="btn btn-xs"
                onClick={() => setSlaughterModalOpen(true)}
              >
                Slaughter Masters
              </button>
            </div>

            {slaughterTargetMonster && (activeAreaTask || state.slaughterTask) ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div className="meta-row">
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--gold)' }}>
                      {slaughterTargetMonster.name}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                      {activeSlaughterMaster ? `${activeSlaughterMaster.name} - ` : ''}
                      {activeSlaughterZone?.name ?? WORLD_REALMS[slaughterTargetMonster.worldRealm].name}
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {activeAreaTask
                      ? `${activeAreaTask.killedCount} / ${activeAreaTask.targetCount}`
                      : `${state.slaughterTask!.killedCount} / ${state.slaughterTask!.targetCount}`}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-xs btn-jade"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setSelectedZoneId(slaughterTargetMonster.zoneId);
                    setPreviewMonsterId(slaughterTargetMonster.id);
                    onStartCombat(slaughterTargetMonster.id);
                  }}
                >
                  <Swords size={12} /> Jump To Enemy
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-xs btn-gold"
                onClick={() => setSlaughterModalOpen(true)}
              >
                Open Slaughter Masters
              </button>
            )}
          </section>
        </div>

        {/* CENTER BACKDROP / ACTIVE DUEL STATUS */}
        <div className="m2-stage-center-spacer">
          {!activeCombat ? (
            <div
              style={{
                padding: '8px 14px',
                borderRadius: 7,
                background: 'rgba(13, 38, 28, 0.92)',
                border: '1px solid rgba(52, 211, 153, 0.5)',
                color: '#a7f3d0',
                fontSize: 12,
                fontWeight: 600,
                textAlign: 'center',
                maxWidth: 220,
                lineHeight: 1.35,
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.45)',
              }}
            >
              Select an Area below or Jump To Enemy!
            </div>
          ) : activeCombat.paused ? (
            <div
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                background: 'rgba(13, 19, 27, 0.88)',
                border: '1px solid var(--border-gold)',
                fontSize: 11.5,
                textAlign: 'center',
              }}
            >
              <strong style={{ color: 'var(--gold)' }}>Combat Paused</strong>
            </div>
          ) : null}
        </div>

        {/* COLUMN 3: RIGHT ENEMY STATS / DROPS / LOG PANEL */}
        <section className="m2-stage-panel">
          <div className="m2-icon-tabs">
            <button
              type="button"
              className={`m2-icon-tab ${enemyTab === 'stats' ? 'active' : ''}`}
              onClick={() => setEnemyTab('stats')}
              data-tooltip="Enemy Stats"
              aria-label="Enemy Stats"
            >
              <BarChart3 size={14} />
            </button>
            <button
              type="button"
              className={`m2-icon-tab ${enemyTab === 'drops' ? 'active' : ''}`}
              onClick={() => setEnemyTab('drops')}
              data-tooltip="Possible Drops"
              aria-label="Possible Drops"
            >
              <Sparkles size={14} />
            </button>
            <button
              type="button"
              className={`m2-icon-tab ${enemyTab === 'log' ? 'active' : ''}`}
              onClick={() => setEnemyTab('log')}
              data-tooltip="Combat Chronicle"
              aria-label="Combat Chronicle"
            >
              <ScrollText size={14} />
            </button>
          </div>

          {enemyTab === 'stats' && (
            <div className="m2-stat-sheet">
              <div className="m2-stat-divider" style={{ paddingTop: 2 }}>
                Enemy Stats
              </div>
              <div className="m2-stat-line">
                <span>Combat Level</span>
                <span className="m2-stat-val">{shownMonster.combatLevel}</span>
              </div>
              <div className="m2-stat-line">
                <span>World Realm</span>
                <span className="m2-stat-val" style={{ color: WORLD_REALMS[shownMonster.worldRealm].color }}>
                  {WORLD_REALMS[shownMonster.worldRealm].name.split(' ')[0]}
                </span>
              </div>
              <div className="m2-stat-line">
                <span>Max Vitality</span>
                <span className="m2-stat-val" style={{ color: 'var(--crimson-soft)' }}>
                  {formatNumber(shownMonster.maxHp)}
                </span>
              </div>
              <div className="m2-stat-line">
                <span>Max Hit (After DR)</span>
                <span className="m2-stat-val" style={{ color: 'var(--crimson-soft)' }}>
                  {formatNumber(enemyMitigatedMax)}
                </span>
              </div>
              <div className="m2-stat-line">
                <span>Enemy Hit %</span>
                <span className="m2-stat-val">{enemyHitChance}%</span>
              </div>
              <div className="m2-stat-line">
                <span>Defense</span>
                <span className="m2-stat-val">{formatNumber(shownMonster.defense)}</span>
              </div>

              <div className="m2-stat-divider">Rewards</div>
              <div className="m2-stat-line">
                <span>Spirit Stones</span>
                <span className="m2-stat-val">
                  {formatNumber(shownMonster.spiritStones[0])}-{formatNumber(shownMonster.spiritStones[1])}
                </span>
              </div>
              <div className="m2-stat-line">
                <span>Total Slain</span>
                <span className="m2-stat-val">
                  {formatNumber(state.stats.monsterKills[shownMonster.id] ?? 0)}
                </span>
              </div>
            </div>
          )}

          {enemyTab === 'drops' && (
            <div style={{ padding: 9, display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 370, overflowY: 'auto' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>
                Possible Drops from {shownMonster.name}:
              </div>
              {shownMonster.drops.map((d) => {
                const item = ITEMS[d.itemId];
                if (!item) return null;
                const rar = RARITY_META[item.rarity];
                const chancePct = d.chance * 100;
                const dropChanceLabel =
                  chancePct < 1 ? `${chancePct.toFixed(2)}%` : `${Number(chancePct.toFixed(1))}%`;
                const dropQtyLabel =
                  d.minQty === d.maxQty ? `${d.minQty}` : `${d.minQty}-${d.maxQty}`;
                return (
                  <div
                    key={d.itemId}
                    className="meta-row"
                    style={{
                      padding: '5px 7px',
                      borderRadius: 5,
                      background: rar.bg,
                      border: `1px solid ${rar.border}`,
                      fontSize: 11,
                      cursor: 'help',
                    }}
                    onMouseEnter={(e) =>
                      setHoveredEquip({
                        itemId: d.itemId,
                        anchorRect: e.currentTarget.getBoundingClientRect(),
                        dropChanceLabel,
                        dropQtyLabel,
                      })
                    }
                    onMouseLeave={() => setHoveredEquip(null)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: rar.color, fontWeight: 600 }}>
                      <ItemGlyph icon={item.icon} size={13} color={rar.color} />
                      {item.name}
                    </span>
                    <span className="mono" style={{ color: '#edf2f7' }}>
                      {dropChanceLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {enemyTab === 'log' && (
            <div style={{ padding: 9 }}>
              <div className="combat-log" style={{ maxHeight: 350 }}>
                {!activeCombat ? (
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Engage an enemy to record the Combat Chronicle.
                  </div>
                ) : (
                  activeCombat.combatLog.map((entry) => (
                    <div key={entry.id} className={`log-entry ${entry.kind}`}>
                      <span>{entry.text}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ============================================================
          BOTTOM COMBAT ACTION BAR (Matches Melvor 2 Image 1!)
      ============================================================ */}
      <div className="m2-combat-bottom">
        {/* Healing Food / Pill Selector + Consume Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="input"
            style={{ width: 'auto', minWidth: 185, padding: '6px 8px', fontSize: 12 }}
            value={equippedPillId ?? ''}
            onChange={(e) => onEquipPill(e.target.value || null)}
          >
            <option value="">No Pill / Meal</option>
            {healingItemsOwned.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (+{p.healAmount} HP) ×{formatNumber(state.inventory[p.id])}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-sm btn-jade"
            disabled={!equippedPill || equippedPillCount <= 0 || state.currentHp >= stats.maxHp}
            onClick={onEatPill}
          >
            <Heart size={13} /> Eat {equippedPill ? `(+${equippedPill.healAmount})` : ''}
          </button>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={state.settings.autoEatEnabled}
              onChange={(e) => onUpdateSettings({ autoEatEnabled: e.target.checked })}
            />
            Auto ≤ {stats.autoEatThresholdPct}%
          </label>
        </div>

        {/* Center/Right Controls: Pause/Fight, Select Area, Run from Combat */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {activeCombat ? (
            <button
              type="button"
              className="btn btn-sm"
              onClick={onTogglePauseCombat}
            >
              {activeCombat.paused ? (
                <>
                  <Play size={13} /> Resume Fight
                </>
              ) : (
                <>
                  <Pause size={13} /> Pause Fight
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-jade"
              disabled={!isZoneUnlocked(state, shownMonster.zoneId)}
              onClick={() => onStartCombat(shownMonster.id)}
            >
              <Play size={13} /> Fight {shownMonster.name}
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm btn-gold"
            onClick={() => setAreaModalOpen(true)}
          >
            <Compass size={13} />{' '}
            {activeCombat ? effectiveZone.name : 'Select Hunting Area'}
          </button>

          <button
            type="button"
            className="btn btn-sm btn-crimson"
            disabled={!activeCombat}
            onClick={onStopAction}
          >
            <Square size={12} /> Run from Combat
          </button>
        </div>
      </div>

      {hoveredEquip && <ItemHoverTooltip hovered={hoveredEquip} state={state} />}

      {/* ============================================================
          EQUIPMENT SLOT POP-OUT PICKER WINDOW (Melvor Idle 2 Style!)
      ============================================================ */}
      {pickerSlot && (
        <EquipmentSlotPickerModal
          slot={pickerSlot}
          onClose={() => setPickerSlot(null)}
        />
      )}

      {/* ============================================================
          SELECT HUNTING AREA MODAL (Melvor Idle 2 Style!)
      ============================================================ */}
      {areaModalOpen && (
        <CombatAreaModal
          initialZoneId={effectiveZone.id}
          onClose={() => setAreaModalOpen(false)}
          onSelectMonsterToFight={(monsterId, zoneId) => {
            setSelectedZoneId(zoneId);
            setPreviewMonsterId(monsterId);
            onStartCombat(monsterId);
          }}
        />
      )}

      {/* ============================================================
          MELVOR IDLE 2 SLAUGHTER MASTERS & TASKS MODAL
      ============================================================ */}
      {slaughterModalOpen && (
        <SlaughterMastersModal
          onClose={() => setSlaughterModalOpen(false)}
          onStartMasterFight={(_masterId, monsterId, zoneId) => {
            setSelectedZoneId(zoneId);
            setPreviewMonsterId(monsterId);
          }}
        />
      )}

      {hoveredSpell &&
        (() => {
          const { vw, vh } = getScaledViewport();
          const rect = toUiRect(hoveredSpell.rect);
          return createPortal(
            <div
              className="m2-spell-tooltip"
              style={{
                left: Math.max(10, Math.min(vw - 268, rect.left + rect.width / 2 - 128)),
                top:
                  rect.bottom + 210 > vh
                    ? Math.max(10, rect.top - 196)
                    : rect.bottom + 8,
              }}
            >
              <div className="m2-spell-tt-top">
                <SpellGlyph
                  icon={hoveredSpell.spell.icon}
                  size={16}
                  color={hoveredSpell.spell.accentColor}
                />
                <strong style={{ color: '#f8fafc', fontSize: 13 }}>
                  {hoveredSpell.spell.name}
                </strong>
              </div>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: SPELL_SCHOOL_MAP[hoveredSpell.spell.school].accentColor,
                  marginBottom: 2,
                }}
              >
                {SPELL_SCHOOL_MAP[hoveredSpell.spell.school].label.replace(/s$/, '')} ({hoveredSpell.spell.element})
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: hoveredSpell.unlocked ? '#4ade80' : '#fb923c',
                }}
              >
                Requires Qi Arts Level {hoveredSpell.spell.levelReq}
              </div>
              <div className="m2-spell-tt-costs mono">
                <span style={{ color: '#38bdf8' }}>-{hoveredSpell.spell.qiCost} Qi / cast</span>
                {hoveredSpell.spell.hpCostPct && (
                  <span style={{ color: '#fb7185' }}>
                    -{hoveredSpell.spell.hpCostPct}% HP / cast
                  </span>
                )}
              </div>
              <div className="m2-spell-tt-effects">
                <div>+{formatNumber(hoveredSpell.spell.bonusDamage)} Spell Power</div>
                <div>+{Math.round((hoveredSpell.spell.damageMult - 1) * 100)}% Strike Damage</div>
                {hoveredSpell.spell.critBonusPct && (
                  <div>+{hoveredSpell.spell.critBonusPct}% Crit Chance</div>
                )}
                {hoveredSpell.spell.armorPiercePct && (
                  <div>Ignores {hoveredSpell.spell.armorPiercePct}% Enemy Defense</div>
                )}
                {hoveredSpell.spell.lifestealPct && (
                  <div>Restores {hoveredSpell.spell.lifestealPct}% Damage as Vitality</div>
                )}
                {hoveredSpell.spell.guaranteedHit && <div>Guaranteed Hit</div>}
                <div>+{hoveredSpell.spell.bonusQiArtsXp} Bonus Qi Arts XP</div>
              </div>
              <div className="m2-spell-tt-desc">{hoveredSpell.spell.description}</div>
            </div>,
            document.body
          );
        })()}

      {hoveredStance &&
        (() => {
          const { vw, vh } = getScaledViewport();
          const rect = toUiRect(hoveredStance.rect);
          return createPortal(
            <div
              className="m2-stance-tooltip"
              style={{
                left: Math.max(10, Math.min(vw - 224, rect.left + rect.width / 2 - 106)),
                top:
                  rect.bottom + 145 > vh
                    ? Math.max(10, rect.top - 128)
                    : rect.bottom + 8,
              }}
            >
              <div className="m2-stance-tt-effect">{hoveredStance.opt.effectNote}</div>
              <div className="m2-stance-tt-heading">Trains</div>
              <div className="m2-stance-tt-list">
                {hoveredStance.opt.xpBreakdown.map((row) => (
                  <div key={row.skill} className="m2-stance-tt-row">
                    <SkillIcon
                      skill={row.skill}
                      size={14}
                      color={SKILLS[row.skill].accentColor}
                    />
                    <strong style={{ color: '#f1f5f9' }}>{SKILLS[row.skill].name}</strong>
                    <span className="mono" style={{ color: '#cbd5e1' }}>
                      {row.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>,
            document.body
          );
        })()}
    </div>
  );
};
