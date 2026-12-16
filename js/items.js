(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    const SLOTS = {
        weapon: { id: 'weapon', name: 'Оружие', icon: '⚔' },
        armor: { id: 'armor', name: 'Броня', icon: '🛡' },
        amulet: { id: 'amulet', name: 'Амулет', icon: '✦' },
        cloak: { id: 'cloak', name: 'Плащ', icon: '◈' },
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
            common: { attack: [2, 4], critPct: [1, 3] },
            rare: { attack: [5, 7], critPct: [3, 5] },
            epic: { attack: [8, 11], critPct: [6, 8] },
            legendary: { attack: [12, 15], critPct: [9, 11] },
        },
        armor: {
            common: { maxHp: [15, 24], defense: [1, 2] },
            rare: { maxHp: [28, 42], defense: [3, 4] },
            epic: { maxHp: [46, 64], defense: [5, 6] },
            legendary: { maxHp: [68, 88], defense: [7, 9] },
        },
        amulet: {
            common: { maxHp: [8, 14], critPct: [2, 4], vision: [10, 18] },
            rare: { maxHp: [16, 24], critPct: [5, 7], vision: [20, 32] },
            epic: { maxHp: [26, 36], critPct: [8, 11], vision: [34, 46] },
            legendary: { maxHp: [40, 52], critPct: [12, 15], vision: [50, 64] },
        },
        cloak: {
            common: { defense: [1, 1], speed: [3, 5], zoneResistPct: [4, 7] },
            rare: { defense: [1, 2], speed: [6, 9], zoneResistPct: [8, 13] },
            epic: { defense: [2, 3], speed: [10, 14], zoneResistPct: [14, 19] },
            legendary: { defense: [3, 4], speed: [15, 19], zoneResistPct: [21, 28] },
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
        if (b.attack) statScore += b.attack * 3.2;
        if (b.maxHp) statScore += b.maxHp * 0.55;
        if (b.defense) statScore += b.defense * 4.5;
        if (b.critChance) statScore += b.critChance * 220;
        if (b.visionRadius) statScore += b.visionRadius * 0.6;
        if (b.moveSpeed) statScore += b.moveSpeed * 1.8;
        if (b.zoneResist) statScore += b.zoneResist * 130;
        return Math.round(rar.weightScore + statScore);
    }

    function formatItemBonuses(item) {
        const b = item.bonuses;
        const parts = [];
        if (b.attack) parts.push(`+${b.attack} Атк`);
        if (b.maxHp) parts.push(`+${b.maxHp} HP`);
        if (b.defense) parts.push(`+${b.defense} Защ`);
        if (b.critChance) parts.push(`+${Math.round(b.critChance * 100)}% Крит`);
        if (b.visionRadius) parts.push(`+${b.visionRadius} Обзор`);
        if (b.moveSpeed) parts.push(`+${b.moveSpeed} Скор`);
        if (b.zoneResist) parts.push(`-${Math.round(b.zoneResist * 100)}% Зона`);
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
        const effectiveDropChance = Math.min(1, monsterDef.dropChance + dropBonus);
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
