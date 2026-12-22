import type { ItemDef, RecipeDef, WorldRealmId } from '../types/game';
import { SCRIPTURES, SOUL_ESSENCES, SOUL_KEYS, SOUL_REALMS } from './soulForging';

export const SOUL_SLOTS = { tool: 'Soul Vessel', head: 'Mind Anchor', chest: 'Astral Mantle' } as const;
export type SoulSlot = keyof typeof SOUL_SLOTS;
interface SoulGearTier {
  names: [string, string, string];
  level: number;
  dps: number;
  interval: number;
  flatDR: number;
  evade: number;
  window?: number;
  failureDR?: number;
  reflect?: number;
  allDR?: number;
  reagents: string[];
}
export const SOUL_GEAR: SoulGearTier[] = [
  { names: ['Spirit Bell', 'Clear-Heart Jade', 'Mist-Weave Cloak'], level: 10, dps: 12, interval: 2400, flatDR: 2, evade: 10, reagents: ['spirit_dust', 'clear_dew'] },
  { names: ['Soul Lantern', 'Lotus Pendant', 'Illusion Cloak'], level: 35, dps: 28, interval: 2200, flatDR: 4, evade: 18, window: 5, reagents: ['illusion_silk', 'flickering_wick'] },
  { names: ['Resonant Jade Flute', 'Nine-Heavens Amber', 'Star-Silk Shroud'], level: 55, dps: 55, interval: 2000, flatDR: 7, evade: 25, window: 8, reagents: ['star_silk', 'resonance_amber'] },
  { names: ['Netherworld Censer', 'Void-Calming Seal', 'Astral Veil'], level: 70, dps: 85, interval: 1900, flatDR: 10, evade: 32, failureDR: 10, reagents: ['void_fragments'] },
  { names: ['Dao Mirror', 'Primordial Heart-Stone', 'Celestial Nebula Mantle'], level: 85, dps: 130, interval: 1800, flatDR: 14, evade: 40, reflect: 15, reagents: ['nebula_essence'] },
  { names: ['Sovereign Soul-Scepter', 'Eternal Dao Anchor', 'Chaos-Weave Shroud'], level: 95, dps: 190, interval: 1600, flatDR: 18, evade: 50, allDR: 15, reagents: ['chaos_fiber'] },
];

export const SOUL_ITEMS: Record<string, ItemDef> = {};
export const SOUL_GEAR_RECIPES: RecipeDef[] = [];
export const SOUL_GEAR_BY_ID: Record<string, SoulGearTier> = {};

function material(id: string, name: string, worldRealm: WorldRealmId, description: string) {
  SOUL_ITEMS[id] = { id, name, worldRealm, description, category: 'material', rarity: worldRealm, icon: 'orb', sellValue: 12 };
}
material('demon_core', 'Demon Core', 'mortal', 'Defeat Heart Demons to strengthen all Soul Clones.');
SOUL_REALMS.forEach((realm, i) => {
  material(SOUL_KEYS[i], ['Broken Mirror Shard', 'Astral Vault Key', 'Dao-Heart Sigil'][i], realm,
    `Abyss L${11 * (i + 1)} boss key. Finding it permanently opens the corresponding secret realm.`);
  material(SOUL_ESSENCES[i], `${['Lesser', 'Greater', 'Pinnacle'][i]} Soul Essence`, realm, 'Bind a battle puppet in Puppetry.');
});
const reagents = {
  mortal: { spirit_dust: 'Spirit Dust', clear_dew: 'Clear-Dew Drops', flickering_wick: 'Flickering Wicks',
    illusion_silk: 'Illusion Silk', spirit_paper: 'Spirit Paper', mind_herbs: 'Mind-Clearing Herbs', astral_ink: 'Astral Ink', minor_fate: 'Minor Fate Shards' },
  immortal: { star_silk: 'Star-Silk Thread', resonance_amber: 'Resonance Amber', void_fragments: 'Void-Seal Fragments',
    immortal_paper: 'Immortal Spirit Paper', soul_dew: 'Soul-Nourishing Dew', spirit_crystals: 'Spirit Crystals' },
  divine: { nebula_essence: 'Nebula Essence', chaos_fiber: 'Chaos-Weave Fibers', divine_ink: 'Divine Astral Ink', celestial_fate: 'Celestial Fate Shards' },
};
for (const realm of SOUL_REALMS) {
  for (const [id, name] of Object.entries(reagents[realm])) {
    material(id, name, realm, 'A crafting reagent recovered by Soul Projection.');
  }
}
for (const scripture of SCRIPTURES) {
  const { id, name, tier, description } = scripture;
  const worldRealm = SOUL_REALMS[Math.floor((tier - 1) / 2)];
  SOUL_ITEMS[id] = { id, name, category: 'mind_scripture', worldRealm, rarity: worldRealm, icon: 'scroll',
    sellValue: 0, mindScripture: scripture, description };
}
SOUL_GEAR.forEach((gear, index) => {
  const tier = index + 1;
  const worldRealm = SOUL_REALMS[Math.floor(index / 2)];
  const blueprint = `soul_blueprint_${tier}`;
  material(blueprint, `T${tier} Soul Gear Blueprint`, worldRealm, 'Combine with Soul Projection reagents in Artifact Forging.');
  const mantle = [`+${gear.evade}% debuff evasion`, gear.window && `+${gear.window}% Deflect window`,
    gear.failureDR && `−${gear.failureDR}% failure damage`, gear.reflect && `+${gear.reflect}% Deflect reflect`,
    gear.allDR && `−${gear.allDR}% all Soul Damage`].filter(Boolean).join(', ');
  const descriptions = [`+${gear.dps} Soul DPS, ${gear.interval / 1000}s attack`, `−${gear.flatDR} Soul Damage`, mantle];
  (Object.keys(SOUL_SLOTS) as SoulSlot[]).forEach((slot, j) => {
    const id = `soul_${slot}_${tier}`;
    const name = gear.names[j];
    SOUL_GEAR_BY_ID[id] = gear;
    SOUL_ITEMS[id] = {
      id, name, category: 'skill_gear', rarity: worldRealm, worldRealm, sellValue: 100 * tier,
      requirements: { skill: 'soulCultivation', level: gear.level },
      skillGearSlot: slot, skillGearSkill: 'soulCultivation', icon: ['orb', 'jade', 'chest'][j],
      description: `T${tier} ${SOUL_SLOTS[slot]} • ${descriptions[j]}`,
    };
    SOUL_GEAR_RECIPES.push({
      id: `forge_${id}`, name, skill: 'forging', worldRealm, levelReq: gear.level, subCategory: 'Soul Gear',
      xp: gear.level * 8, baseIntervalMs: 4000 + tier * 500, outputItemId: id, outputQty: 1,
      inputs: [{ itemId: blueprint, qty: 1 }, { itemId: gear.reagents[0], qty: 3 },
        ...(gear.reagents[1] && slot !== 'tool' ? [{ itemId: gear.reagents[1], qty: 2 }] : [])],
    });
  });
});
