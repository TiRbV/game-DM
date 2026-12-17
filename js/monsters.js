(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    const MONSTER_DEFINITIONS = {
        boar: {
            id: 'boar',
            name: 'Степной кабан',
            biome: 'fields',
            tier: 1,
            radius: 12,
            color: '#92400e',
            maxHp: 130,
            attack: 11,
            defense: 5,
            moveSpeed: 58,
            attackCooldown: 1.02,
            critChance: 0.1,
            aggroRadius: 85,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['armor', 'boots'],
            trait: 'none',
            signatureSkill: 'boar_charge',
        },
        griffin: {
            id: 'griffin',
            name: 'Степной грифон',
            biome: 'fields',
            tier: 2,
            radius: 15,
            color: '#b45309',
            maxHp: 215,
            attack: 17,
            defense: 7,
            moveSpeed: 66,
            attackCooldown: 0.98,
            critChance: 0.22,
            aggroRadius: 118,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['weapon', 'boots'],
            trait: 'none',
            signatureSkill: 'griffin_dive',
        },
        manticore: {
            id: 'manticore',
            name: 'Степной мантикор',
            biome: 'fields',
            tier: 3,
            radius: 18.5,
            color: '#9a3412',
            maxHp: 360,
            attack: 23,
            defense: 10,
            moveSpeed: 62,
            attackCooldown: 1.08,
            critChance: 0.18,
            aggroRadius: 132,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['weapon', 'ring'],
            trait: 'bleed',
            signatureSkill: 'manticore_spines',
        },
        wolf: {
            id: 'wolf',
            name: 'Лесной волк',
            biome: 'forest',
            tier: 1,
            radius: 11.5,
            color: '#3f6212',
            maxHp: 120,
            attack: 11,
            defense: 4,
            moveSpeed: 64,
            attackCooldown: 0.92,
            critChance: 0.12,
            aggroRadius: 92,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['cloak', 'boots'],
            trait: 'none',
            signatureSkill: 'wolf_pack',
        },
        spider: {
            id: 'spider',
            name: 'Ядовитый паук',
            biome: 'forest',
            tier: 2,
            radius: 14.5,
            color: '#4d7c0f',
            maxHp: 200,
            attack: 15,
            defense: 6,
            moveSpeed: 58,
            attackCooldown: 1.04,
            critChance: 0.1,
            aggroRadius: 110,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['weapon', 'ring'],
            trait: 'poison',
            signatureSkill: 'spider_cocoon',
        },
        ent: {
            id: 'ent',
            name: 'Древний энт',
            biome: 'forest',
            tier: 3,
            radius: 19,
            color: '#14532d',
            maxHp: 395,
            attack: 24,
            defense: 12,
            moveSpeed: 36,
            attackCooldown: 1.3,
            critChance: 0.1,
            aggroRadius: 125,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['armor', 'amulet'],
            trait: 'regen',
            signatureSkill: 'ent_roots',
        },
        troll: {
            id: 'troll',
            name: 'Горный тролль',
            biome: 'mountains',
            tier: 1,
            radius: 13,
            color: '#475569',
            maxHp: 142,
            attack: 12,
            defense: 6,
            moveSpeed: 42,
            attackCooldown: 1.15,
            critChance: 0.08,
            aggroRadius: 85,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['weapon', 'armor'],
            trait: 'none',
            signatureSkill: 'troll_hide',
        },
        golem: {
            id: 'golem',
            name: 'Каменный голем',
            biome: 'mountains',
            tier: 2,
            radius: 16,
            color: '#334155',
            maxHp: 245,
            attack: 17,
            defense: 13,
            moveSpeed: 38,
            attackCooldown: 1.22,
            critChance: 0.06,
            aggroRadius: 100,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['armor', 'boots'],
            trait: 'none',
            signatureSkill: 'golem_quake',
        },
        wyvern: {
            id: 'wyvern',
            name: 'Горный виверн',
            biome: 'mountains',
            tier: 3,
            radius: 18.5,
            color: '#7f1d1d',
            maxHp: 355,
            attack: 25,
            defense: 10,
            moveSpeed: 60,
            attackCooldown: 1.12,
            critChance: 0.16,
            aggroRadius: 132,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['weapon', 'cloak'],
            trait: 'pierce',
            signatureSkill: 'wyvern_breath',
        },
        crab: {
            id: 'crab',
            name: 'Речной краб',
            biome: 'water',
            tier: 1,
            radius: 12,
            color: '#0369a1',
            maxHp: 132,
            attack: 11,
            defense: 8,
            moveSpeed: 38,
            attackCooldown: 1.12,
            critChance: 0.06,
            aggroRadius: 80,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['amulet', 'ring'],
            trait: 'none',
            signatureSkill: 'crab_pinch',
        },
        hydra: {
            id: 'hydra',
            name: 'Речная гидра',
            biome: 'water',
            tier: 2,
            radius: 15.5,
            color: '#0e7490',
            maxHp: 220,
            attack: 17,
            defense: 8,
            moveSpeed: 48,
            attackCooldown: 1.06,
            critChance: 0.1,
            aggroRadius: 112,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['amulet', 'ring'],
            trait: 'hydra_regen',
            signatureSkill: 'hydra_heads',
        },
        kraken: {
            id: 'kraken',
            name: 'Глубинный кракен',
            biome: 'water',
            tier: 3,
            radius: 19.5,
            color: '#1e3a8a',
            maxHp: 400,
            attack: 23,
            defense: 11,
            moveSpeed: 44,
            attackCooldown: 1.2,
            critChance: 0.12,
            aggroRadius: 130,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['amulet', 'ring'],
            trait: 'splash',
            signatureSkill: 'kraken_tentacles',
        },
        scorpion: {
            id: 'scorpion',
            name: 'Пустынный скорпион',
            biome: 'desert',
            tier: 1,
            radius: 12,
            color: '#b45309',
            maxHp: 115,
            attack: 10,
            defense: 4,
            moveSpeed: 58,
            attackCooldown: 1.0,
            critChance: 0.1,
            aggroRadius: 90,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['weapon', 'ring'],
            trait: 'light_poison',
            signatureSkill: 'scorpion_sting',
        },
        basilisk: {
            id: 'basilisk',
            name: 'Песчаный василиск',
            biome: 'desert',
            tier: 2,
            radius: 15,
            color: '#a16207',
            maxHp: 210,
            attack: 17,
            defense: 7,
            moveSpeed: 56,
            attackCooldown: 1.06,
            critChance: 0.12,
            aggroRadius: 114,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['amulet', 'cloak'],
            trait: 'blind',
            signatureSkill: 'basilisk_gaze',
        },
        sandworm: {
            id: 'sandworm',
            name: 'Песчаный червь',
            biome: 'desert',
            tier: 3,
            radius: 19.5,
            color: '#78350f',
            maxHp: 380,
            attack: 23,
            defense: 11,
            moveSpeed: 48,
            attackCooldown: 1.22,
            critChance: 0.12,
            aggroRadius: 130,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['cloak', 'boots'],
            trait: 'sand_quake',
            signatureSkill: 'sandworm_burrow',
        },
        lynx: {
            id: 'lynx',
            name: 'Полярная рысь',
            biome: 'ice',
            tier: 1,
            radius: 11.5,
            color: '#0284c7',
            maxHp: 112,
            attack: 11,
            defense: 4,
            moveSpeed: 64,
            attackCooldown: 0.96,
            critChance: 0.15,
            aggroRadius: 94,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['cloak', 'amulet'],
            trait: 'chill',
            signatureSkill: 'lynx_claw',
        },
        yeti: {
            id: 'yeti',
            name: 'Ледяной йети',
            biome: 'ice',
            tier: 2,
            radius: 16,
            color: '#1d4ed8',
            maxHp: 235,
            attack: 16,
            defense: 11,
            moveSpeed: 46,
            attackCooldown: 1.18,
            critChance: 0.08,
            aggroRadius: 106,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['armor', 'cloak'],
            trait: 'chill',
            signatureSkill: 'yeti_avalanche',
        },
        frost_titan: {
            id: 'frost_titan',
            name: 'Ледяной титан',
            biome: 'ice',
            tier: 3,
            radius: 20,
            color: '#1e40af',
            maxHp: 385,
            attack: 22,
            defense: 12,
            moveSpeed: 38,
            attackCooldown: 1.28,
            critChance: 0.1,
            aggroRadius: 128,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['armor', 'boots'],
            trait: 'ice_shield',
            signatureSkill: 'titan_winter',
        },
        thorn_hound: {
            id: 'thorn_hound',
            name: 'Терновый гончий',
            biome: 'fields',
            tier: 1,
            variant: 'alt',
            radius: 12,
            color: '#78350f',
            maxHp: 126,
            attack: 11,
            defense: 6,
            moveSpeed: 62,
            attackCooldown: 0.98,
            critChance: 0.1,
            aggroRadius: 88,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['armor', 'boots'],
            trait: 'thorns',
            signatureSkill: 'thorn_bramble',
        },
        wandering_armor: {
            id: 'wandering_armor',
            name: 'Блуждающий доспех',
            biome: 'fields',
            tier: 2,
            variant: 'alt',
            radius: 15.5,
            color: '#64748b',
            maxHp: 230,
            attack: 16,
            defense: 11,
            moveSpeed: 52,
            attackCooldown: 1.12,
            critChance: 0.12,
            aggroRadius: 108,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['weapon', 'armor'],
            trait: 'parry',
            signatureSkill: 'armor_stance',
        },
        steel_stormbird: {
            id: 'steel_stormbird',
            name: 'Стальной буревестник',
            biome: 'fields',
            tier: 3,
            variant: 'alt',
            radius: 19,
            color: '#475569',
            accentColor: '#cbd5e1',
            portrait: 'assets/monsters/steel_stormbird.jpg',
            maxHp: 355,
            attack: 24,
            defense: 11,
            moveSpeed: 66,
            attackCooldown: 1.06,
            critChance: 0.2,
            aggroRadius: 135,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['weapon', 'cloak'],
            trait: 'steel_gale',
            signatureSkill: 'steel_feather_gale',
        },
        spore_crawler: {
            id: 'spore_crawler',
            name: 'Споровый ползун',
            biome: 'forest',
            tier: 1,
            variant: 'alt',
            radius: 11.5,
            color: '#65a30d',
            maxHp: 122,
            attack: 10,
            defense: 5,
            moveSpeed: 56,
            attackCooldown: 1.0,
            critChance: 0.08,
            aggroRadius: 88,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['amulet', 'cloak'],
            trait: 'spores',
            signatureSkill: 'spore_cloud',
        },
        ether_cat: {
            id: 'ether_cat',
            name: 'Эфирный кот',
            biome: 'forest',
            tier: 2,
            variant: 'alt',
            radius: 14.5,
            color: '#9333ea',
            accentColor: '#c084fc',
            portrait: 'assets/monsters/ether_cat.jpg',
            maxHp: 195,
            attack: 18,
            defense: 6,
            moveSpeed: 70,
            attackCooldown: 0.92,
            critChance: 0.22,
            aggroRadius: 118,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['cloak', 'ring'],
            trait: 'phase_shift',
            signatureSkill: 'ether_step',
        },
        gloom_leshy: {
            id: 'gloom_leshy',
            name: 'Сумрачный леший',
            biome: 'forest',
            tier: 3,
            variant: 'alt',
            radius: 19,
            color: '#581c87',
            accentColor: '#a855f7',
            maxHp: 390,
            attack: 23,
            defense: 11,
            moveSpeed: 42,
            attackCooldown: 1.24,
            critChance: 0.1,
            aggroRadius: 128,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['amulet', 'ring'],
            trait: 'soul_drain',
            signatureSkill: 'shrine_call',
        },
        rune_shard: {
            id: 'rune_shard',
            name: 'Рунный осколок',
            biome: 'mountains',
            tier: 1,
            variant: 'alt',
            radius: 12.5,
            color: '#0891b2',
            maxHp: 134,
            attack: 11,
            defense: 7,
            moveSpeed: 46,
            attackCooldown: 1.12,
            critChance: 0.08,
            aggroRadius: 84,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['armor', 'ring'],
            trait: 'shard_burst',
            signatureSkill: 'rune_burst',
        },
        rune_gargoyle: {
            id: 'rune_gargoyle',
            name: 'Рунная гаргулья',
            biome: 'mountains',
            tier: 2,
            variant: 'alt',
            radius: 15.5,
            color: '#0e7490',
            maxHp: 235,
            attack: 17,
            defense: 10,
            moveSpeed: 56,
            attackCooldown: 1.08,
            critChance: 0.12,
            aggroRadius: 112,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['weapon', 'cloak'],
            trait: 'stone_form',
            signatureSkill: 'stone_form_skill',
        },
        rune_colossus: {
            id: 'rune_colossus',
            name: 'Рунный колосс',
            biome: 'mountains',
            tier: 3,
            variant: 'alt',
            radius: 20,
            color: '#155e75',
            accentColor: '#22d3ee',
            portrait: 'assets/monsters/rune_colossus.jpg',
            maxHp: 415,
            attack: 25,
            defense: 14,
            moveSpeed: 36,
            attackCooldown: 1.32,
            critChance: 0.08,
            aggroRadius: 136,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['armor', 'boots'],
            trait: 'boulder_throw',
            signatureSkill: 'monolith_throw',
        },
        storm_ray: {
            id: 'storm_ray',
            name: 'Штормовой скат',
            biome: 'water',
            tier: 1,
            variant: 'alt',
            radius: 11.5,
            color: '#0284c7',
            maxHp: 118,
            attack: 11,
            defense: 4,
            moveSpeed: 66,
            attackCooldown: 0.94,
            critChance: 0.14,
            aggroRadius: 92,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['ring', 'boots'],
            trait: 'shock',
            signatureSkill: 'ray_discharge',
        },
        abyss_siren: {
            id: 'abyss_siren',
            name: 'Сирена омута',
            biome: 'water',
            tier: 2,
            variant: 'alt',
            radius: 15,
            color: '#4f46e5',
            maxHp: 205,
            attack: 16,
            defense: 7,
            moveSpeed: 56,
            attackCooldown: 1.04,
            critChance: 0.12,
            aggroRadius: 118,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['amulet', 'boots'],
            trait: 'undertow',
            signatureSkill: 'abyss_song',
        },
        abyss_leviathan: {
            id: 'abyss_leviathan',
            name: 'Глубинный левиафан',
            biome: 'water',
            tier: 3,
            variant: 'alt',
            radius: 19.5,
            color: '#1e3a8a',
            accentColor: '#38bdf8',
            maxHp: 395,
            attack: 24,
            defense: 12,
            moveSpeed: 46,
            attackCooldown: 1.2,
            critChance: 0.12,
            aggroRadius: 132,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['weapon', 'boots'],
            trait: 'tidal_wave',
            signatureSkill: 'tidal_surge',
        },
        obsidian_scarab: {
            id: 'obsidian_scarab',
            name: 'Обсидиановый скарабей',
            biome: 'desert',
            tier: 1,
            variant: 'alt',
            radius: 12,
            color: '#c2410c',
            maxHp: 128,
            attack: 11,
            defense: 7,
            moveSpeed: 54,
            attackCooldown: 1.04,
            critChance: 0.08,
            aggroRadius: 86,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['weapon', 'cloak'],
            trait: 'burn',
            signatureSkill: 'scarab_shell',
        },
        sand_ifrit: {
            id: 'sand_ifrit',
            name: 'Песчаный ифрит',
            biome: 'desert',
            tier: 2,
            variant: 'alt',
            radius: 15,
            color: '#ea580c',
            maxHp: 198,
            attack: 18,
            defense: 6,
            moveSpeed: 60,
            attackCooldown: 1.04,
            critChance: 0.15,
            aggroRadius: 122,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['amulet', 'ring'],
            trait: 'ember_bolt',
            signatureSkill: 'ifrit_fury',
        },
        gem_lavaworm: {
            id: 'gem_lavaworm',
            name: 'Самоцветный лавочервь',
            biome: 'desert',
            tier: 3,
            variant: 'alt',
            radius: 19.5,
            color: '#dc2626',
            accentColor: '#fbbf24',
            portrait: 'assets/monsters/gem_lavaworm.jpg',
            gemHoarder: true,
            maxHp: 390,
            attack: 24,
            defense: 12,
            moveSpeed: 48,
            attackCooldown: 1.22,
            critChance: 0.14,
            aggroRadius: 134,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['amulet', 'ring'],
            trait: 'magma_pool',
            signatureSkill: 'magma_eruption',
        },
        crystal_fox: {
            id: 'crystal_fox',
            name: 'Хрустальный песец',
            biome: 'ice',
            tier: 1,
            variant: 'alt',
            radius: 11.5,
            color: '#38bdf8',
            maxHp: 114,
            attack: 11,
            defense: 4,
            moveSpeed: 68,
            attackCooldown: 0.9,
            critChance: 0.16,
            aggroRadius: 94,
            xpReward: 45,
            dropChance: 0.6,
            preferredSlots: ['weapon', 'amulet'],
            trait: 'frost_bite',
            signatureSkill: 'frost_dash',
        },
        blizzard_spirit: {
            id: 'blizzard_spirit',
            name: 'Дух вьюги',
            biome: 'ice',
            tier: 2,
            variant: 'alt',
            radius: 15,
            color: '#0ea5e9',
            maxHp: 210,
            attack: 16,
            defense: 8,
            moveSpeed: 58,
            attackCooldown: 1.08,
            critChance: 0.12,
            aggroRadius: 114,
            xpReward: 85,
            dropChance: 0.85,
            preferredSlots: ['armor', 'boots'],
            trait: 'blizzard_aura',
            signatureSkill: 'blizzard_shackles',
        },
        ancient_wendigo: {
            id: 'ancient_wendigo',
            name: 'Древний вендиго',
            biome: 'ice',
            tier: 3,
            variant: 'alt',
            radius: 19,
            color: '#1d4ed8',
            accentColor: '#93c5fd',
            maxHp: 375,
            attack: 24,
            defense: 10,
            moveSpeed: 56,
            attackCooldown: 1.12,
            critChance: 0.16,
            aggroRadius: 132,
            xpReward: 150,
            dropChance: 1.0,
            preferredSlots: ['armor', 'cloak'],
            trait: 'frost_hunger',
            signatureSkill: 'permafrost_hunger',
        },
    };

    const MONSTER_COMBAT_PROFILES = {
        boar: { damageType: 'physical', magicResist: 4, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 6.2, antiKiteRange: 115, antiKiteDesc: 'Рывок кабана с дистанции' },
        griffin: { damageType: 'physical', magicResist: 7, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 5.5, antiKiteRange: 150, antiKiteDesc: 'Пикирование с воздуха (150)' },
        manticore: { damageType: 'physical', magicResist: 8, speedMult: 1.14, ranged: true, attackRange: 135, projColor: '#9a3412', antiKiteDesc: 'Дальние шипы (135) с кровотечением' },
        wolf: { damageType: 'physical', magicResist: 4, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 6.0, antiKiteRange: 115, antiKiteDesc: 'Быстрый прыжок на жертву' },
        spider: { damageType: 'magic', magicResist: 7, speedMult: 1.15, antiKite: 'pull', antiKiteCd: 6.4, antiKiteRange: 145, antiKiteDesc: 'Сеть паутины: корни и подтяжка' },
        ent: { damageType: 'magic', magicResist: 10, speedMult: 1.18, antiKite: 'pull', antiKiteCd: 5.8, antiKiteRange: 155, antiKiteDesc: 'Живые корни притягивают издалека' },
        troll: { damageType: 'physical', magicResist: 4, speedMult: 1.18, antiKite: 'throw', antiKiteCd: 6.5, antiKiteRange: 145, antiKiteDesc: 'Швыряет камень в беглецов' },
        golem: { damageType: 'physical', magicResist: 6, speedMult: 1.16, antiKite: 'throw', antiKiteCd: 5.8, antiKiteRange: 170, antiKiteDesc: 'Бросок валуна (170) с оглушением' },
        wyvern: { damageType: 'physical', magicResist: 9, speedMult: 1.12, ranged: true, attackRange: 130, projColor: '#94a3b8', antiKiteDesc: 'Дальние залпы (130), пробитие 35% брони' },
        crab: { damageType: 'physical', magicResist: 4, speedMult: 1.18, antiKite: null, antiKiteDesc: 'Прочный панцирь и ярость погони' },
        hydra: { damageType: 'magic', magicResist: 9, speedMult: 1.16, antiKite: 'pull', antiKiteCd: 6.4, antiKiteRange: 145, antiKiteDesc: 'Хлещущие головы замедляют и тянут' },
        kraken: { damageType: 'magic', magicResist: 11, speedMult: 1.16, antiKite: 'pull', antiKiteCd: 5.5, antiKiteRange: 165, antiKiteDesc: 'Щупальца притягивают цель (165)' },
        scorpion: { damageType: 'physical', magicResist: 4, speedMult: 1.15, antiKite: null, antiKiteDesc: 'Ядовитое жало и разгон в погоне' },
        basilisk: { damageType: 'magic', magicResist: 10, speedMult: 1.14, ranged: true, attackRange: 115, projColor: '#a3e635', antiKiteDesc: 'Магический взор (115) с ослеплением' },
        sandworm: { damageType: 'physical', magicResist: 7, speedMult: 1.16, antiKite: 'leap', antiKiteCd: 5.5, antiKiteRange: 155, antiKiteDesc: 'Подземный выпад (155) с толчком' },
        lynx: { damageType: 'physical', magicResist: 5, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 6.0, antiKiteRange: 115, antiKiteDesc: 'Ледяной наскок с замедлением' },
        yeti: { damageType: 'physical', magicResist: 7, speedMult: 1.16, antiKite: 'throw', antiKiteCd: 5.8, antiKiteRange: 165, antiKiteDesc: 'Бросок глыбы льда со станом' },
        frost_titan: { damageType: 'magic', magicResist: 10, speedMult: 1.18, antiKite: 'throw', antiKiteCd: 5.4, antiKiteRange: 175, antiKiteDesc: 'Ледяной монолит (175) с AoE-станом' },
        thorn_hound: { damageType: 'physical', magicResist: 4, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 6.2, antiKiteRange: 115, antiKiteDesc: 'Шипастый бросок к цели' },
        wandering_armor: { damageType: 'physical', magicResist: 5, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 6.4, antiKiteRange: 135, antiKiteDesc: 'Рывок щитом + парирование' },
        steel_stormbird: { damageType: 'physical', magicResist: 8, speedMult: 1.12, ranged: true, attackRange: 135, projColor: '#cbd5e1', antiKiteDesc: 'Дальние стальные перья (135) и вихрь' },
        spore_crawler: { damageType: 'magic', magicResist: 6, speedMult: 1.16, antiKite: null, antiKiteDesc: 'Ядовитые споры и разгон в погоне' },
        ether_cat: { damageType: 'magic', magicResist: 10, speedMult: 1.12, antiKite: 'leap', antiKiteCd: 5.2, antiKiteRange: 150, antiKiteDesc: 'Эфирный скачок (150) со сдвигом' },
        gloom_leshy: { damageType: 'magic', magicResist: 14, speedMult: 1.16, ranged: true, attackRange: 120, projColor: '#a855f7', antiKiteDesc: 'Маг. стрелы сумрака (120) и аура' },
        rune_shard: { damageType: 'magic', magicResist: 10, speedMult: 1.15, ranged: true, attackRange: 100, projColor: '#22d3ee', antiKiteDesc: 'Рунные разряды (100) и взрыв при гибели' },
        rune_gargoyle: { damageType: 'physical', magicResist: 8, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 6.0, antiKiteRange: 140, antiKiteDesc: 'Пикирование и каменная форма' },
        rune_colossus: { damageType: 'physical', magicResist: 7, speedMult: 1.18, antiKite: 'throw', antiKiteCd: 5.4, antiKiteRange: 175, antiKiteDesc: 'Рунный валун (175) с AoE-станом' },
        storm_ray: { damageType: 'magic', magicResist: 9, speedMult: 1.12, ranged: true, attackRange: 105, projColor: '#38bdf8', antiKiteDesc: 'Дальние электроразряды (105) по цепи' },
        abyss_siren: { damageType: 'magic', magicResist: 11, speedMult: 1.14, ranged: true, attackRange: 125, projColor: '#6366f1', antiKiteDesc: 'Волны омута (125) и притягивание' },
        abyss_leviathan: { damageType: 'magic', magicResist: 12, speedMult: 1.16, antiKite: 'pull', antiKiteCd: 5.4, antiKiteRange: 165, antiKiteDesc: 'Приливной захват притягивает цель (165)' },
        obsidian_scarab: { damageType: 'physical', magicResist: 4, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 6.4, antiKiteRange: 115, antiKiteDesc: 'Огненный таран скарабея' },
        sand_ifrit: { damageType: 'magic', magicResist: 12, speedMult: 1.14, ranged: true, attackRange: 135, projColor: '#f97316', antiKiteDesc: 'Огненные залпы (135) со срезом лечения' },
        gem_lavaworm: { damageType: 'magic', magicResist: 11, speedMult: 1.14, ranged: true, attackRange: 130, projColor: '#fb923c', antiKiteDesc: 'Лавовые залпы (130) и лужи магмы' },
        crystal_fox: { damageType: 'magic', magicResist: 7, speedMult: 1.12, antiKite: 'leap', antiKiteCd: 5.8, antiKiteRange: 118, antiKiteDesc: 'Быстрый ледяной бросок песца' },
        blizzard_spirit: { damageType: 'magic', magicResist: 12, speedMult: 1.14, ranged: true, attackRange: 125, projColor: '#38bdf8', antiKiteDesc: 'Ледяные стрелы (125) и аура холода' },
        ancient_wendigo: { damageType: 'physical', magicResist: 8, speedMult: 1.15, antiKite: 'leap', antiKiteCd: 5.4, antiKiteRange: 155, antiKiteDesc: 'Стремительный наскок (155) с вампиризмом' },
    };

    const ALL_MONSTER_IDS = Object.keys(MONSTER_DEFINITIONS);
    for (let i = 0; i < ALL_MONSTER_IDS.length; i++) {
        const mid = ALL_MONSTER_IDS[i];
        const mdef = MONSTER_DEFINITIONS[mid];
        if (!mdef.portrait) mdef.portrait = `assets/monsters/${mid}.jpg`;
        if (!mdef.icon) mdef.icon = `assets/monsters/icons/${mid}.jpg`;
        const prof = MONSTER_COMBAT_PROFILES[mid] || {};
        mdef.damageType = prof.damageType || 'physical';
        mdef.magicResist = prof.magicResist != null ? prof.magicResist : mdef.defense;
        mdef.moveSpeed = Math.round(mdef.moveSpeed * (1 + ((prof.speedMult || 1.14) - 1) * 0.6));
        mdef.aggroRadius = Math.round(mdef.aggroRadius * 1.12);
        mdef.ranged = Boolean(prof.ranged);
        if (prof.attackRange) mdef.attackRange = prof.attackRange;
        if (prof.projColor) mdef.projColor = prof.projColor;
        mdef.antiKite = prof.antiKite || null;
        mdef.antiKiteCd = prof.antiKiteCd || 6.0;
        mdef.antiKiteRange = prof.antiKiteRange || 140;
        mdef.antiKiteDesc = prof.antiKiteDesc || 'Разгон скорости при погоне';
    }

    const MONSTERS_BY_BIOME_THEMES = {
        fields: {
            classic: ['boar', 'griffin', 'manticore'],
            alt: ['thorn_hound', 'wandering_armor', 'steel_stormbird'],
        },
        forest: {
            classic: ['wolf', 'spider', 'ent'],
            alt: ['spore_crawler', 'ether_cat', 'gloom_leshy'],
        },
        mountains: {
            classic: ['troll', 'golem', 'wyvern'],
            alt: ['rune_shard', 'rune_gargoyle', 'rune_colossus'],
        },
        water: {
            classic: ['crab', 'hydra', 'kraken'],
            alt: ['storm_ray', 'abyss_siren', 'abyss_leviathan'],
        },
        desert: {
            classic: ['scorpion', 'basilisk', 'sandworm'],
            alt: ['obsidian_scarab', 'sand_ifrit', 'gem_lavaworm'],
        },
        ice: {
            classic: ['lynx', 'yeti', 'frost_titan'],
            alt: ['crystal_fox', 'blizzard_spirit', 'ancient_wendigo'],
        },
    };

    const MONSTERS_BY_BIOME = {
        fields: MONSTERS_BY_BIOME_THEMES.fields.classic.concat(MONSTERS_BY_BIOME_THEMES.fields.alt),
        forest: MONSTERS_BY_BIOME_THEMES.forest.classic.concat(MONSTERS_BY_BIOME_THEMES.forest.alt),
        mountains: MONSTERS_BY_BIOME_THEMES.mountains.classic.concat(MONSTERS_BY_BIOME_THEMES.mountains.alt),
        water: MONSTERS_BY_BIOME_THEMES.water.classic.concat(MONSTERS_BY_BIOME_THEMES.water.alt),
        desert: MONSTERS_BY_BIOME_THEMES.desert.classic.concat(MONSTERS_BY_BIOME_THEMES.desert.alt),
        ice: MONSTERS_BY_BIOME_THEMES.ice.classic.concat(MONSTERS_BY_BIOME_THEMES.ice.alt),
    };

    function getSkillDropChance(tier) {
        if (tier === 1) return 0.1;
        if (tier === 2) return 0.16;
        return 0.25;
    }

    class Monster {
        constructor(id, speciesId, x, y) {
            const def = MONSTER_DEFINITIONS[speciesId] || MONSTER_DEFINITIONS.boar;
            this.id = id;
            this.isMonster = true;
            this.speciesId = def.id;
            this.def = def;
            this.name = def.name;
            this.biome = def.biome;
            this.tier = def.tier;
            this.color = def.color;
            this.radius = def.radius;

            this.x = x;
            this.y = y;
            this.homeX = x;
            this.homeY = y;
            this.vx = 0;
            this.vy = 0;

            const baseRange = def.attackRange
                ? def.attackRange
                : def.trait === 'boulder_throw'
                ? 110
                : def.trait === 'ember_bolt'
                ? 125
                : 26 + def.tier * 3;
            this.stats = {
                maxHp: def.maxHp,
                attack: def.attack,
                defense: def.defense,
                magicResist: def.magicResist != null ? def.magicResist : def.defense,
                moveSpeed: def.moveSpeed,
                attackRange: baseRange,
                attackCooldown: def.attackCooldown,
                critChance: def.critChance,
            };

            this.hp = def.maxHp;
            this.shield = def.trait === 'ice_shield' ? 70 : 0;
            this.shieldCd = def.trait === 'ice_shield' ? 12 : 0;
            this.traitCd = 0;
            this.antiKiteCd = 0;
            this.chaseTimer = 0;
            this.attackCounter = 0;
            this.stoneFormUsed = false;
            this.auraTimer = 0.8;
            this.alive = true;
            this.stealthTimer = 0;
            this.burrowTimer = 0;
            this.target = null;
            this.returning = false;
            this.timeSinceDamaged = 10;
            this.attackTimer = ArenaSim.Utils.rand(0.1, 0.5);
            this.hitFlash = 0;
            this.zoneDamageAcc = 0;

            this.slowTimer = 0;
            this.slowMoveMult = 1;
            this.slowAttackMult = 1;
            this.rootTimer = 0;
            this.stunTimer = 0;
            this.markTimer = 0;
            this.markAmp = 0;
            this.blindTimer = 0;
            this.blindMissChance = 0;
            this.armorBreakTimer = 0;
            this.armorBreakPct = 0;
            this.weakenTimer = 0;
            this.weakenPct = 0;

            this.poisonTimer = 0;
            this.poisonDps = 0;
            this.poisonSource = null;
            this.poisonLabel = 'Яд';
            this.poisonAcc = 0;

            this.bleedTimer = 0;
            this.bleedDps = 0;
            this.bleedSource = null;
            this.bleedLabel = 'Кровотечение';
            this.bleedAcc = 0;

            this.wanderAngle = ArenaSim.Utils.rand(0, Math.PI * 2);
            this.wanderTimer = ArenaSim.Utils.rand(1.2, 3.0);
        }

        getEffectiveDefense() {
            const breakMult = this.armorBreakTimer > 0 ? Math.max(0, 1 - this.armorBreakPct) : 1;
            return this.stats.defense * breakMult;
        }

        getEffectiveMagicResist() {
            const breakMult = this.armorBreakTimer > 0 ? Math.max(0, 1 - this.armorBreakPct) : 1;
            return this.stats.magicResist * breakMult;
        }

        applySlow(duration, moveMult, attackMult) {
            this.slowTimer = Math.max(this.slowTimer, duration);
            this.slowMoveMult = Math.min(this.slowMoveMult, moveMult);
            this.slowAttackMult = Math.max(this.slowAttackMult, attackMult);
        }

        applyRoot(duration) {
            this.rootTimer = Math.max(this.rootTimer, duration);
        }

        applyStun(duration) {
            this.stunTimer = Math.max(this.stunTimer, duration);
        }

        applyArmorBreak(duration, pct) {
            this.armorBreakTimer = Math.max(this.armorBreakTimer, duration);
            this.armorBreakPct = Math.max(this.armorBreakPct, pct);
        }

        applyWeaken(duration, pct) {
            this.weakenTimer = Math.max(this.weakenTimer, duration);
            this.weakenPct = Math.max(this.weakenPct, pct);
        }

        applyMark(duration, amp) {
            this.markTimer = Math.max(this.markTimer, duration);
            this.markAmp = Math.max(this.markAmp, amp);
        }

        applyBlind(duration, missChance) {
            this.blindTimer = Math.max(this.blindTimer, duration);
            this.blindMissChance = Math.max(this.blindMissChance, missChance);
        }

        applyPoison(source, dps, duration, _healCut, label) {
            const skillLabel = label || 'Ядовитый клинок';
            const skillAmp = source && source.getTotalSkillDamageBonus
                ? 1 + source.getTotalSkillDamageBonus(skillLabel)
                : 1;
            const reaperAmp = source && source.getSubclassId && source.getSubclassId() === 'reaper' ? 1.22 : 1;
            this.poisonTimer = Math.max(this.poisonTimer, duration);
            this.poisonDps = Math.max(this.poisonDps, dps * skillAmp * reaperAmp);
            this.poisonSource = source;
            this.poisonLabel = skillLabel;
        }

        applyBleed(source, dps, duration, label) {
            const skillLabel = label || 'Кровавый разрез';
            const skillAmp = source && source.getTotalSkillDamageBonus
                ? 1 + source.getTotalSkillDamageBonus(skillLabel)
                : 1;
            const reaperAmp = source && source.getSubclassId && source.getSubclassId() === 'reaper' ? 1.22 : 1;
            this.bleedTimer = Math.max(this.bleedTimer, duration);
            this.bleedDps = Math.max(this.bleedDps, dps * skillAmp * reaperAmp);
            this.bleedSource = source;
            this.bleedLabel = skillLabel;
        }

        takeDamage(amount, attacker, world, sourceLabel, options) {
            if (!this.alive || amount <= 0) return 0;
            const opts = options || {};

            if (this.def.trait === 'phase_shift' && !opts.isReflect && this.traitCd <= 0 && attacker && attacker.alive && !attacker.isMonster && world) {
                this.traitCd = 4.5;
                const dx = this.x - attacker.x;
                const dy = this.y - attacker.y;
                const d = Math.hypot(dx, dy) || 1;
                const tx = ArenaSim.Utils.clamp(attacker.x - (dx / d) * 32, this.radius + 10, world.size - this.radius - 10);
                const ty = ArenaSim.Utils.clamp(attacker.y - (dy / d) * 32, this.radius + 10, world.size - this.radius - 10);
                world.addEffect({ type: 'dash', x1: this.x, y1: this.y, x2: tx, y2: ty, color: '#c084fc', duration: 0.25 });
                this.x = tx;
                this.y = ty;
                world.addEffect({ type: 'floatText', x: this.x, y: this.y - 14, text: 'Фаза!', color: '#a855f7', duration: 0.65 });
                return 0;
            }

            const amp = this.markTimer > 0 ? 1 + this.markAmp : 1;
            let rawAmt = amount * amp;
            let didParry = false;
            if (this.def.trait === 'parry' && !opts.isReflect && this.traitCd <= 0 && attacker && attacker.alive) {
                this.traitCd = 5.0;
                rawAmt *= 0.45;
                didParry = true;
            }

            let dmg = Math.max(1, Math.round(rawAmt));
            let remaining = dmg;

            if (this.shield > 0) {
                const hadShield = this.shield;
                const absorbed = Math.min(this.shield, remaining);
                this.shield -= absorbed;
                remaining -= absorbed;
                if (hadShield > 0 && this.shield <= 0 && this.def.trait === 'ice_shield' && world) {
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: 84,
                        color: '#38bdf8',
                        duration: 0.36,
                    });
                    const nearby = world.findEnemiesInRadius(this, 84);
                    for (let i = 0; i < nearby.length; i++) {
                        const ch = nearby[i];
                        if (!ch.alive || ch.burrowTimer > 0) continue;
                        ch.takeDamage(Math.max(4, Math.round(this.stats.attack * 0.65)), null, world, this.name, {
                            isMelee: false,
                            fromMonster: true,
                        });
                        if (ch.alive) ch.applySlow(1.8, 0.72, 1.15);
                    }
                }
            }

            if (remaining > 0) {
                this.hp -= remaining;
            }
            this.hitFlash = 0.16;
            if (sourceLabel !== 'Опасная зона') {
                this.timeSinceDamaged = 0;
            }

            if (this.def.trait === 'stone_form' && !this.stoneFormUsed && this.hp > 0 && this.hp < this.stats.maxHp * 0.5) {
                this.stoneFormUsed = true;
                this.shield = Math.max(this.shield, 55);
                this.hp = Math.min(this.stats.maxHp, this.hp + 12);
                if (world) {
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: this.radius + 22, color: '#22d3ee', duration: 0.4 });
                }
            }

            if (didParry && attacker && attacker.alive && world) {
                const counterDmg = Math.max(4, Math.round(this.stats.attack * 0.75));
                attacker.takeDamage(counterDmg, null, world, this.name, { isMelee: true, isReflect: true, fromMonster: true });
                world.addEffect({ type: 'floatText', x: this.x, y: this.y - 14, text: 'Пари!', color: '#cbd5e1', duration: 0.55 });
            }

            if (this.def.trait === 'thorns' && !opts.isReflect && attacker && attacker.alive && world) {
                const reflDmg = Math.max(1, Math.round(dmg * 0.18));
                attacker.takeDamage(reflDmg, null, world, this.name, { isReflect: true, fromMonster: true });
            }

            if (!this.returning && attacker && attacker.alive && !attacker.isMonster && attacker.stealthTimer <= 0 && (attacker.burrowTimer || 0) <= 0) {
                this.target = attacker;
            }

            if (this.hp <= 0) {
                this.hp = 0;
                this.alive = false;
                this.target = null;
                if (this.def.trait === 'shard_burst' && world) {
                    const blastRadius = 78;
                    const blastDmg = Math.max(6, Math.round(this.stats.attack * 1.4));
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: blastRadius, color: '#06b6d4', duration: 0.35 });
                    const nearby = world.findEnemiesInRadius(this, blastRadius);
                    for (let i = 0; i < nearby.length; i++) {
                        const ch = nearby[i];
                        if (ch.alive && ch.burrowTimer <= 0) {
                            ch.takeDamage(blastDmg, null, world, this.name, { isMelee: false, isReflect: true, fromMonster: true });
                        }
                    }
                }
                world.onMonsterDeath(this, attacker, sourceLabel);
            }
            return dmg;
        }

        triggerAntiKite(target, dist, world) {
            if (!target || !target.alive || !this.def.antiKite) return false;
            const kind = this.def.antiKite;
            const dmgType = this.def.damageType || 'physical';
            this.antiKiteCd = this.def.antiKiteCd || 6.0;
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const d = dist || Math.hypot(dx, dy) || 1;
            const ux = dx / d;
            const uy = dy / d;

            if (kind === 'leap') {
                const startX = this.x;
                const startY = this.y;
                const maxStep = this.def.antiKiteRange || 140;
                const step = Math.min(Math.max(0, d - this.radius - target.radius - 4), maxStep);
                if (step > 8) {
                    this.x = ArenaSim.Utils.clamp(this.x + ux * step, this.radius + 8, world.size - this.radius - 8);
                    this.y = ArenaSim.Utils.clamp(this.y + uy * step, this.radius + 8, world.size - this.radius - 8);
                    world.addEffect({ type: 'dash', x1: startX, y1: startY, x2: this.x, y2: this.y, color: this.color, duration: 0.26 });
                }
                const newD = Math.hypot(target.x - this.x, target.y - this.y);
                if (newD <= this.stats.attackRange + this.radius + target.radius + 14) {
                    const effDef = dmgType === 'magic' && target.getEffectiveMagicResist ? target.getEffectiveMagicResist() : target.getEffectiveDefense();
                    const mit = 100 / (100 + effDef * 3.2);
                    const hitDmg = Math.max(2, Math.round(this.stats.attack * 0.85 * mit));
                    target.takeDamage(hitDmg, null, world, this.name, { isMelee: true, fromMonster: true, damageType: dmgType });
                    if (target.alive && target.applySlow) target.applySlow(1.2, 0.78, 1.1);
                }
                return true;
            }

            if (kind === 'pull') {
                world.addEffect({ type: 'beam', x1: this.x, y1: this.y, x2: target.x, y2: target.y, color: this.color, duration: 0.28 });
                target.x = ArenaSim.Utils.clamp(target.x - ux * (d * 0.42), target.radius + 8, world.size - target.radius - 8);
                target.y = ArenaSim.Utils.clamp(target.y - uy * (d * 0.42), target.radius + 8, world.size - target.radius - 8);
                const effDef = dmgType === 'magic' && target.getEffectiveMagicResist ? target.getEffectiveMagicResist() : target.getEffectiveDefense();
                const mit = 100 / (100 + effDef * 3.2);
                const hitDmg = Math.max(2, Math.round(this.stats.attack * 0.75 * mit));
                target.takeDamage(hitDmg, null, world, this.name, { isMelee: false, fromMonster: true, damageType: dmgType });
                if (target.alive) {
                    if (this.speciesId === 'spider' || this.speciesId === 'ent') {
                        target.applyRoot(1.1);
                    } else {
                        target.applySlow(1.6, 0.72, 1.12);
                    }
                }
                return true;
            }

            if (kind === 'throw') {
                const effDef = dmgType === 'magic' && target.getEffectiveMagicResist ? target.getEffectiveMagicResist() : target.getEffectiveDefense();
                const mit = 100 / (100 + effDef * 3.2);
                const hitDmg = Math.max(2, Math.round(this.stats.attack * 0.88 * mit));
                const spd = 345;
                world.spawnProjectile({
                    owner: this,
                    fromMonster: true,
                    x: this.x,
                    y: this.y,
                    vx: ux * spd,
                    vy: uy * spd,
                    radius: 5.5,
                    damage: hitDmg,
                    isCrit: false,
                    damageType: dmgType,
                    color: this.color,
                    maxDistance: 225,
                    skillName: this.name,
                    aoeRadius: this.tier >= 3 ? 52 : 0,
                    stunDuration: this.tier >= 2 ? 0.45 : 0,
                });
                return true;
            }
            return false;
        }

        applyHitEffects(target, applied, world) {
            if (!target || !target.alive) return;
            const dmgType = this.def.damageType || 'physical';
            if (this.def.trait === 'frost_hunger' && applied > 0 && this.hp < this.stats.maxHp) {
                this.hp = Math.min(this.stats.maxHp, this.hp + Math.max(2, Math.round(applied * 0.25)));
            }
            if (this.def.trait === 'poison') {
                target.applyPoison(null, 3.6, 3.0, 0.25);
            } else if (this.def.trait === 'light_poison') {
                target.applyPoison(null, 2.2, 2.5, 0.2);
            } else if (this.def.trait === 'spores') {
                target.applyPoison(null, 2.4, 3.0, 0.25);
                target.applySlow(2.0, 0.86, 1.24);
            } else if (this.def.trait === 'ember_bolt') {
                target.applyPoison(null, 2.4, 3.0, 0.35);
            } else if (this.def.trait === 'bleed' || this.def.trait === 'burn') {
                target.applyBleed(null, this.def.trait === 'burn' ? 2.6 : 3.5, 3.0);
            } else if (this.def.trait === 'blind') {
                target.applyBlind(1.4, 0.28);
            } else if (this.def.trait === 'chill' || this.def.trait === 'hydra_regen') {
                target.applySlow(1.5, 0.8, 1.12);
            } else if (this.def.trait === 'frost_bite') {
                target.applySlow(1.8, 0.76, 1.15);
            }
            if (this.def.trait === 'undertow' && this.traitCd <= 0 && target.alive) {
                this.traitCd = 4.5;
                const pdx = this.x - target.x;
                const pdy = this.y - target.y;
                target.x = ArenaSim.Utils.clamp(target.x + pdx * 0.35, target.radius, world.size - target.radius);
                target.y = ArenaSim.Utils.clamp(target.y + pdy * 0.35, target.radius, world.size - target.radius);
                if (target.applyArmorBreak) target.applyArmorBreak(3.0, 0.2);
                world.addEffect({ type: 'ring', x: target.x, y: target.y, maxRadius: target.radius + 20, color: '#4f46e5', duration: 0.3 });
            }
            if (this.def.trait === 'magma_pool' && this.traitCd <= 0) {
                this.traitCd = 4.2;
                world.spawnFireZone({
                    owner: this,
                    fromMonster: true,
                    kind: 'magma',
                    damageType: 'magic',
                    x: target.x,
                    y: target.y,
                    radius: 46,
                    dps: 8.5,
                    ttl: 3.0,
                    tickTimer: 0.25,
                    skillName: this.name,
                });
            }
            if (this.def.trait === 'shock' && this.attackCounter % 3 === 0) {
                const nearby = world.findEnemiesInRadius(this, 130);
                let second = null;
                let bestSq = 95 * 95;
                for (let i = 0; i < nearby.length; i++) {
                    const ch = nearby[i];
                    if (ch === target || !ch.alive || ch.burrowTimer > 0) continue;
                    const dSq = ArenaSim.Utils.distSq(target.x, target.y, ch.x, ch.y);
                    if (dSq <= bestSq) {
                        bestSq = dSq;
                        second = ch;
                    }
                }
                if (second) {
                    const arcDmg = Math.max(3, Math.round(applied * 0.65));
                    second.takeDamage(arcDmg, null, world, this.name, { isMelee: false, fromMonster: true, damageType: dmgType });
                    world.addEffect({ type: 'lightning', x1: target.x, y1: target.y, x2: second.x, y2: second.y, color: '#38bdf8', duration: 0.24 });
                }
            }
        }

        attackTarget(target, world) {
            if (!target || !target.alive || (target.burrowTimer || 0) > 0) return;
            if (this.blindTimer > 0 && Math.random() < this.blindMissChance) {
                world.addEffect({
                    type: 'floatText',
                    x: this.x,
                    y: this.y - 12,
                    text: 'Промах',
                    color: '#64748b',
                    duration: 0.55,
                });
                return;
            }

            this.attackCounter += 1;
            this.chaseTimer = 0;
            const dreadDebuff = world.getDreadAuraDebuff(this);
            const weakenMult = this.weakenTimer > 0 ? Math.max(0.25, 1 - this.weakenPct) : 1;
            let hungerMult = 1;
            if (this.def.trait === 'frost_hunger') {
                const tMax = target.isMonster ? target.stats.maxHp : target.getMaxHp();
                const missing = Math.max(0, 1 - target.hp / Math.max(1, tMax));
                hungerMult = 1 + missing * 0.35;
            }
            const raw = this.stats.attack * hungerMult * (1 - dreadDebuff) * weakenMult * ArenaSim.Utils.rand(0.9, 1.12);
            const isCrit = Math.random() < this.stats.critChance;
            const dmgRaw = Math.round(raw * (isCrit ? 1.5 : 1));
            const dmgType = this.def.damageType || 'physical';
            const armorPen = this.def.trait === 'pierce' ? 0.35 : this.def.trait === 'sand_quake' ? 0.25 : 0;
            const baseTargetDef = dmgType === 'magic' && target.getEffectiveMagicResist
                ? target.getEffectiveMagicResist()
                : target.getEffectiveDefense();
            const effDef = baseTargetDef * (1 - armorPen);
            const mitigation = 100 / (100 + effDef * 3.2);
            const finalDmg = Math.max(2, Math.round(dmgRaw * mitigation));

            const distToTarget = Math.hypot(target.x - this.x, target.y - this.y);
            if (this.def.trait === 'boulder_throw' && distToTarget > 48) {
                const dx = target.x - this.x;
                const dy = target.y - this.y;
                const d = distToTarget || 1;
                const spd = 335;
                world.spawnProjectile({
                    owner: this,
                    fromMonster: true,
                    x: this.x,
                    y: this.y,
                    vx: (dx / d) * spd,
                    vy: (dy / d) * spd,
                    radius: 6,
                    damage: finalDmg,
                    isCrit,
                    damageType: dmgType,
                    color: '#22d3ee',
                    maxDistance: 185,
                    skillName: this.name,
                    aoeRadius: 55,
                    stunDuration: 0.45,
                });
                return;
            }
            if (this.def.trait === 'ember_bolt' && distToTarget > 42) {
                const dx = target.x - this.x;
                const dy = target.y - this.y;
                const d = distToTarget || 1;
                const spd = 375;
                world.spawnProjectile({
                    owner: this,
                    fromMonster: true,
                    x: this.x,
                    y: this.y,
                    vx: (dx / d) * spd,
                    vy: (dy / d) * spd,
                    radius: 4.5,
                    damage: finalDmg,
                    isCrit,
                    damageType: 'magic',
                    color: '#f97316',
                    maxDistance: 175,
                    skillName: this.name,
                    poisonDps: 2.4,
                    poisonDuration: 3.0,
                    healCut: 0.35,
                });
                return;
            }
            if (this.def.ranged && distToTarget > 38) {
                const dx = target.x - this.x;
                const dy = target.y - this.y;
                const d = distToTarget || 1;
                const spd = 370;
                world.spawnProjectile({
                    owner: this,
                    fromMonster: true,
                    x: this.x,
                    y: this.y,
                    vx: (dx / d) * spd,
                    vy: (dy / d) * spd,
                    radius: 4.5,
                    damage: finalDmg,
                    isCrit,
                    damageType: dmgType,
                    color: this.def.projColor || this.color,
                    maxDistance: this.stats.attackRange + 60,
                    skillName: this.name,
                });
                return;
            }

            const applied = target.takeDamage(finalDmg, null, world, this.name, {
                isMelee: true,
                isBasicAttack: true,
                fromMonster: true,
                damageType: dmgType,
            });

            this.applyHitEffects(target, applied, world);

            if (this.def.trait === 'steel_gale') {
                const galeRadius = 72;
                world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: galeRadius, color: '#cbd5e1', duration: 0.3 });
                const nearby = world.findEnemiesInRadius(this, galeRadius);
                for (let i = 0; i < nearby.length; i++) {
                    const ch = nearby[i];
                    if (!ch.alive || ch.burrowTimer > 0) continue;
                    if (ch !== target) {
                        ch.takeDamage(Math.max(2, Math.round(finalDmg * 0.5)), null, world, this.name, { isMelee: false, fromMonster: true });
                    }
                    if (ch.alive) {
                        ch.applyBleed(null, 2.8, 2.5);
                        const dx = ch.x - this.x;
                        const dy = ch.y - this.y;
                        const d = Math.hypot(dx, dy) || 1;
                        ch.x = ArenaSim.Utils.clamp(ch.x + (dx / d) * 26, ch.radius, world.size - ch.radius);
                        ch.y = ArenaSim.Utils.clamp(ch.y + (dy / d) * 26, ch.radius, world.size - ch.radius);
                    }
                }
            }

            if (this.def.trait === 'tidal_wave' && this.traitCd <= 0) {
                this.traitCd = 4.0;
                this.shield = Math.max(this.shield, 45);
                const waveRadius = 78;
                world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: waveRadius, color: '#38bdf8', duration: 0.35 });
                const nearby = world.findEnemiesInRadius(this, waveRadius);
                for (let i = 0; i < nearby.length; i++) {
                    const ch = nearby[i];
                    if (!ch.alive || ch.burrowTimer > 0) continue;
                    if (ch !== target) {
                        ch.takeDamage(Math.max(2, Math.round(finalDmg * 0.55)), null, world, this.name, { isMelee: false, fromMonster: true });
                    }
                    if (ch.alive) {
                        ch.applySlow(1.6, 0.75, 1.15);
                        const dx = ch.x - this.x;
                        const dy = ch.y - this.y;
                        const d = Math.hypot(dx, dy) || 1;
                        ch.x = ArenaSim.Utils.clamp(ch.x + (dx / d) * 26, ch.radius, world.size - ch.radius);
                        ch.y = ArenaSim.Utils.clamp(ch.y + (dy / d) * 26, ch.radius, world.size - ch.radius);
                    }
                }
            }

            if (this.def.trait === 'sand_quake') {
                const quakeRadius = 70;
                world.addEffect({
                    type: 'ring',
                    x: this.x,
                    y: this.y,
                    maxRadius: quakeRadius,
                    color: '#d97706',
                    duration: 0.32,
                });
                const nearby = world.findEnemiesInRadius(this, quakeRadius);
                for (let i = 0; i < nearby.length; i++) {
                    const ch = nearby[i];
                    if (!ch.alive || ch.burrowTimer > 0) continue;
                    if (ch !== target) {
                        ch.takeDamage(Math.max(2, Math.round(finalDmg * 0.4)), null, world, this.name, {
                            isMelee: false,
                            fromMonster: true,
                        });
                    }
                    if (ch.alive) {
                        const dx = ch.x - this.x;
                        const dy = ch.y - this.y;
                        const d = Math.hypot(dx, dy) || 1;
                        ch.x = ArenaSim.Utils.clamp(ch.x + (dx / d) * 20, ch.radius, world.size - ch.radius);
                        ch.y = ArenaSim.Utils.clamp(ch.y + (dy / d) * 20, ch.radius, world.size - ch.radius);
                    }
                }
            }

            if (this.def.trait === 'ice_shield') {
                const frostRadius = 68;
                world.addEffect({
                    type: 'ring',
                    x: this.x,
                    y: this.y,
                    maxRadius: frostRadius,
                    color: '#60a5fa',
                    duration: 0.3,
                });
                const nearby = world.findEnemiesInRadius(this, frostRadius);
                for (let i = 0; i < nearby.length; i++) {
                    const ch = nearby[i];
                    if (!ch.alive || ch.burrowTimer > 0) continue;
                    if (ch !== target) {
                        ch.takeDamage(Math.max(2, Math.round(finalDmg * 0.4)), null, world, this.name, {
                            isMelee: false,
                            fromMonster: true,
                        });
                    }
                    if (ch.alive) ch.applySlow(1.6, 0.78, 1.12);
                }
            }

            if (this.def.trait === 'splash') {
                const splashRadius = 68;
                world.addEffect({
                    type: 'ring',
                    x: this.x,
                    y: this.y,
                    maxRadius: splashRadius,
                    color: '#0284c7',
                    duration: 0.32,
                });
                const nearby = world.findEnemiesInRadius(this, splashRadius);
                for (let i = 0; i < nearby.length; i++) {
                    const ch = nearby[i];
                    if (ch.burrowTimer > 0) continue;
                    if (ch === target) {
                        ch.applySlow(2.0, 0.72, 1.15);
                    } else if (ch.alive) {
                        ch.takeDamage(Math.max(2, Math.round(finalDmg * 0.55)), null, world, this.name, {
                            isMelee: false,
                            fromMonster: true,
                        });
                        if (ch.alive) ch.applySlow(1.8, 0.75, 1.15);
                    }
                }
            }

            world.addEffect({
                type: 'slash',
                x1: this.x,
                y1: this.y,
                x2: target.x,
                y2: target.y,
                color: this.tier === 3 ? '#dc2626' : '#64748b',
                width: this.tier === 3 ? 2.6 : 1.6,
                duration: 0.16,
            });
        }

        update(dt, world) {
            if (!this.alive) return;

            if (this.attackTimer > 0) this.attackTimer -= dt;
            if (this.traitCd > 0) this.traitCd = Math.max(0, this.traitCd - dt);
            if (this.antiKiteCd > 0) this.antiKiteCd = Math.max(0, this.antiKiteCd - dt);
            if (this.hitFlash > 0) this.hitFlash -= dt;
            if (this.rootTimer > 0) this.rootTimer = Math.max(0, this.rootTimer - dt);
            if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
            if (this.markTimer > 0) {
                this.markTimer -= dt;
                if (this.markTimer <= 0) {
                    this.markTimer = 0;
                    this.markAmp = 0;
                }
            }
            if (this.blindTimer > 0) {
                this.blindTimer -= dt;
                if (this.blindTimer <= 0) {
                    this.blindTimer = 0;
                    this.blindMissChance = 0;
                }
            }
            if (this.armorBreakTimer > 0) {
                this.armorBreakTimer -= dt;
                if (this.armorBreakTimer <= 0) {
                    this.armorBreakTimer = 0;
                    this.armorBreakPct = 0;
                }
            }
            if (this.weakenTimer > 0) {
                this.weakenTimer -= dt;
                if (this.weakenTimer <= 0) {
                    this.weakenTimer = 0;
                    this.weakenPct = 0;
                }
            }
            if (this.slowTimer > 0) {
                this.slowTimer -= dt;
                if (this.slowTimer <= 0) {
                    this.slowTimer = 0;
                    this.slowMoveMult = 1;
                    this.slowAttackMult = 1;
                }
            }

            if (this.def.trait === 'regen' && this.hp < this.stats.maxHp) {
                this.hp = Math.min(this.stats.maxHp, this.hp + 4.0 * dt);
            } else if (this.def.trait === 'hydra_regen' && this.hp < this.stats.maxHp) {
                this.hp = Math.min(this.stats.maxHp, this.hp + 2.2 * dt);
            }

            if (this.def.trait === 'soul_drain') {
                this.auraTimer -= dt;
                if (this.auraTimer <= 0) {
                    this.auraTimer = 2.5;
                    if (this.target && this.target.alive) {
                        const nearby = world.findEnemiesInRadius(this, 85);
                        let drained = 0;
                        if (nearby.length > 0) {
                            world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: 85, color: '#a855f7', duration: 0.35 });
                        }
                        for (let i = 0; i < nearby.length; i++) {
                            const ch = nearby[i];
                            if (!ch.alive || ch.burrowTimer > 0) continue;
                            drained += ch.takeDamage(6, null, world, this.name, { isMelee: false, fromMonster: true });
                        }
                        if (drained > 0 && this.hp < this.stats.maxHp) {
                            this.hp = Math.min(this.stats.maxHp, this.hp + Math.round(drained * 0.8));
                        }
                    }
                }
            } else if (this.def.trait === 'blizzard_aura') {
                this.auraTimer -= dt;
                if (this.auraTimer <= 0) {
                    this.auraTimer = 0.8;
                    const nearby = world.findEnemiesInRadius(this, 88);
                    for (let i = 0; i < nearby.length; i++) {
                        if (nearby[i].alive && nearby[i].burrowTimer <= 0) {
                            nearby[i].applySlow(1.0, 0.82, 1.12);
                        }
                    }
                }
            }

            if (this.def.trait === 'ice_shield') {
                this.shieldCd -= dt;
                if (this.shieldCd <= 0) {
                    this.shield = Math.max(this.shield, 70);
                    this.shieldCd = 12;
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: this.radius + 18,
                        color: '#38bdf8',
                        duration: 0.35,
                    });
                }
            }

            if (this.poisonTimer > 0) {
                this.poisonTimer -= dt;
                this.poisonAcc += this.poisonDps * dt;
                if (this.poisonAcc >= 1) {
                    const dmg = Math.floor(this.poisonAcc);
                    this.poisonAcc -= dmg;
                    const attacker = this.poisonSource && this.poisonSource.alive ? this.poisonSource : null;
                    const label = this.poisonLabel || 'Ядовитый клинок';
                    const applied = this.takeDamage(dmg, attacker, world, label);
                    if (this.poisonSource && this.poisonSource.recordDamage) {
                        this.poisonSource.recordDamage(label, applied, true);
                    }
                    if (!this.alive) return;
                }
                if (this.poisonTimer <= 0) {
                    this.poisonTimer = 0;
                    this.poisonDps = 0;
                    this.poisonSource = null;
                    this.poisonAcc = 0;
                }
            }

            if (this.bleedTimer > 0) {
                this.bleedTimer -= dt;
                const movingMult = Math.hypot(this.vx, this.vy) > 4 ? 1.5 : 1;
                this.bleedAcc += this.bleedDps * movingMult * dt;
                if (this.bleedAcc >= 1) {
                    const dmg = Math.floor(this.bleedAcc);
                    this.bleedAcc -= dmg;
                    const attacker = this.bleedSource && this.bleedSource.alive ? this.bleedSource : null;
                    const label = this.bleedLabel || 'Кровавый разрез';
                    const applied = this.takeDamage(dmg, attacker, world, label);
                    if (this.bleedSource && this.bleedSource.recordDamage) {
                        this.bleedSource.recordDamage(label, applied, true);
                    }
                    if (!this.alive) return;
                }
                if (this.bleedTimer <= 0) {
                    this.bleedTimer = 0;
                    this.bleedDps = 0;
                    this.bleedSource = null;
                    this.bleedAcc = 0;
                }
            }

            const outsideZone = !world.isInsideSafeZone(this.x, this.y);
            if (outsideZone) {
                this.zoneDamageAcc += world.getCurrentZoneDps() * 1.15 * dt;
                if (this.zoneDamageAcc >= 1) {
                    const dmg = Math.floor(this.zoneDamageAcc);
                    this.zoneDamageAcc -= dmg;
                    this.takeDamage(dmg, null, world, 'Опасная зона', { damageType: 'true' });
                    if (!this.alive) return;
                }
            } else {
                this.zoneDamageAcc = 0;
            }

            this.timeSinceDamaged += dt;

            if (this.stunTimer > 0) {
                this.vx = 0;
                this.vy = 0;
                return;
            }

            const distHome = Math.hypot(this.x - this.homeX, this.y - this.homeY);
            if (this.returning) {
                this.target = null;
                this.chaseTimer = 0;
                if (distHome <= 130) {
                    this.returning = false;
                }
                if (this.returning && this.hp < this.stats.maxHp && this.timeSinceDamaged >= 2.5) {
                    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.08 * dt);
                }
            } else {
                if (this.target) {
                    const distTarget = Math.hypot(this.target.x - this.x, this.target.y - this.y);
                    if (
                        !this.target.alive ||
                        this.target.stealthTimer > 0 ||
                        (this.target.burrowTimer || 0) > 0 ||
                        distTarget > 450 ||
                        distHome > 660
                    ) {
                        this.target = null;
                        this.chaseTimer = 0;
                        if (distHome > 260) {
                            this.returning = true;
                            if (world && !world.fastMode) {
                                world.addEffect({
                                    type: 'floatText',
                                    x: this.x,
                                    y: this.y - this.radius - 10,
                                    text: 'Возврат',
                                    color: '#93c5fd',
                                    duration: 0.75,
                                });
                            }
                        }
                    }
                }

                if (!this.target && !this.returning) {
                    if (distHome <= 220 && this.hp < this.stats.maxHp && this.timeSinceDamaged >= 5.0) {
                        this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.04 * dt);
                    }
                    const aggroSq = this.def.aggroRadius * this.def.aggroRadius;
                    let nearest = null;
                    let bestSq = aggroSq;
                    for (let i = 0; i < world.aliveCharacters.length; i++) {
                        const ch = world.aliveCharacters[i];
                        if (!ch.alive || ch.stealthTimer > 0 || (ch.burrowTimer || 0) > 0) continue;
                        const dSq = ArenaSim.Utils.distSq(this.x, this.y, ch.x, ch.y);
                        if (dSq < bestSq) {
                            bestSq = dSq;
                            nearest = ch;
                        }
                    }
                    if (nearest) this.target = nearest;
                }
            }

            let moveX = 0;
            let moveY = 0;

            if (this.target && this.target.alive) {
                const dx = this.target.x - this.x;
                const dy = this.target.y - this.y;
                const d = Math.hypot(dx, dy) || 1;
                const engage = this.stats.attackRange + this.radius + this.target.radius;
                if (d <= engage) {
                    this.chaseTimer = 0;
                    if (this.attackTimer <= 0) {
                        this.attackTarget(this.target, world);
                        const cd = this.stats.attackCooldown * (this.slowTimer > 0 ? this.slowAttackMult : 1);
                        this.attackTimer = Math.max(0.45, cd);
                    }
                } else {
                    this.chaseTimer += dt;
                    if (
                        d > engage + 12 &&
                        d <= 230 &&
                        this.antiKiteCd <= 0 &&
                        this.def.antiKite &&
                        this.rootTimer <= 0
                    ) {
                        this.triggerAntiKite(this.target, d, world);
                    }
                    moveX = dx / d;
                    moveY = dy / d;
                }
            } else if (this.returning || distHome > 210) {
                const dx = this.homeX - this.x;
                const dy = this.homeY - this.y;
                const d = Math.hypot(dx, dy) || 1;
                moveX = dx / d;
                moveY = dy / d;
            } else {
                this.wanderTimer -= dt;
                if (this.wanderTimer <= 0) {
                    this.wanderAngle += ArenaSim.Utils.rand(-1.5, 1.5);
                    this.wanderTimer = ArenaSim.Utils.rand(1.2, 3.0);
                }
                moveX = Math.cos(this.wanderAngle) * 0.55;
                moveY = Math.sin(this.wanderAngle) * 0.55;
            }

            if (this.rootTimer <= 0) {
                const mag = Math.hypot(moveX, moveY);
                if (mag > 0.001) {
                    const moveMult = this.returning
                        ? 1.35
                        : this.target && this.chaseTimer >= 2.0
                        ? this.def.tier === 3
                            ? 1.24
                            : 1.16
                        : 1;
                    const speed = this.stats.moveSpeed * moveMult * (this.slowTimer > 0 ? this.slowMoveMult : 1);
                    this.vx = (moveX / mag) * speed;
                    this.vy = (moveY / mag) * speed;
                    const nextX = ArenaSim.Utils.clamp(this.x + this.vx * dt, this.radius + 10, world.size - this.radius - 10);
                    const nextY = ArenaSim.Utils.clamp(this.y + this.vy * dt, this.radius + 10, world.size - this.radius - 10);
                    const goingHome = this.returning || (!this.target && distHome > 210);
                    if (this.target || goingHome || world.biomeMap.getBiomeIdAt(nextX, nextY) === this.biome) {
                        this.x = nextX;
                        this.y = nextY;
                    } else {
                        this.vx = 0;
                        this.vy = 0;
                        this.wanderAngle += Math.PI * 0.75;
                    }
                } else {
                    this.vx = 0;
                    this.vy = 0;
                }
            } else {
                this.vx = 0;
                this.vy = 0;
            }
        }
    }

    function getTierWeightsForProgress(progressOrWeights) {
        if (progressOrWeights && typeof progressOrWeights === 'object' && progressOrWeights[1] != null) {
            return progressOrWeights;
        }
        const p = typeof progressOrWeights === 'number' ? progressOrWeights : 0;
        if (p < 0.3) return { 1: 0.68, 2: 0.24, 3: 0.08 };
        if (p < 0.6) return { 1: 0.42, 2: 0.38, 3: 0.2 };
        return { 1: 0.22, 2: 0.42, 3: 0.36 };
    }

    function pickSpeciesForBiome(biomeId, dominantTheme, progressOrWeights) {
        const themes = MONSTERS_BY_BIOME_THEMES[biomeId] || MONSTERS_BY_BIOME_THEMES.fields;
        let list;
        if (dominantTheme === 'classic' || dominantTheme === 'alt') {
            const useDominant = Math.random() < 0.75;
            const chosenTheme = useDominant ? dominantTheme : dominantTheme === 'classic' ? 'alt' : 'classic';
            list = themes[chosenTheme];
        } else {
            list = MONSTERS_BY_BIOME[biomeId] || MONSTERS_BY_BIOME.fields;
        }
        const tierWeights = getTierWeightsForProgress(progressOrWeights);
        const weights = list.map((id) => {
            const t = MONSTER_DEFINITIONS[id].tier;
            return tierWeights[t] != null ? tierWeights[t] : 0.2;
        });
        const total = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        for (let i = 0; i < list.length; i++) {
            r -= weights[i];
            if (r <= 0) return list[i];
        }
        return list[0];
    }

    ArenaSim.Monsters = {
        definitions: MONSTER_DEFINITIONS,
        allIds: ALL_MONSTER_IDS,
        byBiome: MONSTERS_BY_BIOME,
        byBiomeThemes: MONSTERS_BY_BIOME_THEMES,
        getSkillDropChance,
        getTierWeightsForProgress,
        pickSpeciesForBiome,
        Monster,
    };
})(window);
