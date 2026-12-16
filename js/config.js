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
        killDropBaseChance: 0.8,
        killDropDecay: 0.35,
        killDropMinChance: 0.12,
        killDropFallbackHealPercent: 0.08,
        containerSpawnRatio: 0.2,
        containerRadius: 24,
        containerSpawnMilestones: [0.25, 0.5, 0.75, 1.0],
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
    };

    ArenaSim.ARCHETYPES = [
        {
            id: 'balanced',
            name: 'Странник',
            color: '#2563eb',
            mods: { maxHp: 1.0, attack: 1.0, defense: 1.0, moveSpeed: 1.0, visionRadius: 1.0, attackCooldown: 1.0, critChance: 0.12 },
        },
        {
            id: 'tank',
            name: 'Страж',
            color: '#0f766e',
            mods: { maxHp: 1.32, attack: 0.94, defense: 1.35, moveSpeed: 0.92, visionRadius: 0.92, attackCooldown: 1.12, critChance: 0.08 },
        },
        {
            id: 'assassin',
            name: 'Охотник',
            color: '#dc2626',
            mods: { maxHp: 0.85, attack: 1.15, defense: 0.8, moveSpeed: 1.11, visionRadius: 1.12, attackCooldown: 0.92, critChance: 0.19 },
        },
        {
            id: 'scout',
            name: 'Разведчик',
            color: '#d97706',
            mods: { maxHp: 0.9, attack: 1.02, defense: 0.9, moveSpeed: 1.15, visionRadius: 1.28, attackCooldown: 0.95, critChance: 0.15 },
        },
        {
            id: 'mystic',
            name: 'Мистик',
            color: '#7c3aed',
            mods: { maxHp: 0.92, attack: 1.12, defense: 0.95, moveSpeed: 1.0, visionRadius: 1.1, attackCooldown: 0.95, critChance: 0.16 },
        },
    ];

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
