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
            preferredSlots: ['armor', 'cloak'],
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
            preferredSlots: ['weapon', 'cloak'],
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
            preferredSlots: ['weapon', 'cloak'],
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
            preferredSlots: ['cloak', 'weapon'],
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
            preferredSlots: ['amulet', 'weapon'],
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
            preferredSlots: ['armor', 'weapon'],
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
            preferredSlots: ['armor', 'amulet'],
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
            preferredSlots: ['armor', 'amulet'],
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
            preferredSlots: ['amulet', 'armor'],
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
            preferredSlots: ['amulet', 'weapon'],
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
            preferredSlots: ['weapon', 'amulet'],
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
            preferredSlots: ['weapon', 'armor'],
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
            preferredSlots: ['cloak', 'weapon'],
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
            preferredSlots: ['armor', 'amulet'],
            trait: 'ice_shield',
            signatureSkill: 'titan_winter',
        },
    };

    const ALL_MONSTER_IDS = Object.keys(MONSTER_DEFINITIONS);

    const MONSTERS_BY_BIOME = {
        fields: ['boar', 'griffin', 'manticore'],
        forest: ['wolf', 'spider', 'ent'],
        mountains: ['troll', 'golem', 'wyvern'],
        water: ['crab', 'hydra', 'kraken'],
        desert: ['scorpion', 'basilisk', 'sandworm'],
        ice: ['lynx', 'yeti', 'frost_titan'],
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

            this.stats = {
                maxHp: def.maxHp,
                attack: def.attack,
                defense: def.defense,
                moveSpeed: def.moveSpeed,
                attackRange: 24 + def.tier * 3,
                attackCooldown: def.attackCooldown,
                critChance: def.critChance,
            };

            this.hp = def.maxHp;
            this.shield = def.trait === 'ice_shield' ? 70 : 0;
            this.shieldCd = def.trait === 'ice_shield' ? 12 : 0;
            this.alive = true;
            this.stealthTimer = 0;
            this.burrowTimer = 0;
            this.target = null;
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
            this.poisonTimer = Math.max(this.poisonTimer, duration);
            this.poisonDps = Math.max(this.poisonDps, dps);
            this.poisonSource = source;
            this.poisonLabel = label || 'Ядовитый клинок';
        }

        applyBleed(source, dps, duration, label) {
            this.bleedTimer = Math.max(this.bleedTimer, duration);
            this.bleedDps = Math.max(this.bleedDps, dps);
            this.bleedSource = source;
            this.bleedLabel = label || 'Кровавый разрез';
        }

        takeDamage(amount, attacker, world, sourceLabel) {
            if (!this.alive || amount <= 0) return 0;
            const amp = this.markTimer > 0 ? 1 + this.markAmp : 1;
            let dmg = Math.max(1, Math.round(amount * amp));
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

            if (attacker && attacker.alive && !attacker.isMonster && attacker.stealthTimer <= 0 && (attacker.burrowTimer || 0) <= 0) {
                this.target = attacker;
            }

            if (this.hp <= 0) {
                this.hp = 0;
                this.alive = false;
                this.target = null;
                world.onMonsterDeath(this, attacker, sourceLabel);
            }
            return dmg;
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

            const dreadDebuff = world.getDreadAuraDebuff(this);
            const weakenMult = this.weakenTimer > 0 ? Math.max(0.25, 1 - this.weakenPct) : 1;
            const raw = this.stats.attack * (1 - dreadDebuff) * weakenMult * ArenaSim.Utils.rand(0.9, 1.12);
            const isCrit = Math.random() < this.stats.critChance;
            const dmgRaw = Math.round(raw * (isCrit ? 1.5 : 1));
            const armorPen = this.def.trait === 'pierce' ? 0.35 : this.def.trait === 'sand_quake' ? 0.25 : 0;
            const effDef = target.getEffectiveDefense() * (1 - armorPen);
            const mitigation = 100 / (100 + effDef * 3.2);
            const finalDmg = Math.max(2, Math.round(dmgRaw * mitigation));

            target.takeDamage(finalDmg, null, world, this.name, {
                isMelee: true,
                isBasicAttack: true,
                fromMonster: true,
            });

            if (this.def.trait === 'poison' && target.alive) {
                target.applyPoison(null, 3.6, 3.0, 0.25);
            } else if (this.def.trait === 'light_poison' && target.alive) {
                target.applyPoison(null, 2.2, 2.5, 0.2);
            } else if (this.def.trait === 'bleed' && target.alive) {
                target.applyBleed(null, 3.5, 3.0);
            } else if (this.def.trait === 'blind' && target.alive) {
                target.applyBlind(1.4, 0.28);
            } else if (this.def.trait === 'chill' && target.alive) {
                target.applySlow(1.5, 0.8, 1.12);
            } else if (this.def.trait === 'hydra_regen' && target.alive) {
                target.applySlow(1.5, 0.8, 1.12);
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
                    this.takeDamage(dmg, null, world, 'Опасная зона');
                    if (!this.alive) return;
                }
            } else {
                this.zoneDamageAcc = 0;
            }

            if (this.stunTimer > 0) {
                this.vx = 0;
                this.vy = 0;
                return;
            }

            const distHome = Math.hypot(this.x - this.homeX, this.y - this.homeY);
            if (this.target) {
                const distTarget = Math.hypot(this.target.x - this.x, this.target.y - this.y);
                if (
                    !this.target.alive ||
                    this.target.stealthTimer > 0 ||
                    (this.target.burrowTimer || 0) > 0 ||
                    distTarget > 320 ||
                    distHome > 460
                ) {
                    this.target = null;
                }
            }

            if (!this.target) {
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

            let moveX = 0;
            let moveY = 0;

            if (this.target && this.target.alive) {
                const dx = this.target.x - this.x;
                const dy = this.target.y - this.y;
                const d = Math.hypot(dx, dy) || 1;
                const engage = this.stats.attackRange + this.radius + this.target.radius;
                if (d <= engage) {
                    if (this.attackTimer <= 0) {
                        this.attackTarget(this.target, world);
                        const cd = this.stats.attackCooldown * (this.slowTimer > 0 ? this.slowAttackMult : 1);
                        this.attackTimer = Math.max(0.45, cd);
                    }
                } else {
                    moveX = dx / d;
                    moveY = dy / d;
                }
            } else if (distHome > 210) {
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
                    const speed = this.stats.moveSpeed * (this.slowTimer > 0 ? this.slowMoveMult : 1);
                    this.vx = (moveX / mag) * speed;
                    this.vy = (moveY / mag) * speed;
                    const nextX = ArenaSim.Utils.clamp(this.x + this.vx * dt, this.radius + 10, world.size - this.radius - 10);
                    const nextY = ArenaSim.Utils.clamp(this.y + this.vy * dt, this.radius + 10, world.size - this.radius - 10);
                    if (this.target || world.biomeMap.getBiomeIdAt(nextX, nextY) === this.biome) {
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

    function pickSpeciesForBiome(biomeId) {
        const list = MONSTERS_BY_BIOME[biomeId] || MONSTERS_BY_BIOME.fields;
        const weights = list.map((id) => {
            const t = MONSTER_DEFINITIONS[id].tier;
            return t === 1 ? 0.58 : t === 2 ? 0.28 : 0.14;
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
        getSkillDropChance,
        pickSpeciesForBiome,
        Monster,
    };
})(window);
