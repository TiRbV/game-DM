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
        common: { id: 'common', name: 'Обычное', short: 'Обыч.', color: '#94a3b8', weightScore: 10, idx: 0, affixCount: 0 },
        rare: { id: 'rare', name: 'Редкое', short: 'Редк.', color: '#3b82f6', weightScore: 34, idx: 1, affixCount: 1 },
        epic: { id: 'epic', name: 'Эпическое', short: 'Эпич.', color: '#a855f7', weightScore: 64, idx: 2, affixCount: 2 },
        legendary: { id: 'legendary', name: 'Легендарное', short: 'Лег.', color: '#f59e0b', weightScore: 98, idx: 3, affixCount: 3 },
    };

    const STAT_META = {
        attack: { label: 'Физ. атака', short: 'Физ.ат', type: 'int', sign: '+' },
        magicPower: { label: 'Маг. сила', short: 'Маг.сила', type: 'int', sign: '+' },
        maxHp: { label: 'Макс. HP', short: 'HP', type: 'int', sign: '+' },
        defense: { label: 'Броня', short: 'Броня', type: 'int', sign: '+' },
        magicResist: { label: 'Маг. сопр.', short: 'М.Сопр', type: 'int', sign: '+' },
        critChance: { label: 'Шанс крита', short: 'Крит', type: 'pct', sign: '+' },
        visionRadius: { label: 'Обзор', short: 'Обзор', type: 'int', sign: '+' },
        moveSpeed: { label: 'Скорость', short: 'Скор', type: 'int', sign: '+' },
        zoneResist: { label: 'Защита от зоны', short: 'Зона', type: 'pct', sign: '-' },
        skillDamage: { label: 'Урон навыков', short: 'Навыки', type: 'pct', sign: '+' },
        physSkillDamage: { label: 'Урон физ. навыков', short: 'Физ.нав', type: 'pct', sign: '+' },
        magicSkillDamage: { label: 'Урон маг. навыков', short: 'Маг.нав', type: 'pct', sign: '+' },
        armorPen: { label: 'Пробивание брони', short: 'Проб.бр', type: 'pct', sign: '+' },
        magicPen: { label: 'Маг. пробивание', short: 'Проб.мг', type: 'pct', sign: '+' },
        healShield: { label: 'Щиты и хил', short: 'Хил/Щит', type: 'pct', sign: '+' },
        dotResist: { label: 'Защита от яда/крови', short: 'Яд/Кров', type: 'pct', sign: '-' },
        cdr: { label: 'Снижение КД', short: 'КД', type: 'pct', sign: '-' },
        lifesteal: { label: 'Вампиризм', short: 'Вамп.', type: 'pct', sign: '+' },
        attackSpeed: { label: 'Скорость атаки', short: 'Скор.ат', type: 'pct', sign: '+' },
        ccResist: { label: 'Стойкость к контролю', short: 'Контр.', type: 'pct', sign: '-' },
        evasion: { label: 'Уклонение', short: 'Уклон.', type: 'pct', sign: '+' },
        combatRegen: { label: 'Реген в бою', short: 'Реген/с', type: 'float1', sign: '+' },
    };

    const AFFIX_TIERS = {
        attack: { type: 'int', ranges: [[1, 2], [2, 2], [2, 3]] },
        magicPower: { type: 'int', ranges: [[1, 2], [2, 2], [2, 3]] },
        maxHp: { type: 'int', ranges: [[8, 12], [12, 18], [18, 24]] },
        defense: { type: 'int', ranges: [[1, 1], [1, 2], [2, 2]] },
        magicResist: { type: 'int', ranges: [[1, 1], [1, 2], [2, 2]] },
        armorPen: { type: 'pct', ranges: [[4, 6], [7, 9], [10, 13]] },
        magicPen: { type: 'pct', ranges: [[4, 6], [7, 9], [10, 13]] },
        bothPen: { type: 'bothPen', ranges: [[3, 5], [5, 7], [7, 10]] },
        skillDamage: { type: 'pct', ranges: [[4, 6], [7, 9], [10, 13]] },
        physSkillDamage: { type: 'pct', ranges: [[5, 7], [8, 11], [12, 15]] },
        magicSkillDamage: { type: 'pct', ranges: [[5, 7], [8, 11], [12, 15]] },
        critChance: { type: 'pct', ranges: [[2, 3], [4, 5], [6, 8]] },
        attackSpeed: { type: 'pct', ranges: [[4, 6], [7, 9], [10, 13]] },
        lifesteal: { type: 'pct', ranges: [[2, 3], [4, 5], [6, 7]] },
        cdr: { type: 'pct', ranges: [[4, 6], [7, 10], [11, 14]] },
        healShield: { type: 'pct', ranges: [[5, 8], [9, 12], [13, 17]] },
        ccResist: { type: 'pct', ranges: [[8, 12], [14, 19], [20, 26]] },
        dotResist: { type: 'pct', ranges: [[8, 12], [13, 18], [19, 25]] },
        zoneResist: { type: 'pct', ranges: [[6, 9], [10, 14], [15, 20]] },
        evasion: { type: 'pct', ranges: [[3, 4], [5, 6], [7, 9]] },
        combatRegen: { type: 'float1', ranges: [[6, 9], [10, 14], [15, 20]] },
        moveSpeed: { type: 'int', ranges: [[2, 3], [4, 5], [6, 7]] },
        visionRadius: { type: 'int', ranges: [[8, 12], [14, 20], [22, 28]] },
    };

    const SLOT_SUBTYPES = {
        weapon: [
            {
                id: 'phys',
                name: 'Физ. оружие',
                theme: 'physical',
                base: {
                    attack: { type: 'int', ranges: [[2, 3], [3, 4], [4, 5], [5, 6]] },
                },
                affixPool: ['armorPen', 'physSkillDamage', 'critChance', 'attackSpeed', 'lifesteal'],
                names: {
                    common: ['Охотничий нож', 'Железный клинок', 'Короткое копьё'],
                    rare: ['Стальная сабля', 'Острый секач', 'Боевой топор'],
                    epic: ['Клык виверны', 'Секира всадника', 'Штурмовой клевец'],
                    legendary: ['Рассекатель зари', 'Гнев титана', 'Вечное лезвие'],
                },
            },
            {
                id: 'magic',
                name: 'Маг. оружие',
                theme: 'magic',
                base: {
                    magicPower: { type: 'int', ranges: [[2, 3], [3, 4], [4, 5], [5, 6]] },
                },
                affixPool: ['magicPen', 'magicSkillDamage', 'cdr', 'critChance', 'healShield'],
                names: {
                    common: ['Ивовый жезл', 'Посох ученика', 'Осколочный скипетр'],
                    rare: ['Жезл искр', 'Фолиант бури', 'Посох прорицателя'],
                    epic: ['Скипетр бездны', 'Посох звёздного света', 'Гримуар арканы'],
                    legendary: ['Жезл архимага', 'Свет сверхновой', 'Скипетр вечности'],
                },
            },
            {
                id: 'hybrid',
                name: 'Рунное оружие',
                theme: 'hybrid',
                base: {
                    attack: { type: 'int', ranges: [[1, 2], [2, 3], [2, 3], [3, 4]] },
                    magicPower: { type: 'int', ranges: [[1, 2], [2, 3], [2, 3], [3, 4]] },
                },
                affixPool: ['skillDamage', 'bothPen', 'critChance', 'cdr', 'lifesteal'],
                names: {
                    common: ['Медный палаш', 'Орудие пилигрима', 'Клинок с руной'],
                    rare: ['Рунный кортик', 'Зачарованная глефа', 'Алебарда сумерек'],
                    epic: ['Клинок шторма', 'Рунный меч', 'Глефа равновесия'],
                    legendary: ['Зеркало душ', 'Реликвия химеры', 'Клинок горизонтов'],
                },
            },
        ],
        armor: [
            {
                id: 'heavy',
                name: 'Тяж. латы',
                theme: 'physical',
                base: {
                    maxHp: { type: 'int', ranges: [[12, 18], [20, 28], [30, 38], [40, 50]] },
                    defense: { type: 'int', ranges: [[1, 2], [2, 3], [3, 4], [4, 5]] },
                },
                affixPool: ['magicResist', 'ccResist', 'healShield', 'dotResist', 'combatRegen'],
                names: {
                    common: ['Клёпаный панцирь', 'Железная кираса', 'Нагрудник стражника'],
                    rare: ['Латы стража', 'Стальной доспех', 'Панцирь бастиона'],
                    epic: ['Броня голема', 'Чешуя глубин', 'Панцирь древнего'],
                    legendary: ['Эгида несокрушимых', 'Доспех бастиона', 'Сердце горы'],
                },
            },
            {
                id: 'robe',
                name: 'Рунная мантия',
                theme: 'magic',
                base: {
                    maxHp: { type: 'int', ranges: [[10, 16], [18, 24], [26, 34], [36, 44]] },
                    magicResist: { type: 'int', ranges: [[1, 2], [2, 3], [3, 4], [4, 5]] },
                },
                affixPool: ['defense', 'healShield', 'cdr', 'dotResist', 'zoneResist'],
                names: {
                    common: ['Суконная ряса', 'Роба послушника', 'Туника рун'],
                    rare: ['Зачарованный кафтан', 'Мантия барьера', 'Одеяние чар'],
                    epic: ['Роба архивариуса', 'Мантия эфира', 'Эгида арканы'],
                    legendary: ['Облачение звёзд', 'Одеяние вечности', 'Покров мироздания'],
                },
            },
            {
                id: 'light',
                name: 'Лёгкий доспех',
                theme: 'hybrid',
                base: {
                    maxHp: { type: 'int', ranges: [[10, 14], [16, 22], [24, 32], [32, 40]] },
                    defense: { type: 'int', ranges: [[1, 1], [1, 2], [2, 2], [2, 3]] },
                    magicResist: { type: 'int', ranges: [[1, 1], [1, 2], [2, 2], [2, 3]] },
                },
                affixPool: ['evasion', 'ccResist', 'dotResist', 'zoneResist', 'healShield'],
                names: {
                    common: ['Кожаный жилет', 'Стёганый доспех', 'Кольчуга путника'],
                    rare: ['Панцирь зверя', 'Бригантина следопыта', 'Кольчуга ветра'],
                    epic: ['Шкура химеры', 'Броня мародёра', 'Панцирь рыси'],
                    legendary: ['Доспех полутени', 'Шкура левиафана', 'Жилет фантома'],
                },
            },
        ],
        amulet: [
            {
                id: 'arcane',
                name: 'Чародейский',
                theme: 'magic',
                base: {
                    magicPower: { type: 'int', ranges: [[1, 2], [2, 3], [3, 3], [4, 5]] },
                    skillDamage: { type: 'pct', ranges: [[4, 6], [6, 9], [9, 12], [12, 15]] },
                },
                affixPool: ['magicPen', 'cdr', 'critChance', 'visionRadius'],
                names: {
                    common: ['Треснутый амулет', 'Стеклянный кулон', 'Знак искры'],
                    rare: ['Талисман чар', 'Амулет вихря', 'Рунический медальон'],
                    epic: ['Око бездны', 'Сфера предвидения', 'Талисман бури'],
                    legendary: ['Корона звёзд', 'Сердце арканы', 'Реликвия вечности'],
                },
            },
            {
                id: 'hunter',
                name: 'Охотничий',
                theme: 'physical',
                base: {
                    visionRadius: { type: 'int', ranges: [[8, 12], [14, 20], [22, 28], [30, 36]] },
                    critChance: { type: 'pct', ranges: [[2, 3], [4, 5], [6, 7], [8, 9]] },
                },
                affixPool: ['attack', 'skillDamage', 'armorPen', 'attackSpeed'],
                names: {
                    common: ['Костяной оберег', 'Зуб волка', 'Камень тропы'],
                    rare: ['Глаз сокола', 'Знак охотника', 'Коготь грифона'],
                    epic: ['Око хищника', 'Печать берсерка', 'Клык мантикоры'],
                    legendary: ['Взгляд следопыта', 'Реликвия провидца', 'Знак бессмертного'],
                },
            },
            {
                id: 'vital',
                name: 'Оберег жизни',
                theme: 'hybrid',
                base: {
                    maxHp: { type: 'int', ranges: [[8, 12], [14, 20], [22, 28], [30, 38]] },
                    healShield: { type: 'pct', ranges: [[4, 6], [7, 10], [11, 14], [15, 19]] },
                },
                affixPool: ['magicResist', 'defense', 'cdr', 'visionRadius'],
                names: {
                    common: ['Медный кулон', 'Лист рощи', 'Деревянный идол'],
                    rare: ['Янтарный талисман', 'Корень жизни', 'Талисман родника'],
                    epic: ['Амулет энта', 'Сердце прилива', 'Печать бастиона'],
                    legendary: ['Сердце океана', 'Искра феникса', 'Дар древнего'],
                },
            },
        ],
        cloak: [
            {
                id: 'storm',
                name: 'Штормовой',
                theme: 'magic',
                base: {
                    magicResist: { type: 'int', ranges: [[1, 1], [1, 2], [2, 3], [3, 4]] },
                    zoneResist: { type: 'pct', ranges: [[5, 8], [9, 13], [14, 18], [19, 24]] },
                },
                affixPool: ['dotResist', 'maxHp', 'ccResist', 'moveSpeed'],
                names: {
                    common: ['Лёгкая накидка', 'Шерстяной плащ', 'Походная мантия'],
                    rare: ['Покров тумана', 'Плащ барьера', 'Накидка грозы'],
                    epic: ['Покров бури', 'Мантия ледника', 'Плащ бурелома'],
                    legendary: ['Покров вечности', 'Щит буревестника', 'Шлейф затмения'],
                },
            },
            {
                id: 'scout',
                name: 'Следопытский',
                theme: 'physical',
                base: {
                    moveSpeed: { type: 'int', ranges: [[2, 3], [4, 5], [6, 7], [8, 10]] },
                    dotResist: { type: 'pct', ranges: [[6, 10], [11, 15], [16, 21], [22, 28]] },
                },
                affixPool: ['evasion', 'visionRadius', 'magicResist', 'zoneResist'],
                names: {
                    common: ['Дорожный плащ', 'Шкура волка', 'Серый капюшон'],
                    rare: ['Плащ ветра', 'Накидка разведчика', 'Шлейф пустыни'],
                    epic: ['Крылья грифона', 'Мантия тени', 'Накидка рыси'],
                    legendary: ['Шлейф горизонта', 'Крылья буревестника', 'Плащ призрака'],
                },
            },
        ],
        ring: [
            {
                id: 'arcane',
                name: 'Кольцо арканы',
                theme: 'magic',
                base: {
                    cdr: { type: 'pct', ranges: [[4, 6], [7, 10], [11, 14], [15, 18]] },
                },
                affixPool: ['magicPower', 'skillDamage', 'lifesteal', 'magicPen'],
                names: {
                    common: ['Оловянное кольцо', 'Осколок маны', 'Витой перстень'],
                    rare: ['Кольцо искр', 'Перстень времени', 'Кольцо эфира'],
                    epic: ['Кольцо бури', 'Печать арканы', 'Перстень рун'],
                    legendary: ['Перстень архимага', 'Кольцо вечности', 'Печать сверхновой'],
                },
            },
            {
                id: 'duelist',
                name: 'Кольцо дуэлянта',
                theme: 'physical',
                base: {
                    lifesteal: { type: 'pct', ranges: [[2, 3], [4, 5], [5, 6], [7, 8]] },
                },
                affixPool: ['attack', 'critChance', 'attackSpeed', 'armorPen', 'cdr'],
                names: {
                    common: ['Костяной перстень', 'Медное кольцо', 'Кольцо бойца'],
                    rare: ['Перстень клинка', 'Рубиновое кольцо', 'Печать клыка'],
                    epic: ['Перстень вампира', 'Печать дуэлянта', 'Кольцо хищника'],
                    legendary: ['Печать феникса', 'Кровавый обет', 'Перстень чемпиона'],
                },
            },
            {
                id: 'ward',
                name: 'Печать стойкости',
                theme: 'hybrid',
                base: {
                    cdr: { type: 'pct', ranges: [[3, 5], [5, 7], [8, 10], [11, 13]] },
                    healShield: { type: 'pct', ranges: [[4, 6], [6, 9], [10, 13], [14, 17]] },
                },
                affixPool: ['maxHp', 'defense', 'magicResist', 'dotResist'],
                names: {
                    common: ['Кольцо странника', 'Железный перстень', 'Гладкая печать'],
                    rare: ['Кольцо прилива', 'Печать стража', 'Обруч стойкости'],
                    epic: ['Печать химеры', 'Перстень оплота', 'Кольцо бастиона'],
                    legendary: ['Печать бессмертия', 'Кольцо гармонии', 'Обруч титанов'],
                },
            },
        ],
        boots: [
            {
                id: 'swift',
                name: 'Стремительные',
                theme: 'physical',
                base: {
                    moveSpeed: { type: 'int', ranges: [[3, 4], [5, 6], [7, 9], [10, 12]] },
                },
                affixPool: ['attackSpeed', 'evasion', 'ccResist', 'zoneResist'],
                names: {
                    common: ['Кожаные сапоги', 'Лёгкие ботинки', 'Мягкие чулки'],
                    rare: ['Сапоги ветра', 'Сапоги охотника', 'Ботинки бегуна'],
                    epic: ['Поступь рыси', 'Сапоги шторма', 'Летящие сапоги'],
                    legendary: ['Сапоги гермеса', 'Крылатые поножи', 'Поступь вихря'],
                },
            },
            {
                id: 'greaves',
                name: 'Тяж. поножи',
                theme: 'hybrid',
                base: {
                    moveSpeed: { type: 'int', ranges: [[1, 2], [2, 3], [4, 5], [5, 6]] },
                    ccResist: { type: 'pct', ranges: [[8, 12], [14, 18], [20, 25], [26, 32]] },
                },
                affixPool: ['defense', 'maxHp', 'magicResist', 'dotResist'],
                names: {
                    common: ['Походные ботинки', 'Кованые сапоги', 'Сапоги ополченца'],
                    rare: ['Поножи стража', 'Тяжёлые сапоги', 'Башмаки рудокопа'],
                    epic: ['Поножи голема', 'Сапоги бастиона', 'Кованая поступь'],
                    legendary: ['Поступь титана', 'Бастионные поножи', 'Поножи несокрушимых'],
                },
            },
            {
                id: 'enchanted',
                name: 'Зачарованные',
                theme: 'magic',
                base: {
                    moveSpeed: { type: 'int', ranges: [[2, 3], [3, 4], [5, 6], [7, 8]] },
                    cdr: { type: 'pct', ranges: [[3, 5], [5, 7], [8, 10], [11, 14]] },
                },
                affixPool: ['magicResist', 'ccResist', 'evasion', 'zoneResist'],
                names: {
                    common: ['Сапоги следопыта', 'Расшитые туфли', 'Ботинки мага'],
                    rare: ['Рунные сапоги', 'Поступь искры', 'Сапоги тумана'],
                    epic: ['Ботинки миража', 'Сапоги эфира', 'Рунная поступь'],
                    legendary: ['Шаги времени', 'Поступь архимага', 'Сапоги затмения'],
                },
            },
        ],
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

    function applyRolledStat(bonuses, key, type, range) {
        const { Utils } = ArenaSim;
        if (type === 'bothPen') {
            const val = Utils.randInt(range[0], range[1]) / 100;
            bonuses.armorPen = Number(((bonuses.armorPen || 0) + val).toFixed(3));
            bonuses.magicPen = Number(((bonuses.magicPen || 0) + val).toFixed(3));
            return ['armorPen', 'magicPen'];
        }
        if (type === 'pct') {
            const val = Utils.randInt(range[0], range[1]) / 100;
            bonuses[key] = Number(((bonuses[key] || 0) + val).toFixed(3));
            return [key];
        }
        if (type === 'float1') {
            const val = Utils.randInt(range[0], range[1]) / 10;
            bonuses[key] = Number(((bonuses[key] || 0) + val).toFixed(1));
            return [key];
        }
        const val = Utils.randInt(range[0], range[1]);
        bonuses[key] = (bonuses[key] || 0) + val;
        return [key];
    }

    function formatStatText(key, val) {
        const meta = STAT_META[key];
        if (!meta || !val) return '';
        if (meta.type === 'pct') {
            return `${meta.sign}${Math.round(val * 100)}% ${meta.short}`;
        }
        if (meta.type === 'float1') {
            return `${meta.sign}${Number(val.toFixed(1))} ${meta.short}`;
        }
        return `${meta.sign}${Math.round(val)} ${meta.short}`;
    }

    function formatBonusKeysList(bonuses, keys) {
        if (!bonuses) return '';
        const keyList = Array.isArray(keys) && keys.length > 0 ? keys : Object.keys(STAT_META);
        const seen = {};
        const parts = [];
        for (let i = 0; i < keyList.length; i++) {
            const k = keyList[i];
            if (seen[k] || !bonuses[k]) continue;
            seen[k] = true;
            const txt = formatStatText(k, bonuses[k]);
            if (txt) parts.push(txt);
        }
        return parts.join(' · ');
    }

    function formatItemBonuses(item) {
        return formatBonusKeysList(item && item.bonuses, null);
    }

    function formatBaseBonuses(item) {
        if (!item) return '';
        return formatBonusKeysList(item.bonuses, item.baseKeys);
    }

    function formatAffixBonuses(item) {
        if (!item || !item.affixKeys || item.affixKeys.length === 0) return '';
        return formatBonusKeysList(item.bonuses, item.affixKeys);
    }

    function formatBonusDiff(newItem, curItem) {
        const nb = (newItem && newItem.bonuses) || {};
        const cb = (curItem && curItem.bonuses) || {};
        const allKeys = Object.keys(STAT_META);
        const gains = [];
        const losses = [];
        for (let i = 0; i < allKeys.length; i++) {
            const k = allKeys[i];
            const diff = (nb[k] || 0) - (cb[k] || 0);
            if (Math.abs(diff) < 0.001) continue;
            const meta = STAT_META[k];
            const absVal = Math.abs(diff);
            const txt = meta.type === 'pct'
                ? `${Math.round(absVal * 100)}% ${meta.short}`
                : meta.type === 'float1'
                ? `${Number(absVal.toFixed(1))} ${meta.short}`
                : `${Math.round(absVal)} ${meta.short}`;
            if (diff > 0) gains.push(`+${txt}`);
            else losses.push(`-${txt}`);
        }
        return { gains, losses };
    }

    function computeItemScore(item, weights) {
        const rar = RARITIES[item.rarity] || RARITIES.common;
        const b = item.bonuses || {};
        const w = weights || {};
        const pW = w.physWeight != null ? w.physWeight : 1;
        const mW = w.magicWeight != null ? w.magicWeight : 1;
        const sW = w.skillWeight != null ? w.skillWeight : 1;
        let statScore = 0;
        if (b.attack) statScore += b.attack * 3.6 * pW;
        if (b.magicPower) statScore += b.magicPower * 3.6 * mW;
        if (b.maxHp) statScore += b.maxHp * 0.62;
        if (b.defense) statScore += b.defense * 4.5;
        if (b.magicResist) statScore += b.magicResist * 4.5;
        if (b.critChance) statScore += b.critChance * 195 * Math.max(0.7, pW * 0.6 + mW * 0.4);
        if (b.visionRadius) statScore += b.visionRadius * 0.52;
        if (b.moveSpeed) statScore += b.moveSpeed * 1.9;
        if (b.zoneResist) statScore += b.zoneResist * 115;
        if (b.skillDamage) statScore += b.skillDamage * 180 * sW;
        if (b.physSkillDamage) statScore += b.physSkillDamage * 175 * pW;
        if (b.magicSkillDamage) statScore += b.magicSkillDamage * 175 * mW;
        if (b.armorPen) statScore += b.armorPen * 165 * pW;
        if (b.magicPen) statScore += b.magicPen * 165 * mW;
        if (b.healShield) statScore += b.healShield * 135;
        if (b.dotResist) statScore += b.dotResist * 95;
        if (b.cdr) statScore += b.cdr * 190 * sW;
        if (b.lifesteal) statScore += b.lifesteal * 245;
        if (b.attackSpeed) statScore += b.attackSpeed * 165 * (0.35 + pW * 0.65);
        if (b.ccResist) statScore += b.ccResist * 95;
        if (b.evasion) statScore += b.evasion * 195;
        if (b.combatRegen) statScore += b.combatRegen * 11;
        return Math.round(rar.weightScore + statScore);
    }

    function evaluateItemForCharacter(item, ch) {
        if (!item) return 0;
        if (!ch) return item.score || computeItemScore(item);
        const isMagicBasic = ch.archetype && ch.archetype.basicDamageType === 'magic';
        let physCount = isMagicBasic ? 0 : 1.2;
        let magicCount = isMagicBasic ? 1.5 : 0;
        let activeCount = 0;
        if (Array.isArray(ch.skills) && ArenaSim.Skills && ArenaSim.Skills.getSkillDamageType) {
            for (let i = 0; i < ch.skills.length; i++) {
                const s = ch.skills[i];
                const dt = ArenaSim.Skills.getSkillDamageType(s.id);
                if (s.type === 'active') activeCount += 1;
                if (dt === 'magic') magicCount += s.level ? 0.8 + 0.15 * s.level : 1;
                else if (dt === 'physical') physCount += s.level ? 0.8 + 0.15 * s.level : 1;
            }
        }
        const total = Math.max(1, physCount + magicCount);
        const physShare = physCount / total;
        const magicShare = magicCount / total;
        const physWeight = 0.25 + physShare * 1.45;
        const magicWeight = 0.25 + magicShare * 1.45;
        const skillWeight = 0.85 + Math.min(0.65, activeCount * 0.14);
        return computeItemScore(item, { physWeight, magicWeight, skillWeight });
    }

    function generateItem(slotId, rarityId, subtypeId) {
        const { Utils } = ArenaSim;
        const slot = SLOTS[slotId] ? slotId : Utils.pick(SLOT_IDS);
        const rarity = RARITIES[rarityId] ? rarityId : 'common';
        const rarMeta = RARITIES[rarity];
        const subtypes = SLOT_SUBTYPES[slot];
        const subtype = (subtypeId && subtypes.find((st) => st.id === subtypeId)) || Utils.pick(subtypes);
        const bonuses = {};
        const baseKeys = [];

        const baseEntries = Object.keys(subtype.base);
        for (let i = 0; i < baseEntries.length; i++) {
            const key = baseEntries[i];
            const spec = subtype.base[key];
            const range = spec.ranges[rarMeta.idx] || spec.ranges[0];
            const added = applyRolledStat(bonuses, key, spec.type, range);
            for (let j = 0; j < added.length; j++) {
                if (baseKeys.indexOf(added[j]) === -1) baseKeys.push(added[j]);
            }
        }

        const affixCount = rarMeta.affixCount || 0;
        const pool = subtype.affixPool.slice();
        const affixKeys = [];
        let rolledAffixes = 0;
        if (affixCount > 0 && pool.length > 0) {
            const affixTierIdx = Math.max(0, rarMeta.idx - 1);
            for (let i = 0; i < affixCount && pool.length > 0; i++) {
                const idx = Math.floor(Math.random() * pool.length);
                const key = pool.splice(idx, 1)[0];
                const spec = AFFIX_TIERS[key];
                if (!spec) continue;
                const range = spec.ranges[affixTierIdx] || spec.ranges[0];
                const added = applyRolledStat(bonuses, key, spec.type, range);
                for (let j = 0; j < added.length; j++) {
                    if (affixKeys.indexOf(added[j]) === -1) affixKeys.push(added[j]);
                }
                rolledAffixes += 1;
            }
        }

        const namePool = (subtype.names && subtype.names[rarity]) || ['Трофей'];
        const name = Utils.pick(namePool);
        const item = {
            id: nextItemId++,
            slot,
            slotName: SLOTS[slot].name,
            slotIcon: SLOTS[slot].icon,
            subtypeId: subtype.id,
            subtypeName: subtype.name,
            subtypeTheme: subtype.theme,
            rarity,
            rarityName: rarMeta.name,
            rarityShort: rarMeta.short,
            color: rarMeta.color,
            name,
            bonuses,
            baseKeys,
            affixKeys,
            affixCount: rolledAffixes,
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

    function pickThematicSubtype(slot, monsterDef) {
        const { Utils } = ArenaSim;
        const subtypes = SLOT_SUBTYPES[slot];
        if (!subtypes || subtypes.length <= 1 || !monsterDef) return null;
        if (Math.random() >= 0.65) return null;
        const wantedTheme = monsterDef.damageType === 'magic' ? 'magic' : 'physical';
        const matched = subtypes.filter((st) => st.theme === wantedTheme || st.theme === 'hybrid');
        if (matched.length > 0) return Utils.pick(matched).id;
        return null;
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
        const subtypeId = pickThematicSubtype(slot, monsterDef);
        return generateItem(slot, rarity, subtypeId);
    }

    ArenaSim.Items = {
        slots: SLOTS,
        slotIds: SLOT_IDS,
        slotSubtypes: SLOT_SUBTYPES,
        rarities: RARITIES,
        statMeta: STAT_META,
        generateItem,
        rollMonsterLoot,
        formatItemBonuses,
        formatBaseBonuses,
        formatAffixBonuses,
        formatBonusDiff,
        computeItemScore,
        evaluateItemForCharacter,
    };
})(window);
