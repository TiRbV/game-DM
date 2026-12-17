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
                x: 4500,
                y: 4500,
                zoom: 0.09,
            };

            this.options = {
                showAllVision: false,
                showGrid: true,
                showEffects: true,
                showHpBars: true,
            };

            this.fogRes = 360;
            this.fogCanvas = document.createElement('canvas');
            this.fogCanvas.width = this.fogRes;
            this.fogCanvas.height = this.fogRes;
            this.fogCtx = this.fogCanvas.getContext('2d');
            this.monsterIcons = {};
            this.resetFog();

            this.resize();
        }

        getMonsterIcon(mdef) {
            if (!mdef || !mdef.icon) return null;
            let img = this.monsterIcons[mdef.id];
            if (!img) {
                img = new Image();
                img.src = mdef.icon;
                this.monsterIcons[mdef.id] = img;
            }
            if (img.complete && img.naturalWidth > 0) return img;
            return null;
        }

        resetFog() {
            const fctx = this.fogCtx;
            fctx.save();
            fctx.globalCompositeOperation = 'source-over';
            fctx.fillStyle = '#050814';
            fctx.fillRect(0, 0, this.fogRes, this.fogRes);
            fctx.restore();
        }

        revealFog(worldX, worldY, radius, worldSize) {
            if (!worldSize || radius <= 0) return;
            const fx = (worldX / worldSize) * this.fogRes;
            const fy = (worldY / worldSize) * this.fogRes;
            const fr = Math.max(2, (radius / worldSize) * this.fogRes);
            const fctx = this.fogCtx;
            fctx.save();
            fctx.globalCompositeOperation = 'destination-out';
            const grad = fctx.createRadialGradient(fx, fy, fr * 0.72, fx, fy, fr);
            grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            fctx.fillStyle = grad;
            fctx.beginPath();
            fctx.arc(fx, fy, fr, 0, Math.PI * 2);
            fctx.fill();
            fctx.restore();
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
            const minZoom = Math.min(this.width, this.height) / 15500;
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

        getMinimapRect() {
            if (this.width < 320 || this.height < 260) return null;
            const size = Math.min(168, Math.max(116, Math.floor(Math.min(this.width, this.height) * 0.24)));
            const pad = 12;
            return {
                x: this.width - size - pad,
                y: this.height - size - pad,
                size,
            };
        }

        minimapScreenToWorld(screenX, screenY, worldSize) {
            const rect = this.getMinimapRect();
            if (!rect) return null;
            if (
                screenX < rect.x ||
                screenX > rect.x + rect.size ||
                screenY < rect.y ||
                screenY > rect.y + rect.size
            ) {
                return null;
            }
            const nx = ArenaSim.Utils.clamp((screenX - rect.x) / rect.size, 0, 1);
            const ny = ArenaSim.Utils.clamp((screenY - rect.y) / rect.size, 0, 1);
            return { x: nx * worldSize, y: ny * worldSize };
        }

        render(world, selectedEntity, favoriteCharacter) {
            const selectedCharacter = selectedEntity && !selectedEntity.isMonster ? selectedEntity : null;
            const selectedMonster = selectedEntity && selectedEntity.isMonster ? selectedEntity : null;
            const favChar = favoriteCharacter && !favoriteCharacter.isMonster ? favoriteCharacter : null;
            const fogPlayer = world.fogEnabled && world.player && world.player.alive ? world.player : null;
            const visionR = fogPlayer ? fogPlayer.getVisionRadius() : 0;
            if (fogPlayer) {
                this.revealFog(fogPlayer.x, fogPlayer.y, visionR, world.size);
            }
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

            if (fogPlayer) {
                this.drawZoneOverlay(ctx, world);
                ctx.save();
                ctx.beginPath();
                ctx.arc(fogPlayer.x, fogPlayer.y, visionR, 0, Math.PI * 2);
                ctx.clip();
                this.drawContainers(ctx, world);
                this.drawTotems(ctx, world);
                this.drawFireZones(ctx, world);
                this.drawVortices(ctx, world);
                this.drawMeteors(ctx, world);
                this.drawDomes(ctx, world);
                this.drawTraps(ctx, world);
                if (this.options.showEffects) {
                    this.drawCharacterTrails(ctx, world);
                    this.drawEffects(ctx, world);
                }
                this.drawMonsters(ctx, world, selectedMonster);
                this.drawClones(ctx, world);
                this.drawProjectiles(ctx, world);
                this.drawCharacters(ctx, world, selectedCharacter, favChar);
                ctx.restore();

                ctx.save();
                ctx.beginPath();
                ctx.rect(0, 0, world.size, world.size);
                ctx.arc(fogPlayer.x, fogPlayer.y, visionR, 0, Math.PI * 2, true);
                ctx.fillStyle = 'rgba(6, 10, 22, 0.52)';
                ctx.fill('evenodd');

                ctx.globalAlpha = 0.94;
                ctx.drawImage(this.fogCanvas, 0, 0, world.size, world.size);
                ctx.restore();

                this.drawFogOverlayExtras(ctx, world, fogPlayer, visionR);
            } else {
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
                    this.drawCharacterTrails(ctx, world);
                    this.drawEffects(ctx, world);
                }

                this.drawMonsters(ctx, world, selectedMonster);
                this.drawClones(ctx, world);
                this.drawProjectiles(ctx, world);
                this.drawCharacters(ctx, world, selectedCharacter, favChar);
            }

            ctx.restore();

            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2.5 / this.camera.zoom;
            ctx.strokeRect(0, 0, world.size, world.size);

            ctx.restore();

            ctx.save();
            ctx.scale(this.dpr, this.dpr);
            this.drawMinimap(ctx, world, selectedEntity, favChar);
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
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.065)';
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
                const r = Math.max(c.radius, 4.6 / this.camera.zoom);
                const isUnique = Boolean(c.isUnique);

                ctx.save();
                ctx.beginPath();
                ctx.arc(c.x, c.y, r + Math.max(isUnique ? 10 : 7, 2.5 / this.camera.zoom) + pulse * Math.max(6, 1.5 / this.camera.zoom), 0, Math.PI * 2);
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
                const minScreenR = m.tier === 3 ? 5.0 : m.tier === 2 ? 4.2 : 3.4;
                const r = Math.max(m.radius, minScreenR / this.camera.zoom);
                const isSelected = m === selectedMonster;
                const iconImg = this.getMonsterIcon(m.def);
                const useIcon = Boolean(iconImg && r * this.camera.zoom >= 5.0);
                const drawR = useIcon ? r * 1.24 : r;

                ctx.save();
                if (isSelected) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, drawR + 10, 0, Math.PI * 2);
                    ctx.strokeStyle = '#f59e0b';
                    ctx.lineWidth = Math.max(3.2, 2.6 / this.camera.zoom);
                    ctx.stroke();
                } else if (m.def.accentColor) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, drawR + 8, 0, Math.PI * 2);
                    ctx.strokeStyle = m.def.accentColor;
                    ctx.lineWidth = Math.max(2.6, 2.1 / this.camera.zoom);
                    ctx.stroke();
                } else if (m.tier === 3) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, drawR + 7, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
                    ctx.lineWidth = Math.max(2.5, 2 / this.camera.zoom);
                    ctx.stroke();
                }

                if (useIcon) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, drawR, 0, Math.PI * 2);
                    ctx.clip();
                    ctx.drawImage(iconImg, m.x - drawR, m.y - drawR, drawR * 2, drawR * 2);
                    if (m.hitFlash > 0) {
                        ctx.fillStyle = 'rgba(239, 68, 68, 0.48)';
                        ctx.fillRect(m.x - drawR, m.y - drawR, drawR * 2, drawR * 2);
                    }
                    ctx.restore();

                    const tierRing = m.tier === 3 ? '#fbbf24' : m.tier === 2 ? m.def.accentColor || '#a855f7' : '#cbd5e1';
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, drawR, 0, Math.PI * 2);
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = Math.max(3.2, 2.6 / this.camera.zoom);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, drawR, 0, Math.PI * 2);
                    ctx.strokeStyle = m.hitFlash > 0 ? '#ef4444' : tierRing;
                    ctx.lineWidth = Math.max(1.8, (m.tier === 3 ? 2.1 : 1.4) / this.camera.zoom);
                    ctx.stroke();
                } else {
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
                }

                if (m.shield > 0) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, drawR + 6, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
                    ctx.lineWidth = Math.max(2.6, 2.2 / this.camera.zoom);
                    ctx.stroke();
                }

                if (m.stunTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, drawR + 4, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(168, 162, 158, 0.95)';
                    ctx.lineWidth = Math.max(3, 2.4 / this.camera.zoom);
                    ctx.stroke();
                }

                if (!useIcon && m.tier >= 2) {
                    ctx.beginPath();
                    ctx.arc(m.x, m.y, r * 0.3, 0, Math.PI * 2);
                    ctx.fillStyle = m.tier === 3 ? '#fbbf24' : '#e2e8f0';
                    ctx.fill();
                }

                if (this.options.showHpBars && (m.hp < m.stats.maxHp || m.tier === 3)) {
                    const barW = Math.max(28, drawR * 2.8);
                    const barH = 4.5;
                    const bx = m.x - barW / 2;
                    const by = m.y - drawR - 12;
                    const ratio = ArenaSim.Utils.clamp(m.hp / m.stats.maxHp, 0, 1);

                    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
                    ctx.fillStyle = m.tier === 3 ? '#f59e0b' : '#fb7185';
                    ctx.fillRect(bx, by, barW * ratio, barH);
                }

                if (showNames) {
                    ctx.font = `700 ${Math.round(11 / Math.max(0.35, Math.min(this.camera.zoom, 1.1)))}px system-ui, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.fillStyle = m.returning ? '#0284c7' : '#0f172a';
                    const nameLabel = m.returning ? `↩ ${m.name} (возврат)` : m.name;
                    ctx.fillText(nameLabel, m.x, m.y + drawR + 15 / Math.max(0.4, Math.min(this.camera.zoom, 1.1)));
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
                let fill = 'rgba(234, 88, 12, 0.28)';
                let stroke = 'rgba(220, 38, 38, 0.72)';
                if (f.kind === 'poison') {
                    fill = 'rgba(132, 204, 22, 0.24)';
                    stroke = 'rgba(101, 163, 13, 0.8)';
                } else if (f.kind === 'cursed') {
                    fill = 'rgba(168, 85, 247, 0.24)';
                    stroke = 'rgba(126, 34, 206, 0.82)';
                } else if (f.kind === 'magma') {
                    fill = 'rgba(249, 115, 22, 0.34)';
                    stroke = 'rgba(251, 191, 36, 0.9)';
                }
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                ctx.fillStyle = fill;
                ctx.fill();
                ctx.strokeStyle = stroke;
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
                    selectedCharacter.getAttackRange() + selectedCharacter.radius,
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

        drawCharacterTrails(ctx, world) {
            if (world.fastMode) return;
            const list = world.aliveCharacters;
            const zoom = this.camera.zoom;
            const maxSegSq = 85 * 85;
            for (let i = 0; i < list.length; i++) {
                const ch = list[i];
                if (!ch.trail || ch.trail.length < 2 || ch.stealthTimer > 0 || ch.burrowTimer > 0) continue;
                const pts = ch.trail;
                const baseW = Math.max(ch.radius * 0.9, 2.6 / zoom);
                ctx.save();
                ctx.lineCap = 'round';
                ctx.strokeStyle = ch.color;
                for (let j = 1; j < pts.length; j++) {
                    const p0 = pts[j - 1];
                    const p1 = pts[j];
                    const sdx = p1.x - p0.x;
                    const sdy = p1.y - p0.y;
                    if (sdx * sdx + sdy * sdy > maxSegSq) continue;
                    const t = j / pts.length;
                    ctx.globalAlpha = t * 0.34;
                    ctx.lineWidth = Math.max(1.2 / zoom, baseW * (0.28 + 0.72 * t));
                    ctx.beginPath();
                    ctx.moveTo(p0.x, p0.y);
                    ctx.lineTo(p1.x, p1.y);
                    ctx.stroke();
                }
                const last = pts[pts.length - 1];
                const ldx = ch.x - last.x;
                const ldy = ch.y - last.y;
                if (ldx * ldx + ldy * ldy <= maxSegSq) {
                    ctx.globalAlpha = 0.36;
                    ctx.lineWidth = baseW;
                    ctx.beginPath();
                    ctx.moveTo(last.x, last.y);
                    ctx.lineTo(ch.x, ch.y);
                    ctx.stroke();
                } else {
                    pts.length = 0;
                }
                ctx.restore();
            }
        }

        drawArchetypeIcon(ctx, x, y, r, archId) {
            const s = r * 0.56;
            ctx.save();
            ctx.translate(x, y);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            if (archId === 'tank') {
                ctx.beginPath();
                ctx.moveTo(0, -s);
                ctx.lineTo(s * 0.85, -s * 0.55);
                ctx.lineTo(s * 0.75, s * 0.25);
                ctx.lineTo(0, s);
                ctx.lineTo(-s * 0.75, s * 0.25);
                ctx.lineTo(-s * 0.85, -s * 0.55);
                ctx.closePath();
                ctx.lineWidth = Math.max(1.4, r * 0.14);
                ctx.stroke();
            } else if (archId === 'assassin') {
                ctx.lineWidth = Math.max(1.6, r * 0.16);
                ctx.beginPath();
                ctx.moveTo(-s * 0.75, s * 0.75);
                ctx.lineTo(s * 0.85, -s * 0.85);
                ctx.moveTo(-s * 0.55, s * 0.15);
                ctx.lineTo(s * 0.15, s * 0.85);
                ctx.stroke();
            } else if (archId === 'scout') {
                ctx.lineWidth = Math.max(1.7, r * 0.16);
                ctx.beginPath();
                ctx.moveTo(-s * 0.8, s * 0.45);
                ctx.lineTo(0, -s * 0.85);
                ctx.lineTo(s * 0.8, s * 0.45);
                ctx.moveTo(0, -s * 0.75);
                ctx.lineTo(0, s * 0.85);
                ctx.stroke();
            } else if (archId === 'mystic') {
                ctx.beginPath();
                for (let k = 0; k < 8; k++) {
                    const a = (Math.PI / 4) * k - Math.PI / 2;
                    const rad = k % 2 === 0 ? s * 1.05 : s * 0.36;
                    const px = Math.cos(a) * rad;
                    const py = Math.sin(a) * rad;
                    if (k === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
            } else if (archId === 'beastmaster') {
                ctx.beginPath();
                ctx.arc(0, s * 0.3, s * 0.42, 0, Math.PI * 2);
                ctx.fill();
                const toes = [
                    [-s * 0.56, -s * 0.15],
                    [-s * 0.2, -s * 0.52],
                    [s * 0.2, -s * 0.52],
                    [s * 0.56, -s * 0.15],
                ];
                for (let t = 0; t < toes.length; t++) {
                    ctx.beginPath();
                    ctx.arc(toes[t][0], toes[t][1], s * 0.22, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else {
                ctx.beginPath();
                ctx.moveTo(0, -s);
                ctx.lineTo(s * 0.85, 0);
                ctx.lineTo(0, s);
                ctx.lineTo(-s * 0.85, 0);
                ctx.closePath();
                ctx.lineWidth = Math.max(1.4, r * 0.14);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        drawCharacters(ctx, world, selectedCharacter, favoriteCharacter) {
            const list = world.aliveCharacters;
            const showDetailedBars = this.options.showHpBars;
            const zoom = this.camera.zoom;
            const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);

            for (let i = 0; i < list.length; i++) {
                const ch = list[i];
                const isSelected = ch === selectedCharacter;
                const isFavorite = ch === favoriteCharacter;
                const maxHp = ch.getMaxHp();
                const r = Math.max(ch.radius, (isFavorite || isSelected ? 4.8 : 3.8) / zoom);
                const screenR = r * zoom;

                ctx.save();
                if (ch.burrowTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + 7, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(180, 83, 9, 0.28)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(180, 83, 9, 0.9)';
                    ctx.lineWidth = Math.max(2.4, 2 / zoom);
                    ctx.setLineDash([4 / zoom, 3 / zoom]);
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
                    ctx.arc(ch.x, ch.y, 130, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(190, 18, 60, 0.25)';
                    ctx.lineWidth = Math.max(1.5, 1.2 / zoom);
                    ctx.stroke();
                }

                if (ch.bloodOathTimer > 0 && ch.bloodOathTarget && ch.bloodOathTarget.alive) {
                    ctx.beginPath();
                    ctx.moveTo(ch.x, ch.y);
                    ctx.lineTo(ch.bloodOathTarget.x, ch.bloodOathTarget.y);
                    ctx.strokeStyle = 'rgba(190, 18, 60, 0.85)';
                    ctx.lineWidth = Math.max(2.2, 1.8 / zoom);
                    ctx.setLineDash([6 / zoom, 4 / zoom]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }

                if (ch.phoenixInvulnTimer > 0 || ch.mirrorCounterTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + Math.max(8, 3 / zoom), 0, Math.PI * 2);
                    ctx.strokeStyle = ch.phoenixInvulnTimer > 0 ? 'rgba(251, 191, 36, 0.96)' : 'rgba(56, 189, 248, 0.92)';
                    ctx.lineWidth = Math.max(3, 2.2 / zoom);
                    ctx.stroke();
                }

                if (ch.shield > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + Math.max(5, 2.2 / zoom), 0, Math.PI * 2);
                    ctx.strokeStyle = ch.hasFrostShield ? 'rgba(56, 189, 248, 0.98)' : 'rgba(6, 182, 212, 0.9)';
                    ctx.lineWidth = Math.max(ch.hasFrostShield ? 3.2 : 2.6, 1.6 / zoom);
                    ctx.stroke();
                }

                if (ch.stunTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + 7, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(168, 162, 158, 0.95)';
                    ctx.lineWidth = 3.2;
                    ctx.stroke();
                }

                if (ch.stoneTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + 6.5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(100, 116, 139, 0.95)';
                    ctx.lineWidth = 3.2;
                    ctx.stroke();
                }

                if (ch.markTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + 7.5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(225, 29, 72, 0.92)';
                    ctx.lineWidth = 2;
                    ctx.setLineDash([4, 3]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }

                if (ch.slowTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + 3.5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
                    ctx.lineWidth = 2.2;
                    ctx.stroke();
                }

                if (ch.poisonTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + 6, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(101, 163, 13, 0.9)';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }

                if (ch.rootTimer > 0) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + 5.5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(161, 98, 7, 0.95)';
                    ctx.lineWidth = 2.8;
                    ctx.stroke();
                }

                if (isFavorite) {
                    const favRingR = r + Math.max(10, (5.5 + pulse * 4.5) / zoom);
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, favRingR, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(250, 204, 21, ${(0.18 + pulse * 0.12).toFixed(2)})`;
                    ctx.fill();
                    ctx.strokeStyle = '#f59e0b';
                    ctx.lineWidth = Math.max(3, 2.5 / zoom);
                    ctx.stroke();
                }

                if (isSelected) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + Math.max(9, 4.5 / zoom), 0, Math.PI * 2);
                    ctx.strokeStyle = '#1d4ed8';
                    ctx.lineWidth = Math.max(3, 2.6 / zoom);
                    ctx.stroke();
                } else if (!isFavorite && (ch.kills >= 3 || ch.getEquippedCount() >= 4)) {
                    ctx.beginPath();
                    ctx.arc(ch.x, ch.y, r + Math.max(4, 1.8 / zoom), 0, Math.PI * 2);
                    ctx.strokeStyle = '#eab308';
                    ctx.lineWidth = Math.max(2.2, 1.5 / zoom);
                    ctx.stroke();
                }

                ctx.beginPath();
                ctx.arc(ch.x, ch.y, r, 0, Math.PI * 2);
                ctx.fillStyle = ch.hitFlash > 0 ? '#ef4444' : ch.color;
                ctx.fill();
                ctx.strokeStyle = isFavorite ? '#fef08a' : '#0f172a';
                ctx.lineWidth = Math.max(1.5, (isSelected || isFavorite ? 2.2 : 1.2) / zoom);
                ctx.stroke();

                if (screenR >= 7.0 && ch.archetype) {
                    this.drawArchetypeIcon(ctx, ch.x, ch.y, r, ch.archetype.id);
                }

                if (showDetailedBars && (ch.hp < maxHp || isSelected || isFavorite) && (zoom > 0.14 || isSelected || isFavorite)) {
                    const barW = Math.max(26, r * 2.8);
                    const barH = Math.max(4.5, 3.2 / zoom);
                    const bx = ch.x - barW / 2;
                    const by = ch.y - r - barH - Math.max(6, 4 / zoom);
                    const hpRatio = ArenaSim.Utils.clamp(ch.hp / maxHp, 0, 1);

                    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
                    ctx.fillRect(bx - 1 / zoom, by - 1 / zoom, barW + 2 / zoom, barH + 2 / zoom);

                    ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
                    ctx.fillRect(bx, by, barW * hpRatio, barH);
                }

                if (isFavorite) {
                    const fontSize = Math.round(12 / zoom);
                    ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
                    const label = `★ ${ch.name}`;
                    const textW = ctx.measureText(label).width;
                    const padX = 6 / zoom;
                    const padY = 3 / zoom;
                    const tagY = ch.y - r - Math.max(20, 16 / zoom);
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
                    ctx.fillRect(ch.x - textW / 2 - padX, tagY - fontSize - padY, textW + padX * 2, fontSize + padY * 2);
                    ctx.strokeStyle = '#f59e0b';
                    ctx.lineWidth = 1.4 / zoom;
                    ctx.strokeRect(ch.x - textW / 2 - padX, tagY - fontSize - padY, textW + padX * 2, fontSize + padY * 2);
                    ctx.fillStyle = '#fde047';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'bottom';
                    ctx.fillText(label, ch.x, tagY);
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

        drawFogOverlayExtras(ctx, world, player, visionR) {
            ctx.save();
            const z = world.zone;
            if (z.radius > 0.5) {
                ctx.beginPath();
                ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.92)';
                ctx.lineWidth = Math.max(4, 2.5 / this.camera.zoom);
                ctx.stroke();
            }

            ctx.beginPath();
            ctx.arc(player.x, player.y, visionR, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
            ctx.lineWidth = Math.max(2, 1.5 / this.camera.zoom);
            ctx.setLineDash([8 / this.camera.zoom, 5 / this.camera.zoom]);
            ctx.stroke();
            ctx.setLineDash([]);

            const atkR = player.getAttackRange() + player.radius;
            ctx.beginPath();
            ctx.arc(player.x, player.y, atkR, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
            ctx.lineWidth = Math.max(1.2, 1 / this.camera.zoom);
            ctx.stroke();

            const mt = world.playerInput && world.playerInput.manualTarget;
            if (mt && mt.alive && Math.hypot(mt.x - player.x, mt.y - player.y) <= visionR * 1.15) {
                ctx.beginPath();
                ctx.arc(mt.x, mt.y, mt.radius + 9, 0, Math.PI * 2);
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = Math.max(2.6, 2 / this.camera.zoom);
                ctx.stroke();
            }

            const inp = world.playerInput;
            if (inp) {
                if (inp.moveTargetX != null && inp.moveTargetY != null) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(inp.moveTargetX, inp.moveTargetY);
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
                    ctx.lineWidth = Math.max(1.5, 1.2 / this.camera.zoom);
                    ctx.setLineDash([6 / this.camera.zoom, 5 / this.camera.zoom]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.beginPath();
                    ctx.arc(inp.moveTargetX, inp.moveTargetY, 5 / Math.max(0.55, this.camera.zoom), 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
                    ctx.fill();
                    ctx.restore();
                }

                if (inp.movePingTimer > 0 && inp.movePingX != null && inp.movePingY != null) {
                    const pNorm = inp.movePingTimer / 0.45;
                    const pRad = (8 + 20 * pNorm) / Math.max(0.55, this.camera.zoom);
                    ctx.save();
                    ctx.globalAlpha = ArenaSim.Utils.clamp(pNorm, 0, 1);
                    ctx.beginPath();
                    ctx.arc(inp.movePingX, inp.movePingY, pRad, 0, Math.PI * 2);
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = Math.max(2, 1.8 / this.camera.zoom);
                    ctx.stroke();
                    ctx.restore();
                }

                if (inp.targetContainer && world.containers.indexOf(inp.targetContainer) !== -1) {
                    const tc = inp.targetContainer;
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(tc.x, tc.y);
                    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
                    ctx.lineWidth = Math.max(1.6, 1.3 / this.camera.zoom);
                    ctx.setLineDash([6 / this.camera.zoom, 5 / this.camera.zoom]);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(tc.x, tc.y, tc.radius + 11, 0, Math.PI * 2);
                    ctx.strokeStyle = tc.isUnique ? '#c084fc' : '#fbbf24';
                    ctx.lineWidth = Math.max(2.6, 2.2 / this.camera.zoom);
                    ctx.stroke();
                    ctx.restore();
                }

                if (inp.queuedSkillCast && inp.queuedSkillCast.target && inp.queuedSkillCast.target.alive) {
                    const qt = inp.queuedSkillCast.target;
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(qt.x, qt.y);
                    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
                    ctx.lineWidth = Math.max(2, 1.6 / this.camera.zoom);
                    ctx.setLineDash([7 / this.camera.zoom, 5 / this.camera.zoom]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.beginPath();
                    ctx.arc(qt.x, qt.y, qt.radius + 11, 0, Math.PI * 2);
                    ctx.strokeStyle = '#f59e0b';
                    ctx.lineWidth = Math.max(2.6, 2.2 / this.camera.zoom);
                    ctx.stroke();
                    ctx.restore();
                }

                if (inp.aimingSlot >= 0 && player.resolvePlayerAim) {
                    const aim = player.resolvePlayerAim(inp.aimingSlot, inp.mouseWorldX, inp.mouseWorldY, world);
                    if (aim) {
                        const drawColor = aim.canCastNow ? aim.meta.color || '#38bdf8' : '#ef4444';
                        const zSafe = Math.max(0.5, this.camera.zoom);

                        if (aim.meta.kind === 'self') {
                            const r = aim.meta.aoeRadius || player.radius + 28;
                            ctx.save();
                            ctx.beginPath();
                            ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
                            ctx.globalAlpha = 0.14;
                            ctx.fillStyle = drawColor;
                            ctx.fill();
                            ctx.globalAlpha = 0.9;
                            ctx.strokeStyle = drawColor;
                            ctx.lineWidth = Math.max(2.4, 2 / zSafe);
                            ctx.stroke();
                            ctx.restore();
                        } else {
                            ctx.save();
                            ctx.beginPath();
                            ctx.arc(player.x, player.y, aim.meta.range, 0, Math.PI * 2);
                            ctx.strokeStyle = drawColor;
                            ctx.globalAlpha = 0.42;
                            ctx.lineWidth = Math.max(1.6, 1.4 / zSafe);
                            ctx.setLineDash([7 / zSafe, 5 / zSafe]);
                            ctx.stroke();
                            ctx.setLineDash([]);
                            ctx.restore();

                            if (aim.meta.kind === 'line') {
                                const dx = aim.clampedX - player.x;
                                const dy = aim.clampedY - player.y;
                                const ang = Math.atan2(dy, dx);
                                const segLen = Math.max(24, Math.hypot(dx, dy));
                                const tipX = player.x + Math.cos(ang) * Math.min(aim.meta.range, Math.max(segLen, 36));
                                const tipY = player.y + Math.sin(ang) * Math.min(aim.meta.range, Math.max(segLen, 36));
                                ctx.save();
                                ctx.beginPath();
                                ctx.moveTo(player.x, player.y);
                                ctx.lineTo(tipX, tipY);
                                ctx.globalAlpha = 0.28;
                                ctx.strokeStyle = drawColor;
                                ctx.lineWidth = 22;
                                ctx.lineCap = 'round';
                                ctx.stroke();
                                ctx.beginPath();
                                ctx.moveTo(player.x, player.y);
                                ctx.lineTo(tipX, tipY);
                                ctx.globalAlpha = 0.92;
                                ctx.lineWidth = Math.max(2.6, 2.2 / zSafe);
                                ctx.stroke();
                                ctx.translate(tipX, tipY);
                                ctx.rotate(ang);
                                ctx.beginPath();
                                ctx.moveTo(10, 0);
                                ctx.lineTo(-7, -6);
                                ctx.lineTo(-4, 0);
                                ctx.lineTo(-7, 6);
                                ctx.closePath();
                                ctx.fillStyle = drawColor;
                                ctx.fill();
                                ctx.restore();
                            } else if (aim.meta.kind === 'area') {
                                const aoe = aim.meta.aoeRadius || 60;
                                ctx.save();
                                ctx.beginPath();
                                ctx.arc(aim.clampedX, aim.clampedY, aoe, 0, Math.PI * 2);
                                ctx.globalAlpha = 0.17;
                                ctx.fillStyle = drawColor;
                                ctx.fill();
                                ctx.globalAlpha = 0.92;
                                ctx.strokeStyle = drawColor;
                                ctx.lineWidth = Math.max(2.2, 1.8 / zSafe);
                                ctx.stroke();
                                const cr = 10 / zSafe;
                                ctx.beginPath();
                                ctx.moveTo(aim.clampedX - cr, aim.clampedY);
                                ctx.lineTo(aim.clampedX + cr, aim.clampedY);
                                ctx.moveTo(aim.clampedX, aim.clampedY - cr);
                                ctx.lineTo(aim.clampedX, aim.clampedY + cr);
                                ctx.stroke();
                                ctx.restore();
                            } else {
                                const tx = aim.lockedTarget ? aim.lockedTarget.x : aim.clampedX;
                                const ty = aim.lockedTarget ? aim.lockedTarget.y : aim.clampedY;
                                ctx.save();
                                ctx.beginPath();
                                ctx.moveTo(player.x, player.y);
                                ctx.lineTo(tx, ty);
                                ctx.globalAlpha = 0.72;
                                ctx.strokeStyle = drawColor;
                                ctx.lineWidth = Math.max(2, 1.7 / zSafe);
                                ctx.setLineDash([5 / zSafe, 4 / zSafe]);
                                ctx.stroke();
                                ctx.setLineDash([]);
                                const cr = 10 / zSafe;
                                ctx.beginPath();
                                ctx.arc(tx, ty, cr, 0, Math.PI * 2);
                                ctx.moveTo(tx - cr * 1.35, ty);
                                ctx.lineTo(tx + cr * 1.35, ty);
                                ctx.moveTo(tx, ty - cr * 1.35);
                                ctx.lineTo(tx, ty + cr * 1.35);
                                ctx.stroke();
                                ctx.restore();
                            }
                        }

                        const markTarget = (t) => {
                            ctx.save();
                            ctx.beginPath();
                            ctx.arc(t.x, t.y, t.radius + 11, 0, Math.PI * 2);
                            ctx.strokeStyle = aim.canCastNow ? '#fde047' : '#ef4444';
                            ctx.lineWidth = Math.max(2.6, 2.2 / zSafe);
                            ctx.stroke();
                            ctx.restore();
                        };
                        for (let i = 0; i < aim.affectedTargets.length; i++) {
                            markTarget(aim.affectedTargets[i]);
                        }
                        if (aim.lockedTarget && aim.affectedTargets.indexOf(aim.lockedTarget) === -1) {
                            markTarget(aim.lockedTarget);
                        }

                        if (!aim.canCastNow && aim.reason) {
                            const fSz = Math.round(12 / Math.max(0.5, Math.min(this.camera.zoom, 1.2)));
                            ctx.save();
                            ctx.font = `700 ${fSz}px system-ui, sans-serif`;
                            ctx.textAlign = 'center';
                            const tw = ctx.measureText(aim.reason).width + 14;
                            const lx = aim.clampedX;
                            const ly = aim.clampedY - 22;
                            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
                            ctx.fillRect(lx - tw / 2, ly - fSz * 0.78, tw, fSz + 7);
                            ctx.strokeStyle = '#ef4444';
                            ctx.lineWidth = 1.4;
                            ctx.strokeRect(lx - tw / 2, ly - fSz * 0.78, tw, fSz + 7);
                            ctx.fillStyle = '#fecaca';
                            ctx.fillText(aim.reason, lx, ly + 2);
                            ctx.restore();
                        }
                    }
                }
            }

            const scoutMult = player.getArchetypeId && player.getArchetypeId() === 'scout' ? 1.35 : 1;
            const beaconRange = visionR * 3.5 * scoutMult;
            for (let i = 0; i < world.containers.length; i++) {
                const c = world.containers[i];
                if (!c.isUnique) continue;
                const dx = c.x - player.x;
                const dy = c.y - player.y;
                const dist = Math.hypot(dx, dy);
                if (dist <= visionR * 0.92 || dist > beaconRange) continue;
                const ang = Math.atan2(dy, dx);
                const bx = player.x + Math.cos(ang) * (visionR - 14);
                const by = player.y + Math.sin(ang) * (visionR - 14);
                ctx.save();
                ctx.translate(bx, by);
                ctx.rotate(ang);
                ctx.beginPath();
                ctx.moveTo(10, 0);
                ctx.lineTo(-6, -6);
                ctx.lineTo(-3, 0);
                ctx.lineTo(-6, 6);
                ctx.closePath();
                ctx.fillStyle = '#fbbf24';
                ctx.fill();
                ctx.strokeStyle = '#a855f7';
                ctx.lineWidth = 1.6;
                ctx.stroke();
                ctx.restore();
            }

            const os = world.playerOpenState;
            if (os && os.nearbyContainer) {
                const c = os.nearbyContainer;
                const pct = os.container === c ? ArenaSim.Utils.clamp(os.progress / os.duration, 0, 1) : 0;
                const ringR = c.radius + 14;
                if (pct > 0) {
                    ctx.beginPath();
                    ctx.arc(c.x, c.y, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
                    ctx.strokeStyle = '#fbbf24';
                    ctx.lineWidth = Math.max(4, 3 / this.camera.zoom);
                    ctx.stroke();
                }
                const fontSize = Math.round(13 / Math.max(0.5, Math.min(this.camera.zoom, 1.2)));
                ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
                ctx.textAlign = 'center';
                const label = pct > 0 ? `Открытие ${Math.round(pct * 100)}%` : '[ЛКМ/E] Открыть';
                const tw = ctx.measureText(label).width + 14;
                const lx = c.x;
                const ly = c.y - ringR - 14;
                ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
                ctx.fillRect(lx - tw / 2, ly - fontSize * 0.75, tw, fontSize + 6);
                ctx.strokeStyle = c.isUnique ? '#a855f7' : '#fbbf24';
                ctx.lineWidth = 1.4;
                ctx.strokeRect(lx - tw / 2, ly - fontSize * 0.75, tw, fontSize + 6);
                ctx.fillStyle = '#fef08a';
                ctx.fillText(label, lx, ly + 2);
            }
            ctx.restore();
        }

        drawMinimap(ctx, world, selectedEntity, favoriteCharacter) {
            const rect = this.getMinimapRect();
            if (!rect) return;
            const { x, y, size } = rect;
            const scale = size / world.size;
            const fogPlayer = world.fogEnabled && world.player && world.player.alive ? world.player : null;
            const visionR = fogPlayer ? fogPlayer.getVisionRadius() : 0;

            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
            ctx.shadowBlur = 12;
            ctx.fillRect(x - 4, y - 4, size + 8, size + 8);
            ctx.shadowBlur = 0;

            ctx.save();
            ctx.beginPath();
            ctx.rect(x, y, size, size);
            ctx.clip();

            if (world.biomeMap && world.biomeMap.canvas) {
                ctx.drawImage(world.biomeMap.canvas, x, y, size, size);
            } else {
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(x, y, size, size);
            }

            for (let i = 0; i < world.healZones.length; i++) {
                const hz = world.healZones[i];
                ctx.beginPath();
                ctx.arc(x + hz.x * scale, y + hz.y * scale, 2.8, 0, Math.PI * 2);
                ctx.fillStyle = hz.cooldownRemaining <= 0 ? '#10b981' : '#64748b';
                ctx.fill();
            }

            if (fogPlayer) {
                ctx.save();
                ctx.globalAlpha = 0.94;
                ctx.drawImage(this.fogCanvas, x, y, size, size);
                ctx.restore();
            }

            const zx = x + world.zone.x * scale;
            const zy = y + world.zone.y * scale;
            const zr = world.zone.radius * scale;
            ctx.beginPath();
            ctx.rect(x, y, size, size);
            if (zr > 0.5) {
                ctx.arc(zx, zy, zr, 0, Math.PI * 2, true);
            }
            ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
            ctx.fill('evenodd');

            if (zr > 0.5) {
                ctx.beginPath();
                ctx.arc(zx, zy, zr, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.95)';
                ctx.lineWidth = 1.4;
                ctx.stroke();
            }

            const scoutMult = fogPlayer && fogPlayer.getArchetypeId && fogPlayer.getArchetypeId() === 'scout' ? 1.35 : 1;
            for (let i = 0; i < world.containers.length; i++) {
                const c = world.containers[i];
                if (fogPlayer) {
                    const maxD = c.isUnique ? visionR * 3.5 * scoutMult : visionR;
                    if (Math.hypot(c.x - fogPlayer.x, c.y - fogPlayer.y) > maxD) continue;
                }
                ctx.fillStyle = c.isUnique ? '#c084fc' : '#fbbf24';
                ctx.fillRect(x + c.x * scale - 2, y + c.y * scale - 2, 4, 4);
            }

            const chars = world.aliveCharacters;
            for (let i = 0; i < chars.length; i++) {
                const ch = chars[i];
                if (ch === selectedEntity || ch === favoriteCharacter) continue;
                if (fogPlayer && ch !== fogPlayer) {
                    if (Math.hypot(ch.x - fogPlayer.x, ch.y - fogPlayer.y) > visionR) continue;
                }
                ctx.beginPath();
                ctx.arc(x + ch.x * scale, y + ch.y * scale, 2.0, 0, Math.PI * 2);
                ctx.fillStyle = ch.color;
                ctx.fill();
            }

            if (fogPlayer) {
                const px = x + fogPlayer.x * scale;
                const py = y + fogPlayer.y * scale;
                ctx.beginPath();
                ctx.arc(px, py, Math.max(2, visionR * scale), 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(px, py, 3.2, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1.4;
                ctx.stroke();
            }

            if (selectedEntity && selectedEntity.alive) {
                const sx = x + selectedEntity.x * scale;
                const sy = y + selectedEntity.y * scale;
                ctx.beginPath();
                ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
                ctx.strokeStyle = selectedEntity.isMonster ? '#f59e0b' : '#38bdf8';
                ctx.lineWidth = 1.8;
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
            }

            if (favoriteCharacter && favoriteCharacter.alive) {
                const fx = x + favoriteCharacter.x * scale;
                const fy = y + favoriteCharacter.y * scale;
                const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
                ctx.beginPath();
                ctx.arc(fx, fy, 4.6 + pulse * 2.2, 0, Math.PI * 2);
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.8;
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
                ctx.fillStyle = '#f59e0b';
                ctx.fill();
            }

            const halfW = this.width / 2 / this.camera.zoom;
            const halfH = this.height / 2 / this.camera.zoom;
            const vx = x + (this.camera.x - halfW) * scale;
            const vy = y + (this.camera.y - halfH) * scale;
            const vw = halfW * 2 * scale;
            const vh = halfH * 2 * scale;
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
            ctx.lineWidth = 1.3;
            ctx.strokeRect(vx, vy, vw, vh);

            ctx.restore();

            ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x - 4, y - 4, size + 8, size + 8);
            ctx.restore();
        }
    }

    ArenaSim.Renderer = Renderer;
})(window);
