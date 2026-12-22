// How the bosses move and attack. Their names, health and order of attacks are in rules.js.
// Every attack is a function that runs each step and returns true once it is over.
const createBossMoves = ({ stage, sounds, player, run, fireShot, fireFan, addHazard, callMinion, countMinions }) => {
    const { field } = stage;

    const ARRIVE_TIME = 1.8;
    const HOVER_SPEED = 2.4;
    const SLAM_AIM_TIME = 0.95;
    const SLAM_LOCK_TIME = 0.4;
    const SLAM_REST_TIME = 0.4;
    const COLUMN_WIDTH = 48;
    const COLUMN_WARN_TIME = 0.95;
    const COLUMN_ACTIVE_TIME = 0.4;
    const MAX_MINIONS = 5;

    const attacks = { fan, slam, summon, sweep, wall, blink, columns, freeze };

    const getHomeY = (boss) => field.formationY + boss.height / 2 + 12;
    const getLevelIndex = () => GAME_RULES.difficulties.indexOf(run.level);
    const getSlamTime = () => SLAM_AIM_TIME + SLAM_LOCK_TIME * run.level.bossWarning / field.pace;
    const getColumnWarnTime = () => COLUMN_WARN_TIME * run.level.bossWarning;

    // ====================================
    // Turns
    // ====================================

    function update(boss, step) {
        if (boss.isArriving) {
            arrive(boss);
            return;
        }
        if (!boss.isEnraged && boss.health < boss.maxHealth / 2) enrage(boss);

        if (boss.attack) {
            boss.attackTime += step;
            if (attacks[boss.attack](boss, step)) rest(boss);
        } else {
            boss.restTime -= step;
            hover(boss, step);
            if (boss.restTime <= 0) startAttack(boss);
        }
    }

    function arrive(boss) {
        const progress = Math.min(boss.time / ARRIVE_TIME, 1);
        const homeY = getHomeY(boss);
        boss.y = homeY - (homeY + boss.height) * (1 - progress) ** 3;
        if (progress < 1) return;

        boss.isArriving = false;
        boss.attackIndex = 0;
        rest(boss);
    }

    function rest(boss) {
        boss.attack = null;
        boss.fullRestTime = run.level.bossRest * (boss.isEnraged ? 0.65 : 1);
        boss.restTime = boss.fullRestTime;
    }

    function startAttack(boss) {
        const { attacks: order } = boss.rules;
        boss.attack = order[boss.attackIndex % order.length];
        boss.attackIndex += 1;
        boss.attackTime = 0;
        boss.turns = 0;
        boss.plan = {};
    }

    function enrage(boss) {
        boss.isEnraged = true;
        stage.shake(9);
        stage.addRing(boss.x, boss.y, '#ff2e5c', 150, 0.5);
        stage.addText('ENRAGED!', boss.x, boss.y + boss.height / 2 + 24, { color: '#ff2e5c', size: 2, life: 1.3 });
        sounds.enrage();
    }

    function hover(boss, step) {
        const range = field.width / 2 - boss.width / 2 - 8;
        const ease = Math.min(1, HOVER_SPEED * step);
        boss.x += (field.width / 2 + Math.sin(boss.time * 0.7) * range - boss.x) * ease;
        boss.y += (getHomeY(boss) + Math.sin(boss.time * 1.9) * 6 - boss.y) * ease;
    }

    function isTurnDue(boss, firstAt, gap) {
        // Counts how often an attack has fired, however long each step takes
        if (boss.attackTime < firstAt + boss.turns * gap) return false;
        boss.turns += 1;
        return true;
    }

    const getAim = (boss) => clamp(Math.atan2(player.x - boss.x, player.y - boss.y), -0.7, 0.7);

    // ====================================
    // Shots
    // ====================================

    function fan(boss, step) {
        const volleys = boss.isEnraged ? 4 : 3;
        hover(boss, step);
        if (isTurnDue(boss, 0.45, 0.6)) {
            // One more shot every second time, so that the gaps move
            const count = 4 + getLevelIndex() + (boss.isEnraged ? 2 : 0) + (boss.turns % 2 === 0 ? 1 : 0);
            fireFan('orb', boss.x, boss.y + boss.height * 0.32, getAim(boss), count, 0.27, { from: boss.type });
            sounds.bossShoot();
        }
        return boss.turns >= volleys;
    }

    function sweep(boss, step) {
        // A stream of shots that swings from side to side
        hover(boss, step);
        if (isTurnDue(boss, 0.5, 0.17 - 0.02 * getLevelIndex())) {
            const angle = Math.sin((boss.attackTime - 0.5) * 2.4) * 1.05;
            fireShot('orb', boss.x, boss.y + boss.height * 0.32, angle, { pace: 0.92, from: boss.type });
            if (boss.isEnraged) fireShot('orb', boss.x, boss.y + boss.height * 0.32, -angle, { pace: 0.92, from: boss.type });
            if (boss.turns % 2 === 0) sounds.alienShoot();
        }
        return boss.attackTime > 3.3;
    }

    function wall(boss, step) {
        // Rows of shots with one gap to fly through
        const walls = boss.isEnraged ? 4 : 3;
        const { plan } = boss;
        hover(boss, step);
        if (isTurnDue(boss, 0.5, 1.45)) {
            const halfGap = boss.isEnraged ? 46 : 54;
            const move = between(60, 160) * (Math.random() < 0.5 ? -1 : 1);
            const from = plan.gapX === undefined ? player.x : plan.gapX;
            const isRoom = from + move > halfGap && from + move < field.width - halfGap;
            plan.gapX = clamp(from + (isRoom ? move : -move), halfGap, field.width - halfGap);
            for (let x = 9; x < field.width; x += 25) {
                if (Math.abs(x - plan.gapX) > halfGap) fireShot('orb', x, boss.y, 0, { pace: 0.95, from: boss.type });
            }
            sounds.bossShoot();
        }
        return boss.turns >= walls && boss.attackTime > 0.5 + walls * 1.45;
    }

    function freeze(boss, step) {
        // Shots that stop in mid-air, then make up for lost time
        const rounds = boss.isEnraged ? 3 : 2;
        hover(boss, step);
        if (isTurnDue(boss, 0.5, 1.8)) {
            const count = 9 + getLevelIndex() * 2;
            const shift = boss.turns % 2 === 0 ? 0.5 : 0;
            for (let i = 0; i < count; i++) {
                const angle = -1.25 + 2.5 * (i + shift) / (count - 1);
                fireShot('chill', boss.x, boss.y, angle, { pace: 1.05, lag: { at: 0.85, hold: 0.75, boost: 1.6 }, from: boss.type });
            }
            stage.addText('BUFFERING...', field.width / 2, field.groundY * 0.62, { color: '#8dffe4', life: 1.5 });
            sounds.glitch();
        }
        return boss.turns >= rounds && boss.attackTime > 0.5 + rounds * 1.8;
    }

    // ====================================
    // Moves
    // ====================================

    function slam(boss, step) {
        const { plan } = boss;
        const floor = field.groundY - boss.height / 2 + 6;
        const half = boss.width / 2;

        if (boss.attackTime < getSlamTime()) {
            const isAiming = boss.attackTime < SLAM_AIM_TIME;
            if (isAiming) boss.x = clamp(boss.x + clamp(player.x - boss.x, -240 * step, 240 * step), half, field.width - half);
            else boss.x += Math.sin(boss.time * 70) * 90 * step;
            boss.y += (getHomeY(boss) - 12 - boss.y) * Math.min(1, 6 * step);
        } else if (!plan.landedAt) {
            plan.speed = (plan.speed || 150) + 2600 * step;
            boss.y = Math.min(boss.y + plan.speed * step, floor);
            if (boss.y >= floor) landSlam(boss);
        } else if (boss.attackTime - plan.landedAt > SLAM_REST_TIME) {
            boss.y -= 340 * step;
            return boss.y <= getHomeY(boss);
        }
        return false;
    }

    function landSlam(boss) {
        boss.plan.landedAt = boss.attackTime;
        stage.shake(16);
        stage.addRing(boss.x, field.groundY, boss.picture.glow, 170, 0.45);
        stage.addBurst(boss.x, field.groundY - 4, [boss.picture.glow, '#ffffff'], { count: 26, speed: 260, size: 5 });
        sounds.bigBoom();

        // Blobs of jelly fly up and rain back down
        const blobs = 2 + getLevelIndex() + (boss.isEnraged ? 1 : 0);
        for (let i = 0; i < blobs; i++) {
            [-1, 1].forEach((side) => {
                const angle = Math.PI - side * (0.22 + i * 0.2);
                fireShot('orb', boss.x + side * 20, boss.y - boss.height / 2, angle, { pace: 1.7, gravity: 330, from: boss.type });
            });
        }
    }

    function getSlamWarning(boss) {
        if (boss.attack !== 'slam' || boss.attackTime > getSlamTime()) return null;
        return { x: boss.x, width: boss.width * 0.86, strength: boss.attackTime < SLAM_AIM_TIME ? 0.5 : 2.2 };
    }

    function summon(boss, step) {
        const count = 3 + (run.wave > 12 ? 1 : 0) + (boss.isEnraged ? 1 : 0);
        hover(boss, step);
        if (boss.turns === 0 && countMinions() >= MAX_MINIONS) return true;
        if (isTurnDue(boss, 0.4, 0.3)) {
            callMinion(boss, boss.turns - 1, count);
            sounds.warn();
        }
        return boss.turns >= count;
    }

    function blink(boss) {
        // Disappears, turns up somewhere else and takes aim
        const jumps = boss.isEnraged ? 4 : 3;
        const { plan } = boss;
        if (isTurnDue(boss, 0.2, 1) && boss.turns <= jumps) {
            const half = boss.width / 2 + 6;
            stage.addGhost(boss.picture, boss.x, boss.y, boss.zoom);
            stage.addBurst(boss.x, boss.y, [boss.picture.glow, '#ffffff'], { count: 14, speed: 120, size: 6, life: 0.35 });
            const wanted = between(half, field.width - half);
            const isSame = Math.abs(wanted - boss.x) < 80;
            boss.x = isSame ? field.width - boss.x : wanted;
            boss.y = getHomeY(boss) + between(-4, 40);
            plan.shootAt = boss.attackTime + 0.42;
            sounds.glitch();
        }
        if (plan.shootAt && boss.attackTime >= plan.shootAt) {
            plan.shootAt = null;
            const count = 3 + (boss.isEnraged ? 2 : 0);
            fireFan('dart', boss.x, boss.y + 20, getAim(boss), count, 0.2, { pace: 1.1, from: boss.type });
            sounds.bossShoot();
        }
        return boss.turns >= jumps && !plan.shootAt;
    }

    function columns(boss, step) {
        const rounds = boss.isEnraged ? 3 : 2;
        const gap = getColumnWarnTime() + COLUMN_ACTIVE_TIME + 0.3;
        hover(boss, step);
        if (isTurnDue(boss, 0.3, gap)) {
            // One always lands on the ship, so standing still is never the answer
            const count = Math.floor(field.width / 130) + (boss.isEnraged ? 1 : 0);
            const spots = [player.x];
            for (let tries = 0; tries < 40 && spots.length < count; tries++) {
                const x = between(COLUMN_WIDTH / 2, field.width - COLUMN_WIDTH / 2);
                if (spots.every(spot => Math.abs(spot - x) > COLUMN_WIDTH + 36)) spots.push(x);
            }
            spots.forEach(x => addHazard({
                x,
                width: COLUMN_WIDTH,
                warnTime: getColumnWarnTime(),
                activeTime: COLUMN_ACTIVE_TIME,
                from: boss.type
            }));
            sounds.aim();
        }
        return boss.turns >= rounds && boss.attackTime > 0.3 + rounds * gap;
    }

    function getProgress(boss) {
        // How full Lord Lag's loading bar is
        if (boss.isArriving) return boss.time / ARRIVE_TIME;
        return boss.attack ? 1 : 1 - boss.restTime / boss.fullRestTime;
    }

    return { update, getSlamWarning, getProgress };
};
