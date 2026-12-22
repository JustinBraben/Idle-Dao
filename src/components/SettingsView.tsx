import React, { useMemo, useState } from 'react';
import {
  Clock,
  Copy,
  Crown,
  Download,
  Package,
  RotateCcw,
  Save,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Unlock,
  Upload,
  Wrench,
} from 'lucide-react';
import { BODY_MANUAL_IDS, BODY_TRAINING_METHODS } from '../data/bodyRefining';
import { formatItemCategory, ITEMS, RARITY_META } from '../data/items';
import { QI_MANUAL_IDS } from '../data/qiCultivation';
import {
  DAO_PATHS,
  getPathStages,
  WORLD_REALM_ORDER,
  WORLD_REALMS,
} from '../data/realms';
import { SKILL_ORDER, SKILLS } from '../data/skills';
import { SOUL_THRESHOLDS } from '../data/soulForging';
import {
  ADMIN_SOUL_ITEM_IDS,
  adminAddResources,
  adminCompleteQuests,
  adminFillMasteryPools,
  adminFillPathEssence,
  adminGrantBreakthroughKit,
  adminGrantGearKit,
  adminGrantSoulKit,
  adminItemUnlocked,
  adminSetPathStage,
  adminSetSkillLevel,
  adminSetWorldRealm,
  adminSpawnItem,
  adminUnlockAllSlotsAndUpgrades,
} from '../engine/admin';
import { adminTriggerDeath } from '../engine/death';
import { getSkillLevel } from '../engine/modifiers';
import { adminSetSoulDamage } from '../engine/soulForging';
import { useGame } from '../state/GameContext';
import { DaoPathId, ItemDef, SkillId, WorldRealmId } from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

type AdminItemFilterId =
  | 'all'
  | 'weapons'
  | 'armor'
  | 'arrays'
  | 'talismans'
  | 'companions'
  | 'pills_food'
  | 'herbs_farm'
  | 'ores_mats'
  | 'breakthrough'
  | 'manuals'
  | 'soul'
  | 'skill_gear'
  | 'maps_misc';

const ADMIN_ITEM_FILTERS: { id: AdminItemFilterId; label: string; match: (it: ItemDef) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  {
    id: 'weapons',
    label: 'Weapons',
    match: (it) => it.slot === 'mainHand' || it.slot === 'offHand',
  },
  {
    id: 'armor',
    label: 'Armor & Qi Gear',
    match: (it) =>
      it.slot === 'head' ||
      it.slot === 'chest' ||
      it.slot === 'legs' ||
      it.slot === 'boots' ||
      it.slot === 'utility',
  },
  {
    id: 'arrays',
    label: 'Array Tools',
    match: (it) => it.category === 'array' || it.slot === 'arrayPlate',
  },
  {
    id: 'talismans',
    label: 'Talismans',
    match: (it) => it.category === 'talisman' || it.slot === 'talismanPouch',
  },
  {
    id: 'companions',
    label: 'Companions',
    match: (it) => it.slot === 'companion' || it.category === 'puppet',
  },
  {
    id: 'pills_food',
    label: 'Pills & Food',
    match: (it) =>
      it.category === 'healing_pill' ||
      it.category === 'cultivation_pill' ||
      it.category === 'food' ||
      it.category === 'fish' ||
      Boolean(it.isCombatConsumable),
  },
  {
    id: 'herbs_farm',
    label: 'Herbs & Seeds',
    match: (it) => it.category === 'herb' || it.category === 'seed',
  },
  {
    id: 'ores_mats',
    label: 'Ores & Mats',
    match: (it) =>
      (it.category === 'ore' || it.category === 'material') && !it.id.startsWith('map_'),
  },
  {
    id: 'breakthrough',
    label: 'Breakthrough',
    match: (it) => Boolean(it.breakthroughPrep || it.category === 'breakthrough_pill'),
  },
  {
    id: 'manuals',
    label: 'Manuals',
    match: (it) => it.category === 'body_manual' || it.category === 'qi_manual' || it.category === 'mind_scripture',
  },
  {
    id: 'soul',
    label: 'Soul Forging',
    match: (it) => ADMIN_SOUL_ITEM_IDS.has(it.id),
  },
  {
    id: 'skill_gear',
    label: 'Skill Gear',
    match: (it) => it.category === 'skill_gear',
  },
  {
    id: 'maps_misc',
    label: 'Maps & Special',
    match: (it) => it.id.startsWith('map_'),
  },
];

export const SettingsView: React.FC = () => {
  const {
    state,
    lastSavedAt,
    onUpdateSettings,
    onRenameDaoist,
    onSaveNow,
    onExportSave,
    onImportSave,
    onResetSave,
    onSimulateTime,
    onRunAdmin,
  } = useGame();

  const [nameInput, setNameInput] = useState(state.daoistName);
  const [exportText, setExportText] = useState('');
  const [importText, setImportText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  // Admin Testing Panel local UI state
  const [adminSkillId, setAdminSkillId] = useState<SkillId>('qiCultivation');
  const [adminSkillLvl, setAdminSkillLvl] = useState<number>(50);
  const [itemSearch, setItemSearch] = useState('');
  const [itemCategoryFilter, setItemCategoryFilter] = useState<AdminItemFilterId>('all');
  const [itemRealmFilter, setItemRealmFilter] = useState<'all' | WorldRealmId>('all');
  const [spawnQtyPreset, setSpawnQtyPreset] = useState<number>(10);
  const [hoveredItem, setHoveredItem] = useState<HoveredDropState | null>(null);

  const adminEnabled = Boolean(state.settings.adminMode);
  const { damage, injured } = state.soulForging;
  const setSoulDamage = (amount: number) =>
    onRunAdmin(
      (s) => adminSetSoulDamage(s, amount),
      amount === 100 ? 'Triggered Soul Injury' : amount === 0 ? 'Soul fully healed' : `Soul Damage set to ${amount}`
    );

  const allItemsList = useMemo(() => Object.values(ITEMS), []);

  const filteredSpawnItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    const catDef = ADMIN_ITEM_FILTERS.find((f) => f.id === itemCategoryFilter) ?? ADMIN_ITEM_FILTERS[0];
    return allItemsList.filter((it) => {
      if (itemRealmFilter !== 'all' && it.worldRealm !== itemRealmFilter) return false;
      if (!catDef.match(it)) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.id.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        (it.slot && it.slot.toLowerCase().includes(q)) ||
        formatItemCategory(it.category).toLowerCase().includes(q)
      );
    });
  }, [allItemsList, itemSearch, itemCategoryFilter, itemRealmFilter]);

  const handleExport = () => {
    const str = onExportSave();
    setExportText(str);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(str).catch(() => {});
    }
  };

  const handleImport = () => {
    if (onImportSave(importText)) {
      setImportText('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Cultivator Preferences */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="panel-title">
              <Sliders size={17} color="var(--jade)" /> Cultivator Preferences
            </h2>
            <p className="panel-subtitle">
              Last saved: {new Date(lastSavedAt).toLocaleTimeString()} (auto-saves every 5s)
            </p>
          </div>
          <button type="button" className="btn btn-sm btn-jade" onClick={onSaveNow}>
            <Save size={14} /> Save Now
          </button>
        </div>

        <div className="grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Daoist Name</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                className="input"
                maxLength={24}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onRenameDaoist(nameInput)}
              >
                Apply
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={state.settings.showToasts}
                onChange={(e) => onUpdateSettings({ showToasts: e.target.checked })}
              />
              Show Level-Up &amp; Loot Notifications
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={state.settings.autoEatEnabled}
                onChange={(e) => onUpdateSettings({ autoEatEnabled: e.target.checked })}
              />
              Auto-Consume Healing Pills in Combat
            </label>
          </div>
        </div>
      </div>

      {/* Time Dilation Array (Iteration & Testing Sandbox) */}
      <div
        className="panel"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          borderColor: 'rgba(245, 200, 92, 0.3)',
        }}
      >
        <div>
          <h3 className="panel-title">
            <Clock size={16} color="var(--gold)" /> Time Dilation Array (Playtest Tools)
          </h3>
          <p className="panel-subtitle">
            Accelerate tick speed or simulate offline seclusion to test progression pacing and balance.
          </p>
        </div>

        <div className="grid-2">
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Simulation Speed Multiplier
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(adminEnabled ? [1, 2, 5, 10, 25] : [1, 2, 5]).map((mult) => (
                <button
                  key={mult}
                  type="button"
                  className={`btn btn-sm ${state.settings.gameSpeedMultiplier === mult ? 'btn-gold' : ''}`}
                  onClick={() => onUpdateSettings({ gameSpeedMultiplier: mult })}
                >
                  {mult}x Speed
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Test Offline Retreat (Runs active task)
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onSimulateTime(600)}
              >
                +10 Min
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onSimulateTime(3600)}
              >
                +1 Hour
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onSimulateTime(14400)}
              >
                +4 Hours
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================
          ADMIN TESTING CONSOLE (Full Late-Game QA & Sandbox Controls)
      ============================================================ */}
      <div
        className="panel"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          borderColor: adminEnabled ? 'rgba(251, 113, 133, 0.55)' : 'var(--border-subtle)',
          background: adminEnabled ? 'rgba(251, 113, 133, 0.04)' : undefined,
        }}
      >
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="panel-title" style={{ color: adminEnabled ? 'var(--crimson-soft)' : 'var(--text-primary)' }}>
              <Wrench size={16} color={adminEnabled ? 'var(--crimson-soft)' : 'var(--gold)'} /> Admin Testing Console
            </h3>
            <p className="panel-subtitle">
              Enable sandbox controls to jump World Realms, set cultivation stages &amp; skill levels, complete quests, and spawn any item or breakthrough kit.
            </p>
          </div>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 11px',
              borderRadius: 'var(--radius-sm)',
              border: `1px solid ${adminEnabled ? 'rgba(251, 113, 133, 0.6)' : 'var(--border-subtle)'}`,
              background: adminEnabled ? 'rgba(251, 113, 133, 0.14)' : 'var(--bg-inset)',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 700,
              color: adminEnabled ? '#fda4af' : 'var(--text-secondary)',
            }}
          >
            <input
              type="checkbox"
              checked={adminEnabled}
              onChange={(e) => onUpdateSettings({ adminMode: e.target.checked })}
            />
            {adminEnabled ? 'Admin Mode ON' : 'Enable Admin Mode'}
          </label>
        </div>

        {adminEnabled && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* 1. World Realm & Quests */}
            <div className="grid-2">
              <div style={{ padding: 11, borderRadius: 'var(--radius-sm)', background: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Crown size={14} /> World Realm Ascension
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {WORLD_REALM_ORDER.map((wid) => {
                    const def = WORLD_REALMS[wid];
                    const active = state.worldRealm === wid;
                    return (
                      <button
                        key={wid}
                        type="button"
                        className={`btn btn-xs ${active ? 'btn-gold' : ''}`}
                        style={{ borderColor: active ? def.color : undefined }}
                        onClick={() =>
                          onRunAdmin(
                            (s) => adminSetWorldRealm(s, wid),
                            `Switched to ${def.name}`,
                            'Prior chronicles unlocked and path stages synced.'
                          )
                        }
                      >
                        {def.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ padding: 11, borderRadius: 'var(--radius-sm)', background: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--azure)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Shield size={14} /> Quest Progression
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() =>
                      onRunAdmin((s) => adminCompleteQuests(s, 'current'), 'Completed Active Quest')
                    }
                  >
                    Complete Active
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-jade"
                    onClick={() =>
                      onRunAdmin((s) => adminCompleteQuests(s, 'mortal'), 'Completed Mortal Chronicles')
                    }
                  >
                    Finish Mortal
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-gold"
                    onClick={() =>
                      onRunAdmin((s) => adminCompleteQuests(s, 'immortal'), 'Completed Immortal Chronicles')
                    }
                  >
                    Finish Immortal
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() =>
                      onRunAdmin((s) => adminCompleteQuests(s, 'all'), 'Completed All Quests')
                    }
                  >
                    Finish All
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Three Cultivation Paths Editor */}
            <div style={{ padding: 11, borderRadius: 'var(--radius-sm)', background: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div className="meta-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--jade)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={14} /> Cultivation, Body &amp; Soul Path Stages
                </div>
                <button
                  type="button"
                  className="btn btn-xs btn-gold"
                  onClick={() =>
                    onRunAdmin((s) => adminFillPathEssence(s), 'Filled Qi and Body Reserves')
                  }
                >
                  Fill Qi &amp; Body Reserves (100%)
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 8 }}>
                {(['cultivation', 'body', 'soul'] as DaoPathId[]).map((p) => {
                  const stages = getPathStages(p);
                  const curIdx = state.paths[p].stageIndex;
                  const meta = DAO_PATHS[p];
                  return (
                    <div
                      key={p}
                      style={{
                        padding: 8,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div className="meta-row" style={{ fontSize: 11.5 }}>
                        <strong style={{ color: meta.color }}>{meta.name}</strong>
                        <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                          Stage {curIdx + 1}/{stages.length}
                        </span>
                      </div>
                      <select
                        className="input"
                        style={{ fontSize: 11.5, padding: '4px 6px' }}
                        value={curIdx}
                        onChange={(e) => {
                          const idx = Number(e.target.value);
                          onRunAdmin(
                            (s) => adminSetPathStage(s, p, idx),
                            `${meta.name} → ${stages[idx].fullTitle}`
                          );
                        }}
                      >
                        {stages.map((st) => (
                          <option key={st.index} value={st.index}>
                            [{WORLD_REALMS[st.worldRealm].name.split(' ')[0]}] {st.fullTitle}
                          </option>
                        ))}
                      </select>
                      <div style={{ display: 'flex', gap: 5 }}>
                        {p !== 'soul' && (
                          <button
                            type="button"
                            className="btn btn-xs btn-jade"
                            style={{ flex: 1 }}
                            onClick={() =>
                              onRunAdmin(
                                (s) => adminFillPathEssence(s, p),
                                `Filled ${meta.name} Reserve`
                              )
                            }
                          >
                            Fill Reserve
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-xs"
                          disabled={curIdx >= stages.length - 1}
                          onClick={() =>
                            onRunAdmin(
                              (s) => adminSetPathStage(s, p, curIdx + 1),
                              `${meta.name} +1 Stage`
                            )
                          }
                        >
                          +1 Stage
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ padding: 11, borderRadius: 'var(--radius-sm)', background: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="meta-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                <strong style={{ fontSize: 12, color: DAO_PATHS.soul.color }}>Soul Forging</strong>
                <span className="mono" style={{ fontSize: 11.5, color: injured ? 'var(--crimson-soft)' : 'var(--text-secondary)' }}>
                  Soul Damage: {Math.ceil(damage)}/100{injured && ' • Injured'}
                </span>
              </div>
              <form
                style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  setSoulDamage(Number(new FormData(e.currentTarget).get('damage')));
                }}
              >
                <input
                  aria-label="Soul Damage"
                  name="damage"
                  type="number"
                  className="input mono"
                  min={0}
                  max={100}
                  required
                  defaultValue={50}
                  style={{ width: 65, fontSize: 11.5, padding: '4px 6px' }}
                />
                <button type="submit" className="btn btn-xs btn-jade">Set Damage</button>
                {[...SOUL_THRESHOLDS, 99].map((amount) => (
                  <button key={amount} type="button" className="btn btn-xs" onClick={() => setSoulDamage(amount)}>
                    {amount}%
                  </button>
                ))}
                <button type="button" className="btn btn-xs btn-crimson" onClick={() => setSoulDamage(100)}>
                  Test Injury (100%)
                </button>
                <button type="button" className="btn btn-xs" onClick={() => setSoulDamage(0)}>Fully Heal</button>
              </form>
            </div>

            {/* 3. Skills, Resources & Unlocks */}
            <div className="grid-2">
              <div style={{ padding: 11, borderRadius: 'var(--radius-sm)', background: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#38bdf8' }}>
                  Skill Levels &amp; Mastery Pools
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {[1, 25, 50, 75, 99].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className="btn btn-xs"
                      onClick={() =>
                        onRunAdmin((s) => adminSetSkillLevel(s, 'all', lvl), `All Skills → Lv ${lvl}`)
                      }
                    >
                      All Lv {lvl}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-xs btn-gold"
                    onClick={() =>
                      onRunAdmin((s) => adminFillMasteryPools(s), 'All Masteries -> Saint')
                    }
                  >
                    Saint All Masteries
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 2 }}>
                  <select
                    className="input"
                    style={{ flex: 1, fontSize: 11.5, padding: '4px 6px' }}
                    value={adminSkillId}
                    onChange={(e) => {
                      const nextSkill = e.target.value as SkillId;
                      setAdminSkillId(nextSkill);
                      setAdminSkillLvl(getSkillLevel(state, nextSkill));
                    }}
                  >
                    {SKILL_ORDER.map((sid) => (
                      <option key={sid} value={sid}>
                        {SKILLS[sid].name} (Lv {getSkillLevel(state, sid)})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    className="input mono"
                    min={1}
                    max={99}
                    style={{ width: 62, fontSize: 11.5, padding: '4px 6px' }}
                    value={adminSkillLvl}
                    onChange={(e) => setAdminSkillLvl(Number(e.target.value))}
                  />
                  <button
                    type="button"
                    className="btn btn-xs btn-jade"
                    onClick={() =>
                      onRunAdmin(
                        (s) => adminSetSkillLevel(s, adminSkillId, adminSkillLvl),
                        `${SKILLS[adminSkillId].name} → Lv ${adminSkillLvl}`
                      )
                    }
                  >
                    Set
                  </button>
                </div>
              </div>

              <div style={{ padding: 11, borderRadius: 'var(--radius-sm)', background: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Unlock size={14} /> Currencies, Slots &amp; Quick Kits
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  <button
                    type="button"
                    className="btn btn-xs btn-gold"
                    onClick={() => onRunAdmin((s) => adminAddResources(s, 100_000, 0), '+100,000 Spirit Stones')}
                  >
                    +100K Stones
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-gold"
                    onClick={() => onRunAdmin((s) => adminAddResources(s, 10_000_000, 0), '+10M Spirit Stones')}
                  >
                    +10M Stones
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => onRunAdmin((s) => adminAddResources(s, 0, 1_000), '+1,000 Starlight Motes')}
                  >
                    +1K Motes
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-jade"
                    onClick={() =>
                      onRunAdmin(
                        (s) => adminUnlockAllSlotsAndUpgrades(s),
                        'Unlocked All Loadouts, Slots & Plots'
                      )
                    }
                  >
                    Unlock All Slots &amp; Plots
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-crimson"
                    onClick={() => onRunAdmin((s) => adminTriggerDeath(s, false), 'Triggered Death (Normal Roll)')}
                  >
                    Test Death
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-crimson"
                    onClick={() => onRunAdmin((s) => adminTriggerDeath(s, true), 'Triggered Death (Forced Gear Loss)')}
                  >
                    Test Death + Gear Loss
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {(['mortal', 'immortal', 'divine'] as WorldRealmId[]).map((wid) => (
                    <button
                      key={`bt-${wid}`}
                      type="button"
                      className="btn btn-xs"
                      onClick={() =>
                        onRunAdmin(
                          (s) => adminGrantBreakthroughKit(s, wid, 10),
                          `Granted ${WORLD_REALMS[wid].name} Breakthrough Kit (×10)`
                        )
                      }
                    >
                      {WORLD_REALMS[wid].name.split(' ')[0]} BT Kit (8 Slots)
                    </button>
                  ))}
                  {(['mortal', 'immortal', 'divine'] as WorldRealmId[]).map((wid) => (
                    <button
                      key={`gear-${wid}`}
                      type="button"
                      className="btn btn-xs"
                      onClick={() =>
                        onRunAdmin(
                          (s) => adminGrantGearKit(s, wid),
                          `Granted ${WORLD_REALMS[wid].name} Combat Gear Kit`
                        )
                      }
                    >
                      {WORLD_REALMS[wid].name.split(' ')[0]} Gear Kit
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-xs btn-gold"
                    onClick={() =>
                      onRunAdmin(
                        (s) => ({
                          ...s,
                          unlockedBodyManuals: Array.from(new Set([...s.unlockedBodyManuals, ...BODY_MANUAL_IDS])),
                        }),
                        'Unlocked All Body Manuals'
                      )
                    }
                  >
                    All Body Manuals
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-gold"
                    data-tooltip="Body Refining Materials"
                    data-tooltip-sub="Grants 25 batches of materials for each training method."
                    onClick={() =>
                      onRunAdmin(
                        (s) => {
                          const inv = { ...s.inventory };
                          for (const method of BODY_TRAINING_METHODS) {
                            for (const ing of method.inputs) {
                              inv[ing.itemId] = (inv[ing.itemId] ?? 0) + ing.qty * 25;
                            }
                          }
                          return { ...s, inventory: inv };
                        },
                        'Granted All Body Refining Materials (×25 Batches)'
                      )
                    }
                  >
                    All Materials
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-jade"
                    onClick={() =>
                      onRunAdmin(
                        (s) => ({
                          ...s,
                          unlockedQiManuals: Array.from(
                            new Set([...(s.unlockedQiManuals ?? []), ...QI_MANUAL_IDS])
                          ),
                        }),
                        'Unlocked All 8 Qi Cultivation Manuals'
                      )
                    }
                  >
                    All Qi Manuals
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-gold"
                    onClick={() => onRunAdmin((s) => adminGrantSoulKit(s, 'mind_scripture'), 'Unlocked All Mind Scriptures')}
                  >
                    All Mind Scriptures
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => onRunAdmin((s) => adminGrantSoulKit(s, 'skill_gear'), 'Granted All Soul Gear')}
                  >
                    All Soul Gear
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => onRunAdmin((s) => adminGrantSoulKit(s, 'material'), 'Granted 50 of Each Soul Material and Blueprint & Unlocked Secret Realm Keys')}
                  >
                    Soul Materials &amp; Blueprints (×50) + Keys
                  </button>
                </div>
              </div>
            </div>

            {/* 4. Categorized Easy Item Spawner */}
            <div style={{ padding: 11, borderRadius: 'var(--radius-sm)', background: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div className="meta-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Package size={14} color="var(--gold)" /> Browse &amp; Spawn Items
                  <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                    ({filteredSpawnItems.length} shown)
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {/* World Realm Filter */}
                  <div style={{ display: 'inline-flex', gap: 3 }}>
                    {(['all', 'mortal', 'immortal', 'divine'] as const).map((rw) => (
                      <button
                        key={rw}
                        type="button"
                        className={`btn btn-xs ${itemRealmFilter === rw ? 'btn-gold' : ''}`}
                        style={{ padding: '2px 7px', fontSize: 10.5 }}
                        onClick={() => setItemRealmFilter(rw)}
                      >
                        {rw === 'all' ? 'All Realms' : WORLD_REALMS[rw].name.split(' ')[0]}
                      </button>
                    ))}
                  </div>

                  {/* Quick Quantity Preset */}
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Qty:</span>
                    {[10, 50, 250, 1000].map((q) => (
                      <button
                        key={q}
                        type="button"
                        className={`btn btn-xs ${spawnQtyPreset === q ? 'btn-jade' : ''}`}
                        style={{ padding: '2px 6px', fontSize: 10 }}
                        onClick={() => setSpawnQtyPreset(q)}
                      >
                        +{q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Search Input */}
              <div style={{ position: 'relative' }}>
                <Search
                  size={13}
                  style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  className="input"
                  style={{ width: '100%', paddingLeft: 28, fontSize: 12 }}
                  placeholder="Optional search by name, slot, or category (or just pick a category tab below)..."
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                />
              </div>

              {/* Category Filter Pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {ADMIN_ITEM_FILTERS.map((cat) => {
                  const active = itemCategoryFilter === cat.id;
                  const count = allItemsList.filter(
                    (it) =>
                      (itemRealmFilter === 'all' || it.worldRealm === itemRealmFilter) &&
                      cat.match(it)
                  ).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`btn btn-xs ${active ? 'btn-gold' : ''}`}
                      style={{ padding: '3px 8px', fontSize: 10.5 }}
                      onClick={() => setItemCategoryFilter(cat.id)}
                    >
                      {cat.label}{' '}
                      <span className="mono" style={{ opacity: 0.72, fontSize: 9.5 }}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Categorized Item Grid */}
              <div
                onScroll={() => setHoveredItem(null)}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 265px), 1fr))',
                  gap: 6,
                  maxHeight: 340,
                  overflowY: 'auto',
                  paddingRight: 2,
                }}
              >
                {filteredSpawnItems.map((it) => {
                  const rar = RARITY_META[it.rarity];
                  const unlocked = adminItemUnlocked(state, it);
                  const showItem = (e: React.SyntheticEvent<HTMLDivElement>) =>
                    setHoveredItem({ itemId: it.id, anchorRect: e.currentTarget.getBoundingClientRect() });

                  return (
                    <div
                      key={it.id}
                      onMouseEnter={showItem}
                      onMouseLeave={() => setHoveredItem(null)}
                      onFocus={showItem}
                      onBlur={() => setHoveredItem(null)}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-card)',
                        border: `1px solid ${rar.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 7,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 6,
                            border: `1px solid ${rar.border}`,
                            background: rar.bg,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <ItemGlyph icon={it.icon} size={15} color={rar.color} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 11.5,
                              fontWeight: 600,
                              color: rar.color,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {it.name}
                          </div>
                          <div style={{ fontSize: 9.5, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {WORLD_REALMS[it.worldRealm].name.split(' ')[0]} • {formatItemCategory(it.category)}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                        <span style={{ fontSize: 9.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {unlocked !== undefined ? (unlocked ? 'Unlocked' : 'Locked') : `Owned ${state.inventory[it.id] ?? 0}`}
                        </span>
                        {unlocked !== undefined ? (
                          <button
                            type="button"
                            className={`btn btn-xs ${unlocked ? '' : 'btn-jade'}`}
                            disabled={unlocked}
                            style={{ padding: '2px 7px', fontSize: 10 }}
                            onClick={() =>
                              onRunAdmin(
                                (s) => adminSpawnItem(s, it.id, 1),
                                `Unlocked ${it.name}`
                              )
                            }
                          >
                            {unlocked ? 'Owned' : 'Unlock'}
                          </button>
                        ) : (
                          <div style={{ display: 'flex', gap: 3 }}>
                            <button
                              type="button"
                              className="btn btn-xs"
                              style={{ padding: '2px 5px', fontSize: 10 }}
                              onClick={() =>
                                onRunAdmin(
                                  (s) => adminSpawnItem(s, it.id, 1),
                                  `Spawned 1× ${it.name}`
                                )
                              }
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              className="btn btn-xs btn-jade"
                              style={{ padding: '2px 6px', fontSize: 10 }}
                              onClick={() =>
                                onRunAdmin(
                                  (s) => adminSpawnItem(s, it.id, spawnQtyPreset),
                                  `Spawned ${spawnQtyPreset}× ${it.name}`
                                )
                              }
                            >
                              +{spawnQtyPreset}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {filteredSpawnItems.length === 0 && (
                  <div style={{ gridColumn: '1 / -1', padding: 14, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
                    No items match the selected filters.
                  </div>
                )}
              </div>
              {hoveredItem && <ItemHoverTooltip hovered={hoveredItem} state={state} />}
            </div>
          </div>
        )}
      </div>

      {/* Export & Import Dao Scroll */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 className="panel-title">Save Transfer (Dao Scroll)</h3>
        <div className="grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button type="button" className="btn btn-sm" onClick={handleExport}>
              <Download size={14} /> Generate &amp; Copy Export String
            </button>
            <textarea
              className="input"
              rows={4}
              readOnly
              placeholder="Click Generate Export String above..."
              value={exportText}
            />
            {exportText && (
              <button
                type="button"
                className="btn btn-xs"
                onClick={() => navigator.clipboard?.writeText(exportText)}
              >
                <Copy size={12} /> Copy Again
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              className="btn btn-sm btn-jade"
              disabled={!importText.trim()}
              onClick={handleImport}
            >
              <Upload size={14} /> Import Dao Scroll
            </button>
            <textarea
              className="input"
              rows={4}
              placeholder="Paste exported base64 or JSON save string here..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div
        className="panel"
        style={{
          borderColor: 'rgba(224, 90, 71, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h3 className="panel-title" style={{ color: 'var(--crimson-soft)' }}>
            Reincarnate (Hard Reset)
          </h3>
          <p className="panel-subtitle">
            Permanently erases your current local save and returns to Qi Condensation Layer I.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            className="btn btn-sm btn-crimson"
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw size={14} /> Reset Progress
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-sm btn-crimson"
              onClick={() => {
                setConfirmReset(false);
                onResetSave();
              }}
            >
              Confirm Reincarnation
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
