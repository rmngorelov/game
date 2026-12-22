document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const game = document.getElementById('game');
    const canvas = document.getElementById('stage');
    const hud = document.getElementById('hud');
    const hearts = document.getElementById('hearts');
    const hudCrystalIcon = document.getElementById('hud-crystal-icon');
    const hudCrystalCount = document.getElementById('hud-crystal-count');
    const scoreDisplay = document.getElementById('score');
    const combo = document.getElementById('combo');
    const comboLabel = document.getElementById('combo-label');
    const comboFill = document.getElementById('combo-fill');
    const waveLabel = document.getElementById('wave-label');
    const pauseButton = document.getElementById('pause-button');
    const bossBar = document.getElementById('boss-bar');
    const bossName = document.getElementById('boss-name');
    const bossFill = document.getElementById('boss-fill');
    const banner = document.getElementById('banner');
    const bannerTitle = document.getElementById('banner-title');
    const bannerNote = document.getElementById('banner-note');
    const hint = document.getElementById('hint');
    const dashButton = document.getElementById('dash-button');
    const beamButton = document.getElementById('beam-button');
    const rankBadge = document.getElementById('rank-badge');
    const crystalCount = document.getElementById('crystal-count');
    const previousShipButton = document.getElementById('previous-ship');
    const nextShipButton = document.getElementById('next-ship');
    const shipArt = document.getElementById('ship-art');
    const shipName = document.getElementById('ship-name');
    const shipPerk = document.getElementById('ship-perk');
    const buyShipButton = document.getElementById('buy-ship');
    const laserPicker = document.getElementById('laser-picker');
    const levelPicker = document.getElementById('level-picker');
    const levelNote = document.getElementById('level-note');
    const playButton = document.getElementById('play-button');
    const dailyButton = document.getElementById('daily-button');
    const dailyNote = document.getElementById('daily-note');
    const rankCard = document.getElementById('rank-card');
    const missionList = document.getElementById('mission-list');
    const alienList = document.getElementById('alien-list');
    const scoreList = document.getElementById('score-list');
    const dailyScore = document.getElementById('daily-score');
    const upgradeCards = document.getElementById('upgrade-cards');
    const loadout = document.getElementById('loadout');
    const controlsNote = document.getElementById('controls-note');
    const resumeButton = document.getElementById('resume-button');
    const quitButton = document.getElementById('quit-button');
    const endTitle = document.getElementById('end-title');
    const endCause = document.getElementById('end-cause');
    const endScore = document.getElementById('end-score');
    const endStats = document.getElementById('end-stats');
    const endProgress = document.getElementById('end-progress');
    const initialsEntry = document.getElementById('initials-entry');
    const initialsPlace = document.getElementById('initials-place');
    const initials = document.getElementById('initials');
    const retryButton = document.getElementById('retry-button');
    const shareButton = document.getElementById('share-button');
    const menuButton = document.getElementById('menu-button');
    const toasts = document.getElementById('toasts');
    const musicButtons = document.querySelectorAll('.music-button');
    const soundButtons = document.querySelectorAll('.sound-button');
    const screens = {
        menu: document.getElementById('menu-screen'),
        missions: document.getElementById('missions-screen'),
        aliens: document.getElementById('aliens-screen'),
        scores: document.getElementById('scores-screen'),
        upgrade: document.getElementById('upgrade-screen'),
        paused: document.getElementById('pause-screen'),
        end: document.getElementById('end-screen')
    };

    const {
        difficulties, ships, lasers, aliens, bosses, twists, missions, ranks, MISSIONS_PER_RANK, DAILY_LEVEL
    } = GAME_RULES;

    // Loop Constants (times are seconds)
    const MAX_STEP = 0.05;
    const SLOW_FRAME = 0.036;

    // Control Constants
    const MOUSE_SPEED = 580;
    const TOUCH_SPEED = 950;
    const TOUCH_GAIN = 1.25;
    const TAP_TIME = 200;
    const TAP_DISTANCE = 10;
    const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
    const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
    const BEAM_KEYS = ['ArrowUp', 'KeyW', 'Enter', 'NumpadEnter'];
    const PRESS_KEYS = ['Space', 'Enter', 'NumpadEnter'];
    const TRAVEL_TO_LEARN = 90;

    // Screen Constants (times are milliseconds)
    const CARD_SETTLE_TIME = 450;
    const END_SETTLE_TIME = 900;
    const TOAST_TIME = 2800;
    const CONFIRM_TIME = 3500;
    const RUN_SCREENS = ['playing', 'upgrade', 'paused'];
    const LIST_SCREENS = ['missions', 'aliens', 'scores'];
    const SCROLL_STEP = 60;
    const READY_FOR_MORE = 10;
    const LONG_SCORE = 1000000;
    const ALIEN_FILES = ['blip', 'zuzu', 'ollie', 'momo', 'dot', 'ufo'];
    const RAISE_MESSAGE = 'Give Roman a raise!';

    const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const save = createSaveFile();
    const sounds = createSoundBox();
    const stage = createStage(canvas);
    const battle = createBattle(stage, sounds, {
        onWaveStart: handleWaveStart,
        onWaveClear: handleWaveClear,
        onChooseUpgrade: openUpgrades,
        onGameOver: finishRun,
        onKill: handleKill,
        onStat: trackStat,
        onCombo: multiplier => trackBest('multiplier', multiplier),
        onBeamReady: () => restartAnimation(beamButton, 'is-pulsing'),
        onHurt: handleHurt
    });

    const state = {
        screen: 'menu',
        shownAt: 0,
        shipIndex: 0,
        daily: null,
        stats: {},
        cards: [],
        cardIndex: -1,
        scoreEntry: null,
        letterIndex: 0,
        laserToConfirm: null,
        keys: new Set(),
        touch: null,
        learned: { steer: 0, dash: false, beam: false }
    };
    const shown = {};
    const waitingToasts = [];
    let lastFrameAt = 0;
    let usualFrameTime = 0;

    // ====================================
    // Startup
    // ====================================

    drawStaticIcons();
    setSound(save.data.isMuted);
    setMusic(save.data.isMusicOn);
    state.shipIndex = ships.findIndex(ship => ship.id === save.data.ship);
    controlsNote.textContent = hasMouse
        ? 'Mouse or \u2190 \u2192 to steer. Click or Space to dash. \u2191 fires the Mega Beam.'
        : 'Drag to steer. Tap anywhere to dash. Fire the Mega Beam when it is full.';
    shareButton.hidden = !navigator.share && !navigator.clipboard;
    document.fonts.load('16px Arcade').catch(() => console.log('Could not load the arcade font'));
    measureGame();
    showMenu();
    registerServiceWorker();
    requestAnimationFrame(gameLoop);

    // ====================================
    // Event Listeners
    // ====================================

    // Keyboard Input Events
    document.addEventListener('keydown', (e) => handleKeyDown(e));
    document.addEventListener('keyup', (e) => state.keys.delete(e.code));

    // Touch and Mouse Input Events
    canvas.addEventListener('pointerdown', (e) => handlePointerDown(e));
    canvas.addEventListener('pointermove', (e) => handlePointerMove(e));
    canvas.addEventListener('pointerup', (e) => handlePointerUp(e));
    canvas.addEventListener('pointercancel', (e) => handlePointerCancel(e));

    // In-game buttons must work while another finger is steering
    onPress(dashButton, tryDash);
    onPress(beamButton, tryBeam);
    onPress(pauseButton, pauseRun);

    // Menu Events
    previousShipButton.addEventListener('click', () => showShip(state.shipIndex - 1));
    nextShipButton.addEventListener('click', () => showShip(state.shipIndex + 1));
    buyShipButton.addEventListener('click', () => buyShownShip());
    playButton.addEventListener('click', () => startRun());
    dailyButton.addEventListener('click', () => startRun(getDaily()));
    musicButtons.forEach(button => button.addEventListener('click', () => setMusic(!save.data.isMusicOn)));
    soundButtons.forEach(button => button.addEventListener('click', () => setSound(!save.data.isMuted)));
    document.querySelectorAll('[data-screen]').forEach((button) => {
        button.addEventListener('click', () => openList(button.dataset.screen));
    });
    document.querySelectorAll('.back-button').forEach(button => button.addEventListener('click', () => showMenu()));

    // Pause and End Screen Events
    resumeButton.addEventListener('click', () => resumeRun());
    quitButton.addEventListener('click', () => finishRun());
    retryButton.addEventListener('click', () => startRun(state.daily ? getDaily() : null));
    shareButton.addEventListener('click', () => shareResult());
    menuButton.addEventListener('click', () => showMenu());

    // A clicked button keeps focus, and Space would then press it again instead of dashing
    document.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;
        sounds.tick();
        if (e.detail > 0) button.blur();
    });

    // Browsers only allow sound once the player has touched something
    ['pointerup', 'touchend', 'click', 'keydown'].forEach((type) => {
        document.addEventListener(type, () => sounds.wake(), { capture: true, passive: true });
    });

    // Pause when the tab or window loses focus, because keys no longer reach the game
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) pauseRun();
    });
    window.addEventListener('blur', () => pauseRun());
    document.addEventListener('contextmenu', (e) => e.preventDefault());

    // Keep the field right when the phone turns or the window changes size
    new ResizeObserver(() => handleResize()).observe(game);

    // ====================================
    // Game Loop
    // ====================================

    function gameLoop(now) {
        const elapsed = Math.min(Math.max(now - lastFrameAt, 0) / 1000, MAX_STEP);
        lastFrameAt = now;

        if (state.screen === 'playing') {
            steerWithKeys();
            const before = battle.player.x;
            battle.update(elapsed);
            state.learned.steer += Math.abs(battle.player.x - before);
            updateHint();
            watchSpeed(elapsed);
        }
        if (RUN_SCREENS.includes(state.screen)) updateHud();

        const isStill = state.screen === 'paused';
        battle.draw(isStill ? 0 : elapsed);
        sounds.setIntensity(battle.run.multiplier || 0);
        sounds.updateMusic();
        requestAnimationFrame(gameLoop);
    }

    function watchSpeed(elapsed) {
        // A simpler picture is better than a slow game
        usualFrameTime += (elapsed - usualFrameTime) * 0.02;
        if (usualFrameTime > SLOW_FRAME && stage.simplify()) {
            console.log('This device is slow, so the picture gets simpler');
            measureGame();
        }
    }

    function measureGame() {
        // The HUD has to be visible for a moment to be measured
        const wasHidden = hud.hidden;
        hud.hidden = false;
        const hudBottom = hud.offsetTop + hud.offsetHeight;
        hud.hidden = wasHidden;

        stage.resize(hudBottom);
        const { left, scale } = stage.view;
        game.style.setProperty('--field-left', `${left}px`);
        game.style.setProperty('--field-width', `${stage.field.width * scale}px`);
        game.style.setProperty('--hud-bottom', `${hudBottom}px`);
        game.classList.toggle('has-side-room', stage.field.hasSideRoom);
    }

    function handleResize() {
        const { width, playerY } = stage.field;
        measureGame();
        battle.resize({ width, playerY });
    }

    // ====================================
    // Input
    // ====================================

    function onPress(button, action) {
        // A second finger never produces a click, so react to the press itself.
        // Clicks with no detail come from the keyboard or assistive technology.
        button.addEventListener('pointerdown', (e) => {
            if (e.button === 0) action();
        });
        button.addEventListener('click', (e) => {
            if (e.detail === 0) action();
        });
        // Leave keyboard focus with the game, so Space keeps dashing
        button.addEventListener('mousedown', (e) => e.preventDefault());
    }

    function handleKeyDown(e) {
        // Leave browser shortcuts alone, and let a focused button handle its own Space and Enter
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const isPressKey = PRESS_KEYS.includes(e.code);
        if (isPressKey && e.target.closest('button')) return;
        if (isPressKey || e.code.startsWith('Arrow')) e.preventDefault();
        if (e.code === 'ArrowUp' || e.code === 'ArrowDown') scrollList(e.code === 'ArrowUp' ? -1 : 1);

        if (state.screen === 'playing') state.keys.add(e.code);
        if (e.repeat) return;
        if (e.code === 'KeyM' && state.screen !== 'end') setSound(!save.data.isMuted);

        const handlers = { menu: handleMenuKey, playing: handlePlayKey, upgrade: handleUpgradeKey, paused: handlePauseKey, end: handleEndKey };
        const handler = handlers[state.screen] || handleListKey;
        handler(e.code, isPressKey);
    }

    function handleMenuKey(code, isPressKey) {
        const levelIndex = difficulties.findIndex(level => level.id === save.data.level);
        if (LEFT_KEYS.includes(code)) showShip(state.shipIndex - 1);
        if (RIGHT_KEYS.includes(code)) showShip(state.shipIndex + 1);
        if (code === 'ArrowUp') setLevel(Math.max(levelIndex - 1, 0));
        if (code === 'ArrowDown') setLevel(Math.min(levelIndex + 1, difficulties.length - 1));
        if (isPressKey) startRun();
    }

    function handlePlayKey(code) {
        if (code === 'Space') tryDash();
        if (BEAM_KEYS.includes(code)) tryBeam();
        if (code === 'Escape' || code === 'KeyP') pauseRun();
    }

    function handleUpgradeKey(code, isPressKey) {
        const count = state.cards.length;
        const number = Number(code.replace(/Digit|Numpad/, ''));
        if (number >= 1 && number <= count) chooseCard(number - 1);
        if (LEFT_KEYS.includes(code) || code === 'ArrowUp') highlightCard((Math.max(state.cardIndex, 0) - 1 + count) % count);
        if (RIGHT_KEYS.includes(code) || code === 'ArrowDown') highlightCard((state.cardIndex + 1) % count);
        if (isPressKey && state.cardIndex >= 0) chooseCard(state.cardIndex);
    }

    function handlePauseKey(code, isPressKey) {
        if (isPressKey || code === 'Escape' || code === 'KeyP') resumeRun();
    }

    function handleEndKey(code, isPressKey) {
        // Give keys mashed during the fight a moment to stop
        if (!hasSettled(END_SETTLE_TIME)) return;

        if (state.scoreEntry && /^Key[A-Z]$/.test(code)) typeInitial(code.slice(3));
        if (state.scoreEntry && code === 'Backspace') highlightInitial(Math.max(state.letterIndex - 1, 0));
        if (isPressKey) startRun(state.daily ? getDaily() : null);
        if (code === 'Escape') showMenu();
    }

    function scrollList(direction) {
        if (LIST_SCREENS.includes(state.screen)) screens[state.screen].scrollBy(0, direction * SCROLL_STEP);
    }

    function handleListKey(code) {
        if (code === 'Escape' || code === 'Backspace') showMenu();
    }

    function steerWithKeys() {
        const isHeld = (codes) => codes.some(code => state.keys.has(code));
        const direction = Number(isHeld(RIGHT_KEYS)) - Number(isHeld(LEFT_KEYS));
        battle.controls.direction = direction;
        if (direction !== 0) battle.controls.targetX = null;
    }

    function steerTo(x, speed) {
        battle.controls.targetX = battle.clampToField(x);
        battle.controls.speed = speed;
    }

    function handlePointerDown(e) {
        if (state.screen !== 'playing') return;
        if (e.pointerType === 'mouse') {
            if (e.button === 0) tryDash();
            return;
        }

        // The first finger steers, and any other finger dashes
        if (state.touch) {
            tryDash();
            return;
        }
        state.touch = { id: e.pointerId, x: e.clientX, startX: e.clientX, startY: e.clientY, startedAt: performance.now() };
        canvas.setPointerCapture(e.pointerId);
    }

    function handlePointerMove(e) {
        if (state.screen !== 'playing') return;
        if (e.pointerType === 'mouse') {
            steerTo(stage.toFieldX(e.clientX), MOUSE_SPEED);
            return;
        }
        if (!state.touch || state.touch.id !== e.pointerId) return;

        // Dragging moves the ship by as much as the finger moves, so it can stay in view
        const { controls, player } = battle;
        const from = controls.targetX === null ? player.x : controls.targetX;
        steerTo(from + stage.toFieldDistance(e.clientX - state.touch.x) * TOUCH_GAIN, TOUCH_SPEED);
        state.touch.x = e.clientX;
    }

    function handlePointerUp(e) {
        const { touch } = state;
        if (!touch || touch.id !== e.pointerId) return;

        // A quick tap without dragging is a dash too, for playing with one thumb
        const distance = Math.hypot(e.clientX - touch.startX, e.clientY - touch.startY);
        const isTap = performance.now() - touch.startedAt < TAP_TIME && distance < TAP_DISTANCE;
        state.touch = null;
        if (isTap) tryDash();
    }

    function handlePointerCancel(e) {
        if (state.touch && state.touch.id === e.pointerId) state.touch = null;
    }

    function releaseControls() {
        state.keys.clear();
        state.touch = null;
    }

    function tryDash() {
        if (state.screen === 'playing' && battle.dash()) state.learned.dash = true;
    }

    function tryBeam() {
        if (state.screen !== 'playing') return;
        if (battle.fireBeam()) state.learned.beam = true;
        else if (battle.run.beamTime <= 0) restartAnimation(beamButton, 'is-refusing');
    }

    // ====================================
    // Screens
    // ====================================

    function showScreen(name) {
        state.screen = name;
        state.shownAt = performance.now();
        Object.entries(screens).forEach(([id, screen]) => {
            screen.hidden = id !== name;
            screen.scrollTop = 0;
        });

        const isInRun = RUN_SCREENS.includes(name);
        game.classList.toggle('is-in-run', isInRun);
        [hud, dashButton, beamButton].forEach((element) => {
            element.hidden = !isInRun;
        });
        if (!isInRun) bossBar.hidden = true;
        if (name !== 'playing') {
            banner.hidden = true;
            delete shown.hint;
            hint.hidden = true;
            releaseControls();
        }

        sounds.setMuffled(name === 'paused' || name === 'upgrade');
        dropFocus();
    }

    function hasSettled(time) {
        return performance.now() - state.shownAt > time;
    }

    function dropFocus() {
        // A focused button that is now covered up would still react to Space
        if (document.activeElement) document.activeElement.blur();
    }

    function showMenu() {
        battle.stop();
        renderMenu();
        sounds.playMusic('menu');
        showScreen('menu');
    }

    function openList(name) {
        const renderers = { missions: renderMissions, aliens: renderAlienFiles, scores: renderScores };
        renderers[name]();
        showScreen(name);
    }

    function restartAnimation(element, className) {
        element.classList.remove(className);
        void element.offsetWidth;
        element.classList.add(className);
    }

    // ====================================
    // Pictures & Text
    // ====================================

    function drawIcon(id) {
        return SPACE_ART.toSvg(SPACE_ART.icons[id]);
    }

    function drawUpgrade(id) {
        return SPACE_ART.toSvg(SPACE_ART.upgradeIcons[id]);
    }

    function drawAlien(id) {
        return SPACE_ART.toSvg(SPACE_ART.aliens[id]);
    }

    function drawShip(id) {
        return id === 'classic' ? '<img src="ship.png" alt="">' : SPACE_ART.toSvg(SPACE_ART.ships[id]);
    }

    function drawMeter(share, className = '') {
        return `<span class="meter ${className}"><span class="meter-fill" style="transform: scaleX(${Math.min(share, 1).toFixed(3)})"></span></span>`;
    }

    function drawPrice(price) {
        return `<span class="price">${drawIcon('crystal')}${price}</span>`;
    }

    function drawStaticIcons() {
        document.querySelectorAll('[data-icon]').forEach((element) => {
            element.innerHTML = drawIcon(element.dataset.icon);
        });
        document.querySelectorAll('[data-alien]').forEach((element) => {
            element.innerHTML = drawAlien(element.dataset.alien);
        });
        hudCrystalIcon.innerHTML = drawIcon('crystal');
        pauseButton.innerHTML = drawIcon('pause');
        dashButton.querySelector('.action-icon').innerHTML = drawUpgrade('dash');
        beamButton.querySelector('.action-icon').innerHTML = drawUpgrade('beam');
    }

    function showBanner(title, note = '', kind = '') {
        bannerTitle.textContent = title;
        bannerNote.textContent = note;
        banner.className = kind;
        banner.hidden = false;
        restartAnimation(banner, 'is-showing');
    }

    function showToast(html) {
        // During a run there is only room for one message, so the others wait their turn
        if (state.screen === 'playing' && toasts.firstChild) {
            waitingToasts.push(html);
            return;
        }

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = html;
        toasts.appendChild(toast);
        while (toasts.children.length > 2) toasts.firstChild.remove();
        setTimeout(() => {
            toast.remove();
            if (waitingToasts.length > 0) showToast(waitingToasts.shift());
        }, TOAST_TIME);
    }

    // ====================================
    // Menu
    // ====================================

    function renderMenu() {
        renderRankBadge();
        renderShip();
        renderLasers();
        renderLevels();
        renderDailyButton();
    }

    function renderRankBadge() {
        const rank = save.getRank();
        const pips = Array.from({ length: MISSIONS_PER_RANK }, (_, i) => `<i class="pip${rank.isTop || i < rank.steps ? ' is-lit' : ''}"></i>`);
        rankBadge.innerHTML = `<span>${rank.name}</span><span class="pips">${pips.join('')}</span>`;
        rankBadge.setAttribute('aria-label', `Rank: ${rank.name}. Open missions`);
        crystalCount.textContent = formatNumber(save.data.crystals);
    }

    function showShip(index) {
        state.shipIndex = (index + ships.length) % ships.length;
        const ship = ships[state.shipIndex];
        if (save.data.ownedShips.includes(ship.id)) {
            save.data.ship = ship.id;
            save.store();
        }
        renderShip();
        restartAnimation(shipArt, 'is-arriving');
    }

    function renderShip() {
        const ship = ships[state.shipIndex];
        const isOwned = save.data.ownedShips.includes(ship.id);
        shipArt.innerHTML = drawShip(ship.id);
        shipArt.classList.toggle('is-locked', !isOwned);
        shipName.textContent = ship.name;
        shipPerk.textContent = ship.perk;
        laserPicker.hidden = !isOwned;
        buyShipButton.hidden = isOwned;
        buyShipButton.classList.toggle('is-affordable', save.data.crystals >= ship.price);
        buyShipButton.innerHTML = `${drawIcon('lock')}<span>Unlock</span>${drawPrice(ship.price)}`;
        crystalCount.textContent = formatNumber(save.data.crystals);
    }

    function buyShownShip() {
        const ship = ships[state.shipIndex];
        if (!save.buyShip(ship)) {
            refusePurchase(ship);
            return;
        }

        celebratePurchase(`${ship.name} is yours!`);
        showShip(state.shipIndex);
    }

    function refusePurchase(item) {
        sounds.denied();
        showToast(`${drawIcon('crystal')}<span>${formatNumber(item.price - save.data.crystals)} more crystals to go</span>`);
    }

    function celebratePurchase(message) {
        sounds.purchase();
        showToast(`<span>${message}</span>`);
        crystalCount.textContent = formatNumber(save.data.crystals);
    }

    function renderLasers() {
        laserPicker.innerHTML = '';
        lasers.forEach((laser) => {
            const isOwned = save.data.ownedLasers.includes(laser.id);
            const button = document.createElement('button');
            button.className = 'laser';
            button.classList.toggle('is-rainbow', laser.color === 'rainbow');
            button.classList.toggle('is-locked', !isOwned);
            button.style.setProperty('--laser', laser.color === 'rainbow' ? '#ffffff' : laser.color);
            button.innerHTML = `<span class="laser-bolt"></span>${isOwned ? '' : drawIcon('lock')}`;
            button.setAttribute('aria-label', isOwned ? `${laser.name} laser` : `${laser.name} laser, locked, ${laser.price} crystals`);
            button.setAttribute('aria-pressed', String(save.data.laser === laser.id));
            button.addEventListener('click', () => pickLaser(laser));
            laserPicker.appendChild(button);
        });
    }

    function pickLaser(laser) {
        const isOwned = save.data.ownedLasers.includes(laser.id);
        const isConfirmed = state.laserToConfirm && state.laserToConfirm.id === laser.id && performance.now() < state.laserToConfirm.until;

        if (!isOwned && save.data.crystals < laser.price) {
            refusePurchase(laser);
            return;
        }
        if (!isOwned && !isConfirmed) {
            state.laserToConfirm = { id: laser.id, until: performance.now() + CONFIRM_TIME };
            showToast(`<span>${laser.name} laser: tap again to buy</span>${drawPrice(laser.price)}`);
            return;
        }
        if (!isOwned && save.buyLaser(laser)) celebratePurchase(`${laser.name} laser unlocked!`);

        save.data.laser = laser.id;
        save.store();
        renderLasers();
        renderShip();
    }

    function renderLevels() {
        levelPicker.innerHTML = '';
        difficulties.forEach((level, index) => {
            const button = document.createElement('button');
            button.className = 'level';
            button.textContent = level.name;
            button.setAttribute('aria-pressed', String(level.id === save.data.level));
            button.addEventListener('click', () => setLevel(index));
            levelPicker.appendChild(button);
        });
        const { id, note, scoreBonus } = difficulties.find(level => level.id === save.data.level);
        const isTooEasy = id === 'easy' && save.data.scores.some(({ wave }) => wave >= READY_FOR_MORE);
        if (isTooEasy) levelNote.textContent = 'Too easy? Ace gives 1.5\u00d7 score.';
        else levelNote.textContent = scoreBonus > 1 ? `${note} ${scoreBonus}\u00d7 score.` : note;
    }

    function setLevel(index) {
        save.data.level = difficulties[index].id;
        save.store();
        renderLevels();
    }

    function setSound(isMuted) {
        save.data.isMuted = isMuted;
        save.store();
        sounds.setMuted(isMuted);
        soundButtons.forEach((button) => {
            button.innerHTML = drawIcon(isMuted ? 'soundOff' : 'soundOn');
            button.setAttribute('aria-label', isMuted ? 'Turn sound on' : 'Turn sound off');
        });
    }

    function setMusic(isMusicOn) {
        save.data.isMusicOn = isMusicOn;
        save.store();
        sounds.setMusicOn(isMusicOn);
        musicButtons.forEach((button) => {
            button.innerHTML = drawIcon(isMusicOn ? 'musicOn' : 'musicOff');
            button.setAttribute('aria-label', isMusicOn ? 'Turn music off' : 'Turn music on');
        });
    }

    // ====================================
    // Daily Run
    // ====================================

    function getDaily() {
        // The date picks the ship, the twist and the waves, so everybody gets the same run
        const now = new Date();
        const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
        const pad = (number) => String(number).padStart(2, '0');
        return {
            date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
            label: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
            seed: day * 7907,
            twist: twists[day % twists.length],
            ship: ships[(day + Math.floor(day / twists.length)) % ships.length]
        };
    }

    function getDailyBest(daily) {
        return save.data.daily.date === daily.date ? save.data.daily.best : 0;
    }

    function renderDailyButton() {
        const daily = getDaily();
        const best = getDailyBest(daily);
        dailyNote.textContent = best > 0
            ? `${daily.twist.name} \u2022 Best ${formatNumber(best)}`
            : `${daily.twist.name}: ${daily.twist.note}`;
    }

    // ====================================
    // Lists
    // ====================================

    function drawMission(mission) {
        const progress = save.getProgress(mission);
        return `<div class="mission">
            <span class="mission-text">${mission.text}</span>
            ${drawPrice(mission.reward)}
            ${drawMeter(progress / mission.goal)}
            <span class="mission-count">${formatNumber(progress)}/${formatNumber(mission.goal)}</span>
        </div>`;
    }

    function renderMissions() {
        const rank = save.getRank();
        const open = save.getOpenMissions();
        const left = MISSIONS_PER_RANK - rank.steps;
        const nextRank = rank.isTop
            ? 'Top rank. Nothing left to prove.'
            : `${left} more ${left === 1 ? 'mission' : 'missions'} to reach ${ranks[rank.index + 1]}`;
        rankCard.innerHTML = `
            <p class="label">Your rank</p>
            <p class="rank-name">${rank.name}</p>
            ${drawMeter(rank.done / rank.total)}
            <p>${nextRank}</p>`;
        missionList.innerHTML = open.length > 0
            ? open.map(mission => `<div class="panel">${drawMission(mission)}</div>`).join('')
            : '<p class="panel">Every mission done. The aliens are filing a complaint.</p>';
    }

    function renderAlienFiles() {
        const files = [
            ...ALIEN_FILES.map(id => ({ id, ...aliens[id] })),
            ...bosses.map(boss => ({ ...boss, isBoss: true }))
        ];
        alienList.innerHTML = files.map((file) => {
            const kills = save.data.kills[file.id] || 0;
            const shinies = save.data.kills[`${file.id}Shiny`] || 0;
            const picture = shinies > 0 ? `${file.id}Shiny` : file.id;
            return `<div class="panel alien-file${kills ? '' : ' is-unknown'}${file.isBoss ? ' is-boss' : ''}">
                <div class="alien-picture">${drawAlien(picture)}</div>
                <h3>${kills ? file.name : '???'}</h3>
                <p>${kills ? file.note : 'Not met yet.'}</p>
                ${kills ? `<p class="label" title="Blasted">${drawIcon('target')}${formatNumber(kills)}</p>` : ''}
                ${shinies ? `<p class="label is-shiny">Shiny \u00d7${shinies}</p>` : ''}
            </div>`;
        }).join('');
    }

    function renderScores() {
        const { scores, daily } = save.data;
        const rows = scores.map((entry, i) => `<li${i === 0 ? ' class="is-first"' : ''}>
            <span>${i + 1}</span>
            <span>${entry.name}</span>
            <span>${formatNumber(entry.score)}</span>
            <span class="label">${entry.wave ? `Wave ${entry.wave}` : ''}</span>
        </li>`);
        scoreList.innerHTML = rows.join('') || '<li class="is-empty">No scores yet. Somebody has to go first.</li>';

        const today = getDaily();
        const best = getDailyBest(today);
        dailyScore.innerHTML = `
            <p class="label">Daily run, ${today.label}</p>
            <p class="rank-name">${best > 0 ? formatNumber(best) : 'Not played'}</p>
            <p>${best > 0 ? `Wave ${daily.wave} \u2022 ` : ''}${today.twist.name}: ${today.twist.note}</p>`;
    }

    // ====================================
    // Run
    // ====================================

    function startRun(daily = null) {
        state.daily = daily;
        state.stats = {};
        Object.keys(shown).forEach(key => delete shown[key]);
        showScreen('playing');
        battle.start({
            level: difficulties.find(level => level.id === (daily ? DAILY_LEVEL : save.data.level)),
            ship: daily ? daily.ship : ships.find(ship => ship.id === save.data.ship),
            laser: lasers.find(laser => laser.id === save.data.laser),
            twist: daily ? daily.twist : {},
            seed: daily ? daily.seed : Math.floor(Math.random() * 1e9)
        });
    }

    function pauseRun() {
        if (state.screen !== 'playing') return;
        save.store();
        renderLoadout();
        showScreen('paused');
    }

    function resumeRun() {
        lastFrameAt = performance.now();
        showScreen('playing');
    }

    function renderLoadout() {
        const owned = Object.entries(battle.run.upgrades);
        loadout.innerHTML = owned.map(([id, level]) => (
            `<span class="loadout-item">${drawUpgrade(id)}${level > 1 ? `<b>${level}</b>` : ''}</span>`
        )).join('');
    }

    function handleWaveStart({ wave, boss, swarm, newcomer }) {
        trackBest('wave', wave);
        if (battle.run.level.id !== 'easy') trackBest('toughWave', wave);
        if (battle.run.level.id === 'hard') trackBest('insaneWave', wave);

        sounds.playMusic(boss ? 'boss' : 'battle');
        if (boss) sounds.enrage();
        if (boss) showBanner(boss.name, boss.note, 'is-danger');
        else showBanner(`Wave ${wave}`, getWaveNote(wave, swarm, newcomer));
        waveLabel.textContent = `Wave ${wave}`;
        bossBar.hidden = !boss;
        if (boss) bossName.textContent = boss.name;
    }

    function getWaveNote(wave, swarm, newcomer) {
        if (state.daily && wave === 1) return `${state.daily.twist.name}. ${state.daily.twist.note}`;
        if (swarm) return `${aliens[swarm].name} swarm!`;
        if (newcomer && aliens[newcomer].note) return `${aliens[newcomer].name}. ${aliens[newcomer].note}`;
        return '';
    }

    function handleWaveClear({ wave, boss, isPerfect, bonus }) {
        if (isPerfect) trackStat('perfectWaves');
        trackBest('score', battle.run.score);
        save.store();
        bossBar.hidden = true;
        if (boss) showBanner(`${boss.name} down!`, RAISE_MESSAGE, 'is-win');
        else showBanner(isPerfect ? 'Perfect!' : 'Wave clear', `+${formatNumber(bonus)}`, 'is-win');
        console.log(`Wave ${wave} cleared`);
    }

    function handleKill(type, isShiny) {
        const { kills } = save.data;
        kills[type] = (kills[type] || 0) + 1;
        if (isShiny) kills[`${type}Shiny`] = (kills[`${type}Shiny`] || 0) + 1;
        trackStat('kills');
        if (type === 'ufo') trackStat('ufos');
        if (bosses.some(boss => boss.id === type)) trackStat(type);
    }

    function handleHurt() {
        restartAnimation(hearts, 'is-hurt');
        if (navigator.vibrate) navigator.vibrate(60);
    }

    // ====================================
    // Missions
    // ====================================

    function trackStat(stat, amount = 1) {
        state.stats[stat] = (state.stats[stat] || 0) + amount;
        if (stat === 'crystals') save.data.crystals += amount;
        updateMissions(stat, amount);
    }

    function trackBest(stat, value) {
        state.stats[stat] = Math.max(state.stats[stat] || 0, value);
        updateMissions(stat, 0);
    }

    function updateMissions(stat, amount) {
        const finished = save.getOpenMissions()
            .filter(mission => mission.stat === stat)
            .filter(mission => save.advanceMission(mission, amount, state.stats[stat]));
        finished.forEach((mission) => {
            sounds.mission();
            showToast(`${drawIcon('target')}<span>${mission.text}</span>${drawPrice(`+${mission.reward}`)}`);
        });

        // A mission that has just opened may already be done in this run
        if (finished.length > 0) {
            save.store();
            save.getOpenMissions().filter(mission => mission.best && state.stats[mission.stat]).forEach(mission => updateMissions(mission.stat, 0));
        }
    }

    // ====================================
    // HUD
    // ====================================

    function showWhenChanged(key, value, render) {
        if (shown[key] === value) return;
        shown[key] = value;
        render(value);
    }

    function setMeter(key, element, share) {
        showWhenChanged(key, Math.max(share, 0).toFixed(2), (value) => {
            element.style.transform = `scaleX(${value})`;
        });
    }

    function updateHud() {
        const { run } = battle;
        showWhenChanged('score', run.score, (score) => {
            scoreDisplay.textContent = formatNumber(score);
        });
        showWhenChanged('hearts', `${run.hearts}/${run.maxHearts}/${run.shields}`, () => renderHearts(run));
        showWhenChanged('crystals', run.crystals, (count) => {
            hudCrystalCount.textContent = count;
        });
        showWhenChanged('multiplier', run.multiplier, (multiplier) => {
            comboLabel.textContent = `\u00d7${multiplier}`;
            combo.classList.toggle('is-active', multiplier > 1);
        });
        setMeter('comboTime', comboFill, run.multiplier > 1 ? battle.getComboShare() : 0);

        const boss = battle.getBoss();
        if (boss) setMeter('bossHealth', bossFill, boss.health / boss.maxHealth);
        updateActionButtons();
    }

    function renderHearts({ hearts: count, maxHearts, shields }) {
        const full = drawIcon('heart').repeat(count);
        const lost = `<span class="is-lost">${drawIcon('heart').repeat(maxHearts - count)}</span>`;
        hearts.innerHTML = full + lost + drawIcon('shieldPip').repeat(shields);
        hearts.setAttribute('aria-label', `${count} of ${maxHearts} hearts`);
        hearts.classList.toggle('is-low', count === 1);
    }

    function updateActionButtons() {
        const { run } = battle;
        const dashShare = battle.getDashShare();
        const beamShare = run.beamTime > 0 ? 0 : run.charge;
        [[dashButton, dashShare, 'dash'], [beamButton, beamShare, 'beam']].forEach(([button, share, key]) => {
            showWhenChanged(key, share.toFixed(2), (value) => {
                button.style.setProperty('--share', value);
                button.classList.toggle('is-ready', share >= 1);
            });
        });
    }

    function updateHint() {
        const { learned } = state;
        const isSteering = learned.steer > TRAVEL_TO_LEARN;
        const steps = [
            { isDue: !isSteering, text: hasMouse ? 'Mouse or \u2190 \u2192 to steer' : 'Drag anywhere to steer' },
            { isDue: !learned.dash, text: hasMouse ? 'Space or click: dash through shots' : 'Tap: dash through shots' },
            { isDue: !learned.beam && battle.run.charge >= 1, text: hasMouse ? '\u2191 fires the Mega Beam!' : 'Beam is full. Press it!' }
        ];
        const isLearning = state.screen === 'playing' && !save.data.knowsControls;
        const step = isLearning ? steps.find(({ isDue }) => isDue) : null;
        showWhenChanged('hint', step ? step.text : '', (text) => {
            hint.textContent = text;
            hint.hidden = !text;
        });

        if (!save.data.knowsControls && isSteering && learned.dash && learned.beam) {
            save.data.knowsControls = true;
            save.store();
        }
    }

    // ====================================
    // Upgrades
    // ====================================

    function openUpgrades() {
        state.cards = battle.offerUpgrades();
        state.cardIndex = -1;
        if (state.cards.length === 0) {
            battle.startNextWave();
            return;
        }

        upgradeCards.innerHTML = '';
        state.cards.forEach((card, index) => {
            const button = document.createElement('button');
            button.className = `card is-${card.kind}`;
            button.innerHTML = drawCard(card, index);
            button.addEventListener('click', () => chooseCard(index));
            upgradeCards.appendChild(button);
        });
        showScreen('upgrade');
    }

    function drawCard(card, index) {
        const level = battle.run.upgrades[card.id] || 0;
        const pips = Array.from({ length: card.max || 0 }, (_, i) => `<i class="pip${i <= level ? ' is-lit' : ''}"></i>`);
        return `
            <span class="card-icon">${drawUpgrade(card.id)}</span>
            <span class="card-name">${card.name}</span>
            <span class="card-note">${card.note}</span>
            <span class="pips">${pips.join('')}</span>
            <span class="card-key">${index + 1}</span>`;
    }

    function highlightCard(index) {
        state.cardIndex = index;
        [...upgradeCards.children].forEach((card, i) => card.classList.toggle('is-highlighted', i === index));
        sounds.tick();
    }

    function chooseCard(index) {
        // Presses left over from the fight should not pick a card
        if (state.screen !== 'upgrade' || !hasSettled(CARD_SETTLE_TIME)) return;

        battle.addUpgrade(state.cards[index].id);
        sounds.powerUp();
        lastFrameAt = performance.now();
        showScreen('playing');
        battle.startNextWave();
    }

    // ====================================
    // End of a Run
    // ====================================

    function finishRun() {
        const { run } = battle;
        const { daily } = state;
        const previousBest = save.getHighScore();
        trackBest('score', run.score);
        if (daily) trackStat('dailyRuns');

        const isDailyBest = Boolean(daily) && save.addDailyScore(daily.date, run.score, run.wave);
        state.scoreEntry = daily ? null : save.addScore(run.score, run.wave);
        state.letterIndex = 0;
        save.store();

        const isNewBest = daily ? isDailyBest : run.score > previousBest && run.score > 0;
        renderEndScreen(isNewBest);
        showScreen('end');
        sounds.playMusic('menu');
        if (isNewBest) sounds.newBest();
        else sounds.gameOver();
    }

    function renderEndScreen(isNewBest) {
        const { run } = battle;
        endTitle.textContent = isNewBest ? (state.daily ? 'Daily best!' : 'High score!') : 'Game over';
        endTitle.classList.toggle('is-win', isNewBest);
        endCause.innerHTML = describeEnd(run.defeatedBy);
        endScore.textContent = formatNumber(run.score);
        endScore.classList.toggle('is-long', run.score >= LONG_SCORE);
        endStats.innerHTML = [
            ['Wave', run.wave],
            ['Combo', `\u00d7${run.bestMultiplier}`],
            ['Crystals', `+${run.crystals}`]
        ].map(([label, value]) => `<div><span class="label">${label}</span><b>${value}</b></div>`).join('');
        renderInitialsEntry();
        renderEndProgress();
    }

    function describeEnd(cause) {
        if (!cause) return '<p>Run ended early.</p>';
        if (cause === 'landing') return '<p>The aliens landed. Awkward.</p>';

        const { name, note } = aliens[cause] || bosses.find(boss => boss.id === cause);
        return `${drawAlien(cause)}<p>Knocked out by <b>${name}</b><br>${note || ''}</p>`;
    }

    function renderEndProgress() {
        // Show what is nearly within reach
        const items = [...ships, ...lasers.map(laser => ({ ...laser, name: `${laser.name} laser` }))];
        const isOwned = ({ id }) => save.data.ownedShips.includes(id) || save.data.ownedLasers.includes(id);
        const next = items.filter(item => !isOwned(item)).sort((a, b) => a.price - b.price)[0];
        const rows = save.getOpenMissions().slice(0, 2).map(drawMission);
        if (next) {
            rows.push(`<div class="mission">
                <span class="mission-text">Next unlock: ${next.name}</span>
                ${drawPrice(next.price)}
                ${drawMeter(save.data.crystals / next.price, 'is-crystal')}
                <span class="mission-count">${save.data.crystals >= next.price ? 'Ready!' : `${save.data.crystals}/${next.price}`}</span>
            </div>`);
        }
        endProgress.innerHTML = rows.join('');
    }

    function renderInitialsEntry() {
        const { scoreEntry } = state;
        initialsEntry.hidden = !scoreEntry;
        if (!scoreEntry) return;

        initialsPlace.textContent = `You are number ${save.data.scores.indexOf(scoreEntry) + 1}. Sign it!`;
        initials.innerHTML = '';
        [...scoreEntry.name].forEach((letter, index) => {
            const wheel = document.createElement('div');
            wheel.className = 'letter-wheel';
            wheel.innerHTML = `
                <button aria-label="Next letter">&#9650;</button>
                <span>${letter}</span>
                <button aria-label="Previous letter">&#9660;</button>
            `;
            const [up, down] = wheel.querySelectorAll('button');
            up.addEventListener('click', () => turnLetter(index, 1));
            down.addEventListener('click', () => turnLetter(index, -1));
            initials.appendChild(wheel);
        });
        highlightInitial(0);
    }

    function highlightInitial(index) {
        state.letterIndex = index;
        [...initials.children].forEach((wheel, i) => wheel.classList.toggle('is-current', i === index));
    }

    function turnLetter(index, step) {
        const code = state.scoreEntry.name.charCodeAt(index) - 65;
        setLetter(index, String.fromCharCode(65 + (code + step + 26) % 26));
        highlightInitial(index);
    }

    function typeInitial(letter) {
        setLetter(state.letterIndex, letter);
        highlightInitial(Math.min(state.letterIndex + 1, 2));
        sounds.tick();
    }

    function setLetter(index, letter) {
        const letters = [...state.scoreEntry.name];
        letters[index] = letter;
        state.scoreEntry.name = letters.join('');
        save.data.initials = state.scoreEntry.name;
        save.store();
        initials.children[index].querySelector('span').textContent = letter;
    }

    function shareResult() {
        // Only the score is shared, never anything about the player
        const { run } = battle;
        const link = window.location.protocol.startsWith('http') ? ` ${window.location.origin}${window.location.pathname}` : '';
        const mode = state.daily ? `today's daily run (${state.daily.twist.name})` : `Space Invaders on ${run.level.name}`;
        const text = `I scored ${formatNumber(run.score)} and reached wave ${run.wave} in ${mode}. Beat that!${link}`;

        const sharing = navigator.share
            ? navigator.share({ text })
            : navigator.clipboard.writeText(text).then(() => showToast('<span>Copied. Go paste it somewhere.</span>'));
        sharing.catch((error) => {
            // Closing the share menu is not a problem worth mentioning
            if (error.name === 'AbortError') return;
            console.log('Could not share the score:', error);
            showToast('<span>Sharing did not work here.</span>');
        });
    }

    // ====================================
    // Offline Support
    // ====================================

    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;

        window.addEventListener('load', () => {
            navigator.serviceWorker.register('service-worker.js').catch((error) => {
                console.log('Service worker registration failed:', error);
            });
        });
    }
});
