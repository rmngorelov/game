document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const difficultyScreen = document.getElementById('difficulty-screen');
    const difficultyHighScore = document.getElementById('difficulty-high-score');
    const gameScreen = document.getElementById('game-screen');
    const gameOverScreen = document.getElementById('game-over');
    const pauseScreen = document.getElementById('pause-screen');
    const game = document.getElementById('game');
    const player = document.getElementById('player');
    const shootSound = document.getElementById('shoot-sound');
    const explosionSound = document.getElementById('explosion-sound');
    const fireButton = document.getElementById('fire-button');
    const hud = document.getElementById('hud');
    const scoreDisplay = document.getElementById('score-display');
    const waveDisplay = document.getElementById('wave-display');
    const livesDisplay = document.getElementById('lives-display');
    const highScoreDisplay = document.getElementById('high-score-display');
    const shieldDisplay = document.getElementById('shield-display');
    const pauseButton = document.getElementById('pause-button');
    const muteButton = document.getElementById('mute-button');
    const resumeButton = document.getElementById('resume-button');
    const retryButton = document.getElementById('retry-button');
    const menuButton = document.getElementById('menu-button');
    const finalScoreText = document.getElementById('final-score');
    const newHighScoreBadge = document.getElementById('new-high-score-badge');
    const topScoresContainer = document.getElementById('top-scores');
    const bossHealthBar = document.getElementById('boss-health-bar');
    const bossHealthFill = document.getElementById('boss-health-fill');

    // Game Constants
    const PLAYER_SPEED = 10;
    const PLAYER_WIDTH = 40;
    const PLAYER_HEIGHT = 40;
    const PLAYER_BOTTOM_OFFSET = 10;
    const BULLET_WIDTH = 4;
    const BULLET_HEIGHT = 10;
    const BULLET_SPEED = 10;
    const ENEMY_WIDTH = 40;
    const ENEMY_HEIGHT = 40;
    const ENEMY_SPEED = 5;
    const ENEMY_SPEED_WAVE_INCREMENT = 0.4;
    const MAX_SPEED_WAVE_BONUS_WAVES = 10;
    const ENEMY_COLUMNS = 6;
    const ENEMY_SPACING = 10;
    const ENEMY_DROP_DISTANCE = 50;
    const ENEMY_MOVE_INTERVAL = 40;
    const INITIAL_ROWS = 1;
    const MAX_ROWS = 4;
    const SHOOT_COOLDOWN = 100;
    const RAPID_FIRE_COOLDOWN = 40;

    // Lives & Scoring Constants
    const LIVES_START = 3;
    const SCORE_PER_HIT = 10;
    const SCORE_PER_KILL = 50;

    // Enemy Fire Constants
    const ENEMY_BULLET_WIDTH = 4;
    const ENEMY_BULLET_HEIGHT = 10;
    const ENEMY_BULLET_SPEED = 6;
    const ENEMY_FIRE_BASE_INTERVAL = 1600;
    const ENEMY_FIRE_MIN_INTERVAL = 350;

    // Power-Up Constants
    const POWERUP_SIZE = 24;
    const POWERUP_FALL_SPEED = 3;
    const POWERUP_DROP_CHANCE = 0.15;
    const POWERUP_DURATION = 8000;
    const POWERUP_TYPES = ['rapid', 'spread', 'shield'];
    const POWERUP_LABELS = { rapid: 'R', spread: 'S', shield: '⛨' };
    const SPREAD_BULLET_OFFSET = 14;
    const MAX_SHIELD_HITS = 3;

    // Boss Wave Constants
    const BOSS_WAVE_INTERVAL = 5;
    const BOSS_SIZE_MULTIPLIER = 2.5;
    const BOSS_HEALTH_MULTIPLIER = 15;
    const BOSS_SCORE_MULTIPLIER = 20;

    // Persistence Keys
    const HIGH_SCORE_KEY = 'spaceInvadersHighScore';
    const TOP_SCORES_KEY = 'spaceInvadersTopScores';
    const MUTE_KEY = 'spaceInvadersMuted';
    const MAX_TOP_SCORES = 5;

    // Starfield Constants
    const NUM_STARS = 100;
    const STAR_SIZES = [1, 2, 3];
    const STAR_SPEEDS = [0.1, 0.2, 0.3];

    // Game State
    const gameState = {
        width: 0,
        height: 0,
        playerX: 0,
        currentRows: INITIAL_ROWS,
        enemies: [],
        enemyDirection: 1,
        enemySpeed: ENEMY_SPEED,
        isGameOver: false,
        isPaused: false,
        isMuted: false,
        moveEnemiesInterval: null,
        difficultyLevel: 1,
        keys: {},
        firing: false,
        stars: [],
        bullets: [],
        enemyBullets: [],
        powerUps: [],
        activePowerUp: null,
        shieldHits: 0,
        lastEnemyShotAt: 0,
        score: 0,
        highScore: 0,
        lives: LIVES_START,
        wave: 1
    };

    // Difficulty Settings
    const difficulties = [
        { id: 'normal', health: 1 },
        { id: 'medium', health: 5 },
        { id: 'hard', health: 10 }
    ];
    let selectedDifficultyIndex = 0;

    // ====================================
    // Startup
    // ====================================

    gameState.highScore = loadHighScore();
    gameState.isMuted = safeGetItem(MUTE_KEY) === '1';
    muteButton.textContent = gameState.isMuted ? '🔇' : '🔊';
    updateDifficultyHighScore();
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

    // Touch Input Events (drag to move, fire button to shoot)
    game.addEventListener('touchstart', handleTouchMove, { passive: false });
    game.addEventListener('touchmove', handleTouchMove, { passive: false });

    fireButton.addEventListener('touchstart', handleFireStart, { passive: false });
    fireButton.addEventListener('touchend', handleFireEnd);
    fireButton.addEventListener('touchcancel', handleFireEnd);

    // Keep game dimensions correct across orientation changes / resizes
    window.addEventListener('resize', handleResize);

    // Pause / Mute / Game Over Controls
    pauseButton.addEventListener('click', togglePause);
    resumeButton.addEventListener('click', () => setPaused(false));
    muteButton.addEventListener('click', toggleMute);
    retryButton.addEventListener('click', startGame);
    menuButton.addEventListener('click', showDifficultyScreen);

    // Auto-pause when the tab/app loses focus (e.g. switching apps on mobile)
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ====================================
    // Game Functions
    // ====================================

    function handleKeyDown(e) {
        gameState.keys[e.key] = true;

        // Handle difficulty screen navigation
        if (difficultyScreen.style.display !== 'none') {
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                selectedDifficultyIndex = (selectedDifficultyIndex - 1 + difficulties.length) % difficulties.length;
                setDifficulty(selectedDifficultyIndex);
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                selectedDifficultyIndex = (selectedDifficultyIndex + 1) % difficulties.length;
                setDifficulty(selectedDifficultyIndex);
            } else if (e.key === ' ' || e.key === 'Enter') {
                startGame();
            }
            return;
        }

        if (e.key === 'Escape') {
            if (gameScreen.style.display !== 'none' && !gameState.isGameOver) {
                togglePause();
            } else {
                window.close();
            }
        }
    }

    function handleKeyUp(e) {
        gameState.keys[e.key] = false;
    }

    function handleTouchMove(e) {
        e.preventDefault();

        const touch = e.touches[0];
        if (!touch) return;

        // Move player directly under the touch point
        const gameRect = game.getBoundingClientRect();
        const targetX = touch.clientX - gameRect.left - PLAYER_WIDTH / 2;
        gameState.playerX = Math.max(0, Math.min(targetX, gameState.width - PLAYER_WIDTH));
        updatePlayerPosition();
    }

    function handleFireStart(e) {
        e.preventDefault();
        gameState.firing = true;
    }

    function handleFireEnd(e) {
        e.preventDefault();
        gameState.firing = false;
    }

    function handleResize() {
        if (gameScreen.style.display === 'none') return;

        // Recalculate dimensions so enemy bounds and player clamping stay correct
        const gameRect = game.getBoundingClientRect();
        gameState.width = gameRect.width;
        gameState.height = gameRect.height;
        gameState.playerX = Math.max(0, Math.min(gameState.playerX, gameState.width - PLAYER_WIDTH));
        updatePlayerPosition();
    }

    function handleVisibilityChange() {
        if (document.hidden && gameScreen.style.display !== 'none' && !gameState.isGameOver) {
            setPaused(true);
        }
    }

    function setDifficulty(index) {
        selectedDifficultyIndex = index;
        gameState.difficultyLevel = difficulties[index].health;

        difficulties.forEach((difficulty, idx) => {
            document.getElementById(difficulty.id).classList.toggle('selected', idx === index);
        });
    }

    function showDifficultyScreen() {
        gameState.isGameOver = true;
        gameOverScreen.style.display = 'none';
        pauseScreen.style.display = 'none';
        gameScreen.style.display = 'none';
        hud.style.display = 'none';
        difficultyScreen.style.display = 'flex';
        updateDifficultyHighScore();
    }

    function startGame() {
        difficultyScreen.style.display = 'none';
        gameOverScreen.style.display = 'none';
        pauseScreen.style.display = 'none';
        gameScreen.style.display = 'block';
        hud.style.display = 'flex';
        hideBossHealthBar();

        gameState.isGameOver = false;
        gameState.isPaused = false;
        gameState.score = 0;
        gameState.lives = LIVES_START;
        gameState.wave = 1;
        gameState.currentRows = INITIAL_ROWS;
        gameState.enemyDirection = 1;
        gameState.enemySpeed = ENEMY_SPEED;
        gameState.activePowerUp = null;
        gameState.shieldHits = 0;
        gameState.lastEnemyShotAt = 0;

        resetEntities();

        // Calculate game dimensions
        const gameRect = game.getBoundingClientRect();
        gameState.width = gameRect.width;
        gameState.height = gameRect.height;
        gameState.playerX = gameState.width / 2 - PLAYER_WIDTH / 2;

        pauseButton.textContent = '❚❚';
        updateHud();
        initializeGame();
    }

    function resetEntities() {
        gameState.bullets.forEach(bullet => bullet.element.remove());
        gameState.bullets = [];

        gameState.enemyBullets.forEach(bullet => bullet.element.remove());
        gameState.enemyBullets = [];

        gameState.powerUps.forEach(powerUp => powerUp.element.remove());
        gameState.powerUps = [];

        clearEnemies();
    }

    function clearEnemies() {
        gameState.enemies.forEach(enemy => enemy.remove());
        gameState.enemies = [];
    }

    function initializeGame() {
        // Position player
        updatePlayerPosition();

        // Initialize starfield
        createStarfield();

        // Initialize enemies
        initializeEnemies(gameState.currentRows);

        // Start enemy movement
        startEnemyMovement();

        // Start game loop
        requestAnimationFrame(gameLoop);
    }

    function createStarfield() {
        // Clear any existing stars
        gameState.stars.forEach(star => star.element.remove());
        gameState.stars = [];

        // Create stars
        for (let i = 0; i < NUM_STARS; i++) {
            // Random properties
            const sizeIndex = Math.floor(Math.random() * STAR_SIZES.length);
            const size = STAR_SIZES[sizeIndex];
            const speed = STAR_SPEEDS[sizeIndex];
            const x = Math.random() * gameState.width;
            const y = Math.random() * gameState.height;
            const opacity = Math.random() * 0.5 + 0.5;

            // Create star element
            const starElement = document.createElement('div');
            starElement.classList.add('star');
            starElement.style.width = size + 'px';
            starElement.style.height = size + 'px';
            starElement.style.left = x + 'px';
            starElement.style.top = y + 'px';
            starElement.style.opacity = opacity;

            // Add star to game
            game.appendChild(starElement);

            // Add star to state
            gameState.stars.push({
                element: starElement,
                x: x,
                y: y,
                speed: speed
            });
        }
    }

    function initializeEnemies(rows) {
        // Clear existing enemies
        clearEnemies();

        // Calculate starting X position to center enemies
        const totalEnemyWidth = ENEMY_COLUMNS * (ENEMY_WIDTH + ENEMY_SPACING) - ENEMY_SPACING;
        const startX = (gameState.width - totalEnemyWidth) / 2;

        // Create enemies
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < ENEMY_COLUMNS; col++) {
                createEnemy(startX + col * (ENEMY_WIDTH + ENEMY_SPACING), 40 + row * 50);
            }
        }
    }

    function createEnemy(x, y, options = {}) {
        const width = options.width || ENEMY_WIDTH;
        const height = options.height || ENEMY_HEIGHT;
        const health = options.health || gameState.difficultyLevel;
        const scoreValue = options.scoreValue || SCORE_PER_KILL;
        const isBoss = options.isBoss || false;

        const enemy = document.createElement('canvas');
        enemy.width = width;
        enemy.height = height;
        enemy.classList.add('enemy');
        if (isBoss) {
            enemy.classList.add('enemy-boss');
        }
        enemy.style.left = x + 'px';
        enemy.style.top = y + 'px';

        // Load enemy image
        const context = enemy.getContext('2d');
        const img = new Image();
        img.src = 'alien.png';
        img.onload = () => {
            context.drawImage(img, 0, 0, width, height);
        };
        img.onerror = () => {
            console.log('Failed to load alien.png for enemy at', x, y);
        };

        // Set enemy health/score based on difficulty and wave
        enemy.health = health;
        enemy.maxHealth = health;
        enemy.scoreValue = scoreValue;
        enemy.isBoss = isBoss;

        game.appendChild(enemy);
        gameState.enemies.push(enemy);
    }

    function spawnBossWave() {
        clearEnemies();

        const width = ENEMY_WIDTH * BOSS_SIZE_MULTIPLIER;
        const height = ENEMY_HEIGHT * BOSS_SIZE_MULTIPLIER;
        const x = (gameState.width - width) / 2;

        createEnemy(x, 40, {
            width,
            height,
            health: gameState.difficultyLevel * BOSS_HEALTH_MULTIPLIER,
            scoreValue: SCORE_PER_KILL * BOSS_SCORE_MULTIPLIER,
            isBoss: true
        });

        showBossHealthBar();
    }

    function gameLoop(timestamp) {
        if (gameState.isGameOver) return;

        updateStarfield();

        if (!gameState.isPaused) {
            handlePlayerMovement();
            handleShooting();
            updateBullets();
            updateEnemyBullets();
            updatePowerUps();
            updateActivePowerUp(timestamp);
            maybeEnemyFire(timestamp);
        }

        requestAnimationFrame(gameLoop);
    }

    function updateStarfield() {
        gameState.stars.forEach(star => {
            // Move star down for parallax effect
            star.y += star.speed;

            // Reset star position if it goes off-screen
            if (star.y > gameState.height) {
                star.y = 0;
                star.x = Math.random() * gameState.width;
            }

            // Update star position
            star.element.style.top = star.y + 'px';
            star.element.style.left = star.x + 'px';
        });
    }

    function handlePlayerMovement() {
        // Move player based on key state
        if (gameState.keys['ArrowLeft'] && gameState.playerX > 0) {
            gameState.playerX -= PLAYER_SPEED;
        } else if (gameState.keys['ArrowRight'] && gameState.playerX < gameState.width - PLAYER_WIDTH) {
            gameState.playerX += PLAYER_SPEED;
        }

        updatePlayerPosition();
    }

    function updatePlayerPosition() {
        player.style.left = gameState.playerX + 'px';
    }

    function getPlayerBounds() {
        return {
            x: gameState.playerX,
            y: gameState.height - PLAYER_BOTTOM_OFFSET - PLAYER_HEIGHT,
            width: PLAYER_WIDTH,
            height: PLAYER_HEIGHT
        };
    }

    function handleShooting() {
        if ((gameState.keys[' '] || gameState.firing) && !gameState.keys.shooting) {
            shoot();
        }
    }

    function playSound(soundElement) {
        if (gameState.isMuted) return;

        // Clone the audio element to allow overlapping sounds
        const sound = soundElement.cloneNode();
        sound.play().catch(() => {
            // Autoplay can be blocked before the first user gesture; safe to ignore
        });
    }

    function vibrate(pattern) {
        if (navigator.vibrate) {
            navigator.vibrate(pattern);
        }
    }

    // ====================================
    // Bullets
    // ====================================

    function shoot() {
        gameState.keys.shooting = true;

        if (gameState.activePowerUp && gameState.activePowerUp.type === 'spread') {
            spawnBullet(-SPREAD_BULLET_OFFSET);
            spawnBullet(0);
            spawnBullet(SPREAD_BULLET_OFFSET);
        } else {
            spawnBullet(0);
        }

        playSound(shootSound);
        vibrate(10);

        const cooldown = (gameState.activePowerUp && gameState.activePowerUp.type === 'rapid')
            ? RAPID_FIRE_COOLDOWN
            : SHOOT_COOLDOWN;

        setTimeout(() => {
            gameState.keys.shooting = false;
        }, cooldown);
    }

    function spawnBullet(offsetX) {
        const bullet = document.createElement('div');
        bullet.classList.add('bullet');

        const x = gameState.playerX + PLAYER_WIDTH / 2 - BULLET_WIDTH / 2 + offsetX;
        const y = gameState.height - 50 - BULLET_HEIGHT;

        bullet.style.left = x + 'px';
        bullet.style.top = y + 'px';
        game.appendChild(bullet);

        gameState.bullets.push({ element: bullet, x, y });
    }

    function updateBullets() {
        for (let i = gameState.bullets.length - 1; i >= 0; i--) {
            const bullet = gameState.bullets[i];
            bullet.y -= BULLET_SPEED;

            // Remove bullet if it goes off screen
            if (bullet.y + BULLET_HEIGHT < 0) {
                bullet.element.remove();
                gameState.bullets.splice(i, 1);
                continue;
            }

            bullet.element.style.top = bullet.y + 'px';

            checkBulletHitsEnemy(bullet, i);
        }
    }

    function checkBulletHitsEnemy(bullet, bulletIndex) {
        const bulletBounds = { x: bullet.x, y: bullet.y, width: BULLET_WIDTH, height: BULLET_HEIGHT };

        for (let i = 0; i < gameState.enemies.length; i++) {
            const enemy = gameState.enemies[i];
            const enemyBounds = getEnemyBounds(enemy);

            if (!isOverlapping(bulletBounds, enemyBounds)) continue;

            bullet.element.remove();
            gameState.bullets.splice(bulletIndex, 1);

            // Damage enemy at the hit position relative to it
            const hitX = bulletBounds.x - enemyBounds.x;
            const hitY = bulletBounds.y - enemyBounds.y;
            damageEnemy(enemy, hitX, hitY);
            gameState.score += SCORE_PER_HIT;

            if (enemy.health <= 0) {
                gameState.score += enemy.scoreValue;
                spawnExplosion(enemyBounds.x + enemyBounds.width / 2, enemyBounds.y + enemyBounds.height / 2, enemyBounds.width);
                maybeDropPowerUp(enemyBounds.x + enemyBounds.width / 2, enemyBounds.y + enemyBounds.height / 2);
                playSound(explosionSound);
                vibrate(20);

                if (enemy.isBoss) {
                    showToast('Give Roman a raise!');
                    hideBossHealthBar();
                }

                enemy.remove();
                gameState.enemies.splice(i, 1);

                checkLevelCompletion();
            } else if (enemy.isBoss) {
                updateBossHealthBar(enemy);
            }

            updateHud();
            return;
        }
    }

    function getEnemyBounds(enemy) {
        return {
            x: parseInt(enemy.style.left),
            y: parseInt(enemy.style.top),
            width: enemy.width,
            height: enemy.height
        };
    }

    function isOverlapping(a, b) {
        return (
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y
        );
    }

    function damageEnemy(enemy, x, y) {
        const context = enemy.getContext('2d');
        context.clearRect(x - 10, y - 10, 20, 20);
        enemy.health -= 1;
    }

    function spawnExplosion(x, y, size) {
        const particleCount = 10;
        const spread = Math.max(size / 2, 20);

        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.classList.add('particle');

            const angle = (Math.PI * 2 * i) / particleCount;
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            particle.style.setProperty('--dx', Math.cos(angle) * spread + 'px');
            particle.style.setProperty('--dy', Math.sin(angle) * spread + 'px');

            game.appendChild(particle);
            setTimeout(() => particle.remove(), 400);
        }
    }

    function showToast(message, duration = 2200) {
        const toast = document.createElement('div');
        toast.classList.add('toast');
        toast.textContent = message;
        game.appendChild(toast);

        requestAnimationFrame(() => toast.classList.add('visible'));

        setTimeout(() => {
            toast.classList.remove('visible');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    // ====================================
    // Waves & Bosses
    // ====================================

    function checkLevelCompletion() {
        if (gameState.enemies.length > 0) return;

        gameState.wave += 1;
        gameState.enemySpeed = ENEMY_SPEED + Math.min(gameState.wave - 1, MAX_SPEED_WAVE_BONUS_WAVES) * ENEMY_SPEED_WAVE_INCREMENT;

        if (gameState.wave % BOSS_WAVE_INTERVAL === 0) {
            spawnBossWave();
        } else {
            gameState.currentRows = Math.min(gameState.currentRows + 1, MAX_ROWS);
            initializeEnemies(gameState.currentRows);
        }

        updateHud();
    }

    function showBossHealthBar() {
        bossHealthBar.style.display = 'block';
        bossHealthFill.style.width = '100%';
    }

    function hideBossHealthBar() {
        bossHealthBar.style.display = 'none';
    }

    function updateBossHealthBar(boss) {
        const percent = Math.max(boss.health, 0) / boss.maxHealth * 100;
        bossHealthFill.style.width = percent + '%';
    }

    function startEnemyMovement() {
        // Clear any existing interval
        if (gameState.moveEnemiesInterval) {
            clearInterval(gameState.moveEnemiesInterval);
        }

        // Start new movement interval
        gameState.moveEnemiesInterval = setInterval(moveEnemies, ENEMY_MOVE_INTERVAL);
    }

    function moveEnemies() {
        if (gameState.isPaused || gameState.isGameOver || gameState.enemies.length === 0) return;

        // Move all enemies horizontally
        gameState.enemies.forEach(enemy => {
            const enemyX = parseInt(enemy.style.left);
            enemy.style.left = (enemyX + gameState.enemySpeed * gameState.enemyDirection) + 'px';
        });

        // Check if any enemy hit the wall
        const leftMostEdge = Math.min(...gameState.enemies.map(enemy => parseInt(enemy.style.left)));
        const rightMostEdge = Math.max(...gameState.enemies.map(enemy => parseInt(enemy.style.left) + enemy.width));

        // If an enemy hits the wall, change direction and move down
        if (leftMostEdge <= 0 || rightMostEdge >= gameState.width) {
            gameState.enemyDirection *= -1;

            // Move all enemies down
            gameState.enemies.forEach(enemy => {
                const enemyY = parseInt(enemy.style.top);
                enemy.style.top = (enemyY + ENEMY_DROP_DISTANCE) + 'px';
            });

            // Check if enemies reached the bottom
            checkEnemyReachedBottom();
        }
    }

    function checkEnemyReachedBottom() {
        const bottomMostEdge = Math.max(...gameState.enemies.map(enemy => parseInt(enemy.style.top) + enemy.height));

        if (bottomMostEdge >= gameState.height - ENEMY_HEIGHT) {
            handleEnemyBreach();
        }
    }

    function handleEnemyBreach() {
        gameState.lives -= 1;
        playSound(explosionSound);
        vibrate([50, 50, 50]);
        updateHud();

        if (gameState.lives <= 0) {
            endGame();
            return;
        }

        // Give the player a fresh formation at the current wave's size
        clearEnemies();
        initializeEnemies(gameState.currentRows);
    }

    // ====================================
    // Enemy Fire
    // ====================================

    function maybeEnemyFire(timestamp) {
        if (gameState.enemies.length === 0) return;
        if (timestamp - gameState.lastEnemyShotAt < getEnemyFireInterval()) return;

        gameState.lastEnemyShotAt = timestamp;

        const shooter = gameState.enemies[Math.floor(Math.random() * gameState.enemies.length)];
        const bounds = getEnemyBounds(shooter);

        spawnEnemyBullet(bounds.x + bounds.width / 2 - ENEMY_BULLET_WIDTH / 2, bounds.y + bounds.height);
    }

    function getEnemyFireInterval() {
        const interval = ENEMY_FIRE_BASE_INTERVAL - (gameState.wave * 50) - (gameState.difficultyLevel * 15);
        return Math.max(ENEMY_FIRE_MIN_INTERVAL, interval);
    }

    function spawnEnemyBullet(x, y) {
        const element = document.createElement('div');
        element.classList.add('enemy-bullet');
        element.style.left = x + 'px';
        element.style.top = y + 'px';
        game.appendChild(element);

        gameState.enemyBullets.push({ element, x, y });
    }

    function updateEnemyBullets() {
        const playerBounds = getPlayerBounds();

        for (let i = gameState.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = gameState.enemyBullets[i];
            bullet.y += ENEMY_BULLET_SPEED;

            if (bullet.y > gameState.height) {
                bullet.element.remove();
                gameState.enemyBullets.splice(i, 1);
                continue;
            }

            bullet.element.style.top = bullet.y + 'px';

            const bounds = { x: bullet.x, y: bullet.y, width: ENEMY_BULLET_WIDTH, height: ENEMY_BULLET_HEIGHT };
            if (isOverlapping(bounds, playerBounds)) {
                bullet.element.remove();
                gameState.enemyBullets.splice(i, 1);
                hitPlayer();
            }
        }
    }

    function hitPlayer() {
        if (gameState.shieldHits > 0) {
            gameState.shieldHits -= 1;
            playSound(explosionSound);
            vibrate(30);
            updateHud();
            return;
        }

        gameState.lives -= 1;
        playSound(explosionSound);
        vibrate([30, 30, 30]);
        updateHud();

        if (gameState.lives <= 0) {
            endGame();
        }
    }

    // ====================================
    // Power-Ups
    // ====================================

    function maybeDropPowerUp(x, y) {
        if (Math.random() > POWERUP_DROP_CHANCE) return;

        const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];

        const element = document.createElement('div');
        element.classList.add('power-up', `power-up-${type}`);
        element.textContent = POWERUP_LABELS[type];

        const x0 = x - POWERUP_SIZE / 2;
        const y0 = y - POWERUP_SIZE / 2;
        element.style.left = x0 + 'px';
        element.style.top = y0 + 'px';
        game.appendChild(element);

        gameState.powerUps.push({ element, x: x0, y: y0, type });
    }

    function updatePowerUps() {
        const playerBounds = getPlayerBounds();

        for (let i = gameState.powerUps.length - 1; i >= 0; i--) {
            const powerUp = gameState.powerUps[i];
            powerUp.y += POWERUP_FALL_SPEED;

            if (powerUp.y > gameState.height) {
                powerUp.element.remove();
                gameState.powerUps.splice(i, 1);
                continue;
            }

            powerUp.element.style.top = powerUp.y + 'px';

            const bounds = { x: powerUp.x, y: powerUp.y, width: POWERUP_SIZE, height: POWERUP_SIZE };
            if (isOverlapping(bounds, playerBounds)) {
                powerUp.element.remove();
                gameState.powerUps.splice(i, 1);
                applyPowerUp(powerUp.type);
            }
        }
    }

    function applyPowerUp(type) {
        vibrate(20);

        if (type === 'shield') {
            gameState.shieldHits = Math.min(gameState.shieldHits + 1, MAX_SHIELD_HITS);
        } else {
            gameState.activePowerUp = { type, expiresAt: performance.now() + POWERUP_DURATION };
        }

        updateHud();
    }

    function updateActivePowerUp(timestamp) {
        if (gameState.activePowerUp && timestamp >= gameState.activePowerUp.expiresAt) {
            gameState.activePowerUp = null;
        }
    }

    // ====================================
    // Pause & Mute
    // ====================================

    function togglePause() {
        setPaused(!gameState.isPaused);
    }

    function setPaused(paused) {
        gameState.isPaused = paused;
        pauseScreen.style.display = paused ? 'flex' : 'none';
        pauseButton.textContent = paused ? '►' : '❚❚';
    }

    function toggleMute() {
        gameState.isMuted = !gameState.isMuted;
        muteButton.textContent = gameState.isMuted ? '🔇' : '🔊';
        safeSetItem(MUTE_KEY, gameState.isMuted ? '1' : '0');
    }

    // ====================================
    // HUD
    // ====================================

    function updateHud() {
        scoreDisplay.textContent = `Score: ${gameState.score}`;
        waveDisplay.textContent = `Wave: ${gameState.wave}`;
        livesDisplay.textContent = '❤'.repeat(Math.max(gameState.lives, 0));
        highScoreDisplay.textContent = `Best: ${Math.max(gameState.highScore, gameState.score)}`;

        if (gameState.shieldHits > 0) {
            shieldDisplay.style.display = 'inline';
            shieldDisplay.textContent = '⛨'.repeat(gameState.shieldHits);
        } else {
            shieldDisplay.style.display = 'none';
        }
    }

    function updateDifficultyHighScore() {
        difficultyHighScore.textContent = gameState.highScore > 0 ? `Best score: ${gameState.highScore}` : '';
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

    function loadHighScore() {
        const stored = Number(safeGetItem(HIGH_SCORE_KEY));
        return Number.isFinite(stored) ? stored : 0;
    }

    function saveHighScore(score) {
        safeSetItem(HIGH_SCORE_KEY, String(score));
    }

    function loadTopScores() {
        try {
            const stored = JSON.parse(safeGetItem(TOP_SCORES_KEY));
            return Array.isArray(stored) ? stored : [];
        } catch (e) {
            return [];
        }
    }

    function recordScore(score) {
        const topScores = loadTopScores();
        topScores.push(score);
        topScores.sort((a, b) => b - a);
        const trimmed = topScores.slice(0, MAX_TOP_SCORES);
        safeSetItem(TOP_SCORES_KEY, JSON.stringify(trimmed));
        return trimmed;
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
    // Game Over
    // ====================================

    function endGame() {
        gameState.isGameOver = true;

        if (gameState.moveEnemiesInterval) {
            clearInterval(gameState.moveEnemiesInterval);
        }

        const isNewHighScore = gameState.score > gameState.highScore;
        if (isNewHighScore) {
            gameState.highScore = gameState.score;
            saveHighScore(gameState.highScore);
        }

        const topScores = recordScore(gameState.score);
        renderGameOverScreen(topScores, isNewHighScore);

        hud.style.display = 'none';
        hideBossHealthBar();
        gameOverScreen.style.display = 'flex';
    }

    function renderGameOverScreen(topScores, isNewHighScore) {
        finalScoreText.textContent = `Score: ${gameState.score} — reached Wave ${gameState.wave}`;
        newHighScoreBadge.style.display = isNewHighScore ? 'block' : 'none';

        if (topScores.length === 0) {
            topScoresContainer.innerHTML = '';
            return;
        }

        const items = topScores.map(topScore => `<li>${topScore}</li>`).join('');
        topScoresContainer.innerHTML = `<p>Top Scores (this device)</p><ol>${items}</ol>`;
    }
});
