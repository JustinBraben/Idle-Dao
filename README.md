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
  - **Full-Width Top Utility Bar**: Quick access to *Spatial Ring* (`used/max`), *Sect Pavilion* (`Spirit Stones`), *Quests* (`done/16`), contextual Skill XP + circular Level ring (`Lv/99`), live running-task indicator, *Statistics*, *Settings*, and manual Save.
  - **4-Category Left Sidebar** with live mini XP bars under all 23 skills:
    - **Combat** (8 skills - clicking any opens the Combat page): *Vitality*, *Might*, *Fortitude*, *Qi Arts*, *Invocation*, *Arrays*, *Soul Arts*, and *Slaughter Path*.
    - **Cultivation** (3 independent pages): *Qi Cultivation*, *Body Refining*, and *Soul Forging*, each combining its own Cultivation Breakthrough Chamber, plane stage roadmap, Path Training techniques, and Skill Equipment tab.
    - **Passive** (tick alongside active skills and offline): *Spirit Farming* (12 Spirit Plots + Garden Overview) and *Beast Taming* (12 Sanctuary Lands + Sanctuary Overview).
    - **Non-Combat** (10 skills, each with its own Skill Equipment page): *Herb Gathering*, *Spirit Fishing*, *Spirit Cooking*, *Spirit Mining*, *Artifact Forging*, *Alchemy*, *Talisman Inscription*, *Array Master*, *Puppetry*, and *Divination*.
- **Melvor 2-Style Combat Page & 11-Slot Character Paperdoll**:
  - **Equipment Grid**: *Main Hand*, *Off-Hand*, *Head*, *Chest*, *Legs*, *Boots*, *Talisman Pouch*, *Array Plate*, plus a **3-Slot Utility Belt** (start with 1 unlocked; unlock slots 2 & 3 in the Sect Pavilion).
  - **Dynamic Combat XP Loops**: Equip Physical weapons (*Might*), Qi weapons (*Qi Arts*), Invocation brushes + consumable Invocation Slips (*Invocation*), or Soul weapons & Spirit Puppets (*Soul Arts*); switch to *Defensive* stance on any weapon to split XP with *Fortitude*; gain passive *Vitality* XP from any damage dealt; toggle *Combat Formation Auras* ON to drain Spirit Stones and train *Arrays*; and hunt *Slaughter Task* bounties to train *Slaughter Path*.
  - **Melvor 2-Style Combat Area Selection Modal**: 15 hunting grounds organized into **Combat Areas**, **Slaughter Realm**, **Forbidden Realms**, and **Secret Trials**, with conditional unlocks (Quest completion, Secret Realm Map drops, Array Master / Slaughter Path / Divination / Arrays skill levels, World Realm Ascension, and Monster kill gates), rich drop hover tooltips, and a 3-column *View all Stats & Drops* monster inspector.
- **Three World Realms & 3-Column Quest Chronicle**:
  - **Mortal Realm**, **Immortal Realm**, and **Divine Realm** with 16 sequential multi-step story quests, interactive `Give` hand-ins, and illustrated portrait dialogue.
- **Offline Progression & Playtest Tools**: Auto-saves to `localStorage` with automatic v1–v4 → v5 save migration, simulates both active and passive offline progress, supports Base64/JSON export/import, and includes a **Time Dilation Array** in *Settings*.

## Architecture

| Directory | Purpose |
| --- | --- |
| `src/types/game.ts` | Core TypeScript domain types for all 23 skills, 11 gear slots, World Realms, quests, passive grids, and v5 save state |
| `src/data/` | Declarative content & balance tables (`realms.ts`, `quests.ts`, `items.ts`, `skills.ts`, `recipes.ts`, `combat.ts`, `combatAuras.ts`, `divination.ts`, `passive.ts`, `skillGear.ts`, `shop.ts`) |
| `src/engine/` | Pure deterministic simulation (`xp.ts`, `modifiers.ts`, `passive.ts`, `quests.ts`, `state.ts`, `tick.ts`, `offline.ts`, `save.ts`) |
| `src/state/GameContext.tsx` | React state store, 100ms game loop, auto-save, and toast/offline modal orchestration |
| `src/components/` | Melvor 2 shell (`TopBar`, `Sidebar`), `CombatView`, `DaoPathView`, `ArtisanView`, `GatheringView`, `DivinationView`, `FarmingView`, `BeastTamingView`, `QuestsView`, `InventoryView`, `ShopView`, `StatisticsView`, and `SettingsView` |
| `src/styles/theme.css` | Inkstone, celadon jade, imperial gold, and cinnabar design tokens |
