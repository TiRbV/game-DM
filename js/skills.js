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
                return Number((6.5 - 0.35 * lvIndex(level)).toFixed(1));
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
                const dmgMult = (1.22 + 0.1 * lv) * (owner.echoPowerMult || 1);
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
                return Number((4.6 - 0.25 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.95 + 0.1 * lvIndex(level)).toFixed(2);
                return `Дальнобойный маг. снаряд на ${mult}× маг. силы во врага в области видимости.`;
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
                const dmg = owner.computeAttackDamage(mult, { target, damageType: 'magic' });
                world.spawnProjectile({
                    owner,
                    x: owner.x,
                    y: owner.y,
                    vx: (dx / d) * speed,
                    vy: (dy / d) * speed,
                    radius: 4.8,
                    damage: dmg.amount,
                    isCrit: dmg.isCrit,
                    damageType: 'magic',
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
                return Number((10.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const pct = 28 + 4 * lv;
                const dur = (4.5 + 0.3 * lv).toFixed(1);
                return `Щит на ${dur}с, поглощающий ${pct}% от макс. здоровья + 0.45× маг. силы.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() * 0.75 && owner.shield <= 1 && owner.hp < owner.getMaxHp() * 0.92;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : 0;
                const amount = Math.round((owner.getMaxHp() * (0.28 + 0.04 * lv) + mp * 0.45) * (owner.echoPowerMult || 1));
                owner.grantShield(amount, 4.5 + 0.3 * lv, false);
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
                return Number((12.0 - 0.55 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const pct = (25 + 3.5 * lvIndex(level)).toFixed(1);
                return `Мгновенно восстанавливает ${pct}% макс. HP + 0.4× маг. силы (ИИ: при HP < 55%).`;
            },
            canUse(owner) {
                return owner.hp < owner.getMaxHp() * 0.55;
            },
            execute(owner, _target, world, level) {
                const pct = 0.25 + 0.035 * lvIndex(level);
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : 0;
                const healAmount = Math.round((owner.getMaxHp() * pct + mp * 0.4) * (owner.echoPowerMult || 1));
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
                return Number((7.8 - 0.35 * lvIndex(level)).toFixed(1));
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
                const dmgMult = (0.95 + 0.1 * lv) * (owner.echoPowerMult || 1);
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
                const mult = (1.1 + 0.1 * lv) * (owner.echoPowerMult || 1);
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
                return Number((8.2 - 0.4 * lvIndex(level)).toFixed(1));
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
                let mult = (0.82 + 0.09 * lv) * (owner.echoPowerMult || 1);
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
            noEcho: true,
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
                if (target && target.alive && distToTarget <= 155) return true;
                return (
                    owner.state === 'fleeing' ||
                    owner.state === 'avoiding' ||
                    owner.state === 'retreating_zone' ||
                    owner.state === 'seeking_heal'
                );
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const mult = (1.1 + 0.1 * lv) * (owner.echoPowerMult || 1);
                const rootDuration = 1.7 + 0.2 * lv;
                const dmg = owner.computeAttackDamage(mult);
                let tx = owner.x;
                let ty = owner.y;
                const isRetreating =
                    owner.state === 'fleeing' ||
                    owner.state === 'avoiding' ||
                    owner.state === 'retreating_zone' ||
                    owner.state === 'seeking_heal';
                if (target && target.isPointTarget) {
                    tx = ArenaSim.Utils.clamp(target.x, 24, world.size - 24);
                    ty = ArenaSim.Utils.clamp(target.y, 24, world.size - 24);
                } else if (!isRetreating && target && target.alive) {
                    const dx = target.x - owner.x;
                    const dy = target.y - owner.y;
                    const d = Math.hypot(dx, dy) || 1;
                    const step = Math.min(d, 58);
                    tx = ArenaSim.Utils.clamp(owner.x + (dx / d) * step, 24, world.size - 24);
                    ty = ArenaSim.Utils.clamp(owner.y + (dy / d) * step, 24, world.size - 24);
                }
                world.spawnTrap({
                    owner,
                    x: tx,
                    y: ty,
                    radius: 24,
                    damage: dmg.amount,
                    isCrit: dmg.isCrit,
                    rootDuration,
                    ttl: 24,
                    color: '#a16207',
                });
                world.addEffect({
                    type: 'ring',
                    x: tx,
                    y: ty,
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
            noEcho: true,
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
                const echo = owner.echoPowerMult || 1;
                const mult = (0.95 + 0.1 * lv) * echo;
                const dpsRatio = (0.14 + 0.03 * lv) * echo;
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
                const dur = (2.2 + 0.2 * lv) * (owner.echoPowerMult || 1);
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
            noEcho: true,
            color: '#16a34a',
            getCooldown(level) {
                return Number((14.5 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const pct = (5.8 + 0.8 * lvIndex(level)).toFixed(1);
                return `Ставит тотем на 5с (рад. 80): лечит владельца по ${pct}% макс. HP/с внутри зоны.`;
            },
            canUse(owner) {
                return owner.hp < owner.getMaxHp() * 0.65 && owner.state !== 'retreating_zone';
            },
            execute(owner, _target, world, level) {
                const healPctPerSec = 0.058 + 0.008 * lvIndex(level);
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
                return Number((11.5 - 0.55 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const spd = 18 + 3 * lv;
                const mult = (0.5 + 0.08 * lv).toFixed(2);
                return `На 3.5с даёт +${spd}% скорости и оставляет очаги огня (${mult}× маг. силы/с) за спиной.`;
            },
            canUse(owner, target, distToTarget) {
                if (target && target.alive && distToTarget <= 95) return true;
                const isRetreating =
                    owner.state === 'fleeing' ||
                    owner.state === 'avoiding' ||
                    owner.state === 'seeking_heal' ||
                    owner.state === 'retreating_zone';
                return isRetreating && target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const spdMult = 1.18 + 0.03 * lv;
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack();
                const dps = mp * (0.5 + 0.08 * lv) * (owner.echoPowerMult || 1);
                owner.speedBoostTimer = Math.max(owner.speedBoostTimer, 3.5);
                owner.speedBoostMult = Math.max(owner.speedBoostMult, spdMult);
                owner.fireTrailTimer = 3.5;
                owner.fireTrailDropTimer = 0.01;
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
            noEcho: true,
            color: '#64748b',
            getCooldown(level) {
                return Number((12.5 - 0.65 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const red = (32 + 4.5 * lv).toFixed(1);
                const dur = (3.1 + 0.3 * lv).toFixed(1);
                return `На ${dur}с снижает весь урон на ${red}% и даёт иммунитет к контролю (-15% скорости).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() * 0.75 && owner.hp < owner.getMaxHp() * 0.82 && owner.stoneTimer <= 0;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                owner.stoneTimer = 3.1 + 0.3 * lv;
                owner.stoneReduction = 0.32 + 0.045 * lv;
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
                owner.whirlMult = (0.36 + 0.03 * lvIndex(level)) * (owner.echoPowerMult || 1);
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
                return Number((14.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.85 + 0.15 * lvIndex(level)).toFixed(2);
                return `Уникальный: метеорит падает через 0.6с в рад. 115 (${mult}× атаки), оглушает центр (0.9с) и жжёт кратер 3.5с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const mult = 1.85 + 0.15 * lvIndex(level);
                world.spawnMeteor({
                    owner,
                    x: target.x,
                    y: target.y,
                    radius: 115,
                    delay: 0.6,
                    maxDelay: 0.6,
                    stunDuration: 0.9,
                    dmgMult: mult * (owner.echoPowerMult || 1),
                    craterDps: (owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack()) * 0.65 * (owner.echoPowerMult || 1),
                    damageType: 'magic',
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
                return Number((22.0 - 1.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const pct = 55 + 5 * lvIndex(level);
                return `Уникальный: при HP < 40% перематывает на 3с назад, снимает дебаффы, возвращает ${pct}% потерянного HP, -35% КД и 1.2с фазы.`;
            },
            canUse(owner) {
                if (owner.hp >= owner.getMaxHp() * 0.4) return false;
                const snap = owner.getRewindSnapshot();
                return snap && snap.hp > owner.hp + 15;
            },
            execute(owner, _target, world, level) {
                const snap = owner.getRewindSnapshot();
                if (!snap) return;
                const ratio = 0.55 + 0.05 * lvIndex(level);
                const oldX = owner.x;
                const oldY = owner.y;
                owner.x = ArenaSim.Utils.clamp(snap.x, owner.radius + 6, world.size - owner.radius - 6);
                owner.y = ArenaSim.Utils.clamp(snap.y, owner.radius + 6, world.size - owner.radius - 6);
                owner.clearNegativeEffects();
                owner.phaseDodgeTimer = Math.max(owner.phaseDodgeTimer || 0, 1.2);
                owner.reduceAllCooldownsPercent(0.35);
                const restore = Math.round(Math.max(0, snap.hp - owner.hp) * ratio);
                const actual = owner.heal(restore);
                world.addEffect({ type: 'ring', x: oldX, y: oldY, maxRadius: 52, color: '#38bdf8', duration: 0.45 });
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: 62, color: '#a855f7', duration: 0.5 });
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
                return Number((14.5 - 0.8 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dur = (3.2 + 0.25 * lv).toFixed(2);
                const mult = (0.5 + 0.06 * lv).toFixed(2);
                return `Уникальный: воронка рад. 135 на ${dur}с стягивает врагов, бьёт по ${mult}×/с и взрывается в конце на 1.10×.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const dur = 3.2 + 0.25 * lv;
                const echo = owner.echoPowerMult || 1;
                const mult = (0.5 + 0.06 * lv) * echo;
                world.spawnVortex({
                    owner,
                    x: target.x,
                    y: target.y,
                    radius: 135,
                    ttl: dur,
                    maxTtl: dur,
                    dps: (owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack()) * mult,
                    finalBurstMult: 1.15 * echo,
                    damageType: 'magic',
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
                return Number((17.0 - 1.0 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dur = (6.5 + 0.5 * lv).toFixed(1);
                const hp = 50 + 5 * lv;
                const atk = 60 + 5 * lv;
                return `Уникальный: двойник на ${dur}с (${hp}% HP, ${atk}% атаки), перехватывает фокус врагов и взрывается на 1.15×.`;
            },
            canUse(owner, target, distToTarget, world) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() && !world.hasActiveClone(owner);
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                world.spawnClone(owner, target, 6.5 + 0.5 * lv, 0.5 + 0.05 * lv, 0.6 + 0.05 * lv);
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
                const mult = (1.55 + 0.125 * lvIndex(level)).toFixed(2);
                return `Уникальный: луч длиной 280 на ${mult}× атаки, пробивает 65% защиты, рассеивает щиты и поджигает всех на линии.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 270;
            },
            execute(owner, target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const mult = (1.55 + 0.125 * lvIndex(level)) * echo;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len;
                const uy = dy / len;
                const beamLen = 280;
                const endX = owner.x + ux * beamLen;
                const endY = owner.y + uy * beamLen;

                world.addEffect({
                    type: 'beam',
                    x1: owner.x,
                    y1: owner.y,
                    x2: endX,
                    y2: endY,
                    color: '#fbbf24',
                    duration: 0.35,
                });

                const hostiles = world.findHostilesInRadius(owner, beamLen + 25);
                for (let i = 0; i < hostiles.length; i++) {
                    const h = hostiles[i];
                    const rx = h.x - owner.x;
                    const ry = h.y - owner.y;
                    const proj = rx * ux + ry * uy;
                    if (proj < 0 || proj > beamLen + h.radius) continue;
                    const perp = Math.abs(rx * uy - ry * ux);
                    if (perp <= 20 + h.radius) {
                        const dmg = owner.computeAttackDamage(mult, { target: h });
                        owner.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Прожигающий луч', {
                            isMelee: false,
                            armorPen: 0.65,
                            shatterShield: true,
                        });
                        if (h.alive && h.applyBleed) {
                            h.applyBleed(owner, owner.getEffectiveAttack() * 0.24 * echo, 3.0, 'Прожигающий луч');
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
                return Number((19.0 - 1.0 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const dur = (3.6 + 0.35 * lv).toFixed(2);
                const red = Math.round(45 + 3.75 * lv);
                return `Уникальный: купол рад. 90 на ${dur}с — снижает урон на ${red}%, лечит 4% HP/с и блокирует снаряды/зону.`;
            },
            canUse(owner, target, distToTarget, world) {
                const outside = !world.isInsideSafeZone(owner.x, owner.y);
                return (
                    !world.hasActiveDome(owner) &&
                    ((target && target.alive && distToTarget <= owner.getVisionRadius() * 0.85 && owner.hp < owner.getMaxHp() * 0.82) ||
                        (outside && owner.hp < owner.getMaxHp() * 0.8))
                );
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const dur = 3.6 + 0.35 * lv;
                world.spawnDome({
                    owner,
                    x: owner.x,
                    y: owner.y,
                    radius: 90,
                    ttl: dur,
                    maxTtl: dur,
                    dmgReduction: 0.48 + 0.04 * lv,
                    healPctPerSec: 0.052,
                    healTick: 0.5,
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
                const pct = 28 + 5 * lvIndex(level);
                return `Уникальный пассивный: -8% КД всех навыков и ${pct}% шанс повторить активный навык через 0.4с с силой 75%.`;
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
                const pct = 16 + 3 * lvIndex(level);
                return `Уникальный пассивный: враги в рад. 130 теряют ${pct}% атаки/защиты и 25% лечения; штраф фланка на 55% ниже.`;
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
                const cap = 12 + 2 * lvIndex(level);
                return `Уникальный пассивный: души до ${cap} (2 за Т3): +6 HP, +0.9 Атк, +1.5% темпа и +1.5% урона навыков за душу.`;
            },
        },

        phoenix_rebirth: {
            id: 'phoenix_rebirth',
            name: 'Феникс',
            type: 'passive',
            containerOnly: true,
            color: '#f59e0b',
            getCooldown(level) {
                return level >= 5 ? 150 : 9999;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const hp = 40 + 5 * lv;
                const mult = (1.6 + 0.15 * lv).toFixed(2);
                const cdNote = level >= 5 ? 'КД 150с' : '1 раз за матч';
                return `Уникальный пассивный (${cdNote}): возрождение с ${hp}% HP, 1.5с неуязвимости и огненной волной (${mult}× + поджог).`;
            },
        },

        reality_rift: {
            id: 'reality_rift',
            name: 'Разлом реальности',
            type: 'active',
            containerOnly: true,
            color: '#c026d3',
            getCooldown(level) {
                return Number((15.0 - 0.8 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.65 + 0.15 * lvIndex(level)).toFixed(2);
                return `Уникальный: скачок до 240 с ударом ${mult}× (55% пробития), взрывом разлома и +2с к КД врагов рядом.`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && target && target.alive && distToTarget <= 240;
            },
            execute(owner, target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const mult = (1.65 + 0.15 * lvIndex(level)) * echo;
                const burstMult = 0.95 * echo;
                const startX = owner.x;
                const startY = owner.y;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const step = Math.min(Math.max(0, d - owner.radius - target.radius + 4), 240);
                if (step > 0) {
                    owner.x = ArenaSim.Utils.clamp(owner.x + (dx / d) * step, owner.radius, world.size - owner.radius);
                    owner.y = ArenaSim.Utils.clamp(owner.y + (dy / d) * step, owner.radius, world.size - owner.radius);
                }
                world.addEffect({ type: 'dash', x1: startX, y1: startY, x2: owner.x, y2: owner.y, color: '#c026d3', duration: 0.3 });
                world.addEffect({ type: 'ring', x: startX, y: startY, maxRadius: 85, color: '#a855f7', duration: 0.35 });
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: 90, color: '#c026d3', duration: 0.4 });
                const hit = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, hit.amount, hit.isCrit, world, 'Разлом реальности', { isMelee: true, armorPen: 0.55 });
                const near = world.findHostilesInRadius(owner, 90);
                for (let i = 0; i < near.length; i++) {
                    const h = near[i];
                    if (h !== target) {
                        const bd = owner.computeAttackDamage(burstMult, { target: h });
                        owner.dealDamageTo(h, bd.amount, bd.isCrit, world, 'Разлом реальности', { isMelee: false, armorPen: 0.35 });
                    }
                    if (h.alive && !h.isMonster && h.skills) {
                        for (let s = 0; s < h.skills.length; s++) {
                            if (h.skills[s].type === 'active') {
                                h.skills[s].remainingCooldown = Math.min(h.skills[s].cooldown || 20, h.skills[s].remainingCooldown + 2.0);
                            }
                        }
                    }
                }
            },
        },

        star_storm: {
            id: 'star_storm',
            name: 'Звёздный шторм',
            type: 'active',
            containerOnly: true,
            noEcho: true,
            color: '#818cf8',
            getCooldown(level) {
                return Number((16.5 - 0.8 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.65 + 0.0625 * lvIndex(level)).toFixed(2);
                return `Уникальный: за 3.5с обрушивает 6 звёзд в рад. 190 (по ${mult}× AoE) и накладывает уязвимость +8% урона.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 190 && (owner.starStormTimer || 0) <= 0;
            },
            execute(owner, _target, world, level) {
                owner.starStormTimer = 3.5;
                owner.starStormTick = 0.05;
                owner.starStormMult = 0.65 + 0.0625 * lvIndex(level);
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: 190, color: '#818cf8', duration: 0.45 });
            },
        },

        blood_oath: {
            id: 'blood_oath',
            name: 'Клятва крови',
            type: 'active',
            containerOnly: true,
            noEcho: true,
            color: '#be123c',
            getCooldown(level) {
                return Number((18.0 - 1.0 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const share = Math.round(35 + 3.75 * lvIndex(level));
                return `Уникальный: связывает с врагом на 4.5с — ${share}% получаемого урона идёт в него, +30% вампиризма и анти-отброс.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 165 && (owner.bloodOathTimer || 0) <= 0;
            },
            execute(owner, target, world, level) {
                owner.bloodOathTimer = 4.5;
                owner.bloodOathTarget = target;
                owner.bloodOathShare = 0.35 + 0.0375 * lvIndex(level);
                world.addEffect({ type: 'beam', x1: owner.x, y1: owner.y, x2: target.x, y2: target.y, color: '#be123c', duration: 0.45 });
            },
        },

        arcane_overload: {
            id: 'arcane_overload',
            name: 'Перегрузка арканы',
            type: 'passive',
            containerOnly: true,
            color: '#3b82f6',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const amp = Math.round(45 + 6.25 * lvIndex(level));
                return `Уникальный пассивный: каждый 3-й активный навык бьёт в перегрузке (+${amp}% силы и пробивает 40% брони).`;
            },
        },

        unbreakable_will: {
            id: 'unbreakable_will',
            name: 'Несокрушимая воля',
            type: 'passive',
            containerOnly: true,
            color: '#eab308',
            getCooldown(level) {
                return 24;
            },
            getDescription(level) {
                const cap = (20 - 1.5 * lvIndex(level)).toFixed(1).replace('.0', '');
                return `Уникальный пассивный (КД 24с): удар не снимет >${cap}% макс. HP, заменяет стан замедлением; при HP < 45% даёт щит 22% и очищение.`;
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
                return Number((9.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.72 + 0.08 * lvIndex(level)).toFixed(2);
                return `Трофей Т3: веер из 5 шипов по ${mult}× (повтор 55%, 25% пробития) и глубокое кровотечение на 4с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const mult = (0.72 + 0.08 * lvIndex(level)) * echo;
                const baseAngle = Math.atan2(target.y - owner.y, target.x - owner.x);
                const angles = [-0.34, -0.17, 0, 0.17, 0.34];
                const speed = 470;
                const bleedDps = owner.getEffectiveAttack() * 0.16 * echo;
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
                        radius: 4.8,
                        damage: dmg.amount,
                        isCrit: dmg.isCrit,
                        color: '#9a3412',
                        maxDistance: owner.getVisionRadius() * 1.2,
                        skillName: 'Шипы мантикоры',
                        armorPen: 0.25,
                        bleedDps,
                        bleedDuration: 4.0,
                        volleyHitMap,
                        repeatHitMult: 0.55,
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
                const reg = (3.2 + 0.7 * lv).toFixed(1);
                const hp = 12 + 3 * lv;
                return `Трофей Т3 пассивный: +${reg} HP/с, +${hp}% макс. HP; при HP < 45% реген удваивается и урон по вам -15%.`;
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
                return Number((11.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.3 + 0.12 * lvIndex(level)).toFixed(2);
                return `Трофей Т3: конус до 165 на ${mult}×, ломает 40% брони на 4с, поджигает врагов и оставляет огонь.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 160;
            },
            execute(owner, target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const mult = (1.3 + 0.12 * lvIndex(level)) * echo;
                const dirAngle = Math.atan2(target.y - owner.y, target.x - owner.x);
                const range = 165;
                const endX = owner.x + Math.cos(dirAngle) * range;
                const endY = owner.y + Math.sin(dirAngle) * range;
                world.addEffect({
                    type: 'cone',
                    x: owner.x,
                    y: owner.y,
                    angle: dirAngle,
                    spread: 0.65,
                    radius: range,
                    color: '#ef4444',
                    duration: 0.34,
                });
                world.addEffect({
                    type: 'beam',
                    x1: owner.x,
                    y1: owner.y,
                    x2: endX,
                    y2: endY,
                    color: '#f97316',
                    duration: 0.26,
                });
                world.spawnFireZone({
                    owner,
                    kind: 'fire',
                    damageType: 'magic',
                    x: target.x,
                    y: target.y,
                    radius: 58,
                    dps: (owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack()) * 0.45 * echo,
                    ttl: 3.0,
                    tickTimer: 0.25,
                    skillName: 'Дыхание виверны',
                });
                const hostiles = world.findHostilesInRadius(owner, range + 15);
                for (let i = 0; i < hostiles.length; i++) {
                    const h = hostiles[i];
                    const ang = Math.atan2(h.y - owner.y, h.x - owner.x);
                    let diff = ang - dirAngle;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    if (Math.abs(diff) <= 0.67) {
                        const dmg = owner.computeAttackDamage(mult, { target: h, damageType: 'magic' });
                        owner.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Дыхание виверны', { isMelee: false, damageType: 'magic' });
                        if (h.alive) {
                            if (h.applyArmorBreak) h.applyArmorBreak(4.0, 0.4);
                            if (h.applyBleed) {
                                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack();
                                h.applyBleed(owner, mp * 0.24 * echo, 3.0, 'Дыхание виверны');
                            }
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
                return Number((12.5 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (1.15 + 0.1 * lv).toFixed(2);
                const root = (1.4 + 0.15 * lv).toFixed(2);
                return `Трофей Т3: щупальца в рад. 125 бьют на ${mult}× + 6% макс. HP цели, стягивают и обездвиживают на ${root}с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 120;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const echo = owner.echoPowerMult || 1;
                const mult = (1.15 + 0.1 * lv) * echo;
                const rootDur = 1.4 + 0.15 * lv;
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 125,
                    color: '#1d4ed8',
                    duration: 0.42,
                });
                const enemies = world.findHostilesInRadius(owner, 125);
                for (let i = 0; i < enemies.length; i++) {
                    const e = enemies[i];
                    const eMaxHp = e.isMonster ? e.stats.maxHp : e.getMaxHp();
                    const bonusHpDmg = Math.round(eMaxHp * 0.06 * echo);
                    const dmg = owner.computeAttackDamage(mult, { target: e });
                    owner.dealDamageTo(e, dmg.amount + bonusHpDmg, dmg.isCrit, world, 'Хватка щупалец', { isMelee: false });
                    if (e.alive) {
                        const dx = owner.x - e.x;
                        const dy = owner.y - e.y;
                        e.x = ArenaSim.Utils.clamp(e.x + dx * 0.35, e.radius, world.size - e.radius);
                        e.y = ArenaSim.Utils.clamp(e.y + dy * 0.35, e.radius, world.size - e.radius);
                        e.applyRoot(rootDur);
                        e.applySlow(2.4, 0.72, 1.28);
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
                return Number((13.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.4 + 0.12 * lvIndex(level)).toFixed(2);
                return `Трофей Т3: уходит под землю на 0.6с, вырывается у цели (${mult}× в рад. 96, стан 0.85с) и даёт щит 12% HP.`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && owner.burrowTimer <= 0 && target && target.alive && distToTarget <= 220;
            },
            execute(owner, target, world, level) {
                owner.burrowTimer = 0.6;
                owner.burrowTarget = target;
                owner.burrowMult = 1.4 + 0.12 * lvIndex(level);
                owner.burrowDestX = target.x;
                owner.burrowDestY = target.y;
                world.clearTargetsOn(owner);
                world.addEffect({
                    type: 'ring',
                    x: owner.x,
                    y: owner.y,
                    maxRadius: 46,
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
                return Number((11.5 - 0.85 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const sh = (18 + 2.5 * lv).toFixed(1).replace('.0', '');
                const mult = (1.15 + 0.1 * lv).toFixed(2);
                const cd = (11.5 - 0.85 * lv).toFixed(1);
                return `Трофей Т3 пассивный (КД ${cd}с): ледяной щит ${sh}% HP; при сломе — взрыв (рад. 105, ${mult}×) и стан 0.7с.`;
            },
        },

        thorn_bramble: {
            id: 'thorn_bramble',
            name: 'Железный терновник',
            type: 'passive',
            monsterOnly: true,
            color: '#78350f',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const refl = 12 + 3 * lvIndex(level);
                return `Звериный Т1 пассивный: отражает ${refl}% ближнего урона и накладывает кровотечение на атакующего.`;
            },
        },

        spore_cloud: {
            id: 'spore_cloud',
            name: 'Облако спор',
            type: 'active',
            monsterOnly: true,
            color: '#65a30d',
            getCooldown(level) {
                return Number((10.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const slow = 22 + 3 * lvIndex(level);
                return `Звериный Т1: ядовитые споры в рад. 95 вокруг цели (яд 3с и -${slow}% скорости атаки).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 145;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const echo = owner.echoPowerMult || 1;
                const slowAspd = 1.24 + 0.03 * lv;
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack();
                const dps = mp * (0.18 + 0.03 * lv) * echo;
                world.addEffect({ type: 'ring', x: target.x, y: target.y, maxRadius: 95, color: '#84cc16', duration: 0.4 });
                const enemies = world.findHostilesInRadius(owner, 220);
                for (let i = 0; i < enemies.length; i++) {
                    const e = enemies[i];
                    if (ArenaSim.Utils.distSq(target.x, target.y, e.x, e.y) <= 95 * 95) {
                        e.applyPoison(owner, dps, 3.0, 0.25, 'Облако спор');
                        e.applySlow(2.4, 0.85, slowAspd);
                    }
                }
            },
        },

        rune_burst: {
            id: 'rune_burst',
            name: 'Рунный всплеск',
            type: 'passive',
            monsterOnly: true,
            color: '#0891b2',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const mult = (0.75 + 0.1 * lvIndex(level)).toFixed(2);
                return `Звериный Т1 пассивный: при потере 25% макс. HP выпускает рунную волну (рад. 88) на ${mult}× атаки.`;
            },
        },

        ray_discharge: {
            id: 'ray_discharge',
            name: 'Разряд ската',
            type: 'active',
            monsterOnly: true,
            color: '#0284c7',
            getCooldown(level) {
                return Number((9.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.85 + 0.09 * lvIndex(level)).toFixed(2);
                return `Звериный Т1: цепной разряд по 2 врагам (${mult}× атаки) и +20% скорости на 2с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 150;
            },
            execute(owner, target, world, level) {
                const mult = (0.85 + 0.09 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const d1 = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, d1.amount, d1.isCrit, world, 'Разряд ската', { isMelee: false });
                world.addEffect({ type: 'lightning', x1: owner.x, y1: owner.y, x2: target.x, y2: target.y, color: '#38bdf8', duration: 0.24 });
                owner.speedBoostTimer = Math.max(owner.speedBoostTimer, 2.0);
                owner.speedBoostMult = Math.max(owner.speedBoostMult, 1.2);
                const near = world.findHostilesInRadius(owner, 220);
                let second = null;
                let bestSq = 110 * 110;
                for (let i = 0; i < near.length; i++) {
                    const cand = near[i];
                    if (cand === target || !cand.alive) continue;
                    const dSq = ArenaSim.Utils.distSq(target.x, target.y, cand.x, cand.y);
                    if (dSq <= bestSq) {
                        bestSq = dSq;
                        second = cand;
                    }
                }
                if (second) {
                    const d2 = owner.computeAttackDamage(mult * 0.78, { target: second });
                    owner.dealDamageTo(second, d2.amount, d2.isCrit, world, 'Разряд ската', { isMelee: false });
                    world.addEffect({ type: 'lightning', x1: target.x, y1: target.y, x2: second.x, y2: second.y, color: '#38bdf8', duration: 0.24 });
                }
            },
        },

        scarab_shell: {
            id: 'scarab_shell',
            name: 'Панцирь скарабея',
            type: 'active',
            monsterOnly: true,
            color: '#c2410c',
            getCooldown(level) {
                return Number((10.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const red = 22 + 3 * lvIndex(level);
                return `Звериный Т1: рывок с огненной зоной и снижением входящего урона на ${red}% на 2.5с.`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && target && target.alive && distToTarget <= 145;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const startX = owner.x;
                const startY = owner.y;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const step = Math.min(Math.max(0, d - owner.radius - target.radius + 4), 105);
                if (step > 0) {
                    owner.x = ArenaSim.Utils.clamp(owner.x + (dx / d) * step, owner.radius, world.size - owner.radius);
                    owner.y = ArenaSim.Utils.clamp(owner.y + (dy / d) * step, owner.radius, world.size - owner.radius);
                }
                owner.scarabShellTimer = 2.5;
                owner.scarabShellRed = 0.22 + 0.03 * lv;
                world.spawnFireZone({
                    owner,
                    kind: 'fire',
                    x: startX,
                    y: startY,
                    radius: 46,
                    dps: owner.getEffectiveAttack() * 0.36 * (owner.echoPowerMult || 1),
                    ttl: 2.8,
                    tickTimer: 0.25,
                    skillName: 'Панцирь скарабея',
                });
                world.addEffect({ type: 'dash', x1: startX, y1: startY, x2: owner.x, y2: owner.y, color: '#ea580c', duration: 0.25 });
            },
        },

        frost_dash: {
            id: 'frost_dash',
            name: 'Ледяной рывок',
            type: 'active',
            monsterOnly: true,
            color: '#38bdf8',
            getCooldown(level) {
                return Number((9.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.0 + 0.09 * lvIndex(level)).toFixed(2);
                return `Звериный Т1: рывок сквозь цель до 150 на ${mult}× атаки и обморожение (-30% скорости на 2с).`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && target && target.alive && distToTarget <= 155;
            },
            execute(owner, target, world, level) {
                const mult = (1.0 + 0.09 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const startX = owner.x;
                const startY = owner.y;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const step = Math.min(d + 24, 150);
                owner.x = ArenaSim.Utils.clamp(owner.x + (dx / d) * step, owner.radius, world.size - owner.radius);
                owner.y = ArenaSim.Utils.clamp(owner.y + (dy / d) * step, owner.radius, world.size - owner.radius);
                world.addEffect({ type: 'dash', x1: startX, y1: startY, x2: owner.x, y2: owner.y, color: '#38bdf8', duration: 0.24 });
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Ледяной рывок', { isMelee: true });
                if (target.alive) {
                    target.applySlow(2.0, 0.7, 1.15);
                }
            },
        },

        armor_stance: {
            id: 'armor_stance',
            name: 'Стойка доспеха',
            type: 'active',
            monsterOnly: true,
            noEcho: true,
            color: '#64748b',
            getCooldown(level) {
                return Number((11.0 - 0.55 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const red = 52 + 4 * lv;
                const mult = (1.35 + 0.12 * lv).toFixed(2);
                return `Звериный Т2: 1.6с снижает урон на ${red}%, затем наносит круговой удар в рад. 88 на ${mult}× атаки.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 95 && (owner.armorStanceTimer || 0) <= 0;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                owner.armorStanceTimer = 1.6;
                owner.armorStanceReduction = 0.52 + 0.04 * lv;
                owner.armorStanceMult = 1.35 + 0.12 * lv;
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: owner.radius + 24, color: '#94a3b8', duration: 0.4 });
            },
        },

        ether_step: {
            id: 'ether_step',
            name: 'Эфирный шаг',
            type: 'active',
            monsterOnly: true,
            color: '#9333ea',
            getCooldown(level) {
                return Number((10.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.15 + 0.1 * lvIndex(level)).toFixed(2);
                return `Звериный Т2: 0.7с уклонения в дымке, прыжок к врагу до 180 (${mult}× атаки) и +20% к урону навыков на 3с.`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && target && target.alive && distToTarget <= 180;
            },
            execute(owner, target, world, level) {
                const mult = (1.15 + 0.1 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const startX = owner.x;
                const startY = owner.y;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const tx = ArenaSim.Utils.clamp(target.x + (dx / d) * (target.radius + owner.radius + 4), owner.radius, world.size - owner.radius);
                const ty = ArenaSim.Utils.clamp(target.y + (dy / d) * (target.radius + owner.radius + 4), owner.radius, world.size - owner.radius);
                owner.x = tx;
                owner.y = ty;
                owner.phaseDodgeTimer = Math.max(owner.phaseDodgeTimer || 0, 0.7);
                owner.etherAmpTimer = 3.0;
                world.addEffect({ type: 'dash', x1: startX, y1: startY, x2: tx, y2: ty, color: '#c084fc', duration: 0.28 });
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Эфирный шаг', { isMelee: false });
            },
        },

        stone_form_skill: {
            id: 'stone_form_skill',
            name: 'Каменная форма',
            type: 'active',
            monsterOnly: true,
            noEcho: true,
            color: '#0e7490',
            getCooldown(level) {
                return Number((12.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const sh = 28 + 4 * lvIndex(level);
                return `Звериный Т2: на 2.2с даёт щит ${sh}% HP (+0.4× маг. силы) и +35% брони/сопр., затем удар (рад. 85, стан 0.6с).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 115 && (owner.gargoyleStoneTimer || 0) <= 0;
            },
            execute(owner, _target, world, level) {
                const shPct = 0.28 + 0.04 * lvIndex(level);
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : 0;
                owner.grantShield(Math.round(owner.getMaxHp() * shPct + mp * 0.4), 2.5, false);
                owner.gargoyleStoneTimer = 2.2;
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: owner.radius + 24, color: '#22d3ee', duration: 0.4 });
            },
        },

        abyss_song: {
            id: 'abyss_song',
            name: 'Песнь омута',
            type: 'active',
            monsterOnly: true,
            color: '#4f46e5',
            getCooldown(level) {
                return Number((11.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.95 + 0.09 * lv).toFixed(2);
                const brk = 25 + 2.5 * lv;
                return `Звериный Т2: притягивает до 2 врагов в рад. 155, бьёт на ${mult}× и ломает ${brk}% брони на 3.5с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 155;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const mult = (0.95 + 0.09 * lv) * (owner.echoPowerMult || 1);
                const brk = 0.25 + 0.025 * lv;
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: 155, color: '#6366f1', duration: 0.36 });
                const list = world.findHostilesInRadius(owner, 155).slice(0, 2);
                for (let i = 0; i < list.length; i++) {
                    const e = list[i];
                    const dx = owner.x - e.x;
                    const dy = owner.y - e.y;
                    e.x = ArenaSim.Utils.clamp(e.x + dx * 0.45, e.radius, world.size - e.radius);
                    e.y = ArenaSim.Utils.clamp(e.y + dy * 0.45, e.radius, world.size - e.radius);
                    const dmg = owner.computeAttackDamage(mult, { target: e });
                    owner.dealDamageTo(e, dmg.amount, dmg.isCrit, world, 'Песнь омута', { isMelee: false });
                    if (e.alive && e.applyArmorBreak) e.applyArmorBreak(3.5, brk);
                }
            },
        },

        ifrit_fury: {
            id: 'ifrit_fury',
            name: 'Ярость ифрита',
            type: 'active',
            monsterOnly: true,
            color: '#ea580c',
            getCooldown(level) {
                return Number((10.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.05 + 0.1 * lvIndex(level)).toFixed(2);
                return `Звериный Т2: огненный сгусток до 175 на ${mult}× атаки, поджигает цель и режет лечение на 45% (4с).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 175;
            },
            execute(owner, target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const mult = (1.05 + 0.1 * lvIndex(level)) * echo;
                const dx = target.x - owner.x;
                const dy = target.y - owner.y;
                const d = Math.hypot(dx, dy) || 1;
                const spd = 430;
                const dmg = owner.computeAttackDamage(mult, { target, damageType: 'magic' });
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack();
                world.spawnProjectile({
                    owner,
                    x: owner.x,
                    y: owner.y,
                    vx: (dx / d) * spd,
                    vy: (dy / d) * spd,
                    radius: 5.5,
                    damage: dmg.amount,
                    isCrit: dmg.isCrit,
                    damageType: 'magic',
                    color: '#f97316',
                    maxDistance: 195,
                    skillName: 'Ярость ифрита',
                    poisonDps: mp * 0.19 * echo,
                    poisonDuration: 4.0,
                    healCut: 0.45,
                });
            },
        },

        blizzard_shackles: {
            id: 'blizzard_shackles',
            name: 'Оковы вьюги',
            type: 'active',
            monsterOnly: true,
            color: '#0ea5e9',
            getCooldown(level) {
                return Number((11.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const amp = 18 + 3 * lvIndex(level);
                return `Звериный Т2: ледяная вспышка в рад. 110 (0.95×), замедляет на 35% и даёт хрупкость (+${amp}% урона на 3с).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 105;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const mult = (0.95 + 0.08 * lv) * (owner.echoPowerMult || 1);
                const amp = 0.18 + 0.03 * lv;
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: 110, color: '#38bdf8', duration: 0.36 });
                const near = world.findHostilesInRadius(owner, 110);
                for (let i = 0; i < near.length; i++) {
                    const e = near[i];
                    const dmg = owner.computeAttackDamage(mult, { target: e });
                    owner.dealDamageTo(e, dmg.amount, dmg.isCrit, world, 'Оковы вьюги', { isMelee: false });
                    if (e.alive) {
                        e.applySlow(2.5, 0.65, 1.2);
                        if (!e.isMonster) {
                            e.fragileTimer = Math.max(e.fragileTimer || 0, 3.0);
                            e.fragileAmp = Math.max(e.fragileAmp || 0, amp);
                        } else {
                            e.applyMark(3.0, amp);
                        }
                    }
                }
            },
        },

        steel_feather_gale: {
            id: 'steel_feather_gale',
            name: 'Вихрь стальных перьев',
            type: 'active',
            monsterOnly: true,
            color: '#475569',
            getCooldown(level) {
                return Number((11.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.35 + 0.125 * lvIndex(level)).toFixed(2);
                return `Трофей Т3: шквал в рад. 125 (${mult}× атаки, отброс, кровотечение) и +25% уклонения на 2.5с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 120;
            },
            execute(owner, _target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const mult = (1.35 + 0.125 * lvIndex(level)) * echo;
                owner.evasionBuffTimer = 2.5;
                owner.evasionBuffBonus = 0.25;
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: 125, color: '#cbd5e1', duration: 0.36 });
                const near = world.findHostilesInRadius(owner, 125);
                for (let i = 0; i < near.length; i++) {
                    const e = near[i];
                    const dmg = owner.computeAttackDamage(mult, { target: e });
                    owner.dealDamageTo(e, dmg.amount, dmg.isCrit, world, 'Вихрь стальных перьев', { isMelee: false });
                    if (e.alive) {
                        e.applyBleed(owner, owner.getEffectiveAttack() * 0.18 * echo, 3.5, 'Вихрь стальных перьев');
                        const dx = e.x - owner.x;
                        const dy = e.y - owner.y;
                        const d = Math.hypot(dx, dy) || 1;
                        e.x = ArenaSim.Utils.clamp(e.x + (dx / d) * 40, e.radius, world.size - e.radius);
                        e.y = ArenaSim.Utils.clamp(e.y + (dy / d) * 40, e.radius, world.size - e.radius);
                    }
                }
            },
        },

        shrine_call: {
            id: 'shrine_call',
            name: 'Зов капища',
            type: 'active',
            monsterOnly: true,
            color: '#581c87',
            getCooldown(level) {
                return Number((13.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.45 + 0.05 * lvIndex(level)).toFixed(2);
                return `Трофей Т3: проклятая зона рад. 120 на 3.5с: замедляет и вытягивает ${mult}×/с врагов в ваше HP.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const mult = (0.45 + 0.05 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack();
                world.spawnFireZone({
                    owner,
                    kind: 'cursed',
                    damageType: 'magic',
                    drainToOwner: true,
                    x: target.x,
                    y: target.y,
                    radius: 120,
                    dps: mp * mult,
                    ttl: 3.5,
                    tickTimer: 0.25,
                    skillName: 'Зов капища',
                });
                world.addEffect({ type: 'ring', x: target.x, y: target.y, maxRadius: 120, color: '#a855f7', duration: 0.4 });
            },
        },

        monolith_throw: {
            id: 'monolith_throw',
            name: 'Бросок монолита',
            type: 'active',
            monsterOnly: true,
            color: '#155e75',
            getCooldown(level) {
                return Number((12.5 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.3 + 0.11 * lvIndex(level)).toFixed(2);
                return `Трофей Т3: бросает рунный валун до 190 — взрыв (рад. 95) на ${mult}× + 1.2× защиты и оглушение 1.0с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 190;
            },
            execute(owner, target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const mult = (1.3 + 0.11 * lvIndex(level)) * echo;
                const defBonus = Math.round(owner.getEffectiveDefense() * 1.2 * echo);
                const tx = target.x;
                const ty = target.y;
                world.addEffect({ type: 'dash', x1: owner.x, y1: owner.y, x2: tx, y2: ty, color: '#22d3ee', duration: 0.28 });
                world.addEffect({ type: 'ring', x: tx, y: ty, maxRadius: 95, color: '#22d3ee', duration: 0.4 });
                const near = world.findHostilesInRadius(owner, 285);
                for (let i = 0; i < near.length; i++) {
                    const e = near[i];
                    if (ArenaSim.Utils.distSq(tx, ty, e.x, e.y) <= 95 * 95) {
                        const dmg = owner.computeAttackDamage(mult, { target: e });
                        owner.dealDamageTo(e, dmg.amount + defBonus, dmg.isCrit, world, 'Бросок монолита', { isMelee: false });
                        if (e.alive && e.applyStun) e.applyStun(1.0);
                    }
                }
            },
        },

        tidal_surge: {
            id: 'tidal_surge',
            name: 'Приливной вал',
            type: 'active',
            monsterOnly: true,
            color: '#1e3a8a',
            getCooldown(level) {
                return Number((12.0 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (1.25 + 0.11 * lv).toFixed(2);
                const sh = 14 + 2 * lv;
                return `Трофей Т3: волна рад. 135 (${mult}×, отброс, замедление) и щит ${sh}% HP за каждого задетого врага.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 130;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                const mult = (1.25 + 0.11 * lv) * (owner.echoPowerMult || 1);
                const shPerHit = 0.14 + 0.02 * lv;
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: 135, color: '#38bdf8', duration: 0.4 });
                const near = world.findHostilesInRadius(owner, 135);
                let hits = 0;
                for (let i = 0; i < near.length; i++) {
                    const e = near[i];
                    hits += 1;
                    const dmg = owner.computeAttackDamage(mult, { target: e });
                    owner.dealDamageTo(e, dmg.amount, dmg.isCrit, world, 'Приливной вал', { isMelee: false });
                    if (e.alive) {
                        e.applySlow(2.2, 0.72, 1.2);
                        const dx = e.x - owner.x;
                        const dy = e.y - owner.y;
                        const d = Math.hypot(dx, dy) || 1;
                        e.x = ArenaSim.Utils.clamp(e.x + (dx / d) * 38, e.radius, world.size - e.radius);
                        e.y = ArenaSim.Utils.clamp(e.y + (dy / d) * 38, e.radius, world.size - e.radius);
                    }
                }
                if (hits > 0) {
                    const totalSh = Math.round(owner.getMaxHp() * Math.min(0.45, shPerHit * hits));
                    owner.grantShield(totalSh, 4.0, false);
                }
            },
        },

        magma_eruption: {
            id: 'magma_eruption',
            name: 'Магмовый изверг',
            type: 'active',
            monsterOnly: true,
            color: '#dc2626',
            getCooldown(level) {
                return Number((13.0 - 0.7 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.45 + 0.125 * lvIndex(level)).toFixed(2);
                return `Трофей Т3: извержение под целью (рад. 105, ${mult}×, 35% пробития) и горящая лавовая лужа на 3.5с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const mult = (1.45 + 0.125 * lvIndex(level)) * echo;
                const tx = target.x;
                const ty = target.y;
                world.addEffect({ type: 'burst', x: tx, y: ty, color: '#f97316', maxRadius: 85, duration: 0.4 });
                world.addEffect({ type: 'ring', x: tx, y: ty, maxRadius: 105, color: '#fbbf24', duration: 0.42 });
                const near = world.findHostilesInRadius(owner, owner.getVisionRadius() + 110);
                for (let i = 0; i < near.length; i++) {
                    const e = near[i];
                    if (ArenaSim.Utils.distSq(tx, ty, e.x, e.y) <= 105 * 105) {
                        const dmg = owner.computeAttackDamage(mult, { target: e });
                        owner.dealDamageTo(e, dmg.amount, dmg.isCrit, world, 'Магмовый изверг', { isMelee: false, armorPen: 0.35 });
                    }
                }
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack();
                world.spawnFireZone({
                    owner,
                    kind: 'magma',
                    damageType: 'magic',
                    x: tx,
                    y: ty,
                    radius: 68,
                    dps: mp * 0.5 * echo,
                    ttl: 3.5,
                    tickTimer: 0.25,
                    skillName: 'Магмовый изверг',
                });
            },
        },

        permafrost_hunger: {
            id: 'permafrost_hunger',
            name: 'Голод мерзлоты',
            type: 'active',
            monsterOnly: true,
            color: '#1d4ed8',
            getCooldown(level) {
                return Number((11.0 - 0.6 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.55 + 0.05 * lvIndex(level)).toFixed(2);
                return `Трофей Т3: 3 ледяных удара по ${mult}× (+до 45% по раненым) с 45% вампиризмом и обморожением.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.stats.attackRange + owner.radius + target.radius + 18;
            },
            execute(owner, target, world, level) {
                const echo = owner.echoPowerMult || 1;
                const baseMult = (0.55 + 0.05 * lvIndex(level)) * echo;
                const tMax = target.isMonster ? target.stats.maxHp : target.getMaxHp();
                const missing = Math.max(0, 1 - target.hp / Math.max(1, tMax));
                const finalMult = baseMult * (1 + missing * 0.45);
                let totalApplied = 0;
                for (let hit = 0; hit < 3; hit++) {
                    if (!target.alive) break;
                    const dmg = owner.computeAttackDamage(finalMult, { target });
                    totalApplied += owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Голод мерзлоты', { isMelee: true });
                }
                if (totalApplied > 0) {
                    owner.heal(Math.max(1, Math.round(totalApplied * 0.45)));
                }
                if (target.alive) {
                    target.applySlow(2.2, 0.72, 1.18);
                }
            },
        },

        shield_shatter: {
            id: 'shield_shatter',
            name: 'Раскол щита',
            type: 'active',
            color: '#0284c7',
            getCooldown(level) {
                return Number((8.5 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (1.0 + 0.1 * lvIndex(level)).toFixed(2);
                return `Удар на ${mult}× (2.5× по щитам), взрывает сломанный щит и ломает 20% брони на 3с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.stats.attackRange + owner.radius + target.radius + 14;
            },
            execute(owner, target, world, level) {
                const mult = (1.0 + 0.1 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Раскол щита', {
                    isMelee: true,
                    shieldMultiplier: 2.5,
                    shatterShield: true,
                });
                if (target.alive && target.applyArmorBreak) {
                    target.applyArmorBreak(3.0, 0.2);
                }
            },
        },

        backflip: {
            id: 'backflip',
            name: 'Отскок',
            type: 'active',
            noEcho: true,
            color: '#06b6d4',
            getCooldown(level) {
                return Number((10.0 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.85 + 0.09 * lvIndex(level)).toFixed(2);
                return `Прыжок назад на 110 от врага и выстрел на ${mult}× с замедлением преследователя (35% на 1.8с).`;
            },
            canUse(owner, target, distToTarget) {
                return owner.rootTimer <= 0 && target && target.alive && distToTarget <= 95;
            },
            execute(owner, target, world, level) {
                const mult = (0.85 + 0.09 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const startX = owner.x;
                const startY = owner.y;
                const dx = owner.x - target.x;
                const dy = owner.y - target.y;
                const d = Math.hypot(dx, dy) || 1;
                owner.x = ArenaSim.Utils.clamp(owner.x + (dx / d) * 110, owner.radius, world.size - owner.radius);
                owner.y = ArenaSim.Utils.clamp(owner.y + (dy / d) * 110, owner.radius, world.size - owner.radius);
                world.addEffect({ type: 'dash', x1: startX, y1: startY, x2: owner.x, y2: owner.y, color: '#06b6d4', duration: 0.22 });
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Отскок', { isMelee: false });
                if (target.alive) {
                    target.applySlow(1.8, 0.65, 1.15);
                }
            },
        },

        weakness_curse: {
            id: 'weakness_curse',
            name: 'Проклятие слабости',
            type: 'active',
            color: '#7c3aed',
            getCooldown(level) {
                return Number((11.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const weak = 20 + 3 * lvIndex(level);
                return `На 4с снижает атаку цели на ${weak}% и её входящее лечение на 40%.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const weak = 0.2 + 0.03 * lvIndex(level);
                const dur = 4.0 * (owner.echoPowerMult || 1);
                if (target.applyWeaken) target.applyWeaken(dur, weak);
                if (!target.isMonster) {
                    target.weaknessHealCutTimer = Math.max(target.weaknessHealCutTimer || 0, dur);
                    target.weaknessHealCut = Math.max(target.weaknessHealCut || 0, 0.4);
                }
                world.addEffect({ type: 'ring', x: target.x, y: target.y, maxRadius: target.radius + 22, color: '#7c3aed', duration: 0.35 });
            },
        },

        double_strike: {
            id: 'double_strike',
            name: 'Двойной выпад',
            type: 'active',
            color: '#f59e0b',
            getCooldown(level) {
                return Number((7.5 - 0.4 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.68 + 0.05 * lvIndex(level)).toFixed(2);
                return `Два быстрых удара подряд по ${mult}× атаки (оба критуют и накладывают эффекты автоатаки).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.stats.attackRange + owner.radius + target.radius + 14;
            },
            execute(owner, target, world, level) {
                const mult = (0.68 + 0.05 * lvIndex(level)) * (owner.echoPowerMult || 1);
                for (let hit = 0; hit < 2; hit++) {
                    if (!target.alive) break;
                    const dmg = owner.computeAttackDamage(mult, { target });
                    owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Двойной выпад', { isMelee: true, isBasicAttack: true });
                }
            },
        },

        earth_spike: {
            id: 'earth_spike',
            name: 'Земляной шип',
            type: 'active',
            color: '#92400e',
            getCooldown(level) {
                return Number((10.5 - 0.5 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mult = (0.9 + 0.09 * lv).toFixed(2);
                const root = (1.1 + 0.15 * lv).toFixed(2);
                return `Шип под целью до 160 на ${mult}× атаки и обездвиживание на ${root}с.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 160;
            },
            execute(owner, target, world, level) {
                const lv = lvIndex(level);
                const mult = (0.9 + 0.09 * lv) * (owner.echoPowerMult || 1);
                const root = 1.1 + 0.15 * lv;
                const dmg = owner.computeAttackDamage(mult, { target });
                owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Земляной шип', { isMelee: false });
                if (target.alive) target.applyRoot(root);
                world.addEffect({ type: 'ring', x: target.x, y: target.y, maxRadius: target.radius + 22, color: '#92400e', duration: 0.35 });
            },
        },

        battle_cry: {
            id: 'battle_cry',
            name: 'Боевой клич',
            type: 'active',
            noEcho: true,
            color: '#ef4444',
            getCooldown(level) {
                return Number((12.5 - 0.55 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const atk = 24 + 4 * lv;
                const aspd = (22 + 3.5 * lv).toFixed(1);
                return `Снимает замедление и на 4.5с даёт +${atk}% к физ. атаке и маг. силе, +${aspd}% скорости атаки.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() * 0.85 && (owner.battleCryTimer || 0) <= 0;
            },
            execute(owner, _target, world, level) {
                const lv = lvIndex(level);
                owner.slowTimer = 0;
                owner.slowMoveMult = 1;
                owner.slowAttackMult = 1;
                owner.battleCryTimer = 4.5;
                owner.battleCryAtkBonus = 0.24 + 0.04 * lv;
                owner.battleCryAspdBonus = 0.22 + 0.035 * lv;
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: owner.radius + 30, color: '#ef4444', duration: 0.38 });
            },
        },

        life_drain: {
            id: 'life_drain',
            name: 'Высасывание жизни',
            type: 'active',
            color: '#be185d',
            getCooldown(level) {
                return Number((9.4 - 0.45 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.95 + 0.1 * lvIndex(level)).toFixed(2);
                return `Луч до 135 на ${mult}× маг. силы, лечит владельца на 68% от нанесённого урона.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 135 && owner.hp < owner.getMaxHp() * 0.94;
            },
            execute(owner, target, world, level) {
                const mult = (0.95 + 0.1 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const dmg = owner.computeAttackDamage(mult, { target, damageType: 'magic' });
                const applied = owner.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Высасывание жизни', { isMelee: false, damageType: 'magic' });
                if (applied > 0) {
                    owner.heal(Math.max(1, Math.round(applied * 0.68)));
                }
                world.addEffect({ type: 'beam', x1: owner.x, y1: owner.y, x2: target.x, y2: target.y, color: '#db2777', duration: 0.28 });
            },
        },

        poison_flask: {
            id: 'poison_flask',
            name: 'Ядовитая колба',
            type: 'active',
            color: '#84cc16',
            getCooldown(level) {
                return Number((10.2 - 0.45 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.34 + 0.06 * lvIndex(level)).toFixed(2);
                return `Токсичная лужа до 155 (рад. 72 на 4с): урон ${mult}× маг. силы/с и -35% к лечению врагов.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= 155;
            },
            execute(owner, target, world, level) {
                const mult = (0.34 + 0.06 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const mp = owner.getEffectiveMagicPower ? owner.getEffectiveMagicPower() : owner.getEffectiveAttack();
                world.spawnFireZone({
                    owner,
                    kind: 'poison',
                    damageType: 'magic',
                    healCut: 0.35,
                    x: target.x,
                    y: target.y,
                    radius: 72,
                    dps: mp * mult,
                    ttl: 4.0,
                    tickTimer: 0.25,
                    skillName: 'Ядовитая колба',
                });
                world.addEffect({ type: 'ring', x: target.x, y: target.y, maxRadius: 72, color: '#84cc16', duration: 0.36 });
            },
        },

        mirror_counter: {
            id: 'mirror_counter',
            name: 'Зеркальный отпор',
            type: 'active',
            noEcho: true,
            color: '#38bdf8',
            getCooldown(level) {
                return Number((12.0 - 0.55 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const refl = 48 + 6 * lvIndex(level);
                return `На 2.5с снижает входящий урон на 40% и отражает ${refl}% любого урона обратно врагу.`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius() * 0.75 && (owner.mirrorCounterTimer || 0) <= 0;
            },
            execute(owner, _target, world, level) {
                owner.mirrorCounterTimer = 2.5;
                owner.mirrorCounterRatio = 0.48 + 0.06 * lvIndex(level);
                world.addEffect({ type: 'ring', x: owner.x, y: owner.y, maxRadius: owner.radius + 24, color: '#38bdf8', duration: 0.4 });
            },
        },

        fan_of_knives: {
            id: 'fan_of_knives',
            name: 'Веер клинков',
            type: 'active',
            color: '#64748b',
            getCooldown(level) {
                return Number((7.6 - 0.35 * lvIndex(level)).toFixed(1));
            },
            getDescription(level) {
                const mult = (0.58 + 0.06 * lvIndex(level)).toFixed(2);
                return `Выпускает 4 ножа веером перед собой (по ${mult}× атаки; повторные в ту же цель 45%).`;
            },
            canUse(owner, target, distToTarget) {
                return target && target.alive && distToTarget <= owner.getVisionRadius();
            },
            execute(owner, target, world, level) {
                const mult = (0.58 + 0.06 * lvIndex(level)) * (owner.echoPowerMult || 1);
                const baseAngle = Math.atan2(target.y - owner.y, target.x - owner.x);
                const angles = [-0.3, -0.1, 0.1, 0.3];
                const speed = 470;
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
                        radius: 4.0,
                        damage: dmg.amount,
                        isCrit: dmg.isCrit,
                        color: '#64748b',
                        maxDistance: owner.getVisionRadius() * 1.1,
                        skillName: 'Веер клинков',
                        volleyHitMap,
                        repeatHitMult: 0.45,
                    });
                }
            },
        },

        arcane_might: {
            id: 'arcane_might',
            name: 'Чародейская мощь',
            type: 'passive',
            color: '#8b5cf6',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const mp = 4 + 2 * lv;
                const dmg = 16 + 5 * lv;
                const cdr = 7 + 2 * lv;
                return `Пассивный: +${mp} маг. силы, +${dmg}% урона маг. навыков (+8% прочих) и -${cdr}% КД.`;
            },
        },

        giant_slayer: {
            id: 'giant_slayer',
            name: 'Сокрушитель великанов',
            type: 'passive',
            color: '#e11d48',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const pct = 3 + lvIndex(level);
                return `Пассивный: атаки и навыки наносят доп. чистый урон в размере ${pct}% от разницы макс. HP, если враг прочнее.`;
            },
        },

        survival_instinct: {
            id: 'survival_instinct',
            name: 'Инстинкт выживания',
            type: 'passive',
            color: '#14b8a6',
            getCooldown() {
                return 10;
            },
            getDescription(level) {
                const sh = 14 + 2 * lvIndex(level);
                return `Пассивный (КД 10с): при разовом ударе >15% макс. HP даёт щит ${sh}% HP и +22% скорости на 2с.`;
            },
        },

        cold_blood: {
            id: 'cold_blood',
            name: 'Хладнокровие',
            type: 'passive',
            color: '#0f766e',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const pen = (4 + 0.8 * lv).toFixed(1);
                const crit = (2.5 + 0.5 * lv).toFixed(1);
                return `Пассивный: удары по одной цели копят до 5 стаков (каждый +${pen}% пробития брони/магии и +${crit}% крита).`;
            },
        },

        duelist_stance: {
            id: 'duelist_stance',
            name: 'Дуэлянт',
            type: 'passive',
            color: '#f97316',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const atk = (14 + 3.5 * lv).toFixed(1);
                const dr = (12 + 2.5 * lv).toFixed(1);
                return `Пассивный: в бою 1 на 1 (нет других врагов в рад. 140) даёт +${atk}% урона и -${dr}% входящего урона.`;
            },
        },

        momentum_steal: {
            id: 'momentum_steal',
            name: 'Похититель импульса',
            type: 'passive',
            color: '#06b6d4',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const pct = 8 + 2 * lvIndex(level);
                return `Пассивный: автоатаки воруют ${pct}% скорости движения и атаки у цели на 2с.`;
            },
        },

        iron_will: {
            id: 'iron_will',
            name: 'Крепкий дух',
            type: 'passive',
            color: '#10b981',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const lv = lvIndex(level);
                const hp = 10 + 3 * lv;
                const hs = 16 + 5 * lv;
                const mr = 2 + lv;
                return `Пассивный: +${hp}% макс. HP, +${hs}% к силе лечений/щитов и +${mr} маг. сопротивления.`;
            },
        },

        trophy_temper: {
            id: 'trophy_temper',
            name: 'Трофейная закалка',
            type: 'passive',
            color: '#d97706',
            getCooldown() {
                return 0;
            },
            getDescription(level) {
                const cap = 6 + lvIndex(level);
                return `Пассивный: победа над бойцом или Т2/Т3 монстром даёт стак (до ${cap}): +1.4 Физ./Маг. силы и +1.0 Брони/Сопр.`;
            },
        },
    };

    const SKILL_DAMAGE_TYPES = {
        dash: 'physical',
        pierce_strike: 'physical',
        trap: 'physical',
        harpoon: 'physical',
        bleed_slash: 'physical',
        blade_whirl: 'physical',
        blood_oath: 'physical',
        boar_charge: 'physical',
        griffin_dive: 'physical',
        manticore_spines: 'physical',
        golem_quake: 'physical',
        crab_pinch: 'physical',
        scorpion_sting: 'physical',
        sandworm_burrow: 'physical',
        yeti_avalanche: 'physical',
        scarab_shell: 'physical',
        steel_feather_gale: 'physical',
        monolith_throw: 'physical',
        shield_shatter: 'physical',
        backflip: 'physical',
        double_strike: 'physical',
        fan_of_knives: 'physical',
        berserk: 'physical',
        poison_blade: 'physical',
        eagle_eye: 'physical',
        thorns: 'physical',
        executioner: 'physical',
        wolf_pack: 'physical',
        hydra_heads: 'physical',
        lynx_claw: 'physical',
        thorn_bramble: 'physical',
        cold_blood: 'physical',
        duelist_stance: 'physical',
        momentum_steal: 'physical',

        bolt: 'magic',
        shockwave: 'magic',
        frost_flash: 'magic',
        chain_lightning: 'magic',
        blind_flash: 'magic',
        fire_trail: 'magic',
        meteor_strike: 'magic',
        gravity_vortex: 'magic',
        solar_beam: 'magic',
        reality_rift: 'magic',
        star_storm: 'magic',
        spider_cocoon: 'magic',
        wyvern_breath: 'magic',
        kraken_tentacles: 'magic',
        basilisk_gaze: 'magic',
        spore_cloud: 'magic',
        ray_discharge: 'magic',
        frost_dash: 'magic',
        ether_step: 'magic',
        abyss_song: 'magic',
        ifrit_fury: 'magic',
        blizzard_shackles: 'magic',
        shrine_call: 'magic',
        tidal_surge: 'magic',
        magma_eruption: 'magic',
        permafrost_hunger: 'magic',
        weakness_curse: 'magic',
        earth_spike: 'magic',
        life_drain: 'magic',
        poison_flask: 'magic',
        spell_echo: 'magic',
        dread_aura: 'magic',
        soul_harvest: 'magic',
        arcane_overload: 'magic',
        titan_winter: 'magic',
        rune_burst: 'magic',
        arcane_might: 'magic',

        shield: 'buff',
        heal: 'buff',
        smoke_screen: 'buff',
        hunter_mark: 'buff',
        camp_totem: 'buff',
        stone_skin: 'buff',
        time_rewind: 'buff',
        mirror_clone: 'buff',
        aegis_dome: 'buff',
        armor_stance: 'buff',
        stone_form_skill: 'buff',
        battle_cry: 'buff',
        mirror_counter: 'buff',
        vampirism: 'buff',
        second_wind: 'buff',
        storm_resilience: 'buff',
        monster_slayer: 'buff',
        treasure_hunter: 'buff',
        terrain_master: 'buff',
        evasion: 'buff',
        battle_momentum: 'buff',
        unstoppable: 'buff',
        phoenix_rebirth: 'buff',
        unbreakable_will: 'buff',
        ent_roots: 'buff',
        troll_hide: 'buff',
        giant_slayer: 'buff',
        survival_instinct: 'buff',
        iron_will: 'buff',
        trophy_temper: 'buff',
    };

    const SKILL_NAME_TO_DAMAGE_TYPE = {};
    const ALL_SKILL_IDS = Object.keys(SKILL_DEFINITIONS);
    for (let i = 0; i < ALL_SKILL_IDS.length; i++) {
        const sid = ALL_SKILL_IDS[i];
        SKILL_NAME_TO_DAMAGE_TYPE[SKILL_DEFINITIONS[sid].name] = SKILL_DAMAGE_TYPES[sid] || 'physical';
    }
    SKILL_NAME_TO_DAMAGE_TYPE['Призрачный двойник'] = 'magic';
    SKILL_NAME_TO_DAMAGE_TYPE['Стойка доспеха'] = 'physical';
    SKILL_NAME_TO_DAMAGE_TYPE['Каменная форма'] = 'physical';
    SKILL_NAME_TO_DAMAGE_TYPE['Зеркальный отпор'] = 'magic';
    SKILL_NAME_TO_DAMAGE_TYPE['Опасная зона'] = 'true';
    SKILL_NAME_TO_DAMAGE_TYPE['Отражение'] = 'true';
    SKILL_NAME_TO_DAMAGE_TYPE['Шипованная броня'] = 'physical';
    SKILL_NAME_TO_DAMAGE_TYPE['Железный терновник'] = 'physical';

    function getSkillDamageType(skillId) {
        return SKILL_DAMAGE_TYPES[skillId] || 'buff';
    }

    function getDamageTypeBySourceName(sourceLabel) {
        if (!sourceLabel) return null;
        return SKILL_NAME_TO_DAMAGE_TYPE[sourceLabel] || null;
    }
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

    function getSkillTier(skillId) {
        const def = SKILL_DEFINITIONS[skillId];
        if (!def) return 'common';
        if (def.containerOnly) return 'unique';
        if (def.monsterOnly) {
            const t = MONSTER_SKILL_TIER_MAP[skillId] || 1;
            return t === 3 ? 't3' : t === 2 ? 't2' : 't1';
        }
        return 'common';
    }

    const ARCHETYPE_PREFERRED_SKILLS = {
        balanced: [
            'dash', 'pierce_strike', 'shield', 'heal', 'shockwave', 'bleed_slash', 'blade_whirl',
            'double_strike', 'battle_cry', 'duelist_stance', 'iron_will', 'trophy_temper', 'fan_of_knives',
            'vampirism', 'berserk', 'battle_momentum', 'executioner', 'second_wind',
            'boar_charge', 'hydra_heads', 'crab_pinch', 'wyvern_breath', 'sandworm_burrow', 'titan_winter',
            'armor_stance', 'steel_feather_gale', 'tidal_surge', 'permafrost_hunger', 'ray_discharge',
            'phoenix_rebirth', 'dread_aura', 'soul_harvest', 'reality_rift', 'blood_oath', 'unbreakable_will',
        ],
        tank: [
            'shield', 'heal', 'shockwave', 'stone_skin', 'camp_totem', 'thorns', 'second_wind',
            'shield_shatter', 'earth_spike', 'mirror_counter', 'survival_instinct', 'iron_will', 'giant_slayer',
            'storm_resilience', 'unstoppable', 'vampirism',
            'ent_roots', 'troll_hide', 'golem_quake', 'kraken_tentacles', 'titan_winter', 'crab_pinch',
            'thorn_bramble', 'rune_burst', 'armor_stance', 'stone_form_skill', 'monolith_throw', 'tidal_surge',
            'aegis_dome', 'dread_aura', 'phoenix_rebirth', 'time_rewind', 'blood_oath', 'unbreakable_will',
        ],
        assassin: [
            'dash', 'pierce_strike', 'smoke_screen', 'bleed_slash', 'hunter_mark', 'vampirism',
            'double_strike', 'weakness_curse', 'cold_blood', 'duelist_stance', 'momentum_steal', 'fan_of_knives',
            'berserk', 'poison_blade', 'eagle_eye', 'evasion', 'executioner', 'battle_momentum',
            'griffin_dive', 'wolf_pack', 'lynx_claw', 'scorpion_sting', 'sandworm_burrow', 'manticore_spines',
            'ether_step', 'frost_dash', 'steel_feather_gale', 'permafrost_hunger', 'scarab_shell',
            'mirror_clone', 'soul_harvest', 'time_rewind', 'reality_rift',
        ],
        scout: [
            'bolt', 'frost_flash', 'trap', 'hunter_mark', 'harpoon', 'fire_trail', 'blind_flash',
            'backflip', 'poison_flask', 'fan_of_knives', 'giant_slayer', 'cold_blood', 'momentum_steal', 'trophy_temper',
            'eagle_eye', 'monster_slayer', 'treasure_hunter', 'terrain_master', 'evasion',
            'manticore_spines', 'spider_cocoon', 'basilisk_gaze', 'yeti_avalanche', 'griffin_dive',
            'ray_discharge', 'spore_cloud', 'ifrit_fury', 'abyss_song', 'monolith_throw',
            'solar_beam', 'gravity_vortex', 'spell_echo', 'mirror_clone', 'star_storm', 'arcane_overload',
        ],
        mystic: [
            'bolt', 'frost_flash', 'chain_lightning', 'blind_flash', 'camp_totem', 'shield', 'heal',
            'weakness_curse', 'earth_spike', 'life_drain', 'poison_flask', 'mirror_counter', 'arcane_might', 'iron_will',
            'battle_momentum', 'spider_cocoon', 'wyvern_breath', 'kraken_tentacles', 'basilisk_gaze',
            'yeti_avalanche', 'hydra_heads', 'ether_step', 'ifrit_fury', 'blizzard_shackles', 'shrine_call', 'magma_eruption',
            'meteor_strike', 'solar_beam', 'gravity_vortex', 'spell_echo', 'time_rewind', 'aegis_dome', 'soul_harvest',
            'star_storm', 'arcane_overload', 'reality_rift',
        ],
        beastmaster: [
            'monster_slayer', 'treasure_hunter', 'terrain_master', 'camp_totem', 'vampirism', 'bleed_slash', 'trap',
            'battle_cry', 'life_drain', 'giant_slayer', 'trophy_temper', 'iron_will',
            'boar_charge', 'griffin_dive', 'manticore_spines', 'wolf_pack', 'spider_cocoon', 'ent_roots',
            'troll_hide', 'golem_quake', 'wyvern_breath', 'crab_pinch', 'hydra_heads', 'kraken_tentacles',
            'scorpion_sting', 'basilisk_gaze', 'sandworm_burrow', 'lynx_claw', 'yeti_avalanche', 'titan_winter',
            'thorn_bramble', 'spore_cloud', 'rune_burst', 'ray_discharge', 'scarab_shell', 'frost_dash',
            'armor_stance', 'ether_step', 'stone_form_skill', 'abyss_song', 'ifrit_fury', 'blizzard_shackles',
            'steel_feather_gale', 'shrine_call', 'monolith_throw', 'tidal_surge', 'magma_eruption', 'permafrost_hunger',
            'soul_harvest', 'phoenix_rebirth', 'blood_oath',
        ],
    };

    const DOT_SKILL_IDS = [
        'poison_blade', 'bleed_slash', 'spider_cocoon', 'manticore_spines', 'wyvern_breath',
        'spore_cloud', 'ifrit_fury', 'steel_feather_gale', 'poison_flask', 'thorn_bramble',
    ];

    const SKILL_TAGS = {
        dash: ['mobility', 'burst'],
        bolt: ['caster', 'burst'],
        shield: ['tank', 'sustain'],
        heal: ['sustain'],
        shockwave: ['caster', 'control'],
        frost_flash: ['caster', 'control'],
        pierce_strike: ['burst'],
        smoke_screen: ['mobility', 'sustain'],
        chain_lightning: ['caster', 'burst'],
        trap: ['control', 'pve'],
        hunter_mark: ['burst', 'control'],
        harpoon: ['control', 'mobility'],
        bleed_slash: ['dot', 'burst'],
        blind_flash: ['control', 'caster'],
        camp_totem: ['sustain', 'tank'],
        fire_trail: ['dot', 'mobility'],
        stone_skin: ['tank', 'sustain'],
        blade_whirl: ['burst', 'caster'],
        vampirism: ['sustain'],
        berserk: ['burst'],
        poison_blade: ['dot'],
        eagle_eye: ['burst', 'pve'],
        thorns: ['tank'],
        second_wind: ['sustain', 'mobility'],
        storm_resilience: ['tank', 'sustain'],
        monster_slayer: ['pve'],
        treasure_hunter: ['pve'],
        terrain_master: ['pve', 'mobility'],
        evasion: ['mobility', 'sustain'],
        executioner: ['burst'],
        battle_momentum: ['caster'],
        unstoppable: ['tank', 'mobility'],
        shield_shatter: ['burst'],
        backflip: ['mobility', 'control'],
        weakness_curse: ['control', 'caster'],
        double_strike: ['burst', 'dot'],
        earth_spike: ['control', 'caster'],
        battle_cry: ['burst'],
        life_drain: ['caster', 'sustain'],
        poison_flask: ['dot', 'caster'],
        mirror_counter: ['tank', 'caster'],
        fan_of_knives: ['burst', 'mobility'],
        arcane_might: ['caster'],
        giant_slayer: ['burst'],
        survival_instinct: ['tank', 'sustain'],
        cold_blood: ['burst'],
        duelist_stance: ['burst', 'tank'],
        momentum_steal: ['mobility', 'control'],
        iron_will: ['tank', 'sustain'],
        trophy_temper: ['pve', 'tank'],
        meteor_strike: ['caster', 'burst'],
        time_rewind: ['sustain', 'mobility'],
        gravity_vortex: ['caster', 'control'],
        mirror_clone: ['burst', 'control'],
        solar_beam: ['caster', 'burst'],
        aegis_dome: ['tank', 'sustain'],
        spell_echo: ['caster'],
        dread_aura: ['tank', 'control'],
        soul_harvest: ['caster', 'pve'],
        phoenix_rebirth: ['sustain', 'burst'],
        reality_rift: ['mobility', 'burst'],
        star_storm: ['caster', 'dot'],
        blood_oath: ['tank', 'sustain'],
        arcane_overload: ['caster', 'burst'],
        unbreakable_will: ['tank', 'sustain'],
        boar_charge: ['burst', 'control'],
        griffin_dive: ['mobility', 'burst'],
        manticore_spines: ['dot', 'burst'],
        wolf_pack: ['mobility', 'burst'],
        spider_cocoon: ['dot', 'control'],
        ent_roots: ['tank', 'sustain'],
        troll_hide: ['tank'],
        golem_quake: ['tank', 'control'],
        wyvern_breath: ['caster', 'dot'],
        crab_pinch: ['tank', 'control'],
        hydra_heads: ['sustain', 'burst'],
        kraken_tentacles: ['control', 'caster'],
        scorpion_sting: ['dot', 'burst'],
        basilisk_gaze: ['control', 'caster'],
        sandworm_burrow: ['mobility', 'burst'],
        lynx_claw: ['burst', 'control'],
        yeti_avalanche: ['caster', 'control'],
        titan_winter: ['tank', 'control'],
        thorn_bramble: ['tank', 'dot'],
        spore_cloud: ['dot', 'control'],
        rune_burst: ['tank', 'caster'],
        ray_discharge: ['caster', 'mobility'],
        scarab_shell: ['tank', 'dot'],
        frost_dash: ['mobility', 'control'],
        armor_stance: ['tank', 'burst'],
        ether_step: ['mobility', 'caster'],
        stone_form_skill: ['tank', 'control'],
        abyss_song: ['caster', 'control'],
        ifrit_fury: ['caster', 'dot'],
        blizzard_shackles: ['caster', 'control'],
        steel_feather_gale: ['dot', 'mobility'],
        shrine_call: ['caster', 'sustain'],
        monolith_throw: ['tank', 'control'],
        tidal_surge: ['tank', 'control'],
        magma_eruption: ['caster', 'dot'],
        permafrost_hunger: ['burst', 'sustain'],
    };

    const SUBCLASS_PREFERRED_TAGS = {
        paladin: ['tank', 'sustain'],
        juggernaut: ['tank', 'control'],
        shadow_blade: ['burst', 'mobility'],
        reaper: ['dot', 'sustain'],
        sniper: ['burst', 'mobility'],
        raider: ['mobility', 'pve'],
        archmage: ['caster', 'burst'],
        soulkeeper: ['caster', 'sustain'],
        duelist: ['burst', 'sustain'],
        nomad: ['mobility', 'sustain'],
        pack_leader: ['burst', 'dot'],
        monster_tamer: ['tank', 'pve'],
    };

    function getSkillTags(skillId) {
        return SKILL_TAGS[skillId] || [];
    }

    function evaluateSkillFit(character, skillId, level, zoneProgress) {
        const def = SKILL_DEFINITIONS[skillId];
        if (!def) return 0;

        const tier = getSkillTier(skillId);
        let score = 22;
        if (tier === 'unique') {
            score = 60;
        } else if (tier === 't3') {
            score = 52;
        } else if (tier === 't2') {
            score = 34;
        } else if (tier === 't1') {
            score = 27;
        }

        const archId = character.archetype ? character.archetype.id : 'balanced';
        const pref = ARCHETYPE_PREFERRED_SKILLS[archId] || ARCHETYPE_PREFERRED_SKILLS.balanced;
        if (pref.indexOf(skillId) !== -1) {
            score += 10;
        }

        const subId = character.getSubclassId ? character.getSubclassId() : character.subclass ? character.subclass.id : null;
        const incomingTags = getSkillTags(skillId);
        if (subId && SUBCLASS_PREFERRED_TAGS[subId]) {
            const subTags = SUBCLASS_PREFERRED_TAGS[subId];
            for (let i = 0; i < incomingTags.length; i++) {
                if (subTags.indexOf(incomingTags[i]) !== -1) {
                    score += 7;
                }
            }
        }

        const effDef = character.getEffectiveDefense ? character.getEffectiveDefense() : character.stats.defense;
        const effAtk = character.getEffectiveAttack ? character.getEffectiveAttack() : character.stats.attack;
        const effMp = character.getEffectiveMagicPower ? character.getEffectiveMagicPower() : (character.stats.magicPower || effAtk);
        const effCrit = character.getEffectiveCritChance ? character.getEffectiveCritChance() : character.stats.critChance;
        const maxHp = character.getMaxHp ? character.getMaxHp() : character.stats.maxHp;

        const dmgType = getSkillDamageType(skillId);
        if (dmgType === 'magic') {
            if (effMp >= effAtk + 3) score += 7;
            else if (effAtk >= effMp + 6) score -= 5;
        } else if (dmgType === 'physical') {
            if (effAtk >= effMp + 3) score += 7;
            else if (effMp >= effAtk + 6) score -= 5;
        }

        if ((skillId === 'golem_quake' || skillId === 'thorns' || skillId === 'monolith_throw') && effDef >= 13) score += 7;
        if ((skillId === 'golem_quake' || skillId === 'thorns') && effDef < 8 && (archId === 'assassin' || archId === 'scout')) score -= 4;
        if (skillId === 'lynx_claw' && effCrit >= 0.2) score += 6;
        if ((skillId === 'vampirism' || skillId === 'executioner' || skillId === 'berserk') && effAtk >= 21) score += 5;
        if ((skillId === 'ent_roots' || skillId === 'shield' || skillId === 'heal' || skillId === 'titan_winter' || skillId === 'iron_will') && maxHp >= 270) score += 4;

        let activeCount = 0;
        let passiveCount = 0;
        let echoableActiveCount = 0;
        let hasOtherDot = false;
        const tagCounts = {};
        for (let i = 0; i < character.skills.length; i++) {
            const s = character.skills[i];
            if (s.id === skillId) continue;
            const sd = SKILL_DEFINITIONS[s.id];
            if (s.type === 'active') {
                activeCount++;
                if (!sd || !sd.noEcho) echoableActiveCount++;
            } else {
                passiveCount++;
            }
            if (DOT_SKILL_IDS.indexOf(s.id) !== -1) hasOtherDot = true;
            const st = getSkillTags(s.id);
            for (let t = 0; t < st.length; t++) {
                tagCounts[st[t]] = (tagCounts[st[t]] || 0) + 1;
            }
        }

        let synergyBonus = 0;
        for (let i = 0; i < incomingTags.length; i++) {
            const cnt = tagCounts[incomingTags[i]] || 0;
            if (cnt >= 2) synergyBonus += 10;
            else if (cnt === 1) synergyBonus += 4;
        }
        score += Math.min(18, synergyBonus);

        if (skillId === 'scorpion_sting' && hasOtherDot) score += 8;
        if (skillId === 'spell_echo') {
            if (echoableActiveCount >= 2) score += 10;
            else if (echoableActiveCount === 1) score -= 4;
            else score -= 22;
        } else if (skillId === 'arcane_overload') {
            if (activeCount >= 2) score += 10;
            else if (activeCount === 1) score -= 5;
            else score -= 22;
        } else if (skillId === 'battle_momentum' || skillId === 'arcane_might') {
            if (activeCount >= 2) score += 7;
            else if (activeCount === 0) score -= 10;
        }

        if (def.type === 'active') {
            if (activeCount <= 1) score += 6;
            else if (activeCount === 2) score += 2;
            else if (activeCount >= 4) score -= 7;
        } else {
            if (passiveCount <= 1) score += 6;
            else if (passiveCount === 2) score += 2;
            else if (passiveCount >= 4) score -= 7;
        }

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

        const newTier = getSkillTier(newSkillId);
        const newScore = evaluateSkillFit(character, newSkillId, 1, zoneProgress);
        const threshold = minGain != null ? minGain : 4;

        let worstIdx = -1;
        let worstScore = Infinity;
        for (let i = 0; i < character.skills.length; i++) {
            const s = character.skills[i];
            const sTier = getSkillTier(s.id);
            if ((sTier === 'unique' || sTier === 't3') && newTier !== sTier) continue;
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

    function pickBestFromDraft(character, skillIds, zoneProgress, options) {
        if (!skillIds || skillIds.length === 0) return null;
        if (skillIds.length === 1) return skillIds[0];
        const opts = options || {};
        const slotCap = opts.maxSlots || 5;
        const levelCap = opts.maxLevel || 5;
        const uniqueCap = opts.maxUniqueSkills != null ? opts.maxUniqueSkills : 1;
        const tier3Cap = opts.maxTier3Skills != null ? opts.maxTier3Skills : 1;
        const threshold = opts.replaceThreshold != null ? opts.replaceThreshold : 4;
        const progress = zoneProgress || 0;

        let ownedUniqueCount = 0;
        let ownedTier3Count = 0;
        for (let i = 0; i < character.skills.length; i++) {
            const st = getSkillTier(character.skills[i].id);
            if (st === 'unique') ownedUniqueCount += 1;
            else if (st === 't3') ownedTier3Count += 1;
        }

        let bestId = skillIds[0];
        let bestNetScore = -Infinity;

        for (let i = 0; i < skillIds.length; i++) {
            const id = skillIds[i];
            const existing = character.getSkill(id);
            const tier = getSkillTier(id);
            let netScore = -100;

            if (existing) {
                if (existing.level < levelCap) {
                    netScore = evaluateSkillFit(character, id, existing.level + 1, progress) + 6;
                } else {
                    netScore = -80;
                }
            } else if ((tier === 'unique' && ownedUniqueCount >= uniqueCap) || (tier === 't3' && ownedTier3Count >= tier3Cap)) {
                const targetTier = tier === 'unique' ? 'unique' : 't3';
                const newScore = evaluateSkillFit(character, id, 1, progress);
                let worstScore = Infinity;
                for (let j = 0; j < character.skills.length; j++) {
                    const s = character.skills[j];
                    if (getSkillTier(s.id) !== targetTier) continue;
                    const sc = evaluateSkillFit(character, s.id, s.level, progress);
                    if (sc < worstScore) worstScore = sc;
                }
                if (worstScore < Infinity && newScore >= worstScore + threshold) {
                    netScore = newScore + (newScore - worstScore);
                } else {
                    netScore = -100;
                }
            } else if (character.skills.length < slotCap) {
                netScore = evaluateSkillFit(character, id, 1, progress);
            } else {
                const rep = findReplaceableSkill(character, id, progress, threshold);
                if (rep) {
                    netScore = rep.newScore + (rep.newScore - rep.oldScore);
                } else {
                    netScore = -50;
                }
            }

            if (netScore > bestNetScore) {
                bestNetScore = netScore;
                bestId = id;
            }
        }
        return bestId;
    }

    ArenaSim.Skills = {
        definitions: SKILL_DEFINITIONS,
        allIds: ALL_SKILL_IDS,
        regularIds: REGULAR_SKILL_IDS,
        uniqueIds: UNIQUE_SKILL_IDS,
        monsterIds: MONSTER_SKILL_IDS,
        monsterTierMap: MONSTER_SKILL_TIER_MAP,
        subclassPreferredTags: SUBCLASS_PREFERRED_TAGS,
        getSkillTier,
        getSkillTags,
        getSkillDamageType,
        getDamageTypeBySourceName,
        evaluateSkillFit,
        findReplaceableSkill,
        pickBestFromDraft,

        getAimMeta(skillId, owner, level) {
            const def = SKILL_DEFINITIONS[skillId];
            const color = (def && def.color) || '#38bdf8';
            const lv = lvIndex(level || 1);
            const vision = owner && owner.getVisionRadius ? owner.getVisionRadius() : 160;
            const atkR = owner && owner.stats ? owner.stats.attackRange : 26;
            const rad = owner ? owner.radius || 7 : 7;
            const melee = atkR + rad + 26;

            const selfAoe = {
                shield: 0,
                heal: 0,
                smoke_screen: 75,
                camp_totem: 95,
                fire_trail: 80,
                stone_skin: 0,
                blade_whirl: 70,
                time_rewind: 0,
                aegis_dome: 115,
                star_storm: 190,
                armor_stance: 95,
                stone_form_skill: 115,
                battle_cry: 0,
                mirror_counter: 0,
                shockwave: 76 + 5 * lv,
                blind_flash: 95,
                golem_quake: 90,
                kraken_tentacles: 120,
                abyss_song: 155,
                steel_feather_gale: 125,
                tidal_surge: 135,
            };
            if (Object.prototype.hasOwnProperty.call(selfAoe, skillId)) {
                const aoeRadius = selfAoe[skillId];
                return {
                    kind: 'self',
                    range: aoeRadius || rad + 28,
                    aoeRadius,
                    allowGround: true,
                    color,
                };
            }

            const areaGround = {
                meteor_strike: { range: vision, aoeRadius: 115 },
                gravity_vortex: { range: vision, aoeRadius: 135 },
                poison_flask: { range: 155, aoeRadius: 72 },
                spore_cloud: { range: 145, aoeRadius: 95 },
                monolith_throw: { range: 190, aoeRadius: 95 },
                magma_eruption: { range: vision, aoeRadius: 105 },
                trap: { range: 155, aoeRadius: 42 },
            };
            if (areaGround[skillId]) {
                return {
                    kind: 'area',
                    range: areaGround[skillId].range,
                    aoeRadius: areaGround[skillId].aoeRadius,
                    allowGround: true,
                    color,
                };
            }

            const areaLocked = {
                blizzard_shackles: { range: 105, aoeRadius: 90 },
                shrine_call: { range: vision, aoeRadius: 70 },
                mirror_clone: { range: vision, aoeRadius: 40 },
            };
            if (areaLocked[skillId]) {
                return {
                    kind: 'area',
                    range: areaLocked[skillId].range,
                    aoeRadius: areaLocked[skillId].aoeRadius,
                    allowGround: false,
                    color,
                };
            }

            const lineGround = {
                dash: 125 + 8 * lv,
                bolt: vision,
                solar_beam: 270,
                reality_rift: 240,
                boar_charge: 125,
                griffin_dive: 180,
                manticore_spines: vision,
                wyvern_breath: 160,
                scarab_shell: 145,
                frost_dash: 155,
                ether_step: 180,
                ifrit_fury: 175,
                backflip: 110,
                fan_of_knives: vision,
                yeti_avalanche: 170,
            };
            if (Object.prototype.hasOwnProperty.call(lineGround, skillId)) {
                return {
                    kind: 'line',
                    range: lineGround[skillId],
                    aoeRadius: 0,
                    allowGround: true,
                    color,
                };
            }

            const lineLocked = {
                harpoon: 165,
                sandworm_burrow: 220,
                ray_discharge: 150,
            };
            if (Object.prototype.hasOwnProperty.call(lineLocked, skillId)) {
                return {
                    kind: 'line',
                    range: lineLocked[skillId],
                    aoeRadius: 0,
                    allowGround: false,
                    color,
                };
            }

            const targetRanges = {
                frost_flash: 125,
                chain_lightning: 145,
                hunter_mark: vision,
                blood_oath: 165,
                spider_cocoon: 150,
                basilisk_gaze: 135,
                weakness_curse: vision,
                life_drain: 135,
                earth_spike: 160,
                pierce_strike: melee,
                bleed_slash: melee,
                crab_pinch: melee,
                scorpion_sting: melee,
                permafrost_hunger: melee,
                shield_shatter: melee,
                double_strike: melee,
            };
            return {
                kind: 'target',
                range: Object.prototype.hasOwnProperty.call(targetRanges, skillId) ? targetRanges[skillId] : Math.min(160, vision),
                aoeRadius: 0,
                allowGround: false,
                color,
            };
        },

        syncSkillInstance(inst) {
            const def = SKILL_DEFINITIONS[inst.id];
            if (!def) return inst;
            inst.cooldown = def.getCooldown(inst.level);
            inst.description = def.getDescription(inst.level);
            inst.tier = getSkillTier(inst.id);
            inst.damageType = getSkillDamageType(inst.id);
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
                damageType: getSkillDamageType(def.id),
                tier: getSkillTier(def.id),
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

        rollInitialSkills(count, archetypeId) {
            const pool = REGULAR_SKILL_IDS.slice();
            const chosen = [];
            const total = Math.min(count, pool.length);
            const pref = archetypeId && ARCHETYPE_PREFERRED_SKILLS[archetypeId]
                ? ARCHETYPE_PREFERRED_SKILLS[archetypeId].filter((id) => pool.indexOf(id) !== -1)
                : [];
            for (let i = 0; i < total; i++) {
                let id = null;
                if (i === 0 && pref.length > 0 && Math.random() < 0.6) {
                    id = pref[Math.floor(Math.random() * pref.length)];
                    const rm = pool.indexOf(id);
                    if (rm !== -1) pool.splice(rm, 1);
                } else {
                    const idx = Math.floor(Math.random() * pool.length);
                    id = pool.splice(idx, 1)[0];
                }
                chosen.push(this.createSkillInstance(id, 'start'));
            }
            return chosen;
        },

        applySkillGrant(character, skillId, source, maxSlots, maxLevel, allowFallbackUpgrade, options) {
            const slotCap = maxSlots || 5;
            const levelCap = maxLevel || 5;
            const opts = options || {};
            const def = SKILL_DEFINITIONS[skillId];
            const existing = character.getSkill(skillId);
            const uniqueCap = opts.maxUniqueSkills != null ? opts.maxUniqueSkills : 1;
            const tier3Cap = opts.maxTier3Skills != null ? opts.maxTier3Skills : 1;
            const incomingTier = getSkillTier(skillId);
            const isIncomingUnique = incomingTier === 'unique';
            const isIncomingTier3 = incomingTier === 't3';

            let ownedUniqueCount = 0;
            let ownedTier3Count = 0;
            for (let i = 0; i < character.skills.length; i++) {
                const st = getSkillTier(character.skills[i].id);
                if (st === 'unique') ownedUniqueCount += 1;
                else if (st === 't3') ownedTier3Count += 1;
            }
            const uniqueCapped = isIncomingUnique && !existing && ownedUniqueCount >= uniqueCap;
            const tier3Capped = isIncomingTier3 && !existing && ownedTier3Count >= tier3Cap;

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
            } else if (uniqueCapped || tier3Capped) {
                if (opts.allowReplace) {
                    const targetTier = uniqueCapped ? 'unique' : 't3';
                    const newScore = evaluateSkillFit(character, skillId, 1, opts.zoneProgress || 0);
                    const threshold = opts.replaceThreshold != null ? opts.replaceThreshold : 4;
                    let worstIdx = -1;
                    let worstScore = Infinity;
                    for (let i = 0; i < character.skills.length; i++) {
                        const s = character.skills[i];
                        if (getSkillTier(s.id) !== targetTier) continue;
                        const sc = evaluateSkillFit(character, s.id, s.level, opts.zoneProgress || 0);
                        if (sc < worstScore) {
                            worstScore = sc;
                            worstIdx = i;
                        }
                    }
                    if (worstIdx !== -1 && newScore >= worstScore + threshold) {
                        const replaced = character.skills[worstIdx];
                        const inst = this.createSkillInstance(skillId, source);
                        character.skills[worstIdx] = inst;
                        return { action: 'replace', skill: inst, replaced };
                    }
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
