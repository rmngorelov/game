// Pixel art for the game. Every picture is a grid of letters, and each letter is a colour.
// Most pictures are symmetrical, so only the left half is drawn and the right half is mirrored.
const SPACE_ART = (() => {
    const INK = '#120e2b';
    const WHITE = '#ffffff';

    // b = base, l = light, d = dark, o = outline and brows
    const GREEN = { b: '#4fdc3a', l: '#b9ff72', d: '#1e9a3c', o: '#0b4527' };
    const PINK = { b: '#ff3f9c', l: '#ffa6d4', d: '#b8176f', o: '#570a42' };
    const BLUE = { b: '#31b2ff', l: '#a2e6ff', d: '#1a6bd0', o: '#0b2d72' };
    const ORANGE = { b: '#ff8a2b', l: '#ffc583', d: '#c4500f', o: '#5a1e08' };
    const YELLOW = { b: '#ffd42e', l: '#fff4ab', d: '#da8f0b', o: '#6b3c05' };
    const PURPLE = { b: '#9c5cff', l: '#d5b6ff', d: '#5f29ca', o: '#2a0f6c' };
    const TEAL = { b: '#1fc7a8', l: '#8dffe4', d: '#0f7f7a', o: '#063b41' };
    const SHINY = { b: '#a5f3ff', l: '#fff4a8', d: '#ff8be0', o: '#4a1d7a' };

    // Shared by every picture
    const COMMON = {
        w: WHITE,
        k: INK,
        r: '#ff3355',
        y: '#ffd42e',
        Y: '#e09a12',
        s: '#e4ecff',
        t: '#9aa9d4',
        u: '#55639a',
        c: '#27e8ff',
        C: '#1187c9',
        p: '#ff4fc3',
        g: '#4fdc3a',
        n: '#3d6bff',
        v: '#9c5cff',
        f: '#ff8a2b'
    };

    const mirror = (rows) => rows.map(row => row + [...row].reverse().join(''));

    // ====================================
    // Aliens
    // ====================================

    // "step" swaps the last rows, so aliens march in two frames like the arcade original.
    // "eyes" lists the pupils as [column, row, width, height]; they move to follow the ship.
    const aliens = {
        blip: {
            colors: GREEN,
            half: [
                '.......y',
                '.......d',
                '....llll',
                '..llbbbb',
                '.lbbbbbb',
                '.booooow',
                'lbboowww',
                'bbbbwwww',
                'bbbbwwww',
                'bbbbbwww',
                'dbbbbbbb',
                'dbbkwkwk',
                '.ddbbbbb',
                '.dd..dd.'
            ],
            step: ['dd....dd'],
            eyes: [[7, 7, 2, 2]]
        },
        zuzu: {
            colors: PINK,
            half: [
                '...l.....',
                '...lb....',
                '...bbb...',
                '....bb.ll',
                '....bblbb',
                'l...bbbbb',
                'bl..bobbb',
                'bbl.bwoob',
                'bbblbwwwo',
                'dbbbbwwwb',
                '.d.dbbbbb',
                '....dbkkk',
                '....dbwkk',
                '.....dbbb',
                '......dd.'
            ],
            step: ['.....dd..'],
            eyes: [[6, 8, 1, 2]]
        },
        ollie: {
            colors: BLUE,
            half: [
                '......ll',
                '....llbb',
                '...lbbbb',
                '..lbbbbb',
                '..bbbbbb',
                '.lbobbbb',
                '.bbwoobb',
                '.bbwwwob',
                '.bbwwwbb',
                '.bbbbboo',
                '..bbboyy',
                '..dbboyy',
                '.dbdbboo',
                'db.db.db',
                'd..d..d.'
            ],
            step: ['.db.db.b', '.d..d..d'],
            eyes: [[4, 7, 1, 2]]
        },
        momo: {
            colors: ORANGE,
            half: [
                '....sssss',
                '..ssttttt',
                '.stttsstt',
                '.stttsstt',
                'suuuuuuuu',
                '.bwoooobb',
                'bbwwwwoob',
                'bbbwwwbbb',
                'dbbbbbbbb',
                'dbbkkkkkk',
                'dbbwkwkwk',
                'dbbkwkwkw',
                '.dbbbbbbb',
                '.sttsttst',
                '..uuuuuuu',
                '..ddd.ddd'
            ],
            step: ['.ddd...dd'],
            eyes: [[5, 6, 1, 2]]
        },
        dot: {
            colors: YELLOW,
            half: [
                '.......l',
                '..l....l',
                '..bl..lo',
                '...blbbo',
                '...bbbbb',
                '..bobbbb',
                'l.bwoobb',
                'blbwwwob',
                '.bbwwwbb',
                '.bbbbbbb',
                'bdbkkkkk',
                'd.bbkwkw',
                '..dbbkkk',
                '..dbbbbo',
                '.dd..dbo',
                '.d.....d'
            ],
            step: ['..d....d'],
            eyes: [[5, 7, 1, 2]]
        },
        mini: {
            colors: YELLOW,
            half: [
                '..l..',
                '.lbbb',
                'lbobb',
                'bbwob',
                'bbwwb',
                'dbbkk',
                '.dbbb',
                '.d..d'
            ],
            step: ['..d.d'],
            eyes: [[3, 4, 1, 1]]
        },
        popup: {
            colors: { b: '#e9eeff', l: '#ffffff', d: '#aab6e0', o: '#120e2b' },
            full: [
                'nnnnnnnnnnnnnn',
                'ncccccccccrrrn',
                'ncccccccccrwrn',
                'nnnnnnnnnnnnnn',
                'nbbbbbbbbbbbbn',
                'nboobbbbbboobn',
                'nbboobbbboobbn',
                'nbbyybbbbyybbn',
                'nbbbkkkkkkbbbn',
                'nnnnnnnnnnnnnn'
            ],
            eyes: []
        },
        ufo: {
            colors: { b: '#ff3355', l: '#ff96a4', d: '#a8123a', o: '#4a0824' },
            half: [
                '........www',
                '......wwccc',
                '.....wccccC',
                '...lllllbbb',
                '..lbbbbbbbb',
                '.bbybbybbyb',
                'dbbbbbbbbbb',
                '..ddd..dddd',
                '...t.....tt'
            ],
            step: ['...y.....yy'],
            eyes: []
        }
    };

    // Momo with the helmet and belt knocked off
    const momoBare = { ...aliens.momo, colors: { ...ORANGE, s: ORANGE.l, t: ORANGE.b, u: ORANGE.d } };

    // One alien in every few dozen comes in these colours instead
    const shinyAliens = Object.fromEntries(['blip', 'zuzu', 'ollie', 'momo', 'dot'].map(id => (
        [`${id}Shiny`, { ...aliens[id], colors: { ...SHINY, s: WHITE, t: SHINY.b, u: SHINY.d } }]
    )));

    // ====================================
    // Bosses
    // ====================================

    const bosses = {
        wobble: {
            colors: PURPLE,
            half: [
                '.............y',
                '......y.....yy',
                '......yy....yy',
                '......yyy.yyyy',
                '......yyyyyyyy',
                '......yryyyryy',
                '....llYYYYYYYY',
                '..llbbbbbbbbbb',
                '.lbbbbbbbbbbbb',
                '.lboobbbbbbbbb',
                'lbbwooobbbbbbb',
                'lbbwwwooobbbbb',
                'bbbwwwwwwoobbb',
                'bbbwwwwwwbbbbb',
                'bbbbwwwwbbbbbb',
                'bbbbbbbbbbbbbb',
                'dbbkkkkkkkkkkk',
                'dbbkwwkwwkwwkw',
                'dbbbkkwkwwkwwk',
                'dbbbbkkrrrrrrr',
                'ddbbbbbkkkkkkk',
                '.ddbbbbbbbbbbb',
                '..dd.ddbb.ddbb',
                '......dd....dd'
            ],
            step: ['.dd..dbbb.dbbd', '.....dd.....d.'],
            eyes: [[6, 12, 2, 2]]
        },
        spam: {
            colors: { b: '#e9eeff', l: '#ffffff', d: '#aab6e0', o: '#120e2b' },
            full: [
                'nnnnnnnnnnnnnnnnnnnnnnnnnnnn',
                'nccccccccccccccccccccCrrrrrn',
                'ncwwcwcwwwcwcwwcccccCCrwrwrn',
                'nccccccccccccccccccccCrrwrrn',
                'ncwcwwwcwcwwwcccccccCCrwrwrn',
                'nccccccccccccccccccccCrrrrrn',
                'nnnnnnnnnnnnnnnnnnnnnnnnnnnn',
                'nllllllllllllllllllllllllbdn',
                'nlboobbbbbbbbbbbbbbbbboobbdn',
                'nlbooooobbbbbbbbbbbbooooobdn',
                'nlbbboooooobbbbbboooooobbbdn',
                'nlbbyyyoooobbbbbbooooyyybbdn',
                'nlbbyyyyyybbbbbbbbyyyyyybbdn',
                'nlbbbyyyybbbbbbbbbbyyyybbbdn',
                'nlbbbbbbbbbbbbbbbbbbbbbbbbdn',
                'nlbbkkkkkkkkkkkkkkkkkkkkbbdn',
                'nlbbkwwkwwkwwkwwkwwkwwkkbbdn',
                'nlbbkkrrrrrrrrrrrrrrrrkkbbdn',
                'nlbbbkkwkwwkwwkwwkwwkkkbbbdn',
                'nlbbbbbkkkkkkkkkkkkkkbbbbbdn',
                'nddddddddddddddddddddddddddn',
                'nnnnnnnnnnnnnnnnnnnnnnnnnnnn',
                '...uuu..uuu......uuu..uuu...',
                '....f....f........f....f....'
            ],
            step: ['....y....y........y....y....'],
            eyes: [[6, 11, 2, 2], [20, 11, 2, 2]]
        },
        lag: {
            colors: TEAL,
            half: [
                '........cccccc',
                '......cc......',
                '.....c....cccc',
                '.........c....',
                '............cc',
                '..............',
                '.........lllll',
                '.......llbbbbb',
                '......lbbbbbbb',
                '.....lbbbooooo',
                '.....bbooooooo',
                '....lbowwooooo',
                '....bbowwwwooo',
                '....bboowwwwoo',
                '....bboooooooo',
                '....bbowwwwwww',
                '....bbowkkkkkk',
                '....bbowkkkkkk',
                '...lbbowwwwwww',
                '...bbbbooooooo',
                '...bbbbbbbbbbb',
                '..lbbdbbbbdbbb',
                '..bbbd.bbbd.bb',
                '..bb....bb...b',
                '..d......d....'
            ],
            step: ['..bbb..bbb..bb', '...b....bb....', '....d....d....'],
            eyes: [[8, 12, 2, 1]],
            // His mouth is a loading bar that fills up before each attack
            loadingBar: { x: 8, y: 16, width: 12, height: 2 }
        }
    };

    // ====================================
    // Ships
    // ====================================

    const ships = {
        rocket: {
            half: [
                '........s',
                '........s',
                '.......ss',
                '.......st',
                '......scc',
                '......scw',
                '......tcc',
                '.....sttC',
                '..r..ssst',
                '..s.sssst',
                '..srssuss',
                '..sssstst',
                '.sssrrtss',
                'ssrrrstsu',
                'srrttsttt',
                'trr.tuuut',
                'u....uu.u'
            ]
        },
        saucer: {
            half: [
                '........ww',
                '......wwcc',
                '.....wcccc',
                '.....wccgg',
                '.....ccgkg',
                '....CCCggg',
                '...sssssss',
                '..stttttrr',
                '.stttttttt',
                'syttyttytt',
                'uttttttttt',
                '.uuutttttt',
                '...uuuuuuu',
                '....cc..cc'
            ]
        },
        kitty: {
            colors: { b: '#34266b', l: '#6a4fd4', d: '#1d1447', o: '#ff4fd8' },
            half: [
                '..o.......',
                '..oo......',
                '..olo.....',
                '..oblo..oo',
                '..obbloobb',
                '..obbbbbbb',
                '.obbbbbbbb',
                '.obyybbbbb',
                '.obykyybbb',
                '.obbykybbb',
                'obbbbyybbp',
                'obbbbbbwbw',
                'oobbbbbbww',
                'obobbllbbb',
                'obboobbbbb',
                'obb..ooooo',
                'oo....uu.u'
            ]
        }
    };

    // ====================================
    // Shots
    // ====================================

    const shots = {
        orb: { colors: { b: '#ff5136', l: '#fff0c2' }, half: ['..b', '.bl', 'blw', 'blw', '.bl', '..b'] },
        dart: { colors: { b: '#ff8a1f', l: '#fff0c2' }, half: ['..b', '.bl', '.bw', 'blw', 'blw', '.bl', '..b'] },
        chill: { colors: { b: '#1fc7a8', l: '#c9fff3' }, half: ['..b', '.bl', 'blw', 'blw', '.bl', '..b'] }
    };

    const buildBolt = (color) => buildPicture(`bolt ${color}`, {
        colors: { b: color },
        full: ['.b.', 'bwb', 'bwb', 'bwb', 'bwb', 'bwb', '.b.']
    });

    // ====================================
    // Icons
    // ====================================

    const icons = {
        heart: { full: ['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'] },
        shieldPip: { full: ['ccccccccc', 'cwwwccccC', 'cwcccccCC', 'cwcccccCC', 'cccccccCC', '.cccccCC.', '..cccCC..', '....C....'] },
        crystal: { full: ['...w...', '..wcc..', '.wcccC.', 'wccccCC', 'wccccCC', '.wccCC.', '..cCC..', '...C...'] },
        battery: { full: ['....tt....', '.ssssssss.', '.syyyyyys.', '.syyyyyys.', '.skkkkkks.', '.syyyyyys.', '.syyyyyys.', '.skkkkkks.', '.syyyyyys.', '.syyyyyys.', '.ssssssss.'] },
        pause: { full: ['.ss..ss.', '.ss..ss.', '.ss..ss.', '.ss..ss.', '.ss..ss.', '.ss..ss.', '.ss..ss.', '.ss..ss.'] },
        soundOn: { full: ['...s...s..', '..ss.s..s.', 'ssss..s.s.', 'ssss..s.s.', 'ssss..s.s.', 'ssss..s.s.', '..ss.s..s.', '...s...s..'] },
        soundOff: { full: ['...s......', '..ss.r..r.', 'ssss..rr..', 'ssss..rr..', 'ssss.r..r.', 'ssss......', '..ss......', '...s......'] },
        musicOn: { full: ['..ssssss', '..ssssss', '..s....s', '..s....s', '..s....s', '.ss...ss', 'sss..sss', 'ss...ss.'] },
        musicOff: { full: ['r.uuuuuu', '.ruuuuuu', '..r....u', '..ur...u', '..u.r..u', '.uu..ruu', 'uuu..uru', 'uu...uur'] },
        lock: { full: ['..tttt..', '.t....t.', '.t....t.', 'yyyyyyyy', 'yyykkyyy', 'yyykkyyy', 'yyyyyyyy', 'YYYYYYYY'] },
        trophy: { full: ['.yyyyyyyy.', 'yywyyyyyyy', 'y.wyyyyy.y', 'yywyyyyyyy', '.yyyyyyyy.', '...yyyy...', '....yy....', '....YY....', '..YYYYYY..'] },
        target: { full: ['...pppp...', '..p....p..', '.p.wwww.p.', 'p.w....w.p', 'p.w.pp.w.p', 'p.w.pp.w.p', 'p.w....w.p', '.p.wwww.p.', '..p....p..', '...pppp...'] }
    };

    const upgradeIcons = {
        twin: { half: ['......', '...c..', '..ccc.', '..cwc.', '..cwc.', '..cwc.', '..cwc.', '..cwc.', '..ccc.', '...c..', '...y..', '......'] },
        rapid: { half: ['.....y', '....yy', '...yy.', '..yy.f', '....ff', '...ff.', '..ff.r', '....rr', '...rr.', '..rr..', '......', '......'] },
        pierce: { half: ['.....w', '....ww', '...www', '.....w', '.ggg.w', 'gg...w', 'gg...w', '.ggg.w', '.....w', '.....c', '.....c', '.....C'] },
        chain: { full: ['......yyyy..', '.....yyyy...', '....yyyy....', '...yyyy.....', '..yyyywwyy..', '.....wwyy...', '....wwyy....', '...wyyy.....', '..yyyy......', '..yyy.......', '.yy.........', '.y..........'] },
        homing: { half: ['.....p', '...ppp', '..pp.p', '.pp..p', '.p....', 'pppp.w', 'pppp.w', '.p....', '.pp..p', '..pp.p', '...ppp', '.....p'] },
        side: { half: ['cc...w', 'ccc..w', '.ccc.w', '..cc.w', '.....w', '.....w', '......', '...tss', '..tsss', '.tssss', '.tuuuu', '......'] },
        drone: { half: ['......', 'sss...', '.t....', '.tt.ss', '..tsss', '..sscc', '..sccw', '..sccw', '..sscc', '...sss', '....yy', '.....f'] },
        shield: { half: ['...ccc', '..cwcc', '.cw...', '.cw...', 'cw....', 'cw....', 'c.....', 'c.....', '.c....', '.cc...', '..cc..', '...ccc'] },
        heart: { half: ['......', '.rrr..', 'rwwrr.', 'rwrrrr', 'rrrrrw', 'rrrrrw', 'rrrwww', '.rrwww', '..rrrw', '...rrw', '....rr', '.....r'] },
        magnet: { half: ['...rrr', '.rrrrr', 'rrrrrr', 'rrrr..', 'rrr...', 'rrr...', 'rrr...', 'sss...', 'sss...', '......', 'c.c...', '.c....'] },
        dash: { full: ['............', 'cc...cc.....', 'ccc..ccc....', '.ccc..ccc...', '..ccc..ccc..', '...ccc..ccc.', '...ccc..ccc.', '..ccc..ccc..', '.ccc..ccc...', 'ccc..ccc....', 'cc...cc.....', '............'] },
        blast: { half: ['.....y', '.y...y', '.yy.yf', '..yyff', '..yfrr', 'yyfrrw', '.yfrrw', '..yfrr', '..yyff', '.yy.yf', '.y...y', '.....y'] },
        beam: { half: ['..pcww', '..pcww', '..pcww', '..pcww', '..pcww', '..pcww', '..pcww', '.ppcww', 'pppcww', '...tss', '..tsss', '..uuuu'] },
        slow: { half: ['.yyyyy', '..ssss', '..s...', '..scc.', '...scc', '....sc', '....sc', '...s.c', '..s..c', '..s.cc', '..sccc', '.yyyyy'] },
        repair: { half: ['......', '.sssss', 'sggggg', 'sgggww', 'sgggww', 'sgwwww', 'sgwwww', 'sgggww', 'sgggww', 'sggggg', '.sssss', '......'] }
    };

    // ====================================
    // Building
    // ====================================

    function buildFrame(rows, colors) {
        // Neighbouring pixels of one colour become a single strip, which is quicker to draw
        const strips = [];
        rows.forEach((row, y) => {
            let x = 0;
            while (x < row.length) {
                let width = 1;
                while (row[x + width] === row[x]) width += 1;
                if (row[x] !== '.') strips.push({ x, y, width, color: colors[row[x]] });
                x += width;
            }
        });
        return strips;
    }

    function buildPicture(id, drawing) {
        const colors = { ...COMMON, ...drawing.colors };
        const rows = drawing.full || mirror(drawing.half);
        if (rows.some(row => row.length !== rows[0].length)) console.log(`Picture "${id}" has rows of different lengths`);
        const steps = drawing.step ? (drawing.full ? drawing.step : mirror(drawing.step)) : null;
        const frames = [buildFrame(rows, colors)];
        if (steps) frames.push(buildFrame([...rows.slice(0, rows.length - steps.length), ...steps], colors));

        // Pupils on the left half are repeated on the right
        const width = rows[0].length;
        const eyes = (drawing.eyes || []).flatMap(([x, y, w, h]) => {
            const twinX = width - x - w;
            return drawing.full || twinX === x ? [{ x, y, w, h }] : [{ x, y, w, h }, { x: twinX, y, w, h }];
        });

        return { id, width, height: rows.length, frames, eyes, glow: colors.b || colors.c, loadingBar: drawing.loadingBar };
    }

    const buildAll = (drawings) => Object.fromEntries(
        Object.entries(drawings).map(([id, drawing]) => [id, buildPicture(id, drawing)])
    );

    function toSvg(picture) {
        const strips = picture.frames[0].map(({ x, y, width, color }) => (
            `<rect x="${x}" y="${y}" width="${width}" height="1" fill="${color}"/>`
        ));
        const pupils = picture.eyes.map(({ x, y, w, h }) => (
            `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${INK}"/>`
        ));
        return `<svg viewBox="0 0 ${picture.width} ${picture.height}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${strips.join('')}${pupils.join('')}</svg>`;
    }

    return {
        INK,
        aliens: buildAll({ ...aliens, momoBare, ...shinyAliens, ...bosses }),
        ships: buildAll(ships),
        shots: buildAll(shots),
        buildBolt,
        icons: buildAll(icons),
        upgradeIcons: buildAll(upgradeIcons),
        toSvg
    };
})();
