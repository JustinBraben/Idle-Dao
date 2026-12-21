import { DaoPathId, RealmStageDef, WorldRealmDef, WorldRealmId } from '../types/game';

export const WORLD_REALM_ORDER: WorldRealmId[] = ['mortal', 'immortal', 'divine'];

export const DAO_PATH_ORDER: DaoPathId[] = ['cultivation', 'body', 'soul'];

export interface DaoPathMeta {
  id: DaoPathId;
  name: string;
  essenceName: string;
  color: string;
  tagline: string;
  description: string;
  bonusSummary: string;
}

export const DAO_PATHS: Record<DaoPathId, DaoPathMeta> = {
  cultivation: {
    id: 'cultivation',
    name: 'Cultivation',
    essenceName: 'Spirit Qi',
    color: '#2dd4bf',
    tagline: 'Dantian & Spiritual Power',
    description:
      'Minor breakthroughs expand your Qi Pool and Qi Recovery Rate; Major breakthroughs amplify Qi Might (Spell & Qi damage multiplier).',
    bonusSummary: 'Minor: +Qi Pool, +Qi Recovery | Major: +Qi Might %',
  },
  body: {
    id: 'body',
    name: 'Body',
    essenceName: 'Blood Essence',
    color: '#fb7185',
    tagline: 'Flesh, Bone & Blood Tempering',
    description:
      'Temper your physical vessel using slotted Manuals and multi-step resource training methods. Advances naturally without bottlenecks: minor stages raise Max HP Multiplier & Flat Armor; major realms grant % Damage Reduction & % Physical Damage.',
    bonusSummary: 'Stages: +Max HP %, +Flat Armor | Major Realms: +DR %, +Physical Dmg %',
  },
  soul: {
    id: 'soul',
    name: 'Soul',
    essenceName: 'Soul Force',
    color: '#c084fc',
    tagline: 'Inner Abyss, Spirit Charting & Will Tempering',
    description:
      'Train three independent 0-33 Soul Forging paths (total 99) with no bottlenecks to strengthen Mental Resistance, Global Accuracy, and Critical Strike Chance.',
    bonusSummary: '+Mental Resistance, +Global Accuracy %, +Crit Chance %',
  },
};

// 19 Major Realms across 3 World Planes (starting at Mortal with no sub-stages):
// Mortal Plane: Mortal (0) + Qi Condensation 1-13 (1..13) + 8 realms x 4 sub-stages (14..45) => [0, 45]
// Immortal Plane: 5 realms x 4 sub-stages (46..65) => [46, 65]
// Divine Plane: 4 realms x 4 sub-stages (66..81) => [66, 81]
export const WORLD_REALMS: Record<WorldRealmId, WorldRealmDef> = {
  mortal: {
    id: 'mortal',
    order: 0,
    name: 'Mortal Realm',
    tagline: 'Lower Plane of Awakening',
    description:
      'The terrestrial plane of mountain sects, spirit valleys, and ancient caverns. Awaken from Mortal through Tribulation Transcendence to shatter the Mortal Shackles.',
    color: '#34d399',
    stageRange: [0, 45],
    ascensionBonus: {
      maxHp: 0,
      attack: 0,
      strength: 0,
      defense: 0,
      skillSpeedPct: 0,
      inventorySlots: 0,
    },
  },
  immortal: {
    id: 'immortal',
    order: 1,
    name: 'Immortal Realm',
    tagline: 'Upper Plane of the Nine Heavens',
    description:
      'A boundless celestial expanse bathed in pure Immortal Qi. Rise from True Immortal to Immortal Emperor amidst floating palaces and tribulation storms.',
    color: '#f5c85c',
    stageRange: [46, 65],
    ascensionBonus: {
      maxHp: 500,
      attack: 45,
      strength: 45,
      defense: 40,
      skillSpeedPct: 8,
      inventorySlots: 16,
    },
  },
  divine: {
    id: 'divine',
    order: 2,
    name: 'Divine Realm',
    tagline: 'Primordial Plane of the Endless Dao',
    description:
      'The apex plane beyond space and time where stars are forged and cosmic arbiters reign. Walk from True God to Creation God.',
    color: '#c084fc',
    stageRange: [66, 81],
    ascensionBonus: {
      maxHp: 1800,
      attack: 140,
      strength: 140,
      defense: 120,
      skillSpeedPct: 16,
      inventorySlots: 32,
    },
  },
};

export function isWorldRealmUnlocked(
  currentWorldRealm: WorldRealmId,
  requiredWorldRealm: WorldRealmId
): boolean {
  return WORLD_REALMS[currentWorldRealm].order >= WORLD_REALMS[requiredWorldRealm].order;
}

interface MajorRealmBlueprint {
  worldRealm: WorldRealmId;
  tier: number;
  qiName: string;
  bodyName: string;
  soulName: string;
  subStageCount: number; // 1 for Mortal, 13 for Qi Condensation, 4 (Early/Mid/Late/Peak) for rest
  noSubStages?: boolean;
  autoBreakthrough?: boolean;
  tribulationName: string;
  qiFlavor: string;
  bodyFlavor: string;
  soulFlavor: string;
  ascendsTo?: WorldRealmId;
}

const MAJOR_REALM_BLUEPRINTS: MajorRealmBlueprint[] = [
  // ==========================================
  // MORTAL REALM (Mortal + Realms 1-9)
  // ==========================================
  {
    worldRealm: 'mortal',
    tier: 0,
    qiName: 'Mortal',
    bodyName: 'Mortal',
    soulName: 'Mortal',
    subStageCount: 1,
    noSubStages: true,
    autoBreakthrough: true,
    tribulationName: 'First Awakening',
    qiFlavor: 'An unawakened mortal vessel sensing ambient Spirit Qi for the first time.',
    bodyFlavor: 'An ordinary mortal body taking its first steps on the path of tempering.',
    soulFlavor: 'A tranquil mortal mind beginning to perceive the unseen spirit world.',
  },
  {
    worldRealm: 'mortal',
    tier: 0,
    qiName: 'Qi Condensation',
    bodyName: 'Skin & Sinew Tempering',
    soulName: 'Spirit Awakening',
    subStageCount: 13,
    tribulationName: 'Foundation Shattering Bottleneck',
    qiFlavor: 'Ambient Spirit Qi settles into your twelve primary meridians and lower Dantian.',
    bodyFlavor: 'Outer hide and sinews toughen through relentless martial tempering.',
    soulFlavor: 'Your inner eye awakens to subtle currents in spirit veins and illusions.',
  },
  {
    worldRealm: 'mortal',
    tier: 1,
    qiName: 'Foundation Establishment',
    bodyName: 'Iron Bone',
    soulName: 'Mind Mirror',
    subStageCount: 4,
    tribulationName: 'Threefold Azure Core Tribulation',
    qiFlavor: 'Gaseous Qi condenses into liquid streams anchoring a crystalline Dao Pillar.',
    bodyFlavor: 'Bones harden to metallic density, ringing cleanly against incoming blows.',
    soulFlavor: 'A tranquil Mind Mirror forms within your brow, reflecting tricks and flaws.',
  },
  {
    worldRealm: 'mortal',
    tier: 2,
    qiName: 'Core Formation',
    bodyName: 'Viscera Forging',
    soulName: 'Spirit Sea',
    subStageCount: 4,
    tribulationName: 'Sixfold Crimson Soul Tribulation',
    qiFlavor: 'A luminous Dao Core revolves inside your Dantian, drawing mountain veins inward.',
    bodyFlavor: 'Vital organs ignite like an inner furnace, purifying blood Qi nonstop.',
    soulFlavor: 'Mental force expands into a serene emerald ocean directing swords and pill flames.',
  },
  {
    worldRealm: 'mortal',
    tier: 3,
    qiName: 'Nascent Soul',
    bodyName: 'Marrow Cleansing',
    soulName: 'Astral Sense',
    subStageCount: 4,
    tribulationName: 'Ninefold Spirit-Severing Lightning',
    qiFlavor: 'Your Core births an immortal-hued Nascent Soul commanding elemental Qi.',
    bodyFlavor: 'Silver-gold marrow replaces mortal frailty from deep within your frame.',
    soulFlavor: 'Divine Sense stretches leagues across peaks, reading enemy intent mid-breath.',
  },
  {
    worldRealm: 'mortal',
    tier: 3,
    qiName: 'Deity Transformation',
    bodyName: 'Blood-Sea Furnace',
    soulName: 'Dao Insight',
    subStageCount: 4,
    tribulationName: 'Spatial Rift Tempering Trial',
    qiFlavor: 'Your Nascent Soul communes with heaven and earth to summon vast ambient law.',
    bodyFlavor: 'Roaring blood vitality regenerates grievous battle wounds in heartbeats.',
    soulFlavor: 'Natural Dao patterns illuminate every forge hammer, pill cauldron, and blade arc.',
  },
  {
    worldRealm: 'mortal',
    tier: 4,
    qiName: 'Void Refinement',
    bodyName: 'Jade-Gold Vessel',
    soulName: 'Illusory Spirit',
    subStageCount: 4,
    tribulationName: 'Void Wind & Hearthfire Calamity',
    qiFlavor: 'Spiritual energy refines raw space, bending distance around every technique.',
    bodyFlavor: 'Flesh gleams with flawless jade-gold toughness impervious to mortal blades.',
    soulFlavor: 'Your spirit walks freely beyond the flesh, unscathed by demonic phantoms.',
  },
  {
    worldRealm: 'mortal',
    tier: 4,
    qiName: 'Body Integration',
    bodyName: 'Diamond Arhat',
    soulName: 'True Spirit',
    subStageCount: 4,
    tribulationName: 'Unity of Heaven & Flesh Tribulation',
    qiFlavor: 'Dantian Qi, meridian law, and spiritual avatar fuse into seamless harmony.',
    bodyFlavor: 'An unyielding Diamond Arhat physique shatters lesser arrays with raw poise.',
    soulFlavor: 'Your Soul Sea solidifies into an indestructible True Spirit of pure light.',
  },
  {
    worldRealm: 'mortal',
    tier: 5,
    qiName: 'Grand Ascension',
    bodyName: 'Sovereign Flesh',
    soulName: 'Law Consciousness',
    subStageCount: 4,
    tribulationName: 'Nine-Heavens Sovereign Trial',
    qiFlavor: 'Mortal shackles creak beneath your aura as the upper plane begins to resonate.',
    bodyFlavor: 'Every step carries mountain-crushing weight across the mortal continent.',
    soulFlavor: 'Consciousness echoes directly with elemental laws across the skies.',
  },
  {
    worldRealm: 'mortal',
    tier: 5,
    qiName: 'Tribulation Transcendence',
    bodyName: 'Mortal-Shedding Body',
    soulName: 'Tribulation Mind',
    subStageCount: 4,
    tribulationName: 'Immortal Gate Ascension',
    qiFlavor: 'At the summit of the Mortal Realm, defying heavenly tribulation to open the Immortal Gate.',
    bodyFlavor: 'Shedding the final remnants of mortality to endure planar traversal.',
    soulFlavor: 'Unwavering calm beneath ninefold heavenly thunder, ready for the Immortal Realm.',
    ascendsTo: 'immortal',
  },

  // ==========================================
  // IMMORTAL REALM (Realms 10–14)
  // ==========================================
  {
    worldRealm: 'immortal',
    tier: 5,
    qiName: 'True Immortal',
    bodyName: 'Immortal Vessel',
    soulName: 'Immortal Sense',
    subStageCount: 4,
    tribulationName: 'Celestial Wind & Fire Tribulation',
    qiFlavor: 'Pure Immortal Qi reforges your meridians into an ageless celestial network.',
    bodyFlavor: 'Immortal vitality saturates every cell, granting boundless endurance.',
    soulFlavor: 'Spiritual perception sweeps across entire immortal mountain ranges.',
  },
  {
    worldRealm: 'immortal',
    tier: 6,
    qiName: 'Heavenly Immortal',
    bodyName: 'Celestial Jade Bones',
    soulName: 'Void Perception',
    subStageCount: 4,
    tribulationName: 'Nine-Clouds Immortal Law Tribulation',
    qiFlavor: 'You tread freely upon the Nine Heavens, wielding radiant celestial sword intent.',
    bodyFlavor: 'Golden celestial runes naturally inscribe themselves along your bones.',
    soulFlavor: 'Subtle spatial folds and hidden heavenly treasures reveal themselves effortlessly.',
  },
  {
    worldRealm: 'immortal',
    tier: 6,
    qiName: 'Golden Immortal',
    bodyName: 'Dragon-Blood Physique',
    soulName: 'Starlight Soul',
    subStageCount: 4,
    tribulationName: 'Golden Lotus Extinction Calamity',
    qiFlavor: 'An indestructible Golden Immortal lotus blooms perpetually inside your Dantian.',
    bodyFlavor: 'Draconic blood thunder shakes the firmament with every heartbeat.',
    soulFlavor: 'Constellations mirror themselves inside your soul sea, revealing every flaw.',
  },
  {
    worldRealm: 'immortal',
    tier: 7,
    qiName: 'Immortal King',
    bodyName: 'Star-Forged Colossus',
    soulName: 'Immortal King Mind',
    subStageCount: 4,
    tribulationName: 'Emperor Seal Tempering Trial',
    qiFlavor: 'Sovereigns of the Nine Heavens bow before the majesty of an Immortal King.',
    bodyFlavor: 'Tempered beneath falling starlight until even tribulation lightning recoils.',
    soulFlavor: 'Your royal spiritual pressure calms tempests and suppresses astral fiends.',
  },
  {
    worldRealm: 'immortal',
    tier: 7,
    qiName: 'Immortal Emperor',
    bodyName: 'Emperor War-Body',
    soulName: 'Emperor Dao-Soul',
    subStageCount: 4,
    tribulationName: 'Divine Realm Plane Ascension',
    qiFlavor: 'Ruler of the Immortal firmament; complete the Immortal Ascension Quest to enter the Divine Realm!',
    bodyFlavor: 'Pinnacle Immortal War-Body forged to withstand the primordial Divine Realm.',
    soulFlavor: 'An Immortal Emperor soul resonating with the threshold of true Divinity.',
    ascendsTo: 'divine',
  },

  // ==========================================
  // DIVINE REALM (Realms 15–18)
  // ==========================================
  {
    worldRealm: 'divine',
    tier: 7,
    qiName: 'True God',
    bodyName: 'Divine Titan Body',
    soulName: 'Divine Spark',
    subStageCount: 4,
    tribulationName: 'God King Coronation Trial',
    qiFlavor: 'A blazing spark of Divinity anchors your Dantian as cosmic laws answer your call.',
    bodyFlavor: 'Your frame expands with primordial titanic endurance impervious to void winds.',
    soulFlavor: 'A radiant Divine Spark illuminates galaxies across the Star Sea.',
  },
  {
    worldRealm: 'divine',
    tier: 8,
    qiName: 'God King',
    bodyName: 'Astral God-Body',
    soulName: 'Astral Godhead',
    subStageCount: 4,
    tribulationName: 'Ancestral Chaos Sundering',
    qiFlavor: 'Your Godhead commands entire star domains of creation and ruin.',
    bodyFlavor: 'Condensed star-cores and cosmic marrow fortify your invincible guard.',
    soulFlavor: 'Time itself slows inside your heightened astral battle perception.',
  },
  {
    worldRealm: 'divine',
    tier: 8,
    qiName: 'Ancestral God',
    bodyName: 'Primordial Chaos Body',
    soulName: 'Cosmic Consciousness',
    subStageCount: 4,
    tribulationName: 'Final Trial of Genesis',
    qiFlavor: 'Pre-creation chaos bends to your decree across endless astral seas.',
    bodyFlavor: 'Your flesh drinks raw chaos to mend itself mid-strike.',
    soulFlavor: 'Creation’s deepest laws lie open like pages of an ancient scroll.',
  },
  {
    worldRealm: 'divine',
    tier: 8,
    qiName: 'Creation God',
    bodyName: 'Genesis Eternal Vessel',
    soulName: 'Creation Origin Soul',
    subStageCount: 4,
    tribulationName: 'Eternal Genesis Peak',
    qiFlavor: 'Origin and sovereign of every law across Mortal, Immortal, and Divine realms.',
    bodyFlavor: 'An eternal Genesis Vessel beyond death, decay, and eons.',
    soulFlavor: 'One with the supreme Origin Soul shaping worlds across infinity.',
  },
];

const FOUR_STAGES = ['Early', 'Mid', 'Late', 'Peak'] as const;

// Smooth, monotonic Qi/Essence curve calibrated across all 81 stages (0..80):
// Mortal: 0..44 (100 -> 950,000) | Immortal: 45..64 (1.4M -> 75M) | Divine: 65..80 (115M -> 9.99B)
function computeStageQiRequired(index: number, totalStages: number): number {
  if (index >= totalStages - 1) return 9_999_999_999;
  if (index <= 12) {
    // Qi Condensation Layers 1..13: 100 -> 2,600
    const raw = 100 * Math.pow(26, index / 12);
    return Math.round(raw / 10) * 10;
  }
  if (index <= 44) {
    // Mortal Realms 2..9 (Foundation -> Tribulation Transcendence Peak): 4,000 -> 950,000
    const t = (index - 13) / (44 - 13);
    const raw = 4000 * Math.pow(950_000 / 4000, t);
    return raw < 10_000
      ? Math.round(raw / 100) * 100
      : raw < 100_000
        ? Math.round(raw / 500) * 500
        : Math.round(raw / 2500) * 2500;
  }
  if (index <= 64) {
    // Immortal Realms 10..14 (True Immortal -> Immortal Emperor Peak): 1.4M -> 75M
    const t = (index - 45) / (64 - 45);
    const raw = 1_400_000 * Math.pow(75_000_000 / 1_400_000, t);
    return Math.round(raw / 50_000) * 50_000;
  }
  // Divine Realms 15..18 (True God -> Creation God Late): 115M -> 3.8B
  const t = (index - 65) / (79 - 65);
  const raw = 115_000_000 * Math.pow(3_800_000_000 / 115_000_000, t);
  return Math.round(raw / 1_000_000) * 1_000_000;
}

// Smooth combat/utility bonus curve across 0..80 preserving exact game balance at each plane apex
function computeBaseQiBonuses(index: number): RealmStageDef['bonuses'] {
  if (index === 0) {
    return { maxHp: 0, attack: 0, strength: 0, defense: 0, skillSpeedPct: 0, inventorySlots: 0 };
  }
  // Normalize 0..80 onto our balanced power curve (0..29 equivalent progression)
  const p =
    index <= 44
      ? (index / 44) * 13
      : index <= 64
        ? 14 + ((index - 45) / 19) * 7
        : 22 + ((index - 65) / 15) * 7;

  const expScale = Math.pow(p / 29, 2.15);
  const linear = p / 29;
  const maxHp = Math.round(16_800 * expScale + 220 * linear);
  const attack = Math.round(1_680 * Math.pow(p / 29, 1.85) + 28 * linear);
  const strength = Math.round(1_880 * Math.pow(p / 29, 1.85) + 32 * linear);
  const defense = Math.round(850 * Math.pow(p / 29, 1.85) + 14 * linear);
  const skillSpeedPct = Math.min(95, Math.round(95 * linear));
  const inventorySlots = Math.round(148 * linear);

  return {
    maxHp,
    attack,
    strength,
    defense,
    skillSpeedPct,
    inventorySlots,
  };
}

function buildPathStages(path: DaoPathId): RealmStageDef[] {
  const getSubStageCount = (bp: MajorRealmBlueprint) =>
    bp.noSubStages ? 1 : path === 'cultivation' ? bp.subStageCount : 4;
  const totalStages = MAJOR_REALM_BLUEPRINTS.reduce((sum, r) => sum + getSubStageCount(r), 0);
  const effTotal = totalStages - 1;
  const list: RealmStageDef[] = [];
  let idx = 0;

  for (let rIdx = 0; rIdx < MAJOR_REALM_BLUEPRINTS.length; rIdx++) {
    const bp = MAJOR_REALM_BLUEPRINTS[rIdx];
    const subCount = getSubStageCount(bp);
    const realmName =
      path === 'body' ? bp.bodyName : path === 'soul' ? bp.soulName : bp.qiName;
    const flavor =
      path === 'body' ? bp.bodyFlavor : path === 'soul' ? bp.soulFlavor : bp.qiFlavor;

    for (let s = 0; s < subCount; s++) {
      const isLastInRealm = s === subCount - 1;
      const isVeryLast = idx === totalStages - 1;
      const stageLabel = bp.noSubStages
        ? ''
        : subCount === 13
          ? `Layer ${s + 1}`
          : FOUR_STAGES[s];
      const fullTitle = bp.noSubStages
        ? realmName
        : subCount === 13
          ? `${realmName} ${s + 1}`
          : `${realmName} (${stageLabel})`;

      const isAscensionGate = Boolean(bp.ascendsTo && isLastInRealm);
      // Body Refining has no bottlenecks and advances naturally when Blood Essence fills
      const isAutoStage = path === 'body' ? true : Boolean(bp.autoBreakthrough);
      const isMajorBreakthrough = !isAutoStage && isLastInRealm && !isVeryLast;

      const qiRequired = bp.noSubStages
        ? 60
        : (() => {
            const baseQi = computeStageQiRequired(idx - 1, effTotal);
            return path === 'cultivation' ? baseQi : Math.round(baseQi * 0.88);
          })();

      // Mortal starts at 0 bonuses; stage 1..N scales smoothly across 1..80
      const scaledIdx = bp.noSubStages
        ? 0
        : effTotal <= 1
          ? 1
          : Math.max(1, Math.round((idx / effTotal) * 80));
      const baseBonuses = computeBaseQiBonuses(scaledIdx);

      const adjRealmIdx = Math.max(0, rIdx - 1);
      const frac = effTotal <= 1 ? 0 : idx / effTotal;

      let bonuses: RealmStageDef['bonuses'];
      if (bp.noSubStages) {
        bonuses = {
          maxHp: 0,
          maxHpMultPct: 0,
          armor: 0,
          physicalDamagePct: 0,
          maxQi: 0,
          qiRegen: 0,
          qiMightPct: 0,
          accuracyMultPct: 0,
          attack: 0,
          strength: 0,
          defense: 0,
          damageReduction: 0,
          critChance: 0,
          breakthroughBonus: 0,
          doubleLootPct: 0,
          skillSpeedPct: 0,
          inventorySlots: 0,
        };
      } else if (path === 'body') {
        // Minor breakthroughs: Max HP Multiplier % + Flat Armor
        // Major breakthroughs (adjRealmIdx 0..17): % Damage Reduction + % Physical Damage Multiplier
        const maxHpMultPct = Math.round(4 + 340 * Math.pow(frac, 1.45) + idx * 1.2);
        const armor = Math.round(10 + 1450 * Math.pow(frac, 1.85) + idx * 2.5);
        const damageReduction = Math.min(26, Math.round(adjRealmIdx * 1.5 * 10) / 10);
        const physicalDamagePct = Math.round(adjRealmIdx * 8 + Math.pow(adjRealmIdx, 1.35) * 2.2);
        bonuses = {
          maxHp: 0,
          maxHpMultPct,
          armor,
          physicalDamagePct,
          attack: 0,
          strength: 0,
          defense: armor,
          damageReduction,
          skillSpeedPct: Math.round(baseBonuses.skillSpeedPct * 0.25),
          inventorySlots: Math.floor(idx / 6),
        };
      } else if (path === 'soul') {
        // Soul Forging: Global Accuracy Multiplier % + Crit Chance %
        const accuracyMultPct = Math.round(2 + 120 * Math.pow(frac, 1.15) + idx * 0.4);
        const critChance = Math.min(34, Math.round((0.5 + frac * 33.5) * 10) / 10);
        bonuses = {
          maxHp: 0,
          accuracyMultPct,
          attack: 0,
          strength: 0,
          defense: 0,
          critChance,
          breakthroughBonus: 0,
          doubleLootPct: 0,
          skillSpeedPct: 0,
          inventorySlots: 0,
        };
      } else {
        // Qi Cultivation:
        // Minor breakthroughs: Qi Pool + Qi Recovery Rate
        // Major breakthroughs (adjRealmIdx 0..17): Qi Might (Spell / Qi damage multiplier %)
        const maxQi = Math.round(25 + 14_000 * Math.pow(frac, 2.05) + idx * 8);
        const qiRegen = Math.round((0.5 + 110 * Math.pow(frac, 1.95) + idx * 0.15) * 10) / 10;
        const qiMightPct = Math.round(adjRealmIdx * 8 + Math.pow(adjRealmIdx, 1.35) * 2.4);
        bonuses = {
          maxHp: 0,
          maxQi,
          qiRegen,
          qiMightPct,
          attack: 0,
          strength: 0,
          defense: 0,
          skillSpeedPct: Math.round(baseBonuses.skillSpeedPct * 0.45),
          inventorySlots: baseBonuses.inventorySlots,
        };
      }

      const baseSuccessRate =
        isAutoStage || isVeryLast || isAscensionGate
          ? 100
          : isMajorBreakthrough
            ? Math.max(6, Math.round(52 - adjRealmIdx * 2.7))
            : Math.max(
                15,
                Math.round(78 - adjRealmIdx * 3.5 - s * (subCount === 13 ? 1.2 : 2.5))
              );

      list.push({
        index: idx,
        worldRealm: bp.worldRealm,
        realmName,
        stageLabel: isVeryLast ? 'Peak (Eternal Apex)' : stageLabel,
        fullTitle,
        tier: bp.tier,
        qiRequired,
        isMajorBreakthrough,
        autoBreakthrough: isAutoStage,
        isAscensionGate,
        ascendsTo: isAscensionGate ? bp.ascendsTo : undefined,
        baseSuccessRate,
        tribulationName: isMajorBreakthrough ? bp.tribulationName : undefined,
        bonuses,
        flavor,
      });

      idx++;
    }
  }

  return list;
}

export const REALMS: RealmStageDef[] = buildPathStages('cultivation');
export const BODY_STAGES: RealmStageDef[] = buildPathStages('body');
export const SOUL_STAGES: RealmStageDef[] = buildPathStages('soul');

export interface MajorRealmGroup {
  realmName: string;
  worldRealm: WorldRealmId;
  tier: number;
  stages: RealmStageDef[];
  startIndex: number;
  endIndex: number;
}

export function getMajorRealmGroups(
  path: DaoPathId,
  worldRealm?: WorldRealmId
): MajorRealmGroup[] {
  const all = getPathStages(path);
  const filtered = worldRealm ? all.filter((s) => s.worldRealm === worldRealm) : all;
  const groups: MajorRealmGroup[] = [];
  for (const st of filtered) {
    const last = groups[groups.length - 1];
    if (last && last.realmName === st.realmName) {
      last.stages.push(st);
      last.endIndex = st.index;
    } else {
      groups.push({
        realmName: st.realmName,
        worldRealm: st.worldRealm,
        tier: st.tier,
        stages: [st],
        startIndex: st.index,
        endIndex: st.index,
      });
    }
  }
  return groups;
}

export const REALM_TIER_COLORS: Record<number, string> = {
  0: '#7dd3fc',
  1: '#34d399',
  2: '#f5c85c',
  3: '#60a5fa',
  4: '#fbbf24',
  5: '#fb923c',
  6: '#c084fc',
  7: '#fb7185',
  8: '#fde68a',
};

export function getPathStages(path: DaoPathId): RealmStageDef[] {
  if (path === 'body') return BODY_STAGES;
  if (path === 'soul') return SOUL_STAGES;
  return REALMS;
}

export function getPathWorldStageRange(
  path: DaoPathId,
  worldRealm: WorldRealmId
): [number, number] {
  const stages = getPathStages(path);
  let start = 0;
  let end = stages.length - 1;
  let found = false;
  for (const s of stages) {
    if (s.worldRealm === worldRealm) {
      if (!found) {
        start = s.index;
        found = true;
      }
      end = s.index;
    }
  }
  return [start, end];
}

export function getPathStage(path: DaoPathId, index: number): RealmStageDef {
  const list = getPathStages(path);
  return list[Math.min(Math.max(0, index), list.length - 1)];
}

export function getRealmStage(index: number): RealmStageDef {
  return getPathStage('cultivation', index);
}
