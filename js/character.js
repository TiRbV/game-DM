(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    const STATE_LABELS = {
        roaming: 'Поиск цели',
        pursuing: 'Сближение',
        fighting: 'Битва (PvP)',
        hunting: 'Охота (PvE)',
        avoiding: 'Обход угрозы',
        fleeing: 'Отступление',
        retreating_zone: 'В безопасную зону',
        seeking_heal: 'К зоне лечения',
        seeking_container: 'К контейнеру',
        storm_raid: 'Вылазка в зону',
        dead: 'Выбыл',
    };

    class Character {
        constructor(id, x, y, config, customSpec) {
            const { Utils, ARCHETYPES, Skills } = ArenaSim;
            const spec = customSpec || {};
            const vet = spec.veteran || null;
            const archLookupId = (vet && vet.archetypeId) || spec.archetypeId;
            const archetype =
                (archLookupId && ARCHETYPES.find((a) => a.id === archLookupId)) ||
                Utils.pick(ARCHETYPES);

            this.id = id;
            this.isMonster = false;
            this.name = vet
                ? vet.name
                : spec.name
                ? String(spec.name).trim().slice(0, 28)
                : Utils.generateName(id - 1);
            this.archetype = archetype;
            this.color = (vet && vet.color) || spec.color || archetype.color;
            this.qualifierNum = vet ? vet.qualifierNum : null;
            this.qualifierPlace = vet ? vet.qualifierPlace : null;

            this.x = x;
            this.y = y;
            this.vx = 0;
            this.vy = 0;
            this.radius = vet ? vet.radius : config.characterRadius;

            const m = archetype.mods;
            if (vet) {
                this.stats = Object.assign({}, vet.stats);
            } else {
                const baseMaxHp = spec.maxHp != null ? Math.round(spec.maxHp) : Math.round(Utils.rand(220, 280) * m.maxHp);
                const baseAttack = spec.attack != null ? Math.round(spec.attack) : Math.round(Utils.rand(12, 19) * m.attack);
                const baseDefense = spec.defense != null ? Math.round(spec.defense) : Math.round(Utils.rand(4, 10) * m.defense);
                const baseSpeed = spec.moveSpeed != null ? Math.round(spec.moveSpeed) : Math.round(Utils.rand(58, 82) * m.moveSpeed);
                const baseVision = spec.visionRadius != null ? Math.round(spec.visionRadius) : Math.round(Utils.rand(config.minVisionRadius, config.maxVisionRadius) * m.visionRadius);
                const baseAttackCd = Number((Utils.rand(1.05, 1.4) * m.attackCooldown).toFixed(2));
                const baseCrit = spec.critChance != null
                    ? Utils.clamp(spec.critChance, 0.01, 0.75)
                    : Utils.clamp(m.critChance + Utils.rand(-0.04, 0.06), 0.04, 0.45);

                this.stats = {
                    maxHp: Utils.clamp(baseMaxHp, 60, 750),
                    attack: Utils.clamp(baseAttack, 4, 120),
                    defense: Utils.clamp(baseDefense, 0, 60),
                    moveSpeed: Utils.clamp(baseSpeed, 25, 160),
                    visionRadius: Utils.clamp(baseVision, 60, 420),
                    attackRange: 26,
                    attackCooldown: baseAttackCd,
                    critChance: baseCrit,
                };
            }

            this.equipment = {
                weapon: null,
                armor: null,
                amulet: null,
                cloak: null,
            };
            if (vet && vet.equipment) {
                const slotKeys = ArenaSim.Items.slotIds;
                for (let i = 0; i < slotKeys.length; i++) {
                    const sk = slotKeys[i];
                    if (vet.equipment[sk]) {
                        this.equipment[sk] = Object.assign({}, vet.equipment[sk], {
                            bonuses: Object.assign({}, vet.equipment[sk].bonuses),
                        });
                    }
                }
            }

            this.currentBiome = ArenaSim.Biomes.definitions.fields;
            this.shield = 0;
            this.shieldTimer = 0;
            this.level = vet ? vet.level : 1;
            this.maxLevel = config.maxCharacterLevel || 10;
            this.xp = vet ? vet.xp : 0;
            this.xpBase = config.xpPerLevel || 100;
            this.xpStep = config.xpLevelStep || 45;
            this.xpToNext = vet ? vet.xpToNext : this.xpBase;
            this.alive = true;

            if (vet && Array.isArray(vet.skills)) {
                this.skills = vet.skills.map((s) => {
                    const cloned = Object.assign({}, s, { remainingCooldown: 0 });
                    return Skills.syncSkillInstance(cloned);
                });
            } else if (Array.isArray(spec.skillIds) && spec.skillIds.length > 0) {
                const uniqueIds = Array.from(new Set(spec.skillIds))
                    .filter((sid) => Skills.definitions[sid] && !Skills.definitions[sid].containerOnly && !Skills.definitions[sid].monsterOnly)
                    .slice(0, config.maxSkillSlots || 5);
                this.skills = uniqueIds
                    .map((sid) => Skills.createSkillInstance(sid, 'start'))
                    .filter(Boolean);
            } else {
                this.skills = Skills.rollInitialSkills(Utils.randInt(1, 2));
            }

            this.soulStacks = vet ? vet.soulStacks || 0 : 0;
            this.hp = this.getMaxHp();

            this.state = 'roaming';
            this.target = null;
            this.monsterTarget = null;
            this.attackTimer = Utils.rand(0, 0.4);
            this.basicAttackCount = 0;
            this.timeSinceLastAttack = 5;
            this.timeSinceCombat = 0;
            this.oocRegenAcc = 0;
            this.entRegenAcc = 0;
            this.hasFrostShield = false;
            this.fleeTimer = 0;
            this.fleeFrom = null;
            this.recentAttackers = [];
            this.rewindSnapshots = [{ x, y, hp: this.hp }];
            this.rewindSampleTimer = 0;
            this.dreadDebuff = 0;
            this.pendingEcho = null;
            this.echoPowerMult = 1;
            this.hitFlash = 0;
            this.zoneDamageAcc = 0;
            this.inStormEdge = false;

            this.slowTimer = 0;
            this.slowMoveMult = 1;
            this.slowAttackMult = 1;
            this.rootTimer = 0;
            this.stunTimer = 0;
            this.stealthTimer = 0;
            this.burrowTimer = 0;
            this.burrowTarget = null;
            this.burrowMult = 1.35;
            this.burrowDestX = x;
            this.burrowDestY = y;
            this.armorBreakTimer = 0;
            this.armorBreakPct = 0;
            this.weakenTimer = 0;
            this.weakenPct = 0;
            this.speedBoostTimer = 0;
            this.speedBoostMult = 1;
            this.hasteTimer = 0;
            this.hasteBonus = 0.2;

            this.markTimer = 0;
            this.markAmp = 0;
            this.blindTimer = 0;
            this.blindMissChance = 0;
            this.stoneTimer = 0;
            this.stoneReduction = 0;
            this.fireTrailTimer = 0;
            this.fireTrailDropTimer = 0;
            this.fireTrailDps = 0;
            this.whirlTimer = 0;
            this.whirlTickTimer = 0;
            this.whirlMult = 0.4;
            this.whirlRadius = 72;

            this.poisonTimer = 0;
            this.poisonDps = 0;
            this.poisonHealCut = 0;
            this.poisonSource = null;
            this.poisonLabel = 'Яд';
            this.poisonAcc = 0;

            this.bleedTimer = 0;
            this.bleedDps = 0;
            this.bleedSource = null;
            this.bleedLabel = 'Кровотечение';
            this.bleedAcc = 0;

            this.wanderAngle = Utils.rand(0, Math.PI * 2);
            this.wanderTimer = Utils.rand(1.0, 3.2);

            this.kills = 0;
            this.monsterKills = 0;
            this.itemsLooted = 0;
            this.damageDealt = 0;
            this.damageBySource = {};
            this.damageTaken = 0;
            this.healingDone = 0;
            this.survivalTime = 0;
            this.placement = null;
            this.history = [];
        }

        createFinalsSnapshot(qualifierNum, qualifierPlace) {
            const equipCopy = { weapon: null, armor: null, amulet: null, cloak: null };
            const slotKeys = ArenaSim.Items.slotIds;
            for (let i = 0; i < slotKeys.length; i++) {
                const sk = slotKeys[i];
                if (this.equipment[sk]) {
                    equipCopy[sk] = Object.assign({}, this.equipment[sk], {
                        bonuses: Object.assign({}, this.equipment[sk].bonuses),
                    });
                }
            }
            const skillsCopy = this.skills.map((s) => Object.assign({}, s, { remainingCooldown: 0 }));
            return {
                name: this.name,
                archetypeId: this.archetype.id,
                color: this.color,
                radius: this.radius,
                stats: Object.assign({}, this.stats),
                level: this.level,
                xp: this.xp,
                xpToNext: this.xpToNext,
                soulStacks: this.soulStacks || 0,
                equipment: equipCopy,
                skills: skillsCopy,
                qualifierNum,
                qualifierPlace,
            };
        }

        addHistory(timeText, text, type) {
            this.history.push({
                time: timeText,
                text,
                type: type || 'info',
            });
            if (this.history.length > 240) {
                this.history.shift();
            }
        }

        recordDamage(sourceLabel, amount, isMonsterTarget) {
            if (!amount || amount <= 0) return;
            const label = !sourceLabel || sourceLabel === 'Атака' ? 'Обычная атака' : sourceLabel;
            this.damageDealt += amount;
            let entry = this.damageBySource[label];
            if (!entry) {
                entry = { total: 0, pvp: 0, pve: 0, hits: 0 };
                this.damageBySource[label] = entry;
            }
            entry.total += amount;
            if (isMonsterTarget) entry.pve += amount;
            else entry.pvp += amount;
            entry.hits += 1;
        }

        getStateLabel() {
            return STATE_LABELS[this.state] || this.state;
        }

        getSkill(skillId) {
            for (let i = 0; i < this.skills.length; i++) {
                if (this.skills[i].id === skillId) return this.skills[i];
            }
            return null;
        }

        getSkillLevel(skillId) {
            const inst = this.getSkill(skillId);
            return inst ? inst.level : 0;
        }

        hasSkill(skillId) {
            return this.getSkill(skillId) !== null;
        }

        getBiomeModifiers() {
            const b = this.currentBiome || ArenaSim.Biomes.definitions.fields;
            const tmLv = this.getSkillLevel('terrain_master');
            if (tmLv <= 0) {
                return b;
            }
            const amp = 1 + 0.25 + 0.1 * (tmLv - 1);
            const atk = b.attackMult != null ? b.attackMult : 1;
            const aspd = b.attackSpeedMult != null ? b.attackSpeedMult : 1;
            const sh = b.shieldMult != null ? b.shieldMult : 1;
            const dotDur = b.dotDurationMult != null ? b.dotDurationMult : 1;
            return {
                speedMult: b.speedMult < 1 ? 1 : 1 + (b.speedMult - 1) * amp,
                visionMult: b.visionMult < 1 ? 1 : 1 + (b.visionMult - 1) * amp,
                defenseMult: b.defenseMult < 1 ? 1 : 1 + (b.defenseMult - 1) * amp,
                attackMult: atk < 1 ? 1 : 1 + (atk - 1) * amp,
                attackSpeedMult: aspd < 1 ? 1 : 1 + (aspd - 1) * amp,
                healMult: b.healMult < 1 ? 1 : 1 + (b.healMult - 1) * amp,
                shieldMult: sh < 1 ? 1 : 1 + (sh - 1) * amp,
                critBonus: (b.critBonus || 0) * amp,
                cooldownRate: b.cooldownRate < 1 ? 1 : 1 + (b.cooldownRate - 1) * amp,
                zoneDamageMult: 1 - Math.min(0.55, (1 - (b.zoneDamageMult || 1)) * amp),
                poisonDamageMult: 1 - Math.min(0.55, (1 - (b.poisonDamageMult || 1)) * amp),
                dotDurationMult: 1 - Math.min(0.55, (1 - dotDur) * amp),
            };
        }

        getCcDurationMult() {
            const lv = this.getSkillLevel('unstoppable');
            if (lv <= 0) return 1;
            return 1 - (0.28 + 0.07 * (lv - 1));
        }

        reduceAllCooldowns(seconds) {
            if (seconds <= 0) return;
            for (let i = 0; i < this.skills.length; i++) {
                if (this.skills[i].remainingCooldown > 0) {
                    this.skills[i].remainingCooldown = Math.max(0, this.skills[i].remainingCooldown - seconds);
                }
            }
        }

        reduceAllCooldownsPercent(ratio) {
            if (ratio <= 0) return;
            for (let i = 0; i < this.skills.length; i++) {
                if (this.skills[i].remainingCooldown > 0) {
                    this.skills[i].remainingCooldown = Math.max(0, this.skills[i].remainingCooldown * (1 - ratio));
                }
            }
        }

        getEquipmentBonuses() {
            const sum = {
                attack: 0,
                maxHp: 0,
                defense: 0,
                critChance: 0,
                visionRadius: 0,
                moveSpeed: 0,
                zoneResist: 0,
            };
            const slots = ArenaSim.Items.slotIds;
            for (let i = 0; i < slots.length; i++) {
                const item = this.equipment[slots[i]];
                if (!item || !item.bonuses) continue;
                const b = item.bonuses;
                if (b.attack) sum.attack += b.attack;
                if (b.maxHp) sum.maxHp += b.maxHp;
                if (b.defense) sum.defense += b.defense;
                if (b.critChance) sum.critChance += b.critChance;
                if (b.visionRadius) sum.visionRadius += b.visionRadius;
                if (b.moveSpeed) sum.moveSpeed += b.moveSpeed;
                if (b.zoneResist) sum.zoneResist += b.zoneResist;
            }
            const thLv = this.getSkillLevel('treasure_hunter');
            if (thLv > 0) {
                const mult = 1 + 0.1 + 0.04 * (thLv - 1);
                sum.attack = Math.round(sum.attack * mult);
                sum.maxHp = Math.round(sum.maxHp * mult);
                sum.defense = Math.round(sum.defense * mult);
                sum.visionRadius = Math.round(sum.visionRadius * mult);
                sum.moveSpeed = Math.round(sum.moveSpeed * mult);
                sum.critChance = Number((sum.critChance * mult).toFixed(3));
                sum.zoneResist = Number((sum.zoneResist * mult).toFixed(3));
            }
            return sum;
        }

        getEquippedCount() {
            let count = 0;
            const slots = ArenaSim.Items.slotIds;
            for (let i = 0; i < slots.length; i++) {
                if (this.equipment[slots[i]]) count++;
            }
            return count;
        }

        getMaxHp() {
            const eq = this.getEquipmentBonuses();
            const entLv = this.getSkillLevel('ent_roots');
            const entMult = entLv > 0 ? 1 + 0.08 + 0.02 * (entLv - 1) : 1;
            return Math.round((this.stats.maxHp + eq.maxHp + this.soulStacks * 4) * entMult);
        }

        getEffectiveAttack() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const base = this.stats.attack + eq.attack + Math.round(this.soulStacks * 0.6);
            const weakMult = this.weakenTimer > 0 ? Math.max(0.25, 1 - this.weakenPct) : 1;
            return Math.max(2, Math.round(base * (biome.attackMult || 1) * (1 - (this.dreadDebuff || 0)) * weakMult));
        }

        grantShield(amount, duration, isFrost) {
            if (!this.alive || amount <= 0) return 0;
            const biome = this.getBiomeModifiers();
            const scaled = Math.max(1, Math.round(amount * (biome.shieldMult || 1)));
            this.shield = Math.max(this.shield, scaled);
            this.shieldTimer = Math.max(this.shieldTimer, duration || 4.0);
            if (isFrost) {
                this.hasFrostShield = true;
            }
            return scaled;
        }

        clearNegativeEffects() {
            this.slowTimer = 0;
            this.slowMoveMult = 1;
            this.slowAttackMult = 1;
            this.rootTimer = 0;
            this.stunTimer = 0;
            this.blindTimer = 0;
            this.blindMissChance = 0;
            this.armorBreakTimer = 0;
            this.armorBreakPct = 0;
            this.weakenTimer = 0;
            this.weakenPct = 0;
            this.markTimer = 0;
            this.markAmp = 0;
            this.poisonTimer = 0;
            this.poisonDps = 0;
            this.poisonHealCut = 0;
            this.poisonSource = null;
            this.poisonAcc = 0;
            this.bleedTimer = 0;
            this.bleedDps = 0;
            this.bleedSource = null;
            this.bleedAcc = 0;
        }

        getRewindSnapshot() {
            if (!this.rewindSnapshots || this.rewindSnapshots.length === 0) return null;
            return this.rewindSnapshots[0];
        }

        addSoulStack(world) {
            const lv = this.getSkillLevel('soul_harvest');
            if (lv <= 0) return;
            const cap = 8 + 2 * (lv - 1);
            if (this.soulStacks >= cap) return;
            this.soulStacks += 1;
            this.hp = Math.min(this.getMaxHp(), this.hp + 4);
            world.addEffect({
                type: 'ring',
                x: this.x,
                y: this.y,
                maxRadius: this.radius + 18,
                color: '#6366f1',
                duration: 0.35,
            });
        }

        getEffectiveCritChance() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const lynxLv = this.getSkillLevel('lynx_claw');
            const lynxCrit = lynxLv > 0 ? 0.05 + 0.01 * (lynxLv - 1) : 0;
            return ArenaSim.Utils.clamp(this.stats.critChance + eq.critChance + (biome.critBonus || 0) + lynxCrit, 0.01, 0.85);
        }

        getVisionRadius() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const eeLv = this.getSkillLevel('eagle_eye');
            const eeMult = eeLv > 0 ? 1 + 0.22 + 0.05 * (eeLv - 1) : 1;
            const blindMult = this.blindTimer > 0 ? 0.65 : 1;
            return Math.round((this.stats.visionRadius + eq.visionRadius) * eeMult * (biome.visionMult || 1) * blindMult);
        }

        getEffectiveDefense() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const thornsLv = this.getSkillLevel('thorns');
            let def = this.stats.defense + eq.defense + (thornsLv > 0 ? 3 + (thornsLv - 1) : 0);
            def *= biome.defenseMult || 1;
            const stormLv = this.getSkillLevel('storm_resilience');
            if (this.inStormEdge && stormLv > 0) {
                def *= 1 + 0.18 + 0.05 * (stormLv - 1);
            }
            def *= 1 - (this.dreadDebuff || 0);
            if (this.armorBreakTimer > 0) {
                def *= Math.max(0, 1 - this.armorBreakPct);
            }
            return Math.max(0, Math.round(def));
        }

        hasWoundedTarget() {
            const t = this.target && this.target.alive ? this.target : this.monsterTarget && this.monsterTarget.alive ? this.monsterTarget : null;
            if (!t) return false;
            const tMax = t.isMonster ? t.stats.maxHp : t.getMaxHp();
            return t.hp < tMax * 0.6;
        }

        getEffectiveMoveSpeed() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const unstLv = this.getSkillLevel('unstoppable');
            const unstBonus = unstLv > 0 ? 6 + 3 * (unstLv - 1) : 0;
            let speed = (this.stats.moveSpeed + eq.moveSpeed + unstBonus) * (biome.speedMult || 1);
            const wpLv = this.getSkillLevel('wolf_pack');
            if (wpLv > 0 && this.hasWoundedTarget()) {
                speed *= 1 + 0.14 + 0.03 * (wpLv - 1);
            }
            if (this.slowTimer > 0 && this.stoneTimer <= 0) speed *= this.slowMoveMult;
            if (this.stoneTimer > 0) speed *= 0.85;
            if (this.fleeTimer > 0 && this.state === 'fleeing') speed *= 1.12;
            if (this.speedBoostTimer > 0) speed *= this.speedBoostMult;
            if (this.hasteTimer > 0) speed *= 1 + this.hasteBonus;
            return Math.max(18, speed);
        }

        getPowerRating() {
            const maxHp = this.getMaxHp();
            const hpRatio = this.hp / Math.max(1, maxHp);
            return (
                this.level * 14 +
                this.getEffectiveAttack() * 2.2 +
                this.getEffectiveDefense() * 2.5 +
                this.getEquippedCount() * 14 +
                this.skills.length * 8 +
                hpRatio * 45
            );
        }

        shouldFleeCombat(enemy, world) {
            if (!enemy || !enemy.alive) return false;
            if (world.zone.progress >= 0.72 || world.aliveCharacters.length <= 10) return false;
            const maxHp = this.getMaxHp();
            const myRatio = this.hp / maxHp;
            const enemyRatio = enemy.hp / enemy.getMaxHp();
            if (myRatio < 0.38 && enemyRatio > myRatio + 0.12) return true;
            if (myRatio < 0.28 && enemyRatio > 0.25) return true;
            return false;
        }

        shouldEngagePvP(enemy, dist, engageDist, world) {
            if (!enemy || !enemy.alive) return false;
            const progress = world.zone.progress;
            if (progress >= 0.32 || world.aliveCharacters.length <= 24) return true;
            if (world.disableMonsters && this.hp > this.getMaxHp() * 0.45) return true;

            if (enemy.state === 'fleeing' && (this.hp < this.getMaxHp() * 0.55 || dist > this.getVisionRadius() * 0.82)) {
                return false;
            }

            if (enemy.target === this && dist <= engageDist * 1.6) {
                return !this.shouldFleeCombat(enemy, world);
            }

            const enemyIsBusyLeader =
                enemy.target &&
                enemy.target !== this &&
                enemy.target.alive &&
                (enemy.kills >= 4 || enemy.level >= this.level + 2);
            if (enemyIsBusyLeader && this.hp > this.getMaxHp() * 0.5) {
                return true;
            }

            const enemyRatio = enemy.hp / enemy.getMaxHp();
            if (enemyRatio < 0.6 && this.hp > this.getMaxHp() * 0.48) {
                return true;
            }

            const myPower = this.getPowerRating();
            const enemyPower = enemy.getPowerRating();

            if (progress < 0.08) {
                return myPower > enemyPower * 1.18 && this.hp > this.getMaxHp() * 0.7;
            }

            if (myPower >= enemyPower * 0.85 && this.hp > this.getMaxHp() * 0.58) {
                return true;
            }

            return false;
        }

        equipIfBetter(item, world, sourceLabel) {
            if (!item || !this.alive) return false;
            const current = this.equipment[item.slot];
            if (current && current.score >= item.score) return false;

            const prevMaxHp = this.getMaxHp();
            this.equipment[item.slot] = item;
            this.itemsLooted += 1;

            const newMaxHp = this.getMaxHp();
            if (newMaxHp > prevMaxHp) {
                this.hp = Math.min(newMaxHp, this.hp + (newMaxHp - prevMaxHp));
            } else if (this.hp > newMaxHp) {
                this.hp = newMaxHp;
            }

            const timeText = ArenaSim.Utils.formatTime(world.elapsedTime);
            const actionText = current ? `заменил ${current.name} на` : 'надел';
            const src = sourceLabel ? ` (${sourceLabel})` : '';
            this.addHistory(
                timeText,
                `Снаряжение [${item.rarityShort}]: ${actionText} «${item.name}» (${item.summary})${src}`,
                'loot'
            );
            world.logEvent(
                `${this.name} получил [${item.rarityShort}] ${item.name} (${item.summary})${src}`,
                'loot',
                [this.id]
            );
            world.addEffect({
                type: 'ring',
                x: this.x,
                y: this.y,
                maxRadius: this.radius + 28,
                color: item.color,
                duration: 0.55,
            });
            world.addEffect({
                type: 'floatText',
                x: this.x,
                y: this.y - 18,
                text: `★ ${item.name}`,
                color: item.color,
                duration: 1.05,
            });
            return true;
        }

        getXpNeededForLevel(level) {
            return this.xpBase + Math.max(0, level - 1) * this.xpStep;
        }

        getPveXpMult(monsterTier) {
            if (monsterTier === 1) {
                return this.level <= 3 ? 1 : this.level <= 5 ? 0.6 : 0.3;
            }
            if (monsterTier === 2) {
                return this.level <= 5 ? 1 : this.level <= 7 ? 0.6 : 0.35;
            }
            return this.level <= 7 ? 1 : 0.65;
        }

        getPvpXpReward(victimLevel) {
            const diff = (victimLevel || 1) - this.level;
            if (diff >= 3) return 220;
            if (diff === 2) return 180;
            if (diff === 1) return 140;
            if (diff === 0) return 95;
            if (diff === -1) return 70;
            if (diff === -2) return 48;
            return 30;
        }

        registerFlankAttacker(attacker, world) {
            if (!attacker || attacker.isMonster || attacker === this) return;
            const win = world.config.flankWindowSeconds || 3.5;
            for (let i = 0; i < this.recentAttackers.length; i++) {
                if (this.recentAttackers[i].id === attacker.id) {
                    this.recentAttackers[i].timer = win;
                    return;
                }
            }
            this.recentAttackers.push({ id: attacker.id, timer: win });
        }

        getFlankBonus(world) {
            const extra = Math.max(0, this.recentAttackers.length - 1);
            if (extra <= 0) return 0;
            const perExtra = world && world.config && world.config.flankDamageBonusPerAttacker != null
                ? world.config.flankDamageBonusPerAttacker
                : 0.1;
            const auraMult = this.hasSkill('dread_aura') ? 0.6 : 1;
            return extra * perExtra * auraMult;
        }

        grantXp(amount, world, reason) {
            if (!this.alive || amount <= 0) return;
            if (this.level >= this.maxLevel) {
                this.xp = this.xpToNext;
                return;
            }
            this.xp += amount;
            const timeText = ArenaSim.Utils.formatTime(world.elapsedTime);
            while (this.level < this.maxLevel && this.xp >= this.xpToNext) {
                this.xp -= this.xpToNext;
                this.level += 1;
                this.xpToNext = this.getXpNeededForLevel(this.level);
                const defGain = this.level % 2 === 0 ? 1 : 0;
                this.stats.maxHp += 5;
                this.stats.attack += 1;
                this.stats.defense += defGain;
                this.radius = Math.min(15, this.radius + 0.3);
                const healed = this.heal(Math.round(this.getMaxHp() * 0.1));
                const src = reason ? ` (${reason})` : '';
                const maxTag = this.level >= this.maxLevel ? ' [MAX]' : '';
                const defNote = defGain > 0 ? ', +1 Защ' : '';
                this.addHistory(
                    timeText,
                    `Повысил уровень до Ур.${this.level}${maxTag}${src} (+5 HP, +1 Атк${defNote}, хил +${healed})`,
                    'pve'
                );
                world.addEffect({
                    type: 'ring',
                    x: this.x,
                    y: this.y,
                    maxRadius: this.radius + 24,
                    color: '#3b82f6',
                    duration: 0.45,
                });
            }
            if (this.level >= this.maxLevel) {
                this.xp = this.xpToNext;
            }
        }

        estimateStormDps(world) {
            const base = world.getCurrentZoneDps();
            const biome = this.getBiomeModifiers();
            const eq = this.getEquipmentBonuses();
            const stormLv = this.getSkillLevel('storm_resilience');
            const skillResist = stormLv > 0 ? 0.38 + 0.05 * (stormLv - 1) : 0;
            const totalResist = Math.min(0.76, skillResist + (eq.zoneResist || 0));
            return base * (1 - totalResist) * (biome.zoneDamageMult || 1);
        }

        estimateStormTripDamage(tx, ty, world, lingerSeconds) {
            const speed = Math.max(18, this.getEffectiveMoveSpeed());
            const dps = this.estimateStormDps(world);
            const targetOutsideDist = Math.max(0, Math.hypot(tx - world.zone.x, ty - world.zone.y) - world.zone.radius);
            const selfOutsideDist = Math.max(0, Math.hypot(this.x - world.zone.x, this.y - world.zone.y) - world.zone.radius);
            const directDist = Math.hypot(tx - this.x, ty - this.y);
            const stormGoDist = selfOutsideDist > 0 ? directDist : Math.min(directDist, targetOutsideDist);
            const stormBackDist = targetOutsideDist;
            const totalStormTime = (stormGoDist + stormBackDist) / speed + (lingerSeconds || 0);
            return totalStormTime * dps;
        }

        isStormPursuitProfitable(target, world) {
            if (!target || !target.alive) return false;
            if (world.isInsideSafeZone(target.x, target.y)) return true;
            if (world.zone.radius <= 12) return true;

            const maxHp = this.getMaxHp();
            const hasResilience = this.hasSkill('storm_resilience') || this.getEquipmentBonuses().zoneResist >= 0.12;
            const minHpRatio = hasResilience ? 0.25 : 0.34;
            if (this.hp < maxHp * minHpRatio) return false;

            const targetMaxHp = target.isMonster ? target.stats.maxHp : target.getMaxHp();
            const targetWeak = target.hp < targetMaxHp * 0.5 || target.hp < this.hp * 0.62;
            const dist = Math.hypot(target.x - this.x, target.y - this.y);
            if (!targetWeak && !(hasResilience && dist < this.getVisionRadius() * 0.85 && this.hp > target.hp * 0.9)) {
                return false;
            }

            const estFightTime = Math.min(4.5, Math.max(1.2, target.hp / Math.max(8, this.getEffectiveAttack() * 1.1)));
            const estStormDmg = this.estimateStormTripDamage(target.x, target.y, world, estFightTime);
            const expectedKillHeal = maxHp * world.config.killHealPercent;
            const maxRiskRatio = hasResilience ? 0.42 : 0.3;

            return estStormDmg < this.hp * maxRiskRatio && estStormDmg < expectedKillHeal * 2.1 + this.shield;
        }

        estimateMonsterFight(monster) {
            if (!monster || !monster.alive) {
                return { canKill: false, safeToHunt: false, expectedDamage: Infinity, ttk: Infinity };
            }
            const slayerLv = this.getSkillLevel('monster_slayer');
            const slayerDmgMult = slayerLv > 0 ? 1 + 0.22 + 0.06 * (slayerLv - 1) : 1;
            const slayerDefMult = slayerLv > 0 ? 1 - (0.15 + 0.04 * (slayerLv - 1)) : 1;

            let activeOffenseCount = 0;
            let hasSustainSkill = false;
            for (let i = 0; i < this.skills.length; i++) {
                const s = this.skills[i];
                if (s.type === 'active') {
                    if (s.id === 'heal' || s.id === 'shield' || s.id === 'camp_totem' || s.id === 'stone_skin') {
                        hasSustainSkill = true;
                    } else if (s.id !== 'smoke_screen') {
                        activeOffenseCount++;
                    }
                } else if (s.id === 'second_wind') {
                    hasSustainSkill = true;
                }
            }

            const myRawAtk = this.getEffectiveAttack() * slayerDmgMult;
            const myCritMult = 1 + this.getEffectiveCritChance() * 0.5;
            const mySkillMult = 1 + Math.min(3, activeOffenseCount) * 0.12;
            const monMit = 100 / (100 + monster.stats.defense * 3.2);
            let myDps = (myRawAtk * myCritMult * mySkillMult * monMit) / Math.max(0.35, this.stats.attackCooldown);

            if (monster.def.trait === 'regen') {
                myDps -= 4.2;
            } else if (monster.def.trait === 'hydra_regen') {
                myDps -= 2.3;
            }
            if (myDps <= 2.5) {
                return { canKill: false, safeToHunt: false, expectedDamage: Infinity, ttk: Infinity };
            }

            const monEffHp = monster.hp + (monster.shield || 0) + (monster.def.trait === 'ice_shield' ? 40 : 0);
            const ttk = monEffHp / myDps;
            const monPen = monster.def.trait === 'pierce' ? 0.35 : monster.def.trait === 'sand_quake' ? 0.25 : 0;
            const myDef = this.getEffectiveDefense() * (1 - monPen);
            const myMit = 100 / (100 + myDef * 3.2);
            let monDps =
                (monster.stats.attack * (1 + monster.stats.critChance * 0.5) * myMit * slayerDefMult) /
                Math.max(0.5, monster.stats.attackCooldown);

            if (monster.def.trait === 'poison') monDps += 3.2;
            if (monster.def.trait === 'light_poison') monDps += 1.8;
            if (monster.def.trait === 'bleed') monDps += 3.3;
            if (monster.def.trait === 'splash') monDps += 2.0;
            if (monster.def.trait === 'sand_quake') monDps += 2.2;
            if (monster.def.trait === 'ice_shield') monDps += 2.0;
            if (monster.def.trait === 'blind') monDps *= 1.14;

            const expectedDamage = monDps * ttk;
            const maxHp = this.getMaxHp();
            const vampLv = this.getSkillLevel('vampirism');
            const vampPool = vampLv > 0 ? monster.hp * (0.15 + 0.02 * (vampLv - 1)) : 0;
            const sustainPool = hasSustainSkill ? maxHp * 0.16 : 0;
            const effectiveHp = this.hp + this.shield + sustainPool + vampPool;

            const canKill = ttk < 26 && expectedDamage < effectiveHp * 0.88;
            const safeToHunt = ttk < 20 && expectedDamage < effectiveHp * 0.65 && this.hp >= maxHp * 0.52;
            return { canKill, safeToHunt, expectedDamage, ttk };
        }

        isMonsterWorthHunting(monster, world) {
            if (!monster || !monster.alive) return false;
            if (!world.isInsideSafeZone(monster.x, monster.y)) return false;
            const est = this.estimateMonsterFight(monster);
            return est.safeToHunt;
        }

        applySlow(duration, moveMult, attackMult) {
            if (this.stoneTimer > 0) return;
            const d = duration * this.getCcDurationMult();
            this.slowTimer = Math.max(this.slowTimer, d);
            this.slowMoveMult = Math.min(this.slowMoveMult, moveMult);
            this.slowAttackMult = Math.max(this.slowAttackMult, attackMult);
        }

        applyRoot(duration) {
            if (this.stoneTimer > 0) return;
            const d = duration * this.getCcDurationMult();
            this.rootTimer = Math.max(this.rootTimer, d);
        }

        applyStun(duration) {
            if (this.stoneTimer > 0) return;
            const d = duration * this.getCcDurationMult();
            this.stunTimer = Math.max(this.stunTimer, d);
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
            this.stealthTimer = 0;
        }

        applyBlind(duration, missChance) {
            if (this.stoneTimer > 0) return;
            const d = duration * this.getCcDurationMult();
            this.blindTimer = Math.max(this.blindTimer, d);
            this.blindMissChance = Math.max(this.blindMissChance, missChance);
        }

        applyPoison(source, dps, duration, healCut, label) {
            const biome = this.getBiomeModifiers();
            const d = duration * this.getCcDurationMult() * (biome.dotDurationMult || 1);
            this.poisonTimer = Math.max(this.poisonTimer, d);
            this.poisonDps = Math.max(this.poisonDps, dps);
            this.poisonHealCut = Math.max(this.poisonHealCut, healCut || 0.35);
            this.poisonSource = source;
            this.poisonLabel = label || 'Ядовитый клинок';
        }

        applyBleed(source, dps, duration, label) {
            const biome = this.getBiomeModifiers();
            const d = duration * this.getCcDurationMult() * (biome.dotDurationMult || 1);
            this.bleedTimer = Math.max(this.bleedTimer, d);
            this.bleedDps = Math.max(this.bleedDps, dps);
            this.bleedSource = source;
            this.bleedLabel = label || 'Кровавый разрез';
        }

        heal(amount) {
            if (!this.alive || amount <= 0) return 0;
            const biome = this.getBiomeModifiers();
            const cut = this.poisonTimer > 0 ? this.poisonHealCut || 0.35 : 0;
            const effective = Math.max(1, Math.round(amount * (biome.healMult || 1) * (1 - cut)));
            const maxHp = this.getMaxHp();
            const prev = this.hp;
            this.hp = Math.min(maxHp, this.hp + effective);
            const actual = Math.max(0, this.hp - prev);
            this.healingDone += actual;
            return actual;
        }

        computeAttackDamage(multiplier, options) {
            const mult = multiplier || 1;
            const opts = options || {};
            const maxHp = this.getMaxHp();
            let raw = this.getEffectiveAttack() * mult * ArenaSim.Utils.rand(0.88, 1.14);

            const berserkLv = this.getSkillLevel('berserk');
            if (berserkLv > 0) {
                const missingRatio = 1 - this.hp / maxHp;
                const maxBonus = 0.36 + 0.05 * (berserkLv - 1);
                raw *= 1 + missingRatio * maxBonus;
            }

            const target = opts.target;
            if (target && target.alive) {
                if (target.isMonster) {
                    const slayerLv = this.getSkillLevel('monster_slayer');
                    if (slayerLv > 0) {
                        raw *= 1 + 0.22 + 0.06 * (slayerLv - 1);
                    }
                }
                const execLv = this.getSkillLevel('executioner');
                if (execLv > 0) {
                    const tMax = target.isMonster ? target.stats.maxHp : target.getMaxHp();
                    if (target.hp < tMax * 0.35) {
                        raw *= 1 + 0.18 + 0.05 * (execLv - 1);
                    }
                }
            }

            let critChance = this.getEffectiveCritChance();
            const eeLv = this.getSkillLevel('eagle_eye');
            if (eeLv > 0 && this.timeSinceLastAttack >= 4) {
                critChance = Math.min(0.95, critChance + 0.28 + 0.05 * (eeLv - 1));
            }
            if (opts.bonusCrit) {
                critChance = Math.min(0.95, critChance + opts.bonusCrit);
            }

            const isCrit = opts.forceCrit ? true : Math.random() < critChance;
            if (isCrit) {
                const lynxLv = this.getSkillLevel('lynx_claw');
                const critMult = 1.5 + (lynxLv > 0 ? 0.12 + 0.04 * (lynxLv - 1) : 0);
                raw *= critMult;
            }

            return { amount: Math.max(1, Math.round(raw)), isCrit };
        }

        dealDamageTo(target, rawDamage, isCrit, world, sourceLabel, options) {
            if (!this.alive || !target || !target.alive) return 0;

            const opts = options || {};
            const armorPen = opts.armorPen || 0;
            const effectiveDefense = target.getEffectiveDefense() * (1 - armorPen);
            const mitigation = 100 / (100 + effectiveDefense * 3.2);
            const finalDamage = Math.max(2, Math.round(rawDamage * mitigation));

            this.timeSinceLastAttack = 0;
            this.timeSinceCombat = 0;

            const applied = target.takeDamage(finalDamage, this, world, sourceLabel, opts);
            this.recordDamage(sourceLabel, applied, Boolean(target.isMonster));

            const vampLv = this.getSkillLevel('vampirism');
            if (applied > 0 && vampLv > 0) {
                const vampRatio = 0.15 + 0.02 * (vampLv - 1);
                this.heal(Math.max(1, Math.round(applied * vampRatio)));
            }

            const poisonLv = this.getSkillLevel('poison_blade');
            if (opts.isBasicAttack && applied > 0 && target.alive && poisonLv > 0) {
                const dps = this.getEffectiveAttack() * (0.14 + 0.03 * (poisonLv - 1));
                const dur = 3.0 + 0.2 * (poisonLv - 1);
                const healCut = 0.3 + 0.04 * (poisonLv - 1);
                target.applyPoison(this, dps, dur, healCut, 'Ядовитый клинок');
            }

            const lynxLv = this.getSkillLevel('lynx_claw');
            if (isCrit && applied > 0 && target.alive && lynxLv > 0 && target.applySlow) {
                const slowPct = 0.2 + 0.03 * (lynxLv - 1);
                target.applySlow(1.4, 1 - slowPct, 1.15);
            }

            world.addEffect({
                type: 'slash',
                x1: this.x,
                y1: this.y,
                x2: target.x,
                y2: target.y,
                color: isCrit ? '#ef4444' : '#334155',
                width: isCrit ? 2.6 : 1.4,
                duration: 0.16,
            });

            if (isCrit && applied > 0) {
                world.addEffect({
                    type: 'floatText',
                    x: target.x,
                    y: target.y - 10,
                    text: `-${applied}!`,
                    color: '#dc2626',
                    duration: 0.65,
                });
            }

            return applied;
        }

        takeDamage(amount, attacker, world, sourceLabel, options) {
            if (!this.alive || amount <= 0 || this.burrowTimer > 0) return 0;

            this.timeSinceCombat = 0;
            const opts = options || {};
            const evasionLv = this.getSkillLevel('evasion');
            if (opts.isBasicAttack && evasionLv > 0) {
                const dodgeChance = 0.1 + 0.03 * (evasionLv - 1);
                if (Math.random() < dodgeChance) {
                    this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.2);
                    this.speedBoostMult = Math.max(this.speedBoostMult, 1.18);
                    world.addEffect({
                        type: 'floatText',
                        x: this.x,
                        y: this.y - 12,
                        text: 'Уклон!',
                        color: '#06b6d4',
                        duration: 0.55,
                    });
                    return 0;
                }
            }

            let adjusted = amount;
            if (attacker && !attacker.isMonster && attacker !== this && !opts.isReflect) {
                this.registerFlankAttacker(attacker, world);
                const flankBonus = this.getFlankBonus(world);
                if (flankBonus > 0) {
                    adjusted *= 1 + flankBonus;
                }
            }
            if (this.markTimer > 0) {
                adjusted *= 1 + this.markAmp;
            }
            const domeRed = world.getActiveDomeReduction(this);
            if (domeRed > 0) {
                adjusted *= 1 - domeRed;
            }
            if (this.stoneTimer > 0) {
                adjusted *= 1 - this.stoneReduction;
            }
            if (opts.fromMonster) {
                const slayerLv = this.getSkillLevel('monster_slayer');
                if (slayerLv > 0) {
                    adjusted *= 1 - (0.15 + 0.04 * (slayerLv - 1));
                }
            }
            const trollLv = this.getSkillLevel('troll_hide');
            if (trollLv > 0 && !opts.isReflect && sourceLabel !== 'Опасная зона') {
                const flatCut = Math.min(Math.floor(adjusted * 0.35), 2 + (trollLv - 1));
                adjusted = Math.max(1, adjusted - flatCut);
            }

            const shieldMult = opts.shieldMultiplier || 1;
            const preShieldDamage = Math.max(1, Math.round(adjusted));

            let remaining = preShieldDamage;
            let frostShieldBroken = false;
            if (this.shield > 0) {
                const effectiveShieldHit = remaining * shieldMult;
                if (effectiveShieldHit <= this.shield) {
                    this.shield -= effectiveShieldHit;
                    remaining = 0;
                } else {
                    const consumedRaw = this.shield / shieldMult;
                    this.shield = 0;
                    if (this.hasFrostShield) {
                        this.hasFrostShield = false;
                        frostShieldBroken = true;
                    }
                    remaining = Math.max(0, remaining - consumedRaw);
                }
            }

            if (frostShieldBroken) {
                const twLv = this.getSkillLevel('titan_winter');
                if (twLv > 0) {
                    const blastMult = 0.85 + 0.075 * (twLv - 1);
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: 90,
                        color: '#38bdf8',
                        duration: 0.4,
                    });
                    const hostiles = world.findHostilesInRadius(this, 90);
                    for (let i = 0; i < hostiles.length; i++) {
                        const h = hostiles[i];
                        const bd = this.computeAttackDamage(blastMult, { target: h });
                        this.dealDamageTo(h, bd.amount, bd.isCrit, world, 'Сердце вечной зимы', { isMelee: false });
                        if (h.alive && h.applySlow) {
                            h.applySlow(1.8, 0.68, 1.18);
                        }
                    }
                }
            }

            remaining = Math.round(remaining);

            if (remaining > 0) {
                this.hp -= remaining;
                this.damageTaken += remaining;
                this.hitFlash = 0.16;
            }

            const thornsLv = this.getSkillLevel('thorns');
            if (opts.isMelee && !opts.isReflect && attacker && attacker.alive && attacker !== this && thornsLv > 0) {
                const reflRatio = 0.15 + 0.03 * (thornsLv - 1);
                const reflected = Math.max(1, Math.round(preShieldDamage * reflRatio));
                const appliedRefl = attacker.takeDamage(reflected, this, world, 'Шипованная броня', { isReflect: true });
                this.recordDamage('Шипованная броня', appliedRefl, Boolean(attacker.isMonster));
                world.addEffect({
                    type: 'ring',
                    x: this.x,
                    y: this.y,
                    maxRadius: this.radius + 13,
                    color: '#475569',
                    duration: 0.22,
                });
            }

            if (attacker && attacker.alive && attacker !== this && !attacker.isMonster && attacker.stealthTimer <= 0) {
                if (!this.target || !this.target.alive) {
                    this.target = attacker;
                }
            }

            const maxHp = this.getMaxHp();
            if (this.hp > 0 && this.hp < maxHp * 0.22) {
                const sw = this.getSkill('second_wind');
                if (sw && sw.remainingCooldown <= 0) {
                    const lv = sw.level - 1;
                    sw.remainingCooldown = sw.cooldown;
                    const healed = this.heal(Math.round(maxHp * (0.14 + 0.03 * lv)));
                    this.hasteTimer = 3.0;
                    this.hasteBonus = 0.2 + 0.04 * lv;
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: this.radius + 26,
                        color: '#14b8a6',
                        duration: 0.45,
                    });
                    if (healed > 0) {
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 12,
                            text: `+${healed}`,
                            color: '#0d9488',
                            duration: 0.7,
                        });
                    }
                }
            }

            if (this.hp <= 0) {
                const ph = this.getSkill('phoenix_rebirth');
                if (ph && ph.remainingCooldown <= 0) {
                    const lv = ph.level - 1;
                    ph.remainingCooldown = ph.cooldown;
                    this.clearNegativeEffects();
                    const reviveHp = Math.round(this.getMaxHp() * (0.3 + 0.05 * lv));
                    this.hp = Math.max(1, reviveHp);
                    const blastMult = 1.15 + 0.1 * lv;
                    const blastRadius = 115;
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: blastRadius, color: '#f59e0b', duration: 0.6 });
                    world.addEffect({ type: 'burst', x: this.x, y: this.y, color: '#fbbf24', maxRadius: 56, duration: 0.55 });
                    world.addEffect({ type: 'floatText', x: this.x, y: this.y - 18, text: 'ФЕНИКС!', color: '#d97706', duration: 1.1 });
                    const timeText = ArenaSim.Utils.formatTime(world.elapsedTime);
                    this.addHistory(timeText, `Возродился из пепла (Феникс) с ${this.hp} HP!`, 'skill');
                    world.logEvent(`${this.name} возродился из пепла (Феникс)!`, 'skill', [this.id]);
                    const hostiles = world.findHostilesInRadius(this, blastRadius);
                    for (let i = 0; i < hostiles.length; i++) {
                        const h = hostiles[i];
                        const dmg = this.computeAttackDamage(blastMult, { target: h });
                        this.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Феникс', { isMelee: false });
                        const dx = h.x - this.x;
                        const dy = h.y - this.y;
                        const d = Math.hypot(dx, dy) || 1;
                        h.x = ArenaSim.Utils.clamp(h.x + (dx / d) * 55, h.radius, world.size - h.radius);
                        h.y = ArenaSim.Utils.clamp(h.y + (dy / d) * 55, h.radius, world.size - h.radius);
                    }
                    return remaining;
                }

                if (this.soulStacks > 0) {
                    const novaDmg = this.soulStacks * 6;
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: 110, color: '#6366f1', duration: 0.45 });
                    const nearby = world.findHostilesInRadius(this, 110);
                    for (let i = 0; i < nearby.length; i++) {
                        const appliedNova = nearby[i].takeDamage(novaDmg, null, world, 'Поглощение душ', { isReflect: true });
                        this.recordDamage('Поглощение душ', appliedNova, Boolean(nearby[i].isMonster));
                    }
                }

                this.hp = 0;
                this.alive = false;
                this.state = 'dead';
                this.target = null;
                this.monsterTarget = null;
                this.pendingEcho = null;
                world.onCharacterDeath(this, attacker, sourceLabel);
            }

            return remaining;
        }

        onMonsterKill(monster, world) {
            const timeText = ArenaSim.Utils.formatTime(world.elapsedTime);
            this.monsterKills += 1;
            const bmLv = this.getSkillLevel('battle_momentum');
            if (bmLv > 0) {
                this.reduceAllCooldownsPercent(0.22 + 0.04 * (bmLv - 1));
            }
            if (monster.tier >= 2) {
                this.addSoulStack(world);
            }
            const slayerLv = this.getSkillLevel('monster_slayer');
            const xpMult = slayerLv > 0 ? 1 + 0.2 + 0.05 * (slayerLv - 1) : 1;
            const xpGain = Math.max(8, Math.round(monster.def.xpReward * xpMult * this.getPveXpMult(monster.tier)));
            const healed = this.heal(Math.round(this.getMaxHp() * 0.06));
            this.addHistory(
                timeText,
                `Победил монстра «${monster.name}» (+${xpGain} XP, хил +${healed})`,
                'pve'
            );
            this.grantXp(xpGain, world, monster.name);

            const loot = ArenaSim.Items.rollMonsterLoot(monster.def, this);
            if (loot) {
                this.equipIfBetter(loot, world, monster.name);
            }

            const sigId = monster.def.signatureSkill;
            if (sigId && ArenaSim.Skills.definitions[sigId]) {
                const maxSlots = world.config.maxSkillSlots || 5;
                const maxLevel = world.config.maxSkillLevel || 5;
                const thLv = this.getSkillLevel('treasure_hunter');
                const thBonus = thLv > 0 ? 0.03 + 0.01 * (thLv - 1) : 0;
                const skillChance = Math.min(0.45, ArenaSim.Monsters.getSkillDropChance(monster.tier) + thBonus);

                if (Math.random() < skillChance) {
                    const prevMaxHp = this.getMaxHp();
                    const res = ArenaSim.Skills.applySkillGrant(this, sigId, 'monster', maxSlots, maxLevel, false, {
                        allowReplace: true,
                        zoneProgress: world.zone.progress,
                        replaceThreshold: 2,
                    });
                    const newMaxHp = this.getMaxHp();
                    if (newMaxHp > prevMaxHp) {
                        this.hp = Math.min(newMaxHp, this.hp + (newMaxHp - prevMaxHp));
                    } else if (this.hp > newMaxHp) {
                        this.hp = newMaxHp;
                    }

                    if (res.action === 'acquire' && res.skill) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 30,
                            color: '#059669',
                            duration: 0.55,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 18,
                            text: `+🐾 ${res.skill.name}`,
                            color: '#059669',
                            duration: 1.1,
                        });
                        this.addHistory(
                            timeText,
                            `Получил звериный навык «🐾 ${res.skill.name}» с монстра «${monster.name}»`,
                            'skill'
                        );
                        world.logEvent(
                            `${this.name} получил звериный навык «🐾 ${res.skill.name}» с монстра «${monster.name}»`,
                            'skill',
                            [this.id]
                        );
                    } else if (res.action === 'replace' && res.skill && res.replaced) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 32,
                            color: '#059669',
                            duration: 0.55,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 18,
                            text: `⇄ 🐾 ${res.skill.name}`,
                            color: '#059669',
                            duration: 1.1,
                        });
                        this.addHistory(
                            timeText,
                            `Заменил «${res.replaced.name}» (Ур.${res.replaced.level}) на звериный «🐾 ${res.skill.name}» (охота: ${monster.name})`,
                            'skill'
                        );
                        world.logEvent(
                            `${this.name} заменил «${res.replaced.name}» на звериный «🐾 ${res.skill.name}» (${monster.name})`,
                            'skill',
                            [this.id]
                        );
                    } else if (res.action === 'upgrade' && res.skill) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 30,
                            color: '#059669',
                            duration: 0.55,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 18,
                            text: `🐾 ${res.skill.name} Ур.${res.skill.level}!`,
                            color: '#059669',
                            duration: 1.05,
                        });
                        this.addHistory(
                            timeText,
                            `Усилил звериный навык «${res.skill.name}» до Ур.${res.skill.level} (охота: ${monster.name})`,
                            'skill'
                        );
                        world.logEvent(
                            `${this.name} усилил «${res.skill.name}» до Ур.${res.skill.level} (охота: ${monster.name})`,
                            'skill',
                            [this.id]
                        );
                    }
                }
            }
            return xpGain;
        }

        onKill(victim, world, sourceLabel) {
            const cfg = world.config;
            const killsBefore = this.kills;
            const timeText = ArenaSim.Utils.formatTime(world.elapsedTime);

            this.kills += 1;

            const bmLv = this.getSkillLevel('battle_momentum');
            if (bmLv > 0) {
                this.reduceAllCooldownsPercent(0.22 + 0.04 * (bmLv - 1));
            }
            this.addSoulStack(world);

            const xpReward = this.getPvpXpReward(victim.level);
            const lvDiff = (victim.level || 1) - this.level;
            const healPct = lvDiff >= 2 ? 0.22 : lvDiff <= -3 ? 0.06 : cfg.killHealPercent;
            const healAmt = Math.round(this.getMaxHp() * healPct);
            const actualHeal = this.heal(healAmt);
            const via = sourceLabel && sourceLabel !== 'Атака' ? ` (${sourceLabel})` : '';
            this.addHistory(
                timeText,
                `Победил ${victim.name} (Ур.${victim.level})${via} → +${xpReward} XP, хил +${actualHeal}`,
                'kill'
            );
            this.grantXp(xpReward, world, `PvP: ${victim.name}`);

            const slots = ArenaSim.Items.slotIds;
            const victimItems = [];
            for (let i = 0; i < slots.length; i++) {
                const vItem = victim.equipment[slots[i]];
                if (vItem) victimItems.push(vItem);
            }
            if (victimItems.length > 0) {
                const rolledItem = ArenaSim.Utils.pick(victimItems);
                this.equipIfBetter(rolledItem, world, `трофей с ${victim.name}`);
            }

            const baseChance = cfg.killDropBaseChance != null ? cfg.killDropBaseChance : 0.8;
            const decay = cfg.killDropDecay != null ? cfg.killDropDecay : 0.35;
            const minChance = cfg.killDropMinChance != null ? cfg.killDropMinChance : 0.12;
            const dropChance = Math.max(minChance, baseChance / (1 + decay * killsBefore));

            if (victim && victim.skills.length > 0 && Math.random() < dropChance) {
                const maxSlots = cfg.maxSkillSlots || 5;
                const maxLevel = cfg.maxSkillLevel || 5;
                const hasFreeSlot = this.skills.length < maxSlots;

                const candidates = victim.skills.filter((vs) => {
                    const owned = this.getSkill(vs.id);
                    if (owned) return owned.level < maxLevel;
                    if (vs.containerOnly || vs.monsterOnly) return false;
                    if (hasFreeSlot) return true;
                    return ArenaSim.Skills.findReplaceableSkill(this, vs.id, world.zone.progress, 5) !== null;
                });

                if (candidates.length > 0) {
                    const chosen = ArenaSim.Utils.pick(candidates);
                    const prevMaxHp = this.getMaxHp();
                    const result = ArenaSim.Skills.applySkillGrant(this, chosen.id, 'kill', maxSlots, maxLevel, false, {
                        allowReplace: true,
                        zoneProgress: world.zone.progress,
                        replaceThreshold: 5,
                    });
                    const newMaxHp = this.getMaxHp();
                    if (newMaxHp > prevMaxHp) {
                        this.hp = Math.min(newMaxHp, this.hp + (newMaxHp - prevMaxHp));
                    } else if (this.hp > newMaxHp) {
                        this.hp = newMaxHp;
                    }
                    if (result.action === 'acquire' && result.skill) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 26,
                            color: '#f59e0b',
                            duration: 0.5,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 16,
                            text: `+${result.skill.name}`,
                            color: '#d97706',
                            duration: 0.95,
                        });
                        this.addHistory(timeText, `Получил трофейный навык «${result.skill.name}» от ${victim.name}`, 'skill');
                        world.logEvent(
                            `${this.name} получил трофейный навык «${result.skill.name}» от ${victim.name}`,
                            'skill',
                            [this.id, victim.id]
                        );
                    } else if (result.action === 'replace' && result.skill && result.replaced) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 28,
                            color: '#f59e0b',
                            duration: 0.5,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 16,
                            text: `⇄ ${result.skill.name}`,
                            color: '#d97706',
                            duration: 1.0,
                        });
                        this.addHistory(
                            timeText,
                            `Заменил «${result.replaced.name}» (Ур.${result.replaced.level}) на трофейный «${result.skill.name}» от ${victim.name}`,
                            'skill'
                        );
                        world.logEvent(
                            `${this.name} заменил «${result.replaced.name}» на трофейный «${result.skill.name}» от ${victim.name}`,
                            'skill',
                            [this.id, victim.id]
                        );
                    } else if (result.action === 'upgrade' && result.skill) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 26,
                            color: '#f59e0b',
                            duration: 0.5,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 16,
                            text: `${result.skill.name} Ур.${result.skill.level}!`,
                            color: '#d97706',
                            duration: 0.95,
                        });
                        this.addHistory(
                            timeText,
                            `Усилил навык «${result.skill.name}» до Ур.${result.skill.level} (трофей от ${victim.name})`,
                            'skill'
                        );
                        world.logEvent(
                            `${this.name} усилил «${result.skill.name}» до Ур.${result.skill.level} (трофей)`,
                            'skill',
                            [this.id, victim.id]
                        );
                    }
                } else {
                    const bonusHeal = Math.round(this.getMaxHp() * (cfg.killDropFallbackHealPercent || 0.08));
                    const actualBonus = this.heal(bonusHeal);
                    if (actualBonus > 0) {
                        this.addHistory(timeText, `Трофейный бонус: +${actualBonus} HP (нет доступных апгрейдов)`, 'heal');
                    }
                }
            }
        }

        update(dt, world) {
            if (!this.alive) return;

            this.currentBiome = world.biomeMap.getBiomeAt(this.x, this.y);
            this.dreadDebuff = world.getDreadAuraDebuff(this);
            const biomeMods = this.getBiomeModifiers();
            const cdRate = biomeMods.cooldownRate || 1;
            const maxHp = this.getMaxHp();

            this.rewindSampleTimer -= dt;
            if (this.rewindSampleTimer <= 0) {
                this.rewindSampleTimer = 0.25;
                this.rewindSnapshots.push({ x: this.x, y: this.y, hp: this.hp });
                if (this.rewindSnapshots.length > 13) {
                    this.rewindSnapshots.shift();
                }
            }

            if (this.pendingEcho) {
                this.pendingEcho.timer -= dt;
                if (this.pendingEcho.timer <= 0) {
                    const echo = this.pendingEcho;
                    this.pendingEcho = null;
                    const def = ArenaSim.Skills.definitions[echo.skillId];
                    const t = echo.target && echo.target.alive ? echo.target : this.target;
                    if (def && (!echo.needsTarget || (t && t.alive))) {
                        this.echoPowerMult = 0.6;
                        def.execute(this, t, world, echo.level);
                        this.echoPowerMult = 1;
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 16,
                            text: 'Эхо!',
                            color: '#a855f7',
                            duration: 0.65,
                        });
                        if (!this.alive) return;
                    }
                }
            }

            this.survivalTime += dt;
            this.timeSinceLastAttack += dt;
            this.timeSinceCombat += dt;
            if (this.attackTimer > 0) this.attackTimer -= dt;
            if (this.hitFlash > 0) this.hitFlash -= dt;
            if (this.fleeTimer > 0) {
                this.fleeTimer = Math.max(0, this.fleeTimer - dt);
                if (this.fleeTimer <= 0) this.fleeFrom = null;
            }
            for (let i = this.recentAttackers.length - 1; i >= 0; i--) {
                this.recentAttackers[i].timer -= dt;
                if (this.recentAttackers[i].timer <= 0) {
                    this.recentAttackers.splice(i, 1);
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
            if (this.rootTimer > 0) this.rootTimer = Math.max(0, this.rootTimer - dt);
            if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
            if (this.stealthTimer > 0) this.stealthTimer = Math.max(0, this.stealthTimer - dt);
            if (this.hasteTimer > 0) this.hasteTimer = Math.max(0, this.hasteTimer - dt);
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
            if (this.speedBoostTimer > 0) {
                this.speedBoostTimer -= dt;
                if (this.speedBoostTimer <= 0) {
                    this.speedBoostTimer = 0;
                    this.speedBoostMult = 1;
                }
            }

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
            if (this.stoneTimer > 0) {
                this.stoneTimer -= dt;
                if (this.stoneTimer <= 0) {
                    this.stoneTimer = 0;
                    this.stoneReduction = 0;
                }
            }

            if (this.fireTrailTimer > 0) {
                this.fireTrailTimer -= dt;
                this.fireTrailDropTimer -= dt;
                if (this.fireTrailDropTimer <= 0) {
                    this.fireTrailDropTimer = 0.85;
                    world.spawnFireZone({
                        owner: this,
                        x: this.x,
                        y: this.y,
                        radius: 36,
                        dps: this.fireTrailDps,
                        ttl: 3.0,
                        tickTimer: 0.2,
                    });
                }
            }

            if (this.whirlTimer > 0) {
                this.whirlTimer -= dt;
                this.whirlTickTimer -= dt;
                if (this.whirlTickTimer <= 0) {
                    this.whirlTickTimer = 0.6;
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: this.whirlRadius,
                        color: '#db2777',
                        duration: 0.24,
                    });
                    const hostiles = world.findHostilesInRadius(this, this.whirlRadius);
                    for (let i = 0; i < hostiles.length; i++) {
                        const h = hostiles[i];
                        const dmg = this.computeAttackDamage(this.whirlMult, { target: h });
                        this.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Вихрь клинков', { isMelee: true });
                    }
                    if (!this.alive) return;
                }
            }

            if (this.shieldTimer > 0) {
                this.shieldTimer -= dt;
                if (this.shieldTimer <= 0) {
                    this.shield = 0;
                    this.shieldTimer = 0;
                    this.hasFrostShield = false;
                }
            }

            const entLv = this.getSkillLevel('ent_roots');
            if (entLv > 0 && this.hp < maxHp) {
                const entRate = 2.2 + 0.6 * (entLv - 1);
                this.entRegenAcc += entRate * dt;
                if (this.entRegenAcc >= 1) {
                    const amt = Math.floor(this.entRegenAcc);
                    this.entRegenAcc -= amt;
                    this.heal(amt);
                }
            }

            const twSkill = this.getSkill('titan_winter');
            if (twSkill && twSkill.remainingCooldown <= 0 && this.shield <= 1 && (this.target || this.monsterTarget || this.timeSinceCombat < 3)) {
                const lv = twSkill.level - 1;
                const shieldAmt = Math.round(maxHp * (0.14 + 0.02 * lv));
                this.grantShield(shieldAmt, 4.0, true);
                twSkill.remainingCooldown = twSkill.cooldown;
                world.addEffect({
                    type: 'ring',
                    x: this.x,
                    y: this.y,
                    maxRadius: this.radius + 22,
                    color: '#38bdf8',
                    duration: 0.35,
                });
            }

            if (this.burrowTimer > 0) {
                this.burrowTimer -= dt;
                const destX = this.burrowTarget && this.burrowTarget.alive ? this.burrowTarget.x : this.burrowDestX;
                const destY = this.burrowTarget && this.burrowTarget.alive ? this.burrowTarget.y : this.burrowDestY;
                this.burrowDestX = destX;
                this.burrowDestY = destY;
                const dx = destX - this.x;
                const dy = destY - this.y;
                const d = Math.hypot(dx, dy) || 1;
                const step = Math.min(d, 380 * dt);
                this.x = ArenaSim.Utils.clamp(this.x + (dx / d) * step, this.radius + 4, world.size - this.radius - 4);
                this.y = ArenaSim.Utils.clamp(this.y + (dy / d) * step, this.radius + 4, world.size - this.radius - 4);
                this.vx = 0;
                this.vy = 0;

                if (this.burrowTimer <= 0) {
                    this.burrowTimer = 0;
                    const burstRadius = 82;
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: burstRadius,
                        color: '#b45309',
                        duration: 0.42,
                    });
                    world.addEffect({
                        type: 'burst',
                        x: this.x,
                        y: this.y,
                        color: '#d97706',
                        maxRadius: 48,
                        duration: 0.35,
                    });
                    const hostiles = world.findHostilesInRadius(this, burstRadius);
                    for (let i = 0; i < hostiles.length; i++) {
                        const h = hostiles[i];
                        const dmg = this.computeAttackDamage(this.burrowMult, { target: h });
                        this.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Подземный рывок', { isMelee: true });
                        if (h.alive) {
                            const px = h.x - this.x;
                            const py = h.y - this.y;
                            const pd = Math.hypot(px, py) || 1;
                            h.x = ArenaSim.Utils.clamp(h.x + (px / pd) * 34, h.radius, world.size - h.radius);
                            h.y = ArenaSim.Utils.clamp(h.y + (py / pd) * 34, h.radius, world.size - h.radius);
                        }
                    }
                    this.burrowTarget = null;
                }
                return;
            }

            if (this.poisonTimer > 0) {
                this.poisonTimer -= dt;
                const poisonMult = biomeMods.poisonDamageMult || 1;
                this.poisonAcc += this.poisonDps * poisonMult * dt;
                if (this.poisonAcc >= 1) {
                    const dmg = Math.floor(this.poisonAcc);
                    this.poisonAcc -= dmg;
                    const attacker = this.poisonSource && this.poisonSource.alive ? this.poisonSource : null;
                    const label = this.poisonLabel || 'Ядовитый клинок';
                    const applied = this.takeDamage(dmg, attacker, world, label, { isReflect: true });
                    if (this.poisonSource && this.poisonSource.recordDamage) {
                        this.poisonSource.recordDamage(label, applied, false);
                    }
                    if (!this.alive) return;
                }
                if (this.poisonTimer <= 0) {
                    this.poisonTimer = 0;
                    this.poisonDps = 0;
                    this.poisonHealCut = 0;
                    this.poisonSource = null;
                    this.poisonAcc = 0;
                }
            }

            if (this.bleedTimer > 0) {
                this.bleedTimer -= dt;
                const moveMult = Math.hypot(this.vx, this.vy) > 5 ? 1.5 : 1;
                this.bleedAcc += this.bleedDps * moveMult * dt;
                if (this.bleedAcc >= 1) {
                    const dmg = Math.floor(this.bleedAcc);
                    this.bleedAcc -= dmg;
                    const attacker = this.bleedSource && this.bleedSource.alive ? this.bleedSource : null;
                    const label = this.bleedLabel || 'Кровавый разрез';
                    const applied = this.takeDamage(dmg, attacker, world, label, { isReflect: true });
                    if (this.bleedSource && this.bleedSource.recordDamage) {
                        this.bleedSource.recordDamage(label, applied, false);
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

            for (let i = 0; i < this.skills.length; i++) {
                if (this.skills[i].remainingCooldown > 0) {
                    this.skills[i].remainingCooldown = Math.max(0, this.skills[i].remainingCooldown - dt * cdRate);
                }
            }

            if (this.stunTimer > 0) {
                this.vx = 0;
                this.vy = 0;
                return;
            }

            const distFromZoneCenter = Math.hypot(this.x - world.zone.x, this.y - world.zone.y);
            const outsideZone = distFromZoneCenter > world.zone.radius;
            const nearZoneEdge = world.zone.radius > 20 && distFromZoneCenter > world.zone.radius * 0.9;
            this.inStormEdge = outsideZone || nearZoneEdge;

            if (outsideZone && !world.isProtectedByDome(this)) {
                const dps = this.estimateStormDps(world);
                this.zoneDamageAcc += dps * dt;
                if (this.zoneDamageAcc >= 1) {
                    const wholeDmg = Math.floor(this.zoneDamageAcc);
                    this.zoneDamageAcc -= wholeDmg;
                    this.takeDamage(wholeDmg, null, world, 'Опасная зона');
                    if (!this.alive) return;
                }
            } else {
                this.zoneDamageAcc = 0;
                const oocDelay = world.config.oocRegenDelay != null ? world.config.oocRegenDelay : 10;
                if (this.timeSinceCombat >= oocDelay && this.hp < maxHp) {
                    const oocRate = world.config.oocRegenPercentPerSec != null ? world.config.oocRegenPercentPerSec : 0.015;
                    this.oocRegenAcc += maxHp * oocRate * dt;
                    if (this.oocRegenAcc >= 1) {
                        const amt = Math.floor(this.oocRegenAcc);
                        this.oocRegenAcc -= amt;
                        this.heal(amt);
                    }
                } else {
                    this.oocRegenAcc = 0;
                }
            }

            const visionRadius = this.getVisionRadius();
            const nearestEnemy = world.findNearestEnemyInVision(this);
            if (nearestEnemy) {
                this.target = nearestEnemy;
            } else if (this.target) {
                const dToCurrent = Math.hypot(this.target.x - this.x, this.target.y - this.y);
                if (!this.target.alive || this.target.stealthTimer > 0 || (this.target.burrowTimer || 0) > 0 || dToCurrent > visionRadius * 1.15) {
                    this.target = null;
                }
            }

            const huntableMonster = world.findNearestHuntableMonster(this);
            if (huntableMonster) {
                this.monsterTarget = huntableMonster;
            } else if (this.monsterTarget) {
                const dm = Math.hypot(this.monsterTarget.x - this.x, this.monsterTarget.y - this.y);
                const est = this.estimateMonsterFight(this.monsterTarget);
                if (!this.monsterTarget.alive || dm > visionRadius * 1.35 || !est.canKill || !world.isInsideSafeZone(this.monsterTarget.x, this.monsterTarget.y)) {
                    this.monsterTarget = null;
                }
            }

            const dangerousMonster = world.findNearestDangerousMonster(this);

            let moveX = 0;
            let moveY = 0;

            const targetDist = this.target ? Math.hypot(this.target.x - this.x, this.target.y - this.y) : Infinity;
            const engageDist = this.target ? this.stats.attackRange + this.radius + this.target.radius : 0;
            const monsterDist = this.monsterTarget ? Math.hypot(this.monsterTarget.x - this.x, this.monsterTarget.y - this.y) : Infinity;
            const monsterEngage = this.monsterTarget ? this.stats.attackRange + this.radius + this.monsterTarget.radius : 0;

            const healThreshold = world.config.healSeekHpThreshold || 0.6;
            const wantsHeal = this.hp < maxHp * healThreshold;
            const bestHeal = wantsHeal ? world.findBestActiveHealZone(this) : null;
            const visibleContainer = world.findBestContainerInVision(this);
            const profitableStormPursuit = this.target ? this.isStormPursuitProfitable(this.target, world) : false;

            const shouldRetreatZone =
                outsideZone &&
                world.zone.radius > 8 &&
                !(bestHeal && bestHeal.outsideSafe) &&
                !(visibleContainer && visibleContainer.outsideSafe) &&
                !(this.target && profitableStormPursuit);

            const wantsFlee =
                (this.target && this.shouldFleeCombat(this.target, world)) ||
                (dangerousMonster && dangerousMonster.target === this) ||
                (this.fleeTimer > 0 && this.fleeFrom && this.fleeFrom.alive && Math.hypot(this.fleeFrom.x - this.x, this.fleeFrom.y - this.y) < visionRadius * 1.25);

            if (this.target && this.shouldFleeCombat(this.target, world)) {
                this.fleeFrom = this.target;
                this.fleeTimer = Math.max(this.fleeTimer, 3.2);
            } else if (dangerousMonster && dangerousMonster.target === this) {
                this.fleeFrom = dangerousMonster;
                this.fleeTimer = Math.max(this.fleeTimer, 2.5);
                this.monsterTarget = null;
            }

            const engagePvP = this.target ? this.shouldEngagePvP(this.target, targetDist, engageDist, world) : false;

            const preferPvE =
                this.monsterTarget &&
                this.monsterTarget.alive &&
                (!this.target ||
                    !engagePvP ||
                    (targetDist > engageDist * 2.0 &&
                        (world.zone.progress < 0.55 || this.hasSkill('monster_slayer') || this.getEquippedCount() < 3 || monsterDist < targetDist * 0.75)));

            if (bestHeal && (!outsideZone || bestHeal.outsideSafe || !shouldRetreatZone)) {
                this.state = bestHeal.outsideSafe ? 'storm_raid' : 'seeking_heal';
                const dx = bestHeal.zone.x - this.x;
                const dy = bestHeal.zone.y - this.y;
                const d = Math.hypot(dx, dy) || 1;
                moveX = dx / d;
                moveY = dy / d;

                this.tryUseSkills(this.target, targetDist, world);
                if (!this.alive) return;

                if (this.target && this.target.alive && targetDist <= engageDist && this.attackTimer <= 0) {
                    this.performBasicAttack(this.target, world);
                }
            } else if (shouldRetreatZone) {
                this.state = 'retreating_zone';
                const dx = world.zone.x - this.x;
                const dy = world.zone.y - this.y;
                const d = Math.hypot(dx, dy) || 1;
                moveX = dx / d;
                moveY = dy / d;
                this.tryUseSkills(this.target, targetDist, world);
                if (!this.alive) return;
                if (this.target && this.target.alive && targetDist <= engageDist && this.attackTimer <= 0) {
                    this.performBasicAttack(this.target, world);
                }
            } else if (wantsFlee) {
                this.state = 'fleeing';
                const threat = this.fleeFrom && this.fleeFrom.alive ? this.fleeFrom : this.target;
                if (threat) {
                    const awayX = this.x - threat.x;
                    const awayY = this.y - threat.y;
                    const awayD = Math.hypot(awayX, awayY) || 1;
                    const toZoneX = world.zone.x - this.x;
                    const toZoneY = world.zone.y - this.y;
                    const toZoneD = Math.hypot(toZoneX, toZoneY) || 1;
                    const zoneWeight = nearZoneEdge || outsideZone ? 0.85 : 0.22;
                    moveX = awayX / awayD + (toZoneX / toZoneD) * zoneWeight;
                    moveY = awayY / awayD + (toZoneY / toZoneD) * zoneWeight;
                    this.tryUseSkills(threat, awayD, world);
                    if (!this.alive) return;
                    const threatEngage = this.stats.attackRange + this.radius + threat.radius;
                    if (threat.alive && awayD <= threatEngage && this.attackTimer <= 0) {
                        this.performBasicAttack(threat, world);
                    }
                }
            } else if (dangerousMonster && !wantsFlee) {
                this.state = 'avoiding';
                const awayX = this.x - dangerousMonster.x;
                const awayY = this.y - dangerousMonster.y;
                const awayD = Math.hypot(awayX, awayY) || 1;
                const sideDir = this.id % 2 === 0 ? 1 : -1;
                const toZoneX = world.zone.x - this.x;
                const toZoneY = world.zone.y - this.y;
                const toZoneD = Math.hypot(toZoneX, toZoneY) || 1;
                moveX = (awayX / awayD) * 0.8 + (-awayY / awayD) * 0.45 * sideDir + (toZoneX / toZoneD) * (nearZoneEdge ? 0.7 : 0.2);
                moveY = (awayY / awayD) * 0.8 + (awayX / awayD) * 0.45 * sideDir + (toZoneY / toZoneD) * (nearZoneEdge ? 0.7 : 0.2);
            } else if (visibleContainer && targetDist > engageDist * 1.15) {
                this.state = visibleContainer.outsideSafe ? 'storm_raid' : 'seeking_container';
                const dx = visibleContainer.container.x - this.x;
                const dy = visibleContainer.container.y - this.y;
                const d = Math.hypot(dx, dy) || 1;
                moveX = dx / d;
                moveY = dy / d;
                this.tryUseSkills(this.target, targetDist, world);
                if (!this.alive) return;
            } else if (preferPvE) {
                this.state = 'hunting';
                const dx = this.monsterTarget.x - this.x;
                const dy = this.monsterTarget.y - this.y;
                const d = Math.hypot(dx, dy) || 1;

                this.tryUseSkills(this.monsterTarget, d, world);
                if (!this.alive || !this.monsterTarget || !this.monsterTarget.alive) return;

                if (d <= monsterEngage) {
                    const strafeDir = this.id % 2 === 0 ? 1 : -1;
                    moveX = (-dy / d) * 0.25 * strafeDir;
                    moveY = (dx / d) * 0.25 * strafeDir;
                    if (this.attackTimer <= 0) {
                        this.performBasicAttack(this.monsterTarget, world);
                    }
                } else {
                    moveX = dx / d;
                    moveY = dy / d;
                }
            } else if (this.target && this.target.alive && engagePvP && (world.isInsideSafeZone(this.target.x, this.target.y) || profitableStormPursuit)) {
                const dx = this.target.x - this.x;
                const dy = this.target.y - this.y;
                const d = Math.hypot(dx, dy) || 1;
                const targetOutside = !world.isInsideSafeZone(this.target.x, this.target.y);

                this.tryUseSkills(this.target, d, world);

                if (!this.alive || !this.target || !this.target.alive) return;

                if (d <= engageDist) {
                    this.state = targetOutside && outsideZone ? 'storm_raid' : 'fighting';
                    const strafeDir = this.id % 2 === 0 ? 1 : -1;
                    moveX = (-dy / d) * 0.25 * strafeDir;
                    moveY = (dx / d) * 0.25 * strafeDir;

                    if (this.attackTimer <= 0) {
                        this.performBasicAttack(this.target, world);
                    }
                } else {
                    this.state = targetOutside ? 'storm_raid' : 'pursuing';
                    moveX = dx / d;
                    moveY = dy / d;
                }
            } else if (this.target && this.target.alive && !engagePvP) {
                this.state = 'avoiding';
                const awayX = this.x - this.target.x;
                const awayY = this.y - this.target.y;
                const awayD = Math.hypot(awayX, awayY) || 1;
                const sideDir = this.id % 2 === 0 ? 1 : -1;
                const toZoneX = world.zone.x - this.x;
                const toZoneY = world.zone.y - this.y;
                const toZoneD = Math.hypot(toZoneX, toZoneY) || 1;
                moveX = (awayX / awayD) * 0.75 + (-awayY / awayD) * 0.45 * sideDir + (toZoneX / toZoneD) * (nearZoneEdge ? 0.7 : 0.2);
                moveY = (awayY / awayD) * 0.75 + (awayX / awayD) * 0.45 * sideDir + (toZoneY / toZoneD) * (nearZoneEdge ? 0.7 : 0.2);
                if (targetDist <= engageDist) {
                    this.tryUseSkills(this.target, targetDist, world);
                    if (!this.alive) return;
                    if (this.target && this.target.alive && this.attackTimer <= 0) {
                        this.performBasicAttack(this.target, world);
                    }
                }
            } else {
                this.state = nearZoneEdge ? 'retreating_zone' : 'roaming';
                this.wanderTimer -= dt;
                if (this.wanderTimer <= 0) {
                    this.wanderAngle += ArenaSim.Utils.rand(-1.4, 1.4);
                    this.wanderTimer = ArenaSim.Utils.rand(1.0, 2.8);
                }

                if (nearZoneEdge || outsideZone) {
                    const toCenterAngle = Math.atan2(world.zone.y - this.y, world.zone.x - this.x);
                    this.wanderAngle = toCenterAngle + ArenaSim.Utils.rand(-0.5, 0.5);
                }

                moveX = Math.cos(this.wanderAngle);
                moveY = Math.sin(this.wanderAngle);

                this.tryUseSkills(null, Infinity, world);
            }

            if (this.rootTimer > 0) {
                this.vx = 0;
                this.vy = 0;
            } else {
                const mag = Math.hypot(moveX, moveY);
                if (mag > 0.001) {
                    const speed = this.getEffectiveMoveSpeed();
                    this.vx = (moveX / mag) * speed;
                    this.vy = (moveY / mag) * speed;
                    this.x += this.vx * dt;
                    this.y += this.vy * dt;
                } else {
                    this.vx = 0;
                    this.vy = 0;
                }
            }

            const margin = this.radius + 4;
            if (this.x < margin) {
                this.x = margin;
                this.wanderAngle = Math.PI - this.wanderAngle;
            } else if (this.x > world.size - margin) {
                this.x = world.size - margin;
                this.wanderAngle = Math.PI - this.wanderAngle;
            }
            if (this.y < margin) {
                this.y = margin;
                this.wanderAngle = -this.wanderAngle;
            } else if (this.y > world.size - margin) {
                this.y = world.size - margin;
                this.wanderAngle = -this.wanderAngle;
            }
        }

        performBasicAttack(target, world) {
            if (this.blindTimer > 0 && Math.random() < this.blindMissChance) {
                world.addEffect({
                    type: 'floatText',
                    x: this.x,
                    y: this.y - 12,
                    text: 'Промах',
                    color: '#64748b',
                    duration: 0.55,
                });
            } else {
                this.basicAttackCount += 1;
                const dmg = this.computeAttackDamage(1.0, { target });
                this.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Атака', {
                    isMelee: true,
                    isBasicAttack: true,
                });
                const bmLv = this.getSkillLevel('battle_momentum');
                if (bmLv > 0) {
                    this.reduceAllCooldowns(0.3 + 0.08 * (bmLv - 1));
                }

                const hydraLv = this.getSkillLevel('hydra_heads');
                if (hydraLv > 0 && this.basicAttackCount % 3 === 0) {
                    const extraMult = 0.45 + 0.075 * (hydraLv - 1);
                    if (target && target.alive) {
                        const extraDmg = this.computeAttackDamage(extraMult, { target });
                        this.dealDamageTo(target, extraDmg.amount, extraDmg.isCrit, world, 'Многоголовость', {
                            isMelee: true,
                        });
                    }
                    const healAmt = Math.round(this.getMaxHp() * (0.025 + 0.005 * (hydraLv - 1)));
                    this.heal(healAmt);
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: this.radius + 18,
                        color: '#0e7490',
                        duration: 0.3,
                    });
                }
            }

            const biome = this.getBiomeModifiers();
            let cd = this.stats.attackCooldown / Math.max(0.5, biome.attackSpeedMult || 1);
            const berserkLv = this.getSkillLevel('berserk');
            if (berserkLv > 0) {
                const missingRatio = 1 - this.hp / this.getMaxHp();
                const maxRed = 0.16 + 0.03 * (berserkLv - 1);
                cd *= 1 - missingRatio * maxRed;
            }
            const wpLv = this.getSkillLevel('wolf_pack');
            if (wpLv > 0 && this.hasWoundedTarget()) {
                cd /= 1 + 0.1 + 0.03 * (wpLv - 1);
            }
            if (this.slowTimer > 0 && this.stoneTimer <= 0) {
                cd *= this.slowAttackMult;
            }
            if (this.hasteTimer > 0) {
                cd *= 1 / (1 + this.hasteBonus);
            }
            if (this.soulStacks > 0) {
                cd *= 1 / (1 + this.soulStacks * 0.01);
            }
            this.attackTimer = Math.max(0.24, cd);
        }

        tryUseSkills(target, distToTarget, world) {
            const defs = ArenaSim.Skills.definitions;
            for (let i = 0; i < this.skills.length; i++) {
                const inst = this.skills[i];
                if (inst.type !== 'active' || inst.remainingCooldown > 0) continue;
                const def = defs[inst.id];
                if (def && def.canUse(this, target, distToTarget, world, inst.level)) {
                    def.execute(this, target, world, inst.level);
                    inst.remainingCooldown = inst.cooldown;
                    const echoLv = this.getSkillLevel('spell_echo');
                    if (echoLv > 0 && !def.noEcho && !this.pendingEcho) {
                        const chance = 0.2 + 0.04 * (echoLv - 1);
                        if (Math.random() < chance) {
                            this.pendingEcho = {
                                skillId: inst.id,
                                level: inst.level,
                                target,
                                needsTarget: Boolean(target),
                                timer: 0.4,
                            };
                        }
                    }
                    break;
                }
            }
        }
    }

    ArenaSim.Character = Character;
})(window);
