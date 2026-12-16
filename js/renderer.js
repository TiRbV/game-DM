(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    class Renderer {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.dpr = Math.min(window.devicePixelRatio || 1, 2);
            this.width = 0;
            this.height = 0;

            this.camera = {
                x: 3000,
                y: 3000,
                zoom: 0.14,
            };

            this.options = {
                showAllVision: false,
                showGrid: true,
                showEffects: true,
                showHpBars: true,
            };

            this.resize();
        }

        resize() {
            const rect = this.canvas.parentElement.getBoundingClientRect();
            this.width = Math.max(200, Math.floor(rect.width));
            this.height = Math.max(200, Math.floor(rect.height));
            this.dpr = Math.min(window.devicePixelRatio || 1, 2);

            this.canvas.width = Math.floor(this.width * this.dpr);
            this.canvas.height = Math.floor(this.height * this.dpr);
            this.canvas.style.width = `${this.width}px`;
            this.canvas.style.height = `${this.height}px`;
        }

        fitWorld(worldSize) {
            const padding = 30;
            const availW = Math.max(100, this.width - padding * 2);
            const availH = Math.max(100, this.height - padding * 2);
            this.camera.zoom = Math.min(availW / worldSize, availH / worldSize);
            this.camera.x = worldSize / 2;
            this.camera.y = worldSize / 2;
        }

        screenToWorld(screenX, screenY) {
            const wx = (screenX - this.width / 2) / this.camera.zoom + this.camera.x;
            const wy = (screenY - this.height / 2) / this.camera.zoom + this.camera.y;
            return { x: wx, y: wy };
        }

        zoomAt(screenX, screenY, factor) {
            const before = this.screenToWorld(screenX, screenY);
            const minZoom = Math.min(this.width, this.height) / 10500;
            const maxZoom = 2.6;
            this.camera.zoom = ArenaSim.Utils.clamp(this.camera.zoom * factor, minZoom, maxZoom);
            const after = this.screenToWorld(screenX, screenY);
            this.camera.x += before.x - after.x;
            this.camera.y += before.y - after.y;
        }

        panByScreenDelta(dx, dy) {
            this.camera.x -= dx / this.camera.zoom;
            this.camera.y -= dy / this.camera.zoom;
        }

        render(world, selectedEntity) {
            const selectedCharacter = selectedEntity && !selectedEntity.isMonster ? selectedEntity : null;
            const selectedMonster = selectedEntity && selectedEntity.isMonster ? selectedEntity : null;
            const ctx = this.ctx;
            ctx.save();
            ctx.scale(this.dpr, this.dpr);

            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, this.width, this.height);

            ctx.translate(this.width / 2, this.height / 2);
            ctx.scale(this.camera.zoom, this.camera.zoom);
            ctx.translate(-this.camera.x, -this.camera.y);

            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
            ctx.shadowBlur = 24 / this.camera.zoom;
            ctx.fillStyle = '#d9ebb3';
            ctx.fillRect(0, 0, world.size, world.size);
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, world.size, world.size);
            ctx.clip();

            if (world.biomeMap && world.biomeMap.canvas) {
                ctx.drawImage(world.biomeMap.canvas, 0, 0, world.size, world.size);
            }

            if (this.options.showGrid) {
                this.drawGrid(ctx, world.size);
            }

            this.drawHealZones(ctx, world);
            this.drawContainers(ctx, world);
            this.drawTotems(ctx, world);
            this.drawFireZones(ctx, world);
            this.drawVortices(ctx, world);
            this.drawMeteors(ctx, world);
            this.drawDomes(ctx, world);
            this.drawTraps(ctx, world);
            this.drawZoneOverlay(ctx, world);
            this.drawVisionRadii(ctx, world, selectedCharacter);

            if (selectedMonster && selectedMonster.alive) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(selectedMonster.x, selectedMonster.y, selectedMonster.def.aggroRadius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(217, 119, 6, 0.8)';
                ctx.lineWidth = 2 / this.camera.zoom;
                ctx.setLineDash([7 / this.camera.zoom, 5 / this.camera.zoom]);
                ctx.stroke();
                ctx.setLineDash([]);

                if (selectedMonster.target && selectedMonster.target.alive) {
                    ctx.beginPath();
                    ctx.setLineDash([6 / this.camera.zoom, 4 / this.camera.zoom]);
                    ctx.moveTo(selectedMonster.x, selectedMonster.y);
                    ctx.lineTo(selectedMonster.target.x, selectedMonster.target.y);
                    ctx.strokeStyle = 'rgba(220, 38, 38, 0.78)';
                    ctx.lineWidth = 2 / this.camera.zoom;
                    ctx.stroke();
                }
                ctx.restore();
            }

            if (selectedCharacter && selectedCharacter.alive) {
                const focusTarget =
                    selectedCharacter.state === 'hunting' && selectedCharacter.monsterTarget && selectedCharacter.monsterTarget.alive
                        ? selectedCharacter.monsterTarget
                        : selectedCharacter.target && selectedCharacter.target.alive
                        ? selectedCharacter.target
                        : null;
                if (focusTarget) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.setLineDash([7 / this.camera.zoom, 5 / this.camera.zoom]);
                    ctx.moveTo(selectedCharacter.x, selectedCharacter.y);
                    ctx.lineTo(focusTarget.x, focusTarget.y);
                    ctx.strokeStyle = focusTarget.isMonster ? 'rgba(217, 119, 6, 0.8)' : 'rgba(220, 38, 38, 0.72)';
                    ctx.lineWidth = 2 / this.camera.zoom;
                    ctx.stroke();
                    ctx.restore();
                }
            }

            if (this.options.showEffects) {
                this.drawEffects(ctx, world);
            }

            this.drawMonsters(ctx, world, selectedMonster);
            this.drawClones(ctx, world);
            this.drawProjectiles(ctx, world);
            this.drawCharacters(ctx, world, selectedCharacter);

            ctx.restore();

            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2.5 / this.camera.zoom;
            ctx.strokeRect(0, 0, world.size, world.size);

            ctx.restore();
        }

        drawGrid(ctx, size) {
            const step = 600;
            ctx.beginPath();
            for (let x = step; x < size; x += step) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, size);
            }
            for (let y = step; y < size; y += step) {
                ctx.moveTo(0, y);
                ctx.lineTo(size, y);
            }
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
            ctx.lineWidth = 1 / this.camera.zoom;
            ctx.stroke();
        }

        drawHealZones(ctx, world) {
            for (let i = 0; i < world.healZones.length; i++) {
                const hz = world.healZones[i];
                const ready = hz.cooldownRemaining <= 0;

                ctx.save();
                ctx.beginPath();
                ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
                ctx.fillStyle = ready ? 'rgba(16, 185, 129, 0.25)' : 'rgba(100, 116, 139, 0.22)';
                ctx.fill();

                ctx.strokeStyle = ready ? 'rgba(5, 150, 105, 0.92)' : 'rgba(71, 85, 105, 0.6)';
                ctx.lineWidth = Math.max(2.5, 2 / this.camera.zoom);
                ctx.stroke();

                if (ready) {
                    const arm = hz.radius * 0.36;
                    const thick = Math.max(8, hz.radius * 0.18);
                    ctx.fillStyle = '#047857';
                    ctx.fillRect(hz.x - arm, hz.y - thick / 2, arm * 2, thick);
                    ctx.fillRect(hz.x - thick / 2, hz.y - arm, thick, arm * 2);
                } else {
                    const progress = 1 - hz.cooldownRemaining / hz.cooldown;
                    ctx.beginPath();
                    ctx.arc(hz.x, hz.y, hz.radius - 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
                    ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
                    ctx.lineWidth = Math.max(3.5, 3 / this.camera.zoom);
                    ctx.stroke();

                    ctx.font = `700 ${Math.round(Math.max(22, 11 / this.camera.zoom))}px system-ui, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#1e293b';
                    ctx.fillText(`${Math.ceil(hz.cooldownRemaining)}с`, hz.x, hz.y);
                }

                ctx.restore();
            }
        }

        drawContainers(ctx, world) {
            for (let i = 0; i < world.containers.length; i++) {
                const c = world.containers[i];
                const pulse = 0.5 + 0.5 * Math.sin(c.age * 4.5 + c.id);
                const r = c.radius;
                const isUnique = Boolean(c.isUnique);

                ctx.save();
                ctx.beginPath();
                ctx.arc(c.x, c.y, r + (isUnique ? 10 : 7) + pulse * 6, 0, Math.PI * 2);
                ctx.fillStyle = isUnique
                    ? `rgba(168, 85, 247, ${(0.2 + pulse * 0.14).toFixed(2)})`
                    : `rgba(245, 158, 11, ${(0.14 + pulse * 0.1).toFixed(2)})`;
                ctx.fill();
                ctx.strokeStyle = isUnique ? 'rgba(168, 85, 247, 0.92)' : 'rgba(217, 119, 6, 0.8)';
                ctx.lineWidth = Math.max(isUnique ? 2.6 : 2, 1.6 / this.camera.zoom);
                ctx.stroke();

                ctx.translate(c.x, c.y);
                ctx.rotate(Math.PI / 4);
                const box = r * 1.15;
                ctx.fillStyle = isUnique ? '#a855f7' : '#fbbf24';
                ctx.fillRect(-box / 2, -box / 2, box, box);
                ctx.strokeStyle = isUnique ? '#fbbf24' : '#78350f';
                ctx.lineWidth = Math.max(2.6, 1.9 / this.camera.zoom);
                ctx.strokeRect(-box / 2, -box / 2, box, box);

                const inner = box * 0.44;
                ctx.fillStyle = isUnique ? '#fef08a' : c.color || '#ffffff';
                ctx.fillRect(-inner / 2, -inner / 2, inner, inner);

                ctx.restore();
            }
        }

        drawMonsters(ctx, world, selectedMonster) {
            const list = world.monsters;
            const showNames = this.camera.zoom > 0.32;

            for (let i = 0; i < list.length; i++) {
                const m = list[i];
                if (!m.alive) continue;
                const r = m.radius;
                const isSelected = m === selectedMonster;

                ctx.save();
                if (isSelected) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, r + 10, 0, Math.PI * 2);
                    ctx.strokeStyle = '#f59e0b';
                    ctx.lineWidth = Math.max(3.2, 2.6 / this.camera.zoom);
                    ctx.stroke();
                } else if (m.tier === 3) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, r + 7, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
                    ctx.lineWidth = Math.max(2.5, 2 / this.camera.zoom);
                    ctx.stroke();
                }

                ctx.fillStyle = m.hitFlash > 0 ? '#ef4444' : m.color;
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = Math.max(2, 1.4 / this.camera.zoom);

                ctx.beginPath();
                if (m.tier === 1) {
                    ctx.moveTo(m.x, m.y - r * 1.15);
                    ctx.lineTo(m.x + r * 1.05, m.y + r * 0.9);
                    ctx.lineTo(m.x - r * 1.05, m.y + r * 0.9);
                    ctx.closePath();
                } else if (m.tier === 2) {
                    for (let k = 0; k < 6; k++) {
                        const a = (Math.PI / 3) * k - Math.PI / 6;
                        const px = m.x + Math.cos(a) * r * 1.1;
                        const py = m.y + Math.sin(a) * r * 1.1;
                        if (k === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.closePath();
                } else {
                    for (let k = 0; k < 12; k++) {
                        const a = (Math.PI / 6) * k - Math.PI / 2;
                        const rad = k % 2 === 0 ? r * 1.25 : r * 0.72;
                        const px = m.x + Math.cos(a) * rad;
                        const py = m.y + Math.sin(a) * rad;
                        if (k === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.closePath();
                }
                ctx.fill();
                ctx.stroke();

                if (m.shield > 0) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, r + 6, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
                    ctx.lineWidth = Math.max(2.6, 2.2 / this.camera.zoom);
                    ctx.stroke();
                }

                if (m.stunTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, r + 4, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(168, 162, 158, 0.95)';
                    ctx.lineWidth = Math.max(3, 2.4 / this.camera.zoom);
                    ctx.stroke();
                }

                if (m.tier >= 2) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, r * 0.3, 0, Math.PI * 2);
                    ctx.fillStyle = m.tier === 3 ? '#fbbf24' : '#e2e8f0';
                    ctx.fill();
                }

                if (this.options.showHpBars && (m.hp < m.stats.maxHp || m.tier === 3)) {
                    const barW = Math.max(28, r * 3.1);
                    const barH = 4.5;
                    const bx = m.x - barW / 2;
                    const by = m.y - r - 12;
                    const ratio = ArenaSim.Utils.clamp(m.hp / m.stats.maxHp, 0, 1);

                    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
                    ctx.fillStyle = m.tier === 3 ? '#f59e0b' : '#fb7185';
                    ctx.fillRect(bx, by, barW * ratio, barH);
                }

                if (showNames) {
                    ctx.font = `700 ${Math.round(11 / Math.max(0.35, Math.min(this.camera.zoom, 1.1)))}px system-ui, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#0f172a';
                    ctx.fillText(m.name, m.x, m.y + r + 15 / Math.max(0.4, Math.min(this.camera.zoom, 1.1)));
                }

                ctx.restore();
            }
        }

        drawTotems(ctx, world) {
            for (let i = 0; i < world.totems.length; i++) {
                const t = world.totems[i];
                ctx.save();
                ctx.beginPath();
                ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(22, 163, 74, 0.14)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(22, 163, 74, 0.75)';
                ctx.lineWidth = Math.max(1.8, 1.5 / this.camera.zoom);
                ctx.setLineDash([6, 4]);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.beginPath();
                ctx.arc(t.x, t.y, 8, 0, Math.PI * 2);
                ctx.fillStyle = '#16a34a';
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }
        }

        drawFireZones(ctx, world) {
            for (let i = 0; i < world.fireZones.length; i++) {
                const f = world.fireZones[i];
                const alpha = ArenaSim.Utils.clamp(f.ttl / 3.0, 0.2, 0.85);
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(234, 88, 12, 0.28)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
                ctx.lineWidth = Math.max(1.8, 1.4 / this.camera.zoom);
                ctx.stroke();
                ctx.restore();
            }
        }

        drawVortices(ctx, world) {
            for (let i = 0; i < world.vortices.length; i++) {
                const v = world.vortices[i];
                const spin = (v.maxTtl - v.ttl) * 5;
                ctx.save();
                ctx.beginPath();
                ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(124, 58, 237, 0.16)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(124, 58, 237, 0.82)';
                ctx.lineWidth = Math.max(2, 1.6 / this.camera.zoom);
                ctx.setLineDash([10, 6]);
                ctx.lineDashOffset = -spin * 12;
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.beginPath();
                ctx.arc(v.x, v.y, v.radius * 0.45, spin, spin + Math.PI * 1.4);
                ctx.strokeStyle = 'rgba(192, 132, 252, 0.9)';
                ctx.lineWidth = 2.5;
                ctx.stroke();
                ctx.restore();
            }
        }

        drawMeteors(ctx, world) {
            for (let i = 0; i < world.meteors.length; i++) {
                const m = world.meteors[i];
                const p = 1 - ArenaSim.Utils.clamp(m.delay / m.maxDelay, 0, 1);
                ctx.save();
                ctx.beginPath();
                ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(239, 68, 68, ${(0.12 + p * 0.22).toFixed(2)})`;
                ctx.fill();
                ctx.strokeStyle = 'rgba(249, 115, 22, 0.92)';
                ctx.lineWidth = Math.max(2.2, 1.8 / this.camera.zoom);
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(m.x, m.y, m.radius * (1 - p * 0.85), 0, Math.PI * 2);
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 2.2;
                ctx.stroke();
                ctx.restore();
            }
        }

        drawDomes(ctx, world) {
            for (let i = 0; i < world.domes.length; i++) {
                const d = world.domes[i];
                ctx.save();
                ctx.beginPath();
                ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(34, 211, 238, 0.95)';
                ctx.lineWidth = Math.max(3, 2.2 / this.camera.zoom);
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(d.x, d.y, d.radius - 6, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.restore();
            }
        }

        drawClones(ctx, world) {
            for (let i = 0; i < world.clones.length; i++) {
                const cl = world.clones[i];
                if (!cl.alive) continue;
                ctx.save();
                ctx.globalAlpha = 0.65;
                ctx.beginPath();
                ctx.arc(cl.x, cl.y, cl.radius + 5, 0, Math.PI * 2);
                ctx.strokeStyle = '#c084fc';
                ctx.lineWidth = 2;
                ctx.setLineDash([4, 3]);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.beginPath();
                ctx.arc(cl.x, cl.y, cl.radius, 0, Math.PI * 2);
                ctx.fillStyle = cl.color;
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.6;
                ctx.stroke();
                ctx.restore();
            }
        }

        drawTraps(ctx, world) {
            for (let i = 0; i < world.traps.length; i++) {
                const trap = world.traps[i];
                ctx.save();
                ctx.beginPath();
                ctx.arc(trap.x, trap.y, trap.radius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(161, 98, 7, 0.16)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(161, 98, 7, 0.8)';
                ctx.lineWidth = Math.max(1.8, 1.4 / this.camera.zoom);
                ctx.setLineDash([4, 3]);
                ctx.stroke();
                ctx.setLineDash([]);

                const d = 6;
                ctx.beginPath();
                ctx.moveTo(trap.x - d, trap.y - d);
                ctx.lineTo(trap.x + d, trap.y + d);
                ctx.moveTo(trap.x + d, trap.y - d);
                ctx.lineTo(trap.x - d, trap.y + d);
                ctx.stroke();
                ctx.restore();
            }
        }

        drawZoneOverlay(ctx, world) {
            const z = world.zone;

            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, world.size, world.size);
            if (z.radius > 0.5) {
                ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2, true);
            }
            ctx.fillStyle = z.closed ? 'rgba(220, 38, 38, 0.28)' : 'rgba(239, 68, 68, 0.18)';
            ctx.fill('evenodd');

            if (z.radius > 0.5) {
                ctx.beginPath();
                ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(220, 38, 38, 0.9)';
                ctx.lineWidth = Math.max(4, 2.5 / this.camera.zoom);
                ctx.stroke();
            }

            ctx.beginPath();
            const cross = Math.max(14, 8 / this.camera.zoom);
            ctx.moveTo(z.x - cross, z.y);
            ctx.lineTo(z.x + cross, z.y);
            ctx.moveTo(z.x, z.y - cross);
            ctx.lineTo(z.x, z.y + cross);
            ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
            ctx.lineWidth = Math.max(2, 1.5 / this.camera.zoom);
            ctx.stroke();

            ctx.restore();
        }

        drawVisionRadii(ctx, world, selectedCharacter) {
            if (this.options.showAllVision) {
                ctx.save();
                ctx.lineWidth = 1 / this.camera.zoom;
                for (let i = 0; i < world.aliveCharacters.length; i++) {
                    const ch = world.aliveCharacters[i];
                    if (ch === selectedCharacter) continue;
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.getVisionRadius(), 0, Math.PI * 2);
                    ctx.strokeStyle = ch.state === 'fighting' || ch.state === 'pursuing'
                        ? 'rgba(239, 68, 68, 0.24)'
                        : 'rgba(30, 58, 138, 0.18)';
                    ctx.stroke();
                }
                ctx.restore();
            }

            if (selectedCharacter && selectedCharacter.alive) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(selectedCharacter.x, selectedCharacter.y, selectedCharacter.getVisionRadius(), 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(37, 99, 235, 0.78)';
                ctx.lineWidth = 2 / this.camera.zoom;
                ctx.setLineDash([7 / this.camera.zoom, 5 / this.camera.zoom]);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.beginPath();
                ctx.arc(
                    selectedCharacter.x,
                    selectedCharacter.y,
                    selectedCharacter.stats.attackRange + selectedCharacter.radius,
                    0,
                    Math.PI * 2
                );
                ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
                ctx.lineWidth = 1.4 / this.camera.zoom;
                ctx.stroke();
                ctx.restore();
            }
        }

        drawProjectiles(ctx, world) {
            for (let i = 0; i < world.projectiles.length; i++) {
                const p = world.projectiles[i];
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius + 1, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.fill();
            }
        }

        drawCharacters(ctx, world, selectedCharacter) {
            const list = world.aliveCharacters;
            const showDetailedBars = this.options.showHpBars;

            for (let i = 0; i < list.length; i++) {
                const ch = list[i];
                const isSelected = ch === selectedCharacter;
                const maxHp = ch.getMaxHp();

                ctx.save();
                if (ch.burrowTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 7, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(180, 83, 9, 0.28)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(180, 83, 9, 0.9)';
                    ctx.lineWidth = 2.4;
                    ctx.setLineDash([4, 3]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.restore();
                    continue;
                }

                if (ch.stealthTimer > 0) {
                    ctx.globalAlpha = 0.35;
                }

                if (ch.hasSkill('dread_aura')) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, 110, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(190, 18, 60, 0.25)';
                    ctx.lineWidth = Math.max(1.5, 1.2 / this.camera.zoom);
                    ctx.stroke();
                }

                if (ch.shield > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 5, 0, Math.PI * 2);
                    ctx.strokeStyle = ch.hasFrostShield ? 'rgba(56, 189, 248, 0.98)' : 'rgba(6, 182, 212, 0.9)';
                    ctx.lineWidth = ch.hasFrostShield ? 3.2 : 2.6;
                    ctx.stroke();
                }

                if (ch.stunTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 7, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(168, 162, 158, 0.95)';
                    ctx.lineWidth = 3.2;
                    ctx.stroke();
                }

                if (ch.stoneTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 6.5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(100, 116, 139, 0.95)';
                    ctx.lineWidth = 3.2;
                    ctx.stroke();
                }

                if (ch.markTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 7.5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(225, 29, 72, 0.92)';
                    ctx.lineWidth = 2;
                    ctx.setLineDash([4, 3]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }

                if (ch.slowTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 3.5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
                    ctx.lineWidth = 2.2;
                    ctx.stroke();
                }

                if (ch.poisonTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 6, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(101, 163, 13, 0.9)';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }

                if (ch.rootTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 5.5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(161, 98, 7, 0.95)';
                    ctx.lineWidth = 2.8;
                    ctx.stroke();
                }

                if (isSelected) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 9, 0, Math.PI * 2);
                    ctx.strokeStyle = '#1d4ed8';
                    ctx.lineWidth = Math.max(3, 2.5 / this.camera.zoom);
                    ctx.stroke();
                } else if (ch.kills >= 3 || ch.getEquippedCount() >= 3) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, ch.radius + 4, 0, Math.PI * 2);
                    ctx.strokeStyle = '#eab308';
                    ctx.lineWidth = 2.2;
                    ctx.stroke();
                }

                ctx.beginPath();
                ctx.arc(ch.x, ch.y, ch.radius, 0, Math.PI * 2);
                ctx.fillStyle = ch.hitFlash > 0 ? '#ef4444' : ch.color;
                ctx.fill();
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = Math.max(1.8, (isSelected ? 2.4 : 1.3) / Math.max(0.4, this.camera.zoom));
                ctx.stroke();

                if (showDetailedBars && (ch.hp < maxHp || isSelected)) {
                    const barW = Math.max(26, ch.radius * 3.1);
                    const barH = 4.5;
                    const bx = ch.x - barW / 2;
                    const by = ch.y - ch.radius - 11;
                    const hpRatio = ArenaSim.Utils.clamp(ch.hp / maxHp, 0, 1);

                    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

                    ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
                    ctx.fillRect(bx, by, barW * hpRatio, barH);
                }

                ctx.restore();
            }
        }

        drawEffects(ctx, world) {
            for (let i = 0; i < world.effects.length; i++) {
                const e = world.effects[i];
                const t = ArenaSim.Utils.clamp(e.age / e.duration, 0, 1);
                const alpha = 1 - t;

                ctx.save();
                ctx.globalAlpha = alpha;

                if (e.type === 'slash' || e.type === 'dash') {
                    ctx.beginPath();
                    ctx.moveTo(e.x1, e.y1);
                    ctx.lineTo(e.x2, e.y2);
                    ctx.strokeStyle = e.color;
                    ctx.lineWidth = e.type === 'dash' ? 5 * (1 - t * 0.5) : (e.width || 1.8) * 1.3;
                    ctx.lineCap = 'round';
                    ctx.stroke();
                } else if (e.type === 'beam') {
                    ctx.beginPath();
                    ctx.moveTo(e.x1, e.y1);
                    ctx.lineTo(e.x2, e.y2);
                    ctx.strokeStyle = e.color;
                    ctx.lineWidth = 14 * (1 - t * 0.5);
                    ctx.lineCap = 'round';
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(e.x1, e.y1);
                    ctx.lineTo(e.x2, e.y2);
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 5 * (1 - t * 0.5);
                    ctx.stroke();
                } else if (e.type === 'lightning') {
                    const mx = (e.x1 + e.x2) / 2;
                    const my = (e.y1 + e.y2) / 2;
                    const dx = e.x2 - e.x1;
                    const dy = e.y2 - e.y1;
                    const len = Math.hypot(dx, dy) || 1;
                    const nx = -dy / len;
                    const ny = dx / len;
                    const jitter = 12;
                    ctx.beginPath();
                    ctx.moveTo(e.x1, e.y1);
                    ctx.lineTo((e.x1 + mx) / 2 + nx * jitter, (e.y1 + my) / 2 + ny * jitter);
                    ctx.lineTo((e.x2 + mx) / 2 - nx * jitter, (e.y2 + my) / 2 - ny * jitter);
                    ctx.lineTo(e.x2, e.y2);
                    ctx.strokeStyle = e.color;
                    ctx.lineWidth = 3.2;
                    ctx.stroke();
                } else if (e.type === 'smoke') {
                    const r = 18 + (e.maxRadius - 18) * Math.min(1, t * 2.5);
                    ctx.beginPath();
                    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(100, 116, 139, 0.3)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                } else if (e.type === 'cone') {
                    ctx.beginPath();
                    ctx.moveTo(e.x, e.y);
                    ctx.arc(e.x, e.y, e.radius * (0.45 + 0.55 * t), e.angle - e.spread, e.angle + e.spread);
                    ctx.closePath();
                    ctx.fillStyle = e.color;
                    ctx.globalAlpha = alpha * 0.34;
                    ctx.fill();
                    ctx.globalAlpha = alpha;
                    ctx.strokeStyle = e.color;
                    ctx.lineWidth = 2.4;
                    ctx.stroke();
                } else if (e.type === 'ring' || e.type === 'burst') {
                    const r = 6 + (e.maxRadius - 6) * t;
                    ctx.beginPath();
                    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
                    if (e.type === 'burst') {
                        ctx.fillStyle = e.color;
                        ctx.globalAlpha = alpha * 0.35;
                        ctx.fill();
                        ctx.globalAlpha = alpha;
                    }
                    ctx.strokeStyle = e.color;
                    ctx.lineWidth = 2.8 * (1 - t * 0.5);
                    ctx.stroke();
                } else if (e.type === 'floatText') {
                    const size = Math.round(14 / Math.max(0.28, Math.min(this.camera.zoom, 1.2)));
                    ctx.font = `700 ${size}px system-ui, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.fillStyle = e.color;
                    ctx.fillText(e.text, e.x, e.y - t * 24);
                }

                ctx.restore();
            }
        }
    }

    ArenaSim.Renderer = Renderer;
})(window);
