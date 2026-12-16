(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    function lvIndex(level) {
        return Math.max(0, Math.min(4, (level || 1) - 1));
    }

    const SKILL_DEFINITIONS = {
        dash: {
            id: 'dash',
            name: 'Рывок',
            type: 'active',
            color: '#f59e0b',
            getCooldown(level) {
                return Number((7.2 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (1.22 + 0.1 * lv).toFixed(2);
                const dist = 125 + 8 * lv;
                return `Бросок до ${dist} к цели с ударом на ${mult}× атаки при сближении.`;
            },
            canUse(owner, target, distToTarget) {
                return (
                    owner.rootTimer <= 0 &&
                    target &&
                    target.alive &&
                    distToTarget > owner.stats.attackRange * 1.4 &&
                    distToTarget <= owner.getVisionRadius() * 0.95
                );
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const maxStep = 125 + 8 * lv;
                const dmgMult = 1.22 + 0.1 * lv;
                const startX = owner.x;
                const startY = owner.y;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const step = Math.min(d - owner.radius * 1.4, maxStep);
                if (step > 0) {
                    owner.x = ArenaSim.Utils.clamp(owner.x + (dx / d) * step, owner.radius, world.size - owner.radius);
                    owner.y = ArenaSim.Utils.clamp(owner.y + (dy / d) * step, owner.radius, world.size - owner.radius);
                }
                world.addEffect({
                    type: 'dash',
                    x1: startX,
                    y1: startY,
                    x2: owner.x,
                    y2: owner.y,
                    color: '#f59e0b',
                    duration: 0.25,
                });
                const newDist = Math.hypot(target.x - owner.x, target.y - owner.y);
                if (newDist <= owner.stats.attackRange + target.radius + 16) {
                    const dmg = owner.computeAttackDamage(dmgMult, { target });
                    owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Рывок', { isMelee: true });
                }
            },
        },

        bolt: {
            id: 'bolt',
            name: 'Энергозаряд',
            type: 'active',
            color: '#8b5cf6',
            getCooldown(level) {
                return Number((5.2 - 0.3 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.95 + 0.1 * lvIndex(level)).toFixed(2);
                return `Дальнобойный снаряд на ${mult}× атаки во врага в области видимости.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget > owner.stats.attackRange * 1.15 && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const mult = (0.95 + 0.1 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const speed = 440;
                const dmg = owner.computeAttackDamage(mult, { target });
                world.spawnProjectile({
                    owner,
                    x: owner.x,
                    y: owner.y,
                    vx: (dx / d) * speed,
                    vy: (dy / d) * speed,
                    radius: 4.8,
                    damage: dmg.amount,
                    isCrit: dmg.isCrit,
                    color: '#8b5cf6',
                    maxDistance: owner.getVisionRadius() * 1.25,
                    skillName: 'Энергозаряд',
                });
            },
        },

        shield: {
            id: 'shield',
            name: 'Барьер',
            type: 'active',
            color: '#06b6d4',
            getCooldown(level) {
                return Number((11.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const pct = 24 + 3 * lv;
                const dur = (4.2 + 0.3 * lv).toFixed(1);
                return `Щит на ${dur}с, поглощающий урон в размере ${pct}% от макс. здоровья.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() * 0.75 && owner.shield <= 1 && owner.hp < owner.getMaxHp() * 0.92;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const amount = Math.round(owner.getMaxHp() * (0.24 + 0.03 * lv));
                owner.grantShield(amount, 4.2 + 0.3 * lv, false);
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: owner.radius + 22,
                    color: '#06b6d4',
                    duration: 0.35,
                });
            },
        },

        heal: {
            id: 'heal',
            name: 'Регенерация',
            type: 'active',
            color: '#10b981',
            getCooldown(level) {
                return Number((13.0 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const pct = 20 + 3 * lvIndex(level);
                return `Мгновенно восстанавливает ${pct}% от макс. здоровья при HP ниже 55%.`;
            },
            canUse(owner) {
                return owner.hp < owner.getMaxHp() * 0.55;
            },
            execute(owner, _target, world, level) {
                const pct = 0.2 + 0.03 * lvIndex(level);
                const healAmount = Math.round(owner.getMaxHp() * pct);
                owner.heal(healAmount);
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: owner.radius + 24,
                    color: '#10b981',
                    duration: 0.4,
                });
            },
        },

        shockwave: {
            id: 'shockwave',
            name: 'Ударная волна',
            type: 'active',
            color: '#ec4899',
            getCooldown(level) {
                return Number((9.0 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.95 + 0.1 * lv).toFixed(2);
                const rad = 76 + 5 * lv;
                return `Импульс радиусом ${rad}: ${mult}× атаки по области и отталкивание врагов.`;
            },
            canUse(owner, target, distToTarget, _world, level) {
                const rad = 76 + 5 * lvIndex(level);
                return target && target.alive && distToTarget <= rad - 10;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const waveRadius = 76 + 5 * lv;
                const dmgMult = 0.95 + 0.1 * lv;
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: waveRadius,
                    color: '#ec4899',
                    duration: 0.32,
                });
                const enemies = world.findHostilesInRadius(owner, waveRadius);
                for (let i = 0; i < enemies.length; i++) {
                    const enemy = enemies[i];
                    const dmg = owner.computeAttackDamage(dmgMult, { target: enemy });
                    owner.dealDamageTo(enemy, dmg.amount, dmg.isCrit, world, 'Ударная волна', { isMelee: false });
                    const dx = enemy.x - owner.x;
                    const dy = enemy.y - owner.y;
                    const d = Math.hypot(dx, dy) || 1;
                    enemy.x = ArenaSim.Utils.clamp(enemy.x + (dx / d) * 34, enemy.radius, world.size - enemy.radius);
                    enemy.y = ArenaSim.Utils.clamp(enemy.y + (dy / d) * 34, enemy.radius, world.size - enemy.radius);
                }
            },
        },

        frost_flash: {
            id: 'frost_flash',
            name: 'Ледяная вспышка',
            type: 'active',
            color: '#38bdf8',
            getCooldown(level) {
                return Number((8.5 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.8 + 0.08 * lv).toFixed(2);
                const slowPct = 32 + 3 * lv;
                const dur = (2.5 + 0.2 * lv).toFixed(1);
                return `${mult}× атаки в радиусе 125, замедляет на ${slowPct}% и снижает скорость атаки на ${dur}с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 125;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const mult = (0.8 + 0.08 * lv) * (owner.echoPowerMult || 1);
                const slowPct = 0.32 + 0.03 * lv;
                const dur = 2.5 + 0.2 * lv;
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Ледяная вспышка', { isMelee: false });
                if (target.alive) {
                    target.applySlow(dur, 1 - slowPct, 1.2 + 0.03 * lv);
                }
                world.addEffect({
                    type: 'slash',
                    x1: owner.x,
                    y1: owner.y,
                    x2: target.x,
                    y2: target.y,
                    color: '#38bdf8',
                    width: 3,
                    duration: 0.24,
                });
                world.addEffect({
                    type: 'ring',
                    x: target.x,
                    y: target.y,
                    maxRadius: target.radius + 24,
                    color: '#38bdf8',
                    duration: 0.35,
                });
            },
        },

        pierce_strike: {
            id: 'pierce_strike',
            name: 'Пронзающий удар',
            type: 'active',
            color: '#f97316',
            getCooldown(level) {
                return Number((7.5 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (1.1 + 0.1 * lv).toFixed(2);
                const pen = 65 + 5 * lv;
                const sh = (2.0 + 0.15 * lv).toFixed(2);
                return `Ближний удар на ${mult}× атаки: игнорирует ${pen}% защиты и бьёт щит на ${sh}×.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.stats.attackRange + owner.radius + target.radius + 12;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const mult = 1.1 + 0.1 * lv;
                const armorPen = 0.65 + 0.05 * lv;
                const shieldMult = 2.0 + 0.15 * lv;
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Пронзающий удар', {
                    isMelee: true,
                    armorPen,
                    shieldMultiplier: shieldMult,
                });
                world.addEffect({
                    type: 'slash',
                    x1: owner.x,
                    y1: owner.y,
                    x2: target.x,
                    y2: target.y,
                    color: '#f97316',
                    width: 3.4,
                    duration: 0.22,
                });
            },
        },

        smoke_screen: {
            id: 'smoke_screen',
            name: 'Дымовая завеса',
            type: 'active',
            noEcho: true,
            color: '#64748b',
            getCooldown(level) {
                return Number((15.0 - 0.8 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dur = (2.2 + 0.25 * lv).toFixed(2);
                const spd = 24 + 5 * lv;
                return `При HP < 50% скрывает из обзора на ${dur}с, сбрасывает таргет и даёт +${spd}% к скорости.`;
            },
            canUse(owner, target, distToTarget) {
                return (
                    target &&
                    target.alive &&
                    distToTarget <= owner.getVisionRadius() &&
                    owner.hp < owner.getMaxHp() * 0.5 &&
                    owner.stealthTimer <= 0 &&
                    owner.markTimer <= 0
                );
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const dur = 2.2 + 0.25 * lv;
                const spdMult = 1.24 + 0.05 * lv;
                owner.stealthTimer = dur;
                owner.speedBoostTimer = Math.max(owner.speedBoostTimer, dur);
                owner.speedBoostMult = Math.max(owner.speedBoostMult, spdMult);
                world.clearTargetsOn(owner);
                world.addEffect({
                    type: 'smoke',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 56,
                    color: '#64748b',
                    duration: dur,
                });
            },
        },

        chain_lightning: {
            id: 'chain_lightning',
            name: 'Цепная молния',
            type: 'active',
            color: '#eab308',
            getCooldown(level) {
                return Number((9.5 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.82 + 0.09 * lv).toFixed(2);
                const maxTargets = level >= 5 ? 5 : level >= 3 ? 4 : 3;
                return `Бьёт цель до 145 (${mult}× атаки) и перескакивает суммарно до ${maxTargets} целей в радиусе 105.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 145;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const maxTargets = level >= 5 ? 5 : level >= 3 ? 4 : 3;
                const hit = [target];
                let current = target;
                let mult = 0.82 + 0.09 * lv;
                let prevX = owner.x;
                let prevY = owner.y;

                for (let bounce = 0; bounce < maxTargets; bounce++) {
                    if (!current || !current.alive) break;
                    const dmg = owner.computeAttackDamage(mult, { target: current });
                    owner.dealDamageTo(current, dmg.amount, dmg.isCrit, world, 'Цепная молния', { isMelee: false });
                    world.addEffect({
                        type: 'lightning',
                        x1: prevX,
                        y1: prevY,
                        x2: current.x,
                        y2: current.y,
                        color: '#eab308',
                        duration: 0.25,
                    });
                    prevX = current.x;
                    prevY = current.y;
                    mult *= 0.72;

                    const nearby = world.findHostilesInRadius(owner, 340);
                    let nextTarget = null;
                    let bestDistSq = 105 * 105;
                    for (let i = 0; i < nearby.length; i++) {
                        const cand = nearby[i];
                        if (!cand.alive || hit.indexOf(cand) !== -1) continue;
                        const dSq = ArenaSim.Utils.distSq(prevX, prevY, cand.x, cand.y);
                        if (dSq <= bestDistSq) {
                            bestDistSq = dSq;
                            nextTarget = cand;
                        }
                    }
                    if (!nextTarget) break;
                    hit.push(nextTarget);
                    current = nextTarget;
                }
            },
        },

        trap: {
            id: 'trap',
            name: 'Капкан',
            type: 'active',
            color: '#a16207',
            getCooldown(level) {
                return Number((13.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (1.1 + 0.1 * lv).toFixed(2);
                const root = (1.7 + 0.2 * lv).toFixed(1);
                return `Ставит ловушку на 24с (макс. 1): наносит ${mult}× атаки и обездвиживает на ${root}с.`;
            },
            canUse(owner, target, distToTarget, world) {
                if (world.hasActiveTrap(owner)) return false;
                return (
                    (target && target.alive && distToTarget <= owner.getVisionRadius()) ||
                    owner.state === 'retreating_zone' ||
                    owner.state === 'seeking_heal' ||
                    owner.state === 'seeking_container'
                );
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const mult = (1.1 + 0.1 * lv) * (owner.echoPowerMult || 1);
                const rootDuration = 1.7 + 0.2 * lv;
                const dmg = owner.computeAttackDamage(mult);
                world.spawnTrap({
                    owner,
                    x: owner.x,
                    y: owner.y,
                    radius: 24,
                    damage: dmg.amount,
                    isCrit: dmg.isCrit,
                    rootDuration,
                    ttl: 24,
                    color: '#a16207',
                });
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 24,
                    color: '#a16207',
                    duration: 0.3,
                });
            },
        },

        hunter_mark: {
            id: 'hunter_mark',
            name: 'Метка охотника',
            type: 'active',
            color: '#e11d48',
            getCooldown(level) {
                return Number((10.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const amp = 18 + 4 * lvIndex(level);
                return `Помечает цель на 5с: она получает +${amp}% урона и не может скрыться в тень.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() && (target.markTimer || 0) <= 0.5;
            },
            execute(owner, target, world, level) {
                const amp = 0.18 + 0.04 * lvIndex(level);
                target.applyMark(5.0, amp);
                world.addEffect({
                    type: 'ring',
                    x: target.x,
                    y: target.y,
                    maxRadius: target.radius + 26,
                    color: '#e11d48',
                    duration: 0.4,
                });
            },
        },

        harpoon: {
            id: 'harpoon',
            name: 'Гарпун',
            type: 'active',
            color: '#0891b2',
            getCooldown(level) {
                return Number((9.2 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.82 + 0.08 * lv).toFixed(2);
                const pull = 58 + 4 * lv;
                return `Бросок до 165 на ${mult}× атаки: притягивает цель на ${pull}% пути и замедляет на 0.9с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget > owner.stats.attackRange * 1.8 && distToTarget <= 165;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const mult = (0.82 + 0.08 * lv) * (owner.echoPowerMult || 1);
                const pullRatio = 0.58 + 0.04 * lv;
                const startX = target.x;
                const startY = target.y;
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Гарпун', { isMelee: false });
                if (target.alive) {
                    const dx = owner.x - target.x;
                    const dy = owner.y - target.y;
                    target.x = ArenaSim.Utils.clamp(target.x + dx * pullRatio, target.radius, world.size - target.radius);
                    target.y = ArenaSim.Utils.clamp(target.y + dy * pullRatio, target.radius, world.size - target.radius);
                    target.applySlow(0.9, 0.65, 1.15);
                }
                world.addEffect({
                    type: 'slash',
                    x1: owner.x,
                    y1: owner.y,
                    x2: startX,
                    y2: startY,
                    color: '#0891b2',
                    width: 2.8,
                    duration: 0.24,
                });
            },
        },

        bleed_slash: {
            id: 'bleed_slash',
            name: 'Кровавый разрез',
            type: 'active',
            color: '#991b1b',
            getCooldown(level) {
                return Number((8.5 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.95 + 0.1 * lv).toFixed(2);
                const dps = 14 + 3 * lv;
                return `Удар на ${mult}× и кровотечение 4с (${dps}% атаки/с, +50% если цель движется).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.stats.attackRange + owner.radius + target.radius + 12;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const mult = 0.95 + 0.1 * lv;
                const dpsRatio = 0.14 + 0.03 * lv;
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Кровавый разрез', { isMelee: true });
                if (target.alive) {
                    target.applyBleed(owner, owner.getEffectiveAttack() * dpsRatio, 4.0, 'Кровавый разрез');
                }
                world.addEffect({
                    type: 'slash',
                    x1: owner.x,
                    y1: owner.y,
                    x2: target.x,
                    y2: target.y,
                    color: '#991b1b',
                    width: 3.2,
                    duration: 0.24,
                });
            },
        },

        blind_flash: {
            id: 'blind_flash',
            name: 'Ослепляющая вспышка',
            type: 'active',
            color: '#fde047',
            getCooldown(level) {
                return Number((11.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const miss = 36 + 5 * lv;
                const dur = (2.2 + 0.2 * lv).toFixed(1);
                return `Ослепляет врагов в радиусе 105 на ${dur}с: ${miss}% шанс промаха и -35% обзора.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 95;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const miss = 0.36 + 0.05 * lv;
                const dur = 2.2 + 0.2 * lv;
                const enemies = world.findHostilesInRadius(owner, 105);
                for (let i = 0; i < enemies.length; i++) {
                    enemies[i].applyBlind(dur, miss);
                }
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 105,
                    color: '#facc15',
                    duration: 0.36,
                });
            },
        },

        camp_totem: {
            id: 'camp_totem',
            name: 'Полевой тотем',
            type: 'active',
            color: '#16a34a',
            getCooldown(level) {
                return Number((16.0 - 0.8 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const pct = (4.5 + 0.6 * lvIndex(level)).toFixed(1);
                return `Ставит тотем на 5с (радиус 80): лечит владельца по ${pct}% макс. HP/с внутри зоны.`;
            },
            canUse(owner) {
                return owner.hp < owner.getMaxHp() * 0.65 && owner.state !== 'retreating_zone';
            },
            execute(owner, _target, world, level) {
                const healPctPerSec = 0.045 + 0.006 * lvIndex(level);
                world.spawnTotem({
                    owner,
                    x: owner.x,
                    y: owner.y,
                    radius: 80,
                    healPctPerSec,
                    ttl: 5.0,
                    tickTimer: 0.2,
                });
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 80,
                    color: '#16a34a',
                    duration: 0.4,
                });
            },
        },

        fire_trail: {
            id: 'fire_trail',
            name: 'Огненный след',
            type: 'active',
            color: '#ea580c',
            getCooldown(level) {
                return Number((12.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const spd = 15 + 3 * lv;
                const mult = (0.42 + 0.07 * lv).toFixed(2);
                return `На 3.5с даёт +${spd}% скорости и оставляет очаги огня (${mult}× атаки/с) за спиной.`;
            },
            canUse(owner, target, distToTarget) {
                return (
                    (target && target.alive && distToTarget <= owner.getVisionRadius()) ||
                    owner.state === 'seeking_heal' ||
                    owner.state === 'retreating_zone'
                );
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const spdMult = 1.15 + 0.03 * lv;
                const dps = owner.getEffectiveAttack() * (0.42 + 0.07 * lv);
                owner.speedBoostTimer = Math.max(owner.speedBoostTimer, 3.5);
                owner.speedBoostMult = Math.max(owner.speedBoostMult, spdMult);
                owner.fireTrailTimer = 3.5;
                owner.fireTrailDropTimer = 0.05;
                owner.fireTrailDps = dps;
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: owner.radius + 24,
                    color: '#ea580c',
                    duration: 0.35,
                });
            },
        },

        stone_skin: {
            id: 'stone_skin',
            name: 'Каменная кожа',
            type: 'active',
            color: '#64748b',
            getCooldown(level) {
                return Number((13.5 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const red = 26 + 4 * lv;
                const dur = (2.8 + 0.25 * lv).toFixed(2);
                return `На ${dur}с снижает весь урон на ${red}% и даёт иммунитет к контролю (-15% скорости).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() * 0.75 && owner.hp < owner.getMaxHp() * 0.82 && owner.stoneTimer <= 0;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                owner.stoneTimer = 2.8 + 0.25 * lv;
                owner.stoneReduction = 0.26 + 0.04 * lv;
                owner.slowTimer = 0;
                owner.rootTimer = 0;
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: owner.radius + 26,
                    color: '#94a3b8',
                    duration: 0.4,
                });
            },
        },

        blade_whirl: {
            id: 'blade_whirl',
            name: 'Вихрь клинков',
            type: 'active',
            color: '#db2777',
            getCooldown(level) {
                return Number((10.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.36 + 0.03 * lvIndex(level)).toFixed(2);
                return `За 2.4с наносит 4 круговых удара в радиусе 72 по ${mult}× атаки всем врагам вокруг.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 70 && owner.whirlTimer <= 0;
            },
            execute(owner, _target, _world, level) {
                owner.whirlTimer = 2.4;
                owner.whirlTickTimer = 0.05;
                owner.whirlMult = 0.36 + 0.03 * lvIndex(level);
                owner.whirlRadius = 72;
            },
        },

        vampirism: {
            id: 'vampirism',
            name: 'Вампиризм',
            type: 'passive',
            color: '#be123c',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const pct = 15 + 2 * lvIndex(level);
                return `Пассивный: восстанавливает ${pct}% от нанесённого в бою урона.`;
            },
        },

        berserk: {
            id: 'berserk',
            name: 'Ярость',
            type: 'passive',
            color: '#ea580c',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dmg = 36 + 5 * lv;
                const cd = 16 + 3 * lv;
                return `Пассивный: чем меньше HP, тем выше урон (до +${dmg}%) и скорость атаки (до -${cd}% КД).`;
            },
        },

        poison_blade: {
            id: 'poison_blade',
            name: 'Ядовитый клинок',
            type: 'passive',
            color: '#65a30d',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dps = 14 + 3 * lv;
                const cut = 30 + 4 * lv;
                const dur = (3.0 + 0.2 * lv).toFixed(1);
                return `Пассивный: обычные атаки отравляют на ${dur}с (${dps}% атаки/с и -${cut}% к лечению).`;
            },
        },

        eagle_eye: {
            id: 'eagle_eye',
            name: 'Орлиный глаз',
            type: 'passive',
            color: '#0284c7',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const vis = 22 + 5 * lv;
                const crit = 28 + 5 * lv;
                return `Пассивный: +${vis}% к радиусу обзора. Первый удар после 4с вне боя даёт +${crit}% к криту.`;
            },
        },

        thorns: {
            id: 'thorns',
            name: 'Шипованная броня',
            type: 'passive',
            color: '#475569',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const refl = 15 + 3 * lv;
                const def = 3 + lv;
                return `Пассивный: +${def} к защите и отражает ${refl}% урона от ближних атак обратно.`;
            },
        },

        second_wind: {
            id: 'second_wind',
            name: 'Второе дыхание',
            type: 'passive',
            color: '#14b8a6',
            getCooldown(level) {
                return 30 - 2 * lvIndex(level);
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const heal = 14 + 3 * lv;
                const buff = 20 + 4 * lv;
                const cd = 30 - 2 * lv;
                return `Пассивный (КД ${cd}с): при HP < 22% лечит ${heal}% HP и даёт +${buff}% к скорости и атаке на 3с.`;
            },
        },

        storm_resilience: {
            id: 'storm_resilience',
            name: 'Стойкость к буре',
            type: 'passive',
            color: '#9333ea',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const res = 38 + 5 * lv;
                const def = 18 + 5 * lv;
                return `Пассивный: -${res}% урона от опасной зоны и +${def}% к защите у её границы или снаружи.`;
            },
        },

        monster_slayer: {
            id: 'monster_slayer',
            name: 'Зверобой',
            type: 'passive',
            color: '#b45309',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dmg = 22 + 6 * lv;
                const def = 15 + 4 * lv;
                const xp = 20 + 5 * lv;
                return `Пассивный: +${dmg}% урона монстрам, -${def}% урона от них и +${xp}% XP за охоту.`;
            },
        },

        treasure_hunter: {
            id: 'treasure_hunter',
            name: 'Кладоискатель',
            type: 'passive',
            color: '#d97706',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const drop = 15 + 5 * lv;
                const gear = 10 + 4 * lv;
                return `Пассивный: +${drop}% к шансу лута с монстров, выше редкость и +${gear}% к бонусам снаряжения.`;
            },
        },

        terrain_master: {
            id: 'terrain_master',
            name: 'Знаток местности',
            type: 'passive',
            color: '#15803d',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const amp = 25 + 10 * lvIndex(level);
                return `Пассивный: убирает штрафы биомов и усиливает их положительные бонусы на +${amp}%.`;
            },
        },

        evasion: {
            id: 'evasion',
            name: 'Уклонение',
            type: 'passive',
            color: '#06b6d4',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const pct = 10 + 3 * lvIndex(level);
                return `Пассивный: ${pct}% шанс уклониться от обычной атаки и получить +18% скорости на 1.2с.`;
            },
        },

        executioner: {
            id: 'executioner',
            name: 'Палач',
            type: 'passive',
            color: '#dc2626',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const pct = 18 + 5 * lvIndex(level);
                return `Пассивный: наносит +${pct}% урона целям, у которых осталось меньше 35% здоровья.`;
            },
        },

        battle_momentum: {
            id: 'battle_momentum',
            name: 'Боевой азарт',
            type: 'passive',
            color: '#7c3aed',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const hit = (0.3 + 0.08 * lv).toFixed(2);
                const kill = 22 + 4 * lv;
                return `Пассивный: автоатаки снижают КД навыков на ${hit}с; убийство сбрасывает ${kill}% КД.`;
            },
        },

        unstoppable: {
            id: 'unstoppable',
            name: 'Неудержимость',
            type: 'passive',
            color: '#2563eb',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const red = 28 + 7 * lv;
                const spd = 6 + 3 * lv;
                return `Пассивный: -${red}% длительности контроля/яда/кровотечения и +${spd} к базовой скорости.`;
            },
        },

        meteor_strike: {
            id: 'meteor_strike',
            name: 'Метеоритный удар',
            type: 'active',
            containerOnly: true,
            color: '#f97316',
            getCooldown(level) {
                return Number((14.5 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.4 + 0.1 * lvIndex(level)).toFixed(2);
                return `Уникальный: метеорит падает через 0.75с в радиусе 95 (${mult}× атаки) и оставляет горящий кратер на 3с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const mult = 1.4 + 0.1 * lvIndex(level);
                world.spawnMeteor({
                    owner,
                    x: target.x,
                    y: target.y,
                    radius: 95,
                    delay: 0.75,
                    maxDelay: 0.75,
                    dmgMult: mult * (owner.echoPowerMult || 1),
                    craterDps: owner.getEffectiveAttack() * 0.38 * (owner.echoPowerMult || 1),
                });
            },
        },

        time_rewind: {
            id: 'time_rewind',
            name: 'Скачок времени',
            type: 'active',
            containerOnly: true,
            noEcho: true,
            color: '#38bdf8',
            getCooldown(level) {
                return Number((24.0 - 1.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const pct = 40 + 4 * lvIndex(level);
                return `Уникальный: при HP < 35% перематывает на 3с назад, снимает дебаффы и возвращает ${pct}% потерянного HP.`;
            },
            canUse(owner) {
                if (owner.hp >= owner.getMaxHp() * 0.35) return false;
                const snap = owner.getRewindSnapshot();
                return snap && snap.hp > owner.hp + 20;
            },
            execute(owner, _target, world, level) {
                const snap = owner.getRewindSnapshot();
                if (!snap) return;
                const ratio = 0.4 + 0.04 * lvIndex(level);
                const oldX = owner.x;
                const oldY = owner.y;
                owner.x = ArenaSim.Utils.clamp(snap.x, owner.radius + 6, world.size - owner.radius - 6);
                owner.y = ArenaSim.Utils.clamp(snap.y, owner.radius + 6, world.size - owner.radius - 6);
                owner.clearNegativeEffects();
                const restore = Math.round(Math.max(0, snap.hp - owner.hp) * ratio);
                const actual = owner.heal(restore);
                world.addEffect({ type: 'ring', x: oldX, y: oldY, maxRadius: 48, color: '#38bdf8', duration: 0.45 });
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: 56, color: '#a855f7', duration: 0.5 });
                world.addEffect({ type: 'dash', x1: oldX, y1: oldY, x2: owner.x, y2: owner.y, color: '#38bdf8', duration: 0.35 });
                if (actual > 0) {
                    world.addEffect({ type: 'floatText', x: owner.x, y: owner.y - 16, text: `Перемотка +${actual}`, color: '#0284c7', duration: 0.9 });
                }
            },
        },

        gravity_vortex: {
            id: 'gravity_vortex',
            name: 'Гравитационная воронка',
            type: 'active',
            containerOnly: true,
            color: '#7c3aed',
            getCooldown(level) {
                return Number((15.0 - 0.8 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dur = (2.6 + 0.2 * lv).toFixed(1);
                const mult = (0.35 + 0.05 * lv).toFixed(2);
                return `Уникальный: воронка радиусом 115 на ${dur}с стягивает врагов, замедляет на 40% и бьёт по ${mult}×/с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const dur = 2.6 + 0.2 * lv;
                const mult = (0.35 + 0.05 * lv) * (owner.echoPowerMult || 1);
                world.spawnVortex({
                    owner,
                    x: target.x,
                    y: target.y,
                    radius: 115,
                    ttl: dur,
                    maxTtl: dur,
                    dps: owner.getEffectiveAttack() * mult,
                    tickTimer: 0.25,
                });
            },
        },

        mirror_clone: {
            id: 'mirror_clone',
            name: 'Призрачный двойник',
            type: 'active',
            containerOnly: true,
            noEcho: true,
            color: '#c084fc',
            getCooldown(level) {
                return Number((18.0 - 1.0 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dur = (6.0 + 0.5 * lv).toFixed(1);
                const hp = 35 + 5 * lv;
                const atk = 45 + 5 * lv;
                return `Уникальный: создаёт двойника на ${dur}с (${hp}% HP, ${atk}% атаки), при гибели взрывается и ослепляет.`;
            },
            canUse(owner, target, distToTarget, world) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() && !world.hasActiveClone(owner);
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                world.spawnClone(owner, target, 6.0 + 0.5 * lv, 0.35 + 0.05 * lv, 0.45 + 0.05 * lv);
            },
        },

        solar_beam: {
            id: 'solar_beam',
            name: 'Прожигающий луч',
            type: 'active',
            containerOnly: true,
            color: '#fbbf24',
            getCooldown(level) {
                return Number((13.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.2 + 0.1 * lvIndex(level)).toFixed(2);
                return `Уникальный: мгновенный луч длиной 240 на ${mult}× атаки, пробивает 45% защиты и поджигает всех на линии.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 235;
            },
            execute(owner, target, world, level) {
                const mult = (1.2 + 0.1 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len;
                const uy = dy / len;
                const beamLen = 240;
                const endX = owner.x + ux * beamLen;
                const endY = owner.y + uy * beamLen;

                world.addEffect({
                    type: 'beam',
                    x1: owner.x,
                    y1: owner.y,
                    x2: endX,
                    y2: endY,
                    color: '#fbbf24',
                    duration: 0.32,
                });

                const hostiles = world.findHostilesInRadius(owner, beamLen + 25);
                for (let i = 0; i < hostiles.length; i++) {
                    const h = hostiles[i];
                    const rx = h.x - owner.x;
                    const ry = h.y - owner.y;
                    const proj = rx * ux + ry * uy;
                    if (proj < 0 || proj > beamLen + h.radius) continue;
                    const perp = Math.abs(rx * uy - ry * ux);
                    if (perp <= 18 + h.radius) {
                        const dmg = owner.computeAttackDamage(mult, { target: h });
                        owner.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Прожигающий луч', {
                            isMelee: false,
                            armorPen: 0.45,
                        });
                        if (h.alive && h.applyBleed) {
                            h.applyBleed(owner, owner.getEffectiveAttack() * 0.18, 2.5, 'Прожигающий луч');
                        }
                    }
                }
            },
        },

        aegis_dome: {
            id: 'aegis_dome',
            name: 'Купол несокрушимости',
            type: 'active',
            containerOnly: true,
            noEcho: true,
            color: '#22d3ee',
            getCooldown(level) {
                return Number((20.0 - 1.0 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dur = (3.0 + 0.3 * lv).toFixed(1);
                const red = 35 + 3 * lv;
                return `Уникальный: купол радиусом 85 на ${dur}с — снижает урон на ${red}%, блокирует снаряды и опасную зону.`;
            },
            canUse(owner, target, distToTarget, world) {
                const outside = !world.isInsideSafeZone(owner.x, owner.y);
                return (
                    !world.hasActiveDome(owner) &&
                    ((target && target.alive && distToTarget <= owner.getVisionRadius() * 0.8 && owner.hp < owner.getMaxHp() * 0.78) ||
                        (outside && owner.hp < owner.getMaxHp() * 0.75))
                );
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const dur = 3.0 + 0.3 * lv;
                world.spawnDome({
                    owner,
                    x: owner.x,
                    y: owner.y,
                    radius: 85,
                    ttl: dur,
                    maxTtl: dur,
                    dmgReduction: 0.35 + 0.03 * lv,
                });
            },
        },

        spell_echo: {
            id: 'spell_echo',
            name: 'Эхо заклинаний',
            type: 'passive',
            containerOnly: true,
            color: '#a855f7',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const pct = 20 + 4 * lvIndex(level);
                return `Уникальный пассивный: ${pct}% шанс повторно применить активный навык через 0.4с с силой 60%.`;
            },
        },

        dread_aura: {
            id: 'dread_aura',
            name: 'Аура подавления',
            type: 'passive',
            containerOnly: true,
            color: '#be123c',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const pct = 10 + 2 * lvIndex(level);
                return `Уникальный пассивный: враги в радиусе 105 теряют ${pct}% атаки и защиты; штраф фланкирования на 40% ниже.`;
            },
        },

        soul_harvest: {
            id: 'soul_harvest',
            name: 'Поглощение душ',
            type: 'passive',
            containerOnly: true,
            color: '#6366f1',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const cap = 8 + 2 * lvIndex(level);
                return `Уникальный пассивный: убийства и сильные монстры дают души (до ${cap}): каждая +4 HP, +0.6 Атк, +1% темпа атаки.`;
            },
        },

        phoenix_rebirth: {
            id: 'phoenix_rebirth',
            name: 'Феникс',
            type: 'passive',
            containerOnly: true,
            color: '#f59e0b',
            getCooldown(level) {
                return level >= 5 ? 210 : 9999;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const hp = 30 + 5 * lv;
                const mult = (1.15 + 0.1 * lv).toFixed(2);
                const cdNote = level >= 5 ? 'КД 210с' : '1 раз за матч';
                return `Уникальный пассивный (${cdNote}): при смерти возрождает с ${hp}% HP и огненной волной на ${mult}× атаки.`;
            },
        },

        boar_charge: {
            id: 'boar_charge',
            name: 'Таран вепря',
            type: 'active',
            monsterOnly: true,
            color: '#92400e',
            getCooldown(level) {
                return Number((9.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.05 + 0.1 * lvIndex(level)).toFixed(2);
                return `Звериный: рывок до 115 с ударом ${mult}× атаки, отталкивает цель и сбивает её замах (+0.9с к КД атаки).`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && target && target.alive && distToTarget <= 125;
            },
            execute(owner, target, world, level) {
                const mult = (1.05 + 0.1 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const startX = owner.x;
                const startY = owner.y;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const step = Math.min(Math.max(0, d - owner.radius - target.radius + 4), 115);
                if (step > 0) {
                    owner.x = ArenaSim.Utils.clamp(owner.x + (dx / d) * step, owner.radius, world.size - owner.radius);
                    owner.y = ArenaSim.Utils.clamp(owner.y + (dy / d) * step, owner.radius, world.size - owner.radius);
                }
                world.addEffect({
                    type: 'dash',
                    x1: startX,
                    y1: startY,
                    x2: owner.x,
                    y2: owner.y,
                    color: '#92400e',
                    duration: 0.25,
                });
                const newDist = Math.hypot(target.x - owner.x, target.y - owner.y);
                if (newDist <= owner.stats.attackRange + owner.radius + target.radius + 20) {
                    const dmg = owner.computeAttackDamage(mult, { target });
                    owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Таран вепря', { isMelee: true });
                    if (target.alive) {
                        target.x = ArenaSim.Utils.clamp(target.x + (dx / d) * 30, target.radius, world.size - target.radius);
                        target.y = ArenaSim.Utils.clamp(target.y + (dy / d) * 30, target.radius, world.size - target.radius);
                        target.attackTimer = Math.max(target.attackTimer || 0, 0) + 0.9;
                    }
                }
            },
        },

        griffin_dive: {
            id: 'griffin_dive',
            name: 'Пикирование грифона',
            type: 'active',
            monsterOnly: true,
            color: '#b45309',
            getCooldown(level) {
                return Number((10.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.9 + 0.07 * lvIndex(level)).toFixed(2);
                return `Звериный: прыжок до 175 с гарантированным критом на ${mult}× атаки и +16% к скорости на 1.8с.`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && target && target.alive && distToTarget > owner.stats.attackRange * 1.2 && distToTarget <= 180;
            },
            execute(owner, target, world, level) {
                const mult = (0.9 + 0.07 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const startX = owner.x;
                const startY = owner.y;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const step = Math.min(Math.max(0, d - owner.radius - target.radius + 4), 175);
                owner.x = ArenaSim.Utils.clamp(owner.x + (dx / d) * step, owner.radius, world.size - owner.radius);
                owner.y = ArenaSim.Utils.clamp(owner.y + (dy / d) * step, owner.radius, world.size - owner.radius);
                owner.speedBoostTimer = Math.max(owner.speedBoostTimer, 1.8);
                owner.speedBoostMult = Math.max(owner.speedBoostMult, 1.16);
                world.addEffect({
                    type: 'dash',
                    x1: startX,
                    y1: startY,
                    x2: owner.x,
                    y2: owner.y,
                    color: '#d97706',
                    duration: 0.28,
                });
                const newDist = Math.hypot(target.x - owner.x, target.y - owner.y);
                if (newDist <= owner.stats.attackRange + owner.radius + target.radius + 20) {
                    const dmg = owner.computeAttackDamage(mult, { target, forceCrit: true });
                    owner.dealDamageTo(target, dmg.amount, true, world, 'Пикирование грифона', { isMelee: true });
                }
            },
        },

        manticore_spines: {
            id: 'manticore_spines',
            name: 'Шипы мантикоры',
            type: 'active',
            monsterOnly: true,
            color: '#9a3412',
            getCooldown(level) {
                return Number((10.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.62 + 0.07 * lvIndex(level)).toFixed(2);
                return `Звериный: залп из 3 шипов по ${mult}× атаки (повторные в ту же цель 45%) с кровотечением на 3.5с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const mult = (0.62 + 0.07 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const baseAngle = Math.atan2(target.y - owner.y, target.x - owner.x);
                const angles = [-0.24, 0, 0.24];
                const speed = 460;
                const bleedDps = owner.getEffectiveAttack() * 0.12;
                const volleyHitMap = {};
                for (let i = 0; i < angles.length; i++) {
                    const ang = baseAngle + angles[i];
                    const dmg = owner.computeAttackDamage(mult, { target });
                    world.spawnProjectile({
                        owner,
                        x: owner.x,
                        y: owner.y,
                        vx: Math.cos(ang) * speed,
                        vy: Math.sin(ang) * speed,
                        radius: 4.5,
                        damage: dmg.amount,
                        isCrit: dmg.isCrit,
                        color: '#9a3412',
                        maxDistance: owner.getVisionRadius() * 1.15,
                        skillName: 'Шипы мантикоры',
                        bleedDps,
                        bleedDuration: 3.5,
                        volleyHitMap,
                        repeatHitMult: 0.45,
                    });
                }
            },
        },

        wolf_pack: {
            id: 'wolf_pack',
            name: 'Инстинкт стаи',
            type: 'passive',
            monsterOnly: true,
            color: '#3f6212',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const spd = 14 + 3 * lv;
                const aspd = 10 + 3 * lv;
                return `Звериный пассивный: при цели с HP < 60% даёт +${spd}% к скорости и +${aspd}% к скорости атаки.`;
            },
        },

        spider_cocoon: {
            id: 'spider_cocoon',
            name: 'Кокон паутины',
            type: 'active',
            monsterOnly: true,
            color: '#4d7c0f',
            getCooldown(level) {
                return Number((11.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const root = (1.5 + 0.15 * lv).toFixed(2);
                const dps = 14 + 2 * lv;
                return `Звериный: опутывает цель до 150 на ${root}с и травит на 3.2с (${dps}% атаки/с, -28% лечения).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 150;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const rootDur = 1.5 + 0.15 * lv;
                const dps = owner.getEffectiveAttack() * (0.14 + 0.02 * lv) * (owner.echoPowerMult || 1);
                target.applyRoot(rootDur);
                target.applyPoison(owner, dps, 3.2, 0.28, 'Кокон паутины');
                world.addEffect({
                    type: 'slash',
                    x1: owner.x,
                    y1: owner.y,
                    x2: target.x,
                    y2: target.y,
                    color: '#84cc16',
                    width: 2.6,
                    duration: 0.28,
                });
                world.addEffect({
                    type: 'ring',
                    x: target.x,
                    y: target.y,
                    maxRadius: target.radius + 22,
                    color: '#65a30d',
                    duration: 0.4,
                });
            },
        },

        ent_roots: {
            id: 'ent_roots',
            name: 'Живые корни',
            type: 'passive',
            monsterOnly: true,
            color: '#14532d',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const reg = (2.2 + 0.6 * lv).toFixed(1);
                const hp = 8 + 2 * lv;
                return `Звериный пассивный: постоянный реген +${reg} HP/с даже в бою и +${hp}% к макс. здоровью.`;
            },
        },

        troll_hide: {
            id: 'troll_hide',
            name: 'Толстая шкура',
            type: 'passive',
            monsterOnly: true,
            color: '#475569',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const flat = 2 + lvIndex(level);
                return `Звериный пассивный: снижает любой входящий боевой удар на ${flat} ед. (до 35% среза, мин. 1 урона).`;
            },
        },

        golem_quake: {
            id: 'golem_quake',
            name: 'Сейсмический удар',
            type: 'active',
            monsterOnly: true,
            color: '#334155',
            getCooldown(level) {
                return Number((12.0 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.8 + 0.08 * lv).toFixed(2);
                const defMult = (1.1 + 0.2 * lv).toFixed(1);
                return `Звериный: удар по земле (рад. 95) на ${mult}× атаки + ${defMult}× вашей защиты и замедление 30%.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 90;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const echo = owner.echoPowerMult || 1;
                const mult = (0.8 + 0.08 * lv) * echo;
                const defBonus = Math.round(owner.getEffectiveDefense() * (1.1 + 0.2 * lv) * echo);
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 95,
                    color: '#475569',
                    duration: 0.36,
                });
                const enemies = world.findHostilesInRadius(owner, 95);
                for (let i = 0; i < enemies.length; i++) {
                    const e = enemies[i];
                    const dmg = owner.computeAttackDamage(mult, { target: e });
                    owner.dealDamageTo(e, dmg.amount + defBonus, dmg.isCrit, world, 'Сейсмический удар', { isMelee: false });
                    if (e.alive) e.applySlow(1.8, 0.7, 1.15);
                }
            },
        },

        wyvern_breath: {
            id: 'wyvern_breath',
            name: 'Дыхание виверны',
            type: 'active',
            monsterOnly: true,
            color: '#b91c1c',
            getCooldown(level) {
                return Number((12.0 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.05 + 0.1 * lvIndex(level)).toFixed(2);
                return `Звериный: конус огня до 145 на ${mult}× атаки, ломает 30% брони на 3.5с и поджигает врагов.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 140;
            },
            execute(owner, target, world, level) {
                const mult = (1.05 + 0.1 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const dirAngle = Math.atan2(target.y - owner.y, target.x - owner.x);
                const range = 145;
                const endX = owner.x + Math.cos(dirAngle) * range;
                const endY = owner.y + Math.sin(dirAngle) * range;
                world.addEffect({
                    type: 'cone',
                    x: owner.x,
                    y: owner.y,
                    angle: dirAngle,
                    spread: 0.62,
                    radius: range,
                    color: '#ef4444',
                    duration: 0.32,
                });
                world.addEffect({
                    type: 'beam',
                    x1: owner.x,
                    y1: owner.y,
                    x2: endX,
                    y2: endY,
                    color: '#f97316',
                    duration: 0.24,
                });
                const hostiles = world.findHostilesInRadius(owner, range + 15);
                for (let i = 0; i < hostiles.length; i++) {
                    const h = hostiles[i];
                    const ang = Math.atan2(h.y - owner.y, h.x - owner.x);
                    let diff = ang - dirAngle;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    if (Math.abs(diff) <= 0.64) {
                        const dmg = owner.computeAttackDamage(mult, { target: h });
                        owner.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Дыхание виверны', { isMelee: false });
                        if (h.alive) {
                            if (h.applyArmorBreak) h.applyArmorBreak(3.5, 0.3);
                            if (h.applyBleed) h.applyBleed(owner, owner.getEffectiveAttack() * 0.16, 2.5, 'Дыхание виверны');
                        }
                    }
                }
            },
        },

        crab_pinch: {
            id: 'crab_pinch',
            name: 'Хватка клешни',
            type: 'active',
            monsterOnly: true,
            color: '#0369a1',
            getCooldown(level) {
                return Number((9.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (1.0 + 0.08 * lv).toFixed(2);
                const weak = 20 + 3 * lv;
                return `Звериный: ближний удар на ${mult}× атаки, ослабляющий атаку врага на ${weak}% на 3с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.stats.attackRange + owner.radius + target.radius + 14;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const mult = (1.0 + 0.08 * lv) * (owner.echoPowerMult || 1);
                const weakPct = 0.2 + 0.03 * lv;
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Хватка клешни', { isMelee: true });
                if (target.alive && target.applyWeaken) {
                    target.applyWeaken(3.0, weakPct);
                }
                world.addEffect({
                    type: 'slash',
                    x1: owner.x,
                    y1: owner.y,
                    x2: target.x,
                    y2: target.y,
                    color: '#0284c7',
                    width: 3.2,
                    duration: 0.22,
                });
            },
        },

        hydra_heads: {
            id: 'hydra_heads',
            name: 'Многоголовость',
            type: 'passive',
            monsterOnly: true,
            color: '#0e7490',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const hit = (45 + 7.5 * lv).toFixed(1).replace('.0', '');
                const heal = (2.5 + 0.5 * lv).toFixed(1).replace('.0', '');
                return `Звериный пассивный: каждая 3-я автоатака наносит доп. удар на ${hit}% атаки и лечит ${heal}% макс. HP.`;
            },
        },

        kraken_tentacles: {
            id: 'kraken_tentacles',
            name: 'Хватка щупалец',
            type: 'active',
            monsterOnly: true,
            color: '#1e3a8a',
            getCooldown(level) {
                return Number((13.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.95 + 0.09 * lv).toFixed(2);
                const root = (1.2 + 0.15 * lv).toFixed(2);
                return `Звериный: щупальца в рад. 110 наносят ${mult}× атаки, обездвиживают на ${root}с и снижают темп атаки.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 105;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const mult = (0.95 + 0.09 * lv) * (owner.echoPowerMult || 1);
                const rootDur = 1.2 + 0.15 * lv;
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 110,
                    color: '#1d4ed8',
                    duration: 0.4,
                });
                const enemies = world.findHostilesInRadius(owner, 110);
                for (let i = 0; i < enemies.length; i++) {
                    const e = enemies[i];
                    const dmg = owner.computeAttackDamage(mult, { target: e });
                    owner.dealDamageTo(e, dmg.amount, dmg.isCrit, world, 'Хватка щупалец', { isMelee: false });
                    if (e.alive) {
                        e.applyRoot(rootDur);
                        e.applySlow(2.2, 0.78, 1.25);
                    }
                }
            },
        },

        scorpion_sting: {
            id: 'scorpion_sting',
            name: 'Жало скорпиона',
            type: 'active',
            monsterOnly: true,
            color: '#b45309',
            getCooldown(level) {
                return Number((8.5 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.95 + 0.08 * lv).toFixed(2);
                const bonus = 12 + 3 * lv;
                return `Звериный: удар на ${mult}× атаки; если цель отравлена/кровоточит — +${bonus} чистого урона, иначе травит.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.stats.attackRange + owner.radius + target.radius + 14;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const echo = owner.echoPowerMult || 1;
                const mult = (0.95 + 0.08 * lv) * echo;
                const hasDot = (target.poisonTimer || 0) > 0 || (target.bleedTimer || 0) > 0;
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Жало скорпиона', { isMelee: true });
                if (hasDot && target.alive) {
                    const pure = Math.round((12 + 3 * lv) * echo);
                    owner.dealDamageTo(target, pure, false, world, 'Жало скорпиона', { isMelee: true, armorPen: 1 });
                } else if (!hasDot && target.alive) {
                    target.applyPoison(owner, owner.getEffectiveAttack() * 0.13, 2.8, 0.2, 'Жало скорпиона');
                }
                world.addEffect({
                    type: 'slash',
                    x1: owner.x,
                    y1: owner.y,
                    x2: target.x,
                    y2: target.y,
                    color: '#d97706',
                    width: 3,
                    duration: 0.22,
                });
            },
        },

        basilisk_gaze: {
            id: 'basilisk_gaze',
            name: 'Окаменяющий взгляд',
            type: 'active',
            monsterOnly: true,
            noEcho: true,
            color: '#a16207',
            getCooldown(level) {
                return Number((13.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const stun = (1.0 + 0.15 * lvIndex(level)).toFixed(2);
                return `Звериный: взгляд до 135 окаменяет врага на ${stun}с (без атак и движения) и ломает 20% брони на 2.5с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 135;
            },
            execute(owner, target, world, level) {
                const stunDur = 1.0 + 0.15 * lvIndex(level);
                const mult = 0.45 * (owner.echoPowerMult || 1);
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Окаменяющий взгляд', { isMelee: false });
                if (target.alive) {
                    if (target.applyStun) target.applyStun(stunDur);
                    if (target.applyArmorBreak) target.applyArmorBreak(2.5, 0.2);
                }
                world.addEffect({
                    type: 'beam',
                    x1: owner.x,
                    y1: owner.y,
                    x2: target.x,
                    y2: target.y,
                    color: '#ca8a04',
                    duration: 0.28,
                });
                world.addEffect({
                    type: 'ring',
                    x: target.x,
                    y: target.y,
                    maxRadius: target.radius + 20,
                    color: '#78716c',
                    duration: 0.4,
                });
            },
        },

        sandworm_burrow: {
            id: 'sandworm_burrow',
            name: 'Подземный рывок',
            type: 'active',
            monsterOnly: true,
            noEcho: true,
            color: '#78350f',
            getCooldown(level) {
                return Number((14.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.15 + 0.1 * lvIndex(level)).toFixed(2);
                return `Звериный: на 0.6с уходит под землю (неуязвим), затем вырывается у цели (${mult}× в рад. 82 + толчок).`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && owner.burrowTimer <= 0 && target && target.alive && distToTarget <= 210;
            },
            execute(owner, target, world, level) {
                owner.burrowTimer = 0.6;
                owner.burrowTarget = target;
                owner.burrowMult = 1.15 + 0.1 * lvIndex(level);
                owner.burrowDestX = target.x;
                owner.burrowDestY = target.y;
                world.clearTargetsOn(owner);
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 42,
                    color: '#b45309',
                    duration: 0.4,
                });
            },
        },

        lynx_claw: {
            id: 'lynx_claw',
            name: 'Ледяной коготь',
            type: 'passive',
            monsterOnly: true,
            color: '#0284c7',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const crit = 5 + lv;
                const slow = 20 + 3 * lv;
                const critBonus = (0.12 + 0.04 * lv).toFixed(2);
                return `Звериный пассивный: +${crit}% шанса крита; криты замедляют на ${slow}% (1.4с) и добавляют +${critBonus}× к силе крита.`;
            },
        },

        yeti_avalanche: {
            id: 'yeti_avalanche',
            name: 'Снежная лавина',
            type: 'active',
            monsterOnly: true,
            color: '#1d4ed8',
            getCooldown(level) {
                return Number((11.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.95 + 0.08 * lvIndex(level)).toFixed(2);
                return `Звериный: снежная глыба до 170 наносит ${mult}× всем на пути, отталкивает и замедляет на 32% (2.2с).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 170;
            },
            execute(owner, target, world, level) {
                const mult = (0.95 + 0.08 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len;
                const uy = dy / len;
                const range = 170;
                const endX = owner.x + ux * range;
                const endY = owner.y + uy * range;

                world.addEffect({
                    type: 'beam',
                    x1: owner.x,
                    y1: owner.y,
                    x2: endX,
                    y2: endY,
                    color: '#93c5fd',
                    duration: 0.34,
                });

                const hostiles = world.findHostilesInRadius(owner, range + 22);
                for (let i = 0; i < hostiles.length; i++) {
                    const h = hostiles[i];
                    const rx = h.x - owner.x;
                    const ry = h.y - owner.y;
                    const proj = rx * ux + ry * uy;
                    if (proj < 0 || proj > range + h.radius) continue;
                    const perp = Math.abs(rx * uy - ry * ux);
                    if (perp <= 22 + h.radius) {
                        const dmg = owner.computeAttackDamage(mult, { target: h });
                        owner.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Снежная лавина', { isMelee: false });
                        if (h.alive) {
                            h.x = ArenaSim.Utils.clamp(h.x + ux * 36, h.radius, world.size - h.radius);
                            h.y = ArenaSim.Utils.clamp(h.y + uy * 36, h.radius, world.size - h.radius);
                            h.applySlow(2.2, 0.68, 1.15);
                        }
                    }
                }
            },
        },

        titan_winter: {
            id: 'titan_winter',
            name: 'Сердце вечной зимы',
            type: 'passive',
            monsterOnly: true,
            color: '#1e40af',
            getCooldown(level) {
                return Number((13.5 - 1.0 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const sh = 14 + 2 * lv;
                const mult = (0.85 + 0.075 * lv).toFixed(2);
                const cd = (13.5 - 1.0 * lv).toFixed(1);
                return `Звериный пассивный (КД ${cd}с): ледяной щит на ${sh}% HP; при сломе — взрыв (рад. 90, ${mult}×) и замедл. 32%.`;
            },
        },
    };

    const ALL_SKILL_IDS = Object.keys(SKILL_DEFINITIONS);
    const REGULAR_SKILL_IDS = ALL_SKILL_IDS.filter(
        (id) => !SKILL_DEFINITIONS[id].containerOnly && !SKILL_DEFINITIONS[id].monsterOnly
    );
    const UNIQUE_SKILL_IDS = ALL_SKILL_IDS.filter((id) => Boolean(SKILL_DEFINITIONS[id].containerOnly));
    const MONSTER_SKILL_IDS = ALL_SKILL_IDS.filter((id) => Boolean(SKILL_DEFINITIONS[id].monsterOnly));

    const MONSTER_SKILL_TIER_MAP = {};
    if (ArenaSim.Monsters && ArenaSim.Monsters.definitions) {
        const monDefs = ArenaSim.Monsters.definitions;
        const monKeys = Object.keys(monDefs);
        for (let i = 0; i < monKeys.length; i++) {
            const md = monDefs[monKeys[i]];
            if (md && md.signatureSkill) {
                MONSTER_SKILL_TIER_MAP[md.signatureSkill] = md.tier || 1;
            }
        }
    }

    const ARCHETYPE_PREFERRED_SKILLS = {
        balanced: [
            'dash', 'pierce_strike', 'shield', 'heal', 'shockwave', 'bleed_slash', 'blade_whirl',
            'vampirism', 'berserk', 'battle_momentum', 'executioner', 'second_wind',
            'boar_charge', 'hydra_heads', 'crab_pinch', 'wyvern_breath', 'sandworm_burrow', 'titan_winter',
            'phoenix_rebirth', 'dread_aura', 'soul_harvest',
        ],
        tank: [
            'shield', 'heal', 'shockwave', 'stone_skin', 'camp_totem', 'thorns', 'second_wind',
            'storm_resilience', 'unstoppable', 'vampirism',
            'ent_roots', 'troll_hide', 'golem_quake', 'kraken_tentacles', 'titan_winter', 'crab_pinch',
            'aegis_dome', 'dread_aura', 'phoenix_rebirth', 'time_rewind',
        ],
        assassin: [
            'dash', 'pierce_strike', 'smoke_screen', 'bleed_slash', 'hunter_mark', 'vampirism',
            'berserk', 'poison_blade', 'eagle_eye', 'evasion', 'executioner', 'battle_momentum',
            'griffin_dive', 'wolf_pack', 'lynx_claw', 'scorpion_sting', 'sandworm_burrow', 'manticore_spines',
            'mirror_clone', 'soul_harvest', 'time_rewind',
        ],
        scout: [
            'bolt', 'frost_flash', 'trap', 'hunter_mark', 'harpoon', 'fire_trail', 'blind_flash',
            'eagle_eye', 'monster_slayer', 'treasure_hunter', 'terrain_master', 'evasion',
            'manticore_spines', 'spider_cocoon', 'basilisk_gaze', 'yeti_avalanche', 'griffin_dive',
            'solar_beam', 'gravity_vortex', 'spell_echo', 'mirror_clone',
        ],
        mystic: [
            'bolt', 'frost_flash', 'chain_lightning', 'blind_flash', 'camp_totem', 'shield', 'heal',
            'battle_momentum', 'spider_cocoon', 'wyvern_breath', 'kraken_tentacles', 'basilisk_gaze',
            'yeti_avalanche', 'hydra_heads',
            'meteor_strike', 'solar_beam', 'gravity_vortex', 'spell_echo', 'time_rewind', 'aegis_dome', 'soul_harvest',
        ],
    };

    const DOT_SKILL_IDS = ['poison_blade', 'bleed_slash', 'spider_cocoon', 'manticore_spines', 'wyvern_breath'];

    function evaluateSkillFit(character, skillId, level, zoneProgress) {
        const def = SKILL_DEFINITIONS[skillId];
        if (!def) return 0;

        let score = 22;
        if (def.containerOnly) {
            score = 46;
        } else if (def.monsterOnly) {
            const tier = MONSTER_SKILL_TIER_MAP[skillId] || 1;
            score = tier === 3 ? 42 : tier === 2 ? 33 : 27;
        }

        const archId = character.archetype ? character.archetype.id : 'balanced';
        const pref = ARCHETYPE_PREFERRED_SKILLS[archId] || ARCHETYPE_PREFERRED_SKILLS.balanced;
        if (pref.indexOf(skillId) !== -1) {
            score += 10;
        }

        const effDef = character.getEffectiveDefense ? character.getEffectiveDefense() : character.stats.defense;
        const effAtk = character.getEffectiveAttack ? character.getEffectiveAttack() : character.stats.attack;
        const effCrit = character.getEffectiveCritChance ? character.getEffectiveCritChance() : character.stats.critChance;
        const maxHp = character.getMaxHp ? character.getMaxHp() : character.stats.maxHp;

        if ((skillId === 'golem_quake' || skillId === 'thorns') && effDef >= 13) score += 7;
        if ((skillId === 'golem_quake' || skillId === 'thorns') && effDef < 8 && (archId === 'assassin' || archId === 'scout')) score -= 4;
        if (skillId === 'lynx_claw' && effCrit >= 0.2) score += 6;
        if ((skillId === 'vampirism' || skillId === 'executioner' || skillId === 'berserk') && effAtk >= 21) score += 5;
        if ((skillId === 'ent_roots' || skillId === 'shield' || skillId === 'heal' || skillId === 'titan_winter') && maxHp >= 270) score += 4;

        let activeCount = 0;
        let hasOtherDot = false;
        for (let i = 0; i < character.skills.length; i++) {
            const s = character.skills[i];
            if (s.id === skillId) continue;
            if (s.type === 'active') activeCount++;
            if (DOT_SKILL_IDS.indexOf(s.id) !== -1) hasOtherDot = true;
        }

        if (skillId === 'scorpion_sting' && hasOtherDot) score += 8;
        if ((skillId === 'spell_echo' || skillId === 'battle_momentum') && activeCount >= 2) score += 7;
        if (skillId === 'spell_echo' && activeCount === 0) score -= 14;

        if (def.type === 'active' && activeCount <= 1) score += 4;
        if (def.type === 'passive' && activeCount >= 4) score += 4;

        const progress = zoneProgress || 0;
        if (skillId === 'monster_slayer' || skillId === 'treasure_hunter') {
            if (progress < 0.45) score += 6;
            else if (progress >= 0.65) score -= 12;
        }
        if (skillId === 'storm_resilience' && progress >= 0.6) score += 6;

        score += ((level || 1) - 1) * 7.5;
        return score;
    }

    function findReplaceableSkill(character, newSkillId, zoneProgress, minGain) {
        if (!character || !character.skills || character.skills.length === 0) return null;
        if (character.getSkill(newSkillId)) return null;

        const newScore = evaluateSkillFit(character, newSkillId, 1, zoneProgress);
        const threshold = minGain != null ? minGain : 4;

        let worstIdx = -1;
        let worstScore = Infinity;
        for (let i = 0; i < character.skills.length; i++) {
            const s = character.skills[i];
            const sc = evaluateSkillFit(character, s.id, s.level, zoneProgress);
            if (sc < worstScore) {
                worstScore = sc;
                worstIdx = i;
            }
        }

        if (worstIdx !== -1 && newScore >= worstScore + threshold) {
            return {
                index: worstIdx,
                skill: character.skills[worstIdx],
                oldScore: worstScore,
                newScore,
            };
        }
        return null;
    }

    ArenaSim.Skills = {
        definitions: SKILL_DEFINITIONS,
        allIds: ALL_SKILL_IDS,
        regularIds: REGULAR_SKILL_IDS,
        uniqueIds: UNIQUE_SKILL_IDS,
        monsterIds: MONSTER_SKILL_IDS,
        evaluateSkillFit,
        findReplaceableSkill,

        syncSkillInstance(inst) {
            const def = SKILL_DEFINITIONS[inst.id];
            if (!def) return inst;
            inst.cooldown = def.getCooldown(inst.level);
            inst.description = def.getDescription(inst.level);
            if (inst.remainingCooldown > inst.cooldown) {
                inst.remainingCooldown = inst.cooldown;
            }
            return inst;
        },

        createSkillInstance(skillId, source) {
            const def = SKILL_DEFINITIONS[skillId];
            if (!def) return null;
            const origin = source || 'start';
            return {
                id: def.id,
                name: def.name,
                type: def.type,
                containerOnly: Boolean(def.containerOnly),
                monsterOnly: Boolean(def.monsterOnly),
                level: 1,
                cooldown: def.getCooldown(1),
                remainingCooldown: 0,
                color: def.color,
                description: def.getDescription(1),
                source: origin,
                acquired: origin !== 'start',
                upgradedBy: null,
            };
        },

        rollInitialSkills(count) {
            const pool = REGULAR_SKILL_IDS.slice();
            const chosen = [];
            const total = Math.min(count, pool.length);
            for (let i = 0; i < total; i++) {
                const idx = Math.floor(Math.random() * pool.length);
                const id = pool.splice(idx, 1)[0];
                chosen.push(this.createSkillInstance(id, 'start'));
            }
            return chosen;
        },

        applySkillGrant(character, skillId, source, maxSlots, maxLevel, allowFallbackUpgrade, options) {
            const slotCap = maxSlots || 5;
            const levelCap = maxLevel || 5;
            const opts = options || {};
            const existing = character.getSkill(skillId);

            if (existing) {
                if (existing.level < levelCap) {
                    existing.level += 1;
                    existing.upgradedBy = source;
                    this.syncSkillInstance(existing);
                    return { action: 'upgrade', skill: existing };
                }
                if (!allowFallbackUpgrade) {
                    return { action: 'none', skill: null };
                }
            } else if (character.skills.length < slotCap) {
                const inst = this.createSkillInstance(skillId, source);
                character.skills.push(inst);
                return { action: 'acquire', skill: inst };
            } else if (opts.allowReplace) {
                const rep = findReplaceableSkill(character, skillId, opts.zoneProgress || 0, opts.replaceThreshold);
                if (rep) {
                    const inst = this.createSkillInstance(skillId, source);
                    character.skills[rep.index] = inst;
                    return { action: 'replace', skill: inst, replaced: rep.skill };
                }
            }

            if (allowFallbackUpgrade) {
                const upgradeable = character.skills.filter((s) => s.level < levelCap);
                if (upgradeable.length > 0) {
                    let picked = upgradeable[0];
                    let bestScore = -Infinity;
                    for (let i = 0; i < upgradeable.length; i++) {
                        const sc = evaluateSkillFit(character, upgradeable[i].id, upgradeable[i].level, opts.zoneProgress || 0);
                        if (sc > bestScore) {
                            bestScore = sc;
                            picked = upgradeable[i];
                        }
                    }
                    picked.level += 1;
                    picked.upgradedBy = source;
                    this.syncSkillInstance(picked);
                    return { action: 'upgrade', skill: picked };
                }
            }

            return { action: 'none', skill: null };
        },
    };
})(window);
