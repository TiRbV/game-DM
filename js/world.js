(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    class World {
        constructor(customConfig) {
            this.config = Object.assign({}, ArenaSim.DEFAULT_CONFIG, customConfig || {});
            this.size = this.config.worldSize;
            this.fastMode = false;
            this.reset();
        }

        reset(customConfig) {
            const opts = customConfig || {};
            const veterans = Array.isArray(opts.veterans) ? opts.veterans : null;
            const nameDeck = opts.nameDeck || ArenaSim.Utils.createNameDeck();
            const stageLabel = opts.stageLabel || '';
            this.disableMonsters = Boolean(opts.disableMonsters);

            if (customConfig) {
                const cleanCfg = Object.assign({}, customConfig);
                delete cleanCfg.veterans;
                delete cleanCfg.nameDeck;
                delete cleanCfg.stageLabel;
                delete cleanCfg.disableMonsters;
                this.config = Object.assign({}, this.config, cleanCfg);
                this.size = this.config.worldSize;
            }

            const { Utils, Character, Biomes } = ArenaSim;

            this.elapsedTime = 0;
            this.zoneDuration = this.config.zoneDurationSeconds;
            this.totalCharacters = veterans ? veterans.length : this.config.initialCharacters;
            this.nextCharacterId = 1;
            this.nextMonsterId = 1;
            this.monsterRespawnTimer = this.config.monsterRespawnInterval || 75;

            this.biomeMap = new Biomes.BiomeMap(this.size);

            const zoneX = Utils.rand(this.size * 0.36, this.size * 0.64);
            const zoneY = Utils.rand(this.size * 0.36, this.size * 0.64);

            const maxCornerDist = Math.max(
                Math.hypot(zoneX, zoneY),
                Math.hypot(this.size - zoneX, zoneY),
                Math.hypot(zoneX, this.size - zoneY),
                Math.hypot(this.size - zoneX, this.size - zoneY)
            );

            this.zone = {
                x: zoneX,
                y: zoneY,
                initialRadius: maxCornerDist + 40,
                radius: maxCornerDist + 40,
                progress: 0,
                closed: false,
            };

            this.healZones = this.createHealZones();
            this.containers = [];
            this.containerWaveIndex = 0;
            this.nextContainerId = 1;
            this.characters = [];
            this.aliveCharacters = [];
            this.monsters = [];
            this.projectiles = [];
            this.traps = [];
            this.totems = [];
            this.fireZones = [];
            this.meteors = [];
            this.vortices = [];
            this.domes = [];
            this.clones = [];
            this.effects = [];
            this.events = [];
            this.totalKills = 0;
            this.totalMonsterKills = 0;
            this.finished = false;
            this.winner = null;
            this.lastZoneMilestone = 0;

            const pad = 160;
            const span = this.size - pad * 2;
            const cols = Math.ceil(Math.sqrt(this.totalCharacters));
            const rows = Math.ceil(this.totalCharacters / cols);
            const cellW = span / cols;
            const cellH = span / rows;
            const cellIndices = [];
            for (let idx = 0; idx < cols * rows; idx++) {
                cellIndices.push(idx);
            }
            for (let idx = cellIndices.length - 1; idx > 0; idx--) {
                const swapIdx = Math.floor(Math.random() * (idx + 1));
                const tmp = cellIndices[idx];
                cellIndices[idx] = cellIndices[swapIdx];
                cellIndices[swapIdx] = tmp;
            }

            for (let i = 0; i < this.totalCharacters; i++) {
                const cellIdx = cellIndices[i];
                const gx = cellIdx % cols;
                const gy = Math.floor(cellIdx / cols);
                const sx = Utils.clamp(
                    pad + (gx + 0.5) * cellW + Utils.rand(-cellW * 0.28, cellW * 0.28),
                    pad,
                    this.size - pad
                );
                const sy = Utils.clamp(
                    pad + (gy + 0.5) * cellH + Utils.rand(-cellH * 0.28, cellH * 0.28),
                    pad,
                    this.size - pad
                );
                const ch = veterans
                    ? new Character(this.nextCharacterId++, sx, sy, this.config, { veteran: veterans[i] })
                    : new Character(this.nextCharacterId++, sx, sy, this.config, { name: nameDeck.next() });
                ch.currentBiome = this.biomeMap.getBiomeAt(sx, sy);
                const skillNames = ch.skills.map((s) => (s.level > 1 ? `${s.name} Ур.${s.level}` : s.name)).join(', ');
                if (veterans) {
                    ch.addHistory(
                        '00:00',
                        `Вышел в Суперфинал (Отбор #${ch.qualifierNum}, #${ch.qualifierPlace} место, Ур.${ch.level}, вещи ${ch.getEquippedCount()}/4). Навыки: ${skillNames || 'нет'}`,
                        'win'
                    );
                } else {
                    ch.addHistory(
                        '00:00',
                        `Вступил на арену (${ch.archetype.name}, локация: ${ch.currentBiome.name}). Навыки: ${skillNames || 'нет'}`,
                        'system'
                    );
                }
                this.characters.push(ch);
                this.aliveCharacters.push(ch);
            }

            if (!this.disableMonsters) {
                this.spawnInitialMonsters();
            }

            const prefix = stageLabel ? `${stageLabel} — ` : '';
            const monNote = this.disableMonsters ? 'чистый PvP без монстров' : `монстров: ${this.monsters.length}`;
            this.logEvent(
                `${prefix}Арена ${this.size}×${this.size} готова! Бойцов: ${this.totalCharacters}, ${monNote}. Нажмите «Старт».`,
                'system'
            );
        }

        spawnInitialMonsters() {
            const { Biomes, Monsters } = ArenaSim;
            const total = this.config.initialMonsterCount || 52;
            const biomeIds = Biomes.allIds;
            const perBiome = Math.floor(total / biomeIds.length);
            let remainder = total - perBiome * biomeIds.length;

            for (let b = 0; b < biomeIds.length; b++) {
                const biomeId = biomeIds[b];
                const speciesList = Monsters.byBiome[biomeId];
                const count = perBiome + (remainder > 0 ? 1 : 0);
                if (remainder > 0) remainder--;

                for (let i = 0; i < count; i++) {
                    const speciesId = i < speciesList.length ? speciesList[i] : Monsters.pickSpeciesForBiome(biomeId);
                    this.spawnSingleMonsterInBiome(biomeId, speciesId, false);
                }
            }
        }

        spawnSingleMonsterInBiome(biomeId, speciesId, requireSafeZone) {
            const { Monsters, Utils } = ArenaSim;
            const pt = this.biomeMap.pickRandomPointInBiome(biomeId, (x, y) => {
                if (requireSafeZone && Math.hypot(x - this.zone.x, y - this.zone.y) > this.zone.radius * 0.88) {
                    return false;
                }
                for (let i = 0; i < this.monsters.length; i++) {
                    if (Utils.distSq(x, y, this.monsters[i].x, this.monsters[i].y) < 150 * 150) {
                        return false;
                    }
                }
                return true;
            });
            if (!pt) return null;
            const mon = new Monsters.Monster(this.nextMonsterId++, speciesId, pt.x, pt.y);
            this.monsters.push(mon);
            return mon;
        }

        spawnCustomCharacter(spec) {
            if (this.finished) return null;
            const { Utils, Character } = ArenaSim;
            const margin = 100;
            const spawnRad = this.zone.radius > 120 ? this.zone.radius * 0.85 : 140;
            let sx = Utils.clamp(this.zone.x, margin, this.size - margin);
            let sy = Utils.clamp(this.zone.y, margin, this.size - margin);

            for (let attempt = 0; attempt < 30; attempt++) {
                const angle = Utils.rand(0, Math.PI * 2);
                const dist = Math.sqrt(Math.random()) * spawnRad;
                const cx = Utils.clamp(this.zone.x + Math.cos(angle) * dist, margin, this.size - margin);
                const cy = Utils.clamp(this.zone.y + Math.sin(angle) * dist, margin, this.size - margin);
                let ok = true;
                for (let j = 0; j < this.aliveCharacters.length; j++) {
                    if (Utils.distSq(cx, cy, this.aliveCharacters[j].x, this.aliveCharacters[j].y) < 110 * 110) {
                        ok = false;
                        break;
                    }
                }
                if (ok) {
                    sx = cx;
                    sy = cy;
                    break;
                }
            }

            const ch = new Character(this.nextCharacterId++, sx, sy, this.config, spec);
            ch.currentBiome = this.biomeMap.getBiomeAt(sx, sy);
            const timeText = Utils.formatTime(this.elapsedTime);
            const skillNames = ch.skills.map((s) => s.name).join(', ');
            ch.addHistory(
                timeText,
                `Сгенерирован и добавлен на арену (${ch.archetype.name}, локация: ${ch.currentBiome.name}). Навыки: ${skillNames || 'нет'}`,
                'system'
            );

            this.characters.push(ch);
            this.aliveCharacters.push(ch);
            this.totalCharacters += 1;

            this.addEffect({
                type: 'ring',
                x: ch.x,
                y: ch.y,
                maxRadius: 44,
                color: ch.color,
                duration: 0.55,
            });
            this.logEvent(`На арену добавлен боец ${ch.name} (${ch.archetype.name})`, 'system', [ch.id]);
            return ch;
        }

        createHealZones() {
            const { Utils } = ArenaSim;
            const anchors = [
                [0.22, 0.22],
                [0.78, 0.22],
                [0.22, 0.78],
                [0.78, 0.78],
                [0.5, 0.2],
                [0.5, 0.8],
                [0.2, 0.5],
                [0.8, 0.5],
            ];
            const jitter = this.size * 0.035;
            const zones = [];
            const count = Math.min(this.config.healZoneCount || 8, anchors.length);
            for (let i = 0; i < count; i++) {
                zones.push({
                    id: i + 1,
                    x: Utils.clamp(anchors[i][0] * this.size + Utils.rand(-jitter, jitter), 260, this.size - 260),
                    y: Utils.clamp(anchors[i][1] * this.size + Utils.rand(-jitter, jitter), 260, this.size - 260),
                    radius: this.config.healZoneRadius || 78,
                    healPercent: this.config.healZonePercent || 0.4,
                    cooldown: this.config.healZoneCooldown || 60,
                    cooldownRemaining: 0,
                });
            }
            return zones;
        }

        spawnSkillContainerWave(milestone) {
            const { Utils, Skills } = ArenaSim;
            const aliveCount = this.aliveCharacters.length;
            if (aliveCount < 2) return;

            const ratio = this.config.containerSpawnRatio || 0.2;
            const count = Math.max(1, Math.round(aliveCount * ratio));
            const radius = this.config.containerRadius || 24;
            const spawnRad = this.zone.radius > 120 ? this.zone.radius * 0.84 : 160;
            const margin = 90;

            const uniqueChance = milestone <= 0.25 ? 0.35 : milestone <= 0.5 ? 0.45 : 0.6;
            let uniqueCount = 0;

            for (let i = 0; i < count; i++) {
                let cx = Utils.clamp(this.zone.x, margin, this.size - margin);
                let cy = Utils.clamp(this.zone.y, margin, this.size - margin);

                for (let attempt = 0; attempt < 24; attempt++) {
                    const angle = Utils.rand(0, Math.PI * 2);
                    const dist = Math.sqrt(Math.random()) * spawnRad;
                    const tx = Utils.clamp(this.zone.x + Math.cos(angle) * dist, margin, this.size - margin);
                    const ty = Utils.clamp(this.zone.y + Math.sin(angle) * dist, margin, this.size - margin);

                    let tooClose = false;
                    for (let j = 0; j < this.containers.length; j++) {
                        if (Utils.distSq(tx, ty, this.containers[j].x, this.containers[j].y) < 120 * 120) {
                            tooClose = true;
                            break;
                        }
                    }
                    if (!tooClose) {
                        cx = tx;
                        cy = ty;
                        break;
                    }
                }

                const isUnique = Skills.uniqueIds.length > 0 && Math.random() < uniqueChance;
                const skillId = isUnique ? Utils.pick(Skills.uniqueIds) : Utils.pick(Skills.regularIds);
                const def = Skills.definitions[skillId];
                if (isUnique) uniqueCount += 1;

                this.containers.push({
                    id: this.nextContainerId++,
                    x: cx,
                    y: cy,
                    radius: isUnique ? radius + 3 : radius,
                    skillId,
                    skillName: def.name,
                    color: def.color,
                    isUnique,
                    age: 0,
                });

                this.addEffect({
                    type: 'ring',
                    x: cx,
                    y: cy,
                    maxRadius: isUnique ? 72 : 56,
                    color: isUnique ? '#a855f7' : '#f59e0b',
                    duration: 0.7,
                });
            }

            const pctLabel = Math.round(milestone * 100);
            const uniqueNote = uniqueCount > 0 ? ` (уникальных: ${uniqueCount})` : '';
            this.logEvent(`Волна ${pctLabel}%: сброшено контейнеров с навыками — ${count} шт.${uniqueNote}`, 'container');
        }

        getRemainingZoneTime() {
            return Math.max(0, this.zoneDuration - this.elapsedTime);
        }

        isInsideSafeZone(x, y) {
            return Math.hypot(x - this.zone.x, y - this.zone.y) <= this.zone.radius;
        }

        getCurrentZoneDps() {
            const c = this.config;
            const early = c.zoneEarlyDps != null ? c.zoneEarlyDps : 2.0;
            const mid = c.zoneMidDps != null ? c.zoneMidDps : 4.8;
            const late = c.zoneLateDps != null ? c.zoneLateDps : 12.5;
            const max = c.zoneMaxDps != null ? c.zoneMaxDps : 26.0;
            const overtimeRate = c.zoneOvertimeDpsPerSec != null ? c.zoneOvertimeDpsPerSec : 1.1;

            if (this.zone.closed) {
                const overtime = Math.max(0, this.elapsedTime - this.zoneDuration);
                return max + overtime * overtimeRate;
            }

            const p = this.zone.progress;
            if (p <= 0.4) {
                return early + (mid - early) * (p / 0.4);
            }
            if (p <= 0.75) {
                return mid + (late - mid) * ((p - 0.4) / 0.35);
            }
            return late + (max - late) * ((p - 0.75) / 0.25);
        }

        logEvent(text, type, actorIds) {
            this.events.unshift({
                time: ArenaSim.Utils.formatTime(this.elapsedTime),
                text,
                type: type || 'info',
                actorIds: Array.isArray(actorIds) ? actorIds : [],
            });
            if (this.events.length > 600) {
                this.events.length = 600;
            }
        }

        getCharacterById(id) {
            for (let i = 0; i < this.characters.length; i++) {
                if (this.characters[i].id === id) return this.characters[i];
            }
            return null;
        }

        addEffect(effect) {
            if (this.fastMode || this.effects.length > 400) return;
            effect.age = 0;
            this.effects.push(effect);
        }

        spawnProjectile(proj) {
            proj.traveled = 0;
            this.projectiles.push(proj);
        }

        spawnTrap(trap) {
            this.traps.push(trap);
        }

        spawnTotem(totem) {
            this.totems.push(totem);
        }

        spawnFireZone(zone) {
            if (this.fireZones.length > 90) this.fireZones.shift();
            this.fireZones.push(zone);
        }

        spawnMeteor(meteor) {
            this.meteors.push(meteor);
        }

        spawnVortex(vortex) {
            this.vortices.push(vortex);
        }

        spawnDome(dome) {
            this.domes.push(dome);
        }

        hasActiveDome(owner) {
            for (let i = 0; i < this.domes.length; i++) {
                if (this.domes[i].owner === owner) return true;
            }
            return false;
        }

        getActiveDomeReduction(ch) {
            let best = 0;
            for (let i = 0; i < this.domes.length; i++) {
                const d = this.domes[i];
                if (d.owner !== ch) continue;
                if (ArenaSim.Utils.distSq(ch.x, ch.y, d.x, d.y) <= d.radius * d.radius) {
                    best = Math.max(best, d.dmgReduction);
                }
            }
            return best;
        }

        isProtectedByDome(ch) {
            return this.getActiveDomeReduction(ch) > 0;
        }

        hasActiveClone(owner) {
            for (let i = 0; i < this.clones.length; i++) {
                if (this.clones[i].owner === owner && this.clones[i].alive) return true;
            }
            return false;
        }

        spawnClone(owner, initialTarget, ttl, hpRatio, atkRatio) {
            const angle = ArenaSim.Utils.rand(0, Math.PI * 2);
            const cx = ArenaSim.Utils.clamp(owner.x + Math.cos(angle) * 26, 20, this.size - 20);
            const cy = ArenaSim.Utils.clamp(owner.y + Math.sin(angle) * 26, 20, this.size - 20);
            const cloneHp = Math.max(40, Math.round(owner.getMaxHp() * hpRatio));
            const cloneAtk = Math.max(6, Math.round(owner.getEffectiveAttack() * atkRatio));
            const clone = {
                id: `clone-${owner.id}-${Date.now()}`,
                isClone: true,
                isMonster: false,
                owner,
                name: `Двойник ${owner.name}`,
                color: owner.color,
                x: cx,
                y: cy,
                radius: owner.radius * 0.9,
                hp: cloneHp,
                stats: {
                    maxHp: cloneHp,
                    attack: cloneAtk,
                    defense: Math.round(owner.getEffectiveDefense() * 0.6),
                    moveSpeed: Math.round(owner.getEffectiveMoveSpeed() * 1.05),
                    attackRange: 24,
                    attackCooldown: 0.95,
                },
                alive: true,
                stealthTimer: 0,
                burrowTimer: 0,
                target: initialTarget || null,
                attackTimer: 0.2,
                ttl,
                getEffectiveDefense() {
                    return this.stats.defense;
                },
                getMaxHp() {
                    return this.stats.maxHp;
                },
                applySlow() {},
                applyRoot() {},
                applyStun() {},
                applyArmorBreak() {},
                applyWeaken() {},
                applyMark() {},
                applyBlind() {},
                applyPoison() {},
                applyBleed() {},
                takeDamage(amount, _attacker, world) {
                    if (!this.alive || amount <= 0) return 0;
                    const dmg = Math.round(amount);
                    this.hp -= dmg;
                    if (this.hp <= 0) {
                        this.hp = 0;
                        this.alive = false;
                        world.explodeClone(this);
                    }
                    return dmg;
                },
            };
            this.clones.push(clone);
            this.addEffect({ type: 'ring', x: cx, y: cy, maxRadius: 36, color: '#c084fc', duration: 0.4 });
        }

        explodeClone(clone) {
            const radius = 75;
            this.addEffect({ type: 'ring', x: clone.x, y: clone.y, maxRadius: radius, color: '#c084fc', duration: 0.4 });
            const owner = clone.owner;
            if (!owner || !owner.alive) return;
            const hostiles = this.findHostilesInRadius(owner, radius);
            for (let i = 0; i < hostiles.length; i++) {
                const h = hostiles[i];
                if (ArenaSim.Utils.distSq(clone.x, clone.y, h.x, h.y) > radius * radius) continue;
                const dmg = owner.computeAttackDamage(0.55, { target: h });
                owner.dealDamageTo(h, dmg.amount, dmg.isCrit, this, 'Призрачный двойник', { isMelee: false });
                if (h.alive && h.applyBlind) {
                    h.applyBlind(1.2, 0.45);
                }
            }
        }

        getDreadAuraDebuff(entity) {
            let maxDebuff = 0;
            const rSq = 105 * 105;
            for (let i = 0; i < this.aliveCharacters.length; i++) {
                const ch = this.aliveCharacters[i];
                if (!ch.alive || ch === entity) continue;
                const lv = ch.getSkillLevel('dread_aura');
                if (lv <= 0) continue;
                if (ArenaSim.Utils.distSq(ch.x, ch.y, entity.x, entity.y) <= rSq) {
                    maxDebuff = Math.max(maxDebuff, 0.1 + 0.02 * (lv - 1));
                }
            }
            return maxDebuff;
        }

        hasActiveTrap(owner) {
            for (let i = 0; i < this.traps.length; i++) {
                if (this.traps[i].owner === owner) return true;
            }
            return false;
        }

        clearTargetsOn(hiddenCharacter) {
            for (let i = 0; i < this.aliveCharacters.length; i++) {
                if (this.aliveCharacters[i].target === hiddenCharacter) {
                    this.aliveCharacters[i].target = null;
                }
            }
            for (let i = 0; i < this.monsters.length; i++) {
                if (this.monsters[i].target === hiddenCharacter) {
                    this.monsters[i].target = null;
                }
            }
        }

        findBestActiveHealZone(seeker) {
            let best = null;
            let bestScore = -Infinity;
            const poisonCut = seeker.poisonTimer > 0 ? seeker.poisonHealCut || 0.35 : 0;
            const maxHp = seeker.getMaxHp();

            for (let i = 0; i < this.healZones.length; i++) {
                const hz = this.healZones[i];
                if (hz.cooldownRemaining > 0) continue;

                const dist = Math.hypot(hz.x - seeker.x, hz.y - seeker.y);
                const missingHp = maxHp - seeker.hp;
                const expectedHeal = Math.min(missingHp, Math.round(maxHp * hz.healPercent * (1 - poisonCut)));
                if (expectedHeal <= 0) continue;

                const insideSafe = this.isInsideSafeZone(hz.x, hz.y);
                let estStormDmg = 0;

                if (!insideSafe) {
                    estStormDmg = seeker.estimateStormTripDamage(hz.x, hz.y, this, 0.35);
                    const netGain = expectedHeal - estStormDmg;
                    const safeReserve = seeker.hp + seeker.shield - estStormDmg * 0.65;
                    if (netGain < maxHp * 0.12 || safeReserve < maxHp * 0.16) {
                        continue;
                    }
                }

                const score = expectedHeal - estStormDmg * 1.15 - dist * 0.025;
                if (score > bestScore) {
                    bestScore = score;
                    best = { zone: hz, outsideSafe: !insideSafe, estStormDmg };
                }
            }

            return best;
        }

        findBestContainerInVision(seeker) {
            if (this.containers.length === 0) return null;
            const vr = seeker.getVisionRadius();
            const rSq = vr * vr;
            let best = null;
            let bestDistSq = rSq;

            for (let i = 0; i < this.containers.length; i++) {
                const c = this.containers[i];
                const dSq = ArenaSim.Utils.distSq(seeker.x, seeker.y, c.x, c.y);
                if (dSq > bestDistSq) continue;

                const insideSafe = this.isInsideSafeZone(c.x, c.y);
                if (!insideSafe) {
                    const estStormDmg = seeker.estimateStormTripDamage(c.x, c.y, this, 0.2);
                    const maxRisk = seeker.hasSkill('storm_resilience') ? 0.34 : 0.24;
                    if (seeker.hp < seeker.getMaxHp() * 0.35 || estStormDmg >= seeker.hp * maxRisk) {
                        continue;
                    }
                }

                bestDistSq = dSq;
                best = { container: c, outsideSafe: !insideSafe };
            }

            return best;
        }

        findNearestHuntableMonster(seeker) {
            if (this.monsters.length === 0) return null;
            const vr = seeker.getVisionRadius() * 1.15;
            const rSq = vr * vr;
            let best = null;
            let bestDistSq = rSq;

            for (let i = 0; i < this.monsters.length; i++) {
                const m = this.monsters[i];
                if (!m.alive) continue;
                const dSq = ArenaSim.Utils.distSq(seeker.x, seeker.y, m.x, m.y);
                if (dSq > bestDistSq) continue;
                if (!seeker.isMonsterWorthHunting(m, this)) continue;
                bestDistSq = dSq;
                best = m;
            }
            return best;
        }

        findNearestDangerousMonster(seeker) {
            if (this.monsters.length === 0) return null;
            const vr = seeker.getVisionRadius() * 1.1;
            let best = null;
            let bestDist = Infinity;

            for (let i = 0; i < this.monsters.length; i++) {
                const m = this.monsters[i];
                if (!m.alive) continue;
                const dist = Math.hypot(m.x - seeker.x, m.y - seeker.y);
                const dangerRange = Math.max(vr, m.def.aggroRadius + 85);
                if (dist > dangerRange && m.target !== seeker) continue;
                const est = seeker.estimateMonsterFight(m);
                if (est.canKill) continue;
                if (dist < m.def.aggroRadius + 85 || m.target === seeker) {
                    if (dist < bestDist) {
                        bestDist = dist;
                        best = m;
                    }
                }
            }
            return best;
        }

        findNearestEnemyInVision(seeker) {
            const vr = seeker.getVisionRadius();
            const rSq = vr * vr;
            let best = null;
            let bestDistSq = rSq;

            for (let i = 0; i < this.aliveCharacters.length; i++) {
                const other = this.aliveCharacters[i];
                if (other === seeker || !other.alive || other.stealthTimer > 0 || (other.burrowTimer || 0) > 0) continue;
                const dx = other.x - seeker.x;
                const dy = other.y - seeker.y;
                const dSq = dx * dx + dy * dy;
                if (dSq <= bestDistSq) {
                    bestDistSq = dSq;
                    best = other;
                }
            }
            return best;
        }

        findEnemiesInRadius(seeker, radius) {
            const rSq = radius * radius;
            const list = [];
            for (let i = 0; i < this.aliveCharacters.length; i++) {
                const other = this.aliveCharacters[i];
                if (other === seeker || !other.alive || (other.burrowTimer || 0) > 0) continue;
                const dx = other.x - seeker.x;
                const dy = other.y - seeker.y;
                if (dx * dx + dy * dy <= rSq) {
                    list.push(other);
                }
            }
            return list;
        }

        findHostilesInRadius(seeker, radius) {
            const list = this.findEnemiesInRadius(seeker, radius);
            const rSq = radius * radius;
            for (let i = 0; i < this.monsters.length; i++) {
                const m = this.monsters[i];
                if (!m.alive || m === seeker) continue;
                const dx = m.x - seeker.x;
                const dy = m.y - seeker.y;
                if (dx * dx + dy * dy <= rSq) {
                    list.push(m);
                }
            }
            return list;
        }

        onMonsterDeath(monster, killer) {
            this.addEffect({
                type: 'burst',
                x: monster.x,
                y: monster.y,
                color: monster.color,
                maxRadius: 30,
                duration: 0.45,
            });

            if (killer && !killer.isMonster && killer.alive) {
                this.totalMonsterKills += 1;
                const earnedXp = killer.onMonsterKill(monster, this);
                this.logEvent(`${killer.name} одолел монстра «${monster.name}» (+${earnedXp} XP)`, 'pve', [killer.id]);
            }
        }

        onCharacterDeath(victim, killer, sourceLabel) {
            const timeText = ArenaSim.Utils.formatTime(this.elapsedTime);
            this.totalKills += 1;
            victim.placement = Math.max(2, this.totalCharacters - this.totalKills + 1);

            this.addEffect({
                type: 'burst',
                x: victim.x,
                y: victim.y,
                color: victim.color,
                maxRadius: 28,
                duration: 0.45,
            });

            if (killer && killer !== victim && !killer.isMonster) {
                killer.onKill(victim, this, sourceLabel);
                const via = sourceLabel && sourceLabel !== 'Атака' ? ` (${sourceLabel})` : '';
                victim.addHistory(timeText, `Выбыл на #${victim.placement} месте от ${killer.name}${via}`, 'zone');
                this.logEvent(`${killer.name} победил ${victim.name}${via}`, 'kill', [killer.id, victim.id]);
            } else if (sourceLabel && sourceLabel !== 'Опасная зона') {
                victim.addHistory(timeText, `Погиб от монстра «${sourceLabel}» на #${victim.placement} месте`, 'pve');
                this.logEvent(`${victim.name} пал от монстра «${sourceLabel}»`, 'pve', [victim.id]);
            } else {
                victim.addHistory(timeText, `Погиб от опасной зоны на #${victim.placement} месте`, 'zone');
                this.logEvent(`${victim.name} погиб от опасной зоны`, 'zone', [victim.id]);
            }
        }

        step(dt) {
            if (this.finished) {
                this.updateEffects(dt);
                return;
            }

            this.elapsedTime += dt;

            const prevClosed = this.zone.closed;
            if (this.zoneDuration > 0) {
                this.zone.progress = Math.min(1, this.elapsedTime / this.zoneDuration);
                this.zone.radius = Math.max(0, this.zone.initialRadius * (1 - this.zone.progress));
                if (this.zone.progress >= 1) {
                    this.zone.closed = true;
                }
            } else {
                this.zone.progress = 1;
                this.zone.radius = 0;
                this.zone.closed = true;
            }

            const milestone = Math.floor(this.zone.progress * 4);
            if (milestone > this.lastZoneMilestone && milestone < 4) {
                this.lastZoneMilestone = milestone;
                this.logEvent(`Безопасная область сузилась на ${milestone * 25}%!`, 'zone');
            }
            if (!prevClosed && this.zone.closed) {
                this.logEvent('Время вышло! Безопасная область полностью закрылась!', 'zone');
            }

            const waveMilestones = this.config.containerSpawnMilestones || [0.25, 0.5, 0.75, 1.0];
            while (
                this.containerWaveIndex < waveMilestones.length &&
                this.zone.progress >= waveMilestones[this.containerWaveIndex]
            ) {
                this.spawnSkillContainerWave(waveMilestones[this.containerWaveIndex]);
                this.containerWaveIndex += 1;
            }

            if (!this.disableMonsters && this.zone.progress < 0.75) {
                this.monsterRespawnTimer -= dt;
                if (this.monsterRespawnTimer <= 0) {
                    this.monsterRespawnTimer = this.config.monsterRespawnInterval || 75;
                    const maxMon = this.config.maxMonsterCount || 60;
                    const toSpawn = Math.min(8, maxMon - this.monsters.length);
                    for (let i = 0; i < toSpawn; i++) {
                        const biomeId = ArenaSim.Utils.pick(ArenaSim.Biomes.allIds);
                        const speciesId = ArenaSim.Monsters.pickSpeciesForBiome(biomeId);
                        this.spawnSingleMonsterInBiome(biomeId, speciesId, true);
                    }
                }
            }

            for (let i = 0; i < this.aliveCharacters.length; i++) {
                const ch = this.aliveCharacters[i];
                if (ch.alive) {
                    ch.update(dt, this);
                }
            }

            this.updateMonsters(dt);
            this.resolveSeparation();
            this.updateHealZones(dt);
            this.updateContainers(dt);
            this.updateTotems(dt);
            this.updateFireZones(dt);
            this.updateMeteors(dt);
            this.updateVortices(dt);
            this.updateDomes(dt);
            this.updateClones(dt);
            this.updateTraps(dt);
            this.updateProjectiles(dt);

            if (this.aliveCharacters.length > 0) {
                let writeIdx = 0;
                for (let i = 0; i < this.aliveCharacters.length; i++) {
                    if (this.aliveCharacters[i].alive) {
                        this.aliveCharacters[writeIdx++] = this.aliveCharacters[i];
                    }
                }
                this.aliveCharacters.length = writeIdx;
            }

            this.updateEffects(dt);

            if (this.aliveCharacters.length <= 1) {
                this.finished = true;
                this.winner = this.aliveCharacters[0] || null;
                const timeText = ArenaSim.Utils.formatTime(this.elapsedTime);
                if (this.winner) {
                    this.winner.placement = 1;
                    this.winner.addHistory(
                        timeText,
                        `Стал победителем матча! (Ур.${this.winner.level}, PvP: ${this.winner.kills}, PvE: ${this.winner.monsterKills}, урон: ${Math.round(this.winner.damageDealt)})`,
                        'win'
                    );
                    this.logEvent(
                        `ПОБЕДИТЕЛЬ: ${this.winner.name}! PvP: ${this.winner.kills}, PvE: ${this.winner.monsterKills}, уровень: ${this.winner.level}.`,
                        'win',
                        [this.winner.id]
                    );
                } else {
                    this.logEvent('Матч завершён: все бойцы пали одновременно.', 'win');
                }
            }
        }

        updateMonsters(dt) {
            for (let i = 0; i < this.monsters.length; i++) {
                const m = this.monsters[i];
                if (m.alive) {
                    m.update(dt, this);
                }
            }
            let writeIdx = 0;
            for (let i = 0; i < this.monsters.length; i++) {
                if (this.monsters[i].alive) {
                    this.monsters[writeIdx++] = this.monsters[i];
                }
            }
            this.monsters.length = writeIdx;
        }

        updateHealZones(dt) {
            const timeText = ArenaSim.Utils.formatTime(this.elapsedTime);
            for (let i = 0; i < this.healZones.length; i++) {
                const hz = this.healZones[i];
                if (hz.cooldownRemaining > 0) {
                    hz.cooldownRemaining = Math.max(0, hz.cooldownRemaining - dt);
                    continue;
                }

                for (let j = 0; j < this.aliveCharacters.length; j++) {
                    const ch = this.aliveCharacters[j];
                    const maxHp = ch.getMaxHp();
                    if (!ch.alive || ch.hp >= maxHp) continue;
                    const triggerDist = hz.radius + ch.radius;
                    if (ArenaSim.Utils.distSq(ch.x, ch.y, hz.x, hz.y) <= triggerDist * triggerDist) {
                        const amount = Math.round(maxHp * hz.healPercent);
                        const actual = ch.heal(amount);
                        hz.cooldownRemaining = hz.cooldown;
                        this.addEffect({
                            type: 'ring',
                            x: hz.x,
                            y: hz.y,
                            maxRadius: hz.radius + 32,
                            color: '#10b981',
                            duration: 0.55,
                        });
                        if (actual > 0) {
                            this.addEffect({
                                type: 'floatText',
                                x: ch.x,
                                y: ch.y - 14,
                                text: `+${actual} HP`,
                                color: '#059669',
                                duration: 0.85,
                            });
                            ch.addHistory(timeText, `Восстановил +${actual} HP в зоне лечения`, 'heal');
                            this.logEvent(`${ch.name} восстановил ${actual} HP в зоне лечения`, 'heal', [ch.id]);
                        }
                        break;
                    }
                }
            }
        }

        updateContainers(dt) {
            const maxSlots = this.config.maxSkillSlots || 5;
            const maxLevel = this.config.maxSkillLevel || 5;
            const timeText = ArenaSim.Utils.formatTime(this.elapsedTime);

            for (let i = this.containers.length - 1; i >= 0; i--) {
                const c = this.containers[i];
                c.age += dt;

                let picked = false;
                for (let j = 0; j < this.aliveCharacters.length; j++) {
                    const ch = this.aliveCharacters[j];
                    if (!ch.alive) continue;
                    const grabDist = c.radius + ch.radius + 2;
                    if (ArenaSim.Utils.distSq(ch.x, ch.y, c.x, c.y) <= grabDist * grabDist) {
                        const prevMaxHp = ch.getMaxHp();
                        const res = ArenaSim.Skills.applySkillGrant(ch, c.skillId, 'container', maxSlots, maxLevel, true, {
                            allowReplace: true,
                            zoneProgress: this.zone.progress,
                            replaceThreshold: 4,
                        });
                        const newMaxHp = ch.getMaxHp();
                        if (newMaxHp > prevMaxHp) {
                            ch.hp = Math.min(newMaxHp, ch.hp + (newMaxHp - prevMaxHp));
                        } else if (ch.hp > newMaxHp) {
                            ch.hp = newMaxHp;
                        }
                        this.addEffect({
                            type: 'ring',
                            x: c.x,
                            y: c.y,
                            maxRadius: 42,
                            color: '#06b6d4',
                            duration: 0.45,
                        });
                        if (res.action === 'acquire' && res.skill) {
                            const tag = res.skill.containerOnly ? '★ ' : '';
                            this.addEffect({
                                type: 'floatText',
                                x: ch.x,
                                y: ch.y - 16,
                                text: `+${tag}${res.skill.name}`,
                                color: res.skill.containerOnly ? '#a855f7' : '#0284c7',
                                duration: 1.05,
                            });
                            ch.addHistory(timeText, `Подобрал контейнер: получил навык «${tag}${res.skill.name}»`, 'container');
                            this.logEvent(`${ch.name} забрал контейнер: навык «${tag}${res.skill.name}»`, 'container', [ch.id]);
                        } else if (res.action === 'replace' && res.skill && res.replaced) {
                            const tag = res.skill.containerOnly ? '★ ' : '';
                            this.addEffect({
                                type: 'floatText',
                                x: ch.x,
                                y: ch.y - 16,
                                text: `⇄ ${tag}${res.skill.name}`,
                                color: res.skill.containerOnly ? '#a855f7' : '#0284c7',
                                duration: 1.05,
                            });
                            ch.addHistory(
                                timeText,
                                `Подобрал контейнер: заменил «${res.replaced.name}» (Ур.${res.replaced.level}) на «${tag}${res.skill.name}»`,
                                'container'
                            );
                            this.logEvent(
                                `${ch.name} заменил «${res.replaced.name}» на «${tag}${res.skill.name}» (контейнер)`,
                                'container',
                                [ch.id]
                            );
                        } else if (res.action === 'upgrade' && res.skill) {
                            this.addEffect({
                                type: 'floatText',
                                x: ch.x,
                                y: ch.y - 16,
                                text: `${res.skill.name} Ур.${res.skill.level}!`,
                                color: '#0284c7',
                                duration: 0.95,
                            });
                            ch.addHistory(timeText, `Подобрал контейнер: усилил «${res.skill.name}» до Ур.${res.skill.level}`, 'container');
                            this.logEvent(`${ch.name} улучшил «${res.skill.name}» до Ур.${res.skill.level} из контейнера`, 'container', [ch.id]);
                        } else {
                            const bonusHeal = Math.round(ch.getMaxHp() * 0.15);
                            const actual = ch.heal(bonusHeal);
                            ch.addHistory(timeText, `Подобрал контейнер (все навыки MAX, +${actual} HP)`, 'container');
                            this.logEvent(`${ch.name} открыл контейнер (все навыки MAX, +${actual} HP)`, 'container', [ch.id]);
                        }
                        picked = true;
                        break;
                    }
                }

                if (picked) {
                    this.containers.splice(i, 1);
                }
            }
        }

        updateTotems(dt) {
            for (let i = this.totems.length - 1; i >= 0; i--) {
                const t = this.totems[i];
                t.ttl -= dt;
                if (t.ttl <= 0 || !t.owner || !t.owner.alive) {
                    this.totems.splice(i, 1);
                    continue;
                }
                t.tickTimer -= dt;
                if (t.tickTimer <= 0) {
                    t.tickTimer = 1.0;
                    const dist = Math.hypot(t.owner.x - t.x, t.owner.y - t.y);
                    if (dist <= t.radius + t.owner.radius) {
                        const healAmt = Math.round(t.owner.getMaxHp() * t.healPctPerSec);
                        const actual = t.owner.heal(healAmt);
                        if (actual > 0) {
                            this.addEffect({
                                type: 'ring',
                                x: t.x,
                                y: t.y,
                                maxRadius: t.radius,
                                color: '#16a34a',
                                duration: 0.35,
                            });
                        }
                    }
                }
            }
        }

        updateFireZones(dt) {
            for (let i = this.fireZones.length - 1; i >= 0; i--) {
                const f = this.fireZones[i];
                f.ttl -= dt;
                if (f.ttl <= 0) {
                    this.fireZones.splice(i, 1);
                    continue;
                }
                f.tickTimer -= dt;
                if (f.tickTimer <= 0) {
                    f.tickTimer = 0.5;
                    const tickDmg = Math.max(2, Math.round(f.dps * 0.5));
                    const rSq = f.radius * f.radius;
                    const label = f.skillName || 'Огненный след';
                    for (let j = 0; j < this.aliveCharacters.length; j++) {
                        const ch = this.aliveCharacters[j];
                        if (!ch.alive || ch === f.owner || (ch.burrowTimer || 0) > 0) continue;
                        if (ArenaSim.Utils.distSq(f.x, f.y, ch.x, ch.y) <= rSq) {
                            if (f.owner && f.owner.alive) {
                                f.owner.dealDamageTo(ch, tickDmg, false, this, label, { isMelee: false });
                            } else {
                                const applied = ch.takeDamage(tickDmg, null, this, label);
                                if (f.owner && f.owner.recordDamage) f.owner.recordDamage(label, applied, false);
                            }
                        }
                    }
                    for (let j = 0; j < this.monsters.length; j++) {
                        const mon = this.monsters[j];
                        if (!mon.alive) continue;
                        if (ArenaSim.Utils.distSq(f.x, f.y, mon.x, mon.y) <= rSq) {
                            if (f.owner && f.owner.alive) {
                                f.owner.dealDamageTo(mon, tickDmg, false, this, label, { isMelee: false });
                            }
                        }
                    }
                }
            }
        }

        updateMeteors(dt) {
            for (let i = this.meteors.length - 1; i >= 0; i--) {
                const m = this.meteors[i];
                m.delay -= dt;
                if (m.delay <= 0) {
                    this.addEffect({ type: 'ring', x: m.x, y: m.y, maxRadius: m.radius + 16, color: '#f97316', duration: 0.45 });
                    this.addEffect({ type: 'burst', x: m.x, y: m.y, color: '#ef4444', maxRadius: m.radius * 0.85, duration: 0.4 });
                    if (m.owner && m.owner.alive) {
                        const rSq = m.radius * m.radius;
                        const hostiles = this.findHostilesInRadius(m.owner, m.radius + 30);
                        for (let j = 0; j < hostiles.length; j++) {
                            const h = hostiles[j];
                            if (ArenaSim.Utils.distSq(m.x, m.y, h.x, h.y) <= rSq) {
                                const dmg = m.owner.computeAttackDamage(m.dmgMult, { target: h });
                                m.owner.dealDamageTo(h, dmg.amount, dmg.isCrit, this, 'Метеоритный удар', { isMelee: false });
                            }
                        }
                        this.spawnFireZone({
                            owner: m.owner,
                            x: m.x,
                            y: m.y,
                            radius: m.radius * 0.6,
                            dps: m.craterDps,
                            ttl: 3.0,
                            tickTimer: 0.3,
                            skillName: 'Метеоритный удар',
                        });
                    }
                    this.meteors.splice(i, 1);
                }
            }
        }

        updateVortices(dt) {
            for (let i = this.vortices.length - 1; i >= 0; i--) {
                const v = this.vortices[i];
                v.ttl -= dt;
                if (v.ttl <= 0) {
                    this.vortices.splice(i, 1);
                    continue;
                }
                const rSq = v.radius * v.radius;
                const pull = 54 * dt;
                v.tickTimer -= dt;
                const doDmg = v.tickTimer <= 0;
                if (doDmg) v.tickTimer = 0.5;
                const tickDmg = Math.max(2, Math.round(v.dps * 0.5));

                for (let j = 0; j < this.aliveCharacters.length; j++) {
                    const ch = this.aliveCharacters[j];
                    if (!ch.alive || ch === v.owner) continue;
                    const dSq = ArenaSim.Utils.distSq(v.x, v.y, ch.x, ch.y);
                    if (dSq > rSq) continue;
                    const d = Math.sqrt(dSq) || 1;
                    if (d > 10 && ch.stoneTimer <= 0) {
                        ch.x = ArenaSim.Utils.clamp(ch.x + ((v.x - ch.x) / d) * pull, ch.radius, this.size - ch.radius);
                        ch.y = ArenaSim.Utils.clamp(ch.y + ((v.y - ch.y) / d) * pull, ch.radius, this.size - ch.radius);
                    }
                    ch.applySlow(0.4, 0.6, 1.15);
                    if (doDmg) {
                        if (v.owner && v.owner.alive) {
                            v.owner.dealDamageTo(ch, tickDmg, false, this, 'Гравитационная воронка', { isMelee: false });
                        } else {
                            ch.takeDamage(tickDmg, null, this, 'Гравитационная воронка');
                        }
                    }
                }

                for (let j = 0; j < this.monsters.length; j++) {
                    const mon = this.monsters[j];
                    if (!mon.alive) continue;
                    const dSq = ArenaSim.Utils.distSq(v.x, v.y, mon.x, mon.y);
                    if (dSq > rSq) continue;
                    const d = Math.sqrt(dSq) || 1;
                    if (d > 12) {
                        mon.x = ArenaSim.Utils.clamp(mon.x + ((v.x - mon.x) / d) * pull, mon.radius, this.size - mon.radius);
                        mon.y = ArenaSim.Utils.clamp(mon.y + ((v.y - mon.y) / d) * pull, mon.radius, this.size - mon.radius);
                    }
                    mon.applySlow(0.4, 0.6, 1.15);
                    if (doDmg && v.owner && v.owner.alive) {
                        v.owner.dealDamageTo(mon, tickDmg, false, this, 'Гравитационная воронка', { isMelee: false });
                    }
                }
            }
        }

        updateDomes(dt) {
            for (let i = this.domes.length - 1; i >= 0; i--) {
                const d = this.domes[i];
                d.ttl -= dt;
                if (d.ttl <= 0 || !d.owner || !d.owner.alive) {
                    this.domes.splice(i, 1);
                }
            }
        }

        updateClones(dt) {
            for (let i = this.clones.length - 1; i >= 0; i--) {
                const c = this.clones[i];
                c.ttl -= dt;
                if (!c.alive || c.ttl <= 0 || !c.owner || !c.owner.alive) {
                    if (c.alive && c.ttl <= 0) {
                        c.alive = false;
                        this.explodeClone(c);
                    }
                    this.clones.splice(i, 1);
                    continue;
                }

                if (c.attackTimer > 0) c.attackTimer -= dt;
                if (!c.target || !c.target.alive) {
                    const hostiles = this.findHostilesInRadius(c.owner, 220);
                    c.target = hostiles.length > 0 ? hostiles[0] : null;
                }

                if (c.target && c.target.alive) {
                    const dx = c.target.x - c.x;
                    const dy = c.target.y - c.y;
                    const d = Math.hypot(dx, dy) || 1;
                    const engage = c.stats.attackRange + c.radius + c.target.radius;
                    if (d <= engage) {
                        if (c.attackTimer <= 0) {
                            c.attackTimer = c.stats.attackCooldown;
                            c.owner.dealDamageTo(c.target, c.stats.attack, false, this, 'Призрачный двойник', { isMelee: true });
                        }
                    } else {
                        c.x = ArenaSim.Utils.clamp(c.x + (dx / d) * c.stats.moveSpeed * dt, c.radius, this.size - c.radius);
                        c.y = ArenaSim.Utils.clamp(c.y + (dy / d) * c.stats.moveSpeed * dt, c.radius, this.size - c.radius);
                    }
                }
            }
        }

        updateTraps(dt) {
            for (let i = this.traps.length - 1; i >= 0; i--) {
                const trap = this.traps[i];
                trap.ttl -= dt;
                if (trap.ttl <= 0) {
                    this.traps.splice(i, 1);
                    continue;
                }

                let triggered = false;
                for (let j = 0; j < this.aliveCharacters.length; j++) {
                    const target = this.aliveCharacters[j];
                    if (!target.alive || target === trap.owner) continue;
                    const hitDist = trap.radius + target.radius;
                    if (ArenaSim.Utils.distSq(trap.x, trap.y, target.x, target.y) <= hitDist * hitDist) {
                        if (trap.owner && trap.owner.alive) {
                            trap.owner.dealDamageTo(target, trap.damage, trap.isCrit, this, 'Капкан', { isMelee: false });
                        } else {
                            target.takeDamage(trap.damage, null, this, 'Капкан');
                        }
                        if (target.alive) {
                            target.applyRoot(trap.rootDuration);
                        }
                        this.addEffect({
                            type: 'ring',
                            x: trap.x,
                            y: trap.y,
                            maxRadius: 32,
                            color: trap.color,
                            duration: 0.35,
                        });
                        triggered = true;
                        break;
                    }
                }

                if (!triggered) {
                    for (let j = 0; j < this.monsters.length; j++) {
                        const mon = this.monsters[j];
                        if (!mon.alive) continue;
                        const hitDist = trap.radius + mon.radius;
                        if (ArenaSim.Utils.distSq(trap.x, trap.y, mon.x, mon.y) <= hitDist * hitDist) {
                            if (trap.owner && trap.owner.alive) {
                                trap.owner.dealDamageTo(mon, trap.damage, trap.isCrit, this, 'Капкан', { isMelee: false });
                            }
                            if (mon.alive) mon.applyRoot(trap.rootDuration);
                            this.addEffect({
                                type: 'ring',
                                x: trap.x,
                                y: trap.y,
                                maxRadius: 32,
                                color: trap.color,
                                duration: 0.35,
                            });
                            triggered = true;
                            break;
                        }
                    }
                }

                if (triggered) {
                    this.traps.splice(i, 1);
                }
            }
        }

        resolveSeparation() {
            const list = this.aliveCharacters;
            const len = list.length;
            for (let i = 0; i < len; i++) {
                const a = list[i];
                if (!a.alive) continue;
                for (let j = i + 1; j < len; j++) {
                    const b = list[j];
                    if (!b.alive) continue;
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const minDist = a.radius + b.radius + 2;
                    const dSq = dx * dx + dy * dy;
                    if (dSq < minDist * minDist) {
                        const d = Math.sqrt(dSq) || 0.01;
                        const overlap = (minDist - d) * 0.45;
                        const nx = dx / d;
                        const ny = dy / d;
                        a.x = ArenaSim.Utils.clamp(a.x - nx * overlap, a.radius, this.size - a.radius);
                        a.y = ArenaSim.Utils.clamp(a.y - ny * overlap, a.radius, this.size - a.radius);
                        b.x = ArenaSim.Utils.clamp(b.x + nx * overlap, b.radius, this.size - b.radius);
                        b.y = ArenaSim.Utils.clamp(b.y + ny * overlap, b.radius, this.size - b.radius);
                    }
                }
            }
        }

        updateProjectiles(dt) {
            for (let i = this.projectiles.length - 1; i >= 0; i--) {
                const p = this.projectiles[i];
                const stepX = p.vx * dt;
                const stepY = p.vy * dt;
                p.x += stepX;
                p.y += stepY;
                p.traveled += Math.hypot(stepX, stepY);

                let remove =
                    p.traveled >= p.maxDistance ||
                    p.x < 0 ||
                    p.x > this.size ||
                    p.y < 0 ||
                    p.y > this.size;

                if (!remove) {
                    for (let dIdx = 0; dIdx < this.domes.length; dIdx++) {
                        const dome = this.domes[dIdx];
                        if (dome.owner === p.owner) continue;
                        if (ArenaSim.Utils.distSq(p.x, p.y, dome.x, dome.y) <= dome.radius * dome.radius) {
                            this.addEffect({ type: 'ring', x: p.x, y: p.y, maxRadius: 22, color: '#22d3ee', duration: 0.25 });
                            remove = true;
                            break;
                        }
                    }
                }

                if (!remove) {
                    for (let j = 0; j < this.aliveCharacters.length; j++) {
                        const target = this.aliveCharacters[j];
                        if (!target.alive || target === p.owner || (target.burrowTimer || 0) > 0) continue;
                        const hitDist = target.radius + p.radius + 2;
                        if (ArenaSim.Utils.distSq(p.x, p.y, target.x, target.y) <= hitDist * hitDist) {
                            let hitDmg = p.damage;
                            if (p.volleyHitMap) {
                                const key = `c${target.id}`;
                                if (p.volleyHitMap[key]) {
                                    hitDmg = Math.max(1, Math.round(hitDmg * (p.repeatHitMult || 0.45)));
                                }
                                p.volleyHitMap[key] = true;
                            }
                            if (p.owner && p.owner.alive) {
                                p.owner.dealDamageTo(target, hitDmg, p.isCrit, this, p.skillName, { isMelee: false });
                            } else {
                                target.takeDamage(hitDmg, null, this, p.skillName);
                            }
                            if (target.alive && p.bleedDps > 0) {
                                target.applyBleed(p.owner, p.bleedDps, p.bleedDuration || 4.0, p.skillName || 'Кровотечение');
                            }
                            this.addEffect({
                                type: 'ring',
                                x: p.x,
                                y: p.y,
                                maxRadius: 20,
                                color: p.color,
                                duration: 0.2,
                            });
                            remove = true;
                            break;
                        }
                    }
                }

                if (!remove) {
                    for (let j = 0; j < this.monsters.length; j++) {
                        const mon = this.monsters[j];
                        if (!mon.alive) continue;
                        const hitDist = mon.radius + p.radius + 2;
                        if (ArenaSim.Utils.distSq(p.x, p.y, mon.x, mon.y) <= hitDist * hitDist) {
                            let hitDmg = p.damage;
                            if (p.volleyHitMap) {
                                const key = `m${mon.id}`;
                                if (p.volleyHitMap[key]) {
                                    hitDmg = Math.max(1, Math.round(hitDmg * (p.repeatHitMult || 0.45)));
                                }
                                p.volleyHitMap[key] = true;
                            }
                            if (p.owner && p.owner.alive) {
                                p.owner.dealDamageTo(mon, hitDmg, p.isCrit, this, p.skillName, { isMelee: false });
                            }
                            if (mon.alive && p.bleedDps > 0) {
                                mon.applyBleed(p.owner, p.bleedDps, p.bleedDuration || 4.0, p.skillName || 'Кровотечение');
                            }
                            this.addEffect({
                                type: 'ring',
                                x: p.x,
                                y: p.y,
                                maxRadius: 20,
                                color: p.color,
                                duration: 0.2,
                            });
                            remove = true;
                            break;
                        }
                    }
                }

                if (!remove) {
                    for (let j = 0; j < this.clones.length; j++) {
                        const cl = this.clones[j];
                        if (!cl.alive || cl.owner === p.owner) continue;
                        const hitDist = cl.radius + p.radius + 2;
                        if (ArenaSim.Utils.distSq(p.x, p.y, cl.x, cl.y) <= hitDist * hitDist) {
                            cl.takeDamage(p.damage, p.owner, this);
                            this.addEffect({ type: 'ring', x: p.x, y: p.y, maxRadius: 18, color: '#c084fc', duration: 0.2 });
                            remove = true;
                            break;
                        }
                    }
                }

                if (remove) {
                    this.projectiles.splice(i, 1);
                }
            }
        }

        updateEffects(dt) {
            for (let i = this.effects.length - 1; i >= 0; i--) {
                const e = this.effects[i];
                e.age += dt;
                if (e.age >= e.duration) {
                    this.effects.splice(i, 1);
                }
            }
        }

        findCharacterAt(worldX, worldY, maxScreenRadiusPx, zoom) {
            const pickRadius = Math.max(24, maxScreenRadiusPx / Math.max(zoom, 0.05));
            let best = null;
            let bestDist = pickRadius;

            for (let i = 0; i < this.aliveCharacters.length; i++) {
                const ch = this.aliveCharacters[i];
                const d = Math.hypot(ch.x - worldX, ch.y - worldY);
                if (d < bestDist) {
                    bestDist = d;
                    best = ch;
                }
            }
            return best;
        }

        findEntityAt(worldX, worldY, maxScreenRadiusPx, zoom) {
            const pickRadius = Math.max(26, maxScreenRadiusPx / Math.max(zoom, 0.05));
            let best = null;
            let bestDist = pickRadius;

            for (let i = 0; i < this.aliveCharacters.length; i++) {
                const ch = this.aliveCharacters[i];
                const d = Math.hypot(ch.x - worldX, ch.y - worldY);
                if (d < bestDist) {
                    bestDist = d;
                    best = ch;
                }
            }

            for (let i = 0; i < this.monsters.length; i++) {
                const m = this.monsters[i];
                if (!m.alive) continue;
                const d = Math.max(0, Math.hypot(m.x - worldX, m.y - worldY) - m.radius * 0.4);
                if (d < bestDist) {
                    bestDist = d;
                    best = m;
                }
            }

            return best;
        }

        getTopCharacters(limit, sortBy) {
            const mode = sortBy || 'placement';
            const sorted = this.characters.slice().sort((a, b) => {
                if (mode === 'kills') {
                    return b.kills - a.kills || b.damageDealt - a.damageDealt || (a.placement || 9999) - (b.placement || 9999);
                }
                if (mode === 'damage') {
                    return b.damageDealt - a.damageDealt || b.kills - a.kills || (a.placement || 9999) - (b.placement || 9999);
                }
                const pa = a.alive ? 1 : a.placement || 9999;
                const pb = b.alive ? 1 : b.placement || 9999;
                return pa - pb || b.kills - a.kills || b.damageDealt - a.damageDealt;
            });
            return limit && limit > 0 ? sorted.slice(0, limit) : sorted;
        }
    }

    ArenaSim.World = World;
})(window);
