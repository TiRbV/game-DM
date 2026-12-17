(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    ArenaSim.DEFAULT_CONFIG = {
        worldSize: 9000,
        initialCharacters: 100,
        zoneDurationSeconds: 1200,
        zoneEarlyDps: 2.0,
        zoneMidDps: 4.8,
        zoneLateDps: 12.5,
        zoneMaxDps: 26.0,
        zoneOvertimeDpsPerSec: 1.1,
        fixedTimeStep: 1 / 60,
        characterRadius: 11,
        minVisionRadius: 120,
        maxVisionRadius: 185,
        killHealPercent: 0.12,
        healZoneCount: 8,
        healZoneRadius: 78,
        healZonePercent: 0.4,
        healZoneCooldown: 60,
        healSeekHpThreshold: 0.6,
        maxSkillSlots: 5,
        maxSkillLevel: 5,
        maxUniqueSkills: 1,
        maxTier3Skills: 1,
        killDropBaseChance: 0.8,
        killDropDecay: 0.35,
        killDropMinChance: 0.12,
        killDropFallbackHealPercent: 0.08,
        containerSpawnRatio: 0.2,
        containerRadius: 24,
        containerSpawnMilestones: [0.2, 0.4, 0.6, 0.8],
        initialMonsterCount: 108,
        maxMonsterCount: 120,
        monsterRespawnInterval: 65,
        xpPerLevel: 100,
        xpLevelStep: 45,
        maxCharacterLevel: 10,
        flankWindowSeconds: 3.5,
        flankDamageBonusPerAttacker: 0.1,
        oocRegenDelay: 10,
        oocRegenPercentPerSec: 0.015,
        awakeningLevel: 4,
    };

    ArenaSim.ARCHETYPES = [
        {
            id: 'balanced',
            name: 'Странник',
            color: '#2563eb',
            attackRange: 30,
            attackStyle: 'melee',
            basicDamageType: 'physical',
            passiveName: 'Адаптация',
            passiveDesc: '+18% XP, +12% к лечению и вдвое слабее штрафы биомов.',
            growth: { maxHp: 5.0, attack: 0.86, magicPower: 0.86, defense: 0.5, magicResist: 0.5, skillDamage: 0.022 },
            mods: { maxHp: 0.98, attack: 0.95, magicPower: 0.95, defense: 0.97, magicResist: 0.97, moveSpeed: 1.02, visionRadius: 1.02, attackCooldown: 1.01, critChance: 0.12 },
            subclasses: ['duelist', 'nomad'],
        },
        {
            id: 'tank',
            name: 'Страж',
            color: '#0f766e',
            attackRange: 26,
            attackStyle: 'melee',
            basicDamageType: 'physical',
            passiveName: 'Оплот',
            passiveDesc: '-30% доп. урона от фланкирования; раз в 12с в бою щит на 9% макс. HP.',
            growth: { maxHp: 6.5, attack: 0.82, magicPower: 0.62, defense: 0.68, magicResist: 0.62, skillDamage: 0.018 },
            mods: { maxHp: 1.22, attack: 0.96, magicPower: 0.78, defense: 1.24, magicResist: 1.18, moveSpeed: 0.96, visionRadius: 0.96, attackCooldown: 1.04, critChance: 0.09 },
            subclasses: ['paladin', 'juggernaut'],
        },
        {
            id: 'assassin',
            name: 'Охотник',
            color: '#dc2626',
            attackRange: 26,
            attackStyle: 'melee',
            basicDamageType: 'physical',
            passiveName: 'Хищник',
            passiveDesc: '+16% урона по целям ниже 40% HP; +20% скорости на 2.5с после убийства.',
            growth: { maxHp: 5.0, attack: 1.04, magicPower: 0.42, defense: 0.44, magicResist: 0.42, critChance: 0.008, skillDamage: 0.022 },
            mods: { maxHp: 0.98, attack: 1.15, magicPower: 0.65, defense: 0.92, magicResist: 0.9, moveSpeed: 1.1, visionRadius: 1.08, attackCooldown: 0.94, critChance: 0.17 },
            subclasses: ['shadow_blade', 'reaper'],
        },
        {
            id: 'scout',
            name: 'Разведчик',
            color: '#d97706',
            attackRange: 92,
            attackStyle: 'ranged',
            basicDamageType: 'physical',
            projectileColor: '#f59e0b',
            projectileSpeed: 425,
            kiteMinDist: 52,
            passiveName: 'Следопыт',
            passiveDesc: 'Дальние выстрелы (92) с тактическим отходом; видит контейнеры и хил-зоны на +35% дальше.',
            growth: { maxHp: 4.7, attack: 0.98, magicPower: 0.5, defense: 0.46, magicResist: 0.48, visionRadius: 3, moveSpeed: 0.85, skillDamage: 0.022 },
            mods: { maxHp: 1.03, attack: 1.11, magicPower: 0.72, defense: 0.97, magicResist: 1.0, moveSpeed: 1.09, visionRadius: 1.21, attackCooldown: 0.94, critChance: 0.15 },
            subclasses: ['sniper', 'raider'],
        },
        {
            id: 'mystic',
            name: 'Мистик',
            color: '#7c3aed',
            attackRange: 64,
            attackStyle: 'ranged',
            basicDamageType: 'magic',
            projectileColor: '#a855f7',
            projectileSpeed: 390,
            kiteMinDist: 34,
            passiveName: 'Поток силы',
            passiveDesc: 'Маг. заряды (64), +13% к урону навыков, -10% КД; каст навыка даёт щит 4.5% HP + 0.22×Маг. силы (КД 7.5с).',
            growth: { maxHp: 4.0, attack: 0.4, magicPower: 0.95, defense: 0.42, magicResist: 0.6, skillDamage: 0.022 },
            mods: { maxHp: 0.88, attack: 0.62, magicPower: 1.06, defense: 0.82, magicResist: 1.08, moveSpeed: 1.0, visionRadius: 1.08, attackCooldown: 1.05, critChance: 0.13 },
            subclasses: ['archmage', 'soulkeeper'],
        },
        {
            id: 'beastmaster',
            name: 'Зверолов',
            color: '#15803d',
            attackRange: 34,
            attackStyle: 'melee',
            basicDamageType: 'physical',
            passiveName: 'Хозяин чащи',
            passiveDesc: '+18% урона по монстрам, -14% от них, +4% доп. хила с охоты, +16% к звериным навыкам (+5% дроп).',
            growth: { maxHp: 5.5, attack: 0.84, magicPower: 0.82, defense: 0.52, magicResist: 0.5, skillDamage: 0.023 },
            mods: { maxHp: 1.03, attack: 1.0, magicPower: 0.92, defense: 1.0, magicResist: 0.99, moveSpeed: 1.03, visionRadius: 1.07, attackCooldown: 0.99, critChance: 0.12 },
            subclasses: ['pack_leader', 'monster_tamer'],
        },
    ];

    ArenaSim.SUBCLASSES = {
        paladin: {
            id: 'paladin',
            parentId: 'tank',
            name: 'Паладин',
            color: '#14b8a6',
            desc: '+15% к лечению и щитам, +0.45 маг. силы за уровень и регенерация +1.2 HP/с в бою.',
        },
        juggernaut: {
            id: 'juggernaut',
            parentId: 'tank',
            name: 'Джаггернаут',
            color: '#0f766e',
            desc: 'Отражает 12% ближнего урона обратно; -28% длительности контроля и +8% макс. HP.',
        },
        shadow_blade: {
            id: 'shadow_blade',
            parentId: 'assassin',
            name: 'Ассасин',
            color: '#ef4444',
            desc: 'Первый удар после 3.5с вне боя — гарантированный крит; убийство сбрасывает 20% КД.',
        },
        reaper: {
            id: 'reaper',
            parentId: 'assassin',
            name: 'Жнец',
            color: '#991b1b',
            desc: '+22% к урону яда и кровотечения; +6% вампиризма от любого урона.',
        },
        sniper: {
            id: 'sniper',
            parentId: 'scout',
            name: 'Снайпер',
            color: '#f59e0b',
            desc: '+18 к дальности атаки (96), +8% к шансу крита и до +16% урона по целям на дистанции > 55.',
        },
        raider: {
            id: 'raider',
            parentId: 'scout',
            name: 'Мародёр',
            color: '#ea580c',
            desc: '+10% скорости бега и атаки, +12% шанс уклонения от автоатак и +14% шанс лута.',
        },
        archmage: {
            id: 'archmage',
            parentId: 'mystic',
            name: 'Архимаг',
            color: '#9333ea',
            desc: '+14% к урону всех навыков и -10% к перезарядке навыков.',
        },
        soulkeeper: {
            id: 'soulkeeper',
            parentId: 'mystic',
            name: 'Хранитель душ',
            color: '#6366f1',
            desc: 'Враги в радиусе 95 теряют 10% атаки; каждый 2-й каст навыка лечит 8% HP (КД 7.5с).',
        },
        duelist: {
            id: 'duelist',
            parentId: 'balanced',
            name: 'Дуэлянт',
            color: '#3b82f6',
            desc: '+12% урона в дуэли 1 на 1 и +10% к скорости атаки.',
        },
        nomad: {
            id: 'nomad',
            parentId: 'balanced',
            name: 'Кочевник',
            color: '#0284c7',
            desc: '-25% урона от опасной зоны, +15% к лечению/щитам и +10% шанс уклонения.',
        },
        pack_leader: {
            id: 'pack_leader',
            parentId: 'beastmaster',
            name: 'Вожак стаи',
            color: '#16a34a',
            desc: '+24% к урону звериных навыков и +10% к скорости атаки и бега в бою.',
        },
        monster_tamer: {
            id: 'monster_tamer',
            parentId: 'beastmaster',
            name: 'Укротитель',
            color: '#15803d',
            desc: '+10% макс. HP, +25% урона монстрам и -12% урона от монстров и AoE.',
        },
    };

    const HERO_NAMES = [
        'Наруто', 'Саске', 'Итачи', 'Какаши', 'Мадара', 'Джирайя', 'Минато', 'Обито', 'Пейн', 'Гаара',
        'Гоку', 'Веджета', 'Гохан', 'Пикколо', 'Фриза', 'Броли', 'Транкс', 'Луффи', 'Зоро', 'Санджи',
        'Шанкс', 'Эйс', 'Лоу', 'Кайдо', 'Катакури', 'Михоук', 'Ичиго', 'Айзен', 'Кенпачи', 'Бьякуя',
        'Урахара', 'Тоширо', 'Гриммджоу', 'Улькиорра', 'Ямамото', 'Леви', 'Эрен', 'Микаса', 'Эрвин', 'Армин',
        'Годжо', 'Сукуна', 'Итадори', 'Мегуми', 'Тоджи', 'Нанами', 'Гатс', 'Гриффит', 'Каска', 'Сайтама',
        'Генос', 'Гароу', 'Танджиро', 'Зеницу', 'Иноске', 'Ренгоку', 'Гию', 'Аказа', 'Кокушибо', 'Ёриичи',
        'Эдвард Элрик', 'Рой Мустанг', 'Кинг Брэдли', 'Лайт Ягами', 'Эл Лоулайт', 'Рюк', 'Спайк Шпигель', 'Лелуш', 'Кирито', 'Асуна',
        'Римуру', 'Айнз Оал Гоун', 'Гильгамеш', 'Сэйбер', 'Эмия', 'Алукард', 'Канэки', 'Хисока', 'Киллуа', 'Гон',
        'Курапика', 'Нетеро', 'Меруэм', 'Дио Брандо', 'Джотаро', 'Джорно', 'Сенку', 'Денджи', 'Макима', 'Пауэр',
        'Фрирен', 'Химмель', 'Штарк', 'Ферн', 'Торфинн', 'Аскеладд', 'Торкелль', 'Миямото Мусаси', 'Юдзиро Ханма', 'Бакки',
        'Гинтоки', 'Кагура', 'Юсуке', 'Инуяша', 'Сэссёмару', 'Кеншин', 'Вэш Ураган', 'Камина', 'Симон', 'Синдзи',
        'Аска Лэнгли', 'Рей Аянами', 'Аста', 'Ями Сукехиро', 'Деку', 'Бакуго', 'Тодороки', 'Всемогущий', 'Эсканор', 'Мелиодас',
        'Бан', 'Моб', 'Рейген', 'Сун Джин-Ву', 'Баам', 'Кун Агеро', 'Вайолет', 'Аня Форджер', 'Лойд Форджер', 'Йор Форджер',
        'Геральт', 'Йеннифэр', 'Цири', 'Лютик', 'Вильгефорц', 'Регис', 'Весемир', 'Арагорн', 'Леголас', 'Гимли',
        'Гэндальф', 'Саурон', 'Фродо', 'Боромир', 'Галадриэль', 'Элронд', 'Торин', 'Джон Сноу', 'Арья Старк', 'Тирион',
        'Дейенерис', 'Джейме', 'Оберин', 'Сандор Клиган', 'Тайвин', 'Гарри Поттер', 'Гермиона', 'Дамблдор', 'Северус Снейп', 'Волдеморт',
        'Сириус Блэк', 'Беллатриса', 'Шерлок Холмс', 'Мориарти', 'Доктор Ватсон', 'Д’Артаньян', 'Атос', 'Портос', 'Арамис', 'Монте-Кристо',
        'Капитан Немо', 'Граф Дракула', 'Ван Хельсинг', 'Беовульф', 'Ахиллес', 'Одиссей', 'Гектор', 'Геракл', 'Персей', 'Тесей',
        'Тор', 'Локи', 'Один', 'Фрейя', 'Арес', 'Афина', 'Аид', 'Зевс', 'Посейдон', 'Анубис',
        'Король Артур', 'Мерлин', 'Ланселот', 'Мордред', 'Робин Гуд', 'Конан', 'Дриззт', 'Каладин', 'Далинар', 'Квоут',
        'Пол Атрейдес', 'Дункан Айдахо', 'Стилгар', 'Барон Харконнен', 'Роланд Дискейн', 'Ринсвинд', 'Сэм Ваймс', 'Воланд', 'Мастер', 'Бегемот',
        'Остап Бендер', 'Раскольников', 'Печорин', 'Дон Кихот', 'Гамлет', 'Макбет', 'Фауст', 'Мефистофель', 'Синдбад', 'Аладдин',
        'Сунь Укун', 'Чжугэ Лян', 'Люй Бу', 'Гуань Юй', 'Саладин', 'Спартак', 'Юлий Цезарь', 'Ганнибал', 'Царь Леонид', 'Александр',
        'Чингисхан', 'Жанна д’Арк', 'Ричард Львиное Сердце', 'Чёрная Борода', 'Фрэнсис Дрейк', 'Нобунага', 'Ханзо', 'Томоэ Годзэн', 'Брунгильда', 'Зигфрид',
        'Никола Тесла', 'Эйнштейн', 'Исаак Ньютон', 'Леонардо да Винчи', 'Галилей', 'Архимед', 'Пифагор', 'Сократ', 'Аристотель', 'Моцарт',
        'Бетховен', 'Паганини', 'Вивальди', 'Пушкин', 'Достоевский', 'Лев Толстой', 'Булгаков', 'Толкин', 'Стивен Кинг', 'Лавкрафт',
        'Киану Ривз', 'Джон Уик', 'Джеки Чан', 'Брюс Ли', 'Шварценеггер', 'Сталлоне', 'Чак Норрис', 'Том Круз', 'ДиКаприо', 'Брэд Питт',
        'Джонни Депп', 'Роберт Дауни', 'Хью Джекман', 'Тарантино', 'Кристофер Нолан', 'Хаяо Миядзаки', 'Хидео Кодзима', 'Илон Маск', 'Стив Джобс', 'Алан Тьюринг',
        'Стивен Хокинг', 'Юрий Гагарин', 'Лионель Месси', 'Роналду', 'Майкл Джордан', 'Коби Брайант', 'Майк Тайсон', 'Мохаммед Али', 'Усэйн Болт', 'Майкл Фелпс',
        'Фредди Меркьюри', 'Элвис Пресли', 'Тупак', 'Эминем', 'Курт Кобейн', 'Виктор Цой', 'Магнус Карлсен', 'Гарри Каспаров', 'Бобби Фишер', 'Шумахер',
        'Айртон Сенна', 'Конор Макгрегор', 'Хабиб', 'Фёдор Емельяненко', 'Карелин', 'Новак Джокович', 'Роджер Федерер', 'Златан', 'Пеле', 'Марадона',
    ];

    const NAME_EPITHETS = [
        'Алый', 'Теневой', 'Северный', 'Железный', 'Дикий', 'Грозный', 'Золотой', 'Ледяной',
        'Огненный', 'Древний', 'Быстрый', 'Тёмный', 'Светлый', 'Зоркий', 'Штормовой', 'Кровавый',
        'Степной', 'Горный', 'Морской', 'Пустынный', 'Небесный', 'Каменный', 'Стальной', 'Бессмертный',
    ];

    function shuffleCopy(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function createNameDeck() {
        const base = shuffleCopy(HERO_NAMES);
        const epithets = shuffleCopy(NAME_EPITHETS);
        let cursor = 0;
        return {
            next() {
                const idx = cursor++;
                if (idx < base.length) {
                    return base[idx];
                }
                const round = Math.floor(idx / base.length);
                const nameIdx = idx % base.length;
                const epIdx = (round - 1 + nameIdx) % epithets.length;
                const combined = `${epithets[epIdx]} ${base[nameIdx]}`;
                if (round <= epithets.length) {
                    return combined.slice(0, 28);
                }
                return `${base[nameIdx]} #${round}`.slice(0, 28);
            },
        };
    }

    ArenaSim.Utils = {
        rand(min, max) {
            return min + Math.random() * (max - min);
        },
        randInt(min, max) {
            return Math.floor(min + Math.random() * (max - min + 1));
        },
        clamp(val, min, max) {
            return Math.max(min, Math.min(max, val));
        },
        distSq(x1, y1, x2, y2) {
            const dx = x2 - x1;
            const dy = y2 - y1;
            return dx * dx + dy * dy;
        },
        dist(x1, y1, x2, y2) {
            return Math.hypot(x2 - x1, y2 - y1);
        },
        pick(arr) {
            return arr[Math.floor(Math.random() * arr.length)];
        },
        createNameDeck,
        generateName(index) {
            if (index == null) {
                return HERO_NAMES[Math.floor(Math.random() * HERO_NAMES.length)];
            }
            const safe = Math.abs(Math.floor(index));
            if (safe < HERO_NAMES.length) {
                return HERO_NAMES[safe];
            }
            const name = HERO_NAMES[safe % HERO_NAMES.length];
            const ep = NAME_EPITHETS[Math.floor(safe / HERO_NAMES.length) % NAME_EPITHETS.length];
            return `${ep} ${name}`.slice(0, 28);
        },
        formatTime(seconds) {
            const s = Math.max(0, Math.ceil(seconds));
            const mins = Math.floor(s / 60);
            const secs = s % 60;
            return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        },
        escapeHtml(str) {
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },
    };
})(window);
