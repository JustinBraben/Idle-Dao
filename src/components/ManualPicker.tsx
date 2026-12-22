import { useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Check, Lock, X } from 'lucide-react';
import { BODY_MANUAL_IDS } from '../data/bodyRefining';
import { ITEMS, RARITY_META } from '../data/items';
import { QI_MANUAL_IDS } from '../data/qiCultivation';
import { isWorldRealmUnlocked, WORLD_REALMS } from '../data/realms';
import { SKILLS } from '../data/skills';
import { SCRIPTURES } from '../data/soulForging';
import { getSkillLevel, isBodyManualUnlocked, isQiManualUnlocked } from '../engine/modifiers';
import { useGame } from '../state/GameContext';
import { ItemDef, WorldRealmId } from '../types/game';
import { ItemGlyph } from './Icons';
import { HoveredDropState, ItemHoverTooltip } from './ItemHoverTooltip';

function ManualRealmBadge({ realm }: { realm: WorldRealmId }) {
  const { name, color } = WORLD_REALMS[realm];
  return (
    <span className="badge" style={{ fontSize: 9.5, color, borderColor: `${color}44` }}>
      {name.split(' ')[0]}
    </span>
  );
}

function ManualUnlockHint({ source }: { source: string }) {
  return (
    <div className="m2-manual-card m2-manual-unlock">
      <Lock size={16} aria-hidden="true" />
      <div>
        <strong>How to unlock</strong>
        {source}
      </div>
    </div>
  );
}

interface ManualPickerProps {
  skill: 'qiCultivation' | 'bodyCultivation' | 'soulCultivation';
  manual: ItemDef | null;
  subtitle?: string;
}

export function ManualPicker({ skill, manual, subtitle }: ManualPickerProps) {
  const { state, onEquipQiManual, onEquipBodyManual, onSoulCommand } = useGame();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<HoveredDropState | null>(null);
  const qi = skill === 'qiCultivation';
  const soul = skill === 'soulCultivation';
  const label = soul ? 'Mind Scripture' : qi ? 'Qi Manual' : 'Body Manual';
  const manualIds = soul ? SCRIPTURES.map(s => s.id) : qi ? QI_MANUAL_IDS : BODY_MANUAL_IDS;
  const isUnlocked = (id: string) => soul ? state.soulForging.scriptures.includes(id)
    : qi ? isQiManualUnlocked(state, id) : isBodyManualUnlocked(state, id);
  const ownedCount = manualIds.filter(isUnlocked).length;
  const equip = soul ? (id: string) => onSoulCommand({ type: 'scripture', id }) : qi ? onEquipQiManual : onEquipBodyManual;
  const level = getSkillLevel(state, skill);
  const title = soul ? 'Mind Scriptures' : `${SKILLS[skill].name} Manuals`;
  const rarity = RARITY_META[manual?.rarity ?? 'mortal'];
  const tier = manual?.qiManual?.tier ?? manual?.bodyManual?.tier ?? manual?.mindScripture?.tier;
  const showDetails = (id: string, target: HTMLButtonElement) =>
    setHovered({ itemId: id, anchorRect: target.getBoundingClientRect() });
  const togglePicker = () => {
    setHovered(null);
    setOpen(!open);
  };

  const picker = open && createPortal(
    <div className="modal-backdrop" onClick={togglePicker}>
      <div className="m2-equip-picker m2-manual-picker" onClick={(e) => e.stopPropagation()}>
        <div className="m2-equip-picker-header">
          <BookOpen size={17} color={qi ? 'var(--jade)' : 'var(--gold)'} />
          <h3 className="serif">{title} ({ownedCount}/{manualIds.length})</h3>
          <button type="button" className="m2-equip-picker-close" onClick={togglePicker} aria-label={`Close ${title}`}>
            <X size={16} />
          </button>
        </div>
        <div className="m2-manual-picker-grid">
          {manualIds.map((id) => {
            const item = ITEMS[id];
            const meta = item?.qiManual ?? item?.bodyManual ?? item?.mindScripture;
            if (!meta) return null;
            if (!soul && !isUnlocked(id)) {
              return <ManualUnlockHint key={id} source={meta.sourceHint} />;
            }
            const rarity = RARITY_META[item.rarity];
            const equipped = manual?.id === id;
            let requirement: string | undefined;
            if (!isUnlocked(id)) {
              requirement = 'Locked';
            } else if ((qi || soul) && !isWorldRealmUnlocked(state.worldRealm, item.worldRealm)) {
              requirement = WORLD_REALMS[item.worldRealm].name;
            } else if (level < meta.levelReq) {
              requirement = `Lv ${meta.levelReq}`;
            } else if (item.qiManual && state.paths.cultivation.stageIndex < item.qiManual.minPathStageIndex) {
              requirement = 'Stage required';
            }
            return (
              <button
                key={id}
                type="button"
                className={`m2-manual-card${equipped ? ' equipped' : ''}`}
                style={{ borderColor: equipped ? 'var(--emerald)' : rarity.border }}
                aria-disabled={equipped || Boolean(requirement)}
                onMouseEnter={(e) => showDetails(id, e.currentTarget)}
                onMouseLeave={() => setHovered(null)}
                onFocus={(e) => showDetails(id, e.currentTarget)}
                onBlur={() => setHovered(null)}
                onClick={() => {
                  if (equipped || requirement) return;
                  equip(id);
                  togglePicker();
                }}
              >
                <span className="item-icon-box" style={{ borderColor: rarity.border, background: rarity.bg }}>
                  <ItemGlyph icon={item.icon} size={18} color={rarity.color} />
                  <span className="m2-manual-tier mono">T{meta.tier}</span>
                </span>
                <span className="m2-manual-name">
                  <strong style={{ color: rarity.color }}>{item.name}</strong>
                  <ManualRealmBadge realm={item.worldRealm} />
                </span>
                {equipped ? (
                  <span className="badge jade"><Check size={11} /> Slotted</span>
                ) : requirement ? (
                  <span className="badge crimson"><Lock size={10} /> {requirement}</span>
                ) : (
                  <span className="badge gold">Slot</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );

  return (
    <div
      className="panel m2-slotted-manual"
      style={{ borderColor: `${manual?.qiManual?.accentColor ?? manual?.mindScripture?.accentColor ?? '#2dd4bf'}55` }}
    >
      <div className="m2-slotted-manual-info">
        <button
          type="button"
          className="m2-manual-slot"
          aria-label={`Change ${label}`}
          style={{ borderColor: rarity.border, background: rarity.bg }}
          onClick={togglePicker}
          onMouseEnter={(e) => manual && showDetails(manual.id, e.currentTarget)}
          onMouseLeave={() => setHovered(null)}
          onFocus={(e) => manual && showDetails(manual.id, e.currentTarget)}
          onBlur={() => setHovered(null)}
        >
          <ItemGlyph icon={manual?.icon ?? 'scroll'} size={22} color={rarity.color} />
          {tier && <span className="m2-manual-tier mono">T{tier}</span>}
        </button>
        <div>
          <div className="m2-slotted-manual-meta">
            <strong>Slotted {label}</strong>
            <span className="mono">{ownedCount}/{manualIds.length} Discovered</span>
            {manual && <ManualRealmBadge realm={manual.worldRealm} />}
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: rarity.color, marginTop: 1 }}>
            {manual?.name ?? 'No Manual Slotted'}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
            {subtitle ?? manual?.description}
          </div>
        </div>
      </div>
      <button type="button" className="btn btn-sm btn-gold" onClick={togglePicker}>
        <BookOpen size={14} /> Change {soul ? 'Scripture' : 'Manual'}
      </button>
      {picker}
      {hovered && <ItemHoverTooltip hovered={hovered} state={state} />}
    </div>
  );
}
