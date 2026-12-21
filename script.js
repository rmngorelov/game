document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const difficultyScreen = document.getElementById('difficulty-screen');
    const difficultyHighScore = document.getElementById('difficulty-high-score');
    const palShelf = document.getElementById('pal-shelf');
    const palSpeech = document.getElementById('pal-speech');
    const shipPicker = document.getElementById('ship-picker');
    const gameScreen = document.getElementById('game-screen');
    const gameOverScreen = document.getElementById('game-over');
    const pauseScreen = document.getElementById('pause-screen');
    const game = document.getElementById('game');
    const player = document.getElementById('player');
    const shipArt = document.getElementById('ship-art');
    const scoreDisplay = document.getElementById('score-display');
    const waveDisplay = document.getElementById('wave-display');
    const livesDisplay = document.getElementById('lives-display');
    const highScoreDisplay = document.getElementById('high-score-display');
    const hint = document.getElementById('hint');
    const rainbowButton = document.getElementById('rainbow-button');
    const rainbowIcon = document.getElementById('rainbow-icon');
    const pauseButton = document.getElementById('pause-button');
    const muteButton = document.getElementById('mute-button');
    const resumeButton = document.getElementById('resume-button');
    const quitButton = document.getElementById('quit-button');
    const retryButton = document.getElementById('retry-button');
    const menuButton = document.getElementById('menu-button');
    const earnedStars = document.getElementById('earned-stars');
    const finalScoreText = document.getElementById('final-score');
    const newHighScoreBadge = document.getElementById('new-high-score-badge');
    const newFriends = document.getElementById('new-friends');
    const topScoresContainer = document.getElementById('top-scores');
    const bossHealthBar = document.getElementById('boss-health-bar');
    const bossHealthFill = document.getElementById('boss-health-fill');

    // Loop Constants (speeds are pixels per second, times are seconds)
    const MAX_STEP = 0.05;

    // Player Constants
    const PLAYER_MIN_SPEED = 300;
    const PLAYER_MAX_SPEED = 620;
    const PLAYER_FOLLOW_RATE = 16;
    const PLAYER_MAX_TILT = 14;
    const SAFE_TIME_AFTER_HIT = 2;

    // Bubble Constants
    const BUBBLE_SIZE = 20;
    const BUBBLE_SPEED = 620;
    const BUBBLE_COOLDOWN = 0.2;
    const RAPID_BUBBLE_COOLDOWN = 0.09;
    const AUTO_BUBBLE_COOLDOWN = 0.42;
    const SPREAD_BUBBLE_DRIFT = 130;

    // Alien Constants
    const ENEMY_MIN_SIZE = 38;
    const ENEMY_MAX_SIZE = 62;
    const ENEMY_COLUMNS = 6;
    const ENEMY_GAP_RATIO = 0.25;
    const ENEMY_TOP = 84;
    const ENEMY_MIN_SPEED = 45;
    const ENEMY_MAX_SPEED = 125;
    const ENEMY_DROP_SPEED = 90;
    const FORMATION_MAX_WIDTH_RATIO = 0.8;
    const FORMATION_MAX_HEIGHT_RATIO = 0.62;
    const MAX_ROWS = 4;
    const WAVE_SPEED_UP = 0.05;
    const MAX_WAVE_SPEED_UP = 0.5;
    const WAVE_BREAK = 1.6;
    const BLINK_INTERVAL = 0.5;

    // Goo Constants (what the aliens throw)
    const GOO_SIZE = 18;
    const FIRST_WAVE_GOO_DELAY = 5;
    const GOO_DELAY = 1.5;

    // Lives & Scoring Constants
    const SCORE_PER_HIT = 10;
    const SCORE_PER_KILL = 50;
    const SCORE_PER_STAR = 25;
    const STAR_WAVES = [1, 3, 5];

    // Combo Constants
    const COMBO_WINDOW = 1.3;
    const COMBO_CHEERS = { 3: 'Nice!', 5: 'Wow!', 8: 'Super!', 12: 'Amazing!', 18: 'Space hero!' };

    // Pick-Up Constants (stars and power-ups that fall from aliens)
    const PICKUP_SIZE = 38;
    const PICKUP_FALL_SPEED = 150;
    const PICKUP_REACH = 14;
    const STAR_DROP_CHANCE = 0.4;
    const POWERUP_DROP_CHANCE = 0.18;
    const POWERUP_DURATION = 9;
    const POWERUP_TYPES = ['rapid', 'spread', 'shield'];
    const POWERUP_NAMES = { rapid: 'Speedy bubbles!', spread: 'Triple bubbles!', shield: 'Bubble shield!', heart: 'Extra heart!' };
    const MAX_SHIELD_HITS = 3;

    // Rainbow Constants
    const RAINBOW_FULL = 12;
    const RAINBOW_SPEED = 900;
    const RAINBOW_BOSS_HITS = 6;

    // Boss Wave Constants
    const BOSS_WAVE_INTERVAL = 5;
    const BOSS_MAX_SIZE = 150;
    const BOSS_SCORE_MULTIPLIER = 20;
    const BOSS_STARS = 8;

    // Persistence Keys
    const HIGH_SCORE_KEY = 'spaceInvadersHighScore';
    const TOP_SCORES_KEY = 'spaceInvadersTopScores';
    const MUTE_KEY = 'spaceInvadersMuted';
    const SHIP_KEY = 'spaceInvadersShip';
    const LEVEL_KEY = 'spaceInvadersLevel';
    const PALS_KEY = 'spaceInvadersPals';
    const MAX_TOP_SCORES = 5;

    // Starfield Constants
    const NUM_STARS = 60;
    const STAR_SIZES = [2, 3, 4];
    const STAR_SPEEDS = [6, 12, 18];

    // End Screen Constants
    const END_SCREEN_SETTLE_TIME = 900;

    const { pals, ships, icons } = SPACE_ART;
    const boss = pals.find(pal => pal.isBoss);
    const wavePals = pals.filter(pal => !pal.isBoss);
    const sounds = createSoundBox();
    const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

    // Difficulty Settings
    //   landingTime: seconds an untouched formation needs to reach the ground
    //   gooInterval: seconds between goo throws (0 means nobody throws goo)
    const difficulties = [
        { id: 'easy', hearts: 5, hits: 1, bossHits: 10, landingTime: 80, gooInterval: 0, gooSpeed: 0, autoBubbles: true },
        { id: 'medium', hearts: 4, hits: 2, bossHits: 18, landingTime: 65, gooInterval: 3, gooSpeed: 170, autoBubbles: false },
        { id: 'hard', hearts: 3, hits: 3, bossHits: 32, landingTime: 48, gooInterval: 1.4, gooSpeed: 260, autoBubbles: false }
    ];

    // Game State
    const gameState = {
        screen: 'menu',
        isPaused: false,
        isMuted: false,
        level: difficulties[0],
        clock: 0,
        lastFrameAt: null,
        animationFrameId: null,

        width: 0,
        height: 0,
        playerX: 0,
        playerY: 0,
        playerSize: 0,
        targetX: null,
        safeUntil: 0,

        keys: {},
        steeringPointerId: null,
        pointerFiring: false,
        lastBubbleAt: 0,

        enemies: [],
        enemyDirection: 1,
        descentRate: 0,
        pendingDrop: 0,
        nextWaveAt: null,
        nextBlinkAt: 0,
        nextGooAt: 0,
        lookX: 0,

        bullets: [],
        goo: [],
        pickUps: [],
        stars: [],
        activePowerUp: null,
        shieldHits: 0,
        rainbowCharge: 0,
        rainbow: null,

        score: 0,
        highScore: 0,
        lives: 0,
        wave: 1,
        helped: 0,
        combo: 0,
        lastPopAt: 0,
        metPals: [],
        newPals: [],
        endedAt: 0
    };
    let selectedDifficultyIndex = 0;
    let selectedShipIndex = 0;

    // ====================================
    // Startup
    // ====================================

    gameState.highScore = loadHighScore();
    gameState.metPals = loadMetPals();
    pauseButton.innerHTML = icons.pause;
    rainbowIcon.innerHTML = icons.rainbow;
    setMuted(safeGetItem(MUTE_KEY) === '1');
    buildShipPicker();
    setShip(findSavedIndex(ships, SHIP_KEY));
    setDifficulty(findSavedIndex(difficulties, LEVEL_KEY));
    showDifficultyScreen();
    registerServiceWorker();

    // ====================================
    // Event Listeners
    // ====================================

    // Difficulty Selection Click Events
    difficulties.forEach((difficulty, index) => {
        document.getElementById(difficulty.id).addEventListener('click', () => {
            setDifficulty(index);
            startGame();
        });
    });

    // Keyboard Input Events
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    // Touch and Mouse Input Events (slide to fly, hold to blow bubbles)
    game.addEventListener('pointerdown', handlePointerDown);
    game.addEventListener('pointermove', handlePointerMove);
    game.addEventListener('pointerup', handlePointerUp);
    game.addEventListener('pointercancel', handlePointerUp);
    difficultyScreen.addEventListener('pointermove', handleMenuPointerMove);

    // Keep game dimensions correct across orientation changes / resizes
    window.addEventListener('resize', handleResize);

    // In-game buttons must work while another finger is steering
    onPress(rainbowButton, useRainbow);
    onPress(pauseButton, togglePause);
    onPress(muteButton, () => setMuted(!gameState.isMuted));

    // Pause and End Screen Controls
    resumeButton.addEventListener('click', () => setPaused(false));
    quitButton.addEventListener('click', showDifficultyScreen);
    retryButton.addEventListener('click', startGame);
    menuButton.addEventListener('click', showDifficultyScreen);

    // A clicked button keeps focus, and Space would then press it again instead of blowing bubbles
    document.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (button && e.detail > 0) button.blur();
    });

    // Auto-pause when the tab/app loses focus (e.g. switching apps on mobile)
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', releaseControls);
    document.addEventListener('contextmenu', (e) => e.preventDefault());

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
        // Leave keyboard focus with the game, so Space keeps blowing bubbles
        button.addEventListener('mousedown', (e) => e.preventDefault());
    }

    function dropFocus() {
        // A focused button that is now covered up would still react to Space
        if (document.activeElement) document.activeElement.blur();
    }

    function handleKeyDown(e) {
        // Let a button reached with Tab handle its own Space and Enter
        const isPressKey = e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter';
        if (isPressKey && e.target.closest('button')) return;

        const isGameKey = isPressKey || e.code.startsWith('Arrow');
        if (isGameKey) e.preventDefault();

        if (gameState.screen === 'menu') {
            if (!e.repeat) handleMenuKey(e.code, isPressKey);
        } else if (gameState.screen === 'finished') {
            const hasSettled = performance.now() - gameState.endedAt > END_SCREEN_SETTLE_TIME;
            if (isPressKey && !e.repeat && hasSettled) startGame();
        } else if (gameState.isPaused) {
            if ((isPressKey || e.code === 'Escape') && !e.repeat) setPaused(false);
        } else {
            gameState.keys[e.code] = true;
            if (e.repeat) return;
            if (e.code === 'Escape' || e.code === 'KeyP') setPaused(true);
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') useRainbow();
        }
    }

    function handleMenuKey(code, isPressKey) {
        if (code === 'ArrowLeft') setShip((selectedShipIndex - 1 + ships.length) % ships.length);
        if (code === 'ArrowRight') setShip((selectedShipIndex + 1) % ships.length);
        if (code === 'ArrowUp') setDifficulty((selectedDifficultyIndex - 1 + difficulties.length) % difficulties.length);
        if (code === 'ArrowDown') setDifficulty((selectedDifficultyIndex + 1) % difficulties.length);
        if (isPressKey) startGame();
    }

    function handleKeyUp(e) {
        gameState.keys[e.code] = false;
    }

    function handlePointerDown(e) {
        if (gameState.steeringPointerId !== null || e.button !== 0) return;

        gameState.steeringPointerId = e.pointerId;
        gameState.pointerFiring = true;
        game.setPointerCapture(e.pointerId);
        steerTowards(e.clientX);
    }

    function handlePointerMove(e) {
        // A mouse steers without being pressed; touch steers with the finger that started
        if (e.pointerType === 'mouse' || e.pointerId === gameState.steeringPointerId) {
            steerTowards(e.clientX);
        }
    }

    function handlePointerUp(e) {
        if (e.pointerId !== gameState.steeringPointerId) return;

        gameState.steeringPointerId = null;
        gameState.pointerFiring = false;
    }

    function handleMenuPointerMove(e) {
        // The aliens on the menu watch the finger or mouse
        const look = (e.clientX / window.innerWidth - 0.5) * 10;
        palShelf.style.setProperty('--look-x', Math.round(look));
    }

    function steerTowards(clientX) {
        gameState.targetX = clampPlayerX(clientX - game.getBoundingClientRect().left - gameState.playerSize / 2);
    }

    function releaseControls() {
        gameState.keys = {};
        gameState.steeringPointerId = null;
        gameState.pointerFiring = false;
        gameState.targetX = null;
    }

    function handleVisibilityChange() {
        if (document.hidden && gameState.screen === 'playing') setPaused(true);
    }

    function handleResize() {
        if (gameState.screen !== 'playing') return;

        const previousWidth = gameState.width;
        const previousHeight = gameState.height;
        measureGame();

        // Turning the phone changes the room available, so line the aliens up again
        if (gameState.width !== previousWidth || gameState.height !== previousHeight) {
            createStarfield();
            arrangeEnemies();
        }
    }

    // ====================================
    // Menu
    // ====================================

    function findSavedIndex(options, key) {
        return Math.max(0, options.findIndex(option => option.id === safeGetItem(key)));
    }

    function setDifficulty(index) {
        selectedDifficultyIndex = index;
        gameState.level = difficulties[index];
        safeSetItem(LEVEL_KEY, difficulties[index].id);

        difficulties.forEach((difficulty, idx) => {
            document.getElementById(difficulty.id).classList.toggle('selected', idx === index);
        });
    }

    function buildShipPicker() {
        ships.forEach((ship, index) => {
            const button = document.createElement('button');
            button.classList.add('ship-choice');
            button.setAttribute('aria-label', ship.name);
            button.innerHTML = ship.art;
            button.addEventListener('click', () => {
                setShip(index);
                sounds.bump();
            });
            shipPicker.appendChild(button);
        });
    }

    function setShip(index) {
        selectedShipIndex = index;
        shipArt.innerHTML = ships[index].art;
        safeSetItem(SHIP_KEY, ships[index].id);

        [...shipPicker.children].forEach((button, idx) => {
            button.classList.toggle('selected', idx === index);
            button.setAttribute('aria-pressed', String(idx === index));
        });
    }

    function renderPalShelf() {
        palShelf.replaceChildren(...pals.map((pal) => {
            const hasMet = gameState.metPals.includes(pal.id);
            const button = document.createElement('button');
            button.classList.add('pal');
            button.classList.toggle('mystery', !hasMet);
            button.setAttribute('aria-label', hasMet ? pal.name : 'Mystery alien');
            button.innerHTML = pal.art;
            button.addEventListener('click', () => greetPal(button, pal, hasMet));
            return button;
        }));
    }

    function greetPal(button, pal, hasMet) {
        if (hasMet) {
            palSpeech.textContent = `Hi, I'm ${pal.name}!`;
            sounds.giggle(pal.voice);
        } else {
            palSpeech.textContent = pal.isBoss ? `Reach wave ${BOSS_WAVE_INTERVAL} to meet me!` : 'Who am I? Come and find me!';
            sounds.notYet();
        }

        restartAnimation(button, hasMet ? 'dancing' : 'wiggling');
    }

    // ====================================
    // Screens
    // ====================================

    function showScreen(screen) {
        dropFocus();
        gameState.screen = screen;
        difficultyScreen.hidden = screen !== 'menu';
        gameScreen.hidden = screen === 'menu';
        gameOverScreen.hidden = screen !== 'finished';
        pauseScreen.hidden = true;
    }

    function showDifficultyScreen() {
        cancelAnimationFrame(gameState.animationFrameId);
        resetEntities();
        showScreen('menu');
        renderPalShelf();
        palSpeech.textContent = 'The aliens are lost! Blow bubbles to float them home.';
        difficultyHighScore.textContent = gameState.highScore > 0 ? `Best score: ${gameState.highScore}` : '';
    }

    function startGame() {
        showScreen('playing');
        cancelAnimationFrame(gameState.animationFrameId);
        resetEntities();
        releaseControls();

        Object.assign(gameState, {
            isPaused: false,
            clock: 0,
            lastFrameAt: null,
            safeUntil: 0,
            lastBubbleAt: -1,
            enemyDirection: 1,
            nextWaveAt: null,
            nextBlinkAt: 0,
            activePowerUp: null,
            shieldHits: 0,
            rainbowCharge: 0,
            score: 0,
            lives: gameState.level.hearts,
            wave: 1,
            helped: 0,
            combo: 0,
            lastPopAt: 0,
            newPals: []
        });

        measureGame();
        gameState.playerX = (gameState.width - gameState.playerSize) / 2;
        createStarfield();
        startWave();
        updateRainbowButton();
        showHint(isTouchDevice ? 'Slide your finger to fly!' : '← → to fly, Space for bubbles');

        gameState.animationFrameId = requestAnimationFrame(gameLoop);
    }

    function measureGame() {
        const gameRect = game.getBoundingClientRect();
        gameState.width = gameRect.width;
        gameState.height = gameRect.height;
        gameState.playerSize = player.offsetWidth;
        gameState.playerY = player.offsetTop;
        gameState.playerX = clampPlayerX(gameState.playerX);
        gameState.targetX = null;
    }

    function resetEntities() {
        // Everything that comes and goes during play carries this class
        game.querySelectorAll('.entity').forEach(element => element.remove());
        gameState.enemies = [];
        gameState.bullets = [];
        gameState.goo = [];
        gameState.pickUps = [];
        gameState.rainbow = null;
        bossHealthBar.hidden = true;
        hint.hidden = true;
    }

    // ====================================
    // Game Loop
    // ====================================

    function gameLoop(timestamp) {
        if (gameState.screen !== 'playing') return;

        // Moving by elapsed time keeps the speed the same on 60Hz and 120Hz screens
        const step = gameState.lastFrameAt === null ? 0 : Math.min((timestamp - gameState.lastFrameAt) / 1000, MAX_STEP);
        gameState.lastFrameAt = timestamp;

        if (!gameState.isPaused) {
            gameState.clock += step;
            updateStarfield(step);
            updatePlayer(step);
            updateActivePowerUp();
            handleShooting();
            updateBullets(step);
            updateRainbow(step);
            moveEnemies(step);
            blinkEnemies();
            maybeThrowGoo();
            updateGoo(step);
            updatePickUps(step);
            maybeStartNextWave();
        }

        gameState.animationFrameId = requestAnimationFrame(gameLoop);
    }

    function createEntity(className, x, y) {
        const element = document.createElement('div');
        element.className = `entity ${className}`;
        game.appendChild(element);

        const entity = { element, x, y };
        placeEntity(entity);
        return entity;
    }

    function placeEntity(entity) {
        entity.element.style.transform = `translate(${entity.x}px, ${entity.y}px)`;
    }

    function removeFrom(list, entity) {
        entity.element.remove();
        list.splice(list.indexOf(entity), 1);
    }

    function isOverlapping(a, b) {
        return (
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y
        );
    }

    function restartAnimation(element, className) {
        element.classList.remove(className);
        void element.offsetWidth;
        element.classList.add(className);
    }

    // ====================================
    // Starfield
    // ====================================

    function createStarfield() {
        gameState.stars.forEach(star => star.element.remove());
        gameState.stars = [];

        for (let i = 0; i < NUM_STARS; i++) {
            const sizeIndex = Math.floor(Math.random() * STAR_SIZES.length);
            const star = createEntity('star', Math.random() * gameState.width, Math.random() * gameState.height);
            star.speed = STAR_SPEEDS[sizeIndex];
            star.element.style.width = STAR_SIZES[sizeIndex] + 'px';
            star.element.style.height = STAR_SIZES[sizeIndex] + 'px';
            star.element.style.opacity = Math.random() * 0.5 + 0.4;
            gameState.stars.push(star);
        }
    }

    function updateStarfield(step) {
        gameState.stars.forEach(star => {
            star.y += star.speed * step;

            if (star.y > gameState.height) {
                star.y = 0;
                star.x = Math.random() * gameState.width;
            }

            placeEntity(star);
        });
    }

    // ====================================
    // Player
    // ====================================

    function clampPlayerX(x) {
        return Math.max(0, Math.min(x, gameState.width - gameState.playerSize));
    }

    function updatePlayer(step) {
        const keys = gameState.keys;
        const direction = Number(Boolean(keys.ArrowRight || keys.KeyD)) - Number(Boolean(keys.ArrowLeft || keys.KeyA));
        const previousX = gameState.playerX;

        if (direction !== 0) {
            const speed = Math.max(PLAYER_MIN_SPEED, Math.min(gameState.width * 0.6, PLAYER_MAX_SPEED));
            gameState.targetX = null;
            gameState.playerX += direction * speed * step;
        } else if (gameState.targetX !== null) {
            gameState.playerX += (gameState.targetX - gameState.playerX) * Math.min(1, step * PLAYER_FOLLOW_RATE);
        }
        gameState.playerX = clampPlayerX(gameState.playerX);

        const velocity = step > 0 ? (gameState.playerX - previousX) / step : 0;
        const tilt = Math.max(-PLAYER_MAX_TILT, Math.min(velocity / 30, PLAYER_MAX_TILT));

        player.style.transform = `translateX(${gameState.playerX}px)`;
        shipArt.style.transform = `rotate(${tilt}deg)`;
        player.classList.toggle('hurt', gameState.clock < gameState.safeUntil);
        updateAlienGaze();
    }

    function updateAlienGaze() {
        // The aliens' eyes follow the ship
        const look = Math.round((gameState.playerX / gameState.width - 0.5) * 10);
        if (look === gameState.lookX) return;

        gameState.lookX = look;
        game.style.setProperty('--look-x', look);
    }

    function getPlayerBounds(reach = 0) {
        return {
            x: gameState.playerX - reach,
            y: gameState.playerY - reach,
            width: gameState.playerSize + reach * 2,
            height: gameState.playerSize + reach * 2
        };
    }

    function loseHeart(message) {
        gameState.lives -= 1;
        gameState.combo = 0;
        gameState.safeUntil = gameState.clock + SAFE_TIME_AFTER_HIT;
        sounds.oops();
        vibrate(40);
        showShipMessage(message);
        updateHud();

        if (gameState.lives <= 0) endGame();
    }

    function vibrate(pattern) {
        if (navigator.vibrate) {
            navigator.vibrate(pattern);
        }
    }

    // ====================================
    // Bubbles
    // ====================================

    function handleShooting() {
        const isPressing = gameState.keys.Space || gameState.pointerFiring;
        if (!isPressing && !gameState.level.autoBubbles) return;

        const powerUp = gameState.activePowerUp;
        let cooldown = isPressing ? BUBBLE_COOLDOWN : AUTO_BUBBLE_COOLDOWN;
        if (powerUp && powerUp.type === 'rapid') cooldown = RAPID_BUBBLE_COOLDOWN;
        if (gameState.clock - gameState.lastBubbleAt < cooldown) return;

        gameState.lastBubbleAt = gameState.clock;
        const drifts = powerUp && powerUp.type === 'spread' ? [-SPREAD_BUBBLE_DRIFT, 0, SPREAD_BUBBLE_DRIFT] : [0];
        drifts.forEach(spawnBullet);
        sounds.bubble();
    }

    function spawnBullet(drift) {
        const x = gameState.playerX + (gameState.playerSize - BUBBLE_SIZE) / 2;
        const bullet = createEntity('bullet', x, gameState.playerY - BUBBLE_SIZE / 2);
        bullet.drift = drift;
        gameState.bullets.push(bullet);
    }

    function updateBullets(step) {
        [...gameState.bullets].forEach((bullet) => {
            bullet.y -= BUBBLE_SPEED * step;
            bullet.x += bullet.drift * step;

            if (bullet.y + BUBBLE_SIZE < 0) {
                removeFrom(gameState.bullets, bullet);
                return;
            }

            placeEntity(bullet);
            checkBulletHitsEnemy(bullet);
        });
    }

    function checkBulletHitsEnemy(bullet) {
        const bulletBounds = { x: bullet.x, y: bullet.y, width: BUBBLE_SIZE, height: BUBBLE_SIZE };
        const enemy = gameState.enemies.find(candidate => isOverlapping(bulletBounds, candidate));
        if (!enemy) return;

        removeFrom(gameState.bullets, bullet);
        hitEnemy(enemy, 1);
    }

    function hitEnemy(enemy, hits) {
        gameState.score += SCORE_PER_HIT;
        enemy.health -= hits;

        if (enemy.health <= 0) {
            floatEnemyHome(enemy);
        } else {
            // The bubble around the alien grows clearer with every hit
            enemy.element.style.setProperty('--bubbled', 1 - enemy.health / enemy.maxHealth);
            restartAnimation(enemy.element, 'bumped');
            sounds.bump();
        }

        if (enemy.isBoss) {
            bossHealthFill.style.width = Math.max(enemy.health, 0) / enemy.maxHealth * 100 + '%';
        }

        updateHud();
    }

    // ====================================
    // Aliens
    // ====================================

    function createEnemy(pal, health) {
        const enemy = createEntity('enemy', 0, 0);
        enemy.element.classList.toggle('enemy-boss', Boolean(pal.isBoss));
        enemy.element.innerHTML = `<div class="pal-body">${pal.art}<div class="pal-bubble"></div></div>`;
        enemy.element.style.setProperty('--wobble-delay', `${-Math.random() * 2}s`);

        Object.assign(enemy, {
            pal,
            health,
            maxHealth: health,
            isBoss: Boolean(pal.isBoss),
            scoreValue: pal.isBoss ? SCORE_PER_KILL * BOSS_SCORE_MULTIPLIER : SCORE_PER_KILL,
            width: 0,
            height: 0
        });
        gameState.enemies.push(enemy);
    }

    function getFormationGrid(count) {
        const { width, playerY } = gameState;
        const size = Math.max(ENEMY_MIN_SIZE, Math.min(width / 8.5, playerY / 7, ENEMY_MAX_SIZE));
        const spacing = size * (1 + ENEMY_GAP_RATIO);

        // Short, wide screens get longer rows so the aliens never start near the ground
        const roomyColumns = Math.max(1, Math.floor(width * FORMATION_MAX_WIDTH_RATIO / spacing));
        const roomyRows = Math.max(1, Math.floor((playerY * FORMATION_MAX_HEIGHT_RATIO - ENEMY_TOP) / spacing));
        const columns = Math.min(roomyColumns, Math.max(ENEMY_COLUMNS, Math.ceil(count / roomyRows)));

        return { size, spacing, columns, roomyRows };
    }

    function arrangeEnemies() {
        // Lines up whoever is left at the top of the sky
        const enemies = gameState.enemies;
        if (enemies.length === 0) return;

        const grid = getFormationGrid(enemies.length);
        const bossSize = Math.min(BOSS_MAX_SIZE, gameState.width * 0.36, gameState.playerY * 0.4);
        const formationWidth = Math.min(enemies.length, grid.columns) * grid.spacing - grid.size * ENEMY_GAP_RATIO;

        enemies.forEach((enemy, i) => {
            const size = enemy.isBoss ? bossSize : grid.size;
            enemy.width = size;
            enemy.height = size;
            enemy.x = enemy.isBoss
                ? (gameState.width - size) / 2
                : (gameState.width - formationWidth) / 2 + (i % grid.columns) * grid.spacing;
            enemy.y = ENEMY_TOP + (enemy.isBoss ? 20 : Math.floor(i / grid.columns) * grid.spacing);
            enemy.element.style.width = size + 'px';
            enemy.element.style.height = size + 'px';
            restartAnimation(enemy.element, 'arriving');
            placeEntity(enemy);
        });

        const distance = gameState.playerY - getFormationEdges().bottom;
        gameState.descentRate = Math.max(distance, 0) / (gameState.level.landingTime * (1 - getWaveSpeedUp() * 0.7));
        gameState.pendingDrop = 0;
    }

    function getFormationEdges() {
        return gameState.enemies.reduce((edges, enemy) => ({
            left: Math.min(edges.left, enemy.x),
            right: Math.max(edges.right, enemy.x + enemy.width),
            bottom: Math.max(edges.bottom, enemy.y + enemy.height)
        }), { left: Infinity, right: -Infinity, bottom: -Infinity });
    }

    function getWaveSpeedUp() {
        return Math.min((gameState.wave - 1) * WAVE_SPEED_UP, MAX_WAVE_SPEED_UP);
    }

    function moveEnemies(step) {
        if (gameState.enemies.length === 0) return;

        const baseSpeed = Math.max(ENEMY_MIN_SPEED, Math.min(gameState.width * 0.1, ENEMY_MAX_SPEED));
        const speed = baseSpeed * (1 + getWaveSpeedUp());
        const drop = Math.min(gameState.pendingDrop, ENEMY_DROP_SPEED * step);
        gameState.pendingDrop -= drop;

        gameState.enemies.forEach(enemy => {
            enemy.x += speed * gameState.enemyDirection * step;
            enemy.y += drop;
            placeEntity(enemy);
        });

        const edges = getFormationEdges();
        const hitLeft = edges.left <= 0 && gameState.enemyDirection < 0;
        const hitRight = edges.right >= gameState.width && gameState.enemyDirection > 0;

        if (hitLeft || hitRight) {
            // Drop in proportion to the crossing, so narrow phones are no harder than wide screens
            const crossingTime = Math.max(gameState.width - (edges.right - edges.left), 0) / speed;
            gameState.enemyDirection *= -1;
            gameState.pendingDrop += gameState.descentRate * crossingTime;
        }

        if (edges.bottom >= gameState.playerY) handleEnemyBreach();
    }

    function handleEnemyBreach() {
        // Whoever is left goes back to the top, including a boss with its remaining health
        loseHeart('Too close!');
        if (gameState.screen === 'playing') arrangeEnemies();
    }

    function blinkEnemies() {
        if (gameState.enemies.length === 0 || gameState.clock < gameState.nextBlinkAt) return;

        gameState.nextBlinkAt = gameState.clock + BLINK_INTERVAL;
        const enemy = pickRandom(gameState.enemies);
        restartAnimation(enemy.element, 'blinking');
    }

    function floatEnemyHome(enemy) {
        const centerX = enemy.x + enemy.width / 2;
        const centerY = enemy.y + enemy.height / 2;

        gameState.enemies.splice(gameState.enemies.indexOf(enemy), 1);
        gameState.score += enemy.scoreValue;
        gameState.helped += 1;
        enemy.element.classList.add('going-home');
        setTimeout(() => enemy.element.remove(), 2400);

        spawnConfetti(centerX, centerY, enemy.width);
        sounds.pop(enemy.pal.voice);
        vibrate(15);
        if (!gameState.rainbow) chargeRainbow();
        updateCombo(centerX, enemy.y);
        meetPal(enemy.pal);

        if (enemy.isBoss) {
            showToast('Give Roman a raise!');
            sounds.finish();
            bossHealthBar.hidden = true;
            for (let i = 0; i < BOSS_STARS; i++) {
                spawnPickUp('star', centerX + (i - (BOSS_STARS - 1) / 2) * 34, centerY + (i % 2) * 40);
            }
        } else {
            maybeDropPickUp(centerX, centerY);
        }

        if (gameState.enemies.length === 0) {
            gameState.nextWaveAt = gameState.clock + (enemy.isBoss ? WAVE_BREAK * 2 : WAVE_BREAK);
        }
    }

    function updateCombo(x, y) {
        const isQuick = gameState.clock - gameState.lastPopAt < COMBO_WINDOW;
        gameState.combo = isQuick ? gameState.combo + 1 : 1;
        gameState.lastPopAt = gameState.clock;

        const cheer = COMBO_CHEERS[gameState.combo];
        if (cheer) showFloatingText('cheer', cheer, x, y);
    }

    function meetPal(pal) {
        if (gameState.metPals.includes(pal.id)) return;

        gameState.metPals.push(pal.id);
        gameState.newPals.push(pal);
        safeSetItem(PALS_KEY, JSON.stringify(gameState.metPals));
        if (!pal.isBoss) showToast(`New friend: ${pal.name}!`);
    }

    // ====================================
    // Waves & Bosses
    // ====================================

    function maybeStartNextWave() {
        if (gameState.nextWaveAt === null || gameState.clock < gameState.nextWaveAt) return;

        gameState.nextWaveAt = null;
        gameState.wave += 1;
        startWave();
    }

    function startWave() {
        const { wave, level } = gameState;
        gameState.enemyDirection = 1;
        gameState.nextGooAt = gameState.clock + (wave === 1 ? FIRST_WAVE_GOO_DELAY : GOO_DELAY);

        if (wave % BOSS_WAVE_INTERVAL === 0) {
            createEnemy(boss, level.bossHits);
            bossHealthFill.style.width = '100%';
            bossHealthBar.hidden = false;
            showToast(`Here comes ${boss.name}!`);
        } else {
            createEnemyRows(level.hits);
            showToast(`Wave ${wave}`);
        }

        arrangeEnemies();
        sounds.wave();
        updateHud();
    }

    function createEnemyRows(health) {
        // Each wave brings a new kind of alien on the top row, with earlier ones below
        const palWave = gameState.wave - 1 - Math.floor(gameState.wave / BOSS_WAVE_INTERVAL);
        const rows = Math.min(gameState.wave, MAX_ROWS);
        const { columns, roomyRows } = getFormationGrid(rows * ENEMY_COLUMNS);
        const count = Math.min(rows, roomyRows) * columns;

        for (let i = 0; i < count; i++) {
            const age = Math.floor(i * rows / count);
            const palIndex = Math.max(palWave - age, 0) % wavePals.length;
            createEnemy(wavePals[palIndex], health);
        }
    }

    // ====================================
    // Goo
    // ====================================

    function maybeThrowGoo() {
        const { level, enemies, clock } = gameState;
        if (level.gooInterval === 0 || enemies.length === 0 || clock < gameState.nextGooAt) return;

        gameState.nextGooAt = clock + level.gooInterval * (1 - getWaveSpeedUp());
        const thrower = pickRandom(enemies);
        const goo = createEntity('goo', thrower.x + (thrower.width - GOO_SIZE) / 2, thrower.y + thrower.height);
        gameState.goo.push(goo);
        restartAnimation(thrower.element, 'bumped');
    }

    function updateGoo(step) {
        const playerBounds = getPlayerBounds(-gameState.playerSize * 0.15);

        for (const goo of [...gameState.goo]) {
            goo.y += gameState.level.gooSpeed * step;

            if (goo.y > gameState.height) {
                removeFrom(gameState.goo, goo);
                continue;
            }

            placeEntity(goo);

            const bounds = { x: goo.x, y: goo.y, width: GOO_SIZE, height: GOO_SIZE };
            if (gameState.clock >= gameState.safeUntil && isOverlapping(bounds, playerBounds)) {
                removeFrom(gameState.goo, goo);
                hitPlayer();
                if (gameState.screen !== 'playing') return;
            }
        }
    }

    function hitPlayer() {
        if (gameState.shieldHits > 0) {
            gameState.shieldHits -= 1;
            gameState.safeUntil = gameState.clock + SAFE_TIME_AFTER_HIT / 2;
            sounds.bump();
            vibrate(20);
            updateHud();
            return;
        }

        loseHeart('Splat!');
    }

    // ====================================
    // Stars & Power-Ups
    // ====================================

    function maybeDropPickUp(x, y) {
        const needsHeart = gameState.lives < gameState.level.hearts;

        if (Math.random() < POWERUP_DROP_CHANCE) {
            // Help arrives when it is needed: the last heart always brings another
            const dropHeart = needsHeart && (gameState.lives === 1 || Math.random() < 0.35);
            spawnPickUp(dropHeart ? 'heart' : pickRandom(POWERUP_TYPES), x, y);
        } else if (Math.random() < STAR_DROP_CHANCE) {
            spawnPickUp('star', x, y);
        }
    }

    function spawnPickUp(type, x, y) {
        const clampedX = Math.max(0, Math.min(x - PICKUP_SIZE / 2, gameState.width - PICKUP_SIZE));
        const pickUp = createEntity(`pick-up pick-up-${type}`, clampedX, y - PICKUP_SIZE / 2);
        pickUp.element.innerHTML = `<div class="pick-up-body">${icons[type]}</div>`;
        pickUp.type = type;
        gameState.pickUps.push(pickUp);
    }

    function updatePickUps(step) {
        const playerBounds = getPlayerBounds(PICKUP_REACH);

        [...gameState.pickUps].forEach((pickUp) => {
            pickUp.y += PICKUP_FALL_SPEED * step;

            if (pickUp.y > gameState.height) {
                removeFrom(gameState.pickUps, pickUp);
                return;
            }

            placeEntity(pickUp);

            const bounds = { x: pickUp.x, y: pickUp.y, width: PICKUP_SIZE, height: PICKUP_SIZE };
            if (isOverlapping(bounds, playerBounds)) {
                removeFrom(gameState.pickUps, pickUp);
                collectPickUp(pickUp.type);
            }
        });
    }

    function collectPickUp(type) {
        vibrate(15);

        if (type === 'star') {
            gameState.score += SCORE_PER_STAR;
            sounds.star();
            chargeRainbow();
            showShipMessage(`+${SCORE_PER_STAR}`);
        } else {
            if (type === 'heart') {
                gameState.lives = Math.min(gameState.lives + 1, gameState.level.hearts);
            } else if (type === 'shield') {
                gameState.shieldHits = Math.min(gameState.shieldHits + 1, MAX_SHIELD_HITS);
            } else {
                gameState.activePowerUp = { type, expiresAt: gameState.clock + POWERUP_DURATION };
            }
            sounds.powerUp();
            showShipMessage(POWERUP_NAMES[type]);
        }

        updateHud();
    }

    function updateActivePowerUp() {
        if (gameState.activePowerUp && gameState.clock >= gameState.activePowerUp.expiresAt) {
            gameState.activePowerUp = null;
        }
    }

    // ====================================
    // Rainbow
    // ====================================

    function chargeRainbow() {
        if (gameState.rainbowCharge >= RAINBOW_FULL) return;

        gameState.rainbowCharge += 1;
        updateRainbowButton();

        if (gameState.rainbowCharge === RAINBOW_FULL) {
            sounds.powerUp();
            showHint(isTouchDevice ? 'Rainbow ready! Tap it!' : 'Rainbow ready! Press ↑');
        }
    }

    function updateRainbowButton() {
        const isReady = gameState.rainbowCharge >= RAINBOW_FULL;
        rainbowButton.style.setProperty('--charge', gameState.rainbowCharge / RAINBOW_FULL);
        rainbowButton.classList.toggle('ready', isReady);
        rainbowButton.setAttribute('aria-disabled', String(!isReady));
    }

    function useRainbow() {
        if (gameState.screen !== 'playing' || gameState.isPaused) return;

        if (gameState.rainbowCharge < RAINBOW_FULL) {
            restartAnimation(rainbowButton, 'wiggling');
            sounds.notYet();
            return;
        }

        const x = gameState.playerX + gameState.playerSize / 2;
        const y = gameState.playerY;
        const { element } = createEntity('rainbow', x, y);

        // Only aliens on screen now are caught, so the next wave is never swept away unseen
        gameState.rainbow = { element, x, y, radius: 0, targets: [...gameState.enemies] };
        gameState.rainbowCharge = 0;
        hint.hidden = true;
        updateRainbowButton();
        sounds.rainbow();
        vibrate(30);
    }

    function updateRainbow(step) {
        const rainbow = gameState.rainbow;
        if (!rainbow) return;

        rainbow.radius += RAINBOW_SPEED * step;
        rainbow.element.style.setProperty('--radius', rainbow.radius + 'px');

        const isReached = (x, y) => Math.hypot(x - rainbow.x, y - rainbow.y) <= rainbow.radius;

        gameState.goo
            .filter(goo => isReached(goo.x, goo.y))
            .forEach(goo => removeFrom(gameState.goo, goo));

        const reached = rainbow.targets.filter(enemy => isReached(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2));
        rainbow.targets = rainbow.targets.filter(enemy => !reached.includes(enemy));
        reached
            .filter(enemy => gameState.enemies.includes(enemy))
            .forEach(enemy => hitEnemy(enemy, enemy.isBoss ? RAINBOW_BOSS_HITS : enemy.health));

        if (rainbow.radius > Math.hypot(gameState.width, gameState.height)) {
            rainbow.element.remove();
            gameState.rainbow = null;
        }
    }

    // ====================================
    // Messages & Effects
    // ====================================

    function pickRandom(list) {
        return list[Math.floor(Math.random() * list.length)];
    }

    function spawnConfetti(x, y, size) {
        const pieceCount = 10;
        const spread = Math.max(size, 40);

        for (let i = 0; i < pieceCount; i++) {
            const { element } = createEntity('confetti', x, y);
            const angle = (Math.PI * 2 * i) / pieceCount;
            element.innerHTML = '<i></i>';
            element.style.setProperty('--dx', Math.cos(angle) * spread + 'px');
            element.style.setProperty('--dy', Math.sin(angle) * spread + 'px');
            element.style.setProperty('--hue', i * 36);
            setTimeout(() => element.remove(), 650);
        }
    }

    function showShipMessage(message) {
        showFloatingText('ship-message', message, gameState.playerX + gameState.playerSize / 2, gameState.playerY - 10);
    }

    function showFloatingText(kind, message, x, y) {
        // One of each kind at a time, so quick messages stay readable
        game.querySelectorAll(`.${kind}`).forEach(text => text.remove());

        // Keep the words fully on screen near the edges
        const margin = Math.min(90, gameState.width / 2);
        const { element } = createEntity(`floating-text ${kind}`, Math.max(margin, Math.min(x, gameState.width - margin)), y);
        const words = document.createElement('span');
        words.textContent = message;
        element.appendChild(words);
        setTimeout(() => element.remove(), 1100);
    }

    function showToast(message, duration = 1700) {
        // One message at a time, so they never pile up on each other
        game.querySelectorAll('.toast').forEach(toast => toast.remove());

        const toast = document.createElement('div');
        toast.className = 'entity toast';
        toast.textContent = message;
        game.appendChild(toast);
        setTimeout(() => toast.remove(), duration);
    }

    function showHint(message, duration = 7000) {
        hint.textContent = message;
        hint.hidden = false;
        restartAnimation(hint, 'appearing');
        setTimeout(() => {
            if (hint.textContent === message) hint.hidden = true;
        }, duration);
    }

    // ====================================
    // Pause & Mute
    // ====================================

    function togglePause() {
        setPaused(!gameState.isPaused);
    }

    function setPaused(paused) {
        if (gameState.screen !== 'playing') return;

        dropFocus();
        gameState.isPaused = paused;
        pauseScreen.hidden = !paused;
        releaseControls();
    }

    function setMuted(muted) {
        gameState.isMuted = muted;
        sounds.setMuted(muted);
        muteButton.innerHTML = muted ? icons.soundOff : icons.soundOn;
        muteButton.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
        safeSetItem(MUTE_KEY, muted ? '1' : '0');
    }

    // ====================================
    // HUD
    // ====================================

    function updateHud() {
        const { lives, level, shieldHits, score, wave, highScore } = gameState;

        const hearts = Array.from({ length: level.hearts }, (_, i) => (
            `<span class="hud-icon${i < lives ? '' : ' empty'}">${icons.heart}</span>`
        ));
        const shields = Array.from({ length: shieldHits }, () => `<span class="hud-icon">${icons.shield}</span>`);
        livesDisplay.innerHTML = [...hearts, ...shields].join('');
        livesDisplay.setAttribute('aria-label', `${Math.max(lives, 0)} of ${level.hearts} hearts, ${shieldHits} shields`);

        scoreDisplay.textContent = `Score ${score}`;
        waveDisplay.textContent = `Wave ${wave}`;
        highScoreDisplay.textContent = `Best ${Math.max(highScore, score)}`;
        player.classList.toggle('shielded', shieldHits > 0);
    }

    // ====================================
    // Persistence
    // ====================================

    function safeGetItem(key) {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    function safeSetItem(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) {
            console.log('Unable to save to localStorage:', e);
        }
    }

    function loadList(key) {
        try {
            const stored = JSON.parse(safeGetItem(key));
            return Array.isArray(stored) ? stored : [];
        } catch (e) {
            return [];
        }
    }

    function loadHighScore() {
        const stored = Number(safeGetItem(HIGH_SCORE_KEY));
        return Number.isFinite(stored) ? stored : 0;
    }

    function saveHighScore(score) {
        safeSetItem(HIGH_SCORE_KEY, String(score));
    }

    function loadMetPals() {
        // The first alien is a friend from the start, so there is someone to say hello to
        const stored = loadList(PALS_KEY).filter(id => pals.some(pal => pal.id === id));
        return [...new Set([pals[0].id, ...stored])];
    }

    function recordScore(score) {
        const topScores = [...loadList(TOP_SCORES_KEY).filter(Number.isFinite), score]
            .sort((a, b) => b - a)
            .slice(0, MAX_TOP_SCORES);
        safeSetItem(TOP_SCORES_KEY, JSON.stringify(topScores));
        return topScores;
    }

    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;

        window.addEventListener('load', () => {
            navigator.serviceWorker.register('service-worker.js').catch((error) => {
                console.log('Service worker registration failed:', error);
            });
        });
    }

    // ====================================
    // End of the Game
    // ====================================

    function endGame() {
        const isNewHighScore = gameState.score > gameState.highScore;
        if (isNewHighScore) {
            gameState.highScore = gameState.score;
            saveHighScore(gameState.highScore);
        }

        const topScores = recordScore(gameState.score);
        renderGameOverScreen(topScores, isNewHighScore);
        releaseControls();
        showScreen('finished');
        sounds.finish();

        // Excited fingers are still tapping, so ignore them for a moment
        gameState.endedAt = performance.now();
        restartAnimation(gameOverScreen, 'settling');
        setTimeout(() => gameOverScreen.classList.remove('settling'), END_SCREEN_SETTLE_TIME);
    }

    function renderGameOverScreen(topScores, isNewHighScore) {
        const { score, wave, helped, newPals } = gameState;
        const starCount = STAR_WAVES.filter(starWave => wave >= starWave).length;

        earnedStars.innerHTML = STAR_WAVES.map((_, i) => (
            `<span class="earned-star${i < starCount ? '' : ' empty'}">${icons.star}</span>`
        )).join('');
        earnedStars.setAttribute('aria-label', `${starCount} of ${STAR_WAVES.length} stars`);

        const helpedText = helped === 1 ? 'You helped 1 alien get home!' : `You helped ${helped} aliens get home!`;
        finalScoreText.textContent = `${helpedText} Score ${score}, wave ${wave}.`;
        newHighScoreBadge.hidden = !isNewHighScore;

        newFriends.hidden = newPals.length === 0;
        newFriends.innerHTML = `<p>New friends</p><div class="friend-row">${newPals.map(pal => `<span>${pal.art}</span>`).join('')}</div>`;

        const items = topScores.map(topScore => `<li>${topScore}</li>`).join('');
        topScoresContainer.innerHTML = `<p>Top scores</p><ol>${items}</ol>`;
    }
});
