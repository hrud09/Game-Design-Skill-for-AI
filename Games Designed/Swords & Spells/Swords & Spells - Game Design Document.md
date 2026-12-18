# Swords & Spells — Game Design Document (Working Draft)

> **Status:** Living Document (v0.4 — Forge Drain, Tactical Sword Traits, Boss Counter-Play, Juice & Graded Monster Traits)  
> **Genre:** 2D Card-Forging & Dungeon Raid RPG  
> **Platform / Tech:** HTML5 & JavaScript (Prototype), 2D Sprite-Based UI  

---

## 1. High-Level Concept

**Swords & Spells** is a 2D card-forging and dungeon-raiding game built around a tight **Forge → Raid → Earn Gold → Buy Spells & Books → Forge Stronger Swords** core loop:
- **Forge:** Combine any **Swords**, **Books (Mantras)**, and **Spells** — scaled by **Player XP Level** — to forge brand-new, stronger Swords.
- **Raid:** Equip a **Deck of 6 different Swords** and raid virtual **Maps**, each composed of **5 escalating Dungeons** filled with multi-grade **Monsters**, **Mini-Bosses**, and a **Map Final Boss**.
- **Economy & Progression:** Clearing dungeons awards **Gold Coins**, **XP**, **Temporary Deck Buffs** between dungeons, and **new Sword drops** (exclusive to defeating dungeon bosses). Gold is spent in the **Shop** to buy new **Spells** and **Books (Mantras)** for forging.

**Core Design Rule — Universal Combinability:**  
Any combination of 2+ forging inputs (Swords, Books/Mantras, Spells) — scaled by the player's XP Level — will always produce a **brand-new Sword**. There are no "invalid recipe" dead ends.

---

## 2. Core Mechanics (Forging System)

### 2.1 Forging Inputs
Every forge action takes a combination of the following card/progression elements:

| Element | Role in Forging | Acquisition | Premium / Value Tier |
| :--- | :--- | :--- | :--- |
| **Spells** | Arcane catalyst infused into the blade | Purchased in **Shop** with Gold Coins | **1st (Most Premium)** |
| **Books (Mantras)** | Inscribed doctrines/enchantments that shape the blade | Purchased in **Shop** with Gold Coins | **2nd (High Value)** |
| **Swords** | Physical weapon cards (can be combined with other swords, books, and spells) | **Only dropped by clearing Dungeons (killing the Dungeon Boss)** + Starter Deck | **Base Material** |
| **Player XP Level** | Progression modifier that scales the forged result | Earned from forging and clearing dungeons | **Player Progression** |

### 2.2 Economy Drains & Forging Rules (Adams & Dormans)
- **True Converter + Drain:** Forging **consumes** the input **Book (Mantra)**, **Spell**, and optional **2nd Sword**, plus a **Gold Fee** (`15g` base + `10g` per Book/Sword 2 + `15g` per Spell). Sword 1 is retained as the base vessel so players never soft-lock.
- **Tactical Sword Traits (Intransitive Balance):** Infused Spells and Books grant combat roles to the 6-Sword Deck:
  - **🔥 Flame (`Burn`):** Applies Burn DoT (45% ATK over 3s) — ideal for high-HP bosses.
  - **❄️ Frost (`Frost`):** Pushes back a monster/boss attack telegraph bar by 35% — interrupts Boss Special Attacks.
  - **⚡ Storm (`Chain`):** Chains 55% DMG to up to 2 extra monsters — clears Dungeon 3–4 hordes.
  - **🛡️ Aether / Runic (`Ward`):** Grants +12 Hero Shield (absorbs incoming boss damage) and heals +4 HP.
  - **💀 Void / Shadow (`Slayer`):** Deals +45% bonus damage to Mini-Bosses and Map Bosses.

### 2.3 Core Gameplay Loop
1. **Build 6-Sword Raid Deck:** Select up to **6 different Swords** from your Arsenal for dungeon combat.
2. **Raid a Map (5 Dungeons):** Fight through waves of graded Monsters, Mini-Bosses, timed reinforcements, and the Map Final Boss.
3. **Inter-Dungeon Temporary Buffs:** After clearing each dungeon in a map, choose **1 of 3 Temporary Buffs** to empower your 6-sword deck for the rest of the current map.
4. **Collect Rewards:** Earn **Gold Coins** and **XP** from every dungeon, plus a **new Sword drop** upon defeating each dungeon's boss.
5. **Shop & Forge:** Spend Gold Coins in the **Shop** to purchase new **Spells** and **Books (Mantras)**, then fuse them with your Swords at the **Forge** to push into higher Maps.

---

## 3. Monster System

- **Roster:** Powered by 179 extracted monster sprites (`Resources/sprites/monsters/`).
- **Grades & Levels:** Monsters are organized into **Grades** (Grade I Common, Grade II Uncommon, Grade III Rare, Grade IV Elite, Boss) and **Levels** (Lv. 1, Lv. 2, Lv. 3+).
- **Scaling:** Early dungeons feature 2–3 monster grades. As Map Level and Dungeon index increase, monster **Level**, **Grade**, **number of grades**, **HP**, **attack damage**, and **attack speed** scale **exponentially**.
- **Monster Traits by Grade (Grade 2+ Intransitive Counters):**
  - **🛡️ Armored:** Reduces non-crit, non-burn direct hits by 30% *(countered by 🔥 Burn DoT & Crits)*.
  - **⚡ Fast:** Attacks 25% faster *(countered by ❄️ Frost slow/interrupt)*.
  - **💚 Regen:** Restores 4% Max HP every 2 seconds *(countered by 🔥 Burn & focused burst)*.
  - **🐝 Swarm:** 20% lower HP, awards bonus Gold on kill *(countered by ⚡ Chain Lightning)*.

---

## 4. Map & Dungeon Progression

Each **Map** consists of **5 sequential Dungeons**. Clearing Dungeon 5's Final Boss completes the Map and unlocks the next Map (Map 2, Map 3, ...) with exponential difficulty and reward scaling.

### Map 1 — Exact Dungeon & Wave Breakdown

| Dungeon | Wave Structure | Boss / Special Mechanics |
| :--- | :--- | :--- |
| **Dungeon 1** | **Wave 1:** 5 × Lv.1 Monsters<br>**Wave 2:** 1 × Mini-Boss | Mini-Boss has **2× HP** of a Lv.1 Monster (passive, does not counter-attack). |
| **Dungeon 2** | **Wave 1:** 2 × Lv.2 Monsters + 3 × Lv.1 Monsters<br>**Wave 2:** 1 × Mini-Boss | Mini-Boss **attacks back** with physical attacks (no weapons). |
| **Dungeon 3** | **Wave 1:** 5 × Lv.2 Monsters<br>**Wave 2:** 10 × Lv.1 Monsters<br>**Wave 3:** 1 × Mini-Boss | Mini-Boss attacks back with **1.5× attack speed** and **1.5× damage** vs. Dungeon 2 (scales exponentially in later maps). |
| **Dungeon 4** | **Wave 1:** 10 × Lv.2 Monsters<br>**Wave 2:** 1 × Mini-Boss + Reinforcements | Mini-Boss has higher HP, higher damage, higher attack rate, and a **brand-new Special Attack** unlocked. Followed by **Lv.1 & Lv.2 reinforcements spawning from behind** (Lv.1 count is **2×** Lv.2 count). |
| **Dungeon 5 (Map Boss)** | **Wave 1:** Mixture of Lv.2 (majority, boosted HP) + Lv.1 + a few Lv.3 Monsters of the same kind<br>**Wave 2:** 2 × Mini-Bosses<br>**Wave 3:** Timed Spawns (Lv.1 & Lv.2)<br>**Wave 4:** Map Final Boss | **2 Mini-Bosses** have higher HP, higher damage, and lower cooldown.<br>**Timed Spawns** arrive with a random delay between two fixed intervals.<br>**Map Final Boss** is a massive monster that attacks **slowly** with **very high damage**. Defeating it completes the Map and unlocks **Map 2**. |

---

## 5. Temporary Inter-Dungeon Buffs

Between every dungeon within a Map, the player chooses 1 of 3 temporary buffs applied to their 6-Sword Deck until the Map ends:
- **Sharpened Edge:** +25% Sword ATK for this map
- **Quickstep:** -18% Sword Cooldown for this map
- **Arcane Resonance:** +20% Critical Hit Chance (2× damage)
- **Cleave Aura:** Swords deal 35% splash damage to an adjacent monster
- **Vitality Surge:** Restore 45% HP and gain +30 Max HP for this map
- **Executioner:** +35% damage against Mini-Bosses and Map Bosses

---

## 6. Elemental Tetrad Snapshot (Jesse Schell)

- **Mechanics:** 2D card forging + 6-sword real-time/cooldown dungeon raiding + roguelite inter-dungeon buffs + gold-to-spell/book shop economy.
- **Aesthetics:** 2D fantasy weapon/tome/scroll/monster art framed in the shared Dark Industrial UI sprite kit (`Common UI Assets`).
- **Technology:** Browser-based HTML5/JavaScript prototype using sprite sheets from `Resources/sprites/` and shared UI sprites from `Common UI Assets/ui/`.
- **Story / Theme:** *TBD — to be defined in future iterations.*
