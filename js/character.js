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
        winner: 'Победитель',
        dead: 'Выбыл',
    };

    function createPointTarget(x, y) {
        return {
            x,
            y,
            alive: true,
            radius: 6,
            isPointTarget: true,
            isMonster: false,
            hp: 100,
            stats: { maxHp: 100 },
            getMaxHp() {
                return 100;
            },
            takeDamage() {
                return 0;
            },
            applySlow() {},
            applyStun() {},
            applyRoot() {},
            applyBleed() {},
            applyBurn() {},
            applyPoison() {},
            applyArmorBreak() {},
            applyHealCut() {},
        };
    }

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
            this.isCustom = Boolean(spec.isCustom);
            this.isPlayer = Boolean(spec.isPlayer);
            this.name = vet
                ? vet.name
                : spec.name
                ? String(spec.name).trim().slice(0, 28)
                : Utils.generateName(id - 1);
            this.archetype = archetype;
            this.subclass =
                (vet && vet.subclassId && ArenaSim.SUBCLASSES && ArenaSim.SUBCLASSES[vet.subclassId]) || null;
            this.classSkillDamageBonus = vet ? vet.classSkillDamageBonus || 0 : 0;
            this.statGrowthAcc = { maxHp: 0, attack: 0, magicPower: 0, defense: 0, magicResist: 0, visionRadius: 0, moveSpeed: 0 };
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
                if (this.stats.magicPower == null) this.stats.magicPower = Math.round(this.stats.attack * (m.magicPower || 1) / Math.max(0.4, m.attack || 1));
                if (this.stats.magicResist == null) this.stats.magicResist = Math.round(this.stats.defense * (m.magicResist || 1) / Math.max(0.4, m.defense || 1));
            } else {
                const baseMaxHp = spec.maxHp != null ? Math.round(spec.maxHp) : Math.round(Utils.rand(220, 280) * m.maxHp);
                const baseAttack = spec.attack != null ? Math.round(spec.attack) : Math.round(Utils.rand(12, 19) * m.attack);
                const baseMagicPower = spec.magicPower != null ? Math.round(spec.magicPower) : Math.round(Utils.rand(12, 19) * (m.magicPower || m.attack || 1));
                const baseDefense = spec.defense != null ? Math.round(spec.defense) : Math.round(Utils.rand(4, 10) * m.defense);
                const baseMagicResist = spec.magicResist != null ? Math.round(spec.magicResist) : Math.round(Utils.rand(4, 10) * (m.magicResist || m.defense || 1));
                const baseSpeed = spec.moveSpeed != null ? Math.round(spec.moveSpeed) : Math.round(Utils.rand(58, 82) * m.moveSpeed);
                const baseVision = spec.visionRadius != null ? Math.round(spec.visionRadius) : Math.round(Utils.rand(config.minVisionRadius, config.maxVisionRadius) * m.visionRadius);
                const baseAttackCd = Number((Utils.rand(1.05, 1.4) * m.attackCooldown).toFixed(2));
                const baseCrit = spec.critChance != null
                    ? Utils.clamp(spec.critChance, 0.01, 0.75)
                    : Utils.clamp(m.critChance + Utils.rand(-0.04, 0.06), 0.04, 0.45);

                this.stats = {
                    maxHp: Utils.clamp(baseMaxHp, 60, 750),
                    attack: Utils.clamp(baseAttack, 4, 120),
                    magicPower: Utils.clamp(baseMagicPower, 4, 130),
                    defense: Utils.clamp(baseDefense, 0, 60),
                    magicResist: Utils.clamp(baseMagicResist, 0, 65),
                    moveSpeed: Utils.clamp(baseSpeed, 25, 160),
                    visionRadius: Utils.clamp(baseVision, 60, 420),
                    attackRange: archetype.attackRange || 26,
                    attackCooldown: baseAttackCd,
                    critChance: baseCrit,
                };
            }

            this.equipment = {
                weapon: null,
                armor: null,
                amulet: null,
                cloak: null,
                ring: null,
                boots: null,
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
                if (this.isPlayer) {
                    const targetCount = Math.min(2, config.maxSkillSlots || 5);
                    let guard = 0;
                    while (this.skills.length < targetCount && guard < 40) {
                        guard += 1;
                        const extra = Skills.rollInitialSkills(1, archetype.id)[0];
                        if (extra && !this.skills.some((s) => s.id === extra.id)) {
                            this.skills.push(extra);
                        }
                    }
                }
            } else {
                const initCount = this.isPlayer ? 2 : Utils.randInt(1, 2);
                this.skills = Skills.rollInitialSkills(initCount, archetype.id);
            }

            this.soulStacks = vet ? vet.soulStacks || 0 : 0;
            this.trophyStacks = vet ? vet.trophyStacks || 0 : 0;
            this.arcaneOverloadCount = 0;
            this.activeCastPowerMult = 1;
            this.activeCastArmorPen = 0;
            this.coldBloodTargetId = null;
            this.coldBloodStacks = 0;
            this.runeDamageAcc = 0;
            this.dreadHealCut = 0;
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
            this.paladinRegenAcc = 0;
            this.combatRegenAcc = 0;
            this.activeCastDamageType = null;
            this.classShieldCd = 0;
            this.soulkeeperCastCount = 0;
            this.soulkeeperHealCd = 0;
            this.isKiting = false;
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

            this.phaseDodgeTimer = 0;
            this.phoenixInvulnTimer = 0;
            this.battleCryTimer = 0;
            this.battleCryAtkBonus = 0;
            this.battleCryAspdBonus = 0;
            this.mirrorCounterTimer = 0;
            this.mirrorCounterRatio = 0;
            this.fragileTimer = 0;
            this.fragileAmp = 0;
            this.etherAmpTimer = 0;
            this.armorStanceTimer = 0;
            this.armorStanceReduction = 0;
            this.armorStanceMult = 1.15;
            this.gargoyleStoneTimer = 0;
            this.scarabShellTimer = 0;
            this.scarabShellRed = 0;
            this.evasionBuffTimer = 0;
            this.evasionBuffBonus = 0;
            this.momentumTimer = 0;
            this.momentumBonus = 0;
            this.weaknessHealCutTimer = 0;
            this.weaknessHealCut = 0;
            this.bloodOathTimer = 0;
            this.bloodOathTarget = null;
            this.bloodOathShare = 0.35;
            this.starStormTimer = 0;
            this.starStormTick = 0;
            this.starStormMult = 0.65;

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
            this.trail = [];
            this.trailSampleTimer = 0;

            this.kills = 0;
            this.monsterKills = 0;
            this.itemsLooted = 0;
            this.damageDealt = 0;
            this.damageBySource = {};
            this.damageByType = { physical: 0, magic: 0, true: 0 };
            this.damageTaken = 0;
            this.healingDone = 0;
            this.survivalTime = 0;
            this.placement = null;
            this.history = [];
        }

        createFinalsSnapshot(qualifierNum, qualifierPlace) {
            const equipCopy = { weapon: null, armor: null, amulet: null, cloak: null, ring: null, boots: null };
            const slotKeys = ArenaSim.Items.slotIds;
            for (let i = 0; i < slotKeys.length; i++) {
                const sk = slotKeys[i];
                if (this.equipment[sk]) {
                    equipCopy[sk] = Object.assign({}, this.equipment[sk], {
                        bonuses: Object.assign({}, this.equipment[sk].bonuses),
                        baseKeys: Array.isArray(this.equipment[sk].baseKeys) ? this.equipment[sk].baseKeys.slice() : undefined,
                        affixKeys: Array.isArray(this.equipment[sk].affixKeys) ? this.equipment[sk].affixKeys.slice() : undefined,
                    });
                }
            }
            const skillsCopy = this.skills.map((s) => Object.assign({}, s, { remainingCooldown: 0 }));
            return {
                name: this.name,
                archetypeId: this.archetype.id,
                subclassId: this.subclass ? this.subclass.id : null,
                classSkillDamageBonus: this.classSkillDamageBonus || 0,
                color: this.color,
                radius: this.radius,
                stats: Object.assign({}, this.stats),
                level: this.level,
                xp: this.xp,
                xpToNext: this.xpToNext,
                soulStacks: this.soulStacks || 0,
                trophyStacks: this.trophyStacks || 0,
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

        recordDamage(sourceLabel, amount, isMonsterTarget, damageType) {
            if (!amount || amount <= 0) return;
            const label = !sourceLabel || sourceLabel === 'Атака' ? 'Обычная атака' : sourceLabel;
            const bySkills = ArenaSim.Skills && ArenaSim.Skills.getDamageTypeBySourceName
                ? ArenaSim.Skills.getDamageTypeBySourceName(label)
                : null;
            const dType = damageType || bySkills || (label === 'Обычная атака' ? this.getBasicAttackDamageType() : 'physical');
            this.damageDealt += amount;
            if (!this.damageByType) this.damageByType = { physical: 0, magic: 0, true: 0 };
            this.damageByType[dType] = (this.damageByType[dType] || 0) + amount;
            let entry = this.damageBySource[label];
            if (!entry) {
                entry = { total: 0, pvp: 0, pve: 0, hits: 0, damageType: dType };
                this.damageBySource[label] = entry;
            }
            entry.total += amount;
            if (isMonsterTarget) entry.pve += amount;
            else entry.pvp += amount;
            entry.hits += 1;
        }

        getBasicAttackDamageType() {
            return (this.archetype && this.archetype.basicDamageType) || 'physical';
        }

        getStateLabel() {
            return STATE_LABELS[this.state] || this.state;
        }

        getArchetypeId() {
            return this.archetype ? this.archetype.id : 'balanced';
        }

        getSubclassId() {
            return this.subclass ? this.subclass.id : null;
        }

        getDisplayClassName() {
            return this.subclass ? this.subclass.name : this.archetype.name;
        }

        getAttackRange() {
            const base = this.stats.attackRange || (this.archetype && this.archetype.attackRange) || 26;
            return base + (this.getSubclassId() === 'sniper' ? 18 : 0);
        }

        isRangedClass() {
            return Boolean(this.archetype && this.archetype.attackStyle === 'ranged');
        }

        getTotalSkillDamageBonus(sourceLabel, damageType) {
            const eq = this.getEquipmentBonuses();
            const dType = damageType || (sourceLabel && ArenaSim.Skills && ArenaSim.Skills.getDamageTypeBySourceName(sourceLabel)) || null;
            let bonus = (eq.skillDamage || 0) + (this.classSkillDamageBonus || 0);
            if (dType === 'physical') bonus += eq.physSkillDamage || 0;
            else if (dType === 'magic') bonus += eq.magicSkillDamage || 0;
            const archId = this.getArchetypeId();
            const subId = this.getSubclassId();
            if (archId === 'mystic') bonus += 0.13;
            if (subId === 'archmage') bonus += 0.14;
            const amLv = this.getSkillLevel('arcane_might');
            if (amLv > 0) {
                bonus += dType === 'magic' ? 0.16 + 0.05 * (amLv - 1) : 0.08 + 0.025 * (amLv - 1);
            }
            if (this.soulStacks > 0) bonus += this.soulStacks * 0.015;
            if (this.etherAmpTimer > 0) bonus += 0.2;
            if (sourceLabel && (archId === 'beastmaster' || subId === 'pack_leader')) {
                const defs = ArenaSim.Skills.definitions;
                const mIds = ArenaSim.Skills.monsterIds;
                for (let i = 0; i < mIds.length; i++) {
                    const d = defs[mIds[i]];
                    if (d && d.name === sourceLabel) {
                        if (archId === 'beastmaster') bonus += 0.16;
                        if (subId === 'pack_leader') bonus += 0.24;
                        break;
                    }
                }
            }
            return bonus;
        }

        getTotalCdr() {
            const eq = this.getEquipmentBonuses();
            let cdr = eq.cdr || 0;
            if (this.getArchetypeId() === 'mystic') cdr += 0.1;
            if (this.getSubclassId() === 'archmage') cdr += 0.1;
            const amLv = this.getSkillLevel('arcane_might');
            if (amLv > 0) cdr += 0.07 + 0.02 * (amLv - 1);
            if (this.hasSkill('spell_echo')) cdr += 0.08;
            return Math.min(0.45, cdr);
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
            const isWanderer = this.getArchetypeId() === 'balanced';
            if (tmLv <= 0 && !isWanderer) {
                return b;
            }
            const amp = tmLv > 0 ? 1 + 0.25 + 0.1 * (tmLv - 1) : 1;
            const negScale = tmLv > 0 ? 0 : 0.5;
            const fixMod = (val) => {
                if (val < 1) return 1 - (1 - val) * negScale;
                return 1 + (val - 1) * amp;
            };
            const atk = b.attackMult != null ? b.attackMult : 1;
            const aspd = b.attackSpeedMult != null ? b.attackSpeedMult : 1;
            const sh = b.shieldMult != null ? b.shieldMult : 1;
            const dotDur = b.dotDurationMult != null ? b.dotDurationMult : 1;
            return {
                speedMult: fixMod(b.speedMult),
                visionMult: fixMod(b.visionMult),
                defenseMult: fixMod(b.defenseMult),
                attackMult: fixMod(atk),
                attackSpeedMult: fixMod(aspd),
                healMult: fixMod(b.healMult),
                shieldMult: fixMod(sh),
                critBonus: (b.critBonus || 0) * amp,
                cooldownRate: fixMod(b.cooldownRate),
                zoneDamageMult: 1 - Math.min(0.55, (1 - (b.zoneDamageMult || 1)) * amp),
                poisonDamageMult: 1 - Math.min(0.55, (1 - (b.poisonDamageMult || 1)) * amp),
                dotDurationMult: 1 - Math.min(0.55, (1 - dotDur) * amp),
            };
        }

        getCcDurationMult() {
            const lv = this.getSkillLevel('unstoppable');
            const skillMult = lv > 0 ? 1 - (0.28 + 0.07 * (lv - 1)) : 1;
            const eq = this.getEquipmentBonuses();
            const juggMult = this.getSubclassId() === 'juggernaut' ? 0.72 : 1;
            return Math.max(0.25, skillMult * (1 - (eq.ccResist || 0)) * juggMult);
        }

        getDotDurationMult() {
            const lv = this.getSkillLevel('unstoppable');
            return lv > 0 ? 1 - (0.28 + 0.07 * (lv - 1)) : 1;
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
                magicPower: 0,
                maxHp: 0,
                defense: 0,
                magicResist: 0,
                critChance: 0,
                visionRadius: 0,
                moveSpeed: 0,
                zoneResist: 0,
                skillDamage: 0,
                physSkillDamage: 0,
                magicSkillDamage: 0,
                armorPen: 0,
                magicPen: 0,
                healShield: 0,
                dotResist: 0,
                cdr: 0,
                lifesteal: 0,
                attackSpeed: 0,
                ccResist: 0,
                evasion: 0,
                combatRegen: 0,
            };
            const slots = ArenaSim.Items.slotIds;
            for (let i = 0; i < slots.length; i++) {
                const item = this.equipment[slots[i]];
                if (!item || !item.bonuses) continue;
                const b = item.bonuses;
                if (b.attack) sum.attack += b.attack;
                if (b.magicPower) sum.magicPower += b.magicPower;
                if (b.maxHp) sum.maxHp += b.maxHp;
                if (b.defense) sum.defense += b.defense;
                if (b.magicResist) sum.magicResist += b.magicResist;
                if (b.critChance) sum.critChance += b.critChance;
                if (b.visionRadius) sum.visionRadius += b.visionRadius;
                if (b.moveSpeed) sum.moveSpeed += b.moveSpeed;
                if (b.zoneResist) sum.zoneResist += b.zoneResist;
                if (b.skillDamage) sum.skillDamage += b.skillDamage;
                if (b.physSkillDamage) sum.physSkillDamage += b.physSkillDamage;
                if (b.magicSkillDamage) sum.magicSkillDamage += b.magicSkillDamage;
                if (b.armorPen) sum.armorPen += b.armorPen;
                if (b.magicPen) sum.magicPen += b.magicPen;
                if (b.healShield) sum.healShield += b.healShield;
                if (b.dotResist) sum.dotResist += b.dotResist;
                if (b.cdr) sum.cdr += b.cdr;
                if (b.lifesteal) sum.lifesteal += b.lifesteal;
                if (b.attackSpeed) sum.attackSpeed += b.attackSpeed;
                if (b.ccResist) sum.ccResist += b.ccResist;
                if (b.evasion) sum.evasion += b.evasion;
                if (b.combatRegen) sum.combatRegen += b.combatRegen;
            }
            const thLv = this.getSkillLevel('treasure_hunter');
            if (thLv > 0) {
                const mult = 1 + 0.1 + 0.04 * (thLv - 1);
                sum.attack = Math.round(sum.attack * mult);
                sum.magicPower = Math.round(sum.magicPower * mult);
                sum.maxHp = Math.round(sum.maxHp * mult);
                sum.defense = Math.round(sum.defense * mult);
                sum.magicResist = Math.round(sum.magicResist * mult);
                sum.visionRadius = Math.round(sum.visionRadius * mult);
                sum.moveSpeed = Math.round(sum.moveSpeed * mult);
                sum.critChance = Number((sum.critChance * mult).toFixed(3));
                sum.zoneResist = Number(Math.min(0.55, sum.zoneResist * mult).toFixed(3));
                sum.skillDamage = Number((sum.skillDamage * mult).toFixed(3));
                sum.physSkillDamage = Number((sum.physSkillDamage * mult).toFixed(3));
                sum.magicSkillDamage = Number((sum.magicSkillDamage * mult).toFixed(3));
                sum.armorPen = Number(Math.min(0.45, sum.armorPen * mult).toFixed(3));
                sum.magicPen = Number(Math.min(0.45, sum.magicPen * mult).toFixed(3));
                sum.healShield = Number((sum.healShield * mult).toFixed(3));
                sum.dotResist = Number(Math.min(0.6, sum.dotResist * mult).toFixed(3));
                sum.cdr = Number(Math.min(0.4, sum.cdr * mult).toFixed(3));
                sum.lifesteal = Number(Math.min(0.25, sum.lifesteal * mult).toFixed(3));
                sum.attackSpeed = Number((sum.attackSpeed * mult).toFixed(3));
                sum.ccResist = Number(Math.min(0.6, sum.ccResist * mult).toFixed(3));
                sum.evasion = Number(Math.min(0.25, sum.evasion * mult).toFixed(3));
                sum.combatRegen = Number((sum.combatRegen * mult).toFixed(1));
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
            const entMult = entLv > 0 ? 1 + 0.12 + 0.03 * (entLv - 1) : 1;
            const iwLv = this.getSkillLevel('iron_will');
            const iwMult = iwLv > 0 ? 1 + 0.1 + 0.03 * (iwLv - 1) : 1;
            const subId = this.getSubclassId();
            const subMult = subId === 'monster_tamer' ? 1.1 : subId === 'juggernaut' ? 1.08 : 1;
            return Math.round((this.stats.maxHp + eq.maxHp + this.soulStacks * 6) * entMult * iwMult * subMult);
        }

        getEffectiveAttack() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const trophyAtk = this.hasSkill('trophy_temper') ? this.trophyStacks * 1.4 : 0;
            const base = this.stats.attack + eq.attack + this.soulStacks * 0.8 + trophyAtk;
            const cryMult = this.battleCryTimer > 0 ? 1 + this.battleCryAtkBonus : 1;
            const weakMult = this.weakenTimer > 0 ? Math.max(0.25, 1 - this.weakenPct) : 1;
            return Math.max(2, Math.round(base * (biome.attackMult || 1) * cryMult * (1 - (this.dreadDebuff || 0)) * weakMult));
        }

        getEffectiveMagicPower() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const trophyMp = this.hasSkill('trophy_temper') ? this.trophyStacks * 1.4 : 0;
            const amLv = this.getSkillLevel('arcane_might');
            const amBonus = amLv > 0 ? 4 + 2 * (amLv - 1) : 0;
            const base = (this.stats.magicPower || 0) + eq.magicPower + this.soulStacks * 1.0 + trophyMp + amBonus;
            const cryMult = this.battleCryTimer > 0 ? 1 + this.battleCryAtkBonus : 1;
            const weakMult = this.weakenTimer > 0 ? Math.max(0.25, 1 - this.weakenPct) : 1;
            return Math.max(2, Math.round(base * (biome.attackMult || 1) * cryMult * (1 - (this.dreadDebuff || 0)) * weakMult));
        }

        grantShield(amount, duration, isFrost) {
            if (!this.alive || amount <= 0) return 0;
            const biome = this.getBiomeModifiers();
            const eq = this.getEquipmentBonuses();
            const subId = this.getSubclassId();
            const iwLv = this.getSkillLevel('iron_will');
            const iwBonus = iwLv > 0 ? 0.16 + 0.05 * (iwLv - 1) : 0;
            const classBonus = (subId === 'paladin' ? 0.15 : 0) + (subId === 'nomad' ? 0.15 : 0);
            const scaled = Math.max(
                1,
                Math.round(amount * (biome.shieldMult || 1) * (1 + (eq.healShield || 0) + classBonus + iwBonus))
            );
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
            this.fragileTimer = 0;
            this.fragileAmp = 0;
            this.weaknessHealCutTimer = 0;
            this.weaknessHealCut = 0;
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
            const cap = 12 + 2 * (lv - 1);
            if (this.soulStacks >= cap) return;
            this.soulStacks += 1;
            this.hp = Math.min(this.getMaxHp(), this.hp + 6);
            world.addEffect({
                type: 'ring',
                x: this.x,
                y: this.y,
                maxRadius: this.radius + 18,
                color: '#6366f1',
                duration: 0.35,
            });
        }

        addTrophyStack() {
            const lv = this.getSkillLevel('trophy_temper');
            if (lv <= 0) return;
            const cap = 6 + (lv - 1);
            if (this.trophyStacks < cap) {
                this.trophyStacks += 1;
            }
        }

        getEffectiveCritChance() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const lynxLv = this.getSkillLevel('lynx_claw');
            const lynxCrit = lynxLv > 0 ? 0.05 + 0.01 * (lynxLv - 1) : 0;
            const sniperCrit = this.getSubclassId() === 'sniper' ? 0.08 : 0;
            const cbLv = this.getSkillLevel('cold_blood');
            const cbCrit = cbLv > 0 && this.coldBloodStacks > 0 ? this.coldBloodStacks * (0.02 + 0.005 * (cbLv - 1)) : 0;
            return ArenaSim.Utils.clamp(this.stats.critChance + eq.critChance + (biome.critBonus || 0) + lynxCrit + sniperCrit + cbCrit, 0.01, 0.85);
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
            const trophyDef = this.hasSkill('trophy_temper') ? this.trophyStacks * 1.0 : 0;
            let def = this.stats.defense + eq.defense + (thornsLv > 0 ? 3 + (thornsLv - 1) : 0) + trophyDef;
            def *= biome.defenseMult || 1;
            if (this.gargoyleStoneTimer > 0) def *= 1.35;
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

        getEffectiveMagicResist() {
            const eq = this.getEquipmentBonuses();
            const biome = this.getBiomeModifiers();
            const iwLv = this.getSkillLevel('iron_will');
            const iwMr = iwLv > 0 ? 2 + (iwLv - 1) : 0;
            const trollLv = this.getSkillLevel('troll_hide');
            const trollMr = trollLv > 0 ? 1 + (trollLv - 1) : 0;
            const trophyMr = this.hasSkill('trophy_temper') ? this.trophyStacks * 1.0 : 0;
            let mr = (this.stats.magicResist || 0) + eq.magicResist + iwMr + trollMr + trophyMr;
            mr *= biome.defenseMult || 1;
            if (this.gargoyleStoneTimer > 0) mr *= 1.35;
            const stormLv = this.getSkillLevel('storm_resilience');
            if (this.inStormEdge && stormLv > 0) {
                mr *= 1 + 0.18 + 0.05 * (stormLv - 1);
            }
            mr *= 1 - (this.dreadDebuff || 0);
            if (this.armorBreakTimer > 0) {
                mr *= Math.max(0, 1 - this.armorBreakPct * 0.75);
            }
            return Math.max(0, Math.round(mr));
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
            const unstBonus = unstLv > 0 ? 8 + 4 * (unstLv - 1) : 0;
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
            if (this.momentumTimer > 0) speed *= 1 + this.momentumBonus;
            const subId = this.getSubclassId();
            if (subId === 'raider') speed *= 1.1;
            if (subId === 'pack_leader' && this.timeSinceCombat < 4) speed *= 1.1;
            const isOutOfCombat =
                this.timeSinceCombat >= 4 &&
                this.slowTimer <= 0 &&
                !this.isKiting &&
                (this.isPlayer || (this.state !== 'fighting' && this.state !== 'hunting'));
            if (isOutOfCombat) speed *= 1.28;
            if (this.isKiting) speed *= 0.82;
            return Math.max(18, speed);
        }

        getPowerRating() {
            const maxHp = this.getMaxHp();
            const hpRatio = this.hp / Math.max(1, maxHp);
            const eq = this.getEquipmentBonuses();
            return (
                this.level * 14 +
                this.getEffectiveAttack() * 2.2 +
                this.getEffectiveDefense() * 2.5 +
                this.getEquippedCount() * 6 +
                Math.round((eq.skillDamage || 0) * 50 + (eq.cdr || 0) * 45) +
                this.skills.length * 10 +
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

        equipIfBetter(item, world, sourceLabel, options) {
            if (!item || !this.alive) return false;
            const opts = options || {};
            if (this.isPlayer && !opts.forceEquip) {
                world.enqueuePlayerPrompt({
                    type: 'gear',
                    item,
                    sourceLabel: sourceLabel || 'добыча',
                });
                return false;
            }
            const current = this.equipment[item.slot];
            if (!opts.forceEquip && current) {
                const curScore = ArenaSim.Items.evaluateItemForCharacter(current, this);
                const newScore = ArenaSim.Items.evaluateItemForCharacter(item, this);
                if (curScore >= newScore) return false;
            }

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
            const auraMult = this.hasSkill('dread_aura') ? 0.45 : 1;
            const tankMult = this.getArchetypeId() === 'tank' ? 0.7 : 1;
            return extra * perExtra * auraMult * tankMult;
        }

        chooseAwakeningSubclass() {
            const subs = this.archetype && this.archetype.subclasses;
            if (!subs || subs.length < 2) return null;
            const archId = this.getArchetypeId();
            let pickA = false;
            if (archId === 'tank') {
                const sustainSkills = this.skills.filter(
                    (s) => s.id === 'heal' || s.id === 'camp_totem' || s.id === 'ent_roots' || s.id === 'second_wind' || s.id === 'iron_will' || s.id === 'survival_instinct'
                ).length;
                pickA = sustainSkills >= 1;
            } else if (archId === 'assassin') {
                const dotSkills = this.skills.filter(
                    (s) => s.id === 'poison_blade' || s.id === 'bleed_slash' || s.id === 'vampirism' || s.id === 'spider_cocoon' || s.id === 'manticore_spines' || s.id === 'spore_cloud' || s.id === 'ifrit_fury'
                ).length;
                pickA = dotSkills < 1;
            } else if (archId === 'scout') {
                const critOrRange = this.getEffectiveCritChance() >= 0.17 || this.hasSkill('eagle_eye') || this.hasSkill('bolt');
                pickA = critOrRange && !this.hasSkill('treasure_hunter') && this.kills >= this.monsterKills * 0.5;
            } else if (archId === 'mystic') {
                const activeDmgSkills = this.skills.filter(
                    (s) => s.type === 'active' && s.id !== 'shield' && s.id !== 'heal' && s.id !== 'camp_totem' && s.id !== 'smoke_screen' && s.id !== 'aegis_dome'
                ).length;
                const basicEntry = this.damageBySource && this.damageBySource['Обычная атака'];
                const basicDmg = basicEntry ? basicEntry.total : 0;
                const skillShare = this.damageDealt > 0 ? 1 - basicDmg / this.damageDealt : 0;
                pickA = activeDmgSkills >= 2 && skillShare >= 0.24;
            } else if (archId === 'balanced') {
                pickA = this.kills > this.monsterKills * 0.65;
            } else if (archId === 'beastmaster') {
                const beastSkills = this.skills.filter((s) => s.monsterOnly).length;
                pickA = beastSkills >= 2 || (beastSkills >= 1 && this.kills >= 2 && this.kills * 2 >= this.monsterKills);
            }
            const chosenId = pickA ? subs[0] : subs[1];
            return ArenaSim.SUBCLASSES[chosenId] || null;
        }

        awakenSubclass(world, timeText) {
            if (this.subclass) return;
            if (this.isPlayer) {
                const subs = this.archetype && this.archetype.subclasses;
                if (!subs || subs.length === 0) return;
                const options = subs.map((id) => ArenaSim.SUBCLASSES[id]).filter(Boolean);
                if (options.length > 0) {
                    world.enqueuePlayerPrompt({
                        type: 'subclass',
                        options,
                    });
                }
                return;
            }
            const sub = this.chooseAwakeningSubclass();
            if (!sub) return;
            this.applyChosenSubclass(sub.id, world, timeText);
        }

        applyChosenSubclass(subclassId, world, timeText) {
            if (this.subclass) return;
            const sub = ArenaSim.SUBCLASSES[subclassId];
            if (!sub) return;
            const tText = timeText || ArenaSim.Utils.formatTime(world.elapsedTime);
            const prevMaxHp = this.getMaxHp();
            this.subclass = sub;
            const newMaxHp = this.getMaxHp();
            if (newMaxHp > prevMaxHp) {
                this.hp = Math.min(newMaxHp, this.hp + (newMaxHp - prevMaxHp));
            }
            world.addEffect({
                type: 'ring',
                x: this.x,
                y: this.y,
                maxRadius: this.radius + 38,
                color: sub.color,
                duration: 0.65,
            });
            world.addEffect({
                type: 'floatText',
                x: this.x,
                y: this.y - 20,
                text: `★ ${sub.name}!`,
                color: sub.color,
                duration: 1.2,
            });
            this.addHistory(tText, `Пробудил специализацию «${sub.name}» (${sub.desc})`, 'win');
            world.logEvent(`${this.name} пробудил специализацию «${sub.name}»!`, 'skill', [this.id]);
        }

        grantXp(amount, world, reason) {
            if (!this.alive || amount <= 0) return;
            if (this.level >= this.maxLevel) {
                this.xp = this.xpToNext;
                return;
            }
            const xpBonus = this.getArchetypeId() === 'balanced' ? 1.18 : 1;
            this.xp += Math.round(amount * xpBonus);
            const timeText = ArenaSim.Utils.formatTime(world.elapsedTime);
            const g = (this.archetype && this.archetype.growth) || { maxHp: 5, attack: 1, defense: 0.5 };
            const awakenLv = (world.config && world.config.awakeningLevel) || 4;
            while (this.level < this.maxLevel && this.xp >= this.xpToNext) {
                this.xp -= this.xpToNext;
                this.level += 1;
                this.xpToNext = this.getXpNeededForLevel(this.level);

                this.statGrowthAcc.maxHp += g.maxHp || 5;
                this.statGrowthAcc.attack += g.attack || 0.85;
                this.statGrowthAcc.magicPower += (g.magicPower || 0.65) + (this.getSubclassId() === 'paladin' ? 0.45 : 0);
                this.statGrowthAcc.defense += g.defense || 0.5;
                this.statGrowthAcc.magicResist += g.magicResist || 0.5;
                this.statGrowthAcc.visionRadius += g.visionRadius || 0;
                this.statGrowthAcc.moveSpeed += g.moveSpeed || 0;

                const hpGain = Math.floor(this.statGrowthAcc.maxHp);
                const atkGain = Math.floor(this.statGrowthAcc.attack);
                const mpGain = Math.floor(this.statGrowthAcc.magicPower);
                const defGain = Math.floor(this.statGrowthAcc.defense);
                const mrGain = Math.floor(this.statGrowthAcc.magicResist);
                const visGain = Math.floor(this.statGrowthAcc.visionRadius);
                const spdGain = Math.floor(this.statGrowthAcc.moveSpeed);
                this.statGrowthAcc.maxHp -= hpGain;
                this.statGrowthAcc.attack -= atkGain;
                this.statGrowthAcc.magicPower -= mpGain;
                this.statGrowthAcc.defense -= defGain;
                this.statGrowthAcc.magicResist -= mrGain;
                this.statGrowthAcc.visionRadius -= visGain;
                this.statGrowthAcc.moveSpeed -= spdGain;

                this.stats.maxHp += hpGain;
                this.stats.attack += atkGain;
                this.stats.magicPower = (this.stats.magicPower || 0) + mpGain;
                this.stats.defense += defGain;
                this.stats.magicResist = (this.stats.magicResist || 0) + mrGain;
                if (visGain > 0) this.stats.visionRadius = Math.min(420, this.stats.visionRadius + visGain);
                if (spdGain > 0) this.stats.moveSpeed = Math.min(160, this.stats.moveSpeed + spdGain);
                if (g.critChance) this.stats.critChance = Math.min(0.6, this.stats.critChance + g.critChance);
                if (g.skillDamage) this.classSkillDamageBonus = Number(((this.classSkillDamageBonus || 0) + g.skillDamage).toFixed(3));

                this.radius = Math.min(15, this.radius + 0.3);
                const healed = this.heal(Math.round(this.getMaxHp() * 0.1));
                const src = reason ? ` (${reason})` : '';
                const maxTag = this.level >= this.maxLevel ? ' [MAX]' : '';
                const parts = [];
                if (hpGain > 0) parts.push(`+${hpGain} HP`);
                if (atkGain > 0) parts.push(`+${atkGain} Ф.ат`);
                if (mpGain > 0) parts.push(`+${mpGain} М.сил`);
                if (defGain > 0) parts.push(`+${defGain} Бр`);
                if (mrGain > 0) parts.push(`+${mrGain} М.сопр`);
                if (g.skillDamage) parts.push(`+${Math.round(g.skillDamage * 100)}% Нав.`);
                this.addHistory(
                    timeText,
                    `Повысил уровень до Ур.${this.level}${maxTag}${src} (${parts.join(', ')}, хил +${healed})`,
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

                if (this.level >= awakenLv && !this.subclass) {
                    this.awakenSubclass(world, timeText);
                }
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
            const nomadResist = this.getSubclassId() === 'nomad' ? 0.25 : 0;
            const totalResist = Math.min(0.76, skillResist + (eq.zoneResist || 0) + nomadResist);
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
            const archId = this.getArchetypeId();
            const subId = this.getSubclassId();
            const classMonDmg = (archId === 'beastmaster' ? 0.18 : 0) + (subId === 'monster_tamer' ? 0.25 : 0);
            const classMonDef = (archId === 'beastmaster' ? 0.14 : 0) + (subId === 'monster_tamer' ? 0.12 : 0);
            const slayerDmgMult = (slayerLv > 0 ? 1 + 0.22 + 0.06 * (slayerLv - 1) : 1) * (1 + classMonDmg);
            const slayerDefMult = (slayerLv > 0 ? 1 - (0.15 + 0.04 * (slayerLv - 1)) : 1) * (1 - classMonDef);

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

            const eq = this.getEquipmentBonuses();
            const isMagicBasic = this.getBasicAttackDamageType() === 'magic';
            const myOffense = isMagicBasic ? this.getEffectiveMagicPower() : Math.max(this.getEffectiveAttack(), this.getEffectiveMagicPower() * 0.72);
            const myRawAtk = myOffense * slayerDmgMult;
            const myCritMult = 1 + this.getEffectiveCritChance() * 0.5;
            const mySkillMult = 1 + Math.min(3, activeOffenseCount) * (0.16 + (eq.skillDamage || 0) * 0.3);
            const monBaseDef = isMagicBasic ? (monster.stats.magicResist != null ? monster.stats.magicResist : monster.stats.defense) : monster.stats.defense;
            const myPen = isMagicBasic ? (eq.magicPen || 0) : (eq.armorPen || 0);
            const monEffDef = monBaseDef * (1 - myPen);
            const monMit = 100 / (100 + monEffDef * 3.2);
            const myAtkCd = Math.max(0.32, this.stats.attackCooldown / (1 + (eq.attackSpeed || 0)));
            let myDps = (myRawAtk * 0.85 * myCritMult * mySkillMult * monMit) / myAtkCd;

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
            const monDmgType = monster.def.damageType || 'physical';
            const myDef = (monDmgType === 'magic' ? this.getEffectiveMagicResist() : this.getEffectiveDefense()) * (1 - monPen);
            const myMit = 100 / (100 + myDef * 3.2);
            let monDps =
                (monster.stats.attack * (1 + monster.stats.critChance * 0.5) * myMit * slayerDefMult) /
                Math.max(0.5, monster.stats.attackCooldown);

            if (monster.def.trait === 'poison') monDps += 3.2;
            if (monster.def.trait === 'light_poison') monDps += 1.8;
            if (monster.def.trait === 'spores') monDps += 2.2;
            if (monster.def.trait === 'ember_bolt') monDps += 2.4;
            if (monster.def.trait === 'bleed' || monster.def.trait === 'burn') monDps += 3.0;
            if (monster.def.trait === 'splash' || monster.def.trait === 'steel_gale') monDps += 2.1;
            if (monster.def.trait === 'sand_quake' || monster.def.trait === 'boulder_throw') monDps += 2.3;
            if (monster.def.trait === 'ice_shield' || monster.def.trait === 'tidal_wave' || monster.def.trait === 'magma_pool') monDps += 2.2;
            if (monster.def.trait === 'soul_drain') monDps += 2.4;
            if (monster.def.trait === 'thorns' || monster.def.trait === 'parry') monDps += 2.0;
            if (monster.def.trait === 'blind' || monster.def.trait === 'phase_shift') monDps *= 1.14;

            const expectedDamage = monDps * ttk;
            const maxHp = this.getMaxHp();
            const vampLv = this.getSkillLevel('vampirism');
            const totalVamp = (vampLv > 0 ? 0.15 + 0.02 * (vampLv - 1) : 0) + (eq.lifesteal || 0);
            const vampPool = monster.hp * totalVamp;
            const sustainPool = hasSustainSkill ? maxHp * 0.16 * (1 + (eq.healShield || 0)) : 0;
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
            if (this.hasSkill('unbreakable_will')) {
                this.applySlow(0.8, 0.85, 1.05);
                return;
            }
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
            const d = duration * this.getDotDurationMult() * (biome.dotDurationMult || 1);
            const skillLabel = label || 'Ядовитый клинок';
            const skillAmp = source && source.getTotalSkillDamageBonus ? 1 + source.getTotalSkillDamageBonus(skillLabel) : 1;
            const reaperAmp = source && source.getSubclassId && source.getSubclassId() === 'reaper' ? 1.22 : 1;
            this.poisonTimer = Math.max(this.poisonTimer, d);
            this.poisonDps = Math.max(this.poisonDps, dps * skillAmp * reaperAmp);
            this.poisonHealCut = Math.max(this.poisonHealCut, healCut || 0.35);
            this.poisonSource = source;
            this.poisonLabel = skillLabel;
        }

        applyBleed(source, dps, duration, label) {
            const biome = this.getBiomeModifiers();
            const d = duration * this.getDotDurationMult() * (biome.dotDurationMult || 1);
            const skillLabel = label || 'Кровавый разрез';
            const skillAmp = source && source.getTotalSkillDamageBonus ? 1 + source.getTotalSkillDamageBonus(skillLabel) : 1;
            const reaperAmp = source && source.getSubclassId && source.getSubclassId() === 'reaper' ? 1.22 : 1;
            this.bleedTimer = Math.max(this.bleedTimer, d);
            this.bleedDps = Math.max(this.bleedDps, dps * skillAmp * reaperAmp);
            this.bleedSource = source;
            this.bleedLabel = skillLabel;
        }

        heal(amount) {
            if (!this.alive || amount <= 0) return 0;
            const biome = this.getBiomeModifiers();
            const eq = this.getEquipmentBonuses();
            const subId = this.getSubclassId();
            const iwLv = this.getSkillLevel('iron_will');
            const iwBonus = iwLv > 0 ? 0.12 + 0.04 * (iwLv - 1) : 0;
            const classHealBonus =
                (this.getArchetypeId() === 'balanced' ? 0.12 : 0) +
                (subId === 'paladin' ? 0.15 : 0) +
                (subId === 'nomad' ? 0.15 : 0) +
                iwBonus;
            const poisonCut = this.poisonTimer > 0 ? this.poisonHealCut || 0.35 : 0;
            const weakCut = this.weaknessHealCutTimer > 0 ? this.weaknessHealCut || 0.4 : 0;
            const dreadCut = this.dreadHealCut || 0;
            const totalCut = Math.min(0.75, Math.max(poisonCut, weakCut) + dreadCut * 0.65);
            const effective = Math.max(
                1,
                Math.round(amount * (biome.healMult || 1) * (1 + (eq.healShield || 0) + classHealBonus) * (1 - totalCut))
            );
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
            const archId = this.getArchetypeId();
            const subId = this.getSubclassId();
            const dmgType = opts.damageType || this.activeCastDamageType || this.getBasicAttackDamageType();
            const statBase = dmgType === 'magic' ? this.getEffectiveMagicPower() : this.getEffectiveAttack();
            const skillBoost = !opts.isBasicAttack ? 1.66 * (1 + 0.025 * Math.max(0, (this.level || 1) - 1)) : 1;
            let raw = statBase * mult * skillBoost * ArenaSim.Utils.rand(0.88, 1.14);

            const berserkLv = this.getSkillLevel('berserk');
            if (berserkLv > 0) {
                const missingRatio = 1 - this.hp / maxHp;
                const maxBonus = 0.42 + 0.06 * (berserkLv - 1);
                raw *= 1 + missingRatio * maxBonus;
            }

            if (subId === 'duelist' && this.recentAttackers.length <= 1) {
                raw *= 1.12;
            }
            const dsLv = this.getSkillLevel('duelist_stance');
            if (dsLv > 0 && this.recentAttackers.length <= 1) {
                raw *= 1 + 0.14 + 0.035 * (dsLv - 1);
            }
            if (this.activeCastPowerMult && this.activeCastPowerMult > 1) {
                raw *= this.activeCastPowerMult;
            }

            const target = opts.target;
            if (target && target.alive && !target.isPointTarget) {
                if (this.hasSkill('cold_blood')) {
                    const tid = target.isMonster ? `m${target.id}` : `c${target.id}`;
                    if (this.coldBloodTargetId === tid) {
                        this.coldBloodStacks = Math.min(5, this.coldBloodStacks + 1);
                    } else {
                        this.coldBloodTargetId = tid;
                        this.coldBloodStacks = 1;
                    }
                }
                if (target.isMonster) {
                    const slayerLv = this.getSkillLevel('monster_slayer');
                    if (slayerLv > 0) {
                        raw *= 1 + 0.22 + 0.06 * (slayerLv - 1);
                    }
                    if (archId === 'beastmaster') raw *= 1.18;
                    if (subId === 'monster_tamer') raw *= 1.25;
                }
                const tMax = target.isMonster ? target.stats.maxHp : target.getMaxHp();
                if (archId === 'assassin' && target.hp < tMax * 0.4) {
                    raw *= 1.16;
                }
                const execLv = this.getSkillLevel('executioner');
                if (execLv > 0 && target.hp < tMax * 0.35) {
                    raw *= 1 + 0.18 + 0.05 * (execLv - 1);
                }
                if (subId === 'sniper') {
                    const dist = Math.hypot(target.x - this.x, target.y - this.y);
                    if (dist > 55) {
                        const bonus = Math.min(0.16, ((dist - 55) / 65) * 0.16);
                        raw *= 1 + bonus;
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

            const forceShadowCrit = subId === 'shadow_blade' && this.timeSinceLastAttack >= 3.5;
            const isCrit = opts.forceCrit || forceShadowCrit ? true : Math.random() < critChance;
            if (isCrit) {
                const lynxLv = this.getSkillLevel('lynx_claw');
                const critMult = 1.5 + (lynxLv > 0 ? 0.12 + 0.04 * (lynxLv - 1) : 0);
                raw *= critMult;
            }

            return { amount: Math.max(1, Math.round(raw)), isCrit };
        }

        dealDamageTo(target, rawDamage, isCrit, world, sourceLabel, options) {
            if (!this.alive || !target || !target.alive || target.isPointTarget) return 0;

            const opts = options || {};
            const eq = this.getEquipmentBonuses();
            const dmgType = opts.damageType ||
                this.activeCastDamageType ||
                (sourceLabel && ArenaSim.Skills && ArenaSim.Skills.getDamageTypeBySourceName(sourceLabel)) ||
                (opts.isBasicAttack ? this.getBasicAttackDamageType() : 'physical');
            const skillMult = !opts.isBasicAttack ? 1 + this.getTotalSkillDamageBonus(sourceLabel, dmgType) : 1;
            let scaledRaw = rawDamage * skillMult;
            const cbLv = this.getSkillLevel('cold_blood');
            const cbPen = cbLv > 0 && this.coldBloodStacks > 0 ? this.coldBloodStacks * (0.04 + 0.008 * (cbLv - 1)) : 0;
            let mitigation = 1;
            if (dmgType === 'magic') {
                const magicPen = Math.min(1, (opts.magicPen || opts.armorPen || 0) + (eq.magicPen || 0) + (this.activeCastArmorPen || 0) + cbPen);
                const targetMr = target.getEffectiveMagicResist ? target.getEffectiveMagicResist() : target.getEffectiveDefense();
                const effMr = targetMr * (1 - magicPen);
                mitigation = 100 / (100 + effMr * 3.2);
            } else if (dmgType !== 'true') {
                const armorPen = Math.min(1, (opts.armorPen || 0) + (eq.armorPen || 0) + (this.activeCastArmorPen || 0) + cbPen);
                const effDef = target.getEffectiveDefense() * (1 - armorPen);
                mitigation = 100 / (100 + effDef * 3.2);
            }
            let giantBonus = 0;
            const gsLv = this.getSkillLevel('giant_slayer');
            if (gsLv > 0) {
                const tMax = target.isMonster ? target.stats.maxHp : target.getMaxHp();
                const diffHp = tMax - this.getMaxHp();
                if (diffHp > 0) {
                    giantBonus = Math.round(diffHp * (0.03 + 0.01 * (gsLv - 1)));
                }
            }
            const finalDamage = Math.max(2, Math.round(scaledRaw * mitigation) + giantBonus);

            this.timeSinceLastAttack = 0;
            this.timeSinceCombat = 0;

            const applied = target.takeDamage(finalDamage, this, world, sourceLabel, Object.assign({}, opts, { damageType: dmgType }));
            this.recordDamage(sourceLabel, applied, Boolean(target.isMonster), dmgType);

            const vampLv = this.getSkillLevel('vampirism');
            const reaperVamp = this.getSubclassId() === 'reaper' ? 0.06 : 0;
            const oathVamp = this.bloodOathTimer > 0 ? 0.3 : 0;
            const vampRatio = (vampLv > 0 ? 0.18 + 0.025 * (vampLv - 1) : 0) + (eq.lifesteal || 0) + reaperVamp + oathVamp;
            if (applied > 0 && vampRatio > 0) {
                this.heal(Math.max(1, Math.round(applied * vampRatio)));
            }

            const msLv = this.getSkillLevel('momentum_steal');
            if (opts.isBasicAttack && applied > 0 && target.alive && msLv > 0) {
                const steal = 0.08 + 0.02 * (msLv - 1);
                this.momentumTimer = 2.0;
                this.momentumBonus = steal;
                if (target.applySlow) target.applySlow(2.0, 1 - steal, 1 + steal);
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

            const hitLineColor = isCrit
                ? dmgType === 'magic'
                    ? '#a855f7'
                    : '#ef4444'
                : dmgType === 'magic'
                ? '#38bdf8'
                : '#334155';
            world.addEffect({
                type: 'slash',
                x1: this.x,
                y1: this.y,
                x2: target.x,
                y2: target.y,
                color: hitLineColor,
                width: isCrit ? 2.6 : 1.4,
                duration: 0.16,
            });

            if (applied > 0 && (isCrit || (!opts.isBasicAttack && applied >= 26))) {
                world.addEffect({
                    type: 'floatText',
                    x: target.x,
                    y: target.y - 10,
                    text: isCrit ? `-${applied}!` : `-${applied}`,
                    color: dmgType === 'magic' ? '#a78bfa' : isCrit ? '#dc2626' : '#f59e0b',
                    duration: 0.65,
                });
            }

            return applied;
        }

        takeDamage(amount, attacker, world, sourceLabel, options) {
            if (!this.alive || amount <= 0 || this.burrowTimer > 0) return 0;

            this.timeSinceCombat = 0;
            const opts = options || {};
            if (this.phoenixInvulnTimer > 0 && sourceLabel !== 'Опасная зона') {
                return 0;
            }
            if (this.phaseDodgeTimer > 0 && sourceLabel !== 'Опасная зона' && !opts.isReflect) {
                world.addEffect({ type: 'floatText', x: this.x, y: this.y - 12, text: 'Фаза!', color: '#a855f7', duration: 0.55 });
                return 0;
            }
            const subId = this.getSubclassId();
            const archId = this.getArchetypeId();
            const eqDodge = this.getEquipmentBonuses().evasion || 0;
            const evasionLv = this.getSkillLevel('evasion');
            const classDodge = (subId === 'raider' ? 0.12 : 0) + (subId === 'nomad' ? 0.1 : 0);
            const buffDodge = this.evasionBuffTimer > 0 ? this.evasionBuffBonus : 0;
            const totalDodge = Math.min(0.55, (evasionLv > 0 ? 0.12 + 0.035 * (evasionLv - 1) : 0) + classDodge + buffDodge + eqDodge);
            if (opts.isBasicAttack && totalDodge > 0 && Math.random() < totalDodge) {
                if (evasionLv > 0) {
                    this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.2);
                    this.speedBoostMult = Math.max(this.speedBoostMult, 1.18);
                }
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
            if (this.fragileTimer > 0) {
                adjusted *= 1 + this.fragileAmp;
            }
            const domeRed = world.getActiveDomeReduction(this);
            if (domeRed > 0) {
                adjusted *= 1 - domeRed;
            }
            if (this.stoneTimer > 0) {
                adjusted *= 1 - this.stoneReduction;
            }
            if (this.armorStanceTimer > 0) {
                adjusted *= 1 - this.armorStanceReduction;
            }
            if (this.scarabShellTimer > 0) {
                adjusted *= 1 - this.scarabShellRed;
            }
            if (this.mirrorCounterTimer > 0) {
                adjusted *= 0.6;
            }
            const dsLv = this.getSkillLevel('duelist_stance');
            if (dsLv > 0 && this.recentAttackers.length <= 1 && sourceLabel !== 'Опасная зона') {
                adjusted *= 1 - (0.12 + 0.025 * (dsLv - 1));
            }
            const entLv = this.getSkillLevel('ent_roots');
            if (entLv > 0 && this.hp < this.getMaxHp() * 0.45 && sourceLabel !== 'Опасная зона') {
                adjusted *= 0.85;
            }
            if (opts.fromMonster) {
                const slayerLv = this.getSkillLevel('monster_slayer');
                if (slayerLv > 0) {
                    adjusted *= 1 - (0.15 + 0.04 * (slayerLv - 1));
                }
                if (archId === 'beastmaster') adjusted *= 0.86;
                if (subId === 'monster_tamer') adjusted *= 0.88;
            } else if (subId === 'monster_tamer' && !opts.isMelee && !opts.isBasicAttack && !opts.isReflect && sourceLabel !== 'Опасная зона') {
                adjusted *= 0.88;
            }
            const trollLv = this.getSkillLevel('troll_hide');
            if (trollLv > 0 && !opts.isReflect && sourceLabel !== 'Опасная зона') {
                const flatCut = Math.min(Math.floor(adjusted * 0.35), 2 + (trollLv - 1));
                adjusted = Math.max(1, adjusted - flatCut);
            }
            const uwLv = this.getSkillLevel('unbreakable_will');
            if (uwLv > 0 && sourceLabel !== 'Опасная зона') {
                const capDmg = this.getMaxHp() * (0.2 - 0.015 * (uwLv - 1));
                if (adjusted > capDmg) adjusted = capDmg;
            }

            if (this.bloodOathTimer > 0 && this.bloodOathTarget && this.bloodOathTarget.alive && !opts.isReflect && sourceLabel !== 'Опасная зона') {
                const redirected = Math.max(1, Math.round(adjusted * this.bloodOathShare));
                adjusted = Math.max(1, adjusted - redirected);
                this.bloodOathTarget.takeDamage(redirected, this, world, 'Клятва крови', { isReflect: true });
                this.recordDamage('Клятва крови', redirected, Boolean(this.bloodOathTarget.isMonster));
            }

            const shieldMult = opts.shieldMultiplier || 1;
            const preShieldDamage = Math.max(1, Math.round(adjusted));

            let remaining = preShieldDamage;
            let frostShieldBroken = false;
            if (this.shield > 0) {
                const effectiveShieldHit = remaining * shieldMult;
                if (effectiveShieldHit <= this.shield && !opts.shatterShield) {
                    this.shield -= effectiveShieldHit;
                    remaining = 0;
                } else {
                    const brokenShield = this.shield;
                    const consumedRaw = this.shield / shieldMult;
                    this.shield = 0;
                    if (this.hasFrostShield) {
                        this.hasFrostShield = false;
                        frostShieldBroken = true;
                    }
                    remaining = Math.max(0, remaining - consumedRaw);
                    if (opts.shatterShield && brokenShield > 0) {
                        remaining += Math.round(brokenShield * 0.45);
                    }
                }
            }

            if (frostShieldBroken) {
                const twLv = this.getSkillLevel('titan_winter');
                if (twLv > 0) {
                    const blastMult = 1.15 + 0.1 * (twLv - 1);
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: 105,
                        color: '#38bdf8',
                        duration: 0.4,
                    });
                    const hostiles = world.findHostilesInRadius(this, 105);
                    for (let i = 0; i < hostiles.length; i++) {
                        const h = hostiles[i];
                        const bd = this.computeAttackDamage(blastMult, { target: h });
                        this.dealDamageTo(h, bd.amount, bd.isCrit, world, 'Сердце вечной зимы', { isMelee: false });
                        if (h.alive) {
                            if (h.applyStun) h.applyStun(0.7);
                            if (h.applySlow) h.applySlow(2.0, 0.68, 1.18);
                        }
                    }
                }
            }

            remaining = Math.round(remaining);

            if (remaining > 0) {
                this.hp -= remaining;
                this.damageTaken += remaining;
                this.hitFlash = 0.16;
                if (this.isPlayer && world && world.playerOpenState && world.playerOpenState.container) {
                    world.playerOpenState.container = null;
                    world.playerOpenState.progress = 0;
                }
            }

            const rbLv = this.getSkillLevel('rune_burst');
            if (rbLv > 0 && remaining > 0 && this.hp > 0) {
                this.runeDamageAcc += remaining;
                const threshold = this.getMaxHp() * 0.25;
                if (this.runeDamageAcc >= threshold) {
                    this.runeDamageAcc -= threshold;
                    const rbMult = 0.75 + 0.1 * (rbLv - 1);
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: 88, color: '#0891b2', duration: 0.35 });
                    const near = world.findHostilesInRadius(this, 88);
                    for (let i = 0; i < near.length; i++) {
                        const h = near[i];
                        const rd = this.computeAttackDamage(rbMult, { target: h });
                        this.dealDamageTo(h, rd.amount, rd.isCrit, world, 'Рунный всплеск', { isMelee: false });
                    }
                }
            }

            const siSkill = this.getSkill('survival_instinct');
            if (siSkill && siSkill.remainingCooldown <= 0 && remaining >= this.getMaxHp() * 0.15 && this.hp > 0) {
                siSkill.remainingCooldown = siSkill.cooldown;
                this.grantShield(Math.round(this.getMaxHp() * (0.14 + 0.02 * (siSkill.level - 1))), 2.5, false);
                this.speedBoostTimer = Math.max(this.speedBoostTimer, 2.0);
                this.speedBoostMult = Math.max(this.speedBoostMult, 1.22);
            }

            const uwSkill = this.getSkill('unbreakable_will');
            if (uwSkill && uwSkill.remainingCooldown <= 0 && this.hp > 0 && this.hp < this.getMaxHp() * 0.45) {
                uwSkill.remainingCooldown = uwSkill.cooldown;
                this.clearNegativeEffects();
                this.grantShield(Math.round(this.getMaxHp() * 0.22), 3.5, false);
                world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: this.radius + 32, color: '#eab308', duration: 0.45 });
                world.addEffect({ type: 'floatText', x: this.x, y: this.y - 16, text: 'Воля!', color: '#eab308', duration: 0.85 });
            }

            const thornsLv = this.getSkillLevel('thorns');
            const tbLv = this.getSkillLevel('thorn_bramble');
            const juggRefl = subId === 'juggernaut' ? 0.12 : 0;
            const totalReflRatio =
                (thornsLv > 0 ? 0.15 + 0.03 * (thornsLv - 1) : 0) +
                (tbLv > 0 ? 0.12 + 0.03 * (tbLv - 1) : 0) +
                juggRefl;
            if (opts.isMelee && !opts.isReflect && attacker && attacker.alive && attacker !== this && totalReflRatio > 0) {
                const reflLabel = tbLv > 0 ? 'Железный терновник' : thornsLv > 0 ? 'Шипованная броня' : 'Джаггернаут';
                const reflected = Math.max(1, Math.round(preShieldDamage * totalReflRatio * (1 + this.getTotalSkillDamageBonus(reflLabel))));
                const appliedRefl = attacker.takeDamage(reflected, this, world, reflLabel, { isReflect: true });
                this.recordDamage(reflLabel, appliedRefl, Boolean(attacker.isMonster));
                if (tbLv > 0 && attacker.alive && attacker.applyBleed) {
                    attacker.applyBleed(this, this.getEffectiveAttack() * 0.1, 2.2, 'Железный терновник');
                }
                world.addEffect({
                    type: 'ring',
                    x: this.x,
                    y: this.y,
                    maxRadius: this.radius + 13,
                    color: '#475569',
                    duration: 0.22,
                });
            }

            if (this.mirrorCounterTimer > 0 && !opts.isReflect && attacker && attacker.alive && attacker !== this && sourceLabel !== 'Опасная зона') {
                const mRefl = Math.max(1, Math.round(preShieldDamage * this.mirrorCounterRatio));
                const appliedM = attacker.takeDamage(mRefl, this, world, 'Зеркальный отпор', { isReflect: true });
                this.recordDamage('Зеркальный отпор', appliedM, Boolean(attacker.isMonster));
                world.addEffect({ type: 'slash', x1: this.x, y1: this.y, x2: attacker.x, y2: attacker.y, color: '#38bdf8', width: 2.2, duration: 0.18 });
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
                    this.phoenixInvulnTimer = 1.5;
                    const reviveHp = Math.round(this.getMaxHp() * (0.4 + 0.05 * lv));
                    this.hp = Math.max(1, reviveHp);
                    const blastMult = 1.6 + 0.15 * lv;
                    const blastRadius = 135;
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: blastRadius, color: '#f59e0b', duration: 0.6 });
                    world.addEffect({ type: 'burst', x: this.x, y: this.y, color: '#fbbf24', maxRadius: 64, duration: 0.55 });
                    world.addEffect({ type: 'floatText', x: this.x, y: this.y - 18, text: 'ФЕНИКС!', color: '#d97706', duration: 1.1 });
                    const timeText = ArenaSim.Utils.formatTime(world.elapsedTime);
                    this.addHistory(timeText, `Возродился из пепла (Феникс) с ${this.hp} HP!`, 'skill');
                    world.logEvent(`${this.name} возродился из пепла (Феникс)!`, 'skill', [this.id]);
                    const hostiles = world.findHostilesInRadius(this, blastRadius);
                    for (let i = 0; i < hostiles.length; i++) {
                        const h = hostiles[i];
                        const dmg = this.computeAttackDamage(blastMult, { target: h });
                        this.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Феникс', { isMelee: false });
                        if (h.alive && h.applyBleed) {
                            h.applyBleed(this, this.getEffectiveAttack() * 0.22, 3.0, 'Феникс');
                        }
                        const dx = h.x - this.x;
                        const dy = h.y - this.y;
                        const d = Math.hypot(dx, dy) || 1;
                        h.x = ArenaSim.Utils.clamp(h.x + (dx / d) * 60, h.radius, world.size - h.radius);
                        h.y = ArenaSim.Utils.clamp(h.y + (dy / d) * 60, h.radius, world.size - h.radius);
                    }
                    return remaining;
                }

                if (this.soulStacks > 0) {
                    const novaDmg = this.soulStacks * 9;
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: 120, color: '#6366f1', duration: 0.45 });
                    const nearby = world.findHostilesInRadius(this, 120);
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
                if (monster.tier >= 3) this.addSoulStack(world);
                this.addTrophyStack();
            }
            const slayerLv = this.getSkillLevel('monster_slayer');
            const xpMult = slayerLv > 0 ? 1 + 0.2 + 0.05 * (slayerLv - 1) : 1;
            const xpGain = Math.max(8, Math.round(monster.def.xpReward * xpMult * this.getPveXpMult(monster.tier)));
            const monsterHealPct = this.getArchetypeId() === 'beastmaster' ? 0.1 : 0.06;
            const healed = this.heal(Math.round(this.getMaxHp() * monsterHealPct));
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
                const bmBonus = this.getArchetypeId() === 'beastmaster' ? 0.05 : 0;
                const skillChance = Math.min(0.48, ArenaSim.Monsters.getSkillDropChance(monster.tier) + thBonus + bmBonus);

                if (Math.random() < skillChance) {
                    if (this.isPlayer) {
                        world.enqueuePlayerPrompt({
                            type: 'monster_skill',
                            monsterName: monster.name,
                            monsterTier: monster.tier,
                            skillId: sigId,
                        });
                        return xpGain;
                    }
                    const prevMaxHp = this.getMaxHp();
                    const res = ArenaSim.Skills.applySkillGrant(this, sigId, 'monster', maxSlots, maxLevel, false, {
                        allowReplace: true,
                        zoneProgress: world.zone.progress,
                        replaceThreshold: 2,
                        maxUniqueSkills: world.config.maxUniqueSkills || 1,
                        maxTier3Skills: world.config.maxTier3Skills || 1,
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
                            'pve_skill'
                        );
                        world.logEvent(
                            `${this.name} получил звериный навык «🐾 ${res.skill.name}» с монстра «${monster.name}»`,
                            'pve_skill',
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
                            'pve_skill'
                        );
                        world.logEvent(
                            `${this.name} заменил «${res.replaced.name}» на звериный «🐾 ${res.skill.name}» (${monster.name})`,
                            'pve_skill',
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
                            'pve_skill'
                        );
                        world.logEvent(
                            `${this.name} усилил «${res.skill.name}» до Ур.${res.skill.level} (охота: ${monster.name})`,
                            'pve_skill',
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
            if (this.getArchetypeId() === 'assassin') {
                this.speedBoostTimer = Math.max(this.speedBoostTimer, 2.5);
                this.speedBoostMult = Math.max(this.speedBoostMult, 1.2);
            }
            if (this.getSubclassId() === 'shadow_blade') {
                this.reduceAllCooldownsPercent(0.2);
            }
            this.addSoulStack(world);
            this.addTrophyStack();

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
                const uniqueCap = cfg.maxUniqueSkills || 1;
                const tier3Cap = cfg.maxTier3Skills || 1;
                const hasFreeSlot = this.skills.length < maxSlots;
                const SkillsApi = ArenaSim.Skills;

                let ownedUniqueCount = 0;
                let ownedTier3Count = 0;
                for (let i = 0; i < this.skills.length; i++) {
                    const st = SkillsApi.getSkillTier(this.skills[i].id);
                    if (st === 'unique') ownedUniqueCount += 1;
                    else if (st === 't3') ownedTier3Count += 1;
                }

                const candidates = victim.skills.filter((vs) => {
                    const owned = this.getSkill(vs.id);
                    if (owned) return owned.level < maxLevel;
                    const vsTier = SkillsApi.getSkillTier(vs.id);
                    if (vsTier === 'unique' || vsTier === 't3') {
                        if (Math.random() >= 0.25) return false;
                        if (this.isPlayer) return true;
                        const eliteFree = vsTier === 'unique' ? ownedUniqueCount < uniqueCap : ownedTier3Count < tier3Cap;
                        if (eliteFree) {
                            return hasFreeSlot || SkillsApi.findReplaceableSkill(this, vs.id, world.zone.progress, 5) !== null;
                        }
                        const newSc = SkillsApi.evaluateSkillFit(this, vs.id, 1, world.zone.progress);
                        let worstSameTier = Infinity;
                        for (let k = 0; k < this.skills.length; k++) {
                            if (SkillsApi.getSkillTier(this.skills[k].id) !== vsTier) continue;
                            const sc = SkillsApi.evaluateSkillFit(this, this.skills[k].id, this.skills[k].level, world.zone.progress);
                            if (sc < worstSameTier) worstSameTier = sc;
                        }
                        return worstSameTier < Infinity && newSc >= worstSameTier + 5;
                    }
                    if (this.isPlayer || hasFreeSlot) return true;
                    return SkillsApi.findReplaceableSkill(this, vs.id, world.zone.progress, 5) !== null;
                });

                if (candidates.length > 0) {
                    if (this.isPlayer) {
                        world.enqueuePlayerPrompt({
                            type: 'pvp_skill',
                            victimName: victim.name,
                            victimId: victim.id,
                            candidates: candidates.map((s) => s.id),
                        });
                        return;
                    }
                    const grantOpts = {
                        maxSlots,
                        maxLevel,
                        allowReplace: true,
                        zoneProgress: world.zone.progress,
                        replaceThreshold: 5,
                        maxUniqueSkills: uniqueCap,
                        maxTier3Skills: tier3Cap,
                    };
                    const chosenId = SkillsApi.pickBestFromDraft(this, candidates.map((s) => s.id), world.zone.progress, grantOpts) || candidates[0].id;
                    const prevMaxHp = this.getMaxHp();
                    const result = SkillsApi.applySkillGrant(this, chosenId, 'kill', maxSlots, maxLevel, false, grantOpts);
                    const newMaxHp = this.getMaxHp();
                    if (newMaxHp > prevMaxHp) {
                        this.hp = Math.min(newMaxHp, this.hp + (newMaxHp - prevMaxHp));
                    } else if (this.hp > newMaxHp) {
                        this.hp = newMaxHp;
                    }
                    const resTier = result.skill ? SkillsApi.getSkillTier(result.skill.id) : 'common';
                    const tierTag = resTier === 'unique' ? '★ ' : resTier === 't3' ? '✦ ' : resTier === 't1' || resTier === 't2' ? '🐾 ' : '';
                    const tierColor = resTier === 'unique' ? '#fbbf24' : resTier === 't3' ? '#a855f7' : resTier === 't1' || resTier === 't2' ? '#10b981' : '#f59e0b';
                    const textColor = resTier === 'unique' ? '#d97706' : resTier === 't3' ? '#9333ea' : resTier === 't1' || resTier === 't2' ? '#059669' : '#d97706';
                    const eliteNote = resTier === 'unique' || resTier === 't3' ? ' [перехват]' : '';
                    if (result.action === 'acquire' && result.skill) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 26,
                            color: tierColor,
                            duration: 0.5,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 16,
                            text: `+${tierTag}${result.skill.name}`,
                            color: textColor,
                            duration: 0.95,
                        });
                        this.addHistory(timeText, `Получил трофейный навык «${tierTag}${result.skill.name}» от ${victim.name}${eliteNote}`, 'skill');
                        world.logEvent(
                            `${this.name} получил трофейный навык «${tierTag}${result.skill.name}» от ${victim.name}${eliteNote}`,
                            'skill',
                            [this.id, victim.id]
                        );
                    } else if (result.action === 'replace' && result.skill && result.replaced) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 28,
                            color: tierColor,
                            duration: 0.5,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 16,
                            text: `⇄ ${tierTag}${result.skill.name}`,
                            color: textColor,
                            duration: 1.0,
                        });
                        this.addHistory(
                            timeText,
                            `Заменил «${result.replaced.name}» (Ур.${result.replaced.level}) на трофейный «${tierTag}${result.skill.name}» от ${victim.name}${eliteNote}`,
                            'skill'
                        );
                        world.logEvent(
                            `${this.name} заменил «${result.replaced.name}» на трофейный «${tierTag}${result.skill.name}» от ${victim.name}${eliteNote}`,
                            'skill',
                            [this.id, victim.id]
                        );
                    } else if (result.action === 'upgrade' && result.skill) {
                        world.addEffect({
                            type: 'ring',
                            x: this.x,
                            y: this.y,
                            maxRadius: this.radius + 26,
                            color: tierColor,
                            duration: 0.5,
                        });
                        world.addEffect({
                            type: 'floatText',
                            x: this.x,
                            y: this.y - 16,
                            text: `${tierTag}${result.skill.name} Ур.${result.skill.level}!`,
                            color: textColor,
                            duration: 0.95,
                        });
                        this.addHistory(
                            timeText,
                            `Усилил навык «${tierTag}${result.skill.name}» до Ур.${result.skill.level} (трофей от ${victim.name})`,
                            'skill'
                        );
                        world.logEvent(
                            `${this.name} усилил «${tierTag}${result.skill.name}» до Ур.${result.skill.level} (трофей)`,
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
            this.dreadHealCut = world.getDreadHealCut ? world.getDreadHealCut(this) : 0;
            const biomeMods = this.getBiomeModifiers();
            const eqBonuses = this.getEquipmentBonuses();
            const cdRate = (biomeMods.cooldownRate || 1) / Math.max(0.55, 1 - this.getTotalCdr());
            const maxHp = this.getMaxHp();
            this.isKiting = false;
            if (this.classShieldCd > 0) this.classShieldCd = Math.max(0, this.classShieldCd - dt);
            if (this.soulkeeperHealCd > 0) this.soulkeeperHealCd = Math.max(0, this.soulkeeperHealCd - dt);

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
                        this.echoPowerMult = 0.75;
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

            if (this.phaseDodgeTimer > 0) this.phaseDodgeTimer = Math.max(0, this.phaseDodgeTimer - dt);
            if (this.phoenixInvulnTimer > 0) this.phoenixInvulnTimer = Math.max(0, this.phoenixInvulnTimer - dt);
            if (this.battleCryTimer > 0) {
                this.battleCryTimer = Math.max(0, this.battleCryTimer - dt);
                if (this.battleCryTimer <= 0) {
                    this.battleCryAtkBonus = 0;
                    this.battleCryAspdBonus = 0;
                }
            }
            if (this.mirrorCounterTimer > 0) {
                this.mirrorCounterTimer = Math.max(0, this.mirrorCounterTimer - dt);
                if (this.mirrorCounterTimer <= 0) this.mirrorCounterRatio = 0;
            }
            if (this.fragileTimer > 0) {
                this.fragileTimer = Math.max(0, this.fragileTimer - dt);
                if (this.fragileTimer <= 0) this.fragileAmp = 0;
            }
            if (this.etherAmpTimer > 0) this.etherAmpTimer = Math.max(0, this.etherAmpTimer - dt);
            if (this.scarabShellTimer > 0) {
                this.scarabShellTimer = Math.max(0, this.scarabShellTimer - dt);
                if (this.scarabShellTimer <= 0) this.scarabShellRed = 0;
            }
            if (this.evasionBuffTimer > 0) {
                this.evasionBuffTimer = Math.max(0, this.evasionBuffTimer - dt);
                if (this.evasionBuffTimer <= 0) this.evasionBuffBonus = 0;
            }
            if (this.momentumTimer > 0) {
                this.momentumTimer = Math.max(0, this.momentumTimer - dt);
                if (this.momentumTimer <= 0) this.momentumBonus = 0;
            }
            if (this.weaknessHealCutTimer > 0) {
                this.weaknessHealCutTimer = Math.max(0, this.weaknessHealCutTimer - dt);
                if (this.weaknessHealCutTimer <= 0) this.weaknessHealCut = 0;
            }
            if (this.bloodOathTimer > 0) {
                this.bloodOathTimer = Math.max(0, this.bloodOathTimer - dt);
                if (this.bloodOathTimer <= 0 || !this.bloodOathTarget || !this.bloodOathTarget.alive) {
                    this.bloodOathTimer = 0;
                    this.bloodOathTarget = null;
                }
            }
            if (this.armorStanceTimer > 0) {
                this.armorStanceTimer -= dt;
                if (this.armorStanceTimer <= 0) {
                    this.armorStanceTimer = 0;
                    this.armorStanceReduction = 0;
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: 88, color: '#94a3b8', duration: 0.3 });
                    const near = world.findHostilesInRadius(this, 88);
                    for (let i = 0; i < near.length; i++) {
                        const h = near[i];
                        const dmg = this.computeAttackDamage(this.armorStanceMult, { target: h });
                        this.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Стойка доспеха', { isMelee: true });
                    }
                    if (!this.alive) return;
                }
            }
            if (this.gargoyleStoneTimer > 0) {
                this.gargoyleStoneTimer -= dt;
                if (this.gargoyleStoneTimer <= 0) {
                    this.gargoyleStoneTimer = 0;
                    world.addEffect({ type: 'ring', x: this.x, y: this.y, maxRadius: 85, color: '#22d3ee', duration: 0.35 });
                    const near = world.findHostilesInRadius(this, 85);
                    for (let i = 0; i < near.length; i++) {
                        const h = near[i];
                        const dmg = this.computeAttackDamage(0.85, { target: h });
                        this.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Каменная форма', { isMelee: false });
                        if (h.alive && h.applyStun) h.applyStun(0.6);
                    }
                    if (!this.alive) return;
                }
            }
            if (this.starStormTimer > 0) {
                this.starStormTimer -= dt;
                this.starStormTick -= dt;
                if (this.starStormTick <= 0) {
                    this.starStormTick = 0.58;
                    const near = world.findHostilesInRadius(this, 190);
                    if (near.length > 0) {
                        const pick = ArenaSim.Utils.pick(near);
                        world.addEffect({ type: 'ring', x: pick.x, y: pick.y, maxRadius: 68, color: '#818cf8', duration: 0.35 });
                        world.addEffect({ type: 'burst', x: pick.x, y: pick.y, color: '#c084fc', maxRadius: 42, duration: 0.3 });
                        for (let i = 0; i < near.length; i++) {
                            const h = near[i];
                            if (ArenaSim.Utils.distSq(pick.x, pick.y, h.x, h.y) <= 68 * 68) {
                                const dmg = this.computeAttackDamage(this.starStormMult, { target: h });
                                this.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Звёздный шторм', { isMelee: false });
                                if (h.alive) {
                                    if (!h.isMonster) {
                                        h.fragileTimer = Math.max(h.fragileTimer || 0, 2.5);
                                        h.fragileAmp = Math.min(0.32, (h.fragileAmp || 0) + 0.08);
                                    } else {
                                        h.applyMark(2.5, Math.min(0.32, (h.markAmp || 0) + 0.08));
                                    }
                                }
                            }
                        }
                    }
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
                const baseEntRate = 3.2 + 0.7 * (entLv - 1);
                const entRate = this.hp < maxHp * 0.45 ? baseEntRate * 2 : baseEntRate;
                this.entRegenAcc += entRate * dt;
                if (this.entRegenAcc >= 1) {
                    const amt = Math.floor(this.entRegenAcc);
                    this.entRegenAcc -= amt;
                    this.heal(amt);
                }
            }

            if (this.getSubclassId() === 'paladin' && this.hp < maxHp) {
                this.paladinRegenAcc += 1.2 * dt;
                if (this.paladinRegenAcc >= 1) {
                    const amt = Math.floor(this.paladinRegenAcc);
                    this.paladinRegenAcc -= amt;
                    this.heal(amt);
                }
            }

            if (eqBonuses.combatRegen > 0 && this.hp < maxHp && this.timeSinceCombat < 6) {
                this.combatRegenAcc += eqBonuses.combatRegen * dt;
                if (this.combatRegenAcc >= 1) {
                    const amt = Math.floor(this.combatRegenAcc);
                    this.combatRegenAcc -= amt;
                    this.heal(amt);
                }
            }

            if (
                this.getArchetypeId() === 'tank' &&
                this.classShieldCd <= 0 &&
                this.shield <= 1 &&
                (this.timeSinceCombat < 3 || this.state === 'fighting' || this.state === 'hunting')
            ) {
                this.grantShield(Math.round(maxHp * 0.09), 3.5, false);
                this.classShieldCd = 12;
                world.addEffect({
                    type: 'ring',
                    x: this.x,
                    y: this.y,
                    maxRadius: this.radius + 18,
                    color: '#0f766e',
                    duration: 0.3,
                });
            }

            const twSkill = this.getSkill('titan_winter');
            if (twSkill && twSkill.remainingCooldown <= 0 && this.shield <= 1 && (this.target || this.monsterTarget || this.timeSinceCombat < 3)) {
                const lv = twSkill.level - 1;
                const shieldAmt = Math.round(maxHp * (0.18 + 0.025 * lv));
                this.grantShield(shieldAmt, 4.5, true);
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
                    this.grantShield(Math.round(maxHp * 0.12), 2.5, false);
                    const burstRadius = 96;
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
                        maxRadius: 52,
                        duration: 0.35,
                    });
                    const hostiles = world.findHostilesInRadius(this, burstRadius);
                    for (let i = 0; i < hostiles.length; i++) {
                        const h = hostiles[i];
                        const dmg = this.computeAttackDamage(this.burrowMult, { target: h });
                        this.dealDamageTo(h, dmg.amount, dmg.isCrit, world, 'Подземный рывок', { isMelee: true });
                        if (h.alive) {
                            if (h.applyStun) h.applyStun(0.85);
                            const px = h.x - this.x;
                            const py = h.y - this.y;
                            const pd = Math.hypot(px, py) || 1;
                            h.x = ArenaSim.Utils.clamp(h.x + (px / pd) * 36, h.radius, world.size - h.radius);
                            h.y = ArenaSim.Utils.clamp(h.y + (py / pd) * 36, h.radius, world.size - h.radius);
                        }
                    }
                    this.burrowTarget = null;
                }
                return;
            }

            if (this.poisonTimer > 0) {
                this.poisonTimer -= dt;
                const poisonMult = (biomeMods.poisonDamageMult || 1) * (1 - (eqBonuses.dotResist || 0));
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
                const bleedMult = moveMult * (1 - (eqBonuses.dotResist || 0));
                this.bleedAcc += this.bleedDps * bleedMult * dt;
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
                    this.takeDamage(wholeDmg, null, world, 'Опасная зона', { damageType: 'true' });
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
            if (this.isPlayer) {
                this.updatePlayerControl(dt, world);
                return;
            }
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

            const atkRange = this.getAttackRange();
            const targetDist = this.target ? Math.hypot(this.target.x - this.x, this.target.y - this.y) : Infinity;
            const engageDist = this.target ? atkRange + this.radius + this.target.radius : 0;
            const monsterDist = this.monsterTarget ? Math.hypot(this.monsterTarget.x - this.x, this.monsterTarget.y - this.y) : Infinity;
            const monsterEngage = this.monsterTarget ? atkRange + this.radius + this.monsterTarget.radius : 0;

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

            const urgentHeal = bestHeal && bestHeal.dist <= 280;
            const urgentUniqueContainer =
                visibleContainer &&
                visibleContainer.wantsUnique &&
                visibleContainer.dist <= 150 &&
                this.hp > maxHp * 0.35;

            if (urgentHeal && (!outsideZone || bestHeal.outsideSafe || !shouldRetreatZone)) {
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
                    const threatEngage = atkRange + this.radius + threat.radius;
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
            } else if (bestHeal) {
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
            } else if (urgentUniqueContainer || (visibleContainer && targetDist > engageDist * 1.15)) {
                this.state = visibleContainer.outsideSafe ? 'storm_raid' : 'seeking_container';
                const dx = visibleContainer.container.x - this.x;
                const dy = visibleContainer.container.y - this.y;
                const d = Math.hypot(dx, dy) || 1;
                moveX = dx / d;
                moveY = dy / d;
                this.tryUseSkills(this.target, targetDist, world);
                if (!this.alive) return;
                if (this.target && this.target.alive && targetDist <= engageDist && this.attackTimer <= 0) {
                    this.performBasicAttack(this.target, world);
                }
            } else if (preferPvE) {
                this.state = 'hunting';
                const dx = this.monsterTarget.x - this.x;
                const dy = this.monsterTarget.y - this.y;
                const d = Math.hypot(dx, dy) || 1;

                this.tryUseSkills(this.monsterTarget, d, world);
                if (!this.alive || !this.monsterTarget || !this.monsterTarget.alive) return;

                if (d <= monsterEngage) {
                    const strafeDir = this.id % 2 === 0 ? 1 : -1;
                    const kiteMin = this.isRangedClass() ? this.archetype.kiteMinDist || 48 : 0;
                    if (kiteMin > 0 && d < kiteMin) {
                        this.isKiting = true;
                        const toZoneX = world.zone.x - this.x;
                        const toZoneY = world.zone.y - this.y;
                        const toZoneD = Math.hypot(toZoneX, toZoneY) || 1;
                        moveX = (-dx / d) * 0.78 + (-dy / d) * 0.35 * strafeDir + (toZoneX / toZoneD) * (nearZoneEdge ? 0.65 : 0.12);
                        moveY = (-dy / d) * 0.78 + (dx / d) * 0.35 * strafeDir + (toZoneY / toZoneD) * (nearZoneEdge ? 0.65 : 0.12);
                    } else {
                        moveX = (-dy / d) * 0.28 * strafeDir;
                        moveY = (dx / d) * 0.28 * strafeDir;
                    }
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
                    const kiteMin = this.isRangedClass() ? this.archetype.kiteMinDist || 48 : 0;
                    if (kiteMin > 0 && d < kiteMin) {
                        this.isKiting = true;
                        const toZoneX = world.zone.x - this.x;
                        const toZoneY = world.zone.y - this.y;
                        const toZoneD = Math.hypot(toZoneX, toZoneY) || 1;
                        moveX = (-dx / d) * 0.78 + (-dy / d) * 0.35 * strafeDir + (toZoneX / toZoneD) * (nearZoneEdge ? 0.75 : 0.15);
                        moveY = (-dy / d) * 0.78 + (dx / d) * 0.35 * strafeDir + (toZoneY / toZoneD) * (nearZoneEdge ? 0.75 : 0.15);
                    } else {
                        moveX = (-dy / d) * 0.28 * strafeDir;
                        moveY = (dx / d) * 0.28 * strafeDir;
                    }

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

            if (world.fastMode) {
                if (this.trail.length > 0) this.trail.length = 0;
            } else {
                this.trailSampleTimer -= dt;
                if (this.trailSampleTimer <= 0) {
                    this.trailSampleTimer = 0.065;
                    const spd = Math.hypot(this.vx, this.vy);
                    if (spd > 10 && this.stealthTimer <= 0 && this.burrowTimer <= 0) {
                        const last = this.trail.length > 0 ? this.trail[this.trail.length - 1] : null;
                        if (last && ArenaSim.Utils.distSq(last.x, last.y, this.x, this.y) > 70 * 70) {
                            this.trail.length = 0;
                        }
                        this.trail.push({ x: this.x, y: this.y });
                        if (this.trail.length > 6) {
                            this.trail.shift();
                        }
                        while (
                            this.trail.length > 1 &&
                            ArenaSim.Utils.distSq(this.trail[0].x, this.trail[0].y, this.x, this.y) > 95 * 95
                        ) {
                            this.trail.shift();
                        }
                    } else if (this.trail.length > 0) {
                        this.trail.shift();
                    }
                }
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
                const basicDmgType = this.getBasicAttackDamageType();
                const dmg = this.computeAttackDamage(0.56, { target, isBasicAttack: true, damageType: basicDmgType });
                if (this.isRangedClass()) {
                    const dx = target.x - this.x;
                    const dy = target.y - this.y;
                    const d = Math.hypot(dx, dy) || 1;
                    const speed = (this.archetype && this.archetype.projectileSpeed) || 410;
                    world.spawnProjectile({
                        owner: this,
                        x: this.x,
                        y: this.y,
                        vx: (dx / d) * speed,
                        vy: (dy / d) * speed,
                        radius: 3.4,
                        damage: dmg.amount,
                        isCrit: dmg.isCrit,
                        damageType: basicDmgType,
                        color: (this.archetype && this.archetype.projectileColor) || this.color,
                        maxDistance: this.getAttackRange() + this.radius + target.radius + 36,
                        skillName: 'Атака',
                        isBasicAttack: true,
                    });
                } else {
                    this.dealDamageTo(target, dmg.amount, dmg.isCrit, world, 'Атака', {
                        isMelee: true,
                        isBasicAttack: true,
                        damageType: basicDmgType,
                    });
                }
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
                            isMelee: !this.isRangedClass(),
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
            const eq = this.getEquipmentBonuses();
            const subId = this.getSubclassId();
            const classAspd =
                (subId === 'duelist' ? 0.1 : 0) +
                (subId === 'pack_leader' ? 0.1 : 0) +
                (subId === 'raider' ? 0.1 : 0);
            let cd =
                this.stats.attackCooldown /
                Math.max(0.5, (biome.attackSpeedMult || 1) * (1 + (eq.attackSpeed || 0) + classAspd));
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
            if (this.battleCryTimer > 0) {
                cd *= 1 / (1 + this.battleCryAspdBonus);
            }
            if (this.momentumTimer > 0) {
                cd *= 1 / (1 + this.momentumBonus);
            }
            if (this.soulStacks > 0) {
                cd *= 1 / (1 + this.soulStacks * 0.015);
            }
            this.attackTimer = Math.max(0.24, cd);
        }

        executeSkillInstance(inst, target, distToTarget, world, options) {
            if (!inst || inst.type !== 'active' || inst.remainingCooldown > 0) return false;
            const def = ArenaSim.Skills.definitions[inst.id];
            if (!def) return false;
            const isManual = Boolean(options && options.manualPlayerCast);
            if (!isManual && !def.canUse(this, target, distToTarget, world, inst.level)) return false;

            const aoLv = this.getSkillLevel('arcane_overload');
            if (aoLv > 0) {
                this.arcaneOverloadCount += 1;
                if (this.arcaneOverloadCount >= 3) {
                    this.arcaneOverloadCount = 0;
                    this.activeCastPowerMult = 1.45 + 0.0625 * (aoLv - 1);
                    this.activeCastArmorPen = 0.4;
                    world.addEffect({
                        type: 'floatText',
                        x: this.x,
                        y: this.y - 16,
                        text: 'Перегрузка!',
                        color: '#3b82f6',
                        duration: 0.7,
                    });
                }
            }
            const prevCastDmgType = this.activeCastDamageType;
            this.activeCastDamageType = ArenaSim.Skills.getSkillDamageType ? ArenaSim.Skills.getSkillDamageType(inst.id) : null;
            try {
                def.execute(this, target, world, inst.level);
            } finally {
                this.activeCastDamageType = prevCastDmgType;
                this.activeCastPowerMult = 1;
                this.activeCastArmorPen = 0;
            }
            inst.remainingCooldown = inst.cooldown < 500 ? Number((inst.cooldown * 0.84).toFixed(2)) : inst.cooldown;
            if (this.getArchetypeId() === 'mystic' && this.classShieldCd <= 0 && this.alive) {
                const mpShield = Math.round(this.getMaxHp() * 0.045 + this.getEffectiveMagicPower() * 0.22);
                this.grantShield(mpShield, 3.0, false);
                this.classShieldCd = 7.5;
            }
            if (this.getSubclassId() === 'soulkeeper' && this.alive) {
                this.soulkeeperCastCount += 1;
                if (this.soulkeeperCastCount >= 2 && this.soulkeeperHealCd <= 0) {
                    this.soulkeeperCastCount = 0;
                    this.soulkeeperHealCd = 7.5;
                    this.heal(Math.round(this.getMaxHp() * 0.08));
                    world.addEffect({
                        type: 'ring',
                        x: this.x,
                        y: this.y,
                        maxRadius: this.radius + 20,
                        color: '#6366f1',
                        duration: 0.35,
                    });
                }
            }
            const echoLv = this.getSkillLevel('spell_echo');
            if (echoLv > 0 && !def.noEcho && !this.pendingEcho) {
                const chance = 0.28 + 0.05 * (echoLv - 1);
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
            return true;
        }

        tryUseSkillIndex(slotIdx, target, distToTarget, world) {
            if (slotIdx < 0 || slotIdx >= this.skills.length) return false;
            return this.executeSkillInstance(this.skills[slotIdx], target, distToTarget, world);
        }

        tryUseSkills(target, distToTarget, world) {
            for (let i = 0; i < this.skills.length; i++) {
                if (this.executeSkillInstance(this.skills[i], target, distToTarget, world)) {
                    break;
                }
            }
        }

        resolvePlayerAim(slotIdx, aimX, aimY, world) {
            if (slotIdx < 0 || slotIdx >= this.skills.length) return null;
            const inst = this.skills[slotIdx];
            if (!inst || inst.type !== 'active') return null;
            const meta = ArenaSim.Skills.getAimMeta(inst.id, this, inst.level);
            const visionR = this.getVisionRadius();
            const rawX = aimX != null ? aimX : this.x;
            const rawY = aimY != null ? aimY : this.y;
            const dx = rawX - this.x;
            const dy = rawY - this.y;
            const dist = Math.hypot(dx, dy);
            const maxR = Math.max(12, meta.range || 120);
            const clampedX = dist > maxR && dist > 0.001 ? this.x + (dx / dist) * maxR : rawX;
            const clampedY = dist > maxR && dist > 0.001 ? this.y + (dy / dist) * maxR : rawY;

            const hostiles = world.findHostilesInRadius(this, Math.max(visionR * 1.15, maxR + (meta.aoeRadius || 0) + 40));
            const visible = [];
            for (let i = 0; i < hostiles.length; i++) {
                const h = hostiles[i];
                if (!h.alive || h.stealthTimer > 0 || (h.burrowTimer || 0) > 0) continue;
                if (Math.hypot(h.x - this.x, h.y - this.y) <= visionR * 1.12) {
                    visible.push(h);
                }
            }

            let lockedTarget = null;
            const affectedTargets = [];
            let canCastNow = inst.remainingCooldown <= 0;
            let reason = canCastNow ? '' : `Перезарядка ${inst.remainingCooldown.toFixed(1)}с`;

            if (meta.kind === 'self') {
                const scanR = meta.aoeRadius > 0 ? meta.aoeRadius : visionR;
                let bestD = Infinity;
                for (let i = 0; i < visible.length; i++) {
                    const h = visible[i];
                    const d = Math.hypot(h.x - this.x, h.y - this.y);
                    if (meta.aoeRadius > 0 && d <= meta.aoeRadius + h.radius) {
                        affectedTargets.push(h);
                    }
                    if (d <= scanR + h.radius && d < bestD) {
                        bestD = d;
                        lockedTarget = h;
                    }
                }
                if (canCastNow) {
                    if (inst.id === 'time_rewind' && !this.getRewindSnapshot()) {
                        canCastNow = false;
                        reason = 'Нет снимка времени';
                    } else if (inst.id === 'blade_whirl' && this.whirlTimer > 0) {
                        canCastNow = false;
                        reason = 'Навык уже активен';
                    } else if (inst.id === 'star_storm' && (this.starStormTimer || 0) > 0) {
                        canCastNow = false;
                        reason = 'Навык уже активен';
                    } else if (inst.id === 'armor_stance' && (this.armorStanceTimer || 0) > 0) {
                        canCastNow = false;
                        reason = 'Навык уже активен';
                    } else if (inst.id === 'stone_form_skill' && (this.gargoyleStoneTimer || 0) > 0) {
                        canCastNow = false;
                        reason = 'Навык уже активен';
                    } else if (inst.id === 'battle_cry' && (this.battleCryTimer || 0) > 0) {
                        canCastNow = false;
                        reason = 'Навык уже активен';
                    } else if (inst.id === 'mirror_counter' && (this.mirrorCounterTimer || 0) > 0) {
                        canCastNow = false;
                        reason = 'Навык уже активен';
                    } else if (inst.id === 'aegis_dome' && world.hasActiveDome(this)) {
                        canCastNow = false;
                        reason = 'Купол уже активен';
                    }
                }
            } else if (meta.kind === 'line') {
                const segX = clampedX - this.x;
                const segY = clampedY - this.y;
                const segLen = Math.hypot(segX, segY);
                const ux = segLen > 0.001 ? segX / segLen : 1;
                const uy = segLen > 0.001 ? segY / segLen : 0;
                const effLen = Math.max(segLen, 36);
                let bestScore = Infinity;
                let bestNearCursor = Infinity;
                let fallbackNearCursor = null;

                for (let i = 0; i < visible.length; i++) {
                    const h = visible[i];
                    const dSelf = Math.hypot(h.x - this.x, h.y - this.y);
                    if (dSelf > maxR + h.radius + 14) continue;
                    const rx = h.x - this.x;
                    const ry = h.y - this.y;
                    const proj = rx * ux + ry * uy;
                    const perp = Math.abs(rx * uy - ry * ux);
                    if (proj >= -6 && proj <= Math.max(effLen, maxR) + 20 && perp <= h.radius + 26) {
                        if (perp < bestScore) {
                            bestScore = perp;
                            lockedTarget = h;
                        }
                    }
                    const dCur = Math.hypot(h.x - clampedX, h.y - clampedY);
                    if (dCur <= 36 + h.radius && dCur < bestNearCursor) {
                        bestNearCursor = dCur;
                        fallbackNearCursor = h;
                    }
                }
                if (!lockedTarget) lockedTarget = fallbackNearCursor;
                if (lockedTarget) affectedTargets.push(lockedTarget);

                const movementSkills = {
                    dash: 1,
                    boar_charge: 1,
                    griffin_dive: 1,
                    frost_dash: 1,
                    ether_step: 1,
                    scarab_shell: 1,
                    reality_rift: 1,
                    backflip: 1,
                    sandworm_burrow: 1,
                };
                if (canCastNow) {
                    if (movementSkills[inst.id] && this.rootTimer > 0) {
                        canCastNow = false;
                        reason = 'Вы обездвижены';
                    } else if (inst.id === 'sandworm_burrow' && (this.burrowTimer || 0) > 0) {
                        canCastNow = false;
                        reason = 'Уже под землёй';
                    } else if (!lockedTarget && !meta.allowGround) {
                        canCastNow = false;
                        reason = 'Наведите на цель';
                    }
                }
            } else if (meta.kind === 'area') {
                const aoe = meta.aoeRadius || 60;
                let bestD = Infinity;
                for (let i = 0; i < visible.length; i++) {
                    const h = visible[i];
                    const dCur = Math.hypot(h.x - clampedX, h.y - clampedY);
                    if (dCur <= aoe + h.radius) {
                        affectedTargets.push(h);
                        if (dCur < bestD) {
                            bestD = dCur;
                            lockedTarget = h;
                        }
                    }
                }
                if (!lockedTarget && !meta.allowGround) {
                    let bestRangeD = Infinity;
                    for (let i = 0; i < visible.length; i++) {
                        const h = visible[i];
                        const dSelf = Math.hypot(h.x - this.x, h.y - this.y);
                        const dCur = Math.hypot(h.x - clampedX, h.y - clampedY);
                        if (dSelf <= maxR + h.radius + 12 && dCur <= 90 && dCur < bestRangeD) {
                            bestRangeD = dCur;
                            lockedTarget = h;
                        }
                    }
                }
                if (canCastNow) {
                    if (inst.id === 'trap' && world.hasActiveTrap(this)) {
                        canCastNow = false;
                        reason = 'Ловушка уже стоит';
                    } else if (inst.id === 'mirror_clone' && world.hasActiveClone(this)) {
                        canCastNow = false;
                        reason = 'Клон уже активен';
                    } else if (!lockedTarget && !meta.allowGround) {
                        canCastNow = false;
                        reason = 'Наведите на цель в радиусе';
                    }
                }
            } else {
                let bestCurD = Infinity;
                for (let i = 0; i < visible.length; i++) {
                    const h = visible[i];
                    const dSelf = Math.hypot(h.x - this.x, h.y - this.y);
                    if (dSelf > maxR + h.radius + 10) continue;
                    const dCur = Math.hypot(h.x - rawX, h.y - rawY);
                    if (dCur <= 90 && dCur < bestCurD) {
                        bestCurD = dCur;
                        lockedTarget = h;
                    }
                }
                if (!lockedTarget && dist <= maxR + 24) {
                    let fallbackD = Infinity;
                    for (let i = 0; i < visible.length; i++) {
                        const h = visible[i];
                        const dSelf = Math.hypot(h.x - this.x, h.y - this.y);
                        if (dSelf > maxR + h.radius + 10) continue;
                        const dCur = Math.hypot(h.x - clampedX, h.y - clampedY);
                        if (dCur <= 110 && dCur < fallbackD) {
                            fallbackD = dCur;
                            lockedTarget = h;
                        }
                    }
                }
                if (lockedTarget) affectedTargets.push(lockedTarget);
                if (canCastNow && !lockedTarget) {
                    canCastNow = false;
                    reason = 'Наведите на цель в радиусе';
                }
            }

            return {
                inst,
                meta,
                clampedX,
                clampedY,
                lockedTarget,
                affectedTargets,
                canCastNow,
                reason,
            };
        }

        updatePlayerControl(dt, world) {
            const inp = world.playerInput;
            const visionRadius = this.getVisionRadius();
            const atkRange = this.getAttackRange();

            let destX = null;
            let destY = null;
            let stopDist = 6;
            let movingToGround = false;

            if (inp.queuedSkillCast) {
                const q = inp.queuedSkillCast;
                const qInst = this.skills[q.slot];
                const qt = q.target;
                const validQ =
                    qInst &&
                    qInst.type === 'active' &&
                    qInst.remainingCooldown <= 0 &&
                    qt &&
                    qt.alive &&
                    qt.stealthTimer <= 0 &&
                    (qt.burrowTimer || 0) <= 0 &&
                    Math.hypot(qt.x - this.x, qt.y - this.y) <= visionRadius * 1.25;
                if (!validQ) {
                    inp.queuedSkillCast = null;
                } else {
                    const qMeta = ArenaSim.Skills.getAimMeta(qInst.id, this, qInst.level);
                    const dQ = Math.hypot(qt.x - this.x, qt.y - this.y);
                    if (dQ <= qMeta.range + qt.radius + 4) {
                        this.executeSkillInstance(qInst, qt, dQ, world, { manualPlayerCast: true });
                        inp.queuedSkillCast = null;
                    } else {
                        destX = qt.x;
                        destY = qt.y;
                        stopDist = Math.max(8, qMeta.range + qt.radius - 4);
                    }
                }
            }

            if (destX == null && inp.targetContainer) {
                const tc = inp.targetContainer;
                if (world.containers.indexOf(tc) === -1) {
                    inp.targetContainer = null;
                } else {
                    destX = tc.x;
                    destY = tc.y;
                    stopDist = tc.radius + this.radius + 10;
                }
            }
            if (destX == null && inp.moveFollowMouse) {
                if (this.rootTimer <= 0 && (inp.moveDirX || inp.moveDirY)) {
                    const speed = this.getEffectiveMoveSpeed();
                    this.vx = inp.moveDirX * speed;
                    this.vy = inp.moveDirY * speed;
                    this.x += this.vx * dt;
                    this.y += this.vy * dt;
                } else {
                    this.vx = 0;
                    this.vy = 0;
                }
            } else {
                if (destX == null && inp.moveTargetX != null && inp.moveTargetY != null) {
                    destX = inp.moveTargetX;
                    destY = inp.moveTargetY;
                    stopDist = 6;
                    movingToGround = true;
                } else if (destX == null && inp.manualTarget && inp.manualTarget.alive) {
                    const mt = inp.manualTarget;
                    const dMt = Math.hypot(mt.x - this.x, mt.y - this.y);
                    if (mt.stealthTimer <= 0 && (mt.burrowTimer || 0) <= 0 && dMt <= visionRadius * 1.15) {
                        destX = mt.x;
                        destY = mt.y;
                        stopDist = Math.max(8, atkRange + this.radius + mt.radius - 3);
                    }
                }

                if (this.rootTimer <= 0 && destX != null && destY != null) {
                    const dx = destX - this.x;
                    const dy = destY - this.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > stopDist) {
                        const speed = this.getEffectiveMoveSpeed();
                        const step = Math.min(dist - stopDist, speed * dt);
                        const ux = dx / dist;
                        const uy = dy / dist;
                        this.vx = ux * speed;
                        this.vy = uy * speed;
                        this.x += ux * step;
                        this.y += uy * step;
                    } else {
                        this.vx = 0;
                        this.vy = 0;
                        if (movingToGround) {
                            inp.moveTargetX = null;
                            inp.moveTargetY = null;
                        }
                    }
                } else {
                    this.vx = 0;
                    this.vy = 0;
                    if (movingToGround && destX != null) {
                        const dist = Math.hypot(destX - this.x, destY - this.y);
                        if (dist <= stopDist) {
                            inp.moveTargetX = null;
                            inp.moveTargetY = null;
                        }
                    }
                }
            }

            const margin = this.radius + 4;
            this.x = ArenaSim.Utils.clamp(this.x, margin, world.size - margin);
            this.y = ArenaSim.Utils.clamp(this.y, margin, world.size - margin);

            if (world.fastMode) {
                if (this.trail.length > 0) this.trail.length = 0;
            } else {
                this.trailSampleTimer -= dt;
                if (this.trailSampleTimer <= 0) {
                    this.trailSampleTimer = 0.065;
                    const spd = Math.hypot(this.vx, this.vy);
                    if (spd > 10 && this.stealthTimer <= 0 && this.burrowTimer <= 0) {
                        const last = this.trail.length > 0 ? this.trail[this.trail.length - 1] : null;
                        if (last && ArenaSim.Utils.distSq(last.x, last.y, this.x, this.y) > 70 * 70) {
                            this.trail.length = 0;
                        }
                        this.trail.push({ x: this.x, y: this.y });
                        if (this.trail.length > 6) this.trail.shift();
                        while (
                            this.trail.length > 1 &&
                            ArenaSim.Utils.distSq(this.trail[0].x, this.trail[0].y, this.x, this.y) > 95 * 95
                        ) {
                            this.trail.shift();
                        }
                    } else if (this.trail.length > 0) {
                        this.trail.shift();
                    }
                }
            }

            if (inp.manualTarget) {
                const mt = inp.manualTarget;
                const dMt = Math.hypot(mt.x - this.x, mt.y - this.y);
                if (!mt.alive || mt.stealthTimer > 0 || (mt.burrowTimer || 0) > 0 || dMt > visionRadius * 1.15) {
                    inp.manualTarget = null;
                }
            }

            const hostiles = world.findHostilesInRadius(this, visionRadius);
            let nearestInAtk = null;
            let nearestAtkDist = Infinity;
            let nearestToCursor = null;
            let bestCursorDist = Infinity;
            let nearestAny = null;
            let bestAnyDist = Infinity;

            for (let i = 0; i < hostiles.length; i++) {
                const h = hostiles[i];
                if (!h.alive || h.stealthTimer > 0 || (h.burrowTimer || 0) > 0) continue;
                const d = Math.hypot(h.x - this.x, h.y - this.y);
                if (d < bestAnyDist) {
                    bestAnyDist = d;
                    nearestAny = h;
                }
                const engage = atkRange + this.radius + h.radius;
                if (d <= engage && d < nearestAtkDist) {
                    nearestAtkDist = d;
                    nearestInAtk = h;
                }
                const dCur = Math.hypot(h.x - inp.mouseWorldX, h.y - inp.mouseWorldY);
                if (dCur < bestCursorDist) {
                    bestCursorDist = dCur;
                    nearestToCursor = h;
                }
            }

            const attackTarget =
                inp.manualTarget &&
                Math.hypot(inp.manualTarget.x - this.x, inp.manualTarget.y - this.y) <= atkRange + this.radius + inp.manualTarget.radius
                    ? inp.manualTarget
                    : nearestInAtk;
            const aimTarget = inp.manualTarget || attackTarget || nearestToCursor || nearestAny;
            const aimDist = aimTarget ? Math.hypot(aimTarget.x - this.x, aimTarget.y - this.y) : Infinity;

            if (aimTarget && !aimTarget.isMonster) {
                this.target = aimTarget;
                this.monsterTarget = null;
                this.state = 'fighting';
            } else if (aimTarget && aimTarget.isMonster) {
                this.target = null;
                this.monsterTarget = aimTarget;
                this.state = 'hunting';
            } else {
                this.target = null;
                this.monsterTarget = null;
                this.state = 'roaming';
            }

            if (attackTarget && this.attackTimer <= 0) {
                this.performBasicAttack(attackTarget, world);
            }

            if (inp.castSlot >= 0) {
                const aimX = inp.castPointX != null ? inp.castPointX : inp.mouseWorldX;
                const aimY = inp.castPointY != null ? inp.castPointY : inp.mouseWorldY;
                const aim = this.resolvePlayerAim(inp.castSlot, aimX, aimY, world);
                if (aim && aim.canCastNow) {
                    const castTgt = aim.lockedTarget || (aim.meta.allowGround ? createPointTarget(aim.clampedX, aim.clampedY) : aimTarget);
                    const castDist = castTgt ? Math.hypot(castTgt.x - this.x, castTgt.y - this.y) : Infinity;
                    if (this.executeSkillInstance(aim.inst, castTgt, castDist, world, { manualPlayerCast: true })) {
                        inp.aimingSlot = -1;
                    }
                } else if (aim && aim.reason) {
                    world.addEffect({
                        type: 'floatText',
                        x: this.x,
                        y: this.y - this.radius - 16,
                        text: aim.reason,
                        color: '#fca5a5',
                        duration: 0.75,
                    });
                }
                inp.castSlot = -1;
                inp.castPointX = null;
                inp.castPointY = null;
            }
            if (inp.autoCast) {
                this.tryUseSkills(aimTarget, aimDist, world);
            }
        }
    }

    ArenaSim.Character = Character;
})(window);
