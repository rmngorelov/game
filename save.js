// Remembers progress on this device. Nothing here is ever sent anywhere.
const createSaveFile = () => {
    const SAVE_KEY = 'spaceInvadersSave';
    const MAX_SCORES = 5;
    const NO_NAME = '---';

    // Written by earlier versions of the game
    const OLD_KEYS = {
        topScores: 'spaceInvadersTopScores',
        highScore: 'spaceInvadersHighScore',
        muted: 'spaceInvadersMuted',
        ship: 'spaceInvadersShip',
        level: 'spaceInvadersLevel'
    };

    const { ships, lasers, difficulties, missions, MISSIONS_OPEN, ranks, MISSIONS_PER_RANK } = GAME_RULES;
    const freeIds = (items) => items.filter(item => item.price === 0).map(item => item.id);
    const hasId = (items, id) => items.some(item => item.id === id);

    const data = {
        level: difficulties[0].id,
        ship: ships[0].id,
        laser: lasers[0].id,
        ownedShips: freeIds(ships),
        ownedLasers: freeIds(lasers),
        crystals: 0,
        scores: [],
        initials: 'AAA',
        kills: {},
        missions: {},
        daily: { date: '', best: 0, wave: 0 },
        isMuted: false,
        isMusicOn: true,
        knowsControls: false
    };

    load();

    // ====================================
    // Storage
    // ====================================

    function readItem(key) {
        try {
            return localStorage.getItem(key);
        } catch (error) {
            return null;
        }
    }

    function readJson(key) {
        try {
            return JSON.parse(readItem(key));
        } catch (error) {
            console.log(`Could not read ${key}, starting fresh:`, error);
            return null;
        }
    }

    function store() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        } catch (error) {
            console.log('Unable to save progress:', error);
        }
    }

    function load() {
        const stored = readJson(SAVE_KEY);
        if (stored && typeof stored === 'object') {
            Object.keys(data).forEach((key) => {
                const isSameKind = typeof stored[key] === typeof data[key] && Array.isArray(stored[key]) === Array.isArray(data[key]);
                if (isSameKind && stored[key] !== null) data[key] = stored[key];
            });
        } else {
            bringOverOldProgress();
        }

        repairData();
    }

    function bringOverOldProgress() {
        const oldScores = readJson(OLD_KEYS.topScores);
        const highScore = Number(readItem(OLD_KEYS.highScore));
        const scores = Array.isArray(oldScores) && oldScores.length > 0 ? oldScores : [highScore];
        data.scores = scores.map(score => ({ name: NO_NAME, score, wave: 0 }));
        data.isMuted = readItem(OLD_KEYS.muted) === '1';
        data.level = readItem(OLD_KEYS.level) || data.level;

        // Every ship used to be free, so nobody loses the one they were flying
        const oldShip = readItem(OLD_KEYS.ship);
        if (hasId(ships, oldShip)) {
            data.ship = oldShip;
            data.ownedShips = [...new Set([...data.ownedShips, oldShip])];
        }
    }

    function repairData() {
        // Storage can be edited or half written, so never trust it to be in good shape
        const isCount = (value) => Number.isFinite(value) && value >= 0;
        const keepCounts = (counts) => Object.fromEntries(Object.entries(counts).filter(entry => isCount(entry[1])));

        data.crystals = isCount(data.crystals) ? Math.floor(data.crystals) : 0;
        data.kills = keepCounts(data.kills);
        data.missions = keepCounts(data.missions);
        data.scores = data.scores
            .filter(entry => entry && isCount(entry.score) && entry.score > 0)
            .map(entry => ({ name: cleanInitials(entry.name) || NO_NAME, score: entry.score, wave: isCount(entry.wave) ? entry.wave : 0 }))
            .sort((a, b) => b.score - a.score)
            .slice(0, MAX_SCORES);
        data.initials = cleanInitials(data.initials) || 'AAA';
        data.ownedShips = [...new Set([...freeIds(ships), ...data.ownedShips.filter(id => hasId(ships, id))])];
        data.ownedLasers = [...new Set([...freeIds(lasers), ...data.ownedLasers.filter(id => hasId(lasers, id))])];
        if (!data.ownedShips.includes(data.ship)) data.ship = ships[0].id;
        if (!data.ownedLasers.includes(data.laser)) data.laser = lasers[0].id;
        if (!hasId(difficulties, data.level)) data.level = difficulties[0].id;
        if (typeof data.daily.date !== 'string' || !isCount(data.daily.best) || !isCount(data.daily.wave)) {
            data.daily = { date: '', best: 0, wave: 0 };
        }
    }

    function cleanInitials(name) {
        return /^[A-Z]{3}$/.test(name) ? name : null;
    }

    // ====================================
    // Scores
    // ====================================

    function getHighScore() {
        return data.scores.length > 0 ? data.scores[0].score : 0;
    }

    function addScore(score, wave) {
        // Returns the new entry if it made the list, so initials can be changed afterwards
        const entry = { name: data.initials, score, wave };
        const scores = [...data.scores, entry].sort((a, b) => b.score - a.score).slice(0, MAX_SCORES);
        if (score === 0 || !scores.includes(entry)) return null;

        data.scores = scores;
        return entry;
    }

    function addDailyScore(date, score, wave) {
        const isBest = data.daily.date !== date || score > data.daily.best;
        if (isBest) data.daily = { date, best: score, wave };
        return isBest;
    }

    // ====================================
    // Unlocks
    // ====================================

    function buy(item, ownedKey) {
        if (data[ownedKey].includes(item.id) || data.crystals < item.price) return false;

        data.crystals -= item.price;
        data[ownedKey].push(item.id);
        store();
        return true;
    }

    // ====================================
    // Missions & Ranks
    // ====================================

    const getProgress = (mission) => Math.min(data.missions[mission.id] || 0, mission.goal);
    const isDone = (mission) => getProgress(mission) >= mission.goal;

    function getOpenMissions() {
        return missions.filter(mission => !isDone(mission)).slice(0, MISSIONS_OPEN);
    }

    function advanceMission(mission, amount, runTotal) {
        // Returns true at the moment the mission is completed
        if (isDone(mission)) return false;

        const progress = getProgress(mission);
        data.missions[mission.id] = mission.best ? Math.max(progress, runTotal) : progress + amount;
        if (!isDone(mission)) return false;

        data.crystals += mission.reward;
        return true;
    }

    function getRank() {
        const done = missions.filter(isDone).length;
        const index = Math.min(Math.floor(done / MISSIONS_PER_RANK), ranks.length - 1);
        return { name: ranks[index], index, done, total: missions.length, steps: done % MISSIONS_PER_RANK, isTop: index === ranks.length - 1 };
    }

    return {
        data,
        store,
        getHighScore,
        addScore,
        addDailyScore,
        buyShip: (ship) => buy(ship, 'ownedShips'),
        buyLaser: (laser) => buy(laser, 'ownedLasers'),
        getProgress,
        getOpenMissions,
        advanceMission,
        getRank
    };
};
