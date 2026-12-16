(function (global) {
    'use strict';

    const ArenaSim = (global.ArenaSim = global.ArenaSim || {});

    function initApp() {
        const { World, Renderer, Utils, DEFAULT_CONFIG, ARCHETYPES, Skills, Items } = ArenaSim;

        const canvas = document.getElementById('gameCanvas');
        const viewportWrap = canvas.parentElement;
        const startBanner = document.getElementById('startBanner');
        const btnBannerStart = document.getElementById('btnBannerStart');

        const hudAlive = document.getElementById('hudAlive');
        const hudMonsters = document.getElementById('hudMonsters');
        const hudTimer = document.getElementById('hudTimer');
        const hudTimerBox = document.getElementById('hudTimerBox');
        const hudZonePct = document.getElementById('hudZonePct');
        const hudKills = document.getElementById('hudKills');

        const btnPause = document.getElementById('btnPause');
        const speedButtons = Array.from(document.querySelectorAll('.btn-speed'));
        const btnVision = document.getElementById('btnVision');
        const btnGrid = document.getElementById('btnGrid');
        const btnFitCamera = document.getElementById('btnFitCamera');
        const btnShowStats = document.getElementById('btnShowStats');
        const btnRestart = document.getElementById('btnRestart');
        const btnTournament = document.getElementById('btnTournament');
        const inputCount = document.getElementById('inputCount');
        const inputMinutes = document.getElementById('inputMinutes');

        const tournamentBar = document.getElementById('tournamentBar');
        const tournamentStageText = document.getElementById('tournamentStageText');
        const tournamentProgressText = document.getElementById('tournamentProgressText');
        const btnSimStage = document.getElementById('btnSimStage');
        const btnSimToFinals = document.getElementById('btnSimToFinals');
        const btnExitTournament = document.getElementById('btnExitTournament');

        const sidebar = document.getElementById('sidebar');
        const tabBtnArena = document.getElementById('tabBtnArena');
        const tabBtnGenerator = document.getElementById('tabBtnGenerator');
        const viewArena = document.getElementById('viewArena');
        const viewGenerator = document.getElementById('viewGenerator');

        const profileDrawer = document.getElementById('profileDrawer');
        const profileTitle = document.getElementById('profileTitle');
        const renameBar = document.getElementById('renameBar');
        const btnCloseProfile = document.getElementById('btnCloseProfile');
        const inspectorContent = document.getElementById('inspectorContent');
        const btnInspectorHistory = document.getElementById('btnInspectorHistory');
        const btnFollow = document.getElementById('btnFollow');
        const inputRename = document.getElementById('inputRename');
        const btnSaveName = document.getElementById('btnSaveName');

        const leaderboardList = document.getElementById('leaderboardList');
        const eventLog = document.getElementById('eventLog');
        const btnExpandLog = document.getElementById('btnExpandLog');
        const logModeButtons = Array.from(document.querySelectorAll('.btn-log-mode'));

        const genName = document.getElementById('genName');
        const btnGenRandomName = document.getElementById('btnGenRandomName');
        const genArchetype = document.getElementById('genArchetype');
        const genColor = document.getElementById('genColor');
        const genHp = document.getElementById('genHp');
        const genAttack = document.getElementById('genAttack');
        const genDefense = document.getElementById('genDefense');
        const genSpeed = document.getElementById('genSpeed');
        const genVision = document.getElementById('genVision');
        const genCrit = document.getElementById('genCrit');
        const genSkill1 = document.getElementById('genSkill1');
        const genSkill2 = document.getElementById('genSkill2');
        const btnGenRollStats = document.getElementById('btnGenRollStats');
        const btnGenRollSkills = document.getElementById('btnGenRollSkills');
        const btnGenRandomAll = document.getElementById('btnGenRandomAll');
        const btnGenSpawn = document.getElementById('btnGenSpawn');
        const genFeedback = document.getElementById('genFeedback');

        const victoryOverlay = document.getElementById('victoryOverlay');
        const victoryKicker = document.getElementById('victoryKicker');
        const victoryTitle = document.getElementById('victoryTitle');
        const victoryDetails = document.getElementById('victoryDetails');
        const top10Title = document.getElementById('top10Title');
        const top10TableBody = document.getElementById('top10TableBody');
        const top10Detail = document.getElementById('top10Detail');
        const top10ScopeButtons = Array.from(document.querySelectorAll('.btn-scope'));
        const top10SortButtons = Array.from(document.querySelectorAll('.btn-sort'));
        const btnNextTournamentStage = document.getElementById('btnNextTournamentStage');
        const btnVictoryFastFinals = document.getElementById('btnVictoryFastFinals');
        const btnVictoryRestart = document.getElementById('btnVictoryRestart');
        const btnVictoryClose = document.getElementById('btnVictoryClose');

        const SKILL_COLOR_BY_NAME = {};
        for (let i = 0; i < Skills.allIds.length; i++) {
            const sd = Skills.definitions[Skills.allIds[i]];
            if (sd) SKILL_COLOR_BY_NAME[sd.name] = sd.color;
        }

        const world = new World({
            initialCharacters: DEFAULT_CONFIG.initialCharacters,
            zoneDurationSeconds: DEFAULT_CONFIG.zoneDurationSeconds,
        });
        const renderer = new Renderer(canvas);
        renderer.fitWorld(world.size);

        let paused = true;
        let simSpeed = 1;
        let selectedCharacter = null;
        let selectedMonster = null;
        let followSelected = false;
        let victoryShown = false;
        let top10Scope = 'top10';
        let top10SortMode = 'placement';
        let selectedTop10Id = null;
        let top10DetailTab = 'stats';
        let logMode = 'all';
        let logExpanded = false;

        const tournament = {
            active: false,
            stage: 0,
            totalQualifiers: 10,
            perQualifierAdvance: 10,
            finalists: [],
            stageRecorded: false,
            nameDeck: null,
            fastRunning: false,
            fastTimerId: null,
        };

        function switchSidebarTab(tab) {
            const isArena = tab === 'arena';
            tabBtnArena.classList.toggle('active', isArena);
            tabBtnGenerator.classList.toggle('active', !isArena);
            viewArena.classList.toggle('hidden', !isArena);
            viewGenerator.classList.toggle('hidden', isArena);
        }

        tabBtnArena.addEventListener('click', () => switchSidebarTab('arena'));
        tabBtnGenerator.addEventListener('click', () => switchSidebarTab('generator'));

        btnExpandLog.addEventListener('click', () => {
            logExpanded = !logExpanded;
            sidebar.classList.toggle('expanded-log', logExpanded);
            btnExpandLog.textContent = logExpanded ? '⤡ Обычный' : '⤢ Увеличить';
            btnExpandLog.classList.toggle('active', logExpanded);
            setTimeout(() => renderer.resize(), 180);
        });

        function initGeneratorControls() {
            genArchetype.innerHTML = ARCHETYPES.map(
                (a) => `<option value="${a.id}">${Utils.escapeHtml(a.name)}</option>`
            ).join('');

            const skillOpts = Skills.regularIds
                .map((id) => `<option value="${id}">${Utils.escapeHtml(Skills.definitions[id].name)}</option>`)
                .join('');

            genSkill1.innerHTML = skillOpts;
            genSkill2.innerHTML = `<option value="">— Без второго навыка —</option>${skillOpts}`;

            genArchetype.addEventListener('change', () => {
                const arch = ARCHETYPES.find((a) => a.id === genArchetype.value);
                if (arch) {
                    genColor.value = arch.color;
                    rollGeneratorStats();
                }
            });

            rollGeneratorAll();
        }

        function rollGeneratorStats() {
            const arch = ARCHETYPES.find((a) => a.id === genArchetype.value) || ARCHETYPES[0];
            const m = arch.mods;
            genHp.value = Math.round(Utils.rand(220, 280) * m.maxHp);
            genAttack.value = Math.round(Utils.rand(12, 19) * m.attack);
            genDefense.value = Math.round(Utils.rand(4, 10) * m.defense);
            genSpeed.value = Math.round(Utils.rand(58, 82) * m.moveSpeed);
            genVision.value = Math.round(Utils.rand(DEFAULT_CONFIG.minVisionRadius, DEFAULT_CONFIG.maxVisionRadius) * m.visionRadius);
            genCrit.value = Math.round(Utils.clamp(m.critChance + Utils.rand(-0.04, 0.06), 0.04, 0.45) * 100);
        }

        function rollGeneratorSkills() {
            const pool = Skills.regularIds.slice();
            const first = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
            genSkill1.value = first;
            if (Math.random() < 0.65 && pool.length > 0) {
                genSkill2.value = Utils.pick(pool);
            } else {
                genSkill2.value = '';
            }
        }

        function rollGeneratorAll() {
            const arch = Utils.pick(ARCHETYPES);
            genArchetype.value = arch.id;
            genColor.value = arch.color;
            genName.value = Utils.generateName(Utils.randInt(0, 550));
            rollGeneratorStats();
            rollGeneratorSkills();
        }

        btnGenRandomName.addEventListener('click', () => {
            genName.value = Utils.generateName(Utils.randInt(0, 550));
        });
        btnGenRollStats.addEventListener('click', rollGeneratorStats);
        btnGenRollSkills.addEventListener('click', rollGeneratorSkills);
        btnGenRandomAll.addEventListener('click', () => {
            rollGeneratorAll();
            genFeedback.classList.add('hidden');
        });

        btnGenSpawn.addEventListener('click', () => {
            if (world.finished) {
                genFeedback.className = 'gen-feedback error';
                genFeedback.textContent = 'Матч уже завершён. Нажмите «Перезапуск», чтобы добавить нового бойца.';
                return;
            }

            const skillIds = [genSkill1.value];
            if (genSkill2.value && genSkill2.value !== genSkill1.value) {
                skillIds.push(genSkill2.value);
            }

            const created = world.spawnCustomCharacter({
                name: genName.value.trim() || Utils.generateName(world.nextCharacterId),
                archetypeId: genArchetype.value,
                color: genColor.value,
                maxHp: parseFloat(genHp.value),
                attack: parseFloat(genAttack.value),
                defense: parseFloat(genDefense.value),
                moveSpeed: parseFloat(genSpeed.value),
                visionRadius: parseFloat(genVision.value),
                critChance: (parseFloat(genCrit.value) || 12) / 100,
                skillIds,
            });

            if (created) {
                selectCharacter(created);
                renderer.camera.x = created.x;
                renderer.camera.y = created.y;
                lastLeaderboardSignature = '';
                lastEventSignature = '';
                refreshUI();

                genFeedback.className = 'gen-feedback';
                genFeedback.innerHTML = `
                    <span>Добавлен: <strong>${Utils.escapeHtml(created.name)}</strong></span>
                    <button class="btn btn-xs" id="btnInspectCreated">Открыть</button>
                `;
                const openBtn = document.getElementById('btnInspectCreated');
                if (openBtn) {
                    openBtn.addEventListener('click', () => {
                        switchSidebarTab('arena');
                        selectCharacter(created);
                    });
                }
                genName.value = Utils.generateName(Utils.randInt(0, 550));
            }
        });

        initGeneratorControls();

        let isPointerDown = false;
        let hasDragged = false;
        let pointerDownX = 0;
        let pointerDownY = 0;
        let lastMouseX = 0;
        let lastMouseY = 0;

        canvas.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            isPointerDown = true;
            hasDragged = false;
            pointerDownX = e.clientX;
            pointerDownY = e.clientY;
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        });

        window.addEventListener('mousemove', (e) => {
            if (!isPointerDown) return;
            const dx = e.clientX - lastMouseX;
            const dy = e.clientY - lastMouseY;
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;

            if (!hasDragged && Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 5) {
                hasDragged = true;
                followSelected = false;
                updateFollowButton();
                viewportWrap.classList.add('dragging');
            }

            if (hasDragged) {
                renderer.panByScreenDelta(dx, dy);
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (!isPointerDown) return;
            isPointerDown = false;
            viewportWrap.classList.remove('dragging');

            if (!hasDragged) {
                const rect = canvas.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
                    const worldPt = renderer.screenToWorld(sx, sy);
                    const picked = world.findEntityAt(worldPt.x, worldPt.y, 20, renderer.camera.zoom);
                    if (picked) {
                        if (picked.isMonster) {
                            selectMonster(picked);
                        } else {
                            selectCharacter(picked);
                        }
                    }
                }
            }
        });

        canvas.addEventListener(
            'wheel',
            (e) => {
                e.preventDefault();
                const rect = canvas.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
                renderer.zoomAt(sx, sy, factor);
            },
            { passive: false }
        );

        canvas.addEventListener('dblclick', () => {
            followSelected = false;
            updateFollowButton();
            renderer.fitWorld(world.size);
        });

        window.addEventListener('resize', () => {
            renderer.resize();
        });

        function updatePauseButtonUI() {
            if (paused) {
                btnPause.textContent = world.elapsedTime === 0 ? '▶ Старт' : '▶ Продолжить';
                btnPause.classList.add('btn-start');
                btnPause.classList.remove('active');
            } else {
                btnPause.textContent = '⏸ Пауза';
                btnPause.classList.remove('btn-start');
                btnPause.classList.add('active');
            }
            const showBanner = paused && world.elapsedTime === 0 && !world.finished && !tournament.fastRunning;
            startBanner.classList.toggle('hidden', !showBanner);
        }

        function setPaused(val) {
            paused = val;
            updatePauseButtonUI();
        }

        btnPause.addEventListener('click', () => setPaused(!paused));
        btnBannerStart.addEventListener('click', () => setPaused(false));

        speedButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                simSpeed = Number(btn.dataset.speed) || 1;
                speedButtons.forEach((b) => b.classList.toggle('active', b === btn));
                if (paused) setPaused(false);
            });
        });

        btnVision.addEventListener('click', () => {
            renderer.options.showAllVision = !renderer.options.showAllVision;
            btnVision.classList.toggle('active', renderer.options.showAllVision);
        });

        btnGrid.addEventListener('click', () => {
            renderer.options.showGrid = !renderer.options.showGrid;
            btnGrid.classList.toggle('active', renderer.options.showGrid);
        });

        btnFitCamera.addEventListener('click', () => {
            followSelected = false;
            updateFollowButton();
            renderer.fitWorld(world.size);
        });

        btnFollow.addEventListener('click', () => {
            const active = selectedCharacter || selectedMonster;
            if (!active || !active.alive) return;
            followSelected = !followSelected;
            updateFollowButton();
        });

        btnCloseProfile.addEventListener('click', () => {
            selectCharacter(null);
        });

        function setLogMode(mode) {
            logMode = mode || 'all';
            logModeButtons.forEach((btn) => {
                btn.classList.toggle('active', btn.dataset.logMode === logMode);
            });
            lastEventSignature = '';
            renderEventLog();
        }

        logModeButtons.forEach((btn) => {
            btn.addEventListener('click', () => setLogMode(btn.dataset.logMode));
        });

        btnInspectorHistory.addEventListener('click', () => {
            if (!selectedCharacter) return;
            switchSidebarTab('arena');
            setLogMode('selected');
        });

        function applyRename() {
            if (!selectedCharacter) return;
            const nextName = inputRename.value.trim().slice(0, 28);
            if (!nextName || nextName === selectedCharacter.name) return;
            const oldName = selectedCharacter.name;
            selectedCharacter.name = nextName;
            const timeText = Utils.formatTime(world.elapsedTime);
            selectedCharacter.addHistory(timeText, `Переименован: ${oldName} → ${nextName}`, 'system');
            world.logEvent(`Переименован: ${oldName} → ${nextName}`, 'system', [selectedCharacter.id]);
            lastLeaderboardSignature = '';
            lastEventSignature = '';
            renderInspector();
            renderLeaderboard();
            renderEventLog();
            if (world.finished) {
                renderVictoryModal();
            }
        }

        btnSaveName.addEventListener('click', applyRename);
        inputRename.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                applyRename();
                inputRename.blur();
            }
        });

        top10ScopeButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                top10Scope = btn.dataset.scope || 'top10';
                top10ScopeButtons.forEach((b) => b.classList.toggle('active', b === btn));
                renderTop10Table();
            });
        });

        top10SortButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                top10SortMode = btn.dataset.sort || 'placement';
                top10SortButtons.forEach((b) => b.classList.toggle('active', b === btn));
                renderTop10Table();
            });
        });

        btnShowStats.addEventListener('click', () => {
            renderVictoryModal();
            victoryOverlay.classList.remove('hidden');
        });

        function stopFastForward() {
            if (tournament.fastTimerId) {
                clearTimeout(tournament.fastTimerId);
                tournament.fastTimerId = null;
            }
            tournament.fastRunning = false;
            world.fastMode = false;
        }

        function updateTournamentUI() {
            if (!tournament.active) {
                tournamentBar.classList.add('hidden');
                viewportWrap.classList.remove('has-tournament');
                return;
            }
            tournamentBar.classList.remove('hidden');
            viewportWrap.classList.add('has-tournament');

            const isFinals = tournament.stage > tournament.totalQualifiers;
            const targetFinalists = tournament.totalQualifiers * tournament.perQualifierAdvance;

            if (tournament.fastRunning) {
                tournamentStageText.textContent = `⏳ Симуляция отбора ${tournament.stage} / ${tournament.totalQualifiers}...`;
                tournamentProgressText.textContent = `В живых: ${world.aliveCharacters.length} · Отобрано: ${tournament.finalists.length} / ${targetFinalists}`;
            } else if (isFinals) {
                tournamentStageText.textContent = `🏆 СУПЕРФИНАЛ (${world.totalCharacters} финалистов)`;
                tournamentProgressText.textContent = 'Предметы и навыки сохранены · без монстров';
            } else {
                tournamentStageText.textContent = `🏆 Турнир · Отбор ${tournament.stage} / ${tournament.totalQualifiers}`;
                tournamentProgressText.textContent = `Отобрано: ${tournament.finalists.length} / ${targetFinalists}`;
            }

            btnSimStage.classList.toggle('hidden', isFinals);
            btnSimToFinals.classList.toggle('hidden', isFinals);
            btnSimStage.disabled = tournament.fastRunning || world.finished;
            btnSimToFinals.disabled = tournament.fastRunning;
            btnExitTournament.disabled = false;
        }

        function recordCurrentQualifierTop10() {
            if (!tournament.active || tournament.stage > tournament.totalQualifiers || tournament.stageRecorded) {
                return;
            }
            const top = world.getTopCharacters(tournament.perQualifierAdvance, 'placement');
            for (let i = 0; i < top.length; i++) {
                tournament.finalists.push(top[i].createFinalsSnapshot(tournament.stage, i + 1));
            }
            tournament.stageRecorded = true;
            updateTournamentUI();
        }

        function resetUiStateForNewMatch() {
            selectedCharacter = null;
            selectedMonster = null;
            selectedTop10Id = null;
            top10Scope = 'top10';
            top10ScopeButtons.forEach((b) => b.classList.toggle('active', b.dataset.scope === 'top10'));
            top10DetailTab = 'stats';
            followSelected = false;
            victoryShown = false;
            lastLeaderboardSignature = '';
            lastEventSignature = '';
            setLogMode('all');
            profileDrawer.classList.add('hidden');
            btnShowStats.classList.add('hidden');
            genFeedback.classList.add('hidden');
            victoryOverlay.classList.add('hidden');
            updateFollowButton();
            renderer.fitWorld(world.size);
        }

        function getQualifierParams() {
            const count = Math.max(
                tournament.perQualifierAdvance,
                Utils.clamp(parseInt(inputCount.value, 10) || DEFAULT_CONFIG.initialCharacters, 10, 500)
            );
            const mins = Utils.clamp(parseFloat(inputMinutes.value) || 20, 1, 60);
            inputCount.value = count;
            inputMinutes.value = mins;
            return { count, zoneDurationSeconds: Math.round(mins * 60) };
        }

        function launchTournamentStage(stageNum, autoResume) {
            stopFastForward();
            tournament.stage = stageNum;
            tournament.stageRecorded = false;
            const { count, zoneDurationSeconds } = getQualifierParams();

            if (stageNum <= tournament.totalQualifiers) {
                world.reset({
                    initialCharacters: count,
                    zoneDurationSeconds,
                    nameDeck: tournament.nameDeck,
                    stageLabel: `Турнир · Отбор ${stageNum}/${tournament.totalQualifiers}`,
                });
            } else {
                world.reset({
                    initialCharacters: tournament.finalists.length,
                    zoneDurationSeconds,
                    veterans: tournament.finalists,
                    disableMonsters: true,
                    stageLabel: '🏆 СУПЕРФИНАЛ',
                });
                world.logEvent(
                    `🏆 СУПЕРФИНАЛ готов! ${tournament.finalists.length} лучших бойцов из ${tournament.totalQualifiers} отборов (чистый PvP без монстров)!`,
                    'win'
                );
            }

            resetUiStateForNewMatch();
            setPaused(!autoResume);
            updateTournamentUI();
            refreshUI();
        }

        function startTournament() {
            stopFastForward();
            tournament.active = true;
            tournament.stage = 1;
            tournament.finalists = [];
            tournament.stageRecorded = false;
            tournament.nameDeck = Utils.createNameDeck();
            launchTournamentStage(1, false);
        }

        function exitTournament() {
            stopFastForward();
            tournament.active = false;
            tournament.stage = 0;
            tournament.finalists = [];
            tournament.stageRecorded = false;
            tournament.nameDeck = null;
            updateTournamentUI();
        }

        function startFastForward(targetMode) {
            if (!tournament.active || tournament.fastRunning || tournament.stage > tournament.totalQualifiers) return;
            if (world.finished) {
                recordCurrentQualifierTop10();
                if (targetMode === 'finals') {
                    if (tournament.stage < tournament.totalQualifiers) {
                        launchTournamentStage(tournament.stage + 1, false);
                    } else {
                        launchTournamentStage(tournament.totalQualifiers + 1, false);
                        return;
                    }
                } else {
                    return;
                }
            }

            tournament.fastRunning = true;
            paused = true;
            world.fastMode = true;
            victoryOverlay.classList.add('hidden');
            updatePauseButtonUI();
            updateTournamentUI();

            const fastDt = 0.05;
            const { count, zoneDurationSeconds } = getQualifierParams();

            function runChunk() {
                if (!tournament.active || !tournament.fastRunning) return;
                const startMs = performance.now();
                while (!world.finished && performance.now() - startMs < 24) {
                    world.step(fastDt);
                }

                if (world.finished) {
                    recordCurrentQualifierTop10();
                    if (targetMode === 'finals' && tournament.stage < tournament.totalQualifiers) {
                        tournament.stage += 1;
                        tournament.stageRecorded = false;
                        world.reset({
                            initialCharacters: count,
                            zoneDurationSeconds,
                            nameDeck: tournament.nameDeck,
                            stageLabel: `Турнир · Отбор ${tournament.stage}/${tournament.totalQualifiers}`,
                        });
                        updateTournamentUI();
                        tournament.fastTimerId = setTimeout(runChunk, 0);
                        return;
                    }
                    if (targetMode === 'finals' && tournament.stage >= tournament.totalQualifiers) {
                        stopFastForward();
                        launchTournamentStage(tournament.totalQualifiers + 1, false);
                        return;
                    }
                    stopFastForward();
                    victoryShown = true;
                    btnShowStats.classList.remove('hidden');
                    renderVictoryModal();
                    victoryOverlay.classList.remove('hidden');
                    updateTournamentUI();
                    refreshUI();
                    return;
                }

                updateTournamentUI();
                hudAlive.textContent = `${world.aliveCharacters.length} / ${world.totalCharacters}`;
                hudMonsters.textContent = String(world.monsters.length);
                hudTimer.textContent = Utils.formatTime(world.getRemainingZoneTime());
                tournament.fastTimerId = setTimeout(runChunk, 0);
            }

            tournament.fastTimerId = setTimeout(runChunk, 0);
        }

        function restartMatch() {
            exitTournament();
            const count = Utils.clamp(parseInt(inputCount.value, 10) || DEFAULT_CONFIG.initialCharacters, 2, 500);
            const mins = Utils.clamp(parseFloat(inputMinutes.value) || 20, 1, 60);
            inputCount.value = count;
            inputMinutes.value = mins;

            world.reset({
                initialCharacters: count,
                zoneDurationSeconds: Math.round(mins * 60),
            });

            resetUiStateForNewMatch();
            setPaused(true);
            refreshUI();
        }

        btnRestart.addEventListener('click', restartMatch);
        btnTournament.addEventListener('click', startTournament);
        btnSimStage.addEventListener('click', () => startFastForward('stage'));
        btnSimToFinals.addEventListener('click', () => startFastForward('finals'));
        btnExitTournament.addEventListener('click', restartMatch);
        btnNextTournamentStage.addEventListener('click', () => {
            if (!tournament.active) return;
            recordCurrentQualifierTop10();
            launchTournamentStage(tournament.stage + 1, false);
        });
        btnVictoryFastFinals.addEventListener('click', () => {
            if (!tournament.active) return;
            startFastForward('finals');
        });
        btnVictoryRestart.addEventListener('click', () => {
            if (tournament.active) {
                startTournament();
            } else {
                restartMatch();
            }
        });
        btnVictoryClose.addEventListener('click', () => {
            victoryOverlay.classList.add('hidden');
        });

        window.addEventListener('keydown', (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
            if (e.code === 'Space') {
                e.preventDefault();
                setPaused(!paused);
            } else if (e.code === 'Escape' && (selectedCharacter || selectedMonster)) {
                selectCharacter(null);
            }
        });

        function selectMonster(mon) {
            selectedCharacter = null;
            selectedMonster = mon || null;
            if (!selectedMonster) {
                followSelected = false;
                profileDrawer.classList.add('hidden');
            } else {
                profileTitle.textContent = 'Профиль монстра';
                renameBar.classList.add('hidden');
                btnInspectorHistory.classList.add('hidden');
                profileDrawer.classList.remove('hidden');
            }
            updateFollowButton();
            renderInspector();
            renderLeaderboard();
        }

        function selectCharacter(ch) {
            selectedMonster = null;
            selectedCharacter = ch || null;
            if (!selectedCharacter) {
                followSelected = false;
                profileDrawer.classList.add('hidden');
            } else {
                profileTitle.textContent = 'Профиль персонажа';
                renameBar.classList.remove('hidden');
                btnInspectorHistory.classList.remove('hidden');
                profileDrawer.classList.remove('hidden');
                inputRename.value = selectedCharacter.name;
            }
            updateFollowButton();
            lastEventSignature = '';
            renderInspector();
            renderLeaderboard();
            renderEventLog();
        }

        function updateFollowButton() {
            const active = selectedCharacter || selectedMonster;
            if (active && active.alive) {
                btnFollow.classList.remove('hidden');
                btnFollow.classList.toggle('active', followSelected);
                btnFollow.textContent = followSelected ? 'Слежу' : 'Следить';
            } else {
                btnFollow.classList.add('hidden');
                followSelected = false;
            }
        }

        function getSkillVisualClass(s) {
            if (s.containerOnly) return 'acquired-unique';
            if (s.monsterOnly) return 'acquired-monster';
            if (s.source === 'kill') return 'acquired-kill';
            if (s.source === 'container') return 'acquired-container';
            return '';
        }

        function buildSkillOriginBadge(s) {
            if (s.containerOnly) {
                return '<span class="skill-origin-badge origin-unique">★ Уникальный</span>';
            }
            if (s.monsterOnly) {
                return '<span class="skill-origin-badge origin-monster">🐾 Звериный</span>';
            }
            if (s.source === 'kill') {
                return '<span class="skill-origin-badge origin-kill">Трофей</span>';
            }
            if (s.source === 'container') {
                return '<span class="skill-origin-badge origin-container">Контейнер</span>';
            }
            return '';
        }

        function buildSkillPips(s) {
            const maxLv = DEFAULT_CONFIG.maxSkillLevel || 5;
            const isMax = s.level >= maxLv;
            let html = '<div class="skill-pips">';
            for (let i = 1; i <= maxLv; i++) {
                const filled = i <= s.level ? (isMax ? 'filled max' : 'filled') : '';
                const style = i <= s.level && !isMax ? ` style="background:${s.color}"` : '';
                html += `<span class="skill-pip ${filled}"${style}></span>`;
            }
            html += '</div>';
            return html;
        }

        function buildEquipmentGridHtml(ch) {
            return Items.slotIds
                .map((slotId) => {
                    const slotMeta = Items.slots[slotId];
                    const item = ch.equipment[slotId];
                    if (!item) {
                        return `
                            <div class="equip-slot">
                                <div class="equip-slot-head">
                                    <span>${slotMeta.icon} ${slotMeta.name}</span>
                                </div>
                                <div class="equip-item-empty">Пусто</div>
                            </div>
                        `;
                    }
                    return `
                        <div class="equip-slot rarity-${item.rarity}" title="${Utils.escapeHtml(item.rarityName)} — ${Utils.escapeHtml(item.summary)}">
                            <div class="equip-slot-head">
                                <span>${slotMeta.icon} ${slotMeta.name}</span>
                                <span class="equip-rarity-tag" style="color:${item.color}">${item.rarityShort}</span>
                            </div>
                            <div class="equip-item-name" style="color:${item.color}">${Utils.escapeHtml(item.name)}</div>
                            <div class="equip-item-stats">${Utils.escapeHtml(item.summary)}</div>
                        </div>
                    `;
                })
                .join('');
        }

        function formatStatBonus(val, suffix) {
            if (!val) return '';
            const s = suffix || '';
            return ` <span class="stat-bonus">(+${val}${s})</span>`;
        }

        const MONSTER_TRAIT_TEXT = {
            none: 'Обычные ближние атаки без особых эффектов.',
            poison: 'Ядовитые укусы: накладывает яд (3.6 урона/с на 3с, -25% к лечению).',
            light_poison: 'Жалящий яд: накладывает лёгкий яд (2.2 урона/с на 2.5с, -20% к лечению).',
            bleed: 'Рваные раны: накладывает кровотечение (3.5 урона/с на 3с, +50% при движении).',
            regen: 'Пассивная регенерация: восстанавливает 4.0 HP каждую секунду.',
            hydra_regen: 'Регенерация гидры (+2.2 HP/с) и замедляющий укус (-20% скорости на 1.5с).',
            pierce: 'Пробитие брони: атаки игнорируют 35% защиты цели.',
            splash: 'Удар по области: поражает всех рядом и замедляет цели.',
            blind: 'Ослепляющий взгляд: накладывает ослепление (28% промах на 1.4с).',
            sand_quake: 'Песчаный обвал: игнорирует 25% брони, бьёт по области и отталкивает врагов.',
            chill: 'Морозный натиск: замедляет цель на 20% и снижает скорость атаки на 1.5с.',
            ice_shield: 'Ледяной барьер: раз в 12с получает щит (70 HP), при сломе и ударах бьёт морозом по области.',
        };

        const MONSTER_TIER_INFO = {
            1: { label: 'Тир 1 · Обычный', rarities: 'Обычное (70%), Редкое (26%), Эпич. (4%)' },
            2: { label: 'Тир 2 · Сильный', rarities: 'Обыч. (18%), Редк. (56%), Эпич. (24%), Лег. (2%)' },
            3: { label: 'Тир 3 · Элитный', rarities: 'Редкое (22%), Эпическое (66%), Легендарное (12%)' },
        };

        function renderMonsterProfile(m) {
            const hpPct = Utils.clamp((m.hp / m.stats.maxHp) * 100, 0, 100);
            const biome = ArenaSim.Biomes.definitions[m.biome] || ArenaSim.Biomes.definitions.fields;
            const tierInfo = MONSTER_TIER_INFO[m.tier] || MONSTER_TIER_INFO[1];
            const statusText = !m.alive ? 'Повержен' : m.target && m.target.alive ? `Бой: ${m.target.name}` : 'Патруль';
            const statusClass = !m.alive ? '' : m.target && m.target.alive ? 'fighting' : 'hunting';
            const prefSlots = (m.def.preferredSlots || [])
                .map((sid) => `${Items.slots[sid].icon} ${Items.slots[sid].name}`)
                .join(', ');
            const monShieldText = m.shield > 0 ? ` (+${Math.round(m.shield)} щит)` : '';
            const sigDef = m.def.signatureSkill ? Skills.definitions[m.def.signatureSkill] : null;
            const sigChancePct = Math.round(ArenaSim.Monsters.getSkillDropChance(m.tier) * 100);
            const sigHtml = sigDef
                ? `
                    <div class="skills-title">Именной навык монстра (шанс ${sigChancePct}%)</div>
                    <div class="top10-skill-card acquired-monster" style="margin-bottom:10px">
                        <div class="top10-skill-head">
                            <span class="skill-left">
                                <span class="skill-dot" style="background:${sigDef.color}"></span>
                                <span class="skill-name">${Utils.escapeHtml(sigDef.name)}</span>
                            </span>
                            <span class="skill-origin-badge origin-monster">🐾 Звериный</span>
                        </div>
                        <div class="top10-skill-desc" style="color:#e2e8f0;margin-top:3px">${Utils.escapeHtml(sigDef.getDescription(1))}</div>
                    </div>
                `
                : '';

            inspectorContent.innerHTML = `
                <div class="inspector-head">
                    <div class="inspector-name-wrap">
                        <span class="inspector-swatch" style="background:${m.color}"></span>
                        <div>
                            <div class="inspector-name">${Utils.escapeHtml(m.name)}</div>
                            <div class="inspector-meta">${tierInfo.label}</div>
                        </div>
                    </div>
                    <span class="state-badge ${statusClass}">${Utils.escapeHtml(statusText)}</span>
                </div>

                <div class="biome-pill">
                    <span class="biome-pill-name">
                        <i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${biome.color}"></i>
                        Локация: ${Utils.escapeHtml(biome.name)}
                    </span>
                    <span class="biome-pill-desc">Обитает здесь</span>
                </div>

                <div class="hp-bar-wrap">
                    <div class="hp-bar-labels">
                        <span>Здоровье монстра</span>
                        <span class="mono">${Math.ceil(m.hp)} / ${m.stats.maxHp}${monShieldText}</span>
                    </div>
                    <div class="hp-bar-track">
                        <div class="hp-bar-fill" style="width:${hpPct.toFixed(1)}%;background:linear-gradient(90deg,#f59e0b,#ef4444)"></div>
                    </div>
                </div>

                <div class="skills-title">Характеристики</div>
                <div class="stat-grid">
                    <div class="stat-cell">
                        <div class="stat-cell-label">Атака</div>
                        <div class="stat-cell-val mono">${m.stats.attack}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Защита</div>
                        <div class="stat-cell-val mono">${m.stats.defense}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Скорость</div>
                        <div class="stat-cell-val mono">${m.stats.moveSpeed}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Крит</div>
                        <div class="stat-cell-val mono">${Math.round(m.stats.critChance * 100)}%</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Агро-радиус</div>
                        <div class="stat-cell-val mono">${m.def.aggroRadius}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Награда XP</div>
                        <div class="stat-cell-val mono">+${m.def.xpReward}</div>
                    </div>
                </div>

                <div class="skills-title">Особенность боя</div>
                <div class="top10-skill-card" style="margin-bottom:10px">
                    <div class="top10-skill-desc" style="color:#e2e8f0">${MONSTER_TRAIT_TEXT[m.def.trait] || MONSTER_TRAIT_TEXT.none}</div>
                </div>

                ${sigHtml}

                <div class="skills-title">Добыча (шанс ${Math.round(m.def.dropChance * 100)}%)</div>
                <div class="top10-skill-card">
                    <div class="top10-skill-desc" style="color:#e2e8f0;margin-bottom:4px"><strong>Чаще падает:</strong> ${prefSlots}</div>
                    <div class="top10-skill-desc"><strong>Редкости:</strong> ${tierInfo.rarities}</div>
                </div>
            `;
        }

        function renderInspector() {
            if (selectedMonster) {
                renderMonsterProfile(selectedMonster);
                return;
            }
            const ch = selectedCharacter;
            if (!ch) return;

            const maxHp = ch.getMaxHp();
            const hpPct = Utils.clamp((ch.hp / maxHp) * 100, 0, 100);
            const isMaxLevel = ch.level >= ch.maxLevel;
            const xpPct = isMaxLevel ? 100 : Utils.clamp((ch.xp / ch.xpToNext) * 100, 0, 100);
            const xpText = isMaxLevel ? `MAX (Ур. ${ch.maxLevel})` : `${ch.xp} / ${ch.xpToNext} XP`;
            const shieldText = ch.shield > 0 ? ` (+${Math.round(ch.shield)} щит)` : '';
            const maxLv = DEFAULT_CONFIG.maxSkillLevel || 5;
            const eq = ch.getEquipmentBonuses();
            const biome = ch.currentBiome || ArenaSim.Biomes.definitions.fields;
            const flankCount = ch.recentAttackers ? ch.recentAttackers.length : 0;
            const flankBonusPct = Math.round(ch.getFlankBonus(world) * 100);
            const flankBannerHtml =
                flankCount >= 2
                    ? `<div class="biome-pill" style="border-color:rgba(239,68,68,0.65);background:rgba(239,68,68,0.14);color:#fca5a5"><span class="biome-pill-name">Фланкирование (${flankCount} врага)</span><span class="biome-pill-desc" style="color:#fecaca">+${flankBonusPct}% урона</span></div>`
                    : '';

            const skillsHtml = ch.skills
                .map((s) => {
                    let statusText = 'Пассивный';
                    let readyClass = 'ready';
                    if (s.id === 'soul_harvest') {
                        const cap = 8 + 2 * (s.level - 1);
                        statusText = `Душ: ${ch.soulStacks}/${cap}`;
                    } else if (s.cooldown > 0) {
                        if (s.remainingCooldown > 500) {
                            statusText = 'Использован';
                            readyClass = '';
                        } else if (s.remainingCooldown > 0.05) {
                            statusText = `КД ${s.remainingCooldown.toFixed(1)}с`;
                            readyClass = '';
                        } else {
                            statusText = s.type === 'passive' ? 'Пассив (готов)' : 'Готов';
                        }
                    }
                    const visClass = getSkillVisualClass(s);
                    const originBadge = buildSkillOriginBadge(s);
                    const lvlText = s.level >= maxLv ? 'MAX' : `Ур.${s.level}/${maxLv}`;
                    const lvlClass = s.level >= maxLv ? 'max' : '';
                    return `
                        <div class="skill-item ${visClass}" title="${Utils.escapeHtml(s.description)}">
                            <div class="skill-item-top">
                                <div class="skill-left">
                                    <span class="skill-dot" style="background:${s.color}"></span>
                                    <span class="skill-name">${Utils.escapeHtml(s.name)}</span>
                                </div>
                                <span class="skill-status ${readyClass}">${statusText}</span>
                            </div>
                            <div class="skill-item-meta">
                                <div class="skill-badges">
                                    <span class="skill-lvl-badge ${lvlClass}">${lvlText}</span>
                                    ${originBadge}
                                </div>
                                ${buildSkillPips(s)}
                            </div>
                        </div>
                    `;
                })
                .join('');

            const qualBadge = ch.qualifierNum != null ? ` <span class="qualifier-badge">Отб. #${ch.qualifierNum}</span>` : '';
            inspectorContent.innerHTML = `
                <div class="inspector-head">
                    <div class="inspector-name-wrap">
                        <span class="inspector-swatch" style="background:${ch.color}"></span>
                        <div>
                            <div class="inspector-name">${Utils.escapeHtml(ch.name)}${qualBadge}</div>
                            <div class="inspector-meta">${Utils.escapeHtml(ch.archetype.name)} · Ур. ${ch.level} · PvP ${ch.kills} · PvE ${ch.monsterKills}</div>
                        </div>
                    </div>
                    <span class="state-badge ${ch.state}">${Utils.escapeHtml(ch.getStateLabel())}</span>
                </div>

                <div class="biome-pill">
                    <span class="biome-pill-name">
                        <i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${biome.color}"></i>
                        ${Utils.escapeHtml(biome.name)}
                    </span>
                    <span class="biome-pill-desc">${Utils.escapeHtml(biome.summary)}</span>
                </div>
                ${flankBannerHtml}

                <div class="hp-bar-wrap">
                    <div class="hp-bar-labels">
                        <span>Здоровье</span>
                        <span class="mono">${Math.ceil(ch.hp)} / ${maxHp}${shieldText}</span>
                    </div>
                    <div class="hp-bar-track">
                        <div class="hp-bar-fill" style="width:${hpPct.toFixed(1)}%"></div>
                    </div>
                </div>

                <div class="hp-bar-wrap">
                    <div class="hp-bar-labels">
                        <span>Опыт (PvP + PvE)</span>
                        <span class="mono">${xpText}</span>
                    </div>
                    <div class="hp-bar-track">
                        <div class="xp-bar-fill" style="width:${xpPct.toFixed(1)}%"></div>
                    </div>
                </div>

                <div class="skills-title">Снаряжение (${ch.getEquippedCount()}/4)</div>
                <div class="equip-grid">${buildEquipmentGridHtml(ch)}</div>

                <div class="skills-title">Характеристики</div>
                <div class="stat-grid">
                    <div class="stat-cell">
                        <div class="stat-cell-label">Атака</div>
                        <div class="stat-cell-val mono">${ch.getEffectiveAttack()}${formatStatBonus(eq.attack)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Защита</div>
                        <div class="stat-cell-val mono">${ch.getEffectiveDefense()}${formatStatBonus(eq.defense)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Скорость</div>
                        <div class="stat-cell-val mono">${Math.round(ch.getEffectiveMoveSpeed())}${formatStatBonus(eq.moveSpeed)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Обзор</div>
                        <div class="stat-cell-val mono">${ch.getVisionRadius()}${formatStatBonus(eq.visionRadius)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Крит</div>
                        <div class="stat-cell-val mono">${Math.round(ch.getEffectiveCritChance() * 100)}%${formatStatBonus(Math.round(eq.critChance * 100), '%')}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Макс. HP</div>
                        <div class="stat-cell-val mono">${maxHp}${formatStatBonus(eq.maxHp)}</div>
                    </div>
                </div>

                <div class="skills-title">Навыки (${ch.skills.length})</div>
                <div class="skill-list">${skillsHtml}</div>
            `;
        }

        let lastLeaderboardSignature = '';
        leaderboardList.addEventListener('click', (e) => {
            const row = e.target.closest('.leader-row');
            if (!row) return;
            const id = Number(row.dataset.id);
            const found = world.aliveCharacters.find((c) => c.id === id);
            if (found) {
                selectCharacter(found);
                renderer.camera.x = found.x;
                renderer.camera.y = found.y;
            }
        });

        function renderLeaderboard() {
            const top = world.aliveCharacters
                .slice()
                .sort((a, b) => b.level - a.level || b.kills - a.kills || b.monsterKills - a.monsterKills || b.hp - a.hp)
                .slice(0, 6);

            if (top.length === 0) {
                if (lastLeaderboardSignature !== 'empty') {
                    lastLeaderboardSignature = 'empty';
                    leaderboardList.innerHTML = '<div class="empty-note">Живых бойцов не осталось.</div>';
                }
                return;
            }

            const sig =
                top.map((c) => `${c.id}:${c.name}:${c.level}:${c.kills}:${c.monsterKills}`).join('|') +
                `|sel:${selectedCharacter ? selectedCharacter.id : 0}`;
            if (sig === lastLeaderboardSignature) return;
            lastLeaderboardSignature = sig;

            leaderboardList.innerHTML = top
                .map((ch, idx) => {
                    const sel = ch === selectedCharacter ? 'selected' : '';
                    return `
                        <div class="leader-row ${sel}" data-id="${ch.id}">
                            <div class="leader-left">
                                <span class="leader-rank">${idx + 1}</span>
                                <span class="inspector-swatch" style="background:${ch.color}"></span>
                                <span class="leader-name">${Utils.escapeHtml(ch.name)}</span>
                            </div>
                            <div class="leader-stats mono">
                                <span>Ур.${ch.level}</span>
                                <span title="Победы в PvP">⚔${ch.kills}</span>
                                <span title="Убито монстров">🐾${ch.monsterKills}</span>
                            </div>
                        </div>
                    `;
                })
                .join('');
        }

        top10TableBody.addEventListener('click', (e) => {
            const row = e.target.closest('tr[data-id]');
            if (!row) return;
            selectedTop10Id = Number(row.dataset.id);
            renderTop10Table();
        });

        top10Detail.addEventListener('click', (e) => {
            const tabBtn = e.target.closest('.btn-detail-tab');
            if (!tabBtn) return;
            top10DetailTab = tabBtn.dataset.detailTab || 'stats';
            renderTop10Table();
        });

        function buildDamageBreakdownHtml(ch) {
            const bySource = ch.damageBySource || {};
            const names = Object.keys(bySource);
            const entries = names
                .map((name) => {
                    const st = bySource[name];
                    return {
                        name,
                        total: Math.round(st.total || 0),
                        pvp: Math.round(st.pvp || 0),
                        pve: Math.round(st.pve || 0),
                        hits: st.hits || 0,
                        color: SKILL_COLOR_BY_NAME[name] || (name === 'Обычная атака' ? '#94a3b8' : '#38bdf8'),
                    };
                })
                .filter((e) => e.total > 0)
                .sort((a, b) => b.total - a.total);

            if (entries.length === 0) {
                return '<div class="empty-note">Персонаж не нанёс урона в этом матче.</div>';
            }

            let sumTotal = 0;
            let sumPvp = 0;
            let sumPve = 0;
            for (let i = 0; i < entries.length; i++) {
                sumTotal += entries[i].total;
                sumPvp += entries[i].pvp;
                sumPve += entries[i].pve;
            }
            const safeTotal = Math.max(1, sumTotal);

            const rowsHtml = entries
                .map((e) => {
                    const pct = (e.total / safeTotal) * 100;
                    const barW = Math.max(2, Math.min(100, pct));
                    return `
                        <div class="dmg-row">
                            <div class="dmg-row-head">
                                <span class="skill-left">
                                    <span class="skill-dot" style="background:${e.color}"></span>
                                    <span class="skill-name">${Utils.escapeHtml(e.name)}</span>
                                </span>
                                <span class="dmg-row-val mono">${e.total}<span class="dmg-row-pct">(${pct.toFixed(1)}%)</span></span>
                            </div>
                            <div class="dmg-row-bar">
                                <div class="dmg-row-fill" style="width:${barW.toFixed(1)}%;background:${e.color}"></div>
                            </div>
                            <div class="dmg-row-meta mono">PvP: ${e.pvp} · PvE: ${e.pve} · ударов/тиков: ${e.hits}</div>
                        </div>
                    `;
                })
                .join('');

            return `
                <div class="dmg-summary-grid">
                    <div class="stat-cell">
                        <div class="stat-cell-label">Всего урона</div>
                        <div class="stat-cell-val mono">${sumTotal}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">По бойцам (PvP)</div>
                        <div class="stat-cell-val mono">${sumPvp} (${Math.round((sumPvp / safeTotal) * 100)}%)</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">По монстрам (PvE)</div>
                        <div class="stat-cell-val mono">${sumPve} (${Math.round((sumPve / safeTotal) * 100)}%)</div>
                    </div>
                </div>
                <div class="skills-title">Урон по источникам (${entries.length})</div>
                <div class="dmg-breakdown-list">${rowsHtml}</div>
            `;
        }

        function renderTop10Detail(ch) {
            if (!ch) {
                top10Detail.innerHTML =
                    '<div class="empty-note">Нажмите на любого бойца из списка, чтобы посмотреть его снаряжение, характеристики, навыки, статистику урона и историю прогресса.</div>';
                return;
            }

            const place = ch.alive ? 1 : ch.placement || '—';
            const maxLv = DEFAULT_CONFIG.maxSkillLevel || 5;
            const isStats = top10DetailTab === 'stats';
            const isDamage = top10DetailTab === 'damage';
            const isHistory = top10DetailTab === 'history';
            const maxHp = ch.getMaxHp();

            let bodyHtml = '';
            if (isStats) {
                const skillsHtml = ch.skills
                    .map((s) => {
                        const typeTag =
                            s.id === 'phoenix_rebirth' && s.level < 5
                                ? 'Пассив · 1×/матч'
                                : s.type === 'passive'
                                ? s.cooldown > 0
                                    ? `Пассив · КД ${s.cooldown}с`
                                    : 'Пассивный'
                                : `Активный · КД ${s.cooldown}с`;
                        const visClass = getSkillVisualClass(s);
                        const originBadge = buildSkillOriginBadge(s);
                        const lvlText = s.level >= maxLv ? 'MAX' : `Ур.${s.level}/${maxLv}`;
                        const lvlClass = s.level >= maxLv ? 'max' : '';
                        return `
                            <div class="top10-skill-card ${visClass}">
                                <div class="top10-skill-head">
                                    <div class="skill-left">
                                        <span class="skill-dot" style="background:${s.color}"></span>
                                        <span class="skill-name">${Utils.escapeHtml(s.name)}</span>
                                    </div>
                                    <span class="skill-status">${typeTag}</span>
                                </div>
                                <div class="skill-item-meta" style="margin-bottom:4px">
                                    <div class="skill-badges">
                                        <span class="skill-lvl-badge ${lvlClass}">${lvlText}</span>
                                        ${originBadge}
                                    </div>
                                    ${buildSkillPips(s)}
                                </div>
                                <div class="top10-skill-desc">${Utils.escapeHtml(s.description)}</div>
                            </div>
                        `;
                    })
                    .join('');

                bodyHtml = `
                    <div class="skills-title">Снаряжение (${ch.getEquippedCount()}/4)</div>
                    <div class="equip-grid">${buildEquipmentGridHtml(ch)}</div>

                    <div class="stat-grid">
                        <div class="stat-cell">
                            <div class="stat-cell-label">Макс. HP</div>
                            <div class="stat-cell-val mono">${maxHp}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Атака</div>
                            <div class="stat-cell-val mono">${ch.getEffectiveAttack()}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Защита</div>
                            <div class="stat-cell-val mono">${ch.getEffectiveDefense()}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Скорость</div>
                            <div class="stat-cell-val mono">${Math.round(ch.getEffectiveMoveSpeed())}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Обзор</div>
                            <div class="stat-cell-val mono">${ch.getVisionRadius()}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Крит</div>
                            <div class="stat-cell-val mono">${Math.round(ch.getEffectiveCritChance() * 100)}%</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">PvP / PvE</div>
                            <div class="stat-cell-val mono">${ch.kills} / ${ch.monsterKills}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Урон / Получ.</div>
                            <div class="stat-cell-val mono">${Math.round(ch.damageDealt)} / ${Math.round(ch.damageTaken)}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Лечение</div>
                            <div class="stat-cell-val mono">${Math.round(ch.healingDone)}</div>
                        </div>
                    </div>

                    <div class="skills-title">Навыки (${ch.skills.length})</div>
                    <div class="top10-detail-skills">${skillsHtml}</div>
                `;
            } else if (isDamage) {
                bodyHtml = buildDamageBreakdownHtml(ch);
            } else {
                const entries = ch.history.slice();
                if (entries.length === 0) {
                    bodyHtml = '<div class="empty-note">Записей прогресса пока нет.</div>';
                } else {
                    bodyHtml = `<div class="event-log">${entries
                        .map(
                            (ev) => `
                                <div class="event-row ${ev.type}">
                                    <span class="event-time">${ev.time}</span>
                                    <span>${Utils.escapeHtml(ev.text)}</span>
                                </div>
                            `
                        )
                        .join('')}</div>`;
                }
            }

            const qualTag = ch.qualifierNum != null ? ` <span class="qualifier-badge">Отб. #${ch.qualifierNum}</span>` : '';
            top10Detail.innerHTML = `
                <div class="inspector-head">
                    <div class="inspector-name-wrap">
                        <span class="inspector-swatch" style="background:${ch.color}"></span>
                        <div>
                            <div class="inspector-name">#${place} ${Utils.escapeHtml(ch.name)}${qualTag}</div>
                            <div class="inspector-meta">${Utils.escapeHtml(ch.archetype.name)} · Ур. ${ch.level} · ${ch.alive ? 'Победитель' : 'Выбыл'}</div>
                        </div>
                    </div>
                </div>

                <div class="top10-detail-tabs">
                    <button class="btn btn-xs btn-detail-tab ${isStats ? 'active' : ''}" data-detail-tab="stats">Снаряжение и навыки</button>
                    <button class="btn btn-xs btn-detail-tab ${isDamage ? 'active' : ''}" data-detail-tab="damage">Урон</button>
                    <button class="btn btn-xs btn-detail-tab ${isHistory ? 'active' : ''}" data-detail-tab="history">История (${ch.history.length})</button>
                </div>

                ${bodyHtml}
            `;
        }

        function renderTop10Table() {
            const limit = top10Scope === 'all' ? 0 : 10;
            const rows = world.getTopCharacters(limit, top10SortMode);
            if (top10Title) {
                top10Title.textContent =
                    top10Scope === 'all'
                        ? `Статистика всех персонажей (${rows.length})`
                        : 'Статистика Топ-10 персонажей';
            }
            let selectedInList = rows.find((c) => c.id === selectedTop10Id) || null;
            if (!selectedInList && rows.length > 0) {
                selectedInList = rows[0];
                selectedTop10Id = selectedInList.id;
            }

            top10TableBody.innerHTML = rows
                .map((ch) => {
                    const place = ch.alive ? 1 : ch.placement || '—';
                    const classes = [];
                    if (place === 1) classes.push('top1-row');
                    if (ch.id === selectedTop10Id) classes.push('selected-row');
                    const qualSub = ch.qualifierNum != null ? ` · Отб.#${ch.qualifierNum}` : '';
                    return `
                        <tr class="${classes.join(' ')}" data-id="${ch.id}">
                            <td class="mono">#${place}</td>
                            <td>
                                <div class="top10-fighter-cell">
                                    <span class="inspector-swatch" style="background:${ch.color}"></span>
                                    <div>
                                        <div>${Utils.escapeHtml(ch.name)}</div>
                                        <div class="top10-sub">${Utils.escapeHtml(ch.archetype.name)} · Вещи: ${ch.getEquippedCount()}/4${qualSub}</div>
                                    </div>
                                </div>
                            </td>
                            <td class="mono">${ch.level}</td>
                            <td class="mono">${ch.kills}</td>
                            <td class="mono">${ch.monsterKills}</td>
                            <td class="mono">${Math.round(ch.damageDealt)}</td>
                            <td class="mono">${Utils.formatTime(ch.survivalTime)}</td>
                        </tr>
                    `;
                })
                .join('');

            renderTop10Detail(selectedInList);
        }

        function renderVictoryModal() {
            if (tournament.active && tournament.stage <= tournament.totalQualifiers) {
                recordCurrentQualifierTop10();
                const isLastQual = tournament.stage >= tournament.totalQualifiers;
                victoryKicker.textContent = `🏆 Турнир · Отбор ${tournament.stage} / ${tournament.totalQualifiers} завершён · Топ-10 вышли в Суперфинал`;
                btnNextTournamentStage.classList.remove('hidden');
                btnNextTournamentStage.textContent = isLastQual
                    ? `🏆 Начать Суперфинал (${tournament.finalists.length} бойцов)`
                    : `▶ Следующий отбор (${tournament.stage + 1}/${tournament.totalQualifiers})`;
                btnVictoryFastFinals.classList.toggle('hidden', isLastQual);
                btnVictoryRestart.textContent = 'Новый турнир';
            } else if (tournament.active && tournament.stage > tournament.totalQualifiers) {
                victoryKicker.textContent = '🏆 СУПЕРФИНАЛ ТУРНИРА ЗАВЕРШЁН';
                btnNextTournamentStage.classList.add('hidden');
                btnVictoryFastFinals.classList.add('hidden');
                btnVictoryRestart.textContent = 'Новый турнир';
            } else {
                victoryKicker.textContent = 'Матч завершён';
                btnNextTournamentStage.classList.add('hidden');
                btnVictoryFastFinals.classList.add('hidden');
                btnVictoryRestart.textContent = 'Новый матч';
            }

            if (world.winner) {
                const isChampion = tournament.active && tournament.stage > tournament.totalQualifiers;
                victoryTitle.textContent = isChampion
                    ? `🏆 ЧЕМПИОН ТУРНИРА: ${world.winner.name}`
                    : `Победитель: ${world.winner.name}`;
                const qualNote = world.winner.qualifierNum != null ? ` · Отбор #${world.winner.qualifierNum}` : '';
                victoryDetails.textContent =
                    `Архетип: ${world.winner.archetype.name}${qualNote} · Ур. ${world.winner.level} · PvP: ${world.winner.kills} · PvE: ${world.winner.monsterKills} · Урон: ${Math.round(world.winner.damageDealt)} · Время: ${Utils.formatTime(world.elapsedTime)}.`;
            } else {
                victoryTitle.textContent = 'Ничья!';
                victoryDetails.textContent = `Все бойцы пали одновременно за ${Utils.formatTime(world.elapsedTime)}.`;
            }
            renderTop10Table();
            updateTournamentUI();
        }

        eventLog.addEventListener('click', (e) => {
            const row = e.target.closest('.event-row[data-actor-id]');
            if (!row) return;
            const actorId = Number(row.dataset.actorId);
            const found = world.getCharacterById(actorId);
            if (found) {
                selectCharacter(found);
                setLogMode('selected');
                if (found.alive) {
                    renderer.camera.x = found.x;
                    renderer.camera.y = found.y;
                }
            }
        });

        let lastEventSignature = '';
        function renderEventLog() {
            if (logMode === 'selected') {
                if (!selectedCharacter) {
                    const sig = 'selected:none';
                    if (sig === lastEventSignature) return;
                    lastEventSignature = sig;
                    eventLog.innerHTML =
                        '<div class="empty-note">Выберите любого персонажа на карте, в топе или кликните по событию в общем логе, чтобы увидеть его полную историю прогресса.</div>';
                    return;
                }

                const hist = selectedCharacter.history;
                const sig = `selected:${selectedCharacter.id}:${selectedCharacter.name}:${hist.length}`;
                if (sig === lastEventSignature) return;
                lastEventSignature = sig;

                const banner = `
                    <div class="log-history-banner">
                        <span>Прогресс: ${Utils.escapeHtml(selectedCharacter.name)}</span>
                        <span>${hist.length} соб.</span>
                    </div>
                `;
                const rows = hist
                    .map(
                        (ev) => `
                            <div class="event-row ${ev.type}">
                                <span class="event-time">${ev.time}</span>
                                <span>${Utils.escapeHtml(ev.text)}</span>
                            </div>
                        `
                    )
                    .join('');
                eventLog.innerHTML = banner + rows;
                return;
            }

            let filtered = world.events;
            if (logMode === 'pvp') {
                filtered = world.events.filter((ev) => ev.type === 'kill' || ev.type === 'win' || ev.type === 'skill');
            } else if (logMode === 'pve') {
                filtered = world.events.filter((ev) => ev.type === 'pve' || ev.type === 'loot' || ev.type === 'container');
            }

            const maxItems = logExpanded ? 140 : 60;
            const topItem = filtered.length > 0 ? filtered[0].text : 'empty';
            const sig = `${logMode}:${logExpanded}:${filtered.length}:${topItem}`;
            if (sig === lastEventSignature) return;
            lastEventSignature = sig;

            if (filtered.length === 0) {
                eventLog.innerHTML = '<div class="empty-note">Событий в этой категории пока нет.</div>';
                return;
            }

            eventLog.innerHTML = filtered
                .slice(0, maxItems)
                .map((ev) => {
                    const actorId = ev.actorIds && ev.actorIds.length > 0 ? ev.actorIds[0] : null;
                    const clickAttr = actorId ? ` data-actor-id="${actorId}" title="Клик — профиль и история бойца"` : '';
                    const clickClass = actorId ? ' clickable' : '';
                    return `
                        <div class="event-row ${ev.type}${clickClass}"${clickAttr}>
                            <span class="event-time">${ev.time}</span>
                            <span>${Utils.escapeHtml(ev.text)}</span>
                        </div>
                    `;
                })
                .join('');
        }

        function refreshUI() {
            hudAlive.textContent = `${world.aliveCharacters.length} / ${world.totalCharacters}`;
            hudMonsters.textContent = String(world.monsters.length);
            const rem = world.getRemainingZoneTime();
            hudTimer.textContent = Utils.formatTime(rem);

            hudTimerBox.classList.toggle('danger', rem <= 60 || world.zone.closed);
            hudTimerBox.classList.toggle('warning', rem > 60 && rem <= 240);

            const zonePct = Math.max(0, Math.round((1 - world.zone.progress) * 100));
            const zoneDps = world.getCurrentZoneDps().toFixed(1);
            hudZonePct.textContent = `${zonePct}% (${zoneDps}/с)`;
            hudKills.textContent = `${world.totalKills} / ${world.totalMonsterKills}`;

            updatePauseButtonUI();
            updateFollowButton();
            renderInspector();
            renderLeaderboard();
            renderEventLog();

            if (world.finished && !victoryShown && !tournament.fastRunning) {
                victoryShown = true;
                btnShowStats.classList.remove('hidden');
                renderVictoryModal();
                victoryOverlay.classList.remove('hidden');
            }
        }

        let lastFrameTime = performance.now();
        let accumulator = 0;
        let uiTimer = 0;
        const fixedDt = DEFAULT_CONFIG.fixedTimeStep;

        function tick(now) {
            const rawDt = Math.min((now - lastFrameTime) / 1000, 0.1);
            lastFrameTime = now;

            if (!paused && !tournament.fastRunning) {
                accumulator += rawDt * simSpeed;
                const maxSteps = 24;
                let steps = 0;
                while (accumulator >= fixedDt && steps < maxSteps) {
                    world.step(fixedDt);
                    accumulator -= fixedDt;
                    steps++;
                }
                if (steps === maxSteps) {
                    accumulator = 0;
                }
            }

            const activeEntity = selectedCharacter || selectedMonster;
            if (followSelected && activeEntity && activeEntity.alive) {
                renderer.camera.x += (activeEntity.x - renderer.camera.x) * 0.16;
                renderer.camera.y += (activeEntity.y - renderer.camera.y) * 0.16;
            }

            renderer.render(world, activeEntity);

            uiTimer += rawDt;
            if (uiTimer >= 0.15) {
                uiTimer = 0;
                refreshUI();
            }

            requestAnimationFrame(tick);
        }

        setPaused(true);
        refreshUI();
        requestAnimationFrame(tick);
    }

    window.addEventListener('DOMContentLoaded', initApp);
})(window);
