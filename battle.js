// The fight itself: the ship, the aliens and everything flying between them.
// It knows nothing about buttons or menus. script.js steers it through "controls" and hears
// back through "events". Distances are in field units and times are in seconds.
const createBattle = (stage, sounds, events) => {
    const { field } = stage;

    // Ship Constants
    const SHIP_RADIUS = 9;
    const SHIP_MARGIN = 22;
    const KEY_SPEED = 350;
    const KEY_GRIP = 16;
    const FIRE_INTERVAL = 0.32;
    const RAPID_FACTOR = 0.8;
    const BOLT_SPEED = 640;
    const BOLT_GAP = 15;
    const SIDE_ANGLE = 0.3;
    const HOMING_TURN = 2.2;
    const DRONE_DISTANCE = 38;
    const DRONE_INTERVAL = 0.7;
    const HITS_PER_ZAP = 3;
    const ZAP_REACH = 110;
    const KILLS_PER_BLAST = 4;
    const BLAST_RADIUS = 36;
    const BLAST_EXTRA_RADIUS = 16;
    const DASH_DISTANCE = 120;
    const DASH_TIME = 0.15;
    const DASH_EXTRA_SAFETY = 0.12;
    const DASH_RECHARGE = 1.5;
    const DASH_FACTOR = 0.7;
    const SAFE_TIME = 1.6;
    const SHOCKWAVE_RADIUS = 110;

    // Score Constants
    const COMBO_STEPS = [6, 15, 28, 45, 65, 90, 120];
    const COMBO_TIME = 3.5;
    const CLOSE_CALL_DISTANCE = 30;
    const CLOSE_CALL_POINTS = 10;
    const CRYSTAL_POINTS = 5;
    const BIG_SCORE = 300;

    // Mega Beam Constants
    const BEAM_TIME = 2.2;
    const BEAM_EXTRA_TIME = 0.7;
    const BEAM_WIDTH = 58;
    const BEAM_EXTRA_WIDTH = 22;
    const BEAM_DAMAGE = 14;
    const CHARGE_PER_KILL = 0.05;
    const CHARGE_PER_CLOSE_CALL = 0.05;
    const CHARGE_PER_CRYSTAL = 0.02;
    const CHARGE_PER_BATTERY = 0.5;

    // Formation Constants
    const COLUMNS = 7;
    const ROW_GAP = 39;
    const SMALLEST_ROW_GAP = 32;
    const FORMATION_TOP = 26;
    const MARCH_SPEED = 26;
    const MARCH_STEP_TIME = 0.5;
    const HURRY = 1.8;
    const ENTER_TIME = 1.7;
    const ENTER_GAP = 0.09;
    const ENTER_ROW_GAP = 0.4;
    const RETURN_SPEED = 420;
    const LAST_STAND = 2;
    const REINFORCE_AT = 3;

    // Alien Attack Constants
    const HEALTH_GROWTH = 1.15;
    const ATTACK_GROWTH = 1.11;
    const MAX_ATTACK_RATE = 12;
    const FIRST_DIVE = 3.5;
    const SHOTS_FROM_ABOVE = 0.6;
    const DIVE_WARNING = 0.55;
    const DIVE_STEER = 210;
    const DIVE_LETS_GO = 130;
    const WEAVE_RATE = 5.5;
    const WEAVE_SPEED = 170;
    const AIM_TIME = 0.75;
    const SHOT_RADIUS = 5;
    const MAX_SHOTS = 110;
    const UFO_SPEED = 95;
    const UFO_WAIT = [32, 48];
    const BOSS_ZOOM = 2;
    const BOSS_CRYSTALS = 12;
    const BOSS_DAMAGE_PER_KILL = 6;
    const BOSS_DEATH_TIME = 1.5;
    const POPUP_LINES = ['YOU WON!', 'CLICK ME', 'FREE RAM', 'ACCEPT ALL', 'UPDATE NOW', 'HOT DEALS'];

    // Pick-up Constants
    const MAGNET_DISTANCE = 62;
    const MAGNET_EXTRA = 70;
    const PICKUP_SPEED = 430;
    const PICKUP_LIFE = 8;

    // Timing Constants
    const LONGEST_STEP = 1 / 60;
    const CLEAR_TIME = 1.5;
    const LONGEST_CLEAR_TIME = 2.6;
    const OVER_TIME = 1.7;
    const WARP_TIME = 1;

    // Flight paths into formation, as shares of the field. Squads from the right fly them mirrored.
    const ENTRANCES = [
        [[-0.14, 0.12], [0.28, 0.4], [0.76, 0.52], [0.86, 0.26]],
        [[-0.14, 0.52], [0.36, 0.5], [0.62, 0.3], [0.34, 0.18]],
        [[0.3, -0.12], [0.1, 0.28], [0.48, 0.52], [0.88, 0.3]]
    ];

    // What script.js sets to steer the ship. A direction comes from keys, a target from a pointer.
    const controls = { direction: 0, targetX: null, speed: 0 };
    const player = { x: 0, y: 0 };
    const formation = { x: 0, y: 0, direction: 1 };
    const run = { phase: 'idle', upgrades: {}, twist: {} };
    let aliens = [];
    let bolts = [];
    let shots = [];
    let drops = [];
    let hazards = [];
    let blasts = [];
    let boltPictures = [];
    let clock = 0;
    let freezeTime = 0;
    let slowTime = 0;
    let warpTime = 0;

    const bossMoves = createBossMoves({ stage, sounds, player, run, fireShot, fireFan, addHazard, callMinion, countMinions });

    // ====================================
    // Helpers
    // ====================================

    const getGap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const getLevel = (id) => run.upgrades[id] || 0;
    const keepAlive = (list) => list.filter(item => !item.isGone);

    // ====================================
    // Run
    // ====================================

    function start({ level, ship, laser, twist = {}, seed }) {
        Object.assign(run, {
            level,
            ship,
            twist,
            seed,
            wave: 0,
            score: 0,
            crystals: 0,
            upgrades: { ...ship.upgrades },
            streak: 0,
            multiplier: 1,
            bestMultiplier: 1,
            comboTime: 0,
            charge: 0,
            beamTime: 0,
            bossDamage: 0,
            hits: 0,
            kills: 0,
            defeatedBy: null,
            met: new Set(),
            maxHearts: Math.max(1, twist.hearts || level.hearts + (ship.hearts || 0)),
            maxDashes: 1 + (ship.dashes || 0),
            scoreBonus: level.scoreBonus * (ship.scoreBonus || 1),
            ufoTime: between(...UFO_WAIT) / (twist.ufoRate || 1)
        });
        run.hearts = run.maxHearts;

        Object.assign(player, {
            x: field.width / 2,
            y: field.playerY,
            speed: 0,
            facing: 1,
            tilt: 0,
            safeTime: 0,
            blinkTime: 0,
            dashTime: 0,
            dashDirection: 1,
            dashes: run.maxDashes,
            dashProgress: 0,
            fireTime: 0.6,
            volley: 0,
            drones: []
        });
        Object.assign(controls, { direction: 0, targetX: null });
        boltPictures = getBoltPictures(laser.color);
        freezeTime = 0;
        slowTime = 0;
        drops = [];
        bolts = [];
        stage.clearEffects();

        const random = createRandom(seed);
        for (let i = 0; i < (twist.freeUpgrades || 0); i++) addUpgrade(pickFrom(drawCards(random)).id);
        startWave(1);
    }

    function stop() {
        run.phase = 'idle';
        aliens = [];
        shots = [];
        hazards = [];
        stage.clearEffects();
        stage.setSector(0);
    }

    function getBoltPictures(color) {
        const colors = color === 'rainbow'
            ? [0, 30, 55, 110, 170, 200, 235, 275, 315].map(hue => `hsl(${hue}, 100%, 62%)`)
            : [color];
        return colors.map(SPACE_ART.buildBolt);
    }

    function changePhase(phase) {
        run.phase = phase;
        run.phaseTime = 0;
    }

    // ====================================
    // Upgrades
    // ====================================

    function drawCards(random) {
        const { upgrades } = GAME_RULES;
        const pool = upgrades.filter(({ id, max }) => getLevel(id) < max && !(run.twist.hearts && id === 'heart'));
        const cards = [];
        const take = (choices) => {
            const card = pickFrom(choices, random);
            cards.push(card);
            pool.splice(pool.indexOf(card), 1);
        };

        const attackCards = pool.filter(card => card.kind === 'attack');
        if (attackCards.length > 0) take(attackCards);
        while (cards.length < 3 && pool.length > 0) take(pool);
        return cards;
    }

    function offerUpgrades() {
        const random = createRandom(run.seed + run.wave * 104729);
        const cards = drawCards(random);
        const wantsRepair = run.hearts < run.maxHearts && (cards.length < 3 || random() < 0.45);
        if (wantsRepair) cards.splice(2, 1, GAME_RULES.repair);
        return cards;
    }

    function addUpgrade(id) {
        if (id === 'repair') {
            run.hearts = Math.min(run.hearts + 2, run.maxHearts);
            return;
        }

        run.upgrades[id] = getLevel(id) + 1;
        if (id === 'heart') {
            run.maxHearts += 1;
            run.hearts += 1;
        }
    }

    // ====================================
    // Waves
    // ====================================

    function getBossRules(wave) {
        const every = run.twist.bossEvery || GAME_RULES.BOSS_EVERY;
        const turn = wave / every - 1;
        return wave % every === 0 ? GAME_RULES.bosses[turn % GAME_RULES.bosses.length] : null;
    }

    function getHealth(base) {
        const { level, twist, wave } = run;
        const growth = HEALTH_GROWTH ** (wave - 1);
        return Math.max(1, Math.round(base * growth * level.health * (twist.health || 1)));
    }

    function getBossHealth(rules) {
        const { level, twist, wave } = run;
        const base = Math.max(60, 11 * wave + 1.75 * wave ** 2);
        return Math.round(base * rules.health * level.health * (twist.health || 1));
    }

    function startWave(wave) {
        run.wave = wave;
        run.wasHit = false;
        run.shields = getLevel('shield');
        changePhase('fight');
        warpTime = WARP_TIME;
        shots = [];
        hazards = [];
        blasts = [];
        stage.setSector(Math.floor((wave - 1) / GAME_RULES.BOSS_EVERY));

        const bossRules = getBossRules(wave);
        const swarmType = bossRules ? null : getSwarmType(wave);
        formation.swarmType = swarmType;
        formation.groupsLeft = bossRules ? 0 : getGroupCount(wave) + (swarmType ? 1 : 0);
        aliens = [];
        if (bossRules) spawnBoss(bossRules);
        else sendGroup();

        // Introduce one new kind of alien at a time
        const newcomer = aliens.map(alien => alien.type).find(type => !run.met.has(type));
        aliens.forEach(alien => run.met.add(alien.type));
        events.onWaveStart({ wave, boss: bossRules, swarm: swarmType, newcomer });
    }

    function getGroupCount(wave) {
        // Later waves arrive in several groups
        if (wave < 2) return 1;
        return wave < 10 ? 2 : 3;
    }

    function getSwarmType(wave) {
        const { from, every, types } = GAME_RULES.swarms;
        return wave >= from && (wave - from) % every === 0 ? types[((wave - from) / every) % types.length] : null;
    }

    function pickCells(wave, isSwarm, random) {
        const { formations, groupSizes, swarms } = GAME_RULES;
        const [fewest, most] = isSwarm ? swarms.groupSize : groupSizes[Math.min(wave, groupSizes.length) - 1];
        const countCells = (rows) => rows.join('').replace(/\./g, '').length;
        const rows = pickFrom(formations.filter(option => countCells(option) >= fewest && countCells(option) <= most), random);
        const allRows = wave > 10 && !isSwarm ? ['#######', ...rows] : rows;
        return allRows.flatMap((cells, row) => (
            [...cells].map((cell, column) => ({ row, column, isUsed: cell === '#', luck: random() }))
        )).filter(cell => cell.isUsed);
    }

    function castAliens(cells, wave) {
        // Blips fill the wave, then the specialists take the places that suit them
        const order = {
            front: cell => -cell.row,
            back: cell => cell.row,
            sides: cell => -Math.abs(cell.column - (COLUMNS - 1) / 2),
            anywhere: () => 0
        };
        Object.entries(GAME_RULES.aliens).forEach(([type, { from, squad, place }]) => {
            if (!squad || wave < from) return;

            const count = squad[0] + Math.floor((wave - from) / squad[1]);
            cells.filter(cell => !cell.type)
                .sort((a, b) => order[place](a) + a.luck - order[place](b) - b.luck)
                .slice(0, count)
                .forEach((cell) => {
                    cell.type = type;
                });
        });
    }

    function sendGroup() {
        const { swarmType, groupsLeft } = formation;
        const { wave } = run;
        const random = createRandom(run.seed + wave * 7919 + groupsLeft * 6151);
        const cells = pickCells(wave, Boolean(swarmType), random);
        if (!swarmType) castAliens(cells, wave);

        // Anyone still around from the last group moves to the front row
        const lastRow = Math.max(...cells.map(cell => cell.row));
        const veterans = aliens.filter(alien => alien.row !== undefined);
        veterans.forEach((alien, i) => {
            alien.row = lastRow + 1;
            alien.column = Math.round((i + 0.5) * COLUMNS / veterans.length - 0.5);
            alien.aimTime = 0;
            if (alien.state === 'hold') changeState(alien, 'return');
        });

        const waits = new Map();
        const newcomers = cells.map((cell) => {
            const place = waits.get(cell.row) || 0;
            waits.set(cell.row, place + 1);
            return createAlien(swarmType || cell.type || 'blip', {
                isShiny: random() < GAME_RULES.shiny.chance,
                row: cell.row,
                column: cell.column,
                state: 'enter',
                delay: 0.3 + cell.row * ENTER_ROW_GAP + place * ENTER_GAP,
                path: getEntrance(wave + groupsLeft + cell.row, cell.row % 2 === 0)
            });
        });
        aliens = [...aliens, ...newcomers];

        const lowestSlot = getFormationTop() + lastRow * getRowGap();
        Object.assign(formation, {
            x: 0,
            y: getFormationTop(),
            direction: random() < 0.5 ? -1 : 1,
            total: cells.length + veterans.length,
            groupsLeft: groupsLeft - 1,
            hasArrived: false,
            fallSpeed: (player.y - lowestSlot) / run.level.landingTime,
            fireTime: Math.min(run.level.fireInterval, 1),
            diveTime: FIRST_DIVE / getSwarmRate()
        });
    }

    const getFormationTop = () => field.formationY + FORMATION_TOP * field.pace ** 2;

    function getEntrance(index, isFromLeft) {
        return ENTRANCES[index % ENTRANCES.length].map(([x, y]) => ({
            x: field.width * (isFromLeft ? x : 1 - x),
            y: field.groundY * y
        }));
    }

    function checkWave() {
        // A mystery ship on its own does not keep the wave going
        const isWaveBeaten = formation.groupsLeft === 0 && aliens.every(alien => alien.type === 'ufo');
        if (run.phase === 'fight' && isWaveBeaten) clearWave();

        const isTidy = drops.length === 0 && run.phaseTime > CLEAR_TIME;
        if (run.phase === 'cleared' && (isTidy || run.phaseTime > LONGEST_CLEAR_TIME)) {
            changePhase('choosing');
            events.onChooseUpgrade();
        }

        if (run.phase === 'over' && run.phaseTime > OVER_TIME) {
            changePhase('finished');
            events.onGameOver();
        }
    }

    function clearWave() {
        changePhase('cleared');
        shots.forEach(shot => stage.addBurst(shot.x, shot.y, [shot.picture.glow, '#ffffff'], { count: 4, speed: 60 }));
        shots = [];
        hazards = [];
        run.beamTime = Math.min(run.beamTime, 0.3);

        const isPerfect = !run.wasHit;
        const bonus = Math.round((50 + 25 * run.wave) * (isPerfect ? 2 : 1) * run.scoreBonus);
        run.score += bonus;
        sounds.waveClear();
        events.onWaveClear({ wave: run.wave, boss: getBossRules(run.wave), isPerfect, bonus });
    }

    // ====================================
    // Ship
    // ====================================

    function updatePlayer(step) {
        player.safeTime = Math.max(0, player.safeTime - step);
        player.blinkTime = Math.max(0, player.blinkTime - step);
        rechargeDash(step);

        const before = player.x;
        if (player.dashTime > 0) {
            player.dashTime -= step;
            player.x += player.dashDirection * DASH_DISTANCE / DASH_TIME * step;
            player.speed = player.dashDirection * KEY_SPEED;
            if (Math.floor(player.dashTime / 0.03) !== Math.floor((player.dashTime + step) / 0.03)) {
                stage.addShipGhost(run.ship.id, before, player.y);
            }
        } else if (controls.targetX !== null) {
            const reach = controls.speed * step;
            player.x += clamp(controls.targetX - player.x, -reach, reach);
            player.speed = (player.x - before) / step;
        } else {
            player.speed += (controls.direction * KEY_SPEED - player.speed) * Math.min(1, KEY_GRIP * step);
            player.x += player.speed * step;
        }

        player.x = clamp(player.x, SHIP_MARGIN, field.width - SHIP_MARGIN);
        if (Math.abs(player.speed) > 30) player.facing = Math.sign(player.speed);
        player.tilt += (clamp(player.speed / KEY_SPEED, -1, 1) - player.tilt) * Math.min(1, 12 * step);

        if (run.phase === 'fight' && run.beamTime <= 0) fireGuns(step);
        updateDrones(step);
    }

    function rechargeDash(step) {
        if (player.dashes >= run.maxDashes) return;

        player.dashProgress += step / (DASH_RECHARGE * DASH_FACTOR ** getLevel('dash'));
        if (player.dashProgress >= 1) {
            player.dashes += 1;
            player.dashProgress = 0;
        }
    }

    function dash() {
        const canMove = run.phase === 'fight' || run.phase === 'cleared';
        if (!canMove || player.dashes < 1 || player.dashTime > 0) return false;

        player.dashes -= 1;
        player.dashTime = DASH_TIME;
        player.dashDirection = getDashDirection();
        player.safeTime = Math.max(player.safeTime, DASH_TIME + DASH_EXTRA_SAFETY);
        if (controls.targetX !== null) controls.targetX = clampToField(player.x + player.dashDirection * DASH_DISTANCE);
        sounds.dash();
        events.onStat('dashes');
        return true;
    }

    function getDashDirection() {
        const gap = controls.targetX === null ? 0 : controls.targetX - player.x;
        const wanted = controls.direction || (Math.abs(gap) > 12 ? Math.sign(gap) : player.facing);

        // Dashing into a wall would go nowhere, so bounce the other way
        const room = wanted > 0 ? field.width - player.x : player.x;
        return room < SHIP_MARGIN + 25 ? -wanted : wanted;
    }

    const clampToField = (x) => clamp(x, SHIP_MARGIN, field.width - SHIP_MARGIN);

    function hurtPlayer(cause, isForced = false) {
        const isSafe = player.safeTime > 0 || run.beamTime > 0;
        if (run.phase !== 'fight' || (isSafe && !isForced)) return false;

        player.safeTime = SAFE_TIME;
        player.blinkTime = SAFE_TIME;
        clearShotsNear(player.x, player.y, SHOCKWAVE_RADIUS);
        if (run.shields > 0) {
            run.shields -= 1;
            stage.addRing(player.x, player.y, '#27e8ff', SHOCKWAVE_RADIUS);
            stage.addText('BLOCKED', player.x, player.y - 34, { color: '#27e8ff' });
            stage.shake(5);
            sounds.block();
            return true;
        }

        run.hearts -= 1;
        run.wasHit = true;
        setStreak(Math.floor(run.streak / 2));
        stage.shake(11);
        stage.flash('#ff2e5c', 0.55);
        stage.addRing(player.x, player.y, '#ff2e5c', SHOCKWAVE_RADIUS);
        stage.addBurst(player.x, player.y, ['#ff3355', '#ffffff', '#ffc02e'], { count: 22, speed: 230 });
        freezeTime = 0.08;
        sounds.hurt();
        events.onHurt();
        if (run.hearts <= 0) loseRun(cause);
        return true;
    }

    function clearShotsNear(x, y, radius) {
        shots.filter(shot => getGap(shot, { x, y }) < radius).forEach((shot) => {
            shot.isGone = true;
            stage.addBurst(shot.x, shot.y, [shot.picture.glow], { count: 3, speed: 60 });
        });
    }

    function loseRun(cause) {
        changePhase('over');
        run.defeatedBy = cause;
        slowTime = 1;
        const picture = SPACE_ART.ships[run.ship.id] || SPACE_ART.ships.rocket;
        stage.shatter(picture, player.x, player.y, 1, 70);
        stage.addRing(player.x, player.y, '#ffffff', 170, 0.6);
        stage.shake(16);
        sounds.shipDown();
    }

    // ====================================
    // Guns
    // ====================================

    function fireGuns(step) {
        player.fireTime -= step;
        if (player.fireTime > 0) return;

        player.fireTime += FIRE_INTERVAL * RAPID_FACTOR ** getLevel('rapid');
        player.volley += 1;
        const count = 1 + getLevel('twin');
        for (let i = 0; i < count; i++) {
            const offset = (i - (count - 1) / 2) * BOLT_GAP;
            addBolt(player.x + offset, player.y - 22 + Math.abs(offset) * 0.3, 0);
        }

        // Side cannons fire with every other shot
        if (player.volley % 2 === 0) {
            for (let i = 1; i <= getLevel('side'); i++) {
                addBolt(player.x - 12, player.y - 12, -SIDE_ANGLE * i);
                addBolt(player.x + 12, player.y - 12, SIDE_ANGLE * i);
            }
        }
        sounds.shoot();
    }

    function updateDrones(step) {
        const count = getLevel('drone');
        for (let i = 0; i < count; i++) {
            const side = i === 0 ? 1 : -1;
            const drone = player.drones[i] || (player.drones[i] = { x: player.x, y: player.y, fireTime: 0.3 + i * 0.25 });
            const ease = Math.min(1, 9 * step);
            drone.x += (player.x + side * DRONE_DISTANCE - drone.x) * ease;
            drone.y += (player.y + 2 + Math.sin(clock * 4 + i * 2) * 4 - drone.y) * ease;
            drone.fireTime -= step;
            if (drone.fireTime <= 0 && run.phase === 'fight') {
                drone.fireTime = DRONE_INTERVAL;
                addBolt(drone.x, drone.y - 12, 0);
            }
        }
    }

    function addBolt(x, y, angle) {
        bolts.push({
            x,
            y,
            vx: Math.sin(angle) * BOLT_SPEED,
            vy: -Math.cos(angle) * BOLT_SPEED,
            pierce: getLevel('pierce'),
            hits: [],
            picture: boltPictures[player.volley % boltPictures.length]
        });
    }

    function updateBolts(step) {
        bolts.forEach((bolt) => {
            if (getLevel('homing') > 0) steerBolt(bolt, step);
            bolt.x += bolt.vx * step;
            bolt.y += bolt.vy * step;
            bolt.isGone = bolt.y < -20 || bolt.x < -10 || bolt.x > field.width + 10;

            const target = aliens.find(alien => canBeHit(alien) && !bolt.hits.includes(alien) && isInside(alien, bolt));
            if (target) hitWithBolt(target, bolt);
        });
        bolts = keepAlive(bolts);
    }

    function steerBolt(bolt, step) {
        const targets = aliens.filter(alien => canBeHit(alien) && alien.y < bolt.y - 20 && !bolt.hits.includes(alien));
        if (targets.length === 0) return;

        const nearest = targets.reduce((best, alien) => (getGap(alien, bolt) < getGap(best, bolt) ? alien : best));
        const angle = Math.atan2(bolt.vx, -bolt.vy);
        const wanted = Math.atan2(nearest.x - bolt.x, bolt.y - nearest.y);
        const turn = HOMING_TURN * getLevel('homing') * step;
        const next = angle + clamp(wanted - angle, -turn, turn);
        bolt.vx = Math.sin(next) * BOLT_SPEED;
        bolt.vy = -Math.cos(next) * BOLT_SPEED;
    }

    function hitWithBolt(alien, bolt) {
        bolt.hits.push(alien);
        if (bolt.hits.length > bolt.pierce) bolt.isGone = true;
        stage.addBurst(bolt.x, bolt.y - 4, [bolt.picture.glow, '#ffffff'], { count: 3, speed: 90, life: 0.2 });
        damageAlien(alien, run.twist.damage || 1);

        run.hits += 1;
        if (getLevel('chain') > 0 && run.hits % HITS_PER_ZAP === 0) zapNeighbours(alien);
    }

    function zapNeighbours(alien) {
        aliens.filter(other => other !== alien && canBeHit(other) && getGap(other, alien) < ZAP_REACH)
            .sort((a, b) => getGap(a, alien) - getGap(b, alien))
            .slice(0, 1 + getLevel('chain'))
            .forEach((other) => {
                stage.addZap({ x: alien.x, y: alien.y }, { x: other.x, y: other.y }, '#ffd42e');
                damageAlien(other, 1);
            });
    }

    // ====================================
    // Mega Beam
    // ====================================

    const getBeamWidth = () => BEAM_WIDTH + BEAM_EXTRA_WIDTH * getLevel('beam');
    const getBeamTime = () => BEAM_TIME + BEAM_EXTRA_TIME * getLevel('beam');

    function addCharge(amount) {
        if (run.beamTime > 0 || run.charge >= 1) return;

        run.charge = Math.min(1, run.charge + amount);
        if (run.charge >= 1) {
            sounds.beamReady();
            events.onBeamReady();
        }
    }

    function fireBeam() {
        if (run.phase !== 'fight' || run.charge < 1) return false;

        run.charge = 0;
        run.beamTime = getBeamTime();
        stage.shake(8);
        sounds.beam(run.beamTime);
        events.onStat('beams');
        return true;
    }

    function updateBeam(step) {
        if (run.beamTime <= 0) return;

        run.beamTime -= step;
        const half = getBeamWidth() / 2;
        const damage = (BEAM_DAMAGE + run.wave * 1.5) * step;
        aliens.filter(alien => canBeHit(alien) && alien.y < player.y && Math.abs(alien.x - player.x) < half + alien.width * 0.35)
            .forEach(alien => damageAlien(alien, damage, true));
        shots.filter(shot => Math.abs(shot.x - player.x) < half + 4 && shot.y < player.y).forEach((shot) => {
            shot.isGone = true;
        });
        stage.shake(2.5);
    }

    // ====================================
    // Score & Combo
    // ====================================

    function addScore(points, place) {
        const gained = Math.round(points * run.multiplier * run.scoreBonus);
        run.score += gained;
        if (place && gained >= BIG_SCORE) stage.addText(`+${formatNumber(gained)}`, place.x, place.y, { color: '#ffc02e' });
    }

    function setStreak(streak) {
        const before = run.multiplier;
        run.streak = streak;
        run.multiplier = 1 + COMBO_STEPS.filter(needed => streak >= needed).length;
        if (run.multiplier <= before) return;

        run.bestMultiplier = Math.max(run.bestMultiplier, run.multiplier);
        stage.addText(`\u00d7${run.multiplier}`, player.x, player.y - 40, { color: '#ffc02e', size: 2, life: 0.9 });
        sounds.combo(run.multiplier);
        events.onCombo(run.multiplier);
    }

    function extendCombo() {
        run.comboTime = COMBO_TIME;
        setStreak(run.streak + 1);
    }

    function updateCombo(step) {
        if (run.phase !== 'fight' || run.multiplier === 1) return;

        run.comboTime -= step;
        if (run.comboTime > 0) return;

        // Running out of time costs one step, not the whole combo
        run.comboTime = COMBO_TIME;
        setStreak(COMBO_STEPS[run.multiplier - 3] || 0);
    }

    function rewardCloseCall(shot) {
        run.comboTime = COMBO_TIME;
        addScore(CLOSE_CALL_POINTS);
        addCharge(CHARGE_PER_CLOSE_CALL);
        stage.addText('CLOSE!', player.x + (shot.x > player.x ? 34 : -34), player.y - 14, { color: '#b6ff2e', life: 0.55 });
        sounds.closeCall();
        events.onStat('closeCalls');
    }

    // ====================================
    // Aliens
    // ====================================

    function createAlien(type, details) {
        const { shiny } = GAME_RULES;
        const rules = GAME_RULES.aliens[type];
        const picture = SPACE_ART.aliens[details.isShiny ? `${type}Shiny` : type] || SPACE_ART.aliens[type];
        const health = getHealth(rules.health);
        return {
            type,
            rules,
            picture,
            zoom: 1,
            ...stage.getSize(picture),
            health,
            maxHealth: health,
            points: rules.points * (details.isShiny ? shiny.points : 1),
            crystals: details.isShiny ? shiny.crystals : rules.crystals,
            x: -100,
            y: -100,
            time: 0,
            delay: 0,
            flashTime: 0,
            aimTime: 0,
            offset: Math.random() * 6,
            ...details
        };
    }

    const alienMoves = {
        enter: flyIn,
        hold: holdPlace,
        warn: warnBeforeDive,
        dive: (alien, step) => flyDive(alien, step * field.pace),
        return: flyHome,
        fall: (alien, step) => flyDown(alien, step * field.pace),
        cruise: flyAcross,
        boss: moveBoss,
        dying: explodeBoss
    };

    function updateAlien(alien, step) {
        alien.time += step;
        alien.flashTime = Math.max(0, alien.flashTime - step);
        alienMoves[alien.state](alien, step);
        if (alien.isShiny && Math.random() < step * 7) {
            stage.addBurst(alien.x + between(-18, 18), alien.y + between(-16, 16), ['#ffffff', '#fff4a8'], { count: 1, speed: 12, life: 0.5 });
        }
    }

    function changeState(alien, state) {
        alien.state = state;
        alien.time = 0;
    }

    const canBeHit = (alien) => !alien.isGone && alien.state !== 'dying' && alien.y > -10 && !alien.isArriving;
    const isInside = (alien, { x, y }) => Math.abs(x - alien.x) < alien.width * 0.48 + 3 && Math.abs(y - alien.y) < alien.height * 0.45 + 6;
    const isTouchingShip = (alien) => (
        Math.abs(alien.x - player.x) < alien.width * 0.36 + SHIP_RADIUS && Math.abs(alien.y - player.y) < alien.height * 0.36 + SHIP_RADIUS
    );

    const getColumnGap = () => clamp(field.width / 8.6, 43, 56);
    const getRowGap = () => Math.max(ROW_GAP * field.pace, SMALLEST_ROW_GAP);

    function getSlot(alien) {
        return {
            x: field.width / 2 + formation.x + (alien.column - (COLUMNS - 1) / 2) * getColumnGap(),
            y: formation.y + alien.row * getRowGap()
        };
    }

    function flyIn(alien, step) {
        const progress = (alien.time - alien.delay) / ENTER_TIME;
        if (progress <= 0) return;
        if (alien.aimTime > 0) finishAiming(alien, step);

        if (progress >= 1) changeState(alien, 'hold');
        else Object.assign(alien, getPointOnPath([...alien.path, getSlot(alien)], 1 - (1 - progress) ** 1.35));
    }

    function getPointOnPath(points, progress) {
        // A smooth curve through every point (Catmull-Rom)
        const place = progress * (points.length - 1);
        const i = Math.min(Math.floor(place), points.length - 2);
        const t = place - i;
        const [a, b, c, d] = [points[i - 1] || points[i], points[i], points[i + 1], points[i + 2] || points[i + 1]];
        const blend = (axis) => 0.5 * (
            2 * b[axis] + (c[axis] - a[axis]) * t
            + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t ** 2
            + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3
        );
        return { x: blend('x'), y: blend('y') };
    }

    function holdPlace(alien, step) {
        const slot = getSlot(alien);
        alien.x = slot.x;
        alien.y = slot.y + Math.sin(clock * 3 + alien.offset) * 1.5;
        if (alien.aimTime > 0) finishAiming(alien, step);
    }

    function updateFormation(step) {
        const members = aliens.filter(alien => alien.row !== undefined);
        if (run.phase === 'fight' && formation.groupsLeft > 0 && members.length <= REINFORCE_AT) {
            sendGroup();
            stage.addText('MORE INCOMING!', field.width / 2, field.groundY * 0.5, { color: '#ff86b8', life: 1.3 });
            return;
        }
        if (members.length === 0) return;
        if (!formation.hasArrived) formation.hasArrived = members.every(alien => alien.state !== 'enter');

        // Fewer aliens march faster, like in the arcade original
        const hurry = 1 + HURRY * (1 - members.length / formation.total);
        const slots = members.map(alien => getSlot(alien).x);
        formation.x += formation.direction * MARCH_SPEED * hurry * step;
        if (Math.max(...slots) > field.width - 26) formation.direction = -1;
        if (Math.min(...slots) < 26) formation.direction = 1;
        if (!formation.hasArrived || run.phase !== 'fight') return;

        formation.y += formation.fallSpeed * (1 + (hurry - 1) * 0.5) * step;
        const hasLanded = members.some(alien => alien.state === 'hold' && alien.y > player.y - 24);
        if (hasLanded) handleLanding(members);
    }

    function handleLanding(members) {
        stage.addText('THEY LANDED!', field.width / 2, player.y - 90, { color: '#ff2e88', size: 1, life: 1.4 });
        hurtPlayer('landing', true);
        formation.y = getFormationTop();
        members.forEach((alien) => {
            alien.aimTime = 0;
            changeState(alien, 'return');
        });
    }

    // ====================================
    // Alien Attacks
    // ====================================

    function updateAttacks(step) {
        if (run.phase !== 'fight') return;

        updateUfo(step);
        if (aliens.some(alien => alien.isBoss)) return;

        const { level, twist, wave } = run;
        const attackRate = getAttackRate();
        const holding = aliens.filter(alien => alien.state === 'hold');

        formation.fireTime -= step;
        if (formation.fireTime <= 0) {
            const shooters = aliens.filter(canShoot);
            if (shooters.length > 0) startShooting(pickShooter(shooters));
            formation.fireTime = level.fireInterval / attackRate * between(0.6, 1.4);
        }

        formation.diveTime -= step;
        if (formation.diveTime <= 0) {
            // The last ones left get desperate
            const isLastStand = holding.length <= LAST_STAND;
            const divers = holding.filter(alien => alien.rules.dives || twist.allDive || isLastStand);
            const flying = aliens.filter(alien => alien.state === 'warn' || alien.state === 'dive').length;
            const most = (2 + Math.floor(wave / 5)) * getSwarmRate();
            if (divers.length > 0 && flying < most) startDive(pickFrom(divers));
            formation.diveTime = level.diveInterval / (twist.diveRate || 1) / attackRate * between(0.7, 1.3);
        }
    }

    function canShoot(alien) {
        const isInPlace = alien.state === 'hold' || (alien.state === 'enter' && run.wave > 3 && alien.y > 0);
        return alien.rules.fire && isInPlace && alien.aimTime <= 0 && alien.y < field.groundY * 0.62;
    }

    function pickShooter(shooters) {
        // Most shots come from right above the ship, so nowhere stays safe for long
        if (Math.random() > SHOTS_FROM_ABOVE) return pickFrom(shooters);
        return pickFrom(shooters.sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x)).slice(0, 3));
    }

    // Every wave, aliens attack a little more often and shoot a little faster
    const getSwarmRate = () => (formation.swarmType ? GAME_RULES.swarms.attackRate : 1);
    const getAttackRate = () => Math.min(ATTACK_GROWTH ** (run.wave - 1), MAX_ATTACK_RATE) * getSwarmRate();
    const getShotSpeed = () => (
        run.level.shotSpeed * field.pace * Math.min(1.6, 1 + 0.015 * (run.wave - 1)) * 0.88 ** getLevel('slow')
    );

    function startShooting(alien) {
        if (alien.rules.fire === 'aimed') {
            alien.aimTime = AIM_TIME;
            sounds.aim();
            return;
        }

        const count = 1 + Math.floor(run.wave / 12);
        fireFan('orb', alien.x, alien.y + alien.height / 2, between(-0.1, 0.1), count, 0.3, { from: alien.type });
        sounds.alienShoot();
    }

    function finishAiming(alien, step) {
        alien.aimTime -= step;
        if (alien.aimTime > 0) return;

        const angle = Math.atan2(player.x - alien.x, player.y - alien.y);
        const count = run.level.id === 'hard' ? 3 : 1;
        fireFan('dart', alien.x, alien.y + 8, angle, count, 0.24, { pace: 1.2, from: alien.type });
        sounds.alienShoot();
    }

    function startDive(alien) {
        alien.aimTime = 0;
        changeState(alien, 'warn');
        sounds.warn();
    }

    function warnBeforeDive(alien) {
        if (alien.row !== undefined) Object.assign(alien, getSlot(alien));
        if (alien.time < DIVE_WARNING + alien.delay) return;

        alien.diveSpeed = run.level.diveSpeed * (alien.maxHealth > 4 ? 0.8 : 1);
        alien.vx = clamp((player.x - alien.x) * 0.9, -170, 170);
        changeState(alien, 'dive');
    }

    function flyDive(alien, step) {
        // Weaves towards the ship, then flies straight for long enough to be dodged
        const isHoming = alien.y < player.y - DIVE_LETS_GO;
        const weave = isHoming ? Math.cos(alien.time * WEAVE_RATE + alien.offset) * WEAVE_SPEED : 0;
        if (isHoming) alien.vx = clamp(alien.vx + Math.sign(player.x - alien.x) * DIVE_STEER * step, -190, 190);
        alien.x = clamp(alien.x + (alien.vx + weave) * step, 12, field.width - 12);
        alien.y += alien.diveSpeed * Math.min(1, 0.4 + alien.time) * step;
        if (isTouchingShip(alien) && hurtPlayer(alien.type)) damageAlien(alien, 4);
        if (alien.y < field.groundY + 50) return;

        if (alien.row === undefined) {
            alien.isGone = true;
        } else {
            alien.x = getSlot(alien).x;
            alien.y = -40;
            changeState(alien, 'return');
        }
    }

    function flyHome(alien, step) {
        const slot = getSlot(alien);
        const gap = getGap(slot, alien);
        const reach = RETURN_SPEED * step;
        if (gap <= reach) {
            changeState(alien, 'hold');
            return;
        }
        alien.x += (slot.x - alien.x) / gap * reach;
        alien.y += (slot.y - alien.y) / gap * reach;
    }

    function flyDown(alien, step) {
        if (alien.time < alien.delay) return;

        alien.y += alien.rules.falls * step;
        alien.x = clamp(alien.x + ((alien.vx || 0) + Math.sin(alien.time * 3 + alien.offset) * 34) * step, 18, field.width - 18);
        alien.vx = (alien.vx || 0) * (1 - 2 * step);
        if (isTouchingShip(alien) && hurtPlayer(alien.type)) damageAlien(alien, 4);
        if (alien.y > field.groundY - 6) {
            alien.isGone = true;
            stage.shatter(alien.picture, alien.x, alien.y, 1, 8);
        }
    }

    function updateUfo(step) {
        run.ufoTime -= step;
        if (run.ufoTime > 0) return;

        run.ufoTime = between(...UFO_WAIT) / (run.twist.ufoRate || 1);
        const isFromLeft = Math.random() < 0.5;
        aliens.push(createAlien('ufo', {
            state: 'cruise',
            x: isFromLeft ? -40 : field.width + 40,
            y: field.formationY - 6,
            vx: isFromLeft ? UFO_SPEED : -UFO_SPEED
        }));
        sounds.ufo();
    }

    function flyAcross(alien, step) {
        // Leaves in a hurry once the wave is over
        alien.x += alien.vx * (run.phase === 'fight' ? 1 : 4) * step;
        alien.y += Math.sin(clock * 5) * 14 * step;
        if (alien.x < -60 || alien.x > field.width + 60) alien.isGone = true;
    }

    // ====================================
    // Bosses
    // ====================================

    function spawnBoss(rules) {
        const picture = SPACE_ART.aliens[rules.id];
        const health = getBossHealth(rules);
        const size = stage.getSize(picture, BOSS_ZOOM);
        formation.total = 0;
        aliens = [{
            type: rules.id,
            rules,
            picture,
            zoom: BOSS_ZOOM,
            ...size,
            isBoss: true,
            isArriving: true,
            health,
            maxHealth: health,
            points: rules.points,
            crystals: BOSS_CRYSTALS,
            x: field.width / 2,
            y: -size.height,
            state: 'boss',
            time: 0,
            flashTime: 0,
            aimTime: 0,
            offset: 0
        }];
    }

    function moveBoss(boss, step) {
        bossMoves.update(boss, step);
        if (isTouchingShip(boss)) hurtPlayer(boss.type);
    }

    function callMinion(boss, index, count) {
        const { minion } = boss.rules;
        const isPopup = minion === 'popup';
        aliens.push(createAlien(minion, isPopup ? {
            state: 'fall',
            x: field.width * (index + 0.5) / count,
            y: -20,
            line: pickFrom(POPUP_LINES)
        } : {
            state: 'warn',
            x: clamp(boss.x + (index - (count - 1) / 2) * 44, 24, field.width - 24),
            y: boss.y + boss.height * 0.55
        }));
        run.met.add(minion);
    }

    function countMinions() {
        return aliens.filter(alien => !alien.isBoss && alien.type !== 'ufo').length;
    }

    function addHazard(hazard) {
        hazards.push({ time: 0, ...hazard });
    }

    function updateHazards(step) {
        hazards.forEach((hazard) => {
            const wasActive = hazard.time > hazard.warnTime;
            hazard.time += step;
            hazard.isActive = hazard.time > hazard.warnTime;
            hazard.isGone = hazard.time > hazard.warnTime + hazard.activeTime;
            if (!hazard.isActive) return;

            if (!wasActive) {
                stage.shake(6);
                sounds.column();
            }
            if (Math.abs(player.x - hazard.x) < hazard.width / 2 + SHIP_RADIUS * 0.6) hurtPlayer(hazard.from);
        });
        hazards = keepAlive(hazards);
    }

    function defeatBoss(boss) {
        changeState(boss, 'dying');
        shots.forEach(shot => stage.addBurst(shot.x, shot.y, ['#27e8ff', '#ffffff'], { count: 4, speed: 80 }));
        shots = [];
        hazards = [];
        aliens.filter(alien => !alien.isBoss && alien.type !== 'ufo').forEach((alien) => {
            alien.isGone = true;
            stage.shatter(alien.picture, alien.x, alien.y);
        });
        player.safeTime = BOSS_DEATH_TIME + 0.5;
        slowTime = 0.7;
        sounds.bossDown();
        events.onKill(boss.type, false);
    }

    function explodeBoss(boss, step) {
        boss.x += Math.sin(clock * 60) * 60 * step;
        if (Math.floor(boss.time / 0.13) !== Math.floor((boss.time - step) / 0.13)) {
            const x = boss.x + between(-0.4, 0.4) * boss.width;
            const y = boss.y + between(-0.4, 0.4) * boss.height;
            stage.addBurst(x, y, ['#ffffff', '#ffc02e', boss.picture.glow], { count: 12, speed: 210, size: 5 });
            stage.addRing(x, y, '#ffc02e', 46);
            stage.shake(7);
            sounds.boom();
        }
        if (boss.time < BOSS_DEATH_TIME) return;

        boss.isGone = true;
        stage.shatter(boss.picture, boss.x, boss.y, boss.zoom, 120);
        stage.addRing(boss.x, boss.y, '#ffffff', 260, 0.7);
        stage.flash(boss.picture.glow, 0.6);
        stage.shake(18);
        sounds.bigBoom();
        addScore(boss.points, boss);
        dropCrystals(boss.x, boss.y, boss.crystals);
        addDrop('heart', boss.x, boss.y);
    }

    // ====================================
    // Hits
    // ====================================

    function damageAlien(alien, amount, isBeam = false) {
        if (alien.isGone || alien.state === 'dying') return;

        const wasStrong = alien.health > alien.maxHealth / 2;
        alien.health -= amount;
        if (alien.isBoss) countBossDamage(alien, amount);
        else alien.flashTime = 0.06;

        if (alien.health <= 0) {
            if (alien.isBoss) defeatBoss(alien);
            else killAlien(alien);
            return;
        }

        if (!isBeam) sounds.hit();
        if (alien.type === 'momo' && wasStrong && alien.health <= alien.maxHealth / 2) breakArmour(alien);
    }

    function countBossDamage(boss, amount) {
        // Bosses are big, so they get a gentle flash a few times a second at most
        if (boss.flashTime <= 0) boss.flashTime = 0.35;
        run.comboTime = Math.max(run.comboTime, COMBO_TIME / 2);
        run.bossDamage += amount;
        while (run.bossDamage >= BOSS_DAMAGE_PER_KILL) {
            run.bossDamage -= BOSS_DAMAGE_PER_KILL;
            extendCombo();
            addCharge(CHARGE_PER_KILL);
        }
    }

    function breakArmour(alien) {
        if (!alien.isShiny) alien.picture = SPACE_ART.aliens.momoBare;
        stage.addBurst(alien.x, alien.y - 6, ['#e4ecff', '#9aa9d4', '#55639a'], { count: 14, speed: 170, size: 4 });
        sounds.armour();
    }

    function killAlien(alien) {
        alien.isGone = true;
        extendCombo();
        addCharge(CHARGE_PER_KILL);
        addScore(alien.points, alien);
        stage.shatter(alien.picture, alien.x, alien.y, alien.zoom, alien.maxHealth > 4 ? 36 : 20);
        sounds.pop(run.streak);
        dropCrystals(alien.x, alien.y, alien.crystals);

        if (alien.rules.splitsInto) splitAlien(alien);
        if (alien.type === 'ufo') rewardUfo(alien);
        if (alien.line) stage.addText('BLOCKED', alien.x, alien.y, { color: '#b6ff2e' });
        if (alien.isShiny) {
            stage.addText('SHINY!', alien.x, alien.y - 22, { color: '#a5f3ff', size: 2, life: 1.3 });
            stage.addRing(alien.x, alien.y, '#a5f3ff', 90, 0.5);
            sounds.shiny();
        }
        run.kills += 1;
        if (getLevel('blast') > 0 && run.kills % KILLS_PER_BLAST === 0) blasts.push({ x: alien.x, y: alien.y, delay: 0.07 });
        events.onKill(alien.type, Boolean(alien.isShiny));
    }

    function splitAlien(alien) {
        [-1, 1].forEach((side) => {
            aliens.push(createAlien(alien.rules.splitsInto, {
                state: 'fall',
                x: alien.x + side * 10,
                y: alien.y,
                vx: side * 120
            }));
        });
    }

    function rewardUfo(ufo) {
        const needsHeart = run.hearts <= run.maxHearts / 2;
        addDrop(needsHeart ? 'heart' : 'battery', ufo.x, ufo.y);
        stage.addRing(ufo.x, ufo.y, '#ff3355', 80);
        stage.shake(5);
        sounds.boom();
    }

    function updateBlasts(step) {
        // Each blast waits a moment, so explosions ripple through a formation
        blasts.forEach((blast) => {
            blast.delay -= step;
            if (blast.delay > 0) return;

            blast.isGone = true;
            const radius = BLAST_RADIUS + BLAST_EXTRA_RADIUS * getLevel('blast');
            stage.addRing(blast.x, blast.y, '#ff8a2b', radius, 0.25);
            aliens.filter(alien => canBeHit(alien) && getGap(alien, blast) < radius)
                .forEach(alien => damageAlien(alien, 1));
        });
        blasts = keepAlive(blasts);
    }

    // ====================================
    // Alien Shots
    // ====================================

    function fireShot(kind, x, y, angle, { pace = 1, gravity = 0, lag = null, from }) {
        // An angle of 0 points straight down
        if (shots.length >= MAX_SHOTS) return;

        const speed = getShotSpeed() * pace;
        shots.push({
            picture: SPACE_ART.shots[kind],
            x,
            y,
            vx: Math.sin(angle) * speed,
            vy: Math.cos(angle) * speed,
            time: 0,
            closest: Infinity,
            gravity,
            lag,
            from
        });
    }

    function fireFan(kind, x, y, angle, count, gap, options) {
        // On a short screen the shots spread out more, so there is always room to slip between them
        const spread = gap / field.pace;
        for (let i = 0; i < count; i++) {
            fireShot(kind, x, y, angle + (i - (count - 1) / 2) * spread, options);
        }
    }

    function getShotPace({ lag, time }) {
        // Lord Lag's shots stop halfway and then catch up
        if (!lag || time < lag.at) return 1;
        return time < lag.at + lag.hold ? 0 : lag.boost;
    }

    function updateShots(step) {
        shots.forEach((shot) => {
            const pace = getShotPace(shot);
            shot.time += step;
            shot.vy += shot.gravity * step;
            shot.x += shot.vx * pace * step;
            shot.y += shot.vy * pace * step;

            const gap = getGap(shot, player);
            shot.closest = Math.min(shot.closest, gap);
            if (gap < SHIP_RADIUS + SHOT_RADIUS && hurtPlayer(shot.from)) shot.isGone = true;
            if (!shot.isGone && shot.y > player.y + 6 && !shot.hasPassed) handlePassing(shot);

            const isOutside = shot.x < -12 || shot.x > field.width + 12 || shot.y < -260;
            if (isOutside) shot.isGone = true;
            if (shot.y > field.groundY) {
                shot.isGone = true;
                stage.addBurst(shot.x, field.groundY, [shot.picture.glow], { count: 3, speed: 70, life: 0.25 });
            }
        });
        shots = keepAlive(shots);
    }

    function handlePassing(shot) {
        shot.hasPassed = true;
        const canCount = run.phase === 'fight' && player.blinkTime <= 0 && run.beamTime <= 0;
        if (canCount && shot.closest < CLOSE_CALL_DISTANCE) rewardCloseCall(shot);
    }

    // ====================================
    // Pick-ups
    // ====================================

    function dropCrystals(x, y, amount) {
        const total = amount * (run.twist.crystals || 1);
        const count = Math.floor(total) + (Math.random() < total % 1 ? 1 : 0);
        for (let i = 0; i < count; i++) addDrop('crystal', x, y, count);
    }

    function addDrop(kind, x, y, spread = 1) {
        drops.push({
            kind,
            picture: SPACE_ART.icons[kind],
            x: clampToField(x),
            y,
            vx: between(-1, 1) * Math.min(40 + spread * 12, 190),
            vy: -between(20, 60 + spread * 8),
            time: 0,
            offset: Math.random() * 6
        });
    }

    function updateDrops(step) {
        const reach = MAGNET_DISTANCE + MAGNET_EXTRA * getLevel('magnet');
        const isPulling = run.phase === 'cleared' || run.phase === 'choosing';
        const floor = field.groundY - 9;

        drops.forEach((drop) => {
            drop.time += step;
            const gap = getGap(drop, player);
            if (run.phase !== 'over' && drop.time > 0.25 && (gap < reach || isPulling)) {
                const move = Math.min(PICKUP_SPEED * (isPulling ? 1.7 : 1) * step, gap);
                drop.x += (player.x - drop.x) / (gap || 1) * move;
                drop.y += (player.y - drop.y) / (gap || 1) * move;
            } else {
                drop.vy = Math.min(drop.vy + 260 * step, 150);
                drop.y = Math.min(drop.y + drop.vy * step, floor);
                drop.x = clampToField(drop.x + drop.vx * step);
                drop.vx *= 1 - 1.5 * step;
            }

            if (run.phase !== 'over' && gap < 20) collect(drop);
            if (drop.time > PICKUP_LIFE) drop.isGone = true;
        });
        drops = keepAlive(drops);
    }

    function collect(drop) {
        drop.isGone = true;
        if (drop.kind === 'crystal') {
            run.crystals += 1;
            run.score += Math.round(CRYSTAL_POINTS * run.scoreBonus);
            addCharge(CHARGE_PER_CRYSTAL);
            sounds.crystal();
            events.onStat('crystals');
        } else if (drop.kind === 'heart') {
            const isHurt = run.hearts < run.maxHearts;
            if (isHurt) run.hearts += 1;
            stage.addText(isHurt ? '+1 HEART' : 'FULL', player.x, player.y - 34, { color: '#ff6b81' });
            sounds.powerUp();
        } else {
            addCharge(CHARGE_PER_BATTERY);
            stage.addText('+50% BEAM', player.x, player.y - 34, { color: '#ffd42e' });
            sounds.powerUp();
        }
    }

    // ====================================
    // Time
    // ====================================

    function update(elapsed) {
        stage.updateEffects(elapsed);
        warpTime = Math.max(0, warpTime - elapsed);
        const isStill = run.phase === 'idle' || run.phase === 'choosing' || run.phase === 'finished';
        if (isStill) return;

        if (freezeTime > 0) {
            freezeTime -= elapsed;
            return;
        }

        const pace = (slowTime > 0 ? 0.35 : 1) * (run.twist.speed || 1);
        slowTime = Math.max(0, slowTime - elapsed);

        // Small steps keep fast shots from skipping past aliens on slow screens
        let remaining = elapsed * pace;
        while (remaining > 0.0001) {
            const step = Math.min(remaining, LONGEST_STEP);
            advance(step);
            remaining -= step;
        }
    }

    function advance(step) {
        clock += step;
        run.phaseTime += step;
        if (run.phase !== 'over') {
            updatePlayer(step);
            updateBeam(step);
        }
        updateBolts(step);
        updateFormation(step);
        aliens.forEach(alien => updateAlien(alien, step));
        updateAttacks(step);
        updateShots(step);
        updateHazards(step);
        updateBlasts(step);
        updateDrops(step);
        updateCombo(step);
        aliens = keepAlive(aliens);
        checkWave();
    }

    function resize(before) {
        // Turning the phone changes the field, so move everything to match
        if (run.phase === 'idle') return;

        const scaleX = field.width / before.width;
        const scaleY = field.playerY / before.playerY;
        [player, ...player.drones, ...aliens, ...bolts, ...shots, ...drops, ...hazards].forEach((thing) => {
            thing.x *= scaleX;
            if (thing.y !== undefined) thing.y *= scaleY;
        });
        aliens.filter(alien => alien.path).forEach(alien => alien.path.forEach((point) => {
            point.x *= scaleX;
            point.y *= scaleY;
        }));
        formation.x *= scaleX;
        formation.y = Math.max(getFormationTop(), formation.y * scaleY);
        player.y = field.playerY;
        controls.targetX = null;
    }

    // ====================================
    // Drawing
    // ====================================

    const isBlinkOn = (rate) => Math.floor(clock * rate) % 2 === 0;

    function draw(elapsed) {
        stage.drawBackdrop(elapsed, Math.sin(Math.PI * warpTime / WARP_TIME));
        stage.drawGround();
        if (run.phase === 'idle') return;

        hazards.forEach(hazard => stage.drawDangerColumn(hazard.x, hazard.width, hazard.time / hazard.warnTime, hazard.isActive));
        aliens.filter(alien => alien.isBoss).forEach(drawBossWarning);
        drawBeam();
        drops.forEach(drawDrop);
        stage.drawGhosts();
        aliens.forEach(drawAlien);
        bolts.forEach(bolt => stage.drawPicture(bolt.picture, bolt.x, bolt.y, { angle: Math.atan2(bolt.vx, -bolt.vy) }));
        if (run.phase !== 'over' && run.phase !== 'finished') drawPlayer();
        shots.forEach(shot => stage.drawPicture(shot.picture, shot.x, shot.y));
        stage.drawEffects();
        stage.drawSides();
        stage.drawFlash();
    }

    function drawBossWarning(boss) {
        const warning = bossMoves.getSlamWarning(boss);
        if (warning) stage.drawDangerColumn(warning.x, warning.width, warning.strength, false);
    }

    function drawBeam() {
        if (run.beamTime <= 0) return;

        const total = getBeamTime();
        const strength = Math.min(1, (total - run.beamTime) * 8, run.beamTime * 6);
        stage.drawBeam(player.x, player.y - 18, getBeamWidth(), boltPictures[Math.floor(clock * 14) % boltPictures.length].glow, strength);
    }

    function drawDrop(drop) {
        const isLeaving = drop.time > PICKUP_LIFE - 2;
        if (isLeaving && isBlinkOn(6)) return;

        stage.drawPicture(drop.picture, drop.x, drop.y + Math.sin(clock * 5 + drop.offset) * 1.5);
    }

    function drawAlien(alien) {
        if (alien.y < -90) return;

        const isWarning = alien.state === 'warn';
        const x = alien.x + (isWarning ? between(-2, 2) : 0);
        const options = {
            frame: Math.floor(clock / MARCH_STEP_TIME) % 2,
            zoom: alien.zoom,
            look: { x: clamp(Math.round((player.x - alien.x) / 80), -1, 1), y: 0 },
            angle: alien.state === 'dive' ? -alien.vx / 600 : 0
        };
        stage.drawPicture(alien.picture, x, alien.y, { ...options, isWhite: !alien.isBoss && alien.flashTime > 0 });

        if (alien.isBoss) {
            drawBossDetails(alien, options);
        } else if (alien.maxHealth > 3 && alien.health < alien.maxHealth) {
            stage.drawBar(alien.x, alien.y - alien.height / 2 - 7, 28, alien.health / alien.maxHealth, '#b6ff2e');
        }
        if (alien.aimTime > 0) stage.drawCharge(alien.x, alien.y + 6, 1 - alien.aimTime / AIM_TIME, '#ff8a1f');
        if (alien.line) stage.drawText(alien.line, alien.x, alien.y - alien.height / 2 - 5, { color: '#27e8ff' });
    }

    function drawBossDetails(boss, options) {
        if (boss.flashTime > 0.25) stage.drawPicture(boss.picture, boss.x, boss.y, { ...options, isWhite: true, alpha: 0.3 });
        if (boss.picture.loadingBar) stage.drawLoadingBar(boss.picture, boss.x, boss.y, boss.zoom, bossMoves.getProgress(boss));
    }

    function drawPlayer() {
        const color = boltPictures[player.volley % boltPictures.length].glow;
        stage.drawFlame(player.x, player.y + 16, color, 1 + Math.abs(player.tilt) + Math.sin(Math.PI * warpTime / WARP_TIME) * 3);
        stage.drawShip(run.ship.id, player.x, player.y, {
            alpha: player.blinkTime > 0 && isBlinkOn(9) ? 0.35 : 1,
            stretch: 1 - Math.abs(player.tilt) * 0.16
        });
        player.drones.forEach(drone => stage.drawPicture(SPACE_ART.upgradeIcons.drone, drone.x, drone.y));
        if (run.shields > 0) stage.drawShieldRing(player.x, player.y, Math.sin(clock * 4));
    }

    return {
        controls,
        player,
        run,
        start,
        stop,
        startNextWave: () => startWave(run.wave + 1),
        offerUpgrades,
        addUpgrade,
        dash,
        fireBeam,
        clampToField,
        getBoss: () => aliens.find(alien => alien.isBoss && alien.state !== 'dying'),
        getComboShare: () => run.comboTime / COMBO_TIME,
        getDashShare: () => (player.dashes > 0 ? 1 : player.dashProgress),
        update,
        draw,
        resize
    };
};
