import { QuestDef } from '../types/game';

export const QUESTS: QuestDef[] = [
  // ==============================================================
  // MORTAL REALM CHRONICLE (Act 1)
  // ==============================================================
  {
    id: 'q_mortal_1',
    order: 1,
    worldRealm: 'mortal',
    actLabel: 'Mortal Realm',
    title: 'Awakening the Three Paths',
    synopsis:
      'Elder Shen has summoned you to the outer courtyard. Before stepping outside the sect gates, every disciple must awaken their Dantian Qi, temper their mortal frame, and calm their Spirit Awareness.',
    requirementsSummary: ['Mortal Realm', 'Path Training Lv 1'],
    steps: [
      {
        id: 'q_mortal_1_s1',
        promptText: 'Draw your first breaths of heaven-and-earth Spirit Qi.',
        objective: {
          type: 'complete_action',
          actionId: 'med_azure_cloud',
          count: 5,
          label: 'Complete 5 Azure Cloud Breathing cycles in Path Training',
        },
        narration:
          'Morning mist coils across the stone courtyard as Elder Shen taps a jade staff beside an old reed mat. You cross your legs and draw your first measured breath.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'Slow your pulse, junior. The Mortal Realm is thick with impurities, yet Spirit Qi still flows beneath every ridge.',
          },
          {
            speaker: 'player',
            text: 'I can feel a faint warmth collecting beneath my ribs-is that the lower Dantian?',
          },
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'Indeed. Complete five steady cycles of Azure Cloud Breathing. Do not rush, or the flow will scatter.',
          },
        ],
      },
      {
        id: 'q_mortal_1_s2',
        promptText: 'Refine Qi, Body, and Soul together-break through to Qi Condensation 2.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 2,
          label: 'Reach Qi Condensation 2 on the Cultivation Path',
        },
        narration:
          'A gentle chime echoes as pure Qi settles inside your meridians. Elder Shen nods in approval, gesturing toward three carved stone pillars depicting Meridian, Bone, and Mind.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'Remember this well: true immortals cultivate three pillars-Cultivation for power, Body for endurance, and Soul for clarity.',
          },
          {
            speaker: 'player',
            text: 'If I strengthen all three, breakthroughs will hold steady even under fierce tribulations.',
          },
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'Wise. Now push past your first bottleneck into Qi Condensation II.',
          },
        ],
      },
    ],
    finaleNarration:
      'Your aura ripples outward, scattering fallen leaves across the terrace. Elder Shen hands you a tightly bound reed cushion and a small jade vial.',
    finaleDialogue: [
      {
        speaker: 'elder',
        speakerName: 'Elder Shen',
        text: 'Well done! Take this Woven Reed Cushion and equip it in your Path Training Equipment slot-it will accelerate all three paths.',
      },
      {
        speaker: 'player',
        text: 'Thank you, Elder Shen. I am ready for my next trial.',
      },
    ],
    reward: {
      spiritStones: 90,
      items: [
        { itemId: 'sg_med_cushion_1', qty: 1 },
        { itemId: 'pill_qi_gathering', qty: 3 },
      ],
    },
  },

  {
    id: 'q_mortal_2',
    order: 2,
    worldRealm: 'mortal',
    actLabel: 'Mortal Realm',
    title: 'Herbs & The Pill Cauldron',
    synopsis:
      'Senior Sister Mei has been working late at the Medicine Pavilion preparing healing elixirs for injured outer disciples. Help gather fresh Spirit Grass and refine Vitality Brew Pills.',
    requirementsSummary: ['Complete Awakening the Three Paths', 'Herb Gathering & Alchemy Lv 1'],
    prerequisiteQuestId: 'q_mortal_1',
    steps: [
      {
        id: 'q_mortal_2_s1',
        promptText: 'Fresh herbs keep the Medicine Pavilion supplied.',
        objective: {
          type: 'give_item',
          itemId: 'herb_spirit_grass',
          count: 6,
          label: 'Give 6 Spirit Grass to Senior Sister Mei',
        },
        narration:
          'Smoke smelling faintly of dew and cedar curls from the Alchemy Pavilion. Senior Sister Mei looks up from a cooling bronze furnace, wiping ash from her sleeve.',
        dialogue: [
          {
            speaker: 'companion',
            speakerName: 'Senior Sister Mei',
            text: 'Oh, thank goodness! The beasts in the Mortal Outskirts have been restless all week and our herb baskets are nearly empty.',
          },
          {
            speaker: 'player',
            text: 'I can forage in the Spirit Grass Meadow right now. How many bundles do you need?',
          },
          {
            speaker: 'companion',
            speakerName: 'Senior Sister Mei',
            text: 'Bring me six Spirit Grass stalks-and keep an eye out for a stray Iron-Edge Sickle in the grass!',
          },
        ],
      },
      {
        id: 'q_mortal_2_s2',
        promptText: 'Practice stabilizing cauldron heat to refine healing pills.',
        objective: {
          type: 'complete_action',
          actionId: 'alc_vitality_brew',
          count: 3,
          label: 'Refine 3 Vitality Brew Pills in Alchemy',
        },
        narration:
          'Mei sorts your stalks deftly into clean emerald bundles and slides a spare cauldron across the hearth.',
        dialogue: [
          {
            speaker: 'companion',
            speakerName: 'Senior Sister Mei',
            text: 'Clean cuts-hardly a drop of root Qi spilled! Now refine three Vitality Brew Pills yourself so your Combat Pill Pouch never runs dry.',
          },
          {
            speaker: 'player',
            text: 'I will mind the furnace heat and finish three batches cleanly.',
          },
        ],
      },
    ],
    finaleNarration:
      'Three luminous green pills settle into the cooling dish without a trace of scorch. Senior Sister Mei smiles and presents you with an outer-sect alchemy cauldron.',
    finaleDialogue: [
      {
        speaker: 'companion',
        speakerName: 'Senior Sister Mei',
        text: 'Natural talent! Equip this Green-Copper Pill Cauldron in your Alchemy Equipment page-it will preserve herbs and even yield twin pills.',
      },
      {
        speaker: 'player',
        text: 'This will save mountains of herbs as our recipes grow rarer.',
      },
    ],
    reward: {
      spiritStones: 150,
      items: [
        { itemId: 'sg_alc_cauldron_1', qty: 1 },
        { itemId: 'mat_spirit_mote', qty: 6 },
      ],
    },
  },

  {
    id: 'q_mortal_3',
    order: 3,
    worldRealm: 'mortal',
    actLabel: 'Mortal Realm',
    title: 'Iron, Bone & First Blood',
    synopsis:
      'Before challenging the Outskirts Trial Boss, you must harden your Body Path, mine spirit ore, and arm yourself with a forged blade.',
    requirementsSummary: ['Complete Herbs & The Pill Cauldron', 'Spirit Mining & Artifact Forging Lv 1'],
    prerequisiteQuestId: 'q_mortal_2',
    steps: [
      {
        id: 'q_mortal_3_s1',
        promptText: 'Temper your mortal physique to survive beast claws.',
        objective: {
          type: 'reach_path_stage',
          path: 'body',
          stageIndex: 2,
          label: 'Reach Skin & Sinew Tempering (Mid) on the Body Path',
        },
        narration:
          'At the forge terrace, sparks rise against the twilight sky. Elder Shen strikes an iron pillar with a resonant clang.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'A sharp blade means little if one boar charge shatters your ribs. Practice Mortal Stance Conditioning with your Ox-Strength Breathing Art and advance your Body Path.',
          },
          {
            speaker: 'player',
            text: 'Understood. I will temper my physique before taking up the hammer.',
          },
        ],
      },
      {
        id: 'q_mortal_3_s2',
        promptText: 'Deliver freshly smelted iron ingots for blade inspection.',
        objective: {
          type: 'give_item',
          itemId: 'ingot_iron',
          count: 3,
          label: 'Give 3 Refined Iron Ingots to Elder Shen',
        },
        narration:
          'Elder Shen inspects your steady breathing and firm stance, nodding toward the mountainside mine shafts.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'Solid posture! Now mine Coarse Iron Ore, smelt three Refined Iron Ingots, and bring them here so we can temper your equipment.',
          },
          {
            speaker: 'player',
            text: 'Three refined ingots-I will head straight for the iron seams.',
          },
        ],
      },
      {
        id: 'q_mortal_3_s3',
        promptText: 'Test your arms against the bandits plaguing the outer roads.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_bandit',
          count: 3,
          label: 'Defeat 3 Iron Crow Bandits in Combat',
        },
        narration:
          'With your gear readied and Vitality Pills tucked safely in your pouch, you step beyond the stone arch into the Mortal Outskirts.',
        dialogue: [
          {
            speaker: 'companion',
            speakerName: 'Senior Sister Mei',
            text: 'Iron Crow Bandits have been ambushing herb gatherers near the road! Teach three of them a lesson and recover any gear they stole.',
          },
          {
            speaker: 'player',
            text: 'Stay near the pavilion, Mei. I will clear the road myself.',
          },
        ],
      },
    ],
    finaleNarration:
      'The scattered bandits flee into the brush, leaving behind a well-balanced forge hammer and an iron sword still humming with mountain Qi.',
    finaleDialogue: [
      {
        speaker: 'companion',
        speakerName: 'Senior Sister Mei',
        text: 'You handled them without breaking a sweat! Keep that Iron Spirit Sword for your Character Equipment page and slot the Forge Hammer into Artifact Forging.',
      },
    ],
    reward: {
      spiritStones: 240,
      items: [
        { itemId: 'wpn_iron_sword', qty: 1 },
        { itemId: 'sg_frg_hammer_1', qty: 1 },
      ],
    },
  },

  {
    id: 'q_mortal_4',
    order: 4,
    worldRealm: 'mortal',
    actLabel: 'Mortal Realm',
    title: 'Shadows of the Three-Tailed Fox',
    synopsis:
      'Illusions have crept out of the cedar woods, disorienting outer patrols. Sharpen your Soul Path to pierce the mist and defeat the Three-Tailed Spirit Fox.',
    requirementsSummary: ['Complete Iron, Bone & First Blood', 'Combat Lv 10+ Recommended'],
    prerequisiteQuestId: 'q_mortal_3',
    steps: [
      {
        id: 'q_mortal_4_s1',
        promptText: 'Calm your mind to resist beast illusions.',
        objective: {
          type: 'reach_path_stage',
          path: 'soul',
          stageIndex: 4,
          label: 'Reach Spirit Awakening (Peak) on the Soul Path',
        },
        narration:
          'Silver fog rolls across the cedar ridge, twisting familiar mountain paths into endless loops.',
        dialogue: [
          {
            speaker: 'companion',
            speakerName: 'Senior Sister Mei',
            text: 'Anyone who walks into those woods loses their sense of direction within minutes. Only a clear Mind Mirror on the Soul Path can pierce the fox’s illusions.',
          },
          {
            speaker: 'player',
            text: 'I will face the Heart Demons of the Inner Abyss until my Soul Sea reflects every trick cleanly.',
          },
        ],
      },
      {
        id: 'q_mortal_4_s2',
        promptText: 'Push your Qi Cultivation deeper into Qi Condensation.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 5,
          label: 'Reach Qi Condensation 5',
        },
        narration:
          'Your heightened Soul Force cuts through the drifting mist, revealing pale foxfire flickering deeper in the ravine.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'The Three-Tailed Spirit Fox stands near the Foundation threshold. Reach Qi Condensation V before challenging it head-on.',
          },
        ],
      },
      {
        id: 'q_mortal_4_s3',
        promptText: 'Time to clear the cedar ridge once and for all.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_forest_fox',
          count: 1,
          label: 'Slay 1 Three-Tailed Spirit Fox in Combat',
        },
        narration:
          'Three luminous tails fan across the moonlit glade as the Spirit Fox bares crystalline fangs.',
        dialogue: [
          {
            speaker: 'player',
            text: 'Your illusions no longer cloud my eyes. Draw your claws-let us test my blade!',
          },
        ],
      },
    ],
    finaleNarration:
      'With a resonant chime, the silver mist disperses across the valley. Elder Shen unlocks a second Equipment Loadout Array for your spatial ring.',
    finaleDialogue: [
      {
        speaker: 'elder',
        speakerName: 'Elder Shen',
        text: 'Outstanding victory! I have inscribed a second Character Loadout Seal onto your ring-switch freely between battle and utility sets on your Equipment page!',
      },
    ],
    reward: {
      spiritStones: 480,
      unlockLoadoutIndex: 1,
      items: [
        { itemId: 'pill_foundation', qty: 2 },
        { itemId: 'sg_ins_brush_1', qty: 1 },
      ],
    },
  },

  {
    id: 'q_mortal_5',
    order: 5,
    worldRealm: 'mortal',
    actLabel: 'Mortal Realm',
    title: 'Forging the Dao Foundation',
    synopsis:
      'With the Outskirts pacified, step off the mortal shore into Foundation Establishment and venture into Misty Bamboo Valley to confront the Azure Mist Crane Sovereign.',
    requirementsSummary: ['Complete Shadows of the Three-Tailed Fox', 'Foundation Establishment'],
    prerequisiteQuestId: 'q_mortal_4',
    steps: [
      {
        id: 'q_mortal_5_s1',
        promptText: 'Liquefy your Dantian mist into a crystalline Dao Pillar.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 14,
          label: 'Break through to Foundation Establishment (Early)',
        },
        narration:
          'Dense Spirit Qi spirals above your seclusion pavilion as you prepare to cross your first major cultivation threshold.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'Use those Foundation Establishment Pills wisely. Once your Dao Pillar stands firm, the inner valley opens before you.',
          },
          {
            speaker: 'player',
            text: 'My meridians are full and steady. Today I establish my Dao Foundation!',
          },
        ],
      },
      {
        id: 'q_mortal_5_s2',
        promptText: 'Challenge the sovereign ruler of Misty Bamboo Valley.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_azure_crane',
          count: 1,
          label: 'Slay 1 Azure Mist Crane Sovereign in Combat',
        },
        narration:
          'Emerald stalks sway violently as wind-blades whistle down from the cliffside nest of the Azure Mist Crane Sovereign.',
        dialogue: [
          {
            speaker: 'companion',
            speakerName: 'Senior Sister Mei',
            text: 'Watch its swift wingbeats! Keep Blood-Mending Pills slotted in your pouch and strike cleanly between gusts.',
          },
          {
            speaker: 'player',
            text: 'Stand back-let us see whether its wind-blades can pierce a true Foundation cultivator.',
          },
        ],
      },
    ],
    finaleNarration:
      'Azure feathers drift quietly to the mossy stone as the valley winds settle. Among the crane’s nest glints a pair of Cloud-Step Jade Boots.',
    finaleDialogue: [
      {
        speaker: 'companion',
        speakerName: 'Senior Sister Mei',
        text: 'Incredible! You even claimed jade-crafted boots and tribulation wards. Next awaits the volcanic heat of Crimson Spirit Cavern.',
      },
    ],
    reward: {
      spiritStones: 1100,
      items: [
        { itemId: 'boots_jade_cloud', qty: 1 },
        { itemId: 'talisman_tribulation_ward', qty: 2 },
        { itemId: 'pill_spirit_convergence', qty: 3 },
        { itemId: 'manual_qi_core_lotus', qty: 1 },
      ],
    },
  },

  {
    id: 'q_mortal_6',
    order: 6,
    worldRealm: 'mortal',
    actLabel: 'Mortal Realm',
    title: 'Core Formation Trial',
    synopsis:
      'Demonic tremors rise from Crimson Spirit Cavern. Step into Core Formation, strengthen your Body Path, and cut down the Blood-Flame Demon Disciple.',
    requirementsSummary: ['Complete Forging the Dao Foundation', 'Core Formation & Viscera Forging'],
    prerequisiteQuestId: 'q_mortal_5',
    steps: [
      {
        id: 'q_mortal_6_s1',
        promptText: 'Condense your liquid Qi into a revolving Dao Core.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 18,
          label: 'Reach Core Formation (Early)',
        },
        narration:
          'Azure lightning flickers overhead before dissolving into a blinding golden orb inside your Dantian.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'Few mortal disciples ever witness the dawn of a Golden Core. Yet the heretic inside Crimson Cavern drains earthfire to force a dark breakthrough.',
          },
          {
            speaker: 'player',
            text: 'If he corrupts the cavern veins, the entire mountain range will wither. I will stop him.',
          },
        ],
      },
      {
        id: 'q_mortal_6_s2',
        promptText: 'End the Blood-Flame Demon Disciple’s ritual inside Crimson Spirit Cavern.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_crimson_elder',
          count: 1,
          label: 'Slay 1 Blood-Flame Demon Disciple in Combat',
        },
        narration:
          'Scarlet magma illuminates a jagged altar where the Blood-Flame Demon Disciple turns toward you with a contemptuous sneer.',
        dialogue: [
          {
            speaker: 'player',
            text: 'Your blood cauldron ends here. Draw your flames!',
          },
        ],
      },
    ],
    finaleNarration:
      'The heretic’s scarlet array shatters into harmless embers, revealing an ancient jade archway sealed behind the volcanic veins.',
    finaleDialogue: [
      {
        speaker: 'elder',
        speakerName: 'Elder Shen',
        text: 'That archway is a remnant of the Immortal Gate! Train your Cultivation, Body, and Soul to the Mortal Apex-and you shall ascend beyond this plane.',
      },
    ],
    reward: {
      spiritStones: 2600,
      items: [
        { itemId: 'sg_alc_flame_1', qty: 1 },
        { itemId: 'pill_foundation', qty: 3 },
      ],
    },
  },

  {
    id: 'q_mortal_ascend',
    order: 7,
    worldRealm: 'mortal',
    actLabel: 'Mortal Realm',
    title: 'Ascension to the Immortal Realm',
    synopsis:
      'You stand at the threshold of the Mortal Realm. Attain Tribulation Transcendence (Peak), temper Body & Soul, fill your Dantian to capacity, and tear open the Immortal Gate!',
    requirementsSummary: ['Complete Core Formation Trial', 'Tribulation Transcendence (Peak)'],
    prerequisiteQuestId: 'q_mortal_6',
    isAscensionQuest: true,
    steps: [
      {
        id: 'q_mortal_asc_s1',
        promptText: 'Reach the pinnacle of Mortal Qi Cultivation.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 45,
          label: 'Reach Tribulation Transcendence (Peak)',
        },
        narration:
          'Clouds gather in sweeping golden spirals above the sect summit as the sky itself recognizes a peak mortal sovereign.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'In three hundred years, none of our elders have stood where you stand now. Attain Soul Transformation Peak to resonate with the Immortal Gate.',
          },
          {
            speaker: 'player',
            text: 'I can already feel the laws of a grander world pulling from beyond the clouds.',
          },
        ],
      },
      {
        id: 'q_mortal_asc_s2',
        promptText: 'Prove your mastery by harmonizing Body and Soul.',
        objective: {
          type: 'reach_path_stage',
          path: 'body',
          stageIndex: 13,
          label: 'Reach Marrow Cleansing (Early) on the Body Path',
        },
        narration:
          'Elder Shen gestures toward the spatial rift trembling above the cavern archway-its pressure would crush an untempered physique.',
        dialogue: [
          {
            speaker: 'elder',
            speakerName: 'Elder Shen',
            text: 'Crossing planar barriers tears apart frail flesh. Temper your Body Path at least to Marrow Cleansing so you survive the Immortal Gate.',
          },
        ],
      },
      {
        id: 'q_mortal_asc_s3',
        promptText: 'Fill your Dantian Spirit Qi to 100% to shatter the Mortal Shackles.',
        objective: {
          type: 'fill_path_essence',
          path: 'cultivation',
          label: 'Fill Dantian Spirit Qi to 100% at Tribulation Transcendence (Peak)',
        },
        narration:
          'Blinding celestial pillars descend from the horizon, splitting the mortal firmament open in a torrent of golden light.',
        dialogue: [
          {
            speaker: 'companion',
            speakerName: 'Senior Sister Mei',
            text: 'You really did it! Promise you will send back tales from the Nine Heavens, fellow Daoist.',
          },
          {
            speaker: 'player',
            text: 'I will carve a path through the Immortal Realm-watch the sky!',
          },
        ],
      },
    ],
    finaleNarration:
      'Thunder rolls across every peak as your mortal vessel dissolves into radiant golden starlight. When your eyes open again, boundless floating mountains stretch across the Immortal Realm!',
    finaleDialogue: [
      {
        speaker: 'emissary',
        speakerName: 'Celestial Gatekeeper',
        text: 'Welcome to the Immortal Realm, newly ascended Earth Immortal. New cultivation realms, herbs, ores, hunting grounds, and recipes now await you!',
      },
    ],
    reward: {
      spiritStones: 6500,
      items: [
        { itemId: 'pill_golden_marrow', qty: 3 },
        { itemId: 'pill_core_condensing', qty: 2 },
        { itemId: 'manual_five_elements', qty: 1 },
        { itemId: 'manual_qi_nine_heavens', qty: 1 },
      ],
      ascendsToWorldRealm: 'immortal',
    },
  },

  // ==============================================================
  // IMMORTAL REALM CHRONICLE (Act 2)
  // ==============================================================
  {
    id: 'q_immortal_1',
    order: 8,
    worldRealm: 'immortal',
    actLabel: 'Immortal Realm',
    title: 'First Breath of Immortal Qi',
    synopsis:
      'Mortal breathing sutras can no longer nourish an immortal vessel. Learn the Nine-Heavens Immortal Sutra and rise to True Immortal (Peak).',
    requirementsSummary: ['Ascend to Immortal Realm', 'Path Training Lv 45'],
    prerequisiteQuestId: 'q_mortal_ascend',
    steps: [
      {
        id: 'q_immortal_1_s1',
        promptText: 'Circulate pure Immortal Qi through your newly reforged meridians.',
        objective: {
          type: 'complete_action',
          actionId: 'med_starlight_sutra',
          count: 5,
          label: 'Complete 5 Nine-Heavens Immortal Sutra cycles',
        },
        narration:
          'Floating jade pagodas drift across golden clouds as a white-robed Celestial Emissary greets you at the Ascension Terrace.',
        dialogue: [
          {
            speaker: 'emissary',
            speakerName: 'Celestial Emissary',
            text: 'Freshly ascended cultivators often cling to mortal habits. Abandon old sutras and breathe the Nine-Heavens Immortal Sutra instead.',
          },
          {
            speaker: 'player',
            text: 'The Immortal Qi here is ten times denser than the mortal mountain veins!',
          },
        ],
      },
      {
        id: 'q_immortal_1_s2',
        promptText: 'Stabilize your immortal realm at True Immortal (Peak).',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 49,
          label: 'Reach True Immortal (Peak)',
        },
        narration:
          'Streams of golden vapor swirl around the terrace pillars as your Earth Immortal aura solidifies.',
        dialogue: [
          {
            speaker: 'emissary',
            speakerName: 'Celestial Emissary',
            text: 'Good. Reach Earth Immortal Peak-then you may dare to tread Shattered Sword Gorge.',
          },
        ],
      },
    ],
    finaleNarration:
      'Your immortal aura settles smoothly, earning a nod of respect from the terrace elders.',
    finaleDialogue: [
      {
        speaker: 'emissary',
        speakerName: 'Celestial Emissary',
        text: 'Take these Phoenix Tears Pills and this Celestial Lotus Cushion. The trials of the Nine Heavens begin in earnest.',
      },
    ],
    reward: {
      spiritStones: 9500,
      items: [
        { itemId: 'sg_med_cushion_2', qty: 1 },
        { itemId: 'pill_phoenix_tears', qty: 5 },
      ],
    },
  },

  {
    id: 'q_immortal_2',
    order: 9,
    worldRealm: 'immortal',
    actLabel: 'Immortal Realm',
    title: 'Echoes of the Sword Saint',
    synopsis:
      'Shattered Sword Gorge hums with ten thousand broken immortal blades. Mine Cold Starlight Ore and cross swords with the Remnant of the Nine-Swords Saint.',
    requirementsSummary: ['Complete First Breath of Immortal Qi', 'Mining Lv 40 & Combat Lv 58+'],
    prerequisiteQuestId: 'q_immortal_1',
    steps: [
      {
        id: 'q_immortal_2_s1',
        promptText: 'Harvest meteoric starlight ore from the Immortal Realm craters.',
        objective: {
          type: 'give_item',
          itemId: 'ore_starlight_iron',
          count: 8,
          label: 'Give 8 Cold Starlight Ore to the Gorge Artificer',
        },
        narration:
          'Thousands of scarred spirit blades jut from crystalline cliffs, singing softly whenever astral winds pass through the canyon.',
        dialogue: [
          {
            speaker: 'sword_saint',
            speakerName: 'Sword Saint Echo',
            text: 'A newcomer from the lower plane? Bring eight chunks of Cold Starlight Ore to prove you can endure the gorge’s chill sword intent.',
          },
          {
            speaker: 'player',
            text: 'I will mine the starlight veins and return ready to face your blade.',
          },
        ],
      },
      {
        id: 'q_immortal_2_s2',
        promptText: 'Prove your swordsmanship against the Nine-Swords Saint.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_sword_saint',
          count: 1,
          label: 'Defeat 1 Remnant of the Nine-Swords Saint in Combat',
        },
        narration:
          'Nine phantom flying swords ignite in azure light behind the silent Echo.',
        dialogue: [
          {
            speaker: 'sword_saint',
            speakerName: 'Sword Saint Echo',
            text: 'Show me whether your sword carries the courage to ascend the Nine Heavens!',
          },
          {
            speaker: 'player',
            text: 'Come! Let our blades decide!',
          },
        ],
      },
    ],
    finaleNarration:
      'The nine phantom blades bow in unison before fading into crystalline dust, leaving behind a radiant immortal forging hammer.',
    finaleDialogue: [
      {
        speaker: 'sword_saint',
        speakerName: 'Sword Saint Echo',
        text: 'Sharp, unyielding, and true. Bear my Starlight Hammer-forge weapons worthy of Jade Cloud Palace.',
      },
    ],
    reward: {
      spiritStones: 16500,
      items: [
        { itemId: 'sg_frg_hammer_2', qty: 1 },
        { itemId: 'pill_core_condensing', qty: 2 },
      ],
    },
  },

  {
    id: 'q_immortal_3',
    order: 10,
    worldRealm: 'immortal',
    actLabel: 'Immortal Realm',
    title: 'Trial of the Jade Clouds',
    synopsis:
      'Break through to Heavenly Immortal, strengthen your Soul Path to Void Perception, and defeat the Jade Cloud Palace Warden.',
    requirementsSummary: ['Complete Echoes of the Sword Saint', 'Heavenly Immortal (Early)'],
    prerequisiteQuestId: 'q_immortal_2',
    steps: [
      {
        id: 'q_immortal_3_s1',
        promptText: 'Ascend into the ranks of Heavenly Immortals.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 50,
          label: 'Reach Heavenly Immortal (Early)',
        },
        narration:
          'Golden staircases materialize among high thunderheads, leading upward to the floating Jade Cloud Palace.',
        dialogue: [
          {
            speaker: 'emissary',
            speakerName: 'Celestial Emissary',
            text: 'Only a Heaven Immortal can walk the jade bridges without being hurled back by the palace pressure.',
          },
        ],
      },
      {
        id: 'q_immortal_3_s2',
        promptText: 'Defeat the Palace Warden guarding the celestial vault.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_jade_warden',
          count: 1,
          label: 'Defeat 1 Jade Cloud Palace Warden in Combat',
        },
        narration:
          'Twin emerald halberds clash overhead as the Palace Warden steps down from the lotus dais.',
        dialogue: [
          {
            speaker: 'player',
            text: 'Stand aside, Warden-I claim passage to Celestial Tribulation Peak!',
          },
        ],
      },
    ],
    finaleNarration:
      'The Jade Cloud vault swings wide, rewarding you with Golden Emperor Pills and an Immortal Sickle gleaming like a crescent moon.',
    finaleDialogue: [
      {
        speaker: 'emissary',
        speakerName: 'Celestial Emissary',
        text: 'Even the Palace Warden yielded! Only Celestial Tribulation Peak now separates you from Quasi-Emperor.',
      },
    ],
    reward: {
      spiritStones: 30000,
      items: [
        { itemId: 'sg_herb_sickle_2', qty: 1 },
        { itemId: 'pill_astral_soul', qty: 3 },
      ],
    },
  },

  {
    id: 'q_immortal_4',
    order: 11,
    worldRealm: 'immortal',
    actLabel: 'Immortal Realm',
    title: 'Crown of Celestial Thunder',
    synopsis:
      'Forge your Golden Immortal lotus and climb Celestial Tribulation Peak to conquer the Celestial Thunder Lord.',
    requirementsSummary: ['Complete Trial of the Jade Clouds', 'Golden Immortal (Peak)'],
    prerequisiteQuestId: 'q_immortal_3',
    steps: [
      {
        id: 'q_immortal_4_s1',
        promptText: 'Attain Golden Immortal (Peak) on the Cultivation Path.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 57,
          label: 'Reach Golden Immortal (Peak)',
        },
        narration:
          'Violet arcs of heavenly lightning dance across black obsidian spires atop Tribulation Peak.',
        dialogue: [
          {
            speaker: 'emissary',
            speakerName: 'Celestial Emissary',
            text: 'The Celestial Thunder Lord guards the last pass of the Immortal Realm. None beneath Golden Immortal Peak have endured his lightning.',
          },
        ],
      },
      {
        id: 'q_immortal_4_s2',
        promptText: 'Defeat the Celestial Thunder Lord atop the storm peak.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_thunder_lord',
          count: 1,
          label: 'Defeat 1 Celestial Thunder Lord in Combat',
        },
        narration:
          'A towering sovereign armored in crackling gold descends through the storm clouds.',
        dialogue: [
          {
            speaker: 'player',
            text: 'Strike with all the thunder of the Nine Heavens-I shall not take one step back!',
          },
        ],
      },
    ],
    finaleNarration:
      'The storm clouds part to unveil a dazzling sea of drifting stars far above the Immortal plane.',
    finaleDialogue: [
      {
        speaker: 'emissary',
        speakerName: 'Celestial Emissary',
        text: 'Look upward-the Star Sea of the Divine Realm! Reach Quasi-Emperor Peak and complete your Divine Ascension.',
      },
    ],
    reward: {
      spiritStones: 62000,
      items: [
        { itemId: 'sg_alc_cauldron_2', qty: 1 },
        { itemId: 'pill_core_condensing', qty: 3 },
      ],
    },
  },

  {
    id: 'q_immortal_ascend',
    order: 12,
    worldRealm: 'immortal',
    actLabel: 'Immortal Realm',
    title: 'Ascension to the Divine Realm',
    synopsis:
      'Attain Immortal Emperor (Peak), elevate your Soul Path into Immortal Sense, fill your Immortal Dantian to 100%, and shatter the firmament into the Divine Realm!',
    requirementsSummary: ['Complete Crown of Celestial Thunder', 'Immortal Emperor (Peak)'],
    prerequisiteQuestId: 'q_immortal_4',
    isAscensionQuest: true,
    steps: [
      {
        id: 'q_immortal_asc_s1',
        promptText: 'Stand at the apex of the Immortal Realm.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 65,
          label: 'Reach Immortal Emperor (Peak)',
        },
        narration:
          'Golden Dao laws orbit your body like miniature planets as the Immortal Realm trembles under your sovereign presence.',
        dialogue: [
          {
            speaker: 'emissary',
            speakerName: 'Celestial Emissary',
            text: 'The Immortal plane can barely hold a Quasi-Emperor. Step to the pinnacle and prepare to shatter the firmament.',
          },
        ],
      },
      {
        id: 'q_immortal_asc_s2',
        promptText: 'Sharpen your Soul Path to perceive Divine laws.',
        objective: {
          type: 'reach_path_stage',
          path: 'soul',
          stageIndex: 40,
          label: 'Reach Immortal Sense (Peak) on the Soul Path',
        },
        narration:
          'Cosmic currents roar beyond the shattered sky; only a refined Immortal Soul can anchor your consciousness across the abyss.',
        dialogue: [
          {
            speaker: 'player',
            text: 'My Soul Sea burns steady as starlight. Neither void winds nor cosmic thunder can scatter my mind.',
          },
        ],
      },
      {
        id: 'q_immortal_asc_s3',
        promptText: 'Fill your Immortal Emperor Dantian to 100% and break into the Divine Realm.',
        objective: {
          type: 'fill_path_essence',
          path: 'cultivation',
          label: 'Fill Dantian Qi to 100% at Immortal Emperor (Peak)',
        },
        narration:
          'A rift of violet starlight tears open across the zenith of heaven as primordial energy rushes down to crown your nascent Godhead.',
        dialogue: [
          {
            speaker: 'player',
            text: 'Mortal and Immortal alike now lie beneath my feet. Divine Realm-here I come!',
          },
        ],
      },
    ],
    finaleNarration:
      'The celestial firmament shatters like glass. You step effortlessly into the luminous expanse of the Divine Realm as a newly crowned Demigod!',
    finaleDialogue: [
      {
        speaker: 'arbiter',
        speakerName: 'Eternal Dao Arbiter',
        text: 'An Immortal Emperor crosses the Star Gate. Prove your spark worthy of the Primordial Star Sea-and perhaps one day, my throne.',
      },
    ],
    reward: {
      spiritStones: 145000,
      items: [
        { itemId: 'pill_heavenly_dao', qty: 2 },
        { itemId: 'pill_nascent_dao', qty: 2 },
        { itemId: 'manual_phoenix_nirvana', qty: 1 },
        { itemId: 'manual_qi_star_sea', qty: 1 },
      ],
      ascendsToWorldRealm: 'divine',
    },
  },

  // ==============================================================
  // DIVINE REALM CHRONICLE (Act 3)
  // ==============================================================
  {
    id: 'q_divine_1',
    order: 13,
    worldRealm: 'divine',
    actLabel: 'Divine Realm',
    title: 'Igniting the True Godhead',
    synopsis:
      'Establish your foothold in the Abyssal Demon Ruins, ascend to True God (Late), and purge the Nine-Tailed Abyssal Warlord.',
    requirementsSummary: ['Ascend to Divine Realm', 'True God (Late)'],
    prerequisiteQuestId: 'q_immortal_ascend',
    steps: [
      {
        id: 'q_divine_1_s1',
        promptText: 'Forge your nascent divine spark into True God (Late).',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 68,
          label: 'Reach True God (Late)',
        },
        narration:
          'Violet nebulae drift above ruined divine monoliths where abyssal shadows prowl.',
        dialogue: [
          {
            speaker: 'arbiter',
            speakerName: 'Eternal Dao Arbiter',
            text: 'Demigods are mere guests in the Divine Realm. Kindle a True Godhead before challenging the warlords of the ruins.',
          },
        ],
      },
      {
        id: 'q_divine_1_s2',
        promptText: 'Cut down the warlord commanding the Abyssal Ruins.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_nine_tail_general',
          count: 2,
          label: 'Slay 2 Nine-Tailed Abyssal Warlords in Combat',
        },
        narration:
          'Nine burning tails ignite across the ruined plaza as the Abyssal Warlord roars a challenge.',
        dialogue: [
          {
            speaker: 'player',
            text: 'Your shadow legions cannot halt a True God. Fall!',
          },
        ],
      },
    ],
    finaleNarration:
      'The abyssal storm clears, yielding Divine Pills and an Astral Lantern forged from compressed starlight.',
    finaleDialogue: [
      {
        speaker: 'arbiter',
        speakerName: 'Eternal Dao Arbiter',
        text: 'Impressive. Now venture into the Primordial Star Sea and gather its cosmic treasures.',
      },
    ],
    reward: {
      spiritStones: 210000,
      items: [
        { itemId: 'sg_mine_lantern_2', qty: 1 },
        { itemId: 'pill_immortal_rejuvenation', qty: 6 },
      ],
    },
  },

  {
    id: 'q_divine_2',
    order: 14,
    worldRealm: 'divine',
    actLabel: 'Divine Realm',
    title: 'Harvest of the Star Sea',
    synopsis:
      'Collect raw Divine Astral Crystals and Dragon Marrow Vines from the Primordial Star Sea to craft divine relics.',
    requirementsSummary: ['Complete Igniting the True Godhead', 'Herb Gathering Lv 78 & Mining Lv 86'],
    prerequisiteQuestId: 'q_divine_1',
    steps: [
      {
        id: 'q_divine_2_s1',
        promptText: 'Offer Divine Astral Crystals from the Firmament Star Vein.',
        objective: {
          type: 'give_item',
          itemId: 'ore_astral_crystal',
          count: 8,
          label: 'Give 8 Divine Astral Crystals',
        },
        narration:
          'Crystallized fragments of ancient suns drift serenely across the radiant Star Sea.',
        dialogue: [
          {
            speaker: 'arbiter',
            speakerName: 'Eternal Dao Arbiter',
            text: 'True sovereigns master creation as well as battle. Mine eight Divine Astral Crystals and harvest Dragon Marrow Vines.',
          },
        ],
      },
      {
        id: 'q_divine_2_s2',
        promptText: 'Offer Dragon Marrow Vines from Coiled Star-Dragon Gorge.',
        objective: {
          type: 'give_item',
          itemId: 'herb_dragon_marrow_vine',
          count: 8,
          label: 'Give 8 Dragon Marrow Vines',
        },
        narration:
          'Golden vines crackle with primeval vitality as you weave them cleanly into your Spatial Ring.',
        dialogue: [
          {
            speaker: 'player',
            text: 'Crystal and marrow alike are gathered. My furnaces and cauldrons burn ready for the Sovereign trials.',
          },
        ],
      },
    ],
    finaleNarration:
      'The cosmic resonance blesses your crafting chambers with a Primordial Starfire Seed.',
    finaleDialogue: [
      {
        speaker: 'arbiter',
        speakerName: 'Eternal Dao Arbiter',
        text: 'Well done. Now face the Blood-Star Sovereign who has ruled the Star Sea for ten thousand eons.',
      },
    ],
    reward: {
      spiritStones: 350000,
      items: [
        { itemId: 'sg_alc_flame_2', qty: 1 },
        { itemId: 'pill_nascent_dao', qty: 2 },
      ],
    },
  },

  {
    id: 'q_divine_3',
    order: 15,
    worldRealm: 'divine',
    actLabel: 'Divine Realm',
    title: 'Sovereign of the Star Sea',
    synopsis:
      'Ascend to Ancestral God (Early), temper your Body Path, and topple the Ancient Blood-Star Sovereign.',
    requirementsSummary: ['Complete Harvest of the Star Sea', 'Ancestral God (Early)'],
    prerequisiteQuestId: 'q_divine_2',
    steps: [
      {
        id: 'q_divine_3_s1',
        promptText: 'Step into Ancestral Godhood.',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 74,
          label: 'Reach Ancestral God (Early)',
        },
        narration:
          'Constellations bow into formation as your Divine Domain unfolds across the Star Sea.',
        dialogue: [
          {
            speaker: 'player',
            text: 'My Sovereign Godhead stands complete. Now let us end the Blood-Star Sovereign’s reign.',
          },
        ],
      },
      {
        id: 'q_divine_3_s2',
        promptText: 'Vanquish the Ancient Blood-Star Sovereign.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_blood_sovereign',
          count: 1,
          label: 'Slay 1 Ancient Blood-Star Sovereign in Combat',
        },
        narration:
          'A collapsing scarlet star blooms behind the ancient tyrant as space fractures around your flying sword.',
        dialogue: [
          {
            speaker: 'arbiter',
            speakerName: 'Eternal Dao Arbiter',
            text: 'Strike through the scarlet eclipse-prove that your Dao outshines the old era!',
          },
        ],
      },
    ],
    finaleNarration:
      'The Blood-Star collapses into pure golden light, clearing the bridge toward the Throne of the Endless Dao.',
    finaleDialogue: [
      {
        speaker: 'arbiter',
        speakerName: 'Eternal Dao Arbiter',
        text: 'Only one step remains. Ascend to Dao Ancestor and meet me at the Throne of the Endless Dao.',
      },
    ],
    reward: {
      spiritStones: 680000,
      items: [
        { itemId: 'sg_med_manual_2', qty: 1 },
        { itemId: 'pill_heavenly_dao', qty: 3 },
      ],
    },
  },

  {
    id: 'q_divine_final',
    order: 16,
    worldRealm: 'divine',
    actLabel: 'Divine Realm',
    title: 'Throne of the Endless Dao',
    synopsis:
      'Reach the absolute pinnacle of existence-Creation God (Peak)-and defeat the Eternal Dao Arbiter to claim dominion over the Mortal, Immortal, and Divine Realms.',
    requirementsSummary: ['Complete Sovereign of the Star Sea', 'Creation God (Peak)'],
    prerequisiteQuestId: 'q_divine_3',
    steps: [
      {
        id: 'q_divine_final_s1',
        promptText: 'Transcend all realms to attain Creation God (Peak).',
        objective: {
          type: 'reach_path_stage',
          path: 'cultivation',
          stageIndex: 81,
          label: 'Reach Creation God (Peak) on the Cultivation Path',
        },
        narration:
          'Time stills across the three planes as every meridian, bone, and law within you merges into a single boundless origin.',
        dialogue: [
          {
            speaker: 'arbiter',
            speakerName: 'Eternal Dao Arbiter',
            text: 'Countless eras have passed since another stepped onto this threshold. Come-claim the final trial!',
          },
        ],
      },
      {
        id: 'q_divine_final_s2',
        promptText: 'Conquer the Eternal Dao Arbiter at the Throne of the Endless Dao.',
        objective: {
          type: 'kill_monster',
          monsterId: 'mob_tribulation_avatar',
          count: 1,
          label: 'Defeat the Eternal Dao Arbiter in Combat',
        },
        narration:
          'Infinite galaxies wheel beneath the jade throne as the Eternal Arbiter raises a staff of pure creation light.',
        dialogue: [
          {
            speaker: 'player',
            text: 'From Qi Condensation Layer I to the Throne of the Endless Dao-every breath led to this moment!',
          },
        ],
      },
    ],
    finaleNarration:
      'The Arbiter lowers the staff and bows deeply as the Ring of the Endless Dao manifests in your palm. Mortal, Immortal, and Divine Realms alike sing in harmony under your eternal reign.',
    finaleDialogue: [
      {
        speaker: 'arbiter',
        speakerName: 'Eternal Dao Arbiter',
        text: 'The Endless Dao is yours, Ancestor. May your chronicle endure beyond eternity.',
      },
      {
        speaker: 'player',
        text: 'The Dao has no end-only new horizons waiting to be forged.',
      },
    ],
    reward: {
      spiritStones: 2500000,
      items: [
        { itemId: 'ring_celestial_dao', qty: 1 },
        { itemId: 'head_immortal_halo', qty: 1 },
      ],
    },
  },
];

export function getQuest(id: string): QuestDef | undefined {
  return QUESTS.find((q) => q.id === id);
}
