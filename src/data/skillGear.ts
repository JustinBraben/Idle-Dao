import {
  EquipableSkillId,
  GameState,
  SkillItemSlotType,
  SkillLoadoutGear,
  SkillLoadoutSlot,
  ViewId,
} from '../types/game';

export type { EquipableSkillId };

export interface SkillLoadoutSlotMeta {
  slot: SkillLoadoutSlot;
  itemSlotType: SkillItemSlotType;
  label: string;
  shortLabel: string;
  description: string;
}

export const SKILL_LOADOUT_SLOTS: SkillLoadoutSlotMeta[] = [
  {
    slot: 'tool',
    itemSlotType: 'tool',
    label: 'Skill Tool',
    shortLabel: 'Tool',
    description: 'Primary implement for this skill (sickle, pickaxe, cauldron, hammer, cushion, rod, etc.).',
  },
  {
    slot: 'head',
    itemSlotType: 'head',
    label: 'Headgear',
    shortLabel: 'Head',
    description: 'Headwear or prospecting lantern enhancing focus and yields.',
  },
  {
    slot: 'chest',
    itemSlotType: 'chest',
    label: 'Chest Attire',
    shortLabel: 'Chest',
    description: 'Robes, aprons, or vestments tailored for cultivation and crafting.',
  },
  {
    slot: 'legs',
    itemSlotType: 'legs',
    label: 'Legwear',
    shortLabel: 'Legs',
    description: 'Spirit trousers and leggings supporting sustained discipline.',
  },
  {
    slot: 'boots',
    itemSlotType: 'boots',
    label: 'Footwear',
    shortLabel: 'Boots',
    description: 'Light-step sandals and boots accelerating activity cadence.',
  },
  {
    slot: 'gloves',
    itemSlotType: 'gloves',
    label: 'Handwear',
    shortLabel: 'Gloves',
    description: 'Gloves and bracers sharpening precision and XP comprehension.',
  },
  {
    slot: 'utility1',
    itemSlotType: 'utility',
    label: 'Utility Slot 1',
    shortLabel: 'Util 1',
    description: 'Holds skill accessories such as baskets, anvils, flame cores, censers, manuals, or mirrors.',
  },
  {
    slot: 'utility2',
    itemSlotType: 'utility',
    label: 'Utility Slot 2',
    shortLabel: 'Util 2',
    description: 'Locked secondary skill accessory slot. Unlock via Skill Utility Seal II in the Sect Pavilion.',
  },
  {
    slot: 'consumable',
    itemSlotType: 'consumable',
    label: 'Consumable',
    shortLabel: 'Cons.',
    description: 'Stackable incense, oils, or brews consumed 1 per action for bonus speed, yield, or preservation.',
  },
];

export const EQUIPABLE_SKILL_IDS: EquipableSkillId[] = [
  'qiCultivation',
  'bodyCultivation',
  'soulCultivation',
  'farming',
  'beastTaming',
  'herbalism',
  'fishing',
  'cooking',
  'mining',
  'forging',
  'alchemy',
  'inscription',
  'arrays',
  'puppetry',
  'divination',
];

const EQUIPABLE_SET = new Set<string>(EQUIPABLE_SKILL_IDS);

export function isEquipableSkillView(view: ViewId): view is EquipableSkillId {
  return EQUIPABLE_SET.has(view);
}

export function emptySkillLoadoutGear(): SkillLoadoutGear {
  return {
    tool: null,
    head: null,
    chest: null,
    legs: null,
    boots: null,
    gloves: null,
    utility1: null,
    utility2: null,
    consumable: null,
  };
}

export function getSkillLoadout(state: GameState, skill: EquipableSkillId): SkillLoadoutGear {
  return state.skillEquipment[skill] ?? emptySkillLoadoutGear();
}

export function countEquippedSkillGear(state: GameState, skill: EquipableSkillId): number {
  const loadout = getSkillLoadout(state, skill);
  let count = 0;
  for (const meta of SKILL_LOADOUT_SLOTS) {
    if (meta.slot === 'utility2' && state.unlockedSkillUtilitySlots < 2) continue;
    const id = loadout[meta.slot];
    if (!id) continue;
    if (meta.slot === 'consumable' && (state.inventory[id] ?? 0) <= 0) continue;
    count++;
  }
  return count;
}

export function getSlotMeta(slot: SkillLoadoutSlot): SkillLoadoutSlotMeta {
  return SKILL_LOADOUT_SLOTS.find((s) => s.slot === slot) ?? SKILL_LOADOUT_SLOTS[0];
}
