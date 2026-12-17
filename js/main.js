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
        const btnPlayMode = document.getElementById('btnPlayMode');
        const inputCount = document.getElementById('inputCount');
        const inputMinutes = document.getElementById('inputMinutes');

        const playerHud = document.getElementById('playerHud');
        const playerHudTitle = document.getElementById('playerHudTitle');
        const playerHudMeta = document.getElementById('playerHudMeta');
        const playerHudHpFill = document.getElementById('playerHudHpFill');
        const playerHudHpText = document.getElementById('playerHudHpText');
        const playerHudXpFill = document.getElementById('playerHudXpFill');
        const playerHudXpText = document.getElementById('playerHudXpText');
        const playerSkillBar = document.getElementById('playerSkillBar');
        const btnPlayerAutoCast = document.getElementById('btnPlayerAutoCast');
        const btnPlayerInventory = document.getElementById('btnPlayerInventory');
        const btnExitPlayerMode = document.getElementById('btnExitPlayerMode');

        const playSetupOverlay = document.getElementById('playSetupOverlay');
        const playName = document.getElementById('playName');
        const btnPlayRandName = document.getElementById('btnPlayRandName');
        const playClass = document.getElementById('playClass');
        const playColor = document.getElementById('playColor');
        const playClassDesc = document.getElementById('playClassDesc');
        const playSkill1 = document.getElementById('playSkill1');
        const playSkill2 = document.getElementById('playSkill2');
        const btnStartPlayMode = document.getElementById('btnStartPlayMode');
        const btnCancelPlayMode = document.getElementById('btnCancelPlayMode');

        const playerChoiceOverlay = document.getElementById('playerChoiceOverlay');
        const choiceKicker = document.getElementById('choiceKicker');
        const choiceTitle = document.getElementById('choiceTitle');
        const choiceSub = document.getElementById('choiceSub');
        const playerChoiceBody = document.getElementById('playerChoiceBody');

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
        const profileTabs = document.getElementById('profileTabs');
        const profileTabButtons = Array.from(document.querySelectorAll('.btn-profile-tab'));
        const btnFavorite = document.getElementById('btnFavorite');
        const btnCloseProfile = document.getElementById('btnCloseProfile');
        const inspectorContent = document.getElementById('inspectorContent');
        const btnInspectorHistory = document.getElementById('btnInspectorHistory');
        const btnFollow = document.getElementById('btnFollow');
        const inputRename = document.getElementById('inputRename');
        const btnSaveName = document.getElementById('btnSaveName');

        const favoriteHud = document.getElementById('favoriteHud');
        const favHudTitle = document.getElementById('favHudTitle');
        const favHudHpFill = document.getElementById('favHudHpFill');
        const favHudMeta = document.getElementById('favHudMeta');
        const btnReclaimHero = document.getElementById('btnReclaimHero');
        const btnFavFocus = document.getElementById('btnFavFocus');
        const btnFavClear = document.getElementById('btnFavClear');

        const inputSearchLive = document.getElementById('inputSearchLive');
        const leaderboardList = document.getElementById('leaderboardList');
        const eventLog = document.getElementById('eventLog');
        const btnExpandLog = document.getElementById('btnExpandLog');
        const logModeButtons = Array.from(document.querySelectorAll('.btn-log-mode'));

        const genStatusNotice = document.getElementById('genStatusNotice');
        const genClassHint = document.getElementById('genClassHint');
        const genName = document.getElementById('genName');
        const btnGenRandomName = document.getElementById('btnGenRandomName');
        const genArchetype = document.getElementById('genArchetype');
        const genColor = document.getElementById('genColor');
        const genHp = document.getElementById('genHp');
        const genAttack = document.getElementById('genAttack');
        const genMagicPower = document.getElementById('genMagicPower');
        const genDefense = document.getElementById('genDefense');
        const genMagicResist = document.getElementById('genMagicResist');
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
        const inputSearchTop10 = document.getElementById('inputSearchTop10');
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
        let favoriteCharacter = null;
        let favoriteFinalsKey = null;
        let profileTab = 'info';
        let liveSearchQuery = '';
        let top10SearchQuery = '';
        let followSelected = false;
        let victoryShown = false;
        let top10Scope = 'top10';
        let top10SortMode = 'placement';
        let selectedTop10Id = null;
        let top10DetailTab = 'stats';
        let logMode = 'all';
        let logExpanded = false;
        let activePrompt = null;
        let lastPlayerHudSig = '';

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

            function updateGenClassHint() {
                const arch = ARCHETYPES.find((a) => a.id === genArchetype.value);
                if (!arch || !genClassHint) return;
                const styleTag = arch.attackStyle === 'ranged' ? `Дальний (${arch.attackRange})` : `Ближний (${arch.attackRange})`;
                genClassHint.innerHTML = `<strong style="color:${arch.color}">${Utils.escapeHtml(arch.passiveName || arch.name)}</strong> (${styleTag}): ${Utils.escapeHtml(arch.passiveDesc || '')}`;
            }

            genArchetype.addEventListener('change', () => {
                const arch = ARCHETYPES.find((a) => a.id === genArchetype.value);
                if (arch) {
                    genColor.value = arch.color;
                    rollGeneratorStats();
                    updateGenClassHint();
                }
            });

            rollGeneratorAll();
            updateGenClassHint();
        }

        function rollGeneratorStats() {
            const arch = ARCHETYPES.find((a) => a.id === genArchetype.value) || ARCHETYPES[0];
            const m = arch.mods;
            genHp.value = Math.round(Utils.rand(220, 280) * m.maxHp);
            genAttack.value = Math.round(Utils.rand(12, 19) * m.attack);
            if (genMagicPower) {
                genMagicPower.value = Math.round(Utils.rand(11, 17) * (m.magicPower != null ? m.magicPower : 1));
            }
            genDefense.value = Math.round(Utils.rand(4, 10) * m.defense);
            if (genMagicResist) {
                genMagicResist.value = Math.round(Utils.rand(4, 10) * (m.magicResist != null ? m.magicResist : 1));
            }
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
            const arch = ARCHETYPES.find((a) => a.id === genArchetype.value);
            if (arch && genClassHint) {
                const styleTag = arch.attackStyle === 'ranged' ? `Дальний (${arch.attackRange})` : `Ближний (${arch.attackRange})`;
                genClassHint.innerHTML = `<strong style="color:${arch.color}">${Utils.escapeHtml(arch.passiveName || arch.name)}</strong> (${styleTag}): ${Utils.escapeHtml(arch.passiveDesc || '')}`;
            }
            genFeedback.classList.add('hidden');
        });

        function canCreateCustomCharacter() {
            const isFinals = tournament.active && tournament.stage > tournament.totalQualifiers;
            return world.elapsedTime === 0 && !world.finished && !tournament.fastRunning && !isFinals && !world.playerMode;
        }

        function updateGeneratorAvailability() {
            const allowed = canCreateCustomCharacter();
            btnGenSpawn.disabled = !allowed;
            genStatusNotice.classList.toggle('locked', !allowed);
            if (allowed) {
                genStatusNotice.textContent =
                    'Созданный боец заменит случайного участника до старта матча (лимит сохранится) и сразу станет вашим фаворитом (★).';
            } else if (tournament.active && tournament.stage > tournament.totalQualifiers) {
                genStatusNotice.textContent =
                    'В Суперфинале участвуют только победители отборов — замена бойцов отключена.';
            } else if (world.finished) {
                genStatusNotice.textContent =
                    'Матч завершён. Нажмите «Перезапуск», чтобы создать своего бойца перед следующим стартом.';
            } else {
                genStatusNotice.textContent =
                    'Матч уже идёт! Создание бойца доступно только до старта (00:00), чтобы не заменить участника посреди битвы.';
            }
        }

        btnGenSpawn.addEventListener('click', () => {
            if (!canCreateCustomCharacter()) {
                genFeedback.className = 'gen-feedback error';
                genFeedback.textContent =
                    'Создавать и заменять бойца можно только до старта матча (00:00) вне Суперфинала.';
                return;
            }

            const skillIds = [genSkill1.value];
            if (genSkill2.value && genSkill2.value !== genSkill1.value) {
                skillIds.push(genSkill2.value);
            }

            const protectedIds = [];
            if (favoriteCharacter) protectedIds.push(favoriteCharacter.id);

            const res = world.replaceWithCustomCharacter(
                {
                    name: genName.value.trim() || Utils.generateName(world.nextCharacterId),
                    archetypeId: genArchetype.value,
                    color: genColor.value,
                    maxHp: parseFloat(genHp.value),
                    attack: parseFloat(genAttack.value),
                    magicPower: genMagicPower ? parseFloat(genMagicPower.value) : undefined,
                    defense: parseFloat(genDefense.value),
                    magicResist: genMagicResist ? parseFloat(genMagicResist.value) : undefined,
                    moveSpeed: parseFloat(genSpeed.value),
                    visionRadius: parseFloat(genVision.value),
                    critChance: (parseFloat(genCrit.value) || 12) / 100,
                    skillIds,
                },
                protectedIds
            );

            if (res && res.character) {
                const created = res.character;
                const replaced = res.replaced;
                if (selectedCharacter === replaced) {
                    selectedCharacter = null;
                }
                setFavoriteCharacter(created);
                selectCharacter(created);
                renderer.camera.x = created.x;
                renderer.camera.y = created.y;
                lastLeaderboardSignature = '';
                lastEventSignature = '';
                refreshUI();

                genFeedback.className = 'gen-feedback';
                genFeedback.innerHTML = `
                    <span>★ <strong>${Utils.escapeHtml(created.name)}</strong> заменил ${Utils.escapeHtml(replaced.name)}</span>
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
        let isMinimapDragging = false;
        let hasDragged = false;
        let pointerDownX = 0;
        let pointerDownY = 0;
        let lastMouseX = 0;
        let lastMouseY = 0;
        let playerMouseScreenX = null;
        let playerMouseScreenY = null;
        let playerMouseDownAt = 0;
        let playerMouseDownX = 0;
        let playerMouseDownY = 0;
        let playerHoldDragged = false;

        function syncPlayerMouseWorld() {
            if (
                !world ||
                !world.fogEnabled ||
                !world.player ||
                !world.player.alive ||
                !world.playerInput ||
                playerMouseScreenX == null ||
                playerMouseScreenY == null
            ) {
                return;
            }
            const wp = renderer.screenToWorld(playerMouseScreenX, playerMouseScreenY);
            const inp = world.playerInput;
            const p = world.player;
            inp.mouseWorldX = wp.x;
            inp.mouseWorldY = wp.y;
            if (inp.moveFollowMouse) {
                const dx = wp.x - p.x;
                const dy = wp.y - p.y;
                const d = Math.hypot(dx, dy);
                if (d > 8) {
                    inp.moveDirX = dx / d;
                    inp.moveDirY = dy / d;
                } else {
                    inp.moveDirX = 0;
                    inp.moveDirY = 0;
                }
                inp.moveTargetX = Utils.clamp(wp.x, p.radius + 4, world.size - p.radius - 4);
                inp.moveTargetY = Utils.clamp(wp.y, p.radius + 4, world.size - p.radius - 4);
            }
        }

        function moveCameraFromMinimapEvent(e) {
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            const mmRect = renderer.getMinimapRect();
            if (!mmRect) return false;
            const nx = Utils.clamp((sx - mmRect.x) / mmRect.size, 0, 1);
            const ny = Utils.clamp((sy - mmRect.y) / mmRect.size, 0, 1);
            renderer.camera.x = nx * world.size;
            renderer.camera.y = ny * world.size;
            followSelected = false;
            updateFollowButton();
            return true;
        }

        function clearPlayerHeldKeys() {
            if (!world || !world.playerInput) return;
            world.playerInput.interact = false;
            world.playerInput.moveFollowMouse = false;
            world.playerInput.moveDirX = 0;
            world.playerInput.moveDirY = 0;
            playerHoldDragged = false;
        }

        function updatePlayClassDesc() {
            const arch = ARCHETYPES.find((a) => a.id === playClass.value) || ARCHETYPES[0];
            if (!arch) return;
            playColor.value = arch.color;
            const styleLabel = arch.attackStyle === 'ranged' ? `Дальний (${arch.attackRange})` : `Ближний (${arch.attackRange})`;
            playClassDesc.textContent = `${styleLabel} · ${arch.passiveName}: ${arch.passiveDesc}`;
        }

        function initPlaySetupControls() {
            playClass.innerHTML = ARCHETYPES.map(
                (a) => `<option value="${a.id}">${Utils.escapeHtml(a.name)}</option>`
            ).join('');
            const skillOptions =
                `<option value="">Случайный навык</option>` +
                Skills.regularIds
                    .map((id) => `<option value="${id}">${Utils.escapeHtml(Skills.definitions[id].name)}</option>`)
                    .join('');
            playSkill1.innerHTML = skillOptions;
            playSkill2.innerHTML = skillOptions;
            playName.value = Utils.generateName(Utils.randInt(0, 550));
            updatePlayClassDesc();
        }

        initPlaySetupControls();

        playClass.addEventListener('change', updatePlayClassDesc);
        btnPlayRandName.addEventListener('click', () => {
            playName.value = Utils.generateName(Utils.randInt(0, 550));
        });

        function openPlaySetupModal() {
            switchSidebarTab('arena');
            playName.value = Utils.generateName(Utils.randInt(0, 550));
            playSetupOverlay.classList.remove('hidden');
            setPaused(true);
        }

        btnPlayMode.addEventListener('click', openPlaySetupModal);
        btnCancelPlayMode.addEventListener('click', () => {
            playSetupOverlay.classList.add('hidden');
        });

        function updatePlayerModeControlsLock() {
            const lockFog = Boolean(world.fogEnabled);
            speedButtons.forEach((b) => {
                const sp = Number(b.dataset.speed) || 1;
                b.disabled = lockFog && sp > 3;
            });
            btnVision.disabled = lockFog;
            btnFitCamera.disabled = lockFog;
            if (lockFog && simSpeed > 3) {
                simSpeed = 1;
                speedButtons.forEach((b) => b.classList.toggle('active', b.dataset.speed === '1'));
            }
        }

        function updatePlayerAutoCastBtn() {
            const on = Boolean(world.playerInput && world.playerInput.autoCast);
            btnPlayerAutoCast.classList.toggle('active', on);
            btnPlayerAutoCast.textContent = on ? 'Автокаст: ВКЛ (C)' : 'Автокаст: ВЫКЛ (C)';
        }

        function startPlayModeMatch() {
            exitTournament();
            const count = Utils.clamp(parseInt(inputCount.value, 10) || DEFAULT_CONFIG.initialCharacters, 2, 500);
            const mins = Utils.clamp(parseFloat(inputMinutes.value) || 20, 1, 60);
            inputCount.value = count;
            inputMinutes.value = mins;

            const skillIds = [playSkill1.value, playSkill2.value].filter(Boolean);
            const heroName = playName.value.trim().slice(0, 28) || Utils.generateName(0);
            const spec = {
                name: heroName,
                archetypeId: playClass.value,
                color: playColor.value,
                skillIds: skillIds.length > 0 ? skillIds : null,
            };

            activePrompt = null;
            playerChoiceOverlay.classList.add('hidden');
            playSetupOverlay.classList.add('hidden');

            world.reset({
                initialCharacters: count,
                zoneDurationSeconds: Math.round(mins * 60),
                playerSpec: spec,
            });
            renderer.resetFog();
            resetUiStateForNewMatch();
            if (world.player) {
                renderer.camera.x = world.player.x;
                renderer.camera.y = world.player.y;
                renderer.camera.zoom = 0.95;
            }
            updatePlayerModeControlsLock();
            updatePlayerAutoCastBtn();
            setPaused(false);
            refreshUI();
        }

        btnStartPlayMode.addEventListener('click', startPlayModeMatch);

        function exitPlayerModeToSpectator() {
            if (!world.playerMode) return;
            const former = world.player;
            if (former) {
                former.isPlayer = false;
                world.formerPlayer = former;
                world.player = null;
            }
            world.playerMode = false;
            world.fogEnabled = false;
            world.pendingPrompts = [];
            if (world.playerInput) {
                world.playerInput.aimingSlot = -1;
                world.playerInput.queuedSkillCast = null;
                world.playerInput.moveTargetX = null;
                world.playerInput.moveTargetY = null;
                world.playerInput.moveDirX = 0;
                world.playerInput.moveDirY = 0;
                world.playerInput.moveFollowMouse = false;
                world.playerInput.targetContainer = null;
                world.playerInput.manualTarget = null;
            }
            activePrompt = null;
            playerChoiceOverlay.classList.add('hidden');
            playerHud.classList.add('hidden');
            viewportWrap.classList.remove('aiming-skill', 'has-player-hud');
            if (former) {
                setFavoriteCharacter(former);
                renderer.camera.x = former.x;
                renderer.camera.y = former.y;
                renderer.camera.zoom = Math.min(Math.max(renderer.camera.zoom, 0.32), 0.55);
            } else {
                renderer.fitWorld(world.size);
            }
            updatePlayerModeControlsLock();
            refreshUI();
        }

        function reclaimFormerHero() {
            const hero = world.formerPlayer;
            if (!hero || !hero.alive || world.playerMode || world.finished) return;
            hero.isPlayer = true;
            world.player = hero;
            world.playerMode = true;
            world.fogEnabled = true;
            world.formerPlayer = null;
            if (world.playerInput) {
                world.playerInput.aimingSlot = -1;
                world.playerInput.queuedSkillCast = null;
                world.playerInput.moveTargetX = null;
                world.playerInput.moveTargetY = null;
                world.playerInput.moveDirX = 0;
                world.playerInput.moveDirY = 0;
                world.playerInput.moveFollowMouse = false;
                world.playerInput.targetContainer = null;
                world.playerInput.manualTarget = null;
            }
            followSelected = false;
            renderer.camera.x = hero.x;
            renderer.camera.y = hero.y;
            renderer.camera.zoom = 0.95;
            updatePlayerModeControlsLock();
            updatePlayerAutoCastBtn();
            lastPlayerHudSig = '';
            refreshUI();
        }

        btnExitPlayerMode.addEventListener('click', () => {
            exitPlayerModeToSpectator();
        });

        btnReclaimHero.addEventListener('click', (e) => {
            e.stopPropagation();
            reclaimFormerHero();
        });

        btnPlayerAutoCast.addEventListener('click', () => {
            if (!world.playerMode) return;
            world.playerInput.autoCast = !world.playerInput.autoCast;
            updatePlayerAutoCastBtn();
        });

        btnPlayerInventory.addEventListener('click', () => {
            if (!world.playerMode || !world.player) return;
            selectCharacter(selectedCharacter === world.player ? null : world.player);
        });

        playerSkillBar.addEventListener('click', (e) => {
            const btn = e.target.closest('.player-skill-slot[data-slot]');
            if (!btn || !world.playerMode || activePrompt || paused || !world.player || !world.player.alive) return;
            const slot = Number(btn.dataset.slot);
            if (Number.isNaN(slot)) return;
            const inst = world.player.skills[slot];
            if (!inst || inst.type !== 'active') return;
            if (inst.remainingCooldown > 0.05) {
                world.addEffect({
                    type: 'floatText',
                    x: world.player.x,
                    y: world.player.y - world.player.radius - 16,
                    text: `КД ${inst.remainingCooldown.toFixed(1)}с`,
                    color: '#fca5a5',
                    duration: 0.7,
                });
                return;
            }
            world.playerInput.aimingSlot = world.playerInput.aimingSlot === slot ? -1 : slot;
            lastPlayerHudSig = '';
            renderPlayerHud();
        });

        function handlePlayerMapPointerDown(e, sx, sy) {
            if (!world.fogEnabled || !world.player || !world.player.alive) return;
            if (renderer.minimapScreenToWorld(sx, sy, world.size)) return;
            playerMouseScreenX = sx;
            playerMouseScreenY = sy;
            const wp = renderer.screenToWorld(sx, sy);
            const inp = world.playerInput;
            const p = world.player;
            const visionR = p.getVisionRadius();
            inp.mouseWorldX = wp.x;
            inp.mouseWorldY = wp.y;

            if (e.button === 2) {
                if (inp.aimingSlot >= 0) {
                    inp.aimingSlot = -1;
                    lastPlayerHudSig = '';
                    renderPlayerHud();
                }
                inp.queuedSkillCast = null;
            } else if (e.button === 0) {
                if (inp.aimingSlot >= 0) {
                    const slotToCast = inp.aimingSlot;
                    const aim = p.resolvePlayerAim(slotToCast, wp.x, wp.y, world);
                    if (aim && aim.canCastNow) {
                        inp.queuedSkillCast = null;
                        inp.castPointX = wp.x;
                        inp.castPointY = wp.y;
                        inp.castSlot = slotToCast;
                        return;
                    }
                    if (aim && !aim.meta.allowGround) {
                        const pickedAim = world.findEntityAt(wp.x, wp.y, 28, renderer.camera.zoom);
                        if (
                            pickedAim &&
                            pickedAim !== p &&
                            pickedAim.alive &&
                            pickedAim.stealthTimer <= 0 &&
                            (pickedAim.burrowTimer || 0) <= 0 &&
                            Math.hypot(pickedAim.x - p.x, pickedAim.y - p.y) <= visionR * 1.15
                        ) {
                            inp.queuedSkillCast = { slot: slotToCast, target: pickedAim };
                            inp.manualTarget = pickedAim;
                            inp.targetContainer = null;
                            inp.moveTargetX = null;
                            inp.moveTargetY = null;
                            inp.moveDirX = 0;
                            inp.moveDirY = 0;
                            inp.moveFollowMouse = false;
                            inp.aimingSlot = -1;
                            lastPlayerHudSig = '';
                            renderPlayerHud();
                            return;
                        }
                        inp.aimingSlot = -1;
                        inp.queuedSkillCast = null;
                        lastPlayerHudSig = '';
                        renderPlayerHud();
                    } else {
                        if (aim && aim.reason) {
                            world.addEffect({
                                type: 'floatText',
                                x: p.x,
                                y: p.y - p.radius - 16,
                                text: aim.reason,
                                color: '#fca5a5',
                                duration: 0.75,
                            });
                        }
                        inp.aimingSlot = -1;
                        lastPlayerHudSig = '';
                        renderPlayerHud();
                        return;
                    }
                } else {
                    inp.queuedSkillCast = null;
                }
            } else {
                return;
            }

            const picked = world.findEntityAt(wp.x, wp.y, 24, renderer.camera.zoom);
            if (
                picked &&
                picked !== p &&
                picked.alive &&
                picked.stealthTimer <= 0 &&
                (picked.burrowTimer || 0) <= 0 &&
                Math.hypot(picked.x - p.x, picked.y - p.y) <= visionR * 1.12
            ) {
                inp.manualTarget = picked;
                inp.targetContainer = null;
                inp.moveTargetX = null;
                inp.moveTargetY = null;
                inp.moveDirX = 0;
                inp.moveDirY = 0;
                inp.moveFollowMouse = false;
                return;
            }

            const pickedCont = world.findContainerAt(wp.x, wp.y, 20, renderer.camera.zoom);
            if (pickedCont && Math.hypot(pickedCont.x - p.x, pickedCont.y - p.y) <= visionR * 1.12) {
                inp.targetContainer = pickedCont;
                inp.manualTarget = null;
                inp.moveTargetX = null;
                inp.moveTargetY = null;
                inp.moveDirX = 0;
                inp.moveDirY = 0;
                inp.moveFollowMouse = false;
                return;
            }

            inp.manualTarget = null;
            inp.targetContainer = null;
            inp.moveTargetX = Utils.clamp(wp.x, p.radius + 4, world.size - p.radius - 4);
            inp.moveTargetY = Utils.clamp(wp.y, p.radius + 4, world.size - p.radius - 4);
            const hdx = wp.x - p.x;
            const hdy = wp.y - p.y;
            const hd = Math.hypot(hdx, hdy);
            inp.moveDirX = hd > 8 ? hdx / hd : 0;
            inp.moveDirY = hd > 8 ? hdy / hd : 0;
            inp.moveFollowMouse = true;
            playerMouseDownAt = performance.now();
            playerMouseDownX = sx;
            playerMouseDownY = sy;
            playerHoldDragged = false;
            inp.movePingX = inp.moveTargetX;
            inp.movePingY = inp.moveTargetY;
            inp.movePingTimer = 0.45;
        }

        canvas.addEventListener('contextmenu', (e) => {
            if (world.fogEnabled) e.preventDefault();
        });

        canvas.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            if (world.fogEnabled) {
                if (e.button === 0 || e.button === 2) {
                    handlePlayerMapPointerDown(e, sx, sy);
                }
                return;
            }
            if (e.button !== 0) return;
            const mmPt = renderer.minimapScreenToWorld(sx, sy, world.size);
            if (mmPt) {
                isMinimapDragging = true;
                renderer.camera.x = mmPt.x;
                renderer.camera.y = mmPt.y;
                followSelected = false;
                updateFollowButton();
                return;
            }
            isPointerDown = true;
            hasDragged = false;
            pointerDownX = e.clientX;
            pointerDownY = e.clientY;
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        });

        window.addEventListener('mousemove', (e) => {
            if (world.fogEnabled && world.player) {
                const rect = canvas.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                playerMouseScreenX = sx;
                playerMouseScreenY = sy;
                if (
                    world.playerInput &&
                    world.playerInput.moveFollowMouse &&
                    !playerHoldDragged &&
                    Math.hypot(sx - playerMouseDownX, sy - playerMouseDownY) > 6
                ) {
                    playerHoldDragged = true;
                }
                syncPlayerMouseWorld();
            }
            if (isMinimapDragging) {
                moveCameraFromMinimapEvent(e);
                return;
            }
            if (!isPointerDown) return;
            if (world.fogEnabled) return;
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
            if (world.fogEnabled) {
                if (world.playerInput && world.playerInput.moveFollowMouse) {
                    const heldMs = performance.now() - playerMouseDownAt;
                    world.playerInput.moveFollowMouse = false;
                    world.playerInput.moveDirX = 0;
                    world.playerInput.moveDirY = 0;
                    if (playerHoldDragged || heldMs >= 180) {
                        world.playerInput.moveTargetX = null;
                        world.playerInput.moveTargetY = null;
                    }
                    playerHoldDragged = false;
                }
                return;
            }
            if (isMinimapDragging) {
                isMinimapDragging = false;
                return;
            }
            if (!isPointerDown) return;
            isPointerDown = false;
            viewportWrap.classList.remove('dragging');

            if (!hasDragged) {
                const rect = canvas.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
                    if (renderer.minimapScreenToWorld(sx, sy, world.size)) return;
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
                const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
                if (world.fogEnabled) {
                    renderer.camera.zoom = Utils.clamp(renderer.camera.zoom * factor, 0.45, 1.65);
                    return;
                }
                const rect = canvas.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                renderer.zoomAt(sx, sy, factor);
            },
            { passive: false }
        );

        canvas.addEventListener('dblclick', () => {
            if (world.fogEnabled) {
                renderer.camera.zoom = 0.95;
                return;
            }
            followSelected = false;
            updateFollowButton();
            renderer.fitWorld(world.size);
        });

        window.addEventListener('resize', () => {
            renderer.resize();
        });

        function updatePauseButtonUI() {
            if (world.finished) {
                btnPause.textContent = '✓ Завершён';
                btnPause.disabled = true;
                btnPause.classList.remove('btn-start');
                btnPause.classList.remove('active');
            } else {
                btnPause.disabled = false;
                if (paused) {
                    btnPause.textContent = world.elapsedTime === 0 ? '▶ Старт' : '▶ Продолжить';
                    btnPause.classList.add('btn-start');
                    btnPause.classList.remove('active');
                } else {
                    btnPause.textContent = '⏸ Пауза';
                    btnPause.classList.remove('btn-start');
                    btnPause.classList.add('active');
                }
            }
            const showBanner = paused && world.elapsedTime === 0 && !world.finished && !tournament.fastRunning;
            startBanner.classList.toggle('hidden', !showBanner);
        }

        function setPaused(val) {
            if (world.finished && !val) return;
            paused = val;
            lastSimRealTime = Date.now();
            accumulator = 0;
            if (paused) {
                stopBackgroundTicker();
            } else if (document.hidden && !tournament.fastRunning && !activePrompt) {
                startBackgroundTicker();
            }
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

        function setFavoriteCharacter(ch) {
            favoriteCharacter = ch || null;
            if (favoriteCharacter && tournament.active && tournament.stage <= tournament.totalQualifiers) {
                favoriteFinalsKey = { name: favoriteCharacter.name, qualifierNum: tournament.stage };
            } else if (!favoriteCharacter) {
                favoriteFinalsKey = null;
            }
            viewportWrap.classList.toggle('has-favorite', Boolean(favoriteCharacter));
            updateFavoriteButton();
            renderFavoriteHud();
            lastLeaderboardSignature = '';
            renderLeaderboard();
        }

        function updateFavoriteButton() {
            if (!selectedCharacter) {
                btnFavorite.classList.add('hidden');
                return;
            }
            btnFavorite.classList.remove('hidden');
            const isFav = selectedCharacter === favoriteCharacter;
            btnFavorite.classList.toggle('active', isFav);
            btnFavorite.textContent = isFav ? '★ Мой' : '☆ Болеть';
        }

        function renderFavoriteHud() {
            if (!favoriteCharacter) {
                favoriteHud.classList.add('hidden');
                viewportWrap.classList.remove('has-favorite');
                return;
            }
            favoriteHud.classList.remove('hidden');
            viewportWrap.classList.add('has-favorite');
            const ch = favoriteCharacter;
            const maxHp = ch.getMaxHp();
            const hpPct = ch.alive ? Utils.clamp((ch.hp / maxHp) * 100, 0, 100) : 0;
            const isWin = ch.state === 'winner' || (world.finished && world.winner === ch);
            favoriteHud.classList.toggle('dead', !ch.alive);
            favoriteHud.classList.toggle('winner', isWin);
            favHudTitle.textContent = `★ ${ch.name}`;
            favHudHpFill.style.width = `${hpPct.toFixed(1)}%`;
            const statusStr = isWin
                ? '🏆 Победитель'
                : !ch.alive
                ? `Выбыл #${ch.placement || '—'}`
                : ch.getStateLabel();
            favHudMeta.innerHTML = `<span>Ур.${ch.level} · ⚔${ch.kills} · 🐾${ch.monsterKills}</span><span>${Utils.escapeHtml(statusStr)}</span>`;
            const canReclaim = Boolean(
                world.formerPlayer &&
                ch === world.formerPlayer &&
                ch.alive &&
                !world.playerMode &&
                !world.finished
            );
            btnReclaimHero.classList.toggle('hidden', !canReclaim);
        }

        btnFavorite.addEventListener('click', () => {
            if (!selectedCharacter) return;
            if (favoriteCharacter === selectedCharacter) {
                setFavoriteCharacter(null);
            } else {
                setFavoriteCharacter(selectedCharacter);
            }
        });

        function focusOnFavorite() {
            if (!favoriteCharacter) return;
            selectCharacter(favoriteCharacter);
            if (favoriteCharacter.alive) {
                renderer.camera.x = favoriteCharacter.x;
                renderer.camera.y = favoriteCharacter.y;
                if (renderer.camera.zoom < 0.35) {
                    renderer.camera.zoom = 0.55;
                }
            }
        }

        favoriteHud.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            focusOnFavorite();
        });
        btnFavFocus.addEventListener('click', focusOnFavorite);
        btnFavClear.addEventListener('click', () => setFavoriteCharacter(null));

        profileTabButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                profileTab = btn.dataset.profileTab || 'info';
                profileTabButtons.forEach((b) => b.classList.toggle('active', b === btn));
                renderInspector();
            });
        });

        inputSearchLive.addEventListener('input', () => {
            liveSearchQuery = inputSearchLive.value.trim().toLowerCase();
            lastLeaderboardSignature = '';
            renderLeaderboard();
        });

        inputSearchTop10.addEventListener('input', () => {
            top10SearchQuery = inputSearchTop10.value.trim().toLowerCase();
            renderTop10Table();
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
            if (selectedCharacter === favoriteCharacter && favoriteFinalsKey) {
                favoriteFinalsKey.name = nextName;
            }
            const timeText = Utils.formatTime(world.elapsedTime);
            selectedCharacter.addHistory(timeText, `Переименован: ${oldName} → ${nextName}`, 'system');
            world.logEvent(`Переименован: ${oldName} → ${nextName}`, 'system', [selectedCharacter.id]);
            lastLeaderboardSignature = '';
            lastEventSignature = '';
            renderInspector();
            renderFavoriteHud();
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
            const wasHidden = tournamentBar.classList.contains('hidden');
            if (!tournament.active) {
                tournamentBar.classList.add('hidden');
                if (!wasHidden) {
                    setTimeout(() => renderer.resize(), 0);
                }
                return;
            }
            tournamentBar.classList.remove('hidden');
            if (wasHidden) {
                setTimeout(() => {
                    renderer.resize();
                    renderer.fitWorld(world.size);
                }, 0);
            }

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

        function resetUiStateForNewMatch(preserveFavoriteKey) {
            selectedCharacter = null;
            selectedMonster = null;
            selectedTop10Id = null;
            profileTab = 'info';
            profileTabButtons.forEach((b) => b.classList.toggle('active', b.dataset.profileTab === 'info'));
            top10Scope = 'top10';
            top10ScopeButtons.forEach((b) => b.classList.toggle('active', b.dataset.scope === 'top10'));
            top10SortMode = 'placement';
            top10SortButtons.forEach((b) => b.classList.toggle('active', b.dataset.sort === 'placement'));
            top10DetailTab = 'stats';
            liveSearchQuery = '';
            top10SearchQuery = '';
            inputSearchLive.value = '';
            inputSearchTop10.value = '';
            followSelected = false;
            victoryShown = false;
            lastLeaderboardSignature = '';
            lastEventSignature = '';
            lastPlayerHudSig = '';
            stopBackgroundTicker();
            lastSimRealTime = Date.now();
            accumulator = 0;
            if (!preserveFavoriteKey) {
                favoriteCharacter = null;
                favoriteFinalsKey = null;
            } else {
                favoriteCharacter = null;
                if (favoriteFinalsKey && tournament.active && tournament.stage > tournament.totalQualifiers) {
                    const matched = world.characters.find(
                        (c) => c.name === favoriteFinalsKey.name && c.qualifierNum === favoriteFinalsKey.qualifierNum
                    );
                    if (matched) {
                        favoriteCharacter = matched;
                    }
                }
            }
            setLogMode('all');
            profileDrawer.classList.add('hidden');
            viewportWrap.classList.remove('has-profile');
            btnShowStats.classList.add('hidden');
            genFeedback.classList.add('hidden');
            victoryOverlay.classList.add('hidden');
            updateFollowButton();
            updateFavoriteButton();
            renderFavoriteHud();
            updateGeneratorAvailability();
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

            resetUiStateForNewMatch(true);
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
            world.fogEnabled = false;
            world.playerMode = false;
            world.pendingPrompts = [];
            activePrompt = null;
            playerChoiceOverlay.classList.add('hidden');
            playSetupOverlay.classList.add('hidden');
            playerHud.classList.add('hidden');
            updatePlayerModeControlsLock();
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
        btnTournament.addEventListener('click', () => {
            world.fogEnabled = false;
            world.playerMode = false;
            world.pendingPrompts = [];
            activePrompt = null;
            playerChoiceOverlay.classList.add('hidden');
            playSetupOverlay.classList.add('hidden');
            playerHud.classList.add('hidden');
            updatePlayerModeControlsLock();
            startTournament();
        });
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
            const setupOpen = !playSetupOverlay.classList.contains('hidden');
            if (activePrompt || setupOpen) {
                if (e.code === 'Space') e.preventDefault();
                if (e.code === 'Escape' && setupOpen) playSetupOverlay.classList.add('hidden');
                return;
            }
            if (world.playerMode && world.player && world.player.alive) {
                if (e.code === 'KeyS') {
                    world.playerInput.moveTargetX = null;
                    world.playerInput.moveTargetY = null;
                    world.playerInput.moveDirX = 0;
                    world.playerInput.moveDirY = 0;
                    world.playerInput.moveFollowMouse = false;
                    world.playerInput.targetContainer = null;
                    world.playerInput.manualTarget = null;
                    world.playerInput.queuedSkillCast = null;
                } else if (e.code === 'KeyE') {
                    world.playerInput.interact = true;
                } else if (e.code === 'KeyC') {
                    world.playerInput.autoCast = !world.playerInput.autoCast;
                    updatePlayerAutoCastBtn();
                } else if (e.code === 'KeyI') {
                    selectCharacter(selectedCharacter === world.player ? null : world.player);
                } else if (e.code >= 'Digit1' && e.code <= 'Digit5') {
                    const slotIdx = Number(e.code.replace('Digit', '')) - 1;
                    if (!paused) {
                        const inst = world.player.skills[slotIdx];
                        if (inst && inst.type === 'active') {
                            if (inst.remainingCooldown > 0.05) {
                                world.addEffect({
                                    type: 'floatText',
                                    x: world.player.x,
                                    y: world.player.y - world.player.radius - 16,
                                    text: `КД ${inst.remainingCooldown.toFixed(1)}с`,
                                    color: '#fca5a5',
                                    duration: 0.7,
                                });
                            } else if (world.playerInput.aimingSlot === slotIdx) {
                                world.playerInput.castPointX = world.playerInput.mouseWorldX;
                                world.playerInput.castPointY = world.playerInput.mouseWorldY;
                                world.playerInput.castSlot = slotIdx;
                            } else {
                                world.playerInput.aimingSlot = slotIdx;
                                lastPlayerHudSig = '';
                                renderPlayerHud();
                            }
                        }
                    }
                }
            }
            if (e.code === 'Space') {
                e.preventDefault();
                setPaused(!paused);
            } else if (e.code === 'Escape') {
                if (world.fogEnabled && world.playerInput && (world.playerInput.aimingSlot >= 0 || world.playerInput.queuedSkillCast)) {
                    world.playerInput.aimingSlot = -1;
                    world.playerInput.queuedSkillCast = null;
                    lastPlayerHudSig = '';
                    renderPlayerHud();
                } else if (selectedCharacter || selectedMonster) {
                    selectCharacter(null);
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            if (!world.playerInput) return;
            if (e.code === 'KeyE') world.playerInput.interact = false;
        });

        window.addEventListener('blur', clearPlayerHeldKeys);

        function selectMonster(mon) {
            selectedCharacter = null;
            selectedMonster = mon || null;
            if (!selectedMonster) {
                followSelected = false;
                profileDrawer.classList.add('hidden');
                viewportWrap.classList.remove('has-profile');
            } else {
                profileTitle.textContent = 'Профиль монстра';
                renameBar.classList.add('hidden');
                profileTabs.classList.add('hidden');
                btnInspectorHistory.classList.add('hidden');
                btnFavorite.classList.add('hidden');
                profileDrawer.classList.remove('hidden');
                viewportWrap.classList.add('has-profile');
            }
            updateFollowButton();
            updateFavoriteButton();
            renderInspector();
            renderLeaderboard();
        }

        function selectCharacter(ch) {
            selectedMonster = null;
            selectedCharacter = ch || null;
            if (!selectedCharacter) {
                followSelected = false;
                profileDrawer.classList.add('hidden');
                viewportWrap.classList.remove('has-profile');
            } else {
                profileTitle.textContent = 'Профиль персонажа';
                renameBar.classList.remove('hidden');
                profileTabs.classList.remove('hidden');
                btnInspectorHistory.classList.remove('hidden');
                profileDrawer.classList.remove('hidden');
                viewportWrap.classList.add('has-profile');
                inputRename.value = selectedCharacter.name;
            }
            updateFollowButton();
            updateFavoriteButton();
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
            const tier = Skills.getSkillTier ? Skills.getSkillTier(s.id) : s.containerOnly ? 'unique' : s.monsterOnly ? 't1' : 'common';
            if (tier === 'unique') return 'acquired-unique';
            if (tier === 't3') return 'acquired-t3';
            if (tier === 't2') return 'acquired-t2';
            if (tier === 't1') return 'acquired-monster';
            if (s.source === 'kill') return 'acquired-kill';
            if (s.source === 'container') return 'acquired-container';
            return '';
        }

        function getSkillDmgType(skillOrId) {
            if (!skillOrId) return 'buff';
            if (typeof skillOrId === 'object' && skillOrId.damageType) return skillOrId.damageType;
            const sid = typeof skillOrId === 'string' ? skillOrId : skillOrId.id;
            if (Skills.getSkillDamageType) return Skills.getSkillDamageType(sid);
            return 'buff';
        }

        function renderDamageTypeBadge(type) {
            if (type === 'physical') return '<span class="dmg-tag dmg-tag-phys">Физ</span>';
            if (type === 'magic') return '<span class="dmg-tag dmg-tag-magic">Маг</span>';
            if (type === 'true') return '<span class="dmg-tag dmg-tag-true">Чист</span>';
            if (type === 'buff') return '<span class="dmg-tag dmg-tag-buff">Бафф</span>';
            return '';
        }

        function buildSkillOriginBadge(s) {
            const tier = Skills.getSkillTier ? Skills.getSkillTier(s.id) : s.containerOnly ? 'unique' : s.monsterOnly ? 't1' : 'common';
            if (tier === 'unique') {
                return '<span class="skill-origin-badge origin-unique">★ Уникальный</span>';
            }
            if (tier === 't3') {
                return '<span class="skill-origin-badge origin-t3">✦ Т3 Трофей</span>';
            }
            if (tier === 't2') {
                return '<span class="skill-origin-badge origin-t2">🐾 Т2</span>';
            }
            if (tier === 't1') {
                return '<span class="skill-origin-badge origin-monster">🐾 Т1</span>';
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
                    const baseText = Items.formatBaseBonuses ? Items.formatBaseBonuses(item) : item.summary;
                    const affixText = Items.formatAffixBonuses ? Items.formatAffixBonuses(item) : '';
                    const subLabel = item.subtypeName ? `<div class="equip-subtype">${Utils.escapeHtml(item.subtypeName)}</div>` : '';
                    const affixHtml = affixText ? `<div class="equip-affix-line">+ ${Utils.escapeHtml(affixText)}</div>` : '';
                    return `
                        <div class="equip-slot rarity-${item.rarity}" title="${Utils.escapeHtml(item.rarityName)}${item.subtypeName ? ' · ' + Utils.escapeHtml(item.subtypeName) : ''} — ${Utils.escapeHtml(item.summary)}">
                            <div class="equip-slot-head">
                                <span>${slotMeta.icon} ${slotMeta.name}</span>
                                <span class="equip-rarity-tag" style="color:${item.color}">${item.rarityShort}</span>
                            </div>
                            <div class="equip-item-name" style="color:${item.color}">${Utils.escapeHtml(item.name)}</div>
                            ${subLabel}
                            <div class="equip-base-line">${Utils.escapeHtml(baseText)}</div>
                            ${affixHtml}
                        </div>
                    `;
                })
                .join('');
        }

        function buildSpecializationCardHtml(ch) {
            const arch = ch.archetype;
            if (!arch) return '';
            const rangeText = ch.isRangedClass() ? `Дальний (${ch.getAttackRange()})` : `Ближний (${ch.getAttackRange()})`;
            const awakenLv = DEFAULT_CONFIG.awakeningLevel || 4;
            const subHtml = ch.subclass
                ? `
                    <div class="spec-sub-row">
                        <span class="spec-sub-badge" style="border-color:${ch.subclass.color};color:${ch.subclass.color}">★ ${Utils.escapeHtml(ch.subclass.name)}</span>
                        <span class="spec-desc">${Utils.escapeHtml(ch.subclass.desc)}</span>
                    </div>
                `
                : `<div class="spec-locked">Пробуждение подкласса на Ур. ${awakenLv}</div>`;
            return `
                <div class="spec-card">
                    <div class="spec-head">
                        <span class="spec-class-name" style="color:${arch.color}">${Utils.escapeHtml(arch.name)} · ${Utils.escapeHtml(arch.passiveName || '')}</span>
                        <span class="spec-range mono">${rangeText}</span>
                    </div>
                    <div class="spec-desc">${Utils.escapeHtml(arch.passiveDesc || '')}</div>
                    ${subHtml}
                </div>
            `;
        }

        function buildGearBonusPillsHtml(eq, ch) {
            const tags = [];
            const totalSkillDmg = ch && ch.getTotalSkillDamageBonus ? ch.getTotalSkillDamageBonus(null) : eq.skillDamage || 0;
            const totalCdr = ch && ch.getTotalCdr ? ch.getTotalCdr() : eq.cdr || 0;
            if (totalSkillDmg > 0) tags.push(`<span class="gear-pill pill-skill">+${Math.round(totalSkillDmg * 100)}% Урон навыков</span>`);
            if (eq.physSkillDamage) tags.push(`<span class="gear-pill">+${Math.round(eq.physSkillDamage * 100)}% Физ. умения</span>`);
            if (eq.magicSkillDamage) tags.push(`<span class="gear-pill">+${Math.round(eq.magicSkillDamage * 100)}% Маг. умения</span>`);
            if (totalCdr > 0) tags.push(`<span class="gear-pill pill-cdr">-${Math.round(totalCdr * 100)}% КД</span>`);
            if (eq.armorPen) tags.push(`<span class="gear-pill">+${Math.round(eq.armorPen * 100)}% Физ. проб.</span>`);
            if (eq.magicPen) tags.push(`<span class="gear-pill">+${Math.round(eq.magicPen * 100)}% Маг. проб.</span>`);
            if (eq.healShield) tags.push(`<span class="gear-pill">+${Math.round(eq.healShield * 100)}% Хил/Щит</span>`);
            if (eq.lifesteal) tags.push(`<span class="gear-pill">+${Math.round(eq.lifesteal * 100)}% Вамп.</span>`);
            if (eq.attackSpeed) tags.push(`<span class="gear-pill">+${Math.round(eq.attackSpeed * 100)}% Скор.ат.</span>`);
            if (eq.evasion) tags.push(`<span class="gear-pill">+${Math.round(eq.evasion * 100)}% Уклон.</span>`);
            if (eq.combatRegen) tags.push(`<span class="gear-pill">+${eq.combatRegen.toFixed(1)} Реген/с</span>`);
            if (eq.ccResist) tags.push(`<span class="gear-pill">-${Math.round(eq.ccResist * 100)}% Контр.</span>`);
            if (eq.dotResist) tags.push(`<span class="gear-pill">-${Math.round(eq.dotResist * 100)}% Яд/Кров</span>`);
            if (eq.zoneResist) tags.push(`<span class="gear-pill">-${Math.round(eq.zoneResist * 100)}% Зона</span>`);
            if (tags.length === 0) return '';
            return `<div class="gear-bonuses-strip mono">${tags.join('')}</div>`;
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
            thorns: 'Шипастая шкура: возвращает 18% полученного урона атакующему.',
            parry: 'Парирование лат: раз в 5с снижает удар на 55% и наносит ответный удар.',
            steel_gale: 'Стальной шквал: при ударе режет врагов вокруг (AoE), отталкивает и вызывает кровотечение.',
            spores: 'Споры руин: травит цель и замедляет скорость её атаки на 24%.',
            phase_shift: 'Эфирная фаза: раз в 4.5с уклоняется от удара и телепортируется за спину врага.',
            soul_drain: 'Вытягивание душ: раз в 2.5с в бою вытягивает жизнь у врагов рядом, восстанавливая своё HP.',
            shard_burst: 'Рунный распад: при гибели взрывается рунной крошкой по области вокруг себя.',
            stone_form: 'Каменная форма: ниже 50% HP один раз укрывается щитом (55 HP) и восстанавливает здоровье.',
            boulder_throw: 'Бросок монолита: со средней дистанции швыряет валун с AoE-уроном и коротким оглушением.',
            shock: 'Штормовой разряд: каждый 3-й удар выпускает цепную молнию в соседа.',
            undertow: 'Тёмный омут: раз в 4.5с притягивает цель ближе и ослабляет её защиту на 20%.',
            tidal_wave: 'Приливной вал: раз в 4с пускает круговую волну с отбросом и укрывается щитом (45 HP).',
            burn: 'Обсидиановый жар: обжигает врага при ударе, оставляя горящие раны.',
            ember_bolt: 'Огненный сгусток: бьёт со средней дистанции углями и снижает лечение цели на 35%.',
            magma_pool: 'Магмовый след: раз в 4.2с оставляет под целью горящую лаву; носит самоцветы (повышенный шанс эпика/легенды).',
            frost_bite: 'Ледяные иглы: каждый укус замедляет жертву на 24%.',
            blizzard_aura: 'Аура метели: постоянно замедляет врагов в радиусе 88 вокруг себя.',
            frost_hunger: 'Голод мерзлоты: бьёт до +35% больнее по раненым и лечится на 25% от нанесённого урона.',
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
            const statusText = !m.alive ? 'Повержен' : m.returning ? 'Возврат домой' : m.target && m.target.alive ? `Бой: ${m.target.name}` : 'Патруль';
            const statusClass = !m.alive ? '' : m.returning ? 'retreating' : m.target && m.target.alive ? 'fighting' : 'hunting';
            const prefSlots = (m.def.preferredSlots || [])
                .map((sid) => `${Items.slots[sid].icon} ${Items.slots[sid].name}`)
                .join(', ');
            const monShieldText = m.shield > 0 ? ` (+${Math.round(m.shield)} щит)` : '';
            const sigDef = m.def.signatureSkill ? Skills.definitions[m.def.signatureSkill] : null;
            const sigChancePct = Math.round(ArenaSim.Monsters.getSkillDropChance(m.tier) * 100);
            const sigMock = sigDef ? { id: sigDef.id } : null;
            const sigVisClass = sigMock ? getSkillVisualClass(sigMock) : 'acquired-monster';
            const sigBadge = sigMock ? buildSkillOriginBadge(sigMock) : '';
            const sigDmgBadge = sigDef ? renderDamageTypeBadge(getSkillDmgType(sigDef)) : '';
            const monDmgType = m.def.damageType === 'magic' ? 'magic' : 'physical';
            const monDmgLabel = monDmgType === 'magic' ? 'Маг' : 'Физ';
            const monRangeText = m.def.ranged ? `Дальний (${m.def.attackRange || 110})` : `Ближний (${m.def.attackRange || m.radius + 14})`;
            const monMr = m.getEffectiveMagicResist ? m.getEffectiveMagicResist() : (m.stats.magicResist != null ? m.stats.magicResist : m.stats.defense);
            const antiKiteHtml = m.def.antiKiteDesc
                ? `<div class="antikite-box">⚡ Анти-кайт: ${Utils.escapeHtml(m.def.antiKiteDesc)}</div>`
                : '';
            const sigHtml = sigDef
                ? `
                    <div class="skills-title">Именной навык монстра (шанс ${sigChancePct}%)</div>
                    <div class="top10-skill-card ${sigVisClass}" style="margin-bottom:10px">
                        <div class="top10-skill-head">
                            <span class="skill-left">
                                <span class="skill-dot" style="background:${sigDef.color}"></span>
                                <span class="skill-name">${Utils.escapeHtml(sigDef.name)}</span>
                                ${sigDmgBadge}
                            </span>
                            ${sigBadge}
                        </div>
                        <div class="top10-skill-desc" style="color:#e2e8f0;margin-top:3px">${Utils.escapeHtml(sigDef.getDescription(1))}</div>
                    </div>
                `
                : '';
            const portraitHtml = m.def.portrait
                ? `<div class="monster-portrait-wrap"><img class="monster-portrait" src="${m.def.portrait}" alt="${Utils.escapeHtml(m.name)}" /></div>`
                : '';
            const gemNote = m.def.gemHoarder
                ? '<div class="top10-skill-desc" style="color:#fbbf24;margin-top:3px">💎 Самоцветная пасть: +42% шанс апгрейда редкого и +22% эпического дропа!</div>'
                : '';

            inspectorContent.innerHTML = `
                ${portraitHtml}
                <div class="inspector-head">
                    <div class="inspector-name-wrap">
                        <span class="inspector-swatch" style="background:${m.color}"></span>
                        <div>
                            <div class="inspector-name">${Utils.escapeHtml(m.name)} ${renderDamageTypeBadge(monDmgType)}</div>
                            <div class="inspector-meta">${tierInfo.label} · ${monRangeText}</div>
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
                        <div class="stat-cell-label">Урон (${monDmgLabel})</div>
                        <div class="stat-cell-val mono">${m.stats.attack}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Дистанция</div>
                        <div class="stat-cell-val mono">${m.def.ranged ? m.def.attackRange : 'Ближний'}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Броня</div>
                        <div class="stat-cell-val mono">${m.stats.defense}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Маг. сопр.</div>
                        <div class="stat-cell-val mono">${monMr}</div>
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
                    ${antiKiteHtml}
                </div>

                ${sigHtml}

                <div class="skills-title">Добыча (шанс ${Math.round(m.def.dropChance * 100)}%)</div>
                <div class="top10-skill-card">
                    <div class="top10-skill-desc" style="color:#e2e8f0;margin-bottom:4px"><strong>Чаще падает:</strong> ${prefSlots}</div>
                    <div class="top10-skill-desc"><strong>Редкости:</strong> ${tierInfo.rarities}</div>
                    ${gemNote}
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

            let uniqueCount = 0;
            let tier3Count = 0;
            for (let i = 0; i < ch.skills.length; i++) {
                const st = Skills.getSkillTier ? Skills.getSkillTier(ch.skills[i].id) : 'common';
                if (st === 'unique') uniqueCount += 1;
                else if (st === 't3') tier3Count += 1;
            }
            const skillsHtml = ch.skills
                .map((s) => {
                    let statusText = 'Пассивный';
                    let readyClass = 'ready';
                    if (s.id === 'soul_harvest') {
                        const cap = 12 + 2 * (s.level - 1);
                        statusText = `Душ: ${ch.soulStacks}/${cap}`;
                    } else if (s.id === 'trophy_temper') {
                        const cap = 6 + (s.level - 1);
                        statusText = `Стаки: ${ch.trophyStacks || 0}/${cap}`;
                    } else if (s.id === 'arcane_overload') {
                        statusText = `Заряд: ${ch.arcaneOverloadCount || 0}/3`;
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
                                    ${renderDamageTypeBadge(getSkillDmgType(s))}
                                    ${originBadge}
                                </div>
                                ${buildSkillPips(s)}
                            </div>
                        </div>
                    `;
                })
                .join('');

            const qualBadge = ch.qualifierNum != null ? `<span class="qualifier-badge">Отб. #${ch.qualifierNum}</span>` : '';
            const favMark = ch === favoriteCharacter ? '★ ' : '';
            const classLabel = ch.subclass ? `${ch.archetype.name} → ${ch.subclass.name}` : ch.archetype.name;
            const headHtml = `
                <div class="inspector-head">
                    <div class="inspector-name-wrap">
                        <span class="inspector-swatch" style="background:${ch.color}"></span>
                        <div>
                            <div class="inspector-name" title="${Utils.escapeHtml(ch.name)}">${favMark}${Utils.escapeHtml(ch.name)}</div>
                            <div class="inspector-meta">
                                <span>${Utils.escapeHtml(classLabel)} · Ур. ${ch.level} · PvP ${ch.kills} · PvE ${ch.monsterKills}</span>
                                ${qualBadge}
                            </div>
                        </div>
                    </div>
                    <span class="state-badge ${ch.state}">${Utils.escapeHtml(ch.getStateLabel())}</span>
                </div>
            `;

            if (profileTab === 'damage') {
                inspectorContent.innerHTML = `${headHtml}${buildDamageBreakdownHtml(ch)}`;
                return;
            }

            inspectorContent.innerHTML = `
                ${headHtml}
                ${buildSpecializationCardHtml(ch)}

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

                <div class="skills-title">Снаряжение (${ch.getEquippedCount()}/${Items.slotIds.length})</div>
                <div class="equip-grid">${buildEquipmentGridHtml(ch)}</div>
                ${buildGearBonusPillsHtml(eq, ch)}

                <div class="skills-title">Характеристики</div>
                <div class="stat-grid">
                    <div class="stat-cell">
                        <div class="stat-cell-label">Физ. атака</div>
                        <div class="stat-cell-val mono">${ch.getEffectiveAttack()}${formatStatBonus(eq.attack)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Маг. сила</div>
                        <div class="stat-cell-val mono">${ch.getEffectiveMagicPower ? ch.getEffectiveMagicPower() : ch.stats.magicPower || 0}${formatStatBonus(eq.magicPower)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Броня</div>
                        <div class="stat-cell-val mono">${ch.getEffectiveDefense()}${formatStatBonus(eq.defense)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Маг. сопр.</div>
                        <div class="stat-cell-val mono">${ch.getEffectiveMagicResist ? ch.getEffectiveMagicResist() : ch.stats.magicResist || 0}${formatStatBonus(eq.magicResist)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Макс. HP</div>
                        <div class="stat-cell-val mono">${maxHp}${formatStatBonus(eq.maxHp)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Крит</div>
                        <div class="stat-cell-val mono">${Math.round(ch.getEffectiveCritChance() * 100)}%${formatStatBonus(Math.round(eq.critChance * 100), '%')}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Скорость</div>
                        <div class="stat-cell-val mono">${Math.round(ch.getEffectiveMoveSpeed())}${formatStatBonus(eq.moveSpeed)}</div>
                    </div>
                    <div class="stat-cell">
                        <div class="stat-cell-label">Обзор</div>
                        <div class="stat-cell-val mono">${ch.getVisionRadius()}${formatStatBonus(eq.visionRadius)}</div>
                    </div>
                </div>

                <div class="skills-title">Навыки (${ch.skills.length}/5 · ★${uniqueCount}/1 · ✦Т3 ${tier3Count}/1)</div>
                <div class="skill-list">${skillsHtml}</div>
            `;
        }

        let lastLeaderboardSignature = '';
        leaderboardList.addEventListener('click', (e) => {
            const row = e.target.closest('.leader-row');
            if (!row) return;
            const id = Number(row.dataset.id);
            if (world.fogEnabled && (!world.player || id !== world.player.id)) {
                return;
            }
            const found = world.aliveCharacters.find((c) => c.id === id);
            if (found) {
                selectCharacter(found);
                renderer.camera.x = found.x;
                renderer.camera.y = found.y;
            }
        });

        function renderLeaderboard() {
            const sortedAlive = world.aliveCharacters
                .slice()
                .sort((a, b) => b.level - a.level || b.kills - a.kills || b.monsterKills - a.monsterKills || b.hp - a.hp);

            let top = sortedAlive;
            if (liveSearchQuery) {
                top = sortedAlive.filter((c) => c.name.toLowerCase().includes(liveSearchQuery)).slice(0, 20);
            } else {
                top = sortedAlive.slice(0, 6);
            }

            if (top.length === 0) {
                const emptyKey = liveSearchQuery ? `empty:${liveSearchQuery}` : 'empty';
                if (lastLeaderboardSignature !== emptyKey) {
                    lastLeaderboardSignature = emptyKey;
                    leaderboardList.innerHTML = liveSearchQuery
                        ? '<div class="empty-note">Живых бойцов с таким именем не найдено.</div>'
                        : '<div class="empty-note">Живых бойцов не осталось.</div>';
                }
                return;
            }

            const sig =
                top.map((c) => `${c.id}:${c.name}:${c.level}:${c.kills}:${c.monsterKills}`).join('|') +
                `|sel:${selectedCharacter ? selectedCharacter.id : 0}|fav:${favoriteCharacter ? favoriteCharacter.id : 0}|q:${liveSearchQuery}`;
            if (sig === lastLeaderboardSignature) return;
            lastLeaderboardSignature = sig;

            leaderboardList.innerHTML = top
                .map((ch, idx) => {
                    const sel = ch === selectedCharacter ? 'selected' : '';
                    const fav = ch === favoriteCharacter ? 'favorite' : '';
                    const favPrefix = ch === favoriteCharacter ? '★ ' : '';
                    const realRank = liveSearchQuery ? sortedAlive.indexOf(ch) + 1 : idx + 1;
                    return `
                        <div class="leader-row ${sel} ${fav}" data-id="${ch.id}">
                            <div class="leader-left">
                                <span class="leader-rank">${realRank}</span>
                                <span class="inspector-swatch" style="background:${ch.color}"></span>
                                <span class="leader-name">${favPrefix}${Utils.escapeHtml(ch.name)}</span>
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
                    let dType = st.damageType || (Skills.getDamageTypeBySourceName ? Skills.getDamageTypeBySourceName(name) : null);
                    if (!dType && name === 'Обычная атака') {
                        dType = ch.getBasicAttackDamageType ? ch.getBasicAttackDamageType() : 'physical';
                    }
                    return {
                        name,
                        total: Math.round(st.total || 0),
                        pvp: Math.round(st.pvp || 0),
                        pve: Math.round(st.pve || 0),
                        hits: st.hits || 0,
                        damageType: dType,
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
            const dbt = ch.damageByType || { physical: sumTotal, magic: 0, true: 0 };
            const physD = Math.round(dbt.physical || 0);
            const magD = Math.round(dbt.magic || 0);
            const trueD = Math.round(dbt.true || 0);
            const typeDenom = Math.max(1, physD + magD + trueD);
            const physPct = (physD / typeDenom) * 100;
            const magPct = (magD / typeDenom) * 100;
            const truePct = (trueD / typeDenom) * 100;

            const rowsHtml = entries
                .map((e) => {
                    const pct = (e.total / safeTotal) * 100;
                    const barW = Math.max(2, Math.min(100, pct));
                    const tagHtml = e.damageType ? renderDamageTypeBadge(e.damageType) : '';
                    return `
                        <div class="dmg-row">
                            <div class="dmg-row-head">
                                <span class="skill-left">
                                    <span class="skill-dot" style="background:${e.color}"></span>
                                    <span class="skill-name">${Utils.escapeHtml(e.name)}</span>
                                    ${tagHtml}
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
                <div class="dmg-type-bar-wrap">
                    <div class="dmg-type-bar">
                        <div class="dmg-type-seg seg-phys" style="width:${physPct.toFixed(1)}%"></div>
                        <div class="dmg-type-seg seg-magic" style="width:${magPct.toFixed(1)}%"></div>
                        <div class="dmg-type-seg seg-true" style="width:${truePct.toFixed(1)}%"></div>
                    </div>
                    <div class="dmg-type-legend mono">
                        <span><i class="dmg-type-dot" style="background:#f97316"></i> Физ ${Math.round(physPct)}% (${physD})</span>
                        <span><i class="dmg-type-dot" style="background:#38bdf8"></i> Маг ${Math.round(magPct)}% (${magD})</span>
                        ${trueD > 0 ? `<span><i class="dmg-type-dot" style="background:#ec4899"></i> Чист ${Math.round(truePct)}% (${trueD})</span>` : ''}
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
                                        ${renderDamageTypeBadge(getSkillDmgType(s))}
                                        ${originBadge}
                                    </div>
                                    ${buildSkillPips(s)}
                                </div>
                                <div class="top10-skill-desc">${Utils.escapeHtml(s.description)}</div>
                            </div>
                        `;
                    })
                    .join('');

                const eq = ch.getEquipmentBonuses();
                let t10Unique = 0;
                let t10T3 = 0;
                for (let k = 0; k < ch.skills.length; k++) {
                    const st = Skills.getSkillTier ? Skills.getSkillTier(ch.skills[k].id) : 'common';
                    if (st === 'unique') t10Unique += 1;
                    else if (st === 't3') t10T3 += 1;
                }
                bodyHtml = `
                    ${buildSpecializationCardHtml(ch)}
                    <div class="skills-title">Снаряжение (${ch.getEquippedCount()}/${Items.slotIds.length})</div>
                    <div class="equip-grid">${buildEquipmentGridHtml(ch)}</div>
                    ${buildGearBonusPillsHtml(eq, ch)}

                    <div class="stat-grid">
                        <div class="stat-cell">
                            <div class="stat-cell-label">Макс. HP</div>
                            <div class="stat-cell-val mono">${maxHp}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Физ. атака</div>
                            <div class="stat-cell-val mono">${ch.getEffectiveAttack()}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Маг. сила</div>
                            <div class="stat-cell-val mono">${ch.getEffectiveMagicPower ? ch.getEffectiveMagicPower() : ch.stats.magicPower || 0}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Броня</div>
                            <div class="stat-cell-val mono">${ch.getEffectiveDefense()}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Маг. сопр.</div>
                            <div class="stat-cell-val mono">${ch.getEffectiveMagicResist ? ch.getEffectiveMagicResist() : ch.stats.magicResist || 0}</div>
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

                    <div class="skills-title">Навыки (${ch.skills.length}/5 · ★${t10Unique}/1 · ✦Т3 ${t10T3}/1)</div>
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

            const qualTag = ch.qualifierNum != null ? `<span class="qualifier-badge">Отб. #${ch.qualifierNum}</span>` : '';
            const favMark = ch === favoriteCharacter ? '★ ' : '';
            const classLabel = ch.subclass ? `${ch.archetype.name} → ${ch.subclass.name}` : ch.archetype.name;
            top10Detail.innerHTML = `
                <div class="inspector-head">
                    <div class="inspector-name-wrap">
                        <span class="inspector-swatch" style="background:${ch.color}"></span>
                        <div>
                            <div class="inspector-name" title="${Utils.escapeHtml(ch.name)}">#${place} ${favMark}${Utils.escapeHtml(ch.name)}</div>
                            <div class="inspector-meta">
                                <span>${Utils.escapeHtml(classLabel)} · Ур. ${ch.level} · ${ch.alive ? 'Победитель' : 'Выбыл'}</span>
                                ${qualTag}
                            </div>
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
            const useAll = top10Scope === 'all' || Boolean(top10SearchQuery);
            const limit = useAll ? 0 : 10;
            let rows = world.getTopCharacters(limit, top10SortMode);
            if (top10SearchQuery) {
                rows = rows.filter((c) => c.name.toLowerCase().includes(top10SearchQuery));
            }
            if (top10Title) {
                if (top10SearchQuery) {
                    top10Title.textContent = `Найдено бойцов: ${rows.length}`;
                } else {
                    top10Title.textContent =
                        top10Scope === 'all'
                            ? `Статистика всех персонажей (${rows.length})`
                            : 'Статистика Топ-10 персонажей';
                }
            }
            let selectedInList = rows.find((c) => c.id === selectedTop10Id) || null;
            if (!selectedInList && rows.length > 0) {
                selectedInList = rows[0];
                selectedTop10Id = selectedInList.id;
            }

            if (rows.length === 0) {
                top10TableBody.innerHTML = '<tr><td colspan="7" class="empty-note">Бойцы по запросу не найдены.</td></tr>';
                renderTop10Detail(null);
                return;
            }

            top10TableBody.innerHTML = rows
                .map((ch) => {
                    const place = ch.alive ? 1 : ch.placement || '—';
                    const classes = [];
                    if (place === 1) classes.push('top1-row');
                    if (ch.id === selectedTop10Id) classes.push('selected-row');
                    const qualSub = ch.qualifierNum != null ? ` · Отб.#${ch.qualifierNum}` : '';
                    const favPrefix = ch === favoriteCharacter ? '★ ' : '';
                    return `
                        <tr class="${classes.join(' ')}" data-id="${ch.id}">
                            <td class="mono">#${place}</td>
                            <td>
                                <div class="top10-fighter-cell">
                                    <span class="inspector-swatch" style="background:${ch.color}"></span>
                                    <div>
                                        <div class="top10-fighter-name" title="${Utils.escapeHtml(ch.name)}">${favPrefix}${Utils.escapeHtml(ch.name)}</div>
                                        <div class="top10-sub">${Utils.escapeHtml(ch.getDisplayClassName())} · Вещи: ${ch.getEquippedCount()}/${Items.slotIds.length}${qualSub}</div>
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
                const winClass = world.winner.subclass
                    ? `${world.winner.archetype.name} → ${world.winner.subclass.name}`
                    : world.winner.archetype.name;
                victoryDetails.textContent =
                    `Класс: ${winClass}${qualNote} · Ур. ${world.winner.level} · PvP: ${world.winner.kills} · PvE: ${world.winner.monsterKills} · Урон: ${Math.round(world.winner.damageDealt)} · Время: ${Utils.formatTime(world.elapsedTime)}.`;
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
            if (world.fogEnabled && (!world.player || actorId !== world.player.id)) {
                return;
            }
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
            if (world.fogEnabled && world.player) {
                const pid = world.player.id;
                filtered = filtered.filter(
                    (ev) => !ev.actorIds || ev.actorIds.length === 0 || ev.actorIds.indexOf(pid) !== -1
                );
            }
            if (logMode === 'pvp') {
                filtered = filtered.filter((ev) => ev.type === 'kill' || ev.type === 'win' || ev.type === 'skill');
            } else if (logMode === 'pve') {
                filtered = filtered.filter(
                    (ev) => ev.type === 'pve' || ev.type === 'loot' || ev.type === 'container' || ev.type === 'pve_skill'
                );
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

        function closePlayerPrompt() {
            activePrompt = null;
            playerChoiceOverlay.classList.add('hidden');
            lastSimRealTime = Date.now();
            accumulator = 0;
            refreshUI();
        }

        function canAcquireSkillDirectly(ch, skillId) {
            if (!ch) return false;
            const maxSlots = DEFAULT_CONFIG.maxSkillSlots || 5;
            const maxLv = DEFAULT_CONFIG.maxSkillLevel || 5;
            const existing = ch.getSkill(skillId);
            if (existing) {
                return existing.level < maxLv;
            }
            const tier = Skills.getSkillTier(skillId);
            const uniqueCap = DEFAULT_CONFIG.maxUniqueSkills || 1;
            const tier3Cap = DEFAULT_CONFIG.maxTier3Skills || 1;
            let uCnt = 0;
            let t3Cnt = 0;
            for (let i = 0; i < ch.skills.length; i++) {
                const st = Skills.getSkillTier(ch.skills[i].id);
                if (st === 'unique') uCnt++;
                else if (st === 't3') t3Cnt++;
            }
            if (tier === 'unique' && uCnt >= uniqueCap) return false;
            if (tier === 't3' && t3Cnt >= tier3Cap) return false;
            return ch.skills.length < maxSlots;
        }

        function renderSkillReplaceModal(skillId, source, sourceNote, onBack) {
            const ch = world.player;
            const def = Skills.definitions[skillId];
            if (!ch || !def) {
                closePlayerPrompt();
                return;
            }
            const tier = Skills.getSkillTier(skillId);
            let uniqueCnt = 0;
            let tier3Cnt = 0;
            for (let i = 0; i < ch.skills.length; i++) {
                const st = Skills.getSkillTier(ch.skills[i].id);
                if (st === 'unique') uniqueCnt++;
                else if (st === 't3') tier3Cnt++;
            }
            const mustReplaceUnique = tier === 'unique' && uniqueCnt >= (DEFAULT_CONFIG.maxUniqueSkills || 1);
            const mustReplaceTier3 = tier === 't3' && tier3Cnt >= (DEFAULT_CONFIG.maxTier3Skills || 1);

            choiceKicker.textContent = 'Замена навыка';
            choiceTitle.textContent = `Выберите слот для «${def.name}»`;
            choiceSub.textContent = mustReplaceUnique
                ? 'У вас уже есть 1 Уникальный навык — его можно только заменить на новый Уникальный.'
                : mustReplaceTier3
                ? 'У вас уже есть 1 Трофейный Т3 навык — его можно только заменить на новый Т3.'
                : 'Все 5 слотов заняты. Нажмите на старый навык, который хотите заменить.';

            const slotsHtml = ch.skills
                .map((s, idx) => {
                    const sTier = Skills.getSkillTier(s.id);
                    const allowed = mustReplaceUnique ? sTier === 'unique' : mustReplaceTier3 ? sTier === 't3' : true;
                    if (!allowed) return '';
                    const visClass = getSkillVisualClass(s);
                    const badge = buildSkillOriginBadge(s);
                    return `
                        <button class="choice-option ${visClass}" data-replace-idx="${idx}">
                            <div class="choice-option-head">
                                <span class="skill-left">
                                    <span class="skill-dot" style="background:${s.color}"></span>
                                    <span class="skill-name">${Utils.escapeHtml(s.name)} (Ур.${s.level})</span>
                                    ${renderDamageTypeBadge(getSkillDmgType(s))}
                                </span>
                                ${badge}
                            </div>
                            <div class="choice-option-desc">${Utils.escapeHtml(s.description)}</div>
                            <div class="choice-option-foot">Заменить этот слот →</div>
                        </button>
                    `;
                })
                .join('');

            const fallbackBtn =
                source === 'container'
                    ? '<button class="btn btn-primary" id="btnFallbackUpgrade">Усилить текущий навык / +15% HP</button>'
                    : '<button class="btn" id="btnSkipSkillChoice">Отказаться</button>';

            playerChoiceBody.innerHTML = `
                <div class="choice-grid">${slotsHtml}</div>
                <div class="choice-actions">
                    ${onBack ? '<button class="btn" id="btnBackReplace">← Назад</button>' : ''}
                    ${fallbackBtn}
                </div>
            `;

            playerChoiceBody.querySelectorAll('[data-replace-idx]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const rIdx = Number(btn.dataset.replaceIdx);
                    world.applyPlayerSkillChoice(skillId, source, rIdx, sourceNote);
                    closePlayerPrompt();
                });
            });
            const backBtn = document.getElementById('btnBackReplace');
            if (backBtn && onBack) backBtn.addEventListener('click', onBack);
            const fbBtn = document.getElementById('btnFallbackUpgrade');
            if (fbBtn) {
                fbBtn.addEventListener('click', () => {
                    world.applyPlayerFallbackUpgrade(source);
                    closePlayerPrompt();
                });
            }
            const skipBtn = document.getElementById('btnSkipSkillChoice');
            if (skipBtn) skipBtn.addEventListener('click', closePlayerPrompt);
        }

        function renderSkillCardsPrompt(prompt, skillIds, source, sourceNote, skipLabel, onSkip) {
            const ch = world.player;
            if (!ch) {
                closePlayerPrompt();
                return;
            }
            const cardsHtml = skillIds
                .map((id) => {
                    const def = Skills.definitions[id];
                    if (!def) return '';
                    const tier = Skills.getSkillTier(id);
                    const visClass = getSkillVisualClass({ id });
                    const badge = buildSkillOriginBadge({ id });
                    const owned = ch.getSkill(id);
                    const maxLv = DEFAULT_CONFIG.maxSkillLevel || 5;
                    const tags = Skills.getSkillTags ? Skills.getSkillTags(id).join(' · ') : '';
                    let footText = 'Взять в свободный слот';
                    if (owned) {
                        footText = owned.level < maxLv ? `Улучшить: Ур.${owned.level} → Ур.${owned.level + 1}` : 'Уже MAX уровень';
                    } else if (!canAcquireSkillDirectly(ch, id)) {
                        footText = tier === 'unique' || tier === 't3' ? 'Заменить текущий элитный слот' : 'Выбрать замену слота';
                    }
                    const cdVal = def.getCooldown(owned ? Math.min(maxLv, owned.level + 1) : 1);
                    const cdText = cdVal > 0 && cdVal < 500 ? `КД ${cdVal}с` : 'Пассив';
                    return `
                        <button class="choice-option ${visClass}" data-skill-id="${id}">
                            <div class="choice-option-head">
                                <span class="skill-left">
                                    <span class="skill-dot" style="background:${def.color}"></span>
                                    <span class="skill-name">${Utils.escapeHtml(def.name)}</span>
                                    ${renderDamageTypeBadge(getSkillDmgType(def))}
                                </span>
                                ${badge || `<span class="skill-status">${cdText}</span>`}
                            </div>
                            <div class="choice-option-desc">${Utils.escapeHtml(def.getDescription(owned ? Math.min(maxLv, owned.level + 1) : 1))}</div>
                            <div class="choice-option-foot">${footText}${tags ? ` · ${tags}` : ''}</div>
                        </button>
                    `;
                })
                .join('');

            playerChoiceBody.innerHTML = `
                <div class="choice-grid">${cardsHtml}</div>
                <div class="choice-actions">
                    <button class="btn" id="btnPromptSkip">${Utils.escapeHtml(skipLabel)}</button>
                </div>
            `;

            playerChoiceBody.querySelectorAll('[data-skill-id]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const sid = btn.dataset.skillId;
                    if (canAcquireSkillDirectly(ch, sid)) {
                        world.applyPlayerSkillChoice(sid, source, null, sourceNote);
                        closePlayerPrompt();
                    } else {
                        const existing = ch.getSkill(sid);
                        if (existing && existing.level >= (DEFAULT_CONFIG.maxSkillLevel || 5)) {
                            if (source === 'container') world.applyPlayerFallbackUpgrade(source);
                            closePlayerPrompt();
                            return;
                        }
                        renderSkillReplaceModal(sid, source, sourceNote, () =>
                            renderSkillCardsPrompt(prompt, skillIds, source, sourceNote, skipLabel, onSkip)
                        );
                    }
                });
            });

            const skipBtn = document.getElementById('btnPromptSkip');
            if (skipBtn) skipBtn.addEventListener('click', onSkip);
        }

        function openPlayerPrompt(prompt) {
            activePrompt = prompt;
            clearPlayerHeldKeys();
            const ch = world.player;
            playerChoiceOverlay.classList.remove('hidden');

            if (prompt.type === 'container') {
                choiceKicker.textContent = prompt.isUnique ? '★ Уникальный контейнер' : 'Контейнер с навыками';
                choiceTitle.textContent = 'Выберите 1 из 3 навыков';
                choiceSub.textContent = 'Подберите навык под свой билд или усильте уже изученный.';
                renderSkillCardsPrompt(
                    prompt,
                    prompt.choices || [],
                    'container',
                    'драфт 1 из 3',
                    'Усилить текущий навык / +15% HP',
                    () => {
                        world.applyPlayerFallbackUpgrade('container');
                        closePlayerPrompt();
                    }
                );
            } else if (prompt.type === 'pvp_skill') {
                choiceKicker.textContent = 'Трофей за победу в PvP';
                choiceTitle.textContent = `Навыки побеждённого: ${prompt.victimName}`;
                choiceSub.textContent = 'Заберите подходящий навык соперника или откажитесь ради +8% HP.';
                renderSkillCardsPrompt(
                    prompt,
                    prompt.candidates || [],
                    'kill',
                    `трофей от ${prompt.victimName}`,
                    'Отказаться (+8% HP)',
                    () => {
                        if (ch && ch.alive) ch.heal(Math.round(ch.getMaxHp() * 0.08));
                        closePlayerPrompt();
                    }
                );
            } else if (prompt.type === 'monster_skill') {
                choiceKicker.textContent = `Добыча с монстра (Тир ${prompt.monsterTier})`;
                choiceTitle.textContent = `Звериный навык с «${prompt.monsterName}»`;
                choiceSub.textContent = 'Редкий трофей охоты! Можно изучить, улучшить или пропустить.';
                renderSkillCardsPrompt(
                    prompt,
                    [prompt.skillId],
                    'monster',
                    `охота: ${prompt.monsterName}`,
                    'Оставить текущий билд',
                    closePlayerPrompt
                );
            } else if (prompt.type === 'gear') {
                const item = prompt.item;
                const current = ch ? ch.equipment[item.slot] : null;
                const slotMeta = Items.slots[item.slot];
                const curBase = current && Items.formatBaseBonuses ? Items.formatBaseBonuses(current) : current ? current.summary : '';
                const curAff = current && Items.formatAffixBonuses ? Items.formatAffixBonuses(current) : '';
                const newBase = Items.formatBaseBonuses ? Items.formatBaseBonuses(item) : item.summary;
                const newAff = Items.formatAffixBonuses ? Items.formatAffixBonuses(item) : '';
                const diff = Items.formatBonusDiff ? Items.formatBonusDiff(item, current) : { gains: [], losses: [] };
                const diffHtml =
                    diff.gains.length > 0 || diff.losses.length > 0
                        ? `<div class="gear-diff-row mono">${diff.gains.map((g) => `<span class="diff-plus">${Utils.escapeHtml(g)}</span>`).join('')}${diff.losses.map((l) => `<span class="diff-minus">${Utils.escapeHtml(l)}</span>`).join('')}</div>`
                        : '';
                choiceKicker.textContent = `Снаряжение · ${slotMeta.icon} ${slotMeta.name}`;
                choiceTitle.textContent = `Выпал предмет: ${item.name}`;
                choiceSub.textContent = `Источник: ${prompt.sourceLabel || 'добыча'}. Решите, заменить ли текущий слот.`;
                playerChoiceBody.innerHTML = `
                    <div class="gear-compare-grid">
                        <div class="gear-compare-box">
                            <div class="gear-compare-label">Сейчас надето</div>
                            ${
                                current
                                    ? `<div class="equip-item-name" style="color:${current.color}">[${current.rarityShort}] ${Utils.escapeHtml(current.name)}</div>
                                       ${current.subtypeName ? `<div class="equip-subtype">${Utils.escapeHtml(current.subtypeName)}</div>` : ''}
                                       <div class="equip-base-line" style="margin-top:4px">${Utils.escapeHtml(curBase)}</div>
                                       ${curAff ? `<div class="equip-affix-line">+ ${Utils.escapeHtml(curAff)}</div>` : ''}`
                                    : '<div class="equip-item-empty">Слот пуст</div>'
                            }
                        </div>
                        <div class="gear-compare-box is-new">
                            <div class="gear-compare-label">Новый трофей</div>
                            <div class="equip-item-name" style="color:${item.color}">[${item.rarityShort}] ${Utils.escapeHtml(item.name)}</div>
                            ${item.subtypeName ? `<div class="equip-subtype">${Utils.escapeHtml(item.subtypeName)}</div>` : ''}
                            <div class="equip-base-line" style="margin-top:4px;color:#e2e8f0">${Utils.escapeHtml(newBase)}</div>
                            ${newAff ? `<div class="equip-affix-line">+ ${Utils.escapeHtml(newAff)}</div>` : ''}
                            ${diffHtml}
                        </div>
                    </div>
                    <div class="choice-actions">
                        <button class="btn" id="btnKeepGear">Оставить текущее</button>
                        <button class="btn btn-primary" id="btnEquipGear">Надеть новое</button>
                    </div>
                `;
                document.getElementById('btnKeepGear').addEventListener('click', closePlayerPrompt);
                document.getElementById('btnEquipGear').addEventListener('click', () => {
                    world.applyPlayerGearChoice(item, true, prompt.sourceLabel);
                    closePlayerPrompt();
                });
            } else if (prompt.type === 'subclass') {
                choiceKicker.textContent = `Пробуждение · Уровень ${ch ? ch.level : 4}`;
                choiceTitle.textContent = 'Выберите специализацию подкласса';
                choiceSub.textContent = 'На 4-м уровне ваш класс эволюционирует. Выберите дальнейший путь развития.';
                const subCards = (prompt.options || [])
                    .map(
                        (sub) => `
                            <button class="choice-option" style="border-color:${sub.color}" data-sub-id="${sub.id}">
                                <div class="choice-option-head">
                                    <span class="skill-name" style="color:${sub.color};font-size:14px">★ ${Utils.escapeHtml(sub.name)}</span>
                                </div>
                                <div class="choice-option-desc">${Utils.escapeHtml(sub.desc)}</div>
                                <div class="choice-option-foot">Выбрать подкласс →</div>
                            </button>
                        `
                    )
                    .join('');
                playerChoiceBody.innerHTML = `<div class="choice-grid">${subCards}</div>`;
                playerChoiceBody.querySelectorAll('[data-sub-id]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        world.applyPlayerSubclassChoice(btn.dataset.subId);
                        closePlayerPrompt();
                    });
                });
            } else if (prompt.type === 'player_dead') {
                choiceKicker.textContent = 'Выбывание из матча';
                choiceTitle.textContent = `Вы заняли #${prompt.placement} место`;
                choiceSub.textContent = `Вас одолел: ${prompt.killerName}. Можете досмотреть битву без тумана войны или начать заново.`;
                playerChoiceBody.innerHTML = `
                    <div class="dead-stats-grid">
                        <div class="stat-cell">
                            <div class="stat-cell-label">Уровень</div>
                            <div class="stat-cell-val mono">${ch ? ch.level : 1}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">PvP / PvE</div>
                            <div class="stat-cell-val mono">${ch ? `${ch.kills} / ${ch.monsterKills}` : '0 / 0'}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Урон</div>
                            <div class="stat-cell-val mono">${ch ? Math.round(ch.damageDealt) : 0}</div>
                        </div>
                        <div class="stat-cell">
                            <div class="stat-cell-label">Время</div>
                            <div class="stat-cell-val mono">${ch ? Utils.formatTime(ch.survivalTime) : '00:00'}</div>
                        </div>
                    </div>
                    <div class="choice-actions">
                        <button class="btn" id="btnSpectateAfterDeath">👁 Наблюдать за матчем</button>
                        <button class="btn btn-play-mode" id="btnReplayPlayerMode">🔄 Сыграть ещё раз</button>
                    </div>
                `;
                document.getElementById('btnSpectateAfterDeath').addEventListener('click', () => {
                    exitPlayerModeToSpectator();
                });
                document.getElementById('btnReplayPlayerMode').addEventListener('click', () => {
                    closePlayerPrompt();
                    openPlaySetupModal();
                });
            }
        }

        function renderPlayerHud() {
            const p = world.player;
            if (!world.playerMode || !p || !p.alive || !world.fogEnabled) {
                playerHud.classList.add('hidden');
                viewportWrap.classList.remove('has-player-hud', 'aiming-skill');
                return;
            }
            playerHud.classList.remove('hidden');
            viewportWrap.classList.add('has-player-hud');
            const maxHp = p.getMaxHp();
            const hpPct = Utils.clamp((p.hp / maxHp) * 100, 0, 100);
            const isMaxLv = p.level >= p.maxLevel;
            const xpPct = isMaxLv ? 100 : Utils.clamp((p.xp / p.xpToNext) * 100, 0, 100);
            const shieldNote = p.shield > 0 ? ` (+${Math.round(p.shield)})` : '';
            const marchTag = p.timeSinceCombat >= 4 && p.slowTimer <= 0 ? ' · ⚡ Поход' : '';
            playerHudTitle.textContent = p.name;
            playerHudMeta.textContent = `${p.getDisplayClassName()} · Ур.${p.level} · ⚔${p.kills} · 🐾${p.monsterKills} · Обзор ${p.getVisionRadius()}${marchTag}`;
            playerHudHpFill.style.width = `${hpPct.toFixed(1)}%`;
            playerHudHpText.textContent = `${Math.ceil(p.hp)} / ${maxHp}${shieldNote}`;
            playerHudXpFill.style.width = `${xpPct.toFixed(1)}%`;
            playerHudXpText.textContent = isMaxLv ? 'MAX' : `${p.xp} / ${p.xpToNext} XP`;

            const slotsHtml = [];
            const maxSlots = DEFAULT_CONFIG.maxSkillSlots || 5;
            const aimingSlot = world.fogEnabled && world.playerInput ? world.playerInput.aimingSlot : -1;
            viewportWrap.classList.toggle('aiming-skill', world.fogEnabled && aimingSlot >= 0);
            for (let i = 0; i < maxSlots; i++) {
                const s = p.skills[i];
                if (!s) {
                    slotsHtml.push(`<div class="player-skill-slot empty">[${i + 1}] Пусто</div>`);
                    continue;
                }
                const visClass = getSkillVisualClass(s);
                const isPassive = s.type === 'passive';
                const onCd = !isPassive && s.remainingCooldown > 0.05;
                const isAiming = !isPassive && !onCd && i === aimingSlot;
                const stateCls = isPassive ? 'passive' : onCd ? 'on-cd' : isAiming ? 'aiming' : '';
                const cdLabel = isPassive ? 'Пасс.' : onCd ? `${s.remainingCooldown.toFixed(1)}с` : isAiming ? 'Прицел' : 'Готов';
                slotsHtml.push(`
                    <button class="player-skill-slot ${visClass} ${stateCls}" data-slot="${i}" title="${Utils.escapeHtml(s.description)}">
                        <div class="player-skill-slot-top">
                            <span class="player-skill-key">${i + 1}</span>
                            ${renderDamageTypeBadge(getSkillDmgType(s))}
                            <span class="player-skill-cd mono">${cdLabel}</span>
                        </div>
                        <div class="player-skill-name">${Utils.escapeHtml(s.name)} <span style="opacity:.7">Ур.${s.level}</span></div>
                    </button>
                `);
            }
            const rawHtml = slotsHtml.join('');
            const nextSig = `${rawHtml}|${aimingSlot}`;
            if (nextSig !== lastPlayerHudSig) {
                lastPlayerHudSig = nextSig;
                playerSkillBar.innerHTML = rawHtml;
            }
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
            updateFavoriteButton();
            updateGeneratorAvailability();
            renderFavoriteHud();
            renderPlayerHud();
            renderInspector();
            renderLeaderboard();
            renderEventLog();

            if (world.finished && !victoryShown && !tournament.fastRunning) {
                if (world.playerMode && world.fogEnabled) {
                    world.fogEnabled = false;
                    playerHud.classList.add('hidden');
                    viewportWrap.classList.remove('has-player-hud', 'aiming-skill');
                    updatePlayerModeControlsLock();
                }
                victoryShown = true;
                btnShowStats.classList.remove('hidden');
                renderVictoryModal();
                victoryOverlay.classList.remove('hidden');
            }
        }

        let lastFrameTime = performance.now();
        let lastSimRealTime = Date.now();
        let accumulator = 0;
        let uiTimer = 0;
        const fixedDt = DEFAULT_CONFIG.fixedTimeStep;
        let bgWorker = null;
        let bgFallbackTimer = null;

        function stopBackgroundTicker() {
            if (bgWorker) {
                try {
                    bgWorker.terminate();
                } catch (err) {}
                bgWorker = null;
            }
            if (bgFallbackTimer !== null) {
                clearInterval(bgFallbackTimer);
                bgFallbackTimer = null;
            }
        }

        function advanceSimulation(deltaSec, isBackground) {
            if (paused || activePrompt || tournament.fastRunning || world.finished) {
                accumulator = 0;
                return;
            }
            if (deltaSec <= 0) return;
            accumulator += deltaSec * simSpeed;
            const maxSteps = isBackground ? 3000 : 32;
            let steps = 0;
            const prevFast = world.fastMode;
            if (isBackground) world.fastMode = true;
            try {
                while (accumulator >= fixedDt && steps < maxSteps && !world.finished) {
                    world.step(fixedDt);
                    accumulator -= fixedDt;
                    steps++;
                    if (world.playerMode && world.pendingPrompts.length > 0) {
                        accumulator = 0;
                        break;
                    }
                }
            } finally {
                if (isBackground) {
                    world.fastMode = prevFast;
                    for (let ti = 0; ti < world.aliveCharacters.length; ti++) {
                        world.aliveCharacters[ti].trail.length = 0;
                    }
                }
            }
            if (world.finished) {
                accumulator = 0;
                stopBackgroundTicker();
                refreshUI();
            } else if (steps === maxSteps && !isBackground) {
                accumulator = 0;
            }
        }

        function runBackgroundTick() {
            if (paused || activePrompt || tournament.fastRunning || world.finished) {
                lastSimRealTime = Date.now();
                if (world.finished || paused) stopBackgroundTicker();
                return;
            }
            const nowReal = Date.now();
            const elapsed = Math.max(0, (nowReal - lastSimRealTime) / 1000);
            lastSimRealTime = nowReal;
            if (elapsed > 0.02) {
                advanceSimulation(Math.min(elapsed, 20), true);
                if (world.playerMode && !activePrompt && world.pendingPrompts.length > 0) {
                    openPlayerPrompt(world.pendingPrompts.shift());
                }
                if (!world.finished) {
                    refreshUI();
                }
            }
        }

        function startBackgroundTicker() {
            if (bgWorker || bgFallbackTimer !== null) return;
            if (paused || world.finished || tournament.fastRunning) return;
            try {
                const src = 'setInterval(function(){postMessage(1);},250);';
                const blob = new Blob([src], { type: 'application/javascript' });
                const url = URL.createObjectURL(blob);
                bgWorker = new Worker(url);
                URL.revokeObjectURL(url);
                bgWorker.onmessage = runBackgroundTick;
            } catch (err) {
                bgWorker = null;
            }
            bgFallbackTimer = setInterval(runBackgroundTick, 500);
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                lastSimRealTime = Date.now();
                if (!paused && !activePrompt && !tournament.fastRunning && !world.finished) {
                    startBackgroundTicker();
                }
            } else {
                stopBackgroundTicker();
                const nowReal = Date.now();
                let remaining = Math.min(Math.max(0, (nowReal - lastSimRealTime) / 1000), 1800);
                lastSimRealTime = nowReal;
                lastFrameTime = performance.now();
                if (!paused && !activePrompt && !tournament.fastRunning && !world.finished && remaining > 0.15) {
                    while (remaining > 0.01 && !world.finished) {
                        const chunk = Math.min(remaining, 5);
                        remaining -= chunk;
                        advanceSimulation(chunk, true);
                        if (world.playerMode && world.pendingPrompts.length > 0) {
                            break;
                        }
                    }
                    if (world.playerMode && !activePrompt && world.pendingPrompts.length > 0) {
                        openPlayerPrompt(world.pendingPrompts.shift());
                    }
                }
                refreshUI();
            }
        });

        function tick(now) {
            const nowReal = Date.now();
            const rawDt = Math.min((now - lastFrameTime) / 1000, 0.1);
            lastFrameTime = now;

            if (world.playerMode && !activePrompt && world.pendingPrompts.length > 0) {
                openPlayerPrompt(world.pendingPrompts.shift());
            }

            if (!document.hidden) {
                syncPlayerMouseWorld();
                const realDt = Math.min(Math.max(0, (nowReal - lastSimRealTime) / 1000), 0.25);
                lastSimRealTime = nowReal;
                advanceSimulation(realDt, false);
                if (world.playerMode && !activePrompt && world.pendingPrompts.length > 0) {
                    openPlayerPrompt(world.pendingPrompts.shift());
                }
            }

            const activeEntity = selectedCharacter || selectedMonster;
            if (world.fogEnabled && world.player && world.player.alive) {
                renderer.camera.x += (world.player.x - renderer.camera.x) * 0.25;
                renderer.camera.y += (world.player.y - renderer.camera.y) * 0.25;
                syncPlayerMouseWorld();
            } else if (followSelected && activeEntity && activeEntity.alive) {
                renderer.camera.x += (activeEntity.x - renderer.camera.x) * 0.16;
                renderer.camera.y += (activeEntity.y - renderer.camera.y) * 0.16;
            }

            renderer.render(world, activeEntity, favoriteCharacter);

            uiTimer += rawDt;
            if (uiTimer >= 0.12) {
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
