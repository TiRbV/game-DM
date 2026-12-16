(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    const BIOME_DEFINITIONS = {
        fields: {
            id: 'fields',
            name: 'Поля',
            color: '#d9ebb3',
            accentColor: '#b7d484',
            badgeColor: '#65a30d',
            speedMult: 1.15,
            visionMult: 1.15,
            attackMult: 1.0,
            attackSpeedMult: 1.0,
            defenseMult: 1.0,
            shieldMult: 1.0,
            healMult: 1.0,
            critBonus: 0,
            cooldownRate: 1.0,
            zoneDamageMult: 1.0,
            poisonDamageMult: 1.0,
            dotDurationMult: 1.0,
            summary: '+15% скорость, +15% обзор',
        },
        forest: {
            id: 'forest',
            name: 'Лес',
            color: '#93c48b',
            accentColor: '#6fa46a',
            badgeColor: '#15803d',
            speedMult: 1.0,
            visionMult: 0.78,
            attackMult: 1.0,
            attackSpeedMult: 1.0,
            defenseMult: 1.0,
            shieldMult: 1.0,
            healMult: 1.15,
            critBonus: 0.1,
            cooldownRate: 1.0,
            zoneDamageMult: 1.0,
            poisonDamageMult: 1.0,
            dotDurationMult: 1.0,
            summary: '-22% обзор, +15% лечение, +10% крит',
        },
        mountains: {
            id: 'mountains',
            name: 'Горы',
            color: '#cbd5e1',
            accentColor: '#94a3b8',
            badgeColor: '#475569',
            speedMult: 0.82,
            visionMult: 1.15,
            attackMult: 1.0,
            attackSpeedMult: 1.0,
            defenseMult: 1.25,
            shieldMult: 1.0,
            healMult: 1.0,
            critBonus: 0,
            cooldownRate: 1.0,
            zoneDamageMult: 1.0,
            poisonDamageMult: 1.0,
            dotDurationMult: 1.0,
            summary: '-18% скорость, +25% защита, +15% обзор',
        },
        water: {
            id: 'water',
            name: 'Вода',
            color: '#93d5f6',
            accentColor: '#60b6e8',
            badgeColor: '#0284c7',
            speedMult: 0.72,
            visionMult: 1.0,
            attackMult: 1.0,
            attackSpeedMult: 1.0,
            defenseMult: 1.0,
            shieldMult: 1.0,
            healMult: 1.0,
            critBonus: 0,
            cooldownRate: 1.2,
            zoneDamageMult: 0.75,
            poisonDamageMult: 0.75,
            dotDurationMult: 1.0,
            summary: '-28% скорость, +20% откат навыков, -25% урон зоны/яда',
        },
        desert: {
            id: 'desert',
            name: 'Пустыня',
            color: '#f3d59b',
            accentColor: '#dfb466',
            badgeColor: '#d97706',
            speedMult: 1.0,
            visionMult: 1.1,
            attackMult: 1.18,
            attackSpeedMult: 1.0,
            defenseMult: 1.0,
            shieldMult: 1.0,
            healMult: 0.8,
            critBonus: 0,
            cooldownRate: 1.0,
            zoneDamageMult: 1.0,
            poisonDamageMult: 1.0,
            dotDurationMult: 1.0,
            summary: '+18% атака, +10% обзор, -20% лечение',
        },
        ice: {
            id: 'ice',
            name: 'Ледники',
            color: '#dbeafe',
            accentColor: '#bfdbfe',
            badgeColor: '#38bdf8',
            speedMult: 0.85,
            visionMult: 1.0,
            attackMult: 1.0,
            attackSpeedMult: 0.88,
            defenseMult: 1.18,
            shieldMult: 1.2,
            healMult: 1.0,
            critBonus: 0,
            cooldownRate: 1.0,
            zoneDamageMult: 1.0,
            poisonDamageMult: 1.0,
            dotDurationMult: 0.8,
            summary: '-15% скор., -12% темп атак, +18% защ., +20% щиты, -20% DoT',
        },
    };

    const BIOME_IDS = Object.keys(BIOME_DEFINITIONS);

    class BiomeMap {
        constructor(worldSize) {
            this.worldSize = worldSize;
            this.gridRes = 120;
            this.cellSize = worldSize / this.gridRes;
            this.grid = new Array(this.gridRes * this.gridRes);
            this.cellsByBiome = {
                fields: [],
                forest: [],
                mountains: [],
                water: [],
                desert: [],
                ice: [],
            };
            this.canvas = document.createElement('canvas');
            this.canvas.width = 960;
            this.canvas.height = 960;
            this.generate();
        }

        generate() {
            const { Utils } = ArenaSim;
            const seeds = [];
            const shuffled = BIOME_IDS.slice().sort(() => Math.random() - 0.5);
            const sectors = [
                [0.2, 0.22],
                [0.5, 0.2],
                [0.8, 0.22],
                [0.2, 0.78],
                [0.5, 0.8],
                [0.8, 0.78],
            ];

            for (let i = 0; i < 6; i++) {
                seeds.push({
                    biome: shuffled[i],
                    x: sectors[i][0] + Utils.rand(-0.06, 0.06),
                    y: sectors[i][1] + Utils.rand(-0.06, 0.06),
                    weight: 1.02,
                });
            }

            seeds.push({
                biome: 'fields',
                x: 0.5 + Utils.rand(-0.06, 0.06),
                y: 0.5 + Utils.rand(-0.06, 0.06),
                weight: 0.88,
            });

            for (let i = 0; i < 6; i++) {
                seeds.push({
                    biome: BIOME_IDS[i % BIOME_IDS.length],
                    x: Utils.rand(0.12, 0.88),
                    y: Utils.rand(0.12, 0.88),
                    weight: Utils.rand(0.75, 0.96),
                });
            }

            const phaseA = Utils.rand(0, Math.PI * 2);
            const phaseB = Utils.rand(0, Math.PI * 2);
            const phaseC = Utils.rand(0, Math.PI * 2);

            for (let i = 0; i < BIOME_IDS.length; i++) {
                this.cellsByBiome[BIOME_IDS[i]] = [];
            }

            for (let gy = 0; gy < this.gridRes; gy++) {
                const ny = (gy + 0.5) / this.gridRes;
                for (let gx = 0; gx < this.gridRes; gx++) {
                    const nx = (gx + 0.5) / this.gridRes;
                    const wx =
                        nx +
                        0.05 * Math.sin(ny * 11 + phaseA) +
                        0.028 * Math.cos(nx * 17 + ny * 9 + phaseB);
                    const wy =
                        ny +
                        0.05 * Math.cos(nx * 11 + phaseC) +
                        0.028 * Math.sin(ny * 15 - nx * 8 + phaseA);

                    let bestBiome = 'fields';
                    let bestDist = Infinity;

                    for (let s = 0; s < seeds.length; s++) {
                        const seed = seeds[s];
                        const d = Math.hypot(wx - seed.x, wy - seed.y) / seed.weight;
                        if (d < bestDist) {
                            bestDist = d;
                            bestBiome = seed.biome;
                        }
                    }

                    const idx = gy * this.gridRes + gx;
                    this.grid[idx] = bestBiome;
                    this.cellsByBiome[bestBiome].push({
                        x: (gx + 0.5) * this.cellSize,
                        y: (gy + 0.5) * this.cellSize,
                    });
                }
            }

            this.bakeCanvas();
        }

        bakeCanvas() {
            const ctx = this.canvas.getContext('2d');
            const w = this.canvas.width;
            const h = this.canvas.height;
            const stepX = w / this.gridRes;
            const stepY = h / this.gridRes;

            for (let gy = 0; gy < this.gridRes; gy++) {
                for (let gx = 0; gx < this.gridRes; gx++) {
                    const id = this.grid[gy * this.gridRes + gx];
                    const def = BIOME_DEFINITIONS[id];
                    ctx.fillStyle = def.color;
                    ctx.fillRect(
                        Math.floor(gx * stepX),
                        Math.floor(gy * stepY),
                        Math.ceil(stepX) + 1,
                        Math.ceil(stepY) + 1
                    );
                }
            }

            ctx.save();
            for (let gy = 1; gy < this.gridRes - 1; gy += 3) {
                for (let gx = 1; gx < this.gridRes - 1; gx += 3) {
                    const id = this.grid[gy * this.gridRes + gx];
                    const px = (gx + 0.5) * stepX;
                    const py = (gy + 0.5) * stepY;
                    const jitterX = (((gx * 37 + gy * 17) % 9) - 4) * 1.4;
                    const jitterY = (((gx * 19 + gy * 41) % 9) - 4) * 1.4;
                    const cx = px + jitterX;
                    const cy = py + jitterY;

                    if (id === 'forest') {
                        ctx.fillStyle = 'rgba(45, 106, 60, 0.34)';
                        ctx.beginPath();
                        ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillStyle = 'rgba(74, 145, 84, 0.45)';
                        ctx.beginPath();
                        ctx.arc(cx - 1.5, cy - 1.5, 3.2, 0, Math.PI * 2);
                        ctx.fill();
                    } else if (id === 'mountains') {
                        ctx.fillStyle = 'rgba(100, 116, 139, 0.38)';
                        ctx.beginPath();
                        ctx.moveTo(cx, cy - 6.5);
                        ctx.lineTo(cx + 6.5, cy + 5);
                        ctx.lineTo(cx - 6.5, cy + 5);
                        ctx.closePath();
                        ctx.fill();
                        ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
                        ctx.beginPath();
                        ctx.moveTo(cx, cy - 6.5);
                        ctx.lineTo(cx + 2.4, cy - 2);
                        ctx.lineTo(cx - 2.4, cy - 2);
                        ctx.closePath();
                        ctx.fill();
                    } else if (id === 'water') {
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.arc(cx, cy, 4.5, 0.2, Math.PI - 0.2);
                        ctx.stroke();
                    } else if (id === 'fields') {
                        ctx.strokeStyle = 'rgba(132, 169, 64, 0.32)';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(cx - 3, cy + 2);
                        ctx.lineTo(cx - 1, cy - 3);
                        ctx.moveTo(cx + 1, cy + 2);
                        ctx.lineTo(cx + 3, cy - 2);
                        ctx.stroke();
                    } else if (id === 'desert') {
                        ctx.strokeStyle = 'rgba(180, 120, 42, 0.34)';
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.arc(cx, cy + 2, 5.5, Math.PI + 0.35, -0.35);
                        ctx.stroke();
                        if ((gx + gy) % 4 === 0) {
                            ctx.fillStyle = 'rgba(101, 163, 13, 0.42)';
                            ctx.fillRect(cx - 1, cy - 4, 2, 6);
                        }
                    } else if (id === 'ice') {
                        ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
                        ctx.lineWidth = 1.1;
                        ctx.beginPath();
                        ctx.moveTo(cx - 4, cy);
                        ctx.lineTo(cx + 4, cy);
                        ctx.moveTo(cx, cy - 4);
                        ctx.lineTo(cx, cy + 4);
                        ctx.moveTo(cx - 2.6, cy - 2.6);
                        ctx.lineTo(cx + 2.6, cy + 2.6);
                        ctx.stroke();
                    }
                }
            }
            ctx.restore();
        }

        getBiomeIdAt(x, y) {
            const gx = ArenaSim.Utils.clamp(Math.floor(x / this.cellSize), 0, this.gridRes - 1);
            const gy = ArenaSim.Utils.clamp(Math.floor(y / this.cellSize), 0, this.gridRes - 1);
            return this.grid[gy * this.gridRes + gx] || 'fields';
        }

        getBiomeAt(x, y) {
            return BIOME_DEFINITIONS[this.getBiomeIdAt(x, y)] || BIOME_DEFINITIONS.fields;
        }

        pickRandomPointInBiome(biomeId, predicate) {
            const cells = this.cellsByBiome[biomeId];
            if (!cells || cells.length === 0) {
                return {
                    x: ArenaSim.Utils.rand(140, this.worldSize - 140),
                    y: ArenaSim.Utils.rand(140, this.worldSize - 140),
                };
            }
            for (let attempt = 0; attempt < 35; attempt++) {
                const cell = ArenaSim.Utils.pick(cells);
                const x = ArenaSim.Utils.clamp(
                    cell.x + ArenaSim.Utils.rand(-this.cellSize * 0.4, this.cellSize * 0.4),
                    90,
                    this.worldSize - 90
                );
                const y = ArenaSim.Utils.clamp(
                    cell.y + ArenaSim.Utils.rand(-this.cellSize * 0.4, this.cellSize * 0.4),
                    90,
                    this.worldSize - 90
                );
                if (!predicate || predicate(x, y)) {
                    return { x, y };
                }
            }
            return null;
        }
    }

    ArenaSim.Biomes = {
        definitions: BIOME_DEFINITIONS,
        allIds: BIOME_IDS,
        BiomeMap,
    };
})(window);
