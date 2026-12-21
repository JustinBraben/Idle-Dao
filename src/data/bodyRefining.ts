import { BodyTrainingMethodDef } from '../types/game';

export const STARTER_BODY_MANUAL_ID = 'manual_ox_breathing';

export const BODY_MANUAL_IDS: string[] = [
  'manual_ox_breathing',
  'manual_iron_skin',
  'manual_raging_bull',
  'manual_sinew_transform',
  'manual_mountain_stance',
  'manual_five_elements',
  'manual_thunder_forging',
  'manual_vajra_scripture',
  'manual_phoenix_nirvana',
  'manual_primordial_chaos',
];

export const BODY_MANUAL_SYNERGY_BONUS_PCT = 20;

export const BODY_TRAINING_METHODS: BodyTrainingMethodDef[] = [
  // ==========================================
  // MORTAL REALM METHODS (Lv 1 - Lv 40)
  // ==========================================
  {
    id: 'body_mortal_stance',
    worldRealm: 'mortal',
    name: 'Mortal Stance Conditioning',
    subtitle: 'Basic herbal salve and iron-horse stances that awaken outer skin and sinews',
    levelReq: 1,
    optimalMaxLevel: 12,
    zeroEffectLevel: 22,
    inputs: [{ itemId: 'herb_spirit_grass', qty: 2 }],
    steps: [
      { name: 'Rooting Iron Stance', durationMs: 2800 },
      { name: 'Breath & Sinew Circulation', durationMs: 4200 },
    ],
    cycleStep: {
      name: 'Blood-Qi Pulse',
      durationMs: 600,
      baseCycles: 6,
    },
    xpPerCycle: 14,
    essencePerCycle: 26,
    pairedManualId: 'manual_ox_breathing',
    accentColor: '#94a3b8',
  },
  {
    id: 'body_herbal_wash',
    worldRealm: 'mortal',
    name: 'Herbal Skin-Wash',
    subtitle: 'Simmer spirit herbs and fish oil into a steaming tempering vat to toughen hide',
    levelReq: 10,
    optimalMaxLevel: 22,
    zeroEffectLevel: 32,
    inputs: [
      { itemId: 'herb_dewdrop_lotus', qty: 3 },
      { itemId: 'fish_silver_carp', qty: 2 },
      { itemId: 'mat_spirit_mote', qty: 1 },
    ],
    steps: [
      { name: 'Steeping Spirit Herbs', durationMs: 3800 },
      { name: 'Heating Tempering Vat', durationMs: 6400 },
      { name: 'Submerging Frame', durationMs: 4600 },
    ],
    cycleStep: {
      name: 'Pore Absorption',
      durationMs: 550,
      baseCycles: 8,
    },
    xpPerCycle: 32,
    essencePerCycle: 115,
    pairedManualId: 'manual_iron_skin',
    accentColor: '#34d399',
  },
  {
    id: 'body_blood_feast',
    worldRealm: 'mortal',
    name: 'Blood-Qi Feasting',
    subtitle: 'Devour spirit-cooked dishes, blood ginseng, and beast cores to forge inner organs',
    levelReq: 20,
    optimalMaxLevel: 32,
    zeroEffectLevel: 42,
    inputs: [
      { itemId: 'food_lotus_soup', qty: 2 },
      { itemId: 'herb_blood_ginseng', qty: 3 },
      { itemId: 'core_beast_minor', qty: 2 },
    ],
    steps: [
      { name: 'Roasting Beast Cuts', durationMs: 3400 },
      { name: 'Simmering Ginseng Broth', durationMs: 4400 },
      { name: 'Devouring Blood Feast', durationMs: 4800 },
      { name: 'Stoking Inner Furnace', durationMs: 5600 },
    ],
    cycleStep: {
      name: 'Digestive Surge',
      durationMs: 500,
      baseCycles: 10,
    },
    xpPerCycle: 68,
    essencePerCycle: 520,
    pairedManualId: 'manual_raging_bull',
    accentColor: '#fb7185',
  },
  {
    id: 'body_cauldron_soak',
    worldRealm: 'mortal',
    name: 'Medicinal Cauldron Soak',
    subtitle: 'Dissolve refined alchemy pills and lunar herbs into a boiling cauldron to cleanse marrow',
    levelReq: 30,
    optimalMaxLevel: 42,
    zeroEffectLevel: 52,
    inputs: [
      { itemId: 'pill_blood_mending', qty: 2 },
      { itemId: 'food_jade_eel_bowl', qty: 2 },
      { itemId: 'herb_moonlight_orchid', qty: 3 },
      { itemId: 'core_beast_spirit', qty: 1 },
    ],
    steps: [
      { name: 'Grinding Lunar Herbs', durationMs: 3800 },
      { name: 'Dissolving Blood Pills', durationMs: 4600 },
      { name: 'Simmering Spirit Cauldron', durationMs: 7800 },
      { name: 'Channeling Meridian Heat', durationMs: 5800 },
    ],
    cycleStep: {
      name: 'Marrow Infusion',
      durationMs: 500,
      baseCycles: 10,
    },
    xpPerCycle: 135,
    essencePerCycle: 2800,
    pairedManualId: 'manual_sinew_transform',
    accentColor: '#60a5fa',
  },
  {
    id: 'body_gravity_ore',
    worldRealm: 'mortal',
    name: 'Gravity-Ore Conditioning',
    subtitle: 'Bind dense jade ingots and aegis talismans across your frame to compress bones to diamond',
    levelReq: 40,
    optimalMaxLevel: 54,
    zeroEffectLevel: 64,
    inputs: [
      { itemId: 'ingot_verdant_jade', qty: 2 },
      { itemId: 'talisman_iron_aegis', qty: 2 },
      { itemId: 'core_demon_crimson', qty: 2 },
    ],
    steps: [
      { name: 'Binding Jade Weights', durationMs: 4800 },
      { name: 'Enduring Crushing Load', durationMs: 11800 },
      { name: 'Tempering Dense Bone', durationMs: 7800 },
    ],
    cycleStep: {
      name: 'Density Surge',
      durationMs: 460,
      baseCycles: 12,
    },
    xpPerCycle: 240,
    essencePerCycle: 16500,
    pairedManualId: 'manual_mountain_stance',
    accentColor: '#f59e0b',
  },

  // ==========================================
  // IMMORTAL REALM METHODS (Lv 51 - Lv 71)
  // ==========================================
  {
    id: 'body_five_elements',
    worldRealm: 'immortal',
    name: 'Five-Elements Tempering Array',
    subtitle: 'Channel blank array plates, starlight metal, and immortal herbs to baptize an Immortal Vessel',
    levelReq: 51,
    optimalMaxLevel: 64,
    zeroEffectLevel: 74,
    inputs: [
      { itemId: 'blank_array_plate', qty: 2 },
      { itemId: 'ingot_starlight', qty: 2 },
      { itemId: 'herb_nine_leaf_ganoderma', qty: 3 },
      { itemId: 'mat_qi_essence', qty: 2 },
    ],
    steps: [
      { name: 'Carving Five-Element Plates', durationMs: 4200 },
      { name: 'Aligning Metal & Wood Nodes', durationMs: 5200 },
      { name: 'Kindling Water & Fire Flux', durationMs: 6800 },
      { name: 'Anchoring Earth Core', durationMs: 5400 },
      { name: 'Harmonizing Meridian Flow', durationMs: 5600 },
    ],
    cycleStep: {
      name: 'Elemental Quench',
      durationMs: 450,
      baseCycles: 12,
    },
    xpPerCycle: 420,
    essencePerCycle: 115000,
    pairedManualId: 'manual_five_elements',
    accentColor: '#2dd4bf',
  },
  {
    id: 'body_thunder_baptism',
    worldRealm: 'immortal',
    name: 'Thunder-Marrow Baptism',
    subtitle: 'Draw celestial lightning through thunder cores and phoenix elixirs to forge dragon blood',
    levelReq: 61,
    optimalMaxLevel: 74,
    zeroEffectLevel: 84,
    inputs: [
      { itemId: 'pill_phoenix_tears', qty: 2 },
      { itemId: 'talisman_swift_wind', qty: 2 },
      { itemId: 'herb_vermilion_blossom', qty: 3 },
      { itemId: 'core_celestial_thunder', qty: 2 },
    ],
    steps: [
      { name: 'Summoning Sky-Clouds', durationMs: 5400 },
      { name: 'Grounding Lightning Talismans', durationMs: 6200 },
      { name: 'Enduring Tribulation Bolts', durationMs: 10800 },
      { name: 'Purifying Golden Marrow', durationMs: 7600 },
    ],
    cycleStep: {
      name: 'Thunder Pulse',
      durationMs: 440,
      baseCycles: 14,
    },
    xpPerCycle: 720,
    essencePerCycle: 720000,
    pairedManualId: 'manual_thunder_forging',
    accentColor: '#f5c85c',
  },
  {
    id: 'body_automaton_gauntlet',
    worldRealm: 'immortal',
    name: 'Automaton Gauntlet',
    subtitle: 'Spar unarmed against crimson-gold battle constructs fueled by thunder delicacies and sword cores',
    levelReq: 71,
    optimalMaxLevel: 84,
    zeroEffectLevel: 94,
    inputs: [
      { itemId: 'ingot_crimson_gold', qty: 2 },
      { itemId: 'food_thunder_fillet', qty: 2 },
      { itemId: 'herb_cloud_lotus', qty: 2 },
      { itemId: 'core_sword_remnant', qty: 2 },
    ],
    steps: [
      { name: 'Forging Sparring Frames', durationMs: 4800 },
      { name: 'Calibrating Sword Cores', durationMs: 5400 },
      { name: 'Activating Iron Constructs', durationMs: 5800 },
      { name: 'Withstanding Relentless Barrage', durationMs: 9600 },
      { name: 'Shattering Flesh Limits', durationMs: 6800 },
    ],
    cycleStep: {
      name: 'Combat Tempering',
      durationMs: 420,
      baseCycles: 15,
    },
    xpPerCycle: 1180,
    essencePerCycle: 4200000,
    pairedManualId: 'manual_vajra_scripture',
    accentColor: '#fb923c',
  },

  // ==========================================
  // DIVINE REALM METHODS (Lv 81 - Lv 91)
  // ==========================================
  {
    id: 'body_starfire_forge',
    worldRealm: 'divine',
    name: 'Star-Fire Nirvana Forge',
    subtitle: 'Burn away mortal remnants in void-mithril crucibles and phoenix elixirs to birth a Divine Vessel',
    levelReq: 81,
    optimalMaxLevel: 94,
    zeroEffectLevel: 99,
    inputs: [
      { itemId: 'ingot_void_mithril', qty: 2 },
      { itemId: 'pill_immortal_rejuvenation', qty: 2 },
      { itemId: 'herb_dragon_marrow_vine', qty: 3 },
      { itemId: 'mat_celestial_essence', qty: 2 },
    ],
    steps: [
      { name: 'Preparing Void-Mithril Crucible', durationMs: 5200 },
      { name: 'Kindling Astral Star-Fire', durationMs: 6800 },
      { name: 'Incinerating Mortal Dross', durationMs: 9800 },
      { name: 'Quenching Phoenix Elixir', durationMs: 6400 },
      { name: 'Reconstructing Divine Flesh', durationMs: 7400 },
    ],
    cycleStep: {
      name: 'Nirvana Pulse',
      durationMs: 400,
      baseCycles: 16,
    },
    xpPerCycle: 1950,
    essencePerCycle: 26000000,
    pairedManualId: 'manual_phoenix_nirvana',
    accentColor: '#e879f9',
  },
  {
    id: 'body_primordial_chaos',
    worldRealm: 'divine',
    name: 'Primordial Chaos Tempering',
    subtitle: 'Bathe directly in cosmic void currents with astral crystals and Dao fruits to forge a Creation God body',
    levelReq: 91,
    optimalMaxLevel: 99,
    zeroEffectLevel: null,
    inputs: [
      { itemId: 'ingot_astral_crystal', qty: 2 },
      { itemId: 'food_star_broth', qty: 2 },
      { itemId: 'herb_celestial_dao_fruit', qty: 2 },
      { itemId: 'core_void_sovereign', qty: 2 },
    ],
    steps: [
      { name: 'Opening Chaos Rift', durationMs: 5200 },
      { name: 'Drawing Primordial Qi', durationMs: 6200 },
      { name: 'Binding Astral Crystals', durationMs: 6400 },
      { name: 'Withstanding Void Collapse', durationMs: 9600 },
      { name: 'Infusing Dao-Fruit Essence', durationMs: 6200 },
      { name: 'Forging Eternal Dao-Bone', durationMs: 7800 },
    ],
    cycleStep: {
      name: 'Primordial Surge',
      durationMs: 400,
      baseCycles: 18,
    },
    xpPerCycle: 3200,
    essencePerCycle: 165000000,
    pairedManualId: 'manual_primordial_chaos',
    accentColor: '#c084fc',
  },
];

const LEGACY_BODY_ACTION_MAP: Record<string, string> = {
  body_iron_stance: 'body_mortal_stance',
  body_tiger_bone: 'body_blood_feast',
  body_jade_bath: 'body_cauldron_soak',
  body_dragon_temper: 'body_five_elements',
  body_titan_forge: 'body_starfire_forge',
};

export function resolveBodyMethodId(actionId: string): string {
  return LEGACY_BODY_ACTION_MAP[actionId] ?? actionId;
}

export function getBodyTrainingMethod(actionId: string): BodyTrainingMethodDef | undefined {
  const resolved = resolveBodyMethodId(actionId);
  return BODY_TRAINING_METHODS.find((m) => m.id === resolved);
}

/**
 * Returns effectiveness multiplier in [0, 1] for a Body Refining Training Method at the
 * player's current Body Refining skill level:
 * - <= optimalMaxLevel: 1.0 (100% Optimal)
 * - between optimalMaxLevel and zeroEffectLevel: linear decay down to 0
 * - >= zeroEffectLevel: 0.0 (Exhausted - no longer tempers the body)
 */
export function getBodyMethodEffectiveness(
  method: BodyTrainingMethodDef,
  bodyLevel: number
): number {
  if (method.zeroEffectLevel === null) return 1;
  if (bodyLevel <= method.optimalMaxLevel) return 1;
  if (bodyLevel >= method.zeroEffectLevel) return 0;
  const span = Math.max(1, method.zeroEffectLevel - method.optimalMaxLevel);
  const ratio = (method.zeroEffectLevel - bodyLevel) / span;
  return Math.max(0, Math.min(1, Math.round(ratio * 100) / 100));
}

export function getBodyEffectivenessTier(eff: number): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  if (eff <= 0) {
    return {
      label: '0% Exhausted',
      color: '#fb7185',
      bg: 'rgba(251, 113, 133, 0.14)',
      border: 'rgba(251, 113, 133, 0.42)',
    };
  }
  if (eff >= 1) {
    return {
      label: '100% Optimal',
      color: '#34d399',
      bg: 'rgba(52, 211, 153, 0.12)',
      border: 'rgba(52, 211, 153, 0.36)',
    };
  }
  if (eff >= 0.5) {
    return {
      label: `${Math.round(eff * 100)}% Diminishing`,
      color: '#f5c85c',
      bg: 'rgba(245, 200, 92, 0.13)',
      border: 'rgba(245, 200, 92, 0.38)',
    };
  }
  return {
    label: `${Math.round(eff * 100)}% Fading`,
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.14)',
    border: 'rgba(251, 146, 60, 0.42)',
  };
}
