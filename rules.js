// Everything that shapes the game without being game code: aliens, ships, upgrades, missions.
// Distances are in field units (the field is at least 400 wide), speeds are units per second
// and times are seconds.
const GAME_RULES = (() => {
    // bossWarning: how much time there is to get away from a boss, compared with Ace
    const difficulties = [
        {
            id: 'easy',
            name: 'Rookie',
            note: 'Learn the ropes.',
            hearts: 5,
            health: 1,
            fireInterval: 1.1,
            shotSpeed: 155,
            diveInterval: 4.2,
            diveSpeed: 235,
            landingTime: 75,
            bossRest: 1.3,
            bossWarning: 1.4,
            scoreBonus: 1
        },
        {
            id: 'medium',
            name: 'Ace',
            note: 'They shoot back. A lot.',
            hearts: 4,
            health: 1.25,
            fireInterval: 0.75,
            shotSpeed: 200,
            diveInterval: 3,
            diveSpeed: 285,
            landingTime: 60,
            bossRest: 0.9,
            bossWarning: 1,
            scoreBonus: 1.5
        },
        {
            id: 'hard',
            name: 'Insane',
            note: 'You were warned.',
            hearts: 3,
            health: 1.6,
            fireInterval: 0.5,
            shotSpeed: 250,
            diveInterval: 2.1,
            diveSpeed: 335,
            landingTime: 48,
            bossRest: 0.55,
            bossWarning: 0.85,
            scoreBonus: 2
        }
    ];

    // ====================================
    // Ships & Lasers
    // ====================================

    const ships = [
        { id: 'rocket', name: 'Viper', perk: 'Balanced. Good at everything.', price: 0 },
        { id: 'classic', name: 'Classic', perk: 'The original. One heart less, 1.5\u00d7 score.', price: 0, hearts: -1, scoreBonus: 1.5 },
        { id: 'saucer', name: 'Saucer', perk: 'Stolen from the aliens. Comes with a force field.', price: 250, upgrades: { shield: 1 } },
        { id: 'kitty', name: 'Nightcat', perk: 'Two dashes before it needs a rest.', price: 600, dashes: 1 }
    ];

    const lasers = [
        { id: 'ice', name: 'Ice', color: '#27e8ff', price: 0 },
        { id: 'plasma', name: 'Plasma', color: '#ff4fc3', price: 100 },
        { id: 'toxic', name: 'Toxic', color: '#a8ff2e', price: 100 },
        { id: 'solar', name: 'Solar', color: '#ffd92e', price: 250 },
        { id: 'rainbow', name: 'Rainbow', color: 'rainbow', price: 500 }
    ];

    // ====================================
    // Aliens
    // ====================================

    // from: the first wave it appears in.
    // squad: how many join a wave, and one more every so many waves after that.
    // place: where in the formation they stand.
    const aliens = {
        blip: { name: 'Blip', note: 'One eye. Zero aim.', health: 1, points: 10, crystals: 0.2, from: 1, fire: 'straight' },
        zuzu: { name: 'Zuzu', note: 'Dives first, thinks later.', health: 1, points: 20, crystals: 0.3, from: 2, squad: [2, 4], place: 'sides', dives: true },
        ollie: { name: 'Ollie', note: 'Takes aim. Watch for the glow.', health: 2, points: 25, crystals: 0.35, from: 3, squad: [1, 4], place: 'back', fire: 'aimed' },
        momo: { name: 'Momo', note: 'Wears armour to breakfast.', health: 6, points: 50, crystals: 1, from: 4, squad: [1, 6], place: 'front' },
        dot: { name: 'Dot', note: 'Pop one, get two. Rude.', health: 2, points: 20, crystals: 0.25, from: 6, squad: [2, 6], place: 'anywhere', splitsInto: 'mini' },
        mini: { name: 'Mini Dot', health: 1, points: 10, crystals: 0.1, falls: 120 },
        popup: { name: 'Pop-up', health: 2, points: 15, crystals: 0.15, falls: 85 },
        ufo: { name: 'UFO', note: 'Mystery ship. Full of crystals.', health: 4, points: 100, crystals: 6 }
    };

    // health: compared with the usual boss health for the wave
    const bosses = [
        {
            id: 'wobble',
            name: 'King Wobble',
            note: 'Made of jelly. Do not stand under him.',
            health: 1.1,
            points: 500,
            attacks: ['fan', 'slam', 'summon', 'fan', 'slam'],
            minion: 'zuzu'
        },
        {
            id: 'spam',
            name: 'Captain Spam',
            note: 'You have 99 new messages. They are all lasers.',
            health: 1.05,
            points: 1000,
            attacks: ['sweep', 'wall', 'summon', 'fan', 'wall'],
            minion: 'popup'
        },
        {
            id: 'lag',
            name: 'Lord Lag',
            note: 'Was over there a second ago.',
            health: 1,
            points: 1500,
            attacks: ['blink', 'columns', 'freeze', 'blink', 'sweep'],
            minion: 'zuzu'
        }
    ];
    const BOSS_EVERY = 5;

    // Where aliens stand in a formation, front row last
    const formations = [
        ['#######', '#######', '#######', '#######'],
        ['##...##', '###.###', '###.###', '##...##'],
        ['#.....#', '##...##', '.##.##.', '..###..'],
        ['#.#.#.#', '.#.#.#.', '#.#.#.#', '.#.#.#.'],
        ['...#...', '..###..', '.#####.', '#######'],
        ['.#####.', '##...##', '##...##', '.#####.'],
        ['###.###', '.##.##.', '..#.#..', '..#.#..']
    ];

    // The fewest and most aliens in each group, for the first waves. The last one is for the rest.
    const groupSizes = [[13, 14], [16, 20], [13, 16], [14, 18], [16, 28]];

    // Every so often a wave is made of one kind of alien only, and they attack more often
    const swarms = { from: 8, every: 5, types: ['zuzu', 'dot', 'ollie'], groupSize: [16, 20], attackRate: 2.5 };

    // Rare colours, worth a lot more. Chance is for each alien in a formation.
    const shiny = { chance: 0.018, points: 5, crystals: 10 };

    // ====================================
    // Upgrades
    // ====================================

    // kind: attack, defend or boost. Every choice of cards includes at least one attack card.
    const upgrades = [
        { id: 'twin', kind: 'attack', name: 'Twin Blasters', note: '+1 shot every time you fire', max: 2 },
        { id: 'rapid', kind: 'attack', name: 'Trigger Happy', note: 'Fire 20% faster', max: 4 },
        { id: 'pierce', kind: 'attack', name: 'Drill Rounds', note: 'Shots go through 1 more alien', max: 2 },
        { id: 'chain', kind: 'attack', name: 'Chain Zap', note: 'Every 3rd hit zaps more aliens nearby', max: 3 },
        { id: 'homing', kind: 'attack', name: 'Smart Shots', note: 'Shots curve towards aliens', max: 2 },
        { id: 'side', kind: 'attack', name: 'Side Cannons', note: 'Adds a shot on each side', max: 2 },
        { id: 'drone', kind: 'attack', name: 'Wingman', note: 'A drone that fights beside you', max: 2 },
        { id: 'blast', kind: 'attack', name: 'Boom Bits', note: 'Every 4th alien blows up its neighbours', max: 3 },
        { id: 'shield', kind: 'defend', name: 'Force Field', note: 'Blocks 1 hit, recharges every wave', max: 2 },
        { id: 'heart', kind: 'defend', name: 'Spare Heart', note: '+1 heart for the rest of the run', max: 2 },
        { id: 'slow', kind: 'defend', name: 'Bullet Time', note: 'Alien shots move 12% slower', max: 2 },
        { id: 'dash', kind: 'boost', name: 'Turbo Dash', note: 'Dash recharges 30% faster', max: 2 },
        { id: 'beam', kind: 'boost', name: 'Bigger Beam', note: 'Mega Beam is wider and lasts longer', max: 2 },
        { id: 'magnet', kind: 'boost', name: 'Magnet', note: 'Pulls in crystals from further away', max: 2 }
    ];

    // Offered when the ship is hurt, and never runs out
    const repair = { id: 'repair', kind: 'defend', name: 'Patch Up', note: 'Get 2 hearts back' };

    // ====================================
    // Daily Run
    // ====================================

    const DAILY_LEVEL = 'medium';
    const twists = [
        { id: 'divers', name: 'Dive club', note: 'Every alien dives.', allDive: true, diveRate: 1.8 },
        { id: 'glass', name: 'Glass cannon', note: 'One heart. Triple damage.', hearts: 1, damage: 3 },
        { id: 'warp', name: 'Fast forward', note: 'Everything runs 25% faster.', speed: 1.25 },
        { id: 'loaded', name: 'Fully loaded', note: '4 free upgrades, tougher aliens.', freeUpgrades: 4, health: 1.8 },
        { id: 'bosses', name: 'Boss rush', note: 'A boss every second wave.', bossEvery: 2 },
        { id: 'jackpot', name: 'Jackpot', note: 'Triple crystals. UFOs everywhere.', crystals: 3, ufoRate: 3 }
    ];

    // ====================================
    // Missions & Ranks
    // ====================================

    // Three missions are open at a time, in this order. "best" missions have to be done
    // in a single run; the others add up over as many runs as it takes.
    const missions = [
        { id: 'kills-40', text: 'Blast 40 aliens', stat: 'kills', goal: 40, reward: 20 },
        { id: 'wave-3', text: 'Reach wave 3', stat: 'wave', goal: 3, best: true, reward: 20 },
        { id: 'dash-15', text: 'Dash 15 times', stat: 'dashes', goal: 15, reward: 20 },
        { id: 'combo-3', text: 'Get a \u00d73 combo', stat: 'multiplier', goal: 3, best: true, reward: 30 },
        { id: 'beam-4', text: 'Fire the Mega Beam 4 times', stat: 'beams', goal: 4, reward: 30 },
        { id: 'boss-wobble', text: 'Beat King Wobble', stat: 'wobble', goal: 1, reward: 50 },
        { id: 'close-20', text: 'Dodge 20 shots up close', stat: 'closeCalls', goal: 20, reward: 40 },
        { id: 'perfect-3', text: 'Clear 3 waves in one run without a hit', stat: 'perfectWaves', goal: 3, best: true, reward: 40 },
        { id: 'ufo-3', text: 'Shoot down 3 UFOs', stat: 'ufos', goal: 3, reward: 40 },
        { id: 'daily-1', text: 'Play a daily run', stat: 'dailyRuns', goal: 1, reward: 30 },
        { id: 'crystals-60', text: 'Collect 60 crystals in one run', stat: 'crystals', goal: 60, best: true, reward: 50 },
        { id: 'combo-6', text: 'Get a \u00d76 combo', stat: 'multiplier', goal: 6, best: true, reward: 60 },
        { id: 'wave-8', text: 'Reach wave 8 on Ace or Insane', stat: 'toughWave', goal: 8, best: true, reward: 70 },
        { id: 'boss-spam', text: 'Beat Captain Spam', stat: 'spam', goal: 1, reward: 80 },
        { id: 'score-50k', text: 'Score 50,000 in one run', stat: 'score', goal: 50000, best: true, reward: 80 },
        { id: 'kills-1000', text: 'Blast 1,000 aliens', stat: 'kills', goal: 1000, reward: 100 },
        { id: 'boss-lag', text: 'Beat Lord Lag', stat: 'lag', goal: 1, reward: 150 },
        { id: 'insane-10', text: 'Reach wave 10 on Insane', stat: 'insaneWave', goal: 10, best: true, reward: 200 }
    ];
    const MISSIONS_OPEN = 3;

    // One rank for every three missions
    const ranks = ['Cadet', 'Pilot', 'Wing Leader', 'Captain', 'Commander', 'Star Marshal', 'Legend'];
    const MISSIONS_PER_RANK = 3;

    // ====================================
    // Look
    // ====================================

    // The sky changes after every boss
    const sectors = [
        { sky: ['#05061a', '#161049'], clouds: ['#1c3aa8', '#43168a'], neon: '#27e8ff' },
        { sky: ['#0b0318', '#3a0b45'], clouds: ['#8a1470', '#2f1a8f'], neon: '#ff4fa8' },
        { sky: ['#020d14', '#07383c'], clouds: ['#0b6a62', '#17408a'], neon: '#8dff5a' },
        { sky: ['#120405', '#43160d'], clouds: ['#8a3212', '#5a1360'], neon: '#ffab2e' }
    ];

    return {
        difficulties,
        ships,
        lasers,
        aliens,
        bosses,
        BOSS_EVERY,
        formations,
        groupSizes,
        swarms,
        shiny,
        upgrades,
        repair,
        DAILY_LEVEL,
        twists,
        missions,
        MISSIONS_OPEN,
        ranks,
        MISSIONS_PER_RANK,
        sectors
    };
})();
