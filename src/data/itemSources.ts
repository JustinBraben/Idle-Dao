import { SkillId } from '../types/game';
import { BODY_TRAINING_METHODS, STARTER_BODY_MANUAL_ID } from './bodyRefining';
import { STARTER_QI_MANUAL_ID } from './qiCultivation';
import { DIVINATION_OMEN_OFFERINGS } from './breakthrough';
import { COMBAT_ZONES, MONSTERS } from './combat';
import { CONSTELLATIONS } from './divination';
import { BLANK_ARRAY_PLATE_ID, CONSUMABLE_PLATE_BY_AURA, ITEMS } from './items';
import { COMPANION_BEASTS, FARMING_CROPS, TAMED_BEASTS } from './passive';
import { QUESTS } from './quests';
import { ALL_RECIPES } from './recipes';
import { SHOP_UPGRADES } from './shop';
import { SOUL_ITEMS } from './soulGear';
import { SOUL_KEYS } from './soulForging';
import {
  FISHING_ACTIONS,
  HERBALISM_ACTIONS,
  MINING_ACTIONS,
  SKILLS,
} from './skills';

export interface ItemActivityTag {
  key: string;
  label: string;
  skill?: SkillId;
  specialIcon?: 'combat' | 'quest' | 'map' | 'breakthrough' | 'equip';
  color: string;
}

export interface ItemUsageInfo {
  foundIn: ItemActivityTag[];
  usedIn: ItemActivityTag[];
  unlocksAreas: string[];
}

function skillTag(skill: SkillId): ItemActivityTag {
  const meta = SKILLS[skill];
  return {
    key: `skill:${skill}`,
    label: meta.name,
    skill,
    color: meta.accentColor,
  };
}

const COMBAT_TAG: ItemActivityTag = {
  key: 'special:combat',
  label: 'Combat',
  specialIcon: 'combat',
  color: '#fb7185',
};

const QUEST_TAG: ItemActivityTag = {
  key: 'special:quest',
  label: 'Quests',
  specialIcon: 'quest',
  color: '#f5c85c',
};

const AREA_UNLOCK_TAG: ItemActivityTag = {
  key: 'special:map',
  label: 'Area Unlock',
  specialIcon: 'map',
  color: '#34d399',
};

const BREAKTHROUGH_TAG: ItemActivityTag = {
  key: 'special:breakthrough',
  label: 'Breakthrough',
  specialIcon: 'breakthrough',
  color: '#38bdf8',
};

const EQUIP_TAG: ItemActivityTag = {
  key: 'special:equip',
  label: 'Combat Gear',
  specialIcon: 'equip',
  color: '#f59e0b',
};

let cachedMap: Record<string, ItemUsageInfo> | null = null;

function buildUsageIndex(): Record<string, ItemUsageInfo> {
  const foundSets: Record<string, Map<string, ItemActivityTag>> = {};
  const usedSets: Record<string, Map<string, ItemActivityTag>> = {};
  const areaUnlocks: Record<string, string[]> = {};

  const addFound = (itemId: string, tag: ItemActivityTag) => {
    if (!foundSets[itemId]) foundSets[itemId] = new Map();
    foundSets[itemId].set(tag.key, tag);
  };
  const addUsed = (itemId: string, tag: ItemActivityTag) => {
    if (!usedSets[itemId]) usedSets[itemId] = new Map();
    usedSets[itemId].set(tag.key, tag);
  };

  // 1. Monsters -> Found in Combat
  for (const mob of MONSTERS) {
    for (const d of mob.drops) {
      addFound(d.itemId, COMBAT_TAG);
    }
  }

  // 2. Gathering actions -> Found in Herbalism / Fishing / Mining
  for (const act of [...HERBALISM_ACTIONS, ...FISHING_ACTIONS, ...MINING_ACTIONS]) {
    const tag = skillTag(act.skill);
    addFound(act.itemId, tag);
    if (act.seedDrop) addFound(act.seedDrop.itemId, tag);
    for (const rd of act.rareGearDrops ?? []) addFound(rd.itemId, tag);
  }

  // 3. Body Refining Training Methods -> Inputs & Manuals = Used in Body Refining
  const bodyTag = skillTag('bodyCultivation');
  for (const method of BODY_TRAINING_METHODS) {
    for (const ing of method.inputs) {
      addUsed(ing.itemId, bodyTag);
    }
  }
  addFound(STARTER_BODY_MANUAL_ID, bodyTag);
  addFound(STARTER_QI_MANUAL_ID, skillTag('qiCultivation'));
  for (const upg of SHOP_UPGRADES) {
    if (upg.effect.grantItem && !ITEMS[upg.effect.grantItem.itemId]?.mindScripture) {
      addFound(upg.effect.grantItem.itemId, QUEST_TAG);
    }
  }

  // 3b. Soul Forging
  const soulTag = skillTag('soulCultivation');
  for (const item of Object.values(SOUL_ITEMS)) {
    if (item.category !== 'skill_gear') addFound(item.id, soulTag);
    if (item.mindScripture || item.id === 'demon_core' || SOUL_KEYS.includes(item.id)) addUsed(item.id, soulTag);
  }
  addFound('mat_soul_shard', soulTag);
  addFound('mat_soul_lotus_petal', soulTag);
  addFound('mat_will_crystal', soulTag);

  // 4. Divination Omen offerings (Found in Divination)
  const divTag = skillTag('divination');
  for (const offer of DIVINATION_OMEN_OFFERINGS) {
    addFound(offer.itemId, divTag);
    if (offer.fateShard) addUsed(offer.fateShard, divTag);
  }
  for (const c of CONSTELLATIONS) {
    for (const rd of c.rareGearDrops ?? []) addFound(rd.itemId, divTag);
  }

  // 5. Artisan Recipes -> Outputs = Found in, Inputs = Used in
  for (const rec of ALL_RECIPES) {
    const tag = skillTag(rec.skill);
    if (rec.outputItemId) addFound(rec.outputItemId, tag);
    if (rec.engravesFormationId) {
      addUsed(BLANK_ARRAY_PLATE_ID, tag);
      const plateItemId = CONSUMABLE_PLATE_BY_AURA[rec.engravesFormationId];
      if (plateItemId) addFound(plateItemId, tag);
    }
    for (const rd of rec.rareGearDrops ?? []) addFound(rd.itemId, tag);
    for (const ing of rec.inputs) {
      addUsed(ing.itemId, tag);
    }
  }

  // 6. Spirit Farming & Beast Taming
  const farmTag = skillTag('farming');
  for (const crop of FARMING_CROPS) {
    addFound(crop.harvestItemId, farmTag);
    addUsed(crop.seedItemId, farmTag);
  }
  const tameTag = skillTag('beastTaming');
  for (const beast of TAMED_BEASTS) {
    addFound(beast.produceItemId, tameTag);
    addUsed(beast.feedItemId, tameTag);
  }
  for (const cb of COMPANION_BEASTS) {
    addFound(cb.itemId, tameTag);
    for (const ing of cb.inputs) {
      addUsed(ing.itemId, tameTag);
    }
  }

  // 7. Quests -> Rewards = Found in Quests, Give Steps = Used in Quests
  for (const q of QUESTS) {
    for (const ri of q.reward.items ?? []) {
      addFound(ri.itemId, QUEST_TAG);
    }
    for (const step of q.steps) {
      if (step.objective.type === 'give_item') {
        addUsed(step.objective.itemId, QUEST_TAG);
      }
    }
  }

  // 8. Combat Zone Unlock Conditions (Secret Realm Maps)
  for (const z of COMBAT_ZONES) {
    for (const cond of z.unlockConditions ?? []) {
      if (cond.type === 'item_owned') {
        addUsed(cond.itemId, AREA_UNLOCK_TAG);
        if (!areaUnlocks[cond.itemId]) areaUnlocks[cond.itemId] = [];
        areaUnlocks[cond.itemId].push(z.name);
      }
    }
  }

  // 9. Intrinsic item uses (Equipment, Healing Food/Pills, Breakthrough, Cultivation, Skill Gear)
  for (const item of Object.values(ITEMS)) {
    if (item.slot) {
      addUsed(item.id, EQUIP_TAG);
    }
    if (item.skillGearSkill) {
      if (item.skillGearSkill === 'all') {
        addUsed(item.id, {
          key: 'special:all_skills',
          label: 'All Skills',
          specialIcon: 'equip',
          color: '#2dd4bf',
        });
      } else {
        addUsed(item.id, skillTag(item.skillGearSkill));
      }
    }
    if (item.category === 'healing_pill' || item.category === 'food') {
      addUsed(item.id, COMBAT_TAG);
    }
    if (item.category === 'breakthrough_pill' || item.breakthroughBonus || item.breakthroughPrep) {
      addUsed(item.id, BREAKTHROUGH_TAG);
    }
    if (item.category === 'body_manual' || item.bodyManual) {
      addUsed(item.id, skillTag('bodyCultivation'));
    }
    if (item.category === 'qi_manual' || item.qiManual) {
      addUsed(item.id, skillTag('qiCultivation'));
    }
    if (item.category === 'cultivation_pill') {
      const pSkill: SkillId =
        item.qiPath === 'body'
          ? 'bodyCultivation'
          : item.qiPath === 'soul'
            ? 'soulCultivation'
            : 'qiCultivation';
      addUsed(item.id, skillTag(pSkill));
    }
  }

  const out: Record<string, ItemUsageInfo> = {};
  for (const id of Object.keys(ITEMS)) {
    out[id] = {
      foundIn: foundSets[id] ? Array.from(foundSets[id].values()) : [],
      usedIn: usedSets[id] ? Array.from(usedSets[id].values()) : [],
      unlocksAreas: areaUnlocks[id] ?? [],
    };
  }
  return out;
}

export function getItemUsageInfo(itemId: string): ItemUsageInfo {
  if (!cachedMap) {
    cachedMap = buildUsageIndex();
  }
  return (
    cachedMap[itemId] ?? {
      foundIn: [],
      usedIn: [],
      unlocksAreas: [],
    }
  );
}
