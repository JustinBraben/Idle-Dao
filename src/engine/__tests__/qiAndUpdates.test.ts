import { describe, expect, it } from 'vitest';
import { getMasteryGuildSummary } from '../../data/masteryGuild';
import { QI_MANUAL_IDS, STARTER_QI_MANUAL_ID } from '../../data/qiCultivation';
import { SHOP_UPGRADES } from '../../data/shop';
import { soulSubPathXpForLevel } from '../../data/soulForging';
import { adminCompleteQuests, adminSetSkillLevel, adminSpawnItem } from '../admin';
import { getCompanionCombatScaling, getPlayerCombatStats } from '../modifiers';
import { simulateOfflineProgress } from '../offline';
import {
  buyShopUpgrade,
  createInitialState,
  equipItem,
  equipQiManual,
  startCombatWithMonster,
  startPathTraining,
} from '../state';
import { tickGameState } from '../tick';

describe('Qi Manuals, Soul Companion Scaling, Unlimited Offline & Mastery Polish', () => {
  it('scales both Battle Companion and Combat Puppet combat level & stats from Soul Forging level', () => {
    let base = createInitialState();
    base = adminSpawnItem(base, 'puppet_iron_scout', 1);
    base = equipItem(base, 'puppet_iron_scout').state;

    const lv1Scale = getCompanionCombatScaling(base);
    expect(lv1Scale.level).toBe(1);
    expect(lv1Scale.bonusPct).toBe(0);
    const lv1Stats = getPlayerCombatStats(base);
    expect(lv1Stats.companionLevel).toBe(1);
    expect(lv1Stats.puppetBonusDamage).toBe(6);

    // Raise Soul Forging total level to 45 (15 + 15 + 15)
    const highSoul = {
      ...base,
      worldRealm: 'immortal' as const,
      soulForging: {
        ...base.soulForging,
        innerAbyss: { ...base.soulForging.innerAbyss, xp: soulSubPathXpForLevel(15) },
        spiritCharting: { ...base.soulForging.spiritCharting, xp: soulSubPathXpForLevel(15) },
        willTempering: { ...base.soulForging.willTempering, xp: soulSubPathXpForLevel(15) },
      },
    };
    const highStats = getPlayerCombatStats(highSoul);
    expect(highStats.companionLevel).toBe(45);
    expect(highStats.companionPowerBonusPct).toBe(88);
    expect(highStats.puppetBonusDamage).toBeGreaterThan(lv1Stats.puppetBonusDamage);

    // Also scales Tamed Beast Battle Companions
    let beastState = adminSpawnItem(highSoul, 'comp_beast_spirit_fox', 1);
    beastState = equipItem(beastState, 'comp_beast_spirit_fox').state;
    const beastStats = getPlayerCombatStats(beastState);
    expect(beastStats.companionLevel).toBe(45);
    expect(beastStats.puppetBonusDamage).toBe(Math.round(8 * 1.88));
  });

  it('removes offline progression upgrades and simulates 48+ hours offline without any cap', () => {
    expect(SHOP_UPGRADES.some((u) => u.id === 'shop_retreat_seal')).toBe(false);

    let s = createInitialState();
    s = startPathTraining(s, 'med_azure_cloud');
    const sim = simulateOfflineProgress(s, 48 * 3600, () => 0.5);
    expect(sim.summary).not.toBeNull();
    expect(sim.summary!.simulatedSeconds).toBeCloseTo(48 * 3600, 0);
    expect(sim.summary!.qiGained).toBeGreaterThan(0);
  });

  it('reworks Qi Cultivation with slottable one-time Qi Manuals (starter, shop, drops, 0 Ring slots)', () => {
    let s = createInitialState();
    expect(QI_MANUAL_IDS.length).toBe(8);
    expect(s.unlockedQiManuals).toContain(STARTER_QI_MANUAL_ID);
    expect(s.equippedQiManualId).toBe(STARTER_QI_MANUAL_ID);
    expect(s.inventory[STARTER_QI_MANUAL_ID]).toBeUndefined();

    // Cannot equip undiscovered manual
    expect(equipQiManual(s, 'manual_qi_five_elements').error).toBeDefined();

    // Unlock via Sect Pavilion shop (0 Spatial Ring slots)
    s = adminSetSkillLevel(s, 'qiCultivation', 15);
    s = {
      ...s,
      spiritStones: 5000,
      paths: { ...s.paths, cultivation: { ...s.paths.cultivation, stageIndex: 14 } },
    };
    const bought = buyShopUpgrade(s, 'shop_manual_qi_five_elements', 1);
    expect(bought.error).toBeUndefined();
    expect(bought.state.unlockedQiManuals).toContain('manual_qi_five_elements');
    expect(bought.state.inventory['manual_qi_five_elements']).toBeUndefined();

    // Duplicate shop purchase blocked
    expect(buyShopUpgrade(bought.state, 'shop_manual_qi_five_elements', 1).error).toBeDefined();

    // Equip manual and verify active training switches cleanly
    let active = startPathTraining(bought.state, 'med_azure_cloud');
    expect(active.activeAction.type).toBe('qiCultivation');
    const swapped = equipQiManual(active, 'manual_qi_five_elements');
    expect(swapped.error).toBeUndefined();
    expect(swapped.state.equippedQiManualId).toBe('manual_qi_five_elements');
    expect(
      swapped.state.activeAction.type === 'qiCultivation' &&
        swapped.state.activeAction.actionId === 'med_five_elements'
    ).toBe(true);

    // Combat drop unlocks Qi Manual directly into unlockedQiManuals (0 Ring slots)
    let c = adminCompleteQuests(createInitialState(), 'mortal');
    c = adminSetSkillLevel(c, 'might', 60);
    c = adminSetSkillLevel(c, 'vitality', 60);
    c = { ...c, currentHp: 5000 };
    c = startCombatWithMonster(c, 'mob_azure_crane');
    expect(c.activeAction.type).toBe('combat');
    // Tick with rng = 0.01 to guarantee hit & drop
    for (let i = 0; i < 60 && !c.unlockedQiManuals.includes('manual_qi_five_elements'); i++) {
      c = tickGameState(c, 500, () => 0.01).state;
    }
    expect(c.unlockedQiManuals).toContain('manual_qi_five_elements');
    expect(c.inventory['manual_qi_five_elements']).toBeUndefined();
  });

  it('uses Mastery instead of Mastery Guild for skill mastery titles', () => {
    const s = createInitialState();
    const sum = getMasteryGuildSummary(s, 'qiCultivation');
    expect(sum.guildTitle).toBe('Qi Cultivation Mastery');
    expect(sum.guildTitle).not.toContain('Guild');
  });
});
