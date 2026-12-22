import React, { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { RARITY_META } from '../data/items';
import { EQUIPABLE_SKILL_IDS } from '../data/skillGear';
import { SKILLS } from '../data/skills';
import { SOUL_GEAR_BY_ID } from '../data/soulGear';
import { getAllItemRequirements, getSkillLevel } from '../engine/modifiers';
import { useGame } from '../state/GameContext';
import type { EquipableSkillId, ItemDef } from '../types/game';
import { EquipmentSlotIcon, ItemGlyph, SkillIcon } from './Icons';
import { EquipmentComparison, nextComparisonLoadout, resolveComparedItem } from './ItemHoverTooltip';

export const RingEquipmentCard: React.FC<{ item: ItemDef }> = ({ item }) => {
  const { state, onEquipItem, onEquipSkillItem, setActiveView } = useGame();
  const soulGear = SOUL_GEAR_BY_ID[item.id];
  const [universalSkill, setUniversalSkill] = useState<EquipableSkillId>(EQUIPABLE_SKILL_IDS[0]);
  const [compareIndex, setCompareIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const skill = item.skillGearSkill === 'all' ? universalSkill : item.skillGearSkill;
  const target = resolveComparedItem(state, item, state.activeLoadoutIndex, universalSkill);
  const comparison = compareIndex === null || compareIndex === state.activeLoadoutIndex
    ? target
    : resolveComparedItem(state, item, compareIndex, universalSkill);
  const equipped = target.comparedItem;
  const alreadyEquipped = equipped?.id === item.id;
  const rarity = RARITY_META[item.rarity];
  const cycle = () => setCompareIndex((index) =>
    nextComparisonLoadout(state.loadouts, index ?? state.activeLoadoutIndex)
  );

  return (
    <div className="m2-ring-card m2-ring-equip">
      <div className="meta-row">
        <strong>{soulGear ? 'Soul Gear' : 'Equip Item'}</strong>
        <button
          type="button"
          className="btn btn-xs"
          onClick={() => {
            setCompareIndex(state.activeLoadoutIndex);
            dialog.current?.showModal();
          }}
        >
          View Item Stats
        </button>
      </div>
      {item.skillGearSkill === 'all' && (
        <select
          className="input"
          aria-label="Skill loadout"
          value={universalSkill}
          onChange={(e) => setUniversalSkill(EQUIPABLE_SKILL_IDS[e.target.selectedIndex])}
        >
          {EQUIPABLE_SKILL_IDS.map((id) => (
            <option key={id} value={id}>{SKILLS[id].name}</option>
          ))}
        </select>
      )}
      {soulGear ? (
        <button type="button" className="btn btn-sm" onClick={() => setActiveView('soulCultivation')}>
          Go to Soul Forging
        </button>
      ) : (
        <button
          type="button"
          className="m2-ring-equip-target"
          disabled={alreadyEquipped}
          onClick={() => skill ? onEquipSkillItem(skill, item.id) : onEquipItem(item.id)}
        >
          <span className="m2-ring-equip-slot">
            Equip To:
            {target.slot && <EquipmentSlotIcon slot={target.slot} size={17} color="currentColor" />}
            <strong>{target.slotLabel}</strong>
            <span className="m2-ring-equip-loadout">{target.loadoutLabel}</span>
          </span>
          {alreadyEquipped ? 'Already equipped' : equipped ? (
            <span className="m2-ring-replacement">
              <ItemGlyph icon={equipped.icon} size={28} color={RARITY_META[equipped.rarity].color} />
              <span>
                Will Replace:
                <strong style={{ color: RARITY_META[equipped.rarity].color }}>
                  {equipped.name}
                </strong>
              </span>
            </span>
          ) : 'Empty slot'}
        </button>
      )}

      <dialog
        ref={dialog}
        className="modal-card m2-ring-stats"
        aria-label={`${item.name} item stats`}
        onClose={() => setCompareIndex(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (target.canCycleLoadouts && e.key.toLowerCase() === 'q' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            cycle();
          }
        }}
      >
        <button
          type="button"
          aria-label="Close item stats"
          className="m2-inspector-close-btn"
          onClick={() => dialog.current?.close()}
        >
          <X size={17} />
        </button>
        {compareIndex !== null && (
          <div className="m2-ring-stats-layout">
            <div className="m2-ring-card m2-ring-stats-summary">
              <strong style={{ color: rarity.color }}>{item.name}</strong>
              <div className="m2-ring-stats-icon" style={{ background: rarity.bg, borderColor: rarity.border }}>
                <ItemGlyph icon={item.icon} size={64} color={rarity.color} />
              </div>
              <span>{rarity.label} · {comparison.slotLabel}</span>
              {getAllItemRequirements(item).map(({ skill, level }) => {
                const met = getSkillLevel(state, skill) >= level;
                return (
                  <strong key={skill} style={{ color: met ? 'var(--emerald)' : 'var(--crimson-soft)' }}>
                    <SkillIcon skill={skill} size={15} /> {SKILLS[skill].name} Level {level}
                  </strong>
                );
              })}
              <p>{item.description}</p>
            </div>
            <EquipmentComparison item={item} target={comparison} onCycle={cycle} />
          </div>
        )}
      </dialog>
    </div>
  );
};
