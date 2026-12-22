import {
  GameState,
  ShopCategoryId,
  ShopUpgradeDef,
  SkillId,
  ViewId,
} from '../types/game';
import { SOUL_REALMS, SOUL_THRESHOLDS } from './soulForging';

export interface ShopCategoryMeta {
  id: ShopCategoryId;
  label: string;
  skill?: SkillId;
  iconKey?: 'ring' | 'seals' | 'combat';
  accentColor: string;
}

export const SHOP_CATEGORIES: ShopCategoryMeta[] = [
  { id: 'ring_slots', label: 'Ring Slots', iconKey: 'ring', accentColor: '#f5c85c' },
  { id: 'general', label: 'Seals & Loadouts', iconKey: 'seals', accentColor: '#c084fc' },
  { id: 'combat', label: 'Combat Upgrades', iconKey: 'combat', accentColor: '#fb7185' },
  { id: 'slaughterPath', label: 'Slaughter Path', skill: 'slaughterPath', accentColor: '#f43f5e' },
  { id: 'qiCultivation', label: 'Qi Cultivation', skill: 'qiCultivation', accentColor: '#2dd4bf' },
  { id: 'bodyCultivation', label: 'Body Refining', skill: 'bodyCultivation', accentColor: '#f59e0b' },
  { id: 'soulCultivation', label: 'Soul Forging', skill: 'soulCultivation', accentColor: '#c084fc' },
  { id: 'farming', label: 'Spirit Farming', skill: 'farming', accentColor: '#4ade80' },
  { id: 'beastTaming', label: 'Beast Taming', skill: 'beastTaming', accentColor: '#fb923c' },
  { id: 'herbalism', label: 'Herb Gathering', skill: 'herbalism', accentColor: '#34d399' },
  { id: 'fishing', label: 'Spirit Fishing', skill: 'fishing', accentColor: '#38bdf8' },
  { id: 'cooking', label: 'Spirit Cooking', skill: 'cooking', accentColor: '#fb923c' },
  { id: 'mining', label: 'Spirit Mining', skill: 'mining', accentColor: '#94a3b8' },
  { id: 'forging', label: 'Artifact Forging', skill: 'forging', accentColor: '#f97316' },
  { id: 'alchemy', label: 'Alchemy', skill: 'alchemy', accentColor: '#c084fc' },
  { id: 'inscription', label: 'Talisman Inscription', skill: 'inscription', accentColor: '#f5c85c' },
  { id: 'arrays', label: 'Array Engraving', skill: 'arrays', accentColor: '#2dd4bf' },
  { id: 'puppetry', label: 'Puppetry', skill: 'puppetry', accentColor: '#a78bfa' },
  { id: 'divination', label: 'Divination', skill: 'divination', accentColor: '#60a5fa' },
];

export const SHOP_CATEGORY_MAP: Record<ShopCategoryId, ShopCategoryMeta> =
  SHOP_CATEGORIES.reduce((acc, c) => {
    acc[c.id] = c;
    return acc;
  }, {} as Record<ShopCategoryId, ShopCategoryMeta>);

export function getShopCategoryForView(view: ViewId): ShopCategoryId | null {
  switch (view) {
    case 'inventory':
      return 'ring_slots';
    case 'combat':
      return 'combat';
    case 'qiCultivation':
    case 'bodyCultivation':
    case 'soulCultivation':
    case 'farming':
    case 'beastTaming':
    case 'herbalism':
    case 'fishing':
    case 'cooking':
    case 'mining':
    case 'forging':
    case 'alchemy':
    case 'inscription':
    case 'arrays':
    case 'puppetry':
    case 'divination':
      return view;
    default:
      return null;
  }
}

export const SHOP_UPGRADES: ShopUpgradeDef[] = [
  // =============================================
  // RING SLOTS
  // =============================================
  {
    id: 'shop_spatial_ring',
    name: 'Expand Spatial Ring',
    category: 'ring_slots',
    section: 'Spatial Ring Capacity',
    description: 'Carve deeper dimensional folds into your Spatial Ring to store more item varieties.',
    effectSummary: '+8 Spatial Ring Slots per purchase',
    providesLines: ['+8 Spatial Ring Slots per purchase'],
    cost: 120,
    costMultiplier: 1.65,
    maxPurchases: 12,
    effect: { inventorySlots: 8 },
  },

  // =============================================
  // SEALS & LOADOUTS
  // =============================================
  {
    id: 'shop_loadout_2',
    name: 'Equipment Loadout Seal II',
    category: 'general',
    section: 'Character Equipment Loadouts',
    description: 'Unlock Character Equipment Loadout 2 so you can swap combat & utility builds with one click.',
    effectSummary: 'Unlocks Character Loadout #2 (also unlockable via Mortal Quest #4)',
    providesLines: ['Unlocks Character Loadout #2'],
    cost: 450,
    maxPurchases: 1,
    effect: { unlockLoadoutIndex: 1 },
  },
  {
    id: 'shop_loadout_3',
    name: 'Equipment Loadout Seal III',
    category: 'general',
    section: 'Character Equipment Loadouts',
    description: 'Bind a third spatial array to store a dedicated bossing or Immortal Realm loadout.',
    effectSummary: 'Unlocks Character Loadout #3',
    providesLines: ['Unlocks Character Loadout #3'],
    cost: 3800,
    maxPurchases: 1,
    requiresWorldRealm: 'immortal',
    effect: { unlockLoadoutIndex: 2 },
  },
  {
    id: 'shop_loadout_4',
    name: 'Equipment Loadout Seal IV',
    category: 'general',
    section: 'Character Equipment Loadouts',
    description: 'Master-grade spatial array unlocking a fourth instant-swap Character Equipment Loadout.',
    effectSummary: 'Unlocks Character Loadout #4',
    providesLines: ['Unlocks Character Loadout #4'],
    cost: 42000,
    maxPurchases: 1,
    requiresWorldRealm: 'divine',
    effect: { unlockLoadoutIndex: 3 },
  },
  {
    id: 'shop_skill_utility_slot_2',
    name: 'Skill Utility Seal II',
    category: 'general',
    section: 'Skill Equipment & Breakthrough Seals',
    description: 'Unlocks the 2nd Utility Slot across every Skill Equipment Loadout.',
    effectSummary: 'Unlocks Skill Equipment Utility Slot #2 on all Skills',
    providesLines: ['Unlocks Utility Slot #2 across all Skill Equipment'],
    cost: 480,
    maxPurchases: 1,
    effect: { unlockSkillUtilitySlotIndex: 2 },
  },
  {
    id: 'shop_bt_pedestal_1',
    name: 'Breakthrough Pedestal Charter',
    category: 'general',
    section: 'Skill Equipment & Breakthrough Seals',
    description: 'Inscribes a fourth offering pedestal in your Breakthrough Chamber.',
    effectSummary: 'Unlocks Breakthrough Chamber Slot #4 for Qi Cultivation',
    providesLines: ['Unlocks Breakthrough Chamber Slot #4 (Qi Cultivation)'],
    cost: 2500,
    maxPurchases: 1,
    effect: {},
  },
  {
    id: 'shop_bt_pedestal_2',
    name: 'Celestial Tribulation Altar',
    category: 'general',
    section: 'Skill Equipment & Breakthrough Seals',
    description: 'An immortal-grade offering altar unlocking the seventh Breakthrough Chamber slot.',
    effectSummary: 'Unlocks Breakthrough Chamber Slot #7 for Qi Cultivation',
    providesLines: ['Unlocks Breakthrough Chamber Slot #7 (Qi Cultivation)'],
    cost: 45000,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_bt_pedestal_1',
    requiresWorldRealm: 'immortal',
    effect: {},
  },
  {
    id: 'shop_auto_bt_mortal',
    name: 'Mortal Auto-Breakthrough Array',
    category: 'general',
    section: 'Auto-Breakthrough Formations',
    description:
      'Inscribes an autonomous breakthrough array into your Dantian that attempts Mortal Realm breakthroughs the moment your reserve is full.',
    effectSummary: 'Auto-attempts Mortal Realm Qi Cultivation breakthroughs when reserve is reached',
    providesLines: [
      'Auto-attempts Mortal Realm Qi Cultivation breakthroughs at 100% reserve',
      'Toggleable ON/OFF inside the Qi Cultivation Breakthrough Chamber',
    ],
    cost: 1800,
    maxPurchases: 1,
    effect: { autoBreakthroughWorldRealm: 'mortal' },
  },
  {
    id: 'shop_auto_bt_immortal',
    name: 'Immortal Auto-Breakthrough Array',
    category: 'general',
    section: 'Auto-Breakthrough Formations',
    description:
      'Upgrades your autonomous Dantian array with celestial runes to handle Immortal Realm breakthroughs automatically.',
    effectSummary: 'Auto-attempts Immortal Realm Qi Cultivation breakthroughs when reserve is reached',
    providesLines: [
      'Auto-attempts Immortal Realm Qi Cultivation breakthroughs at 100% reserve',
      'Toggleable ON/OFF inside the Qi Cultivation Breakthrough Chamber',
    ],
    cost: 28000,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_auto_bt_mortal',
    requiresWorldRealm: 'immortal',
    effect: { autoBreakthroughWorldRealm: 'immortal' },
  },
  {
    id: 'shop_auto_bt_divine',
    name: 'Divine Auto-Breakthrough Array',
    category: 'general',
    section: 'Auto-Breakthrough Formations',
    description:
      'Reforges your autonomous array with primordial Dao laws to trigger Divine Realm breakthroughs automatically.',
    effectSummary: 'Auto-attempts Divine Realm Qi Cultivation breakthroughs when reserve is reached',
    providesLines: [
      'Auto-attempts Divine Realm Qi Cultivation breakthroughs at 100% reserve',
      'Toggleable ON/OFF inside the Qi Cultivation Breakthrough Chamber',
    ],
    cost: 350000,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_auto_bt_immortal',
    requiresWorldRealm: 'divine',
    effect: { autoBreakthroughWorldRealm: 'divine' },
  },

  // =============================================
  // COMBAT UPGRADES
  // =============================================
  {
    id: 'shop_utility_slot_2',
    name: 'Utility Belt Seal II',
    category: 'combat',
    section: 'Combat Utility Belt',
    description: 'Unlocks your 2nd Utility Slot on all Combat Loadouts.',
    effectSummary: 'Unlocks Combat Utility Slot #2',
    providesLines: ['Unlocks Combat Utility Belt Slot #2'],
    cost: 380,
    maxPurchases: 1,
    effect: { unlockUtilitySlotIndex: 2 },
  },
  {
    id: 'shop_utility_slot_3',
    name: 'Utility Belt Seal III',
    category: 'combat',
    section: 'Combat Utility Belt',
    description: 'Unlocks your 3rd Utility Slot on all Combat Loadouts.',
    effectSummary: 'Unlocks Combat Utility Slot #3',
    providesLines: ['Unlocks Combat Utility Belt Slot #3'],
    cost: 4200,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_utility_slot_2',
    requiresWorldRealm: 'immortal',
    effect: { unlockUtilitySlotIndex: 3 },
  },
  {
    id: 'shop_autoeat_1',
    name: 'Auto-Pill Array Slip I',
    category: 'combat',
    section: 'Battlefield Sustenance & Loot',
    description: 'Triggers your equipped Healing Pill automatically at a safer Vitality threshold.',
    effectSummary: 'Auto-Consume threshold raised to 40% Max HP (from 25%)',
    providesLines: ['+15% Auto-Consume Vitality Threshold (40% Max HP)'],
    cost: 320,
    maxPurchases: 1,
    effect: { autoEatThresholdPct: 15 },
  },
  {
    id: 'shop_autoeat_2',
    name: 'Auto-Pill Array Slip II',
    category: 'combat',
    section: 'Battlefield Sustenance & Loot',
    description: 'Refined emergency formation to guard against Immortal and Divine boss bursts.',
    effectSummary: 'Auto-Consume threshold raised to 55% Max HP',
    providesLines: ['+15% Auto-Consume Vitality Threshold (55% Max HP)'],
    cost: 3400,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_autoeat_1',
    effect: { autoEatThresholdPct: 15 },
  },
  {
    id: 'shop_loot_lantern',
    name: 'Spirit Sense Treasure Lantern',
    category: 'combat',
    section: 'Battlefield Sustenance & Loot',
    description: 'Illuminates hidden spirit stones, cores, and equipment dropped by defeated foes.',
    effectSummary: '+15% Spirit Stones & Loot Bonus in Combat',
    providesLines: ['+15% Spirit Stones & Loot Bonus in Combat'],
    cost: 1200,
    maxPurchases: 1,
    effect: { combatLootPct: 15 },
  },

  // =============================================
  // SLAUGHTER PATH
  // =============================================
  {
    id: 'shop_slaughter_ledger_1',
    name: 'Crimson Bounty Ledger',
    category: 'slaughterPath',
    section: 'Slaughter Contracts & Spoils',
    description: 'Marks weak points of hunted beasts for richer spoils and swift Slaughter Path growth.',
    effectSummary: '+10% Combat Loot & +8% Slaughter Path XP',
    providesLines: ['+10% Spirit Stones & Loot in Combat', '+8% Slaughter Path XP'],
    cost: 900,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'slaughterPath', level: 10 },
    itemCosts: [{ itemId: 'core_beast_minor', qty: 10 }],
    effect: {
      combatLootPct: 10,
      skillXpPct: { skill: 'slaughterPath', value: 8 },
    },
  },
  {
    id: 'shop_slaughter_ledger_2',
    name: 'Blood-Moon Hunter Seal',
    category: 'slaughterPath',
    section: 'Slaughter Contracts & Spoils',
    description: 'An Immortal hunter insignia amplifying battle spoils across restricted Slaughter Realms.',
    effectSummary: '+18% Combat Loot & +12% Slaughter Path XP',
    providesLines: ['+18% Spirit Stones & Loot in Combat', '+12% Slaughter Path XP'],
    cost: 9500,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_slaughter_ledger_1',
    requiresSkillLevel: { skill: 'slaughterPath', level: 45 },
    requiresWorldRealm: 'immortal',
    itemCosts: [{ itemId: 'core_sword_remnant', qty: 8 }],
    effect: {
      combatLootPct: 18,
      skillXpPct: { skill: 'slaughterPath', value: 12 },
    },
  },
  {
    id: 'shop_manual_mountain_stance',
    name: 'Mountain-Bearing Colossus Manual',
    category: 'slaughterPath',
    section: 'Body Refining Manuals',
    description: 'Acquire a Tier 5 Body Refining Manual tailored for Gravity-Ore Conditioning.',
    effectSummary: 'Grants 1x Mountain-Bearing Colossus Manual (+32% Eff, +15% Haste, +22% Preserve, +2 Cycles)',
    providesLines: [
      'Grants Mountain-Bearing Colossus Manual (Tier 5)',
      '+32% Body Efficiency, +15% Haste, +22% Preserve, +2 Cycles',
      '+20% Synergy Bonus with Gravity-Ore Conditioning',
    ],
    cost: 4800,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'slaughterPath', level: 25 },
    itemCosts: [{ itemId: 'core_demon_crimson', qty: 6 }],
    effect: {
      grantItem: { itemId: 'manual_mountain_stance', qty: 1 },
    },
  },
  {
    id: 'shop_manual_vajra_scripture',
    name: 'Indestructible Vajra Scripture',
    category: 'slaughterPath',
    section: 'Body Refining Manuals',
    description: 'Acquire an Immortal Tier 8 Body Refining Manual tailored for the Automaton Gauntlet.',
    effectSummary: 'Grants 1x Indestructible Vajra Scripture (+64% Eff, +23% Haste, +34% Preserve, +4 Cycles)',
    providesLines: [
      'Grants Indestructible Vajra Scripture (Tier 8)',
      '+64% Body Efficiency, +23% Haste, +34% Preserve, +4 Cycles',
      '+20% Synergy Bonus with Automaton Gauntlet',
    ],
    cost: 36000,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'slaughterPath', level: 60 },
    requiresWorldRealm: 'immortal',
    itemCosts: [{ itemId: 'core_celestial_thunder', qty: 8 }],
    effect: {
      grantItem: { itemId: 'manual_vajra_scripture', qty: 1 },
    },
  },

  // =============================================
  // CULTIVATION PATHS (QI / BODY / SOUL)
  // =============================================
  {
    id: 'shop_manual_qi_five_elements',
    name: 'Five Elements Circulation',
    category: 'qiCultivation',
    section: 'Qi Cultivation Manuals',
    description: 'Outer-sect breathing scripture harmonizing the five elemental Qi currents during Foundation training.',
    effectSummary: 'Unlocks Five Elements Circulation (Tier 2 Qi Manual, Req Lv 15)',
    providesLines: [
      'Unlocks Five Elements Circulation (Tier 2 Qi Manual)',
      '95 Base Spirit Qi & 42 XP per 2.8s cycle',
    ],
    cost: 480,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'qiCultivation', level: 12 },
    effect: {
      grantItem: { itemId: 'manual_qi_five_elements', qty: 1 },
    },
  },
  {
    id: 'shop_manual_qi_void_refinement',
    name: 'Void-Refining Ascension Sutra',
    category: 'qiCultivation',
    section: 'Qi Cultivation Manuals',
    description: 'High-grade Mortal scripture harnessing spatial vortex currents toward Tribulation Transcendence.',
    effectSummary: 'Unlocks Void-Refining Ascension Sutra (Tier 4 Qi Manual, Req Lv 38)',
    providesLines: [
      'Unlocks Void-Refining Ascension Sutra (Tier 4 Qi Manual)',
      '6,800 Base Spirit Qi & 145 XP per 3.4s cycle',
    ],
    cost: 4200,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'qiCultivation', level: 34 },
    effect: {
      grantItem: { itemId: 'manual_qi_void_refinement', qty: 1 },
    },
  },
  {
    id: 'shop_manual_qi_emperor_radiance',
    name: 'Immortal Emperor Radiance Method',
    category: 'qiCultivation',
    section: 'Qi Cultivation Manuals',
    description: 'Imperial celestial canon channeling blazing solar law rivers for Golden Immortals and Emperors.',
    effectSummary: 'Unlocks Immortal Emperor Radiance Method (Tier 6 Qi Manual, Req Lv 62)',
    providesLines: [
      'Unlocks Immortal Emperor Radiance Method (Tier 6 Qi Manual)',
      '165K Base Spirit Qi & 320 XP per 3.8s cycle',
    ],
    cost: 28000,
    maxPurchases: 1,
    requiresWorldRealm: 'immortal',
    requiresSkillLevel: { skill: 'qiCultivation', level: 55 },
    effect: {
      grantItem: { itemId: 'manual_qi_emperor_radiance', qty: 1 },
    },
  },
  {
    id: 'shop_cushion_1',
    name: 'Three-Paths Gathering Array',
    category: 'qiCultivation',
    section: 'Qi Cultivation Chambers',
    description: 'Focuses surrounding veins to boost Cultivation Qi, Body Essence, and Soul Force.',
    effectSummary: '+15% Path Essence gained from all Path Training',
    providesLines: ['+15% Path Essence across Qi, Body & Soul'],
    cost: 280,
    maxPurchases: 1,
    effect: { meditationQiPct: 15 },
  },
  {
    id: 'shop_cushion_2',
    name: 'Immortal Spirit-Vein Chamber',
    category: 'qiCultivation',
    section: 'Qi Cultivation Chambers',
    description: 'Connects your secluded chamber directly to an Immortal meridian river.',
    effectSummary: '+22% Path Essence, -8% Qi Cultivation cycle time',
    providesLines: ['+22% Path Essence across all Paths', '-8% Qi Cultivation Cycle Time'],
    cost: 5400,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_cushion_1',
    requiresWorldRealm: 'immortal',
    effect: {
      meditationQiPct: 22,
      skillSpeedPct: { skill: 'qiCultivation', value: 8 },
    },
  },
  {
    id: 'shop_divine_altar',
    name: 'Primordial Star-Dao Altar',
    category: 'qiCultivation',
    section: 'Qi Cultivation Chambers',
    description: 'A Divine-plane cultivation altar drawing torrential nebula energy across all tasks.',
    effectSummary: '+35% Path Essence & -10% cycle time for all non-combat skills',
    providesLines: ['+35% Path Essence across all Paths', '-10% Cycle Time for All Non-Combat Skills'],
    cost: 65000,
    maxPurchases: 1,
    requiresWorldRealm: 'divine',
    effect: {
      meditationQiPct: 35,
      skillSpeedPct: { skill: 'all', value: 10 },
    },
  },

  // Body Refining
  {
    id: 'shop_manual_iron_skin',
    name: 'Iron-Skin Absorption Method',
    category: 'bodyCultivation',
    section: 'Body Refining Manuals',
    description: 'Outer-sect body scripture unlocking stronger efficiency, haste, preservation, and +1 extra cycle.',
    effectSummary: 'Grants 1x Iron-Skin Absorption Method (+12% Eff, +8% Haste, +10% Preserve, +1 Cycle)',
    providesLines: [
      'Grants Iron-Skin Absorption Method (Tier 2 Body Manual)',
      '+12% Efficiency, +8% Process Haste, +10% Preservation, +1 Cycle',
      '+20% Synergy Bonus with Herbal Skin-Wash',
    ],
    cost: 420,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'bodyCultivation', level: 8 },
    effect: {
      grantItem: { itemId: 'manual_iron_skin', qty: 1 },
    },
  },
  {
    id: 'shop_body_basin_1',
    name: 'Iron-Bone Tempering Basin',
    category: 'bodyCultivation',
    section: 'Body Tempering Apparatus',
    description: 'Medicinal tempering vat accelerating Body Refining cycles and essence absorption.',
    effectSummary: '-7% Body Refining time, +8% Path Essence',
    providesLines: ['-7% Body Refining Cycle Time', '+8% Path Essence Gained'],
    cost: 340,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'bodyCultivation', level: 8 },
    effect: {
      skillSpeedPct: { skill: 'bodyCultivation', value: 7 },
      meditationQiPct: 8,
    },
  },
  {
    id: 'shop_body_basin_2',
    name: 'Dragon-Marrow Blood Cauldron',
    category: 'bodyCultivation',
    section: 'Body Tempering Apparatus',
    description: 'Immortal forging cauldron steeped in dragon blood to refine indestructible physiques.',
    effectSummary: '-10% Body Refining time, +12% Body Refining XP',
    providesLines: ['-10% Body Refining Cycle Time', '+12% Body Refining Skill XP'],
    cost: 6200,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_body_basin_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'bodyCultivation', value: 10 },
      skillXpPct: { skill: 'bodyCultivation', value: 12 },
    },
  },
  {
    id: 'shop_body_auto_switch_mortal',
    name: 'Mortal Auto-Tempering Array',
    category: 'bodyCultivation',
    section: 'Auto-Switch Training Methods',
    description:
      'Inscribes a body-sensing formation that automatically advances you to the next Mortal Body Refining training method when your current one reaches 0% effectiveness (if materials are available).',
    effectSummary: 'Auto-switches to the next Mortal Body Refining method on exhaustion',
    providesLines: [
      'Auto-switches Mortal Body Refining methods when 0% Exhausted',
      'Runs seamlessly during AFK & offline training (requires materials)',
    ],
    cost: 1400,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'bodyCultivation', level: 10 },
    effect: { autoSwitchBodyWorldRealm: 'mortal' },
  },
  {
    id: 'shop_body_auto_switch_immortal',
    name: 'Immortal Auto-Tempering Array',
    category: 'bodyCultivation',
    section: 'Auto-Switch Training Methods',
    description:
      'Upgrades your body-sensing formation with immortal runes to automatically transition into Immortal Body Refining training methods upon exhaustion.',
    effectSummary: 'Auto-switches into Immortal Body Refining methods on exhaustion',
    providesLines: [
      'Auto-switches Mortal & Immortal Body Refining methods when 0% Exhausted',
      'Runs seamlessly during AFK & offline training (requires materials)',
    ],
    cost: 22000,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_body_auto_switch_mortal',
    requiresWorldRealm: 'immortal',
    effect: { autoSwitchBodyWorldRealm: 'immortal' },
  },
  {
    id: 'shop_body_auto_switch_divine',
    name: 'Divine Auto-Tempering Array',
    category: 'bodyCultivation',
    section: 'Auto-Switch Training Methods',
    description:
      'Reforges your auto-tempering array with primordial Dao laws to transition automatically into Divine Body Refining training methods upon exhaustion.',
    effectSummary: 'Auto-switches into Divine Body Refining methods on exhaustion',
    providesLines: [
      'Auto-switches Mortal, Immortal & Divine Body Refining methods when 0% Exhausted',
      'Runs seamlessly during AFK & offline training (requires materials)',
    ],
    cost: 260000,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_body_auto_switch_immortal',
    requiresWorldRealm: 'divine',
    effect: { autoSwitchBodyWorldRealm: 'divine' },
  },

  // Soul Forging
  {
    id: 'shop_mind_pond', name: 'Tranquil Pond Sutra', category: 'soulCultivation', section: 'Mind Scriptures',
    description: 'Starter Mind Scripture. Already granted to all new cultivators.',
    effectSummary: '+15% recovery • +6% Projection success', cost: 0, maxPurchases: 1,
    effect: { grantItem: { itemId: 'mind_pond', qty: 1 } },
  },
  ...SOUL_REALMS.flatMap((realm, i): ShopUpgradeDef[] => {
    const grade = ['Mortal', 'Immortal', 'Divine'][i];
    const common = {
      category: 'soulCultivation' as const, maxPurchases: 1, requiresWorldRealm: realm,
      requiresSkillLevel: { skill: 'soulCultivation' as const, level: [1, 51, 81][i] },
      cost: [2500, 75000, 750000][i], effect: {},
    };
    return [
      { ...common, id: `soul_resume_${realm}`, name: `Auto-Meditate & Resume • ${grade}`, section: 'Auto-Meditate & Resume',
        requiresUpgradeId: i ? `soul_resume_${SOUL_REALMS[i - 1]}` : undefined,
        description: 'Meditate through injury and resume the previous route or clone assignments at zero damage.',
        effectSummary: `Covers ${grade} activities and below` },
      { ...common, id: `soul_threshold_${realm}`, name: `Auto-Meditate Threshold • ${SOUL_THRESHOLDS[i]}%`, section: 'Auto-Meditate Threshold',
        requiresUpgradeId: i ? `soul_threshold_${SOUL_REALMS[i - 1]}` : undefined,
        description: 'Choose any unlocked threshold in Auto-Meditation. Large hits can still cause an injury. Resume requires the matching automation grade.',
        effectSummary: `Unlock early meditation at ${SOUL_THRESHOLDS[i]} Soul Damage` },
    ];
  }),
  {
    id: 'shop_soul_bell_1',
    name: 'Quiet-Mind Lotus Bell',
    category: 'soulCultivation',
    section: 'Soul Sea Anchors',
    description: 'Resonates gently to calm the sea of consciousness during Soul Forging meditation.',
    effectSummary: '-7% Soul Forging time, +8% Path Essence',
    providesLines: ['-7% Soul Forging Cycle Time', '+8% Path Essence Gained'],
    cost: 340,
    maxPurchases: 1,
    requiresSkillLevel: { skill: 'soulCultivation', level: 8 },
    effect: {
      skillSpeedPct: { skill: 'soulCultivation', value: 7 },
      meditationQiPct: 8,
    },
  },
  {
    id: 'shop_soul_bell_2',
    name: 'Astral Consciousness Mirror',
    category: 'soulCultivation',
    section: 'Soul Sea Anchors',
    description: 'Reflects starlight directly into your spiritual sea to sharpen primordial soul refinement.',
    effectSummary: '-10% Soul Forging time, +12% Soul Forging XP',
    providesLines: ['-10% Soul Forging Cycle Time', '+12% Soul Forging Skill XP'],
    cost: 6200,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_soul_bell_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'soulCultivation', value: 10 },
      skillXpPct: { skill: 'soulCultivation', value: 12 },
    },
  },

  // =============================================
  // PASSIVE: SPIRIT FARMING & BEAST TAMING
  // =============================================
  {
    id: 'shop_farm_channel_1',
    name: 'Verdant Irrigation Channel',
    category: 'farming',
    section: 'Spirit Field Infrastructure',
    description: 'Draws spirit spring water through every terraced field to hasten herb growth.',
    effectSummary: '+15% Spirit Farming Growth Speed, +8% Double Harvest',
    providesLines: ['+15% Spirit Farming Growth Speed', '+8% Double Harvest Chance'],
    cost: 420,
    maxPurchases: 1,
    effect: {
      passiveSpeedPct: { skill: 'farming', value: 15 },
      passiveDoublePct: { skill: 'farming', value: 8 },
    },
  },
  {
    id: 'shop_farm_channel_2',
    name: 'Immortal Dew Spirit Well',
    category: 'farming',
    section: 'Spirit Field Infrastructure',
    description: 'Condenses celestial morning mist across Immortal and Divine spirit herb plots.',
    effectSummary: '+25% Spirit Farming Growth Speed, +15% Double Harvest',
    providesLines: ['+25% Spirit Farming Growth Speed', '+15% Double Harvest Chance'],
    cost: 5800,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_farm_channel_1',
    requiresWorldRealm: 'immortal',
    effect: {
      passiveSpeedPct: { skill: 'farming', value: 25 },
      passiveDoublePct: { skill: 'farming', value: 15 },
    },
  },
  {
    id: 'shop_tame_trough_1',
    name: 'Spirit Beast Feed Trough',
    category: 'beastTaming',
    section: 'Sanctuary Enclosures',
    description: 'Enriched feeding trough accelerating Sanctuary beast maturation and tribute.',
    effectSummary: '+15% Beast Sanctuary Speed, +8% Double Tribute',
    providesLines: ['+15% Beast Sanctuary Cycle Speed', '+8% Double Beast Tribute Chance'],
    cost: 460,
    maxPurchases: 1,
    effect: {
      passiveSpeedPct: { skill: 'beastTaming', value: 15 },
      passiveDoublePct: { skill: 'beastTaming', value: 8 },
    },
  },
  {
    id: 'shop_tame_trough_2',
    name: 'Ancient Tamer Sanctuary Bell',
    category: 'beastTaming',
    section: 'Sanctuary Enclosures',
    description: 'Harmonizes bloodlines of Immortal and Divine spirit beasts across every enclosure.',
    effectSummary: '+25% Beast Sanctuary Speed, +15% Double Tribute',
    providesLines: ['+25% Beast Sanctuary Cycle Speed', '+15% Double Beast Tribute Chance'],
    cost: 6400,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_tame_trough_1',
    requiresWorldRealm: 'immortal',
    effect: {
      passiveSpeedPct: { skill: 'beastTaming', value: 25 },
      passiveDoublePct: { skill: 'beastTaming', value: 15 },
    },
  },

  // =============================================
  // NON-COMBAT: HERB GATHERING
  // =============================================
  {
    id: 'shop_sickle_1',
    name: 'Botanical Spirit Manual',
    category: 'herbalism',
    section: 'Herb Gathering Tools',
    description: 'Sect treatise detailing optimal Spirit Herb harvesting angles.',
    effectSummary: '-8% Herb Gathering time, +5% double harvest',
    providesLines: ['-8% Action Interval in Herb Gathering', '+5% Output Doubling in Herb Gathering'],
    cost: 180,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'herbalism', value: 8 },
      doubleYieldPct: { skill: 'herbalism', value: 5 },
    },
  },
  {
    id: 'shop_sickle_edge',
    name: 'Jade-Dew Sickle Honing',
    category: 'herbalism',
    section: 'Herb Gathering Tools',
    description: 'Hones harvesting blades with spirit dew to keep fragile stems intact.',
    effectSummary: '+8% Double Harvest & +8% Herb Gathering XP',
    providesLines: ['+8% Output Doubling in Herb Gathering', '+8% Herb Gathering XP'],
    cost: 950,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_sickle_1',
    requiresSkillLevel: { skill: 'herbalism', level: 20 },
    itemCosts: [{ itemId: 'herb_dewdrop_lotus', qty: 30 }],
    effect: {
      doubleYieldPct: { skill: 'herbalism', value: 8 },
      skillXpPct: { skill: 'herbalism', value: 8 },
    },
  },
  {
    id: 'shop_sickle_2',
    name: 'Immortal Medicine Valley Charter',
    category: 'herbalism',
    section: 'General Herb Gathering Upgrades',
    description: 'Grants permanent harvesting blessings across Immortal and Divine groves.',
    effectSummary: '-10% Herb Gathering time, +8% double harvest',
    providesLines: ['-10% Action Interval in Herb Gathering', '+8% Output Doubling in Herb Gathering'],
    cost: 4200,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_sickle_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'herbalism', value: 10 },
      doubleYieldPct: { skill: 'herbalism', value: 8 },
    },
  },

  // =============================================
  // NON-COMBAT: SPIRIT FISHING
  // =============================================
  {
    id: 'shop_fish_reel_1',
    name: 'Spirit-Silk Fishing Reel',
    category: 'fishing',
    section: 'Spirit Fishing Tackle',
    description: 'Woven from spirit spider silk to haul river carp swiftly without snapping.',
    effectSummary: '-8% Spirit Fishing time, +5% double catch',
    providesLines: ['-8% Action Interval in Spirit Fishing', '+5% Double Catch Chance in Spirit Fishing'],
    cost: 220,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'fishing', value: 8 },
      doubleYieldPct: { skill: 'fishing', value: 5 },
    },
  },
  {
    id: 'shop_fish_bait_1',
    name: 'Scented Lotus Bait Satchel',
    category: 'fishing',
    section: 'Spirit Fishing Tackle',
    description: 'Aromatic lotus lure drawing twin spirit fish to your hook.',
    effectSummary: '+8% Double Catch & +8% Spirit Fishing XP',
    providesLines: ['+8% Double Catch Chance in Spirit Fishing', '+8% Spirit Fishing XP'],
    cost: 1050,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_fish_reel_1',
    requiresSkillLevel: { skill: 'fishing', level: 20 },
    itemCosts: [{ itemId: 'fish_silver_carp', qty: 25 }],
    effect: {
      doubleYieldPct: { skill: 'fishing', value: 8 },
      skillXpPct: { skill: 'fishing', value: 8 },
    },
  },
  {
    id: 'shop_fish_net_2',
    name: 'Immortal Tide-Weaving Net',
    category: 'fishing',
    section: 'General Spirit Fishing Upgrades',
    description: 'Casts luminescent spirit currents across Celestial rivers and Astral seas.',
    effectSummary: '-10% Spirit Fishing time, +10% double catch',
    providesLines: ['-10% Action Interval in Spirit Fishing', '+10% Double Catch Chance in Spirit Fishing'],
    cost: 4800,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_fish_reel_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'fishing', value: 10 },
      doubleYieldPct: { skill: 'fishing', value: 10 },
    },
  },

  // =============================================
  // NON-COMBAT: SPIRIT COOKING
  // =============================================
  {
    id: 'shop_cook_wok_1',
    name: 'Black-Iron Wok Seasoning',
    category: 'cooking',
    section: 'Spirit Kitchen Tools',
    description: 'Infuses your sect kitchen wok with steady earth-heat to preserve choice cuts.',
    effectSummary: '-8% Spirit Cooking time, +7% ingredient preservation',
    providesLines: ['-8% Action Interval in Spirit Cooking', '+7% Input Preservation in Spirit Cooking'],
    cost: 290,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'cooking', value: 8 },
      preservationPct: { skill: 'cooking', value: 7 },
    },
  },
  {
    id: 'shop_cook_spice_1',
    name: 'Five-Element Spice Rack',
    category: 'cooking',
    section: 'Spirit Kitchen Tools',
    description: 'Balanced spirit herbs that yield extra portions from every simmered dish.',
    effectSummary: '+8% Double Dish & +8% Spirit Cooking XP',
    providesLines: ['+8% Output Doubling in Spirit Cooking', '+8% Spirit Cooking XP'],
    cost: 1200,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_cook_wok_1',
    requiresSkillLevel: { skill: 'cooking', level: 20 },
    effect: {
      doubleYieldPct: { skill: 'cooking', value: 8 },
      skillXpPct: { skill: 'cooking', value: 8 },
    },
  },
  {
    id: 'shop_cook_hearth_2',
    name: 'Celestial Banquet Hearth',
    category: 'cooking',
    section: 'General Spirit Cooking Upgrades',
    description: 'An Immortal flame hearth fit for preparing Tribulation Feasts.',
    effectSummary: '-10% Spirit Cooking time, +10% preservation',
    providesLines: ['-10% Action Interval in Spirit Cooking', '+10% Input Preservation in Spirit Cooking'],
    cost: 5900,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_cook_wok_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'cooking', value: 10 },
      preservationPct: { skill: 'cooking', value: 10 },
    },
  },

  // =============================================
  // NON-COMBAT: SPIRIT MINING
  // =============================================
  {
    id: 'shop_pick_1',
    name: 'Earth-Vein Prospecting Scroll',
    category: 'mining',
    section: 'Spirit Mining Tools',
    description: 'Maps hidden fractures inside Mortal mountain ore seams.',
    effectSummary: '-8% Spirit Mining time, +5% double ore',
    providesLines: ['-8% Action Interval in Spirit Mining', '+5% Output Doubling in Spirit Mining'],
    cost: 210,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'mining', value: 8 },
      doubleYieldPct: { skill: 'mining', value: 5 },
    },
  },
  {
    id: 'shop_pick_head',
    name: 'Tempered Black-Iron Pick Head',
    category: 'mining',
    section: 'Spirit Mining Tools',
    description: 'Dense black-iron wedge splitting mineral veins cleanly for extra ore.',
    effectSummary: '+8% Double Ore & +8% Spirit Mining XP',
    providesLines: ['+8% Output Doubling in Spirit Mining', '+8% Spirit Mining XP'],
    cost: 1100,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_pick_1',
    requiresSkillLevel: { skill: 'mining', level: 20 },
    itemCosts: [{ itemId: 'ingot_iron', qty: 20 }],
    effect: {
      doubleYieldPct: { skill: 'mining', value: 8 },
      skillXpPct: { skill: 'mining', value: 8 },
    },
  },
  {
    id: 'shop_pick_2',
    name: 'Star-Vein Survey Astrolabe',
    category: 'mining',
    section: 'General Spirit Mining Upgrades',
    description: 'Tracks celestial meteor craters and Astral Crystal fissures.',
    effectSummary: '-10% Spirit Mining time, +8% double ore',
    providesLines: ['-10% Action Interval in Spirit Mining', '+8% Output Doubling in Spirit Mining'],
    cost: 4600,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_pick_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'mining', value: 10 },
      doubleYieldPct: { skill: 'mining', value: 8 },
    },
  },

  // =============================================
  // NON-COMBAT: ARTIFACT FORGING
  // =============================================
  {
    id: 'shop_hammer_1',
    name: 'Earthfire Bellows Array',
    category: 'forging',
    section: 'Artifact Forging Equipment',
    description: 'Maintains white-hot forging temperatures with minimal ore loss.',
    effectSummary: '-8% Artifact Forging time, +7% material preservation',
    providesLines: ['-8% Action Interval in Artifact Forging', '+7% Input Preservation in Artifact Forging'],
    cost: 420,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'forging', value: 8 },
      preservationPct: { skill: 'forging', value: 7 },
    },
  },
  {
    id: 'shop_forge_quench',
    name: 'Jade Quenching Oil Basin',
    category: 'forging',
    section: 'Artifact Forging Equipment',
    description: 'Spirit-infused quenching oil doubling successful ingot and artifact batches.',
    effectSummary: '+7% Double Output & +8% Artifact Forging XP',
    providesLines: ['+7% Output Doubling in Artifact Forging', '+8% Artifact Forging XP'],
    cost: 1650,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_hammer_1',
    requiresSkillLevel: { skill: 'forging', level: 22 },
    itemCosts: [{ itemId: 'ingot_black_iron', qty: 18 }],
    effect: {
      doubleYieldPct: { skill: 'forging', value: 7 },
      skillXpPct: { skill: 'forging', value: 8 },
    },
  },
  {
    id: 'shop_hammer_2',
    name: 'Celestial Forge Sanctuary',
    category: 'forging',
    section: 'General Artifact Forging Upgrades',
    description: 'Empowers every hammer strike when forging Immortal and Divine artifacts.',
    effectSummary: '-10% Artifact Forging time, +10% material preservation',
    providesLines: ['-10% Action Interval in Artifact Forging', '+10% Input Preservation in Artifact Forging'],
    cost: 7600,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_hammer_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'forging', value: 10 },
      preservationPct: { skill: 'forging', value: 10 },
    },
  },

  // =============================================
  // NON-COMBAT: ALCHEMY
  // =============================================
  {
    id: 'shop_cauldron_1',
    name: 'Pill Flame Control Array',
    category: 'alchemy',
    section: 'Alchemy Furnaces & Tools',
    description: 'Inscribed beneath your alchemy chamber to stabilize refinement heat.',
    effectSummary: '-8% Alchemy time, +7% herb preservation',
    providesLines: ['-8% Action Interval in Alchemy', '+7% Input Preservation in Alchemy'],
    cost: 350,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'alchemy', value: 8 },
      preservationPct: { skill: 'alchemy', value: 7 },
    },
  },
  {
    id: 'shop_alchemy_mortar',
    name: 'Verdant Jade Pill Mortar',
    category: 'alchemy',
    section: 'Alchemy Furnaces & Tools',
    description: 'Grinds spirit herbs without losing potency, occasionally condensing twin pills.',
    effectSummary: '+7% Double Pill Output & +8% Alchemy XP',
    providesLines: ['+7% Output Doubling in Alchemy', '+8% Alchemy XP'],
    cost: 1450,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_cauldron_1',
    requiresSkillLevel: { skill: 'alchemy', level: 20 },
    itemCosts: [{ itemId: 'herb_blood_ginseng', qty: 20 }],
    effect: {
      doubleYieldPct: { skill: 'alchemy', value: 7 },
      skillXpPct: { skill: 'alchemy', value: 8 },
    },
  },
  {
    id: 'shop_cauldron_2',
    name: 'Nine-Dragon Furnace Formation',
    category: 'alchemy',
    section: 'General Alchemy Upgrades',
    description: 'An Immortal-plane fire-gathering formation for elite pill masters.',
    effectSummary: '-10% Alchemy time, +10% herb preservation',
    providesLines: ['-10% Action Interval in Alchemy', '+10% Input Preservation in Alchemy'],
    cost: 6800,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_cauldron_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'alchemy', value: 10 },
      preservationPct: { skill: 'alchemy', value: 10 },
    },
  },

  // =============================================
  // NON-COMBAT: TALISMAN INSCRIPTION
  // =============================================
  {
    id: 'shop_brush_1',
    name: 'Steady-Rune Desk Formation',
    category: 'inscription',
    section: 'Inscription Desk & Brushes',
    description: 'Steadies ambient Qi around your talisman desk to prevent misfired strokes.',
    effectSummary: '-8% Inscription time, +8% material preservation',
    providesLines: ['-8% Action Interval in Talisman Inscription', '+8% Input Preservation in Talisman Inscription'],
    cost: 390,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'inscription', value: 8 },
      preservationPct: { skill: 'inscription', value: 8 },
    },
  },
  {
    id: 'shop_ink_dish_1',
    name: 'Cinnabar Spirit Ink Dish',
    category: 'inscription',
    section: 'Inscription Desk & Brushes',
    description: 'Keeps spirit cinnabar fluid so a single stroke can empower paired talismans.',
    effectSummary: '+8% Double Talisman & +8% Inscription XP',
    providesLines: ['+8% Output Doubling in Talisman Inscription', '+8% Talisman Inscription XP'],
    cost: 1500,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_brush_1',
    requiresSkillLevel: { skill: 'inscription', level: 22 },
    effect: {
      doubleYieldPct: { skill: 'inscription', value: 8 },
      skillXpPct: { skill: 'inscription', value: 8 },
    },
  },
  {
    id: 'shop_brush_2',
    name: 'Immortal Inkstone Shrine',
    category: 'inscription',
    section: 'General Inscription Upgrades',
    description: 'Celestial inkstone drawing ambient starlight into high-tier talisman slips.',
    effectSummary: '-10% Inscription time, +10% preservation',
    providesLines: ['-10% Action Interval in Talisman Inscription', '+10% Input Preservation in Talisman Inscription'],
    cost: 7200,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_brush_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'inscription', value: 10 },
      preservationPct: { skill: 'inscription', value: 10 },
    },
  },

  // =============================================
  // NON-COMBAT: ARRAY ENGRAVING
  // =============================================
  {
    id: 'shop_array_rod_1',
    name: 'Ley-Line Measuring Rod',
    category: 'arrays',
    section: 'Array Engraving Implements',
    description: 'Calibrates rune spacing on formation plates to reduce wasted materials.',
    effectSummary: '-8% Array Engraving time, +8% material preservation',
    providesLines: ['-8% Action Interval in Array Engraving', '+8% Input Preservation in Array Engraving'],
    cost: 440,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'arrays', value: 8 },
      preservationPct: { skill: 'arrays', value: 8 },
    },
  },
  {
    id: 'shop_array_blueprint_2',
    name: 'Grand Celestial Array Compendium',
    category: 'arrays',
    section: 'General Array Engraving Upgrades',
    description: 'Ancient Immortal formation scrolls doubling engraving efficiency and insight.',
    effectSummary: '-10% Array Engraving time, +10% preservation, +10% double craft',
    providesLines: [
      '-10% Action Interval in Array Engraving',
      '+10% Input Preservation in Array Engraving',
      '+10% Output Doubling in Array Engraving',
    ],
    cost: 7400,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_array_rod_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'arrays', value: 10 },
      preservationPct: { skill: 'arrays', value: 10 },
      doubleYieldPct: { skill: 'arrays', value: 10 },
    },
  },

  // =============================================
  // NON-COMBAT: PUPPETRY
  // =============================================
  {
    id: 'shop_puppet_bench_1',
    name: 'Precision Spirit-Carving Bench',
    category: 'puppetry',
    section: 'Puppetry Workshop',
    description: 'Fine articulated vice for assembling spirit joints cleanly and swiftly.',
    effectSummary: '-8% Puppetry time, +8% material preservation',
    providesLines: ['-8% Action Interval in Puppetry', '+8% Input Preservation in Puppetry'],
    cost: 460,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'puppetry', value: 8 },
      preservationPct: { skill: 'puppetry', value: 8 },
    },
  },
  {
    id: 'shop_puppet_foundry_2',
    name: 'Immortal Automaton Foundry',
    category: 'puppetry',
    section: 'General Puppetry Upgrades',
    description: 'Soul-linked assembly altar accelerating Immortal and Divine puppet forging.',
    effectSummary: '-10% Puppetry time, +10% preservation, +10% double craft',
    providesLines: [
      '-10% Action Interval in Puppetry',
      '+10% Input Preservation in Puppetry',
      '+10% Output Doubling in Puppetry',
    ],
    cost: 7800,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_puppet_bench_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'puppetry', value: 10 },
      preservationPct: { skill: 'puppetry', value: 10 },
      doubleYieldPct: { skill: 'puppetry', value: 10 },
    },
  },

  // =============================================
  // NON-COMBAT: DIVINATION
  // =============================================
  {
    id: 'shop_div_lens_1',
    name: 'Brass Celestial Star-Lens',
    category: 'divination',
    section: 'Divination Instruments',
    description: 'Sharpens nocturnal starlight for faster Starlight Dust harvesting.',
    effectSummary: '-8% Divination time, +6% double Starlight Dust',
    providesLines: ['-8% Action Interval in Divination', '+6% Double Starlight Dust Chance'],
    cost: 360,
    maxPurchases: 1,
    effect: {
      skillSpeedPct: { skill: 'divination', value: 8 },
      doubleYieldPct: { skill: 'divination', value: 6 },
    },
  },
  {
    id: 'shop_div_dome_2',
    name: 'Astral Observatory Dome',
    category: 'divination',
    section: 'General Divination Upgrades',
    description: 'Immortal crystal observatory harmonizing your gaze with distant constellations.',
    effectSummary: '-10% Divination time, +12% double Starlight Dust',
    providesLines: ['-10% Action Interval in Divination', '+12% Double Starlight Dust Chance'],
    cost: 6400,
    maxPurchases: 1,
    requiresUpgradeId: 'shop_div_lens_1',
    requiresWorldRealm: 'immortal',
    effect: {
      skillSpeedPct: { skill: 'divination', value: 10 },
      doubleYieldPct: { skill: 'divination', value: 12 },
    },
  },
];

export function getUpgradeCost(upgrade: ShopUpgradeDef, ownedCount: number): number {
  const mult = upgrade.costMultiplier ?? 1;
  return Math.round(upgrade.cost * Math.pow(mult, ownedCount));
}

export function getUpgradeBatchCost(
  upgrade: ShopUpgradeDef,
  ownedCount: number,
  quantity: number
): { stones: number; items: { itemId: string; qty: number }[]; count: number } {
  const remaining = Math.max(0, upgrade.maxPurchases - ownedCount);
  const count = Math.max(0, Math.min(remaining, Math.floor(quantity)));
  let stones = 0;
  for (let i = 0; i < count; i++) {
    stones += getUpgradeCost(upgrade, ownedCount + i);
  }
  const items = (upgrade.itemCosts ?? []).map((ic) => ({
    itemId: ic.itemId,
    qty: ic.qty * count,
  }));
  return { stones, items, count };
}

export function getMaxAffordableUpgradeCount(
  state: GameState,
  upgrade: ShopUpgradeDef,
  ownedCount: number,
  cap: number
): number {
  const remaining = Math.max(0, upgrade.maxPurchases - ownedCount);
  const limit = Math.min(remaining, Math.max(1, Math.floor(cap)));
  let best = 0;
  let runningStones = 0;
  for (let i = 0; i < limit; i++) {
    const nextStones = runningStones + getUpgradeCost(upgrade, ownedCount + i);
    if (nextStones > state.spiritStones) break;
    let hasItems = true;
    for (const ic of upgrade.itemCosts ?? []) {
      if ((state.inventory[ic.itemId] ?? 0) < ic.qty * (i + 1)) {
        hasItems = false;
        break;
      }
    }
    if (!hasItems) break;
    runningStones = nextStones;
    best = i + 1;
  }
  return best;
}
