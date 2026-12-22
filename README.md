# Idle Dao

A Xianxia cultivation idle RPG inspired by **Melvor Idle / Melvor Idle 2**, built with React, TypeScript, and Vite for clean iteration and balance tuning.

## Quick Start

```bash
npm install
npm run dev      # Start local dev server (http://127.0.0.1:5173)
npm test         # Run deterministic engine & data integrity tests
npm run build    # Type-check and build production bundle
```

## Core Features

- **Melvor Idle 2-Inspired Interface**:
  - **Window Scaling**: Narrow desktop windows scale the sidebar, panels, and controls together. Narrow touchscreens keep the mobile menu and stacked layouts.
  - **Cultivation Manuals**: The Qi Cultivation and Body Refining pickers show only how to obtain undiscovered manuals. Unlocked manuals show their tier, name, realm, and slot status. Hover or focus a manual to see its stats, requirements, and synergies.
  - **Full-Width Top Utility Bar**: Quick access to *Spatial Ring* (`used/max`), *Sect Pavilion* (`Spirit Stones`), *Quests* (`done/16`), contextual Skill XP + circular Level ring (`Lv/99`), live running-task indicator, *Statistics*, *Settings*, and manual Save.
  - **Item Notifications**: Each pickup shows its icon, quantity gained, and current Spatial Ring balance. Repeat gains update the count and refresh the timer in place. New notifications appear above existing ones.
  - **Spatial Ring Equipment**: Select gear to see its destination slot and what it would replace. Click the slot to equip it, or choose **View Item Stats** to compare bonuses. Press **Q** to preview other unlocked combat loadouts without changing the active one.
  - **Skill Equipment**: Open the shield on a skill page and select a slot to search, sort, and filter compatible gear. Clear **Hide Placeholders** to preview unowned items. Select an item to equip it or use **Unequip** to clear the slot.
  - **Selling Items**: Press and hold the sell button for one second, or focus it and hold Space or Enter. Release before the bar fills to cancel. Bulk sales skip locked items.
  - **4-Category Left Sidebar** with live mini XP bars under all 22 skills:
    - **Combat** (7 skills - clicking any opens the Combat page): *Vitality*, *Might*, *Fortitude*, *Qi Arts*, *Invocation*, *Formations*, and *Slaughter Path*.
    - **Cultivation**: *Qi Cultivation*, *Body Refining*, and *Soul Forging* have separate training methods, manuals and equipment.
    - **Soul Forging (Lv 1–99)**: Push 33 Inner Abyss layers or farm cleared encounters. Soul Lash hits vary by about 10% above or below the average. Damage numbers show the full hit, including overkill. Heart Demons charge a heavy attack after 2, 3 or 4 normal hits, each equally likely. Bosses choose a random skill at the start of each charge and can repeat the same skill. Deflect blocks charged attacks and counters for 1.2 times average Soul Lash damage (3.6 times against Dao-Heart Collapse), before reflection bonuses. Spend Demon Cores on up to three Soul Clones and dispatch them across 12 Projection realms, including three opened by Abyss bosses. Use the Meditation chamber to recover Soul Damage. Combine Abyss blueprints and Projection reagents in Artifact Forging. Use the shield on the right of Soul Forging to equip your Soul Vessel, Mind Anchor and Astral Mantle.
    - **Soul Forging Realms**: Hover over Early, Mid, Late or Peak on the realm roadmap to see the required Soul Forging level. Stages advance automatically without breakthrough rolls. To find your Soul Forging limit, multiply your Body Refining level by 1.12, round down, then add 10 (maximum Lv 99). Body Lv 1 allows Soul Lv 11. To pass Lv 50 or 80, also clear the Layer 11 or 22 boss respectively, complete a projection in the current realm and ascend to the next world. At the cap, XP pauses but loot continues. Soul Pills only consume as many as needed to reach the cap.
    - **Soul Projection**: Realm cards show the active clone count and each clone’s timer. Select a clone tile to start, switch or recall it without interrupting other clones. Recalling discards the current attempt, but not a failure cooldown. Switching from Soul Projection to the Inner Abyss automatically recalls all clones. Like **Recall All**, this keeps realm assignments for the next **Dispatch All**. Spend Demon Cores in **Clone Upgrades** to improve success chance and reduce failure damage for all clones. Each failed clone rolls Soul Damage independently, about 25% above or below its normal damage after reductions. **View Possible Rewards** lists guaranteed items and independent bonus rolls per successful clone. Locked secret realms show only their remaining unlock requirements until you can enter. Mind Scriptures unlock once.
    - **Meditation**: Both paths share Soul Damage. In the Inner Abyss, red numbers show the Soul Damage you take after damage reduction. Meditate early or take a Soul Injury at 100, locking other activities and slowing recovery by 30% until fully healed. Six Mind Scriptures improve recovery and path performance. The Sect Pavilion sells automatic recovery and resume, plus early meditation at 85%, 80% and 75%. Choose any unlocked threshold under **Auto-Meditation**. The newest tier is used until you choose one.
    - **Passive** (tick alongside active skills and offline): *Spirit Farming* (12 Spirit Plots + Garden Overview) and *Beast Taming* (12 Sanctuary Lands + Sanctuary Overview).
    - **Non-Combat** (10 skills, each with its own Skill Equipment page): *Herb Gathering*, *Spirit Fishing*, *Spirit Cooking*, *Spirit Mining*, *Artifact Forging*, *Alchemy*, *Talisman Inscription*, *Array Master*, *Puppetry*, and *Divination*.
- **Melvor 2-Style Combat Page & 11-Slot Character Paperdoll**:
  - **Equipment Grid**: *Main Hand*, *Off-Hand*, *Head*, *Chest*, *Legs*, *Boots*, *Talisman Pouch*, *Array Plate*, plus a **3-Slot Utility Belt** (start with 1 unlocked; unlock slots 2 & 3 in the Sect Pavilion).
  - **Dynamic Combat XP Loops**: Equip Physical weapons (*Might*), Qi weapons (*Qi Arts*), Invocation brushes + consumable Invocation Slips (*Invocation*), or Soul weapons & Spirit Puppets (*Soul Arts*); switch to *Defensive* stance on any weapon to split XP with *Fortitude*; gain passive *Vitality* XP from any damage dealt; toggle *Combat Formation Auras* ON to drain Spirit Stones and train *Arrays*; and hunt *Slaughter Task* bounties to train *Slaughter Path*.
  - **Melvor 2-Style Combat Area Selection Modal**: 15 hunting grounds organized into **Combat Areas**, **Slaughter Realm**, **Forbidden Realms**, and **Secret Trials**, with conditional unlocks (Quest completion, Secret Realm Map drops, Array Master / Slaughter Path / Divination / Arrays skill levels, World Realm Ascension, and Monster kill gates), rich drop hover tooltips, and a 3-column *View all Stats & Drops* monster inspector.
- **Three World Realms & 3-Column Quest Chronicle**:
  - **Mortal Realm**, **Immortal Realm**, and **Divine Realm** with 16 sequential multi-step story quests, interactive `Give` hand-ins, and illustrated portrait dialogue.
- **Offline Progression & Playtest Tools**: Auto-saves to `localStorage` with automatic v1–v4 → v5 save migration, simulates both active and passive offline progress, supports Base64/JSON export/import, and includes a **Time Dilation Array** in *Settings*.
  - **Admin Testing Console**: Enable Admin Mode in *Settings* to set Soul Damage, test meditation thresholds or injury, and fully heal. Grant all Mind Scriptures, Soul Gear, or materials and keys in batches, or use the *Soul Forging* item filter for individual grants. Hover over any item in *Browse & Spawn Items* to see its details. Admin changes save immediately.

## Architecture

| Directory | Purpose |
| --- | --- |
| `src/types/game.ts` | Core TypeScript domain types for all 22 skills, 11 gear slots, World Realms, quests, passive grids, and v5 save state |
| `src/data/` | Declarative content & balance tables (`realms.ts`, `quests.ts`, `items.ts`, `skills.ts`, `recipes.ts`, `combat.ts`, `combatAuras.ts`, `divination.ts`, `passive.ts`, `skillGear.ts`, `shop.ts`) |
| `src/engine/` | Pure deterministic simulation (`xp.ts`, `modifiers.ts`, `passive.ts`, `quests.ts`, `state.ts`, `tick.ts`, `offline.ts`, `save.ts`) |
| `src/data/masteryGuild.ts` | Live mastery scores and cached bonuses per skill and rank. Only the mastery panel builds and sorts detailed task lists. |
| `src/state/GameContext.tsx` | React state store, shared combat stats, 100ms game loop, auto-save, and toast/offline modal orchestration |
| `src/components/` | Melvor 2 shell (`TopBar`, `Sidebar`), `CombatView`, `DaoPathView`, `ArtisanView`, `GatheringView`, `DivinationView`, `FarmingView`, `BeastTamingView`, `QuestsView`, `InventoryView`, `ShopView`, `StatisticsView`, and `SettingsView` |
| `src/styles/theme.css` | Inkstone, celadon jade, imperial gold, and cinnabar design tokens |
