(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    const SLOTS = {
        weapon: { id: 'weapon', name: 'Оружие', icon: '⚔' },
        armor: { id: 'armor', name: 'Броня', icon: '🛡' },
        amulet: { id: 'amulet', name: 'Амулет', icon: '✦' },
        cloak: { id: 'cloak', name: 'Плащ', icon: '◈' },
        ring: { id: 'ring', name: 'Кольцо', icon: '💍' },
        boots: { id: 'boots', name: 'Сапоги', icon: '🥾' },
    };

    const SLOT_IDS = Object.keys(SLOTS);

    const RARITIES = {
        common: { id: 'common', name: 'Обычное', short: 'Обыч.', color: '#94a3b8', weightScore: 10 },
        rare: { id: 'rare', name: 'Редкое', short: 'Редк.', color: '#3b82f6', weightScore: 35 },
        epic: { id: 'epic', name: 'Эпическое', short: 'Эпич.', color: '#a855f7', weightScore: 65 },
        legendary: { id: 'legendary', name: 'Легендарное', short: 'Лег.', color: '#f59e0b', weightScore: 100 },
    };

    const STAT_RANGES = {
        weapon: {
            common: { attack: [1, 2], skillDamagePct: [4, 6], armorPenPct: [3, 4] },
            rare: { attack: [2, 3], skillDamagePct: [7, 9], armorPenPct: [5, 7] },
            epic: { attack: [3, 4], skillDamagePct: [10, 13], armorPenPct: [8, 9] },
            legendary: { attack: [4, 5], skillDamagePct: [14, 16], armorPenPct: [10, 12] },
        },
        armor: {
            common: { maxHp: [10, 15], defense: [1, 1], healShieldPct: [4, 6] },
            rare: { maxHp: [18, 25], defense: [2, 2], healShieldPct: [7, 10] },
            epic: { maxHp: [28, 36], defense: [3, 4], healShieldPct: [11, 14] },
            legendary: { maxHp: [38, 46], defense: [4, 5], healShieldPct: [15, 18] },
        },
        amulet: {
            common: { skillDamagePct: [5, 8], critPct: [2, 3], vision: [8, 13] },
            rare: { skillDamagePct: [9, 13], critPct: [4, 5], vision: [15, 22] },
            epic: { skillDamagePct: [14, 17], critPct: [6, 7], vision: [24, 30] },
            legendary: { skillDamagePct: [18, 22], critPct: [8, 9], vision: [32, 38] },
        },
        cloak: {
            common: { zoneResistPct: [5, 8], dotResistPct: [8, 12], speed: [2, 3] },
            rare: { zoneResistPct: [9, 13], dotResistPct: [13, 18], speed: [4, 5] },
            epic: { zoneResistPct: [14, 18], dotResistPct: [19, 24], speed: [6, 8] },
            legendary: { zoneResistPct: [19, 24], dotResistPct: [25, 30], speed: [9, 10] },
        },
        ring: {
            common: { cdrPct: [4, 6], lifestealPct: [2, 3] },
            rare: { cdrPct: [7, 10], lifestealPct: [4, 5] },
            epic: { cdrPct: [11, 14], lifestealPct: [5, 6] },
            legendary: { cdrPct: [15, 18], lifestealPct: [7, 8] },
        },
        boots: {
            common: { attackSpeedPct: [3, 5], ccResistPct: [8, 12] },
            rare: { attackSpeedPct: [6, 8], ccResistPct: [14, 19] },
            epic: { attackSpeedPct: [9, 11], ccResistPct: [20, 25] },
            legendary: { attackSpeedPct: [12, 14], ccResistPct: [26, 32] },
        },
    };

    const ITEM_NAMES = {
        weapon: {
            common: ['Охотничий нож', 'Железный клинок', 'Короткое копьё'],
            rare: ['Стальная сабля', 'Острый секач', 'Боевой топор'],
            epic: ['Клинок шторма', 'Клык виверны', 'Рунный меч'],
            legendary: ['Рассекатель зари', 'Гнев титана', 'Вечное лезвие'],
        },
        armor: {
            common: ['Кожаный жилет', 'Стёганый доспех', 'Кольчуга путника'],
            rare: ['Латы стража', 'Панцирь зверя', 'Укреплённый нагрудник'],
            epic: ['Броня голема', 'Чешуя глубин', 'Панцирь древнего'],
            legendary: ['Эгида несокрушимых', 'Доспех бастиона', 'Сердце горы'],
        },
        amulet: {
            common: ['Костяной оберег', 'Медный кулон', 'Камень тропы'],
            rare: ['Глаз сокола', 'Янтарный талисман', 'Знак охотника'],
            epic: ['Око бездны', 'Амулет энта', 'Сфера предвидения'],
            legendary: ['Корона звёзд', 'Сердце океана', 'Реликвия провидца'],
        },
        cloak: {
            common: ['Дорожный плащ', 'Шкура волка', 'Лёгкая накидка'],
            rare: ['Плащ ветра', 'Накидка разведчика', 'Покров тумана'],
            epic: ['Крылья грифона', 'Мантия тени', 'Покров бури'],
            legendary: ['Шлейф горизонта', 'Покров вечности', 'Крылья буревестника'],
        },
        ring: {
            common: ['Медное кольцо', 'Костяной перстень', 'Кольцо странника'],
            rare: ['Рубиновое кольцо', 'Перстень клинка', 'Кольцо прилива'],
            epic: ['Перстень вампира', 'Кольцо бури', 'Печать химеры'],
            legendary: ['Кольцо вечности', 'Перстень архимага', 'Печать феникса'],
        },
        boots: {
            common: ['Кожаные сапоги', 'Походные ботинки', 'Сапоги следопыта'],
            rare: ['Сапоги ветра', 'Поножи стража', 'Сапоги охотника'],
            epic: ['Поступь рыси', 'Ботинки миража', 'Сапоги шторма'],
            legendary: ['Сапоги гермеса', 'Поступь титана', 'Крылатые поножи'],
        },
    };

    const TIER_RARITY_TABLES = {
        1: [
            { rarity: 'common', chance: 0.7 },
            { rarity: 'rare', chance: 0.26 },
            { rarity: 'epic', chance: 0.04 },
        ],
        2: [
            { rarity: 'common', chance: 0.18 },
            { rarity: 'rare', chance: 0.56 },
            { rarity: 'epic', chance: 0.24 },
            { rarity: 'legendary', chance: 0.02 },
        ],
        3: [
            { rarity: 'rare', chance: 0.22 },
            { rarity: 'epic', chance: 0.66 },
            { rarity: 'legendary', chance: 0.12 },
        ],
    };

    let nextItemId = 1;

    function rollRarityForTier(tier) {
        const table = TIER_RARITY_TABLES[tier] || TIER_RARITY_TABLES[1];
        const r = Math.random();
        let acc = 0;
        for (let i = 0; i < table.length; i++) {
            acc += table[i].chance;
            if (r <= acc) return table[i].rarity;
        }
        return table[table.length - 1].rarity;
    }

    function computeItemScore(item) {
        const rar = RARITIES[item.rarity] || RARITIES.common;
        const b = item.bonuses;
        let statScore = 0;
        if (b.attack) statScore += b.attack * 3.4;
        if (b.maxHp) statScore += b.maxHp * 0.65;
        if (b.defense) statScore += b.defense * 4.8;
        if (b.critChance) statScore += b.critChance * 210;
        if (b.visionRadius) statScore += b.visionRadius * 0.55;
        if (b.moveSpeed) statScore += b.moveSpeed * 1.9;
        if (b.zoneResist) statScore += b.zoneResist * 120;
        if (b.skillDamage) statScore += b.skillDamage * 170;
        if (b.armorPen) statScore += b.armorPen * 160;
        if (b.healShield) statScore += b.healShield * 135;
        if (b.dotResist) statScore += b.dotResist * 95;
        if (b.cdr) statScore += b.cdr * 185;
        if (b.lifesteal) statScore += b.lifesteal * 260;
        if (b.attackSpeed) statScore += b.attackSpeed * 175;
        if (b.ccResist) statScore += b.ccResist * 95;
        return Math.round(rar.weightScore + statScore);
    }

    function formatItemBonuses(item) {
        const b = item.bonuses;
        const parts = [];
        if (b.attack) parts.push(`+${b.attack} Атк`);
        if (b.skillDamage) parts.push(`+${Math.round(b.skillDamage * 100)}% Навыки`);
        if (b.armorPen) parts.push(`+${Math.round(b.armorPen * 100)}% Проб.`);
        if (b.maxHp) parts.push(`+${b.maxHp} HP`);
        if (b.defense) parts.push(`+${b.defense} Защ`);
        if (b.healShield) parts.push(`+${Math.round(b.healShield * 100)}% Хил/Щит`);
        if (b.critChance) parts.push(`+${Math.round(b.critChance * 100)}% Крит`);
        if (b.visionRadius) parts.push(`+${b.visionRadius} Обзор`);
        if (b.moveSpeed) parts.push(`+${b.moveSpeed} Скор`);
        if (b.zoneResist) parts.push(`-${Math.round(b.zoneResist * 100)}% Зона`);
        if (b.dotResist) parts.push(`-${Math.round(b.dotResist * 100)}% Яд/Кров`);
        if (b.cdr) parts.push(`-${Math.round(b.cdr * 100)}% КД`);
        if (b.lifesteal) parts.push(`+${Math.round(b.lifesteal * 100)}% Вамп.`);
        if (b.attackSpeed) parts.push(`+${Math.round(b.attackSpeed * 100)}% Скор.ат.`);
        if (b.ccResist) parts.push(`-${Math.round(b.ccResist * 100)}% Контр.`);
        return parts.join(' · ');
    }

    function generateItem(slotId, rarityId) {
        const { Utils } = ArenaSim;
        const slot = SLOTS[slotId] ? slotId : Utils.pick(SLOT_IDS);
        const rarity = RARITIES[rarityId] ? rarityId : 'common';
        const range = STAT_RANGES[slot][rarity];
        const bonuses = {};

        if (range.attack) bonuses.attack = Utils.randInt(range.attack[0], range.attack[1]);
        if (range.maxHp) bonuses.maxHp = Utils.randInt(range.maxHp[0], range.maxHp[1]);
        if (range.defense) bonuses.defense = Utils.randInt(range.defense[0], range.defense[1]);
        if (range.critPct) bonuses.critChance = Utils.randInt(range.critPct[0], range.critPct[1]) / 100;
        if (range.vision) bonuses.visionRadius = Utils.randInt(range.vision[0], range.vision[1]);
        if (range.speed) bonuses.moveSpeed = Utils.randInt(range.speed[0], range.speed[1]);
        if (range.zoneResistPct) bonuses.zoneResist = Utils.randInt(range.zoneResistPct[0], range.zoneResistPct[1]) / 100;
        if (range.skillDamagePct) bonuses.skillDamage = Utils.randInt(range.skillDamagePct[0], range.skillDamagePct[1]) / 100;
        if (range.armorPenPct) bonuses.armorPen = Utils.randInt(range.armorPenPct[0], range.armorPenPct[1]) / 100;
        if (range.healShieldPct) bonuses.healShield = Utils.randInt(range.healShieldPct[0], range.healShieldPct[1]) / 100;
        if (range.dotResistPct) bonuses.dotResist = Utils.randInt(range.dotResistPct[0], range.dotResistPct[1]) / 100;
        if (range.cdrPct) bonuses.cdr = Utils.randInt(range.cdrPct[0], range.cdrPct[1]) / 100;
        if (range.lifestealPct) bonuses.lifesteal = Utils.randInt(range.lifestealPct[0], range.lifestealPct[1]) / 100;
        if (range.attackSpeedPct) bonuses.attackSpeed = Utils.randInt(range.attackSpeedPct[0], range.attackSpeedPct[1]) / 100;
        if (range.ccResistPct) bonuses.ccResist = Utils.randInt(range.ccResistPct[0], range.ccResistPct[1]) / 100;

        const name = Utils.pick(ITEM_NAMES[slot][rarity]);
        const item = {
            id: nextItemId++,
            slot,
            slotName: SLOTS[slot].name,
            slotIcon: SLOTS[slot].icon,
            rarity,
            rarityName: RARITIES[rarity].name,
            rarityShort: RARITIES[rarity].short,
            color: RARITIES[rarity].color,
            name,
            bonuses,
            score: 0,
            summary: '',
        };
        item.score = computeItemScore(item);
        item.summary = formatItemBonuses(item);
        return item;
    }

    function upgradeRarityOnce(rarityId) {
        if (rarityId === 'common') return 'rare';
        if (rarityId === 'rare') return 'epic';
        if (rarityId === 'epic') return 'legendary';
        return 'legendary';
    }

    function rollMonsterLoot(monsterDef, killer) {
        const { Utils } = ArenaSim;
        const thLv = killer && killer.getSkillLevel ? killer.getSkillLevel('treasure_hunter') : 0;
        const dropBonus = thLv > 0 ? 0.15 + 0.05 * (thLv - 1) : 0;
        const raiderBonus = killer && killer.getSubclassId && killer.getSubclassId() === 'raider' ? 0.14 : 0;
        const effectiveDropChance = Math.min(1, monsterDef.dropChance + dropBonus + raiderBonus);
        if (Math.random() > effectiveDropChance) return null;
        const usePreferred = monsterDef.preferredSlots && monsterDef.preferredSlots.length > 0 && Math.random() < 0.72;
        const slot = usePreferred ? Utils.pick(monsterDef.preferredSlots) : Utils.pick(SLOT_IDS);
        let rarity = rollRarityForTier(monsterDef.tier);
        if (thLv > 0) {
            const baseUpgradeChance = 0.08 + 0.04 * (thLv - 1);
            const canUpgradeToLeg = rarity === 'epic' && monsterDef.tier >= 2;
            const upgradeChance = rarity === 'epic' ? (canUpgradeToLeg ? baseUpgradeChance * 0.45 : 0) : baseUpgradeChance;
            if (upgradeChance > 0 && Math.random() < upgradeChance) {
                rarity = upgradeRarityOnce(rarity);
            }
        }
        if (monsterDef.gemHoarder) {
            if (rarity === 'rare' && Math.random() < 0.42) {
                rarity = 'epic';
            } else if (rarity === 'epic' && Math.random() < 0.22) {
                rarity = 'legendary';
            }
        }
        return generateItem(slot, rarity);
    }

    ArenaSim.Items = {
        slots: SLOTS,
        slotIds: SLOT_IDS,
        rarities: RARITIES,
        generateItem,
        rollMonsterLoot,
        formatItemBonuses,
        computeItemScore,
    };
})(window);
