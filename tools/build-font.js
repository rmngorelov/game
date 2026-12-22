// Builds arcade-font.woff, the pixel font used for titles, buttons and scores.
// The game never runs this. Run it again only after changing a letter below:
//     node tools/build-font.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PIXEL = 128;
const ROWS_ABOVE_BASELINE = 7;
const UNITS_PER_EM = PIXEL * 8;
const FONT_NAME = 'Space Arcade';
const OUTPUT = path.join(__dirname, '..', 'arcade-font.woff');

// Each letter is seven rows tall. An eighth row hangs below the line.
const LETTERS = {
    A: '.####. ##..## ##..## ###### ##..## ##..## ##..##',
    B: '#####. ##..## ##..## #####. ##..## ##..## #####.',
    C: '.####. ##..## ##.... ##.... ##.... ##..## .####.',
    D: '####.. ##.##. ##..## ##..## ##..## ##.##. ####..',
    E: '###### ##.... ##.... #####. ##.... ##.... ######',
    F: '###### ##.... ##.... #####. ##.... ##.... ##....',
    G: '.####. ##..## ##.... ##.### ##..## ##..## .#####',
    H: '##..## ##..## ##..## ###### ##..## ##..## ##..##',
    I: '#### .##. .##. .##. .##. .##. ####',
    J: '...### ....## ....## ....## ##..## ##..## .####.',
    K: '##..## ##.##. ####.. ###... ####.. ##.##. ##..##',
    L: '##.... ##.... ##.... ##.... ##.... ##.... ######',
    M: '##...## ###.### ####### ##.#.## ##...## ##...## ##...##',
    N: '##..## ###.## ###### ###### ##.### ##..## ##..##',
    O: '.####. ##..## ##..## ##..## ##..## ##..## .####.',
    P: '#####. ##..## ##..## #####. ##.... ##.... ##....',
    Q: '.####. ##..## ##..## ##..## ##.### ##..## .#####',
    R: '#####. ##..## ##..## #####. ####.. ##.##. ##..##',
    S: '.####. ##..## ##.... .####. ....## ##..## .####.',
    T: '###### ..##.. ..##.. ..##.. ..##.. ..##.. ..##..',
    U: '##..## ##..## ##..## ##..## ##..## ##..## .####.',
    V: '##..## ##..## ##..## ##..## ##..## .####. ..##..',
    W: '##...## ##...## ##...## ##.#.## ####### ###.### ##...##',
    X: '##..## ##..## .####. ..##.. .####. ##..## ##..##',
    Y: '##..## ##..## .####. ..##.. ..##.. ..##.. ..##..',
    Z: '###### ....## ...##. ..##.. .##... ##.... ######',
    0: '.####. ##..## ##..## ##..## ##..## ##..## .####.',
    1: '..##.. .###.. ..##.. ..##.. ..##.. ..##.. .####.',
    2: '.####. ##..## ....## ..###. .##... ##.... ######',
    3: '.####. ##..## ....## ..###. ....## ##..## .####.',
    4: '...### ..#### .##.## ##..## ###### ....## ....##',
    5: '###### ##.... #####. ....## ....## ##..## .####.',
    6: '.####. ##.... ##.... #####. ##..## ##..## .####.',
    7: '###### ....## ...##. ..##.. ..##.. ..##.. ..##..',
    8: '.####. ##..## ##..## .####. ##..## ##..## .####.',
    9: '.####. ##..## ##..## .##### ....## ....## .####.',
    '.': '.. .. .. .. .. ## ##',
    ',': '... ... ... ... ... .## .## ##.',
    '!': '## ## ## ## ## .. ##',
    '?': '.####. ##..## ....## ..###. ..##.. ...... ..##..',
    ':': '.. ## ## .. ## ## ..',
    ';': '... .## .## ... .## .## ##.',
    "'": '## ## #. .. .. .. ..',
    '"': '##.## ##.## #..#. ..... ..... ..... .....',
    '-': '..... ..... ..... ##### ..... ..... .....',
    '+': '...... ..##.. ..##.. ###### ..##.. ..##.. ......',
    '=': '..... ..... ##### ..... ##### ..... .....',
    '/': '....## ....## ...##. ..##.. .##... ##.... ##....',
    '%': '##...# ##..## ...##. ..##.. .##... ##..## #...##',
    '(': '..## .##. ##.. ##.. ##.. .##. ..##',
    ')': '##.. .##. ..## ..## ..## .##. ##..',
    '&': '.###... ##.##.. .###... .###.## ##.###. ##..##. .###.##',
    '#': '.#.#. ##### .#.#. .#.#. .#.#. ##### .#.#.',
    '*': '..... #.#.# .###. ##### .###. #.#.# .....',
    '\u00d7': '..... ##.## .###. ..#.. .###. ##.## .....',
    '\u2022': '... ... ### ### ### ... ...',
    '\u2190': '...... ..##.. .##... ###### .##... ..##.. ......',
    '\u2192': '...... ..##.. ...##. ###### ...##. ..##.. ......',
    '\u2191': '..##.. .####. ###### ..##.. ..##.. ..##.. ..##..',
    '\u2193': '..##.. ..##.. ..##.. ..##.. ###### .####. ..##..',
    '\u25b2': '....... ...#... ..###.. .#####. ####### ....... .......',
    '\u25bc': '....... ....... ####### .#####. ..###.. ...#... .......',
    '\u25c0': '...## ..### .#### ##### .#### ..### ...##',
    '\u25b6': '##... ###.. ####. ##### ####. ###.. ##...'
};
const SPACE_WIDTH = 4;

// ====================================
// Outlines
// ====================================

function traceOutline(rows) {
    // Walk around the filled pixels with the ink on the right, so outer edges run
    // clockwise and holes run the other way, as TrueType expects
    const isInk = (x, y) => Boolean(rows[ROWS_ABOVE_BASELINE - 1 - y]) && rows[ROWS_ABOVE_BASELINE - 1 - y][x] === '#';
    const edges = new Map();
    const addEdge = (x1, y1, x2, y2) => {
        const key = `${x1},${y1}`;
        if (!edges.has(key)) edges.set(key, []);
        edges.get(key).push({ x1, y1, x2, y2 });
    };

    rows.forEach((row, rowIndex) => {
        const y = ROWS_ABOVE_BASELINE - 1 - rowIndex;
        [...row].forEach((_, x) => {
            if (!isInk(x, y)) return;
            if (!isInk(x - 1, y)) addEdge(x, y, x, y + 1);
            if (!isInk(x, y + 1)) addEdge(x, y + 1, x + 1, y + 1);
            if (!isInk(x + 1, y)) addEdge(x + 1, y + 1, x + 1, y);
            if (!isInk(x, y - 1)) addEdge(x + 1, y, x, y);
        });
    });

    const contours = [];
    while (edges.size > 0) {
        const first = [...edges.values()][0][0];
        const points = [];
        let edge = first;

        do {
            const choices = edges.get(`${edge.x1},${edge.y1}`);
            choices.splice(choices.indexOf(edge), 1);
            if (choices.length === 0) edges.delete(`${edge.x1},${edge.y1}`);
            points.push([edge.x1, edge.y1]);

            const next = edges.get(`${edge.x2},${edge.y2}`);
            if (!next) break;

            // Where two pixels touch at a corner, turn right to keep them separate
            const dx = edge.x2 - edge.x1;
            const dy = edge.y2 - edge.y1;
            edge = next.find(option => option.x2 - option.x1 === dy && option.y2 - option.y1 === -dx) || next[0];
        } while (edge !== first);

        // Drop the points in the middle of straight lines
        contours.push(points.filter(([x, y], i) => {
            const [px, py] = points[(i - 1 + points.length) % points.length];
            const [nx, ny] = points[(i + 1) % points.length];
            return (x - px) * (ny - y) !== (y - py) * (nx - x);
        }));
    }

    return contours.map(contour => contour.map(([x, y]) => [x * PIXEL, y * PIXEL]));
}

// ====================================
// Font Tables
// ====================================

const u16 = (...values) => {
    const buffer = Buffer.alloc(values.length * 2);
    values.forEach((value, i) => buffer.writeUInt16BE(value & 0xffff, i * 2));
    return buffer;
};
const u32 = (...values) => {
    const buffer = Buffer.alloc(values.length * 4);
    values.forEach((value, i) => buffer.writeUInt32BE(value >>> 0, i * 4));
    return buffer;
};
const pad = (buffer) => Buffer.concat([buffer, Buffer.alloc((4 - buffer.length % 4) % 4)]);

function getBounds(contours) {
    const points = contours.flat();
    if (points.length === 0) return [0, 0, 0, 0];
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function buildGlyph(contours) {
    if (contours.length === 0) return Buffer.alloc(0);

    const points = contours.flat();
    let end = -1;
    const ends = contours.map(contour => (end += contour.length));
    const deltas = (axis) => points.map((point, i) => point[axis] - (i ? points[i - 1][axis] : 0));

    return pad(Buffer.concat([
        u16(contours.length, ...getBounds(contours)),
        u16(...ends, 0),
        Buffer.alloc(points.length, 1),
        u16(...deltas(0)),
        u16(...deltas(1))
    ]));
}

function buildCmap(codes) {
    // One segment per character keeps this simple, and the file is still tiny
    const sorted = [...codes.keys()].sort((a, b) => a - b);
    const count = sorted.length + 1;
    const power = Math.floor(Math.log2(count));
    const table = Buffer.concat([
        u16(count * 2, 2 ** power * 2, power, (count - 2 ** power) * 2),
        u16(...sorted, 0xffff),
        u16(0),
        u16(...sorted, 0xffff),
        u16(...sorted.map(code => codes.get(code) - code), 1),
        u16(...new Array(count).fill(0))
    ]);
    return Buffer.concat([u16(0, 1, 3, 1), u32(12), u16(4, table.length + 6, 0), table]);
}

function buildNames() {
    const names = {
        1: FONT_NAME,
        2: 'Regular',
        3: `${FONT_NAME} 1.0`,
        4: FONT_NAME,
        5: 'Version 1.0',
        6: FONT_NAME.replace(' ', ''),
        10: 'Drawn for the Space Invaders game in this repository.'
    };
    const entries = Object.entries(names).map(([id, text]) => [Number(id), Buffer.from(text, 'utf16le').swap16()]);
    let offset = 0;
    const records = entries.map(([id, text]) => {
        const record = u16(3, 1, 0x409, id, text.length, offset);
        offset += text.length;
        return record;
    });
    return Buffer.concat([u16(0, entries.length, 6 + entries.length * 12), ...records, ...entries.map(entry => entry[1])]);
}

function getChecksum(buffer) {
    const padded = pad(buffer);
    let sum = 0;
    for (let i = 0; i < padded.length; i += 4) sum = (sum + padded.readUInt32BE(i)) >>> 0;
    return sum;
}

function buildTables() {
    const glyphs = [{ width: 6, contours: traceOutline(['######', '#....#', '#....#', '#....#', '#....#', '#....#', '######']) }];
    const codes = new Map([[32, 1]]);
    glyphs.push({ width: SPACE_WIDTH - 1, contours: [] });

    Object.entries(LETTERS).forEach(([character, drawing]) => {
        const rows = drawing.split(' ');
        if (rows.length < 7 || rows.some(row => row.length !== rows[0].length)) {
            throw new Error(`Uneven rows in "${character}"`);
        }
        codes.set(character.codePointAt(0), glyphs.length);
        const lower = character.toLowerCase();
        if (lower !== character) codes.set(lower.codePointAt(0), glyphs.length);
        glyphs.push({ width: rows[0].length, contours: traceOutline(rows) });
    });

    const outlines = glyphs.map(glyph => buildGlyph(glyph.contours));
    const advances = glyphs.map(glyph => (glyph.width + 1) * PIXEL);
    const bounds = glyphs.filter(glyph => glyph.contours.length).map(glyph => getBounds(glyph.contours));
    const box = [
        Math.min(...bounds.map(b => b[0])), Math.min(...bounds.map(b => b[1])),
        Math.max(...bounds.map(b => b[2])), Math.max(...bounds.map(b => b[3]))
    ];
    const ascent = ROWS_ABOVE_BASELINE * PIXEL;
    const descent = UNITS_PER_EM - ascent;
    const maxAdvance = Math.max(...advances);
    let offset = 0;

    return {
        'OS/2': Buffer.concat([
            u16(4, Math.round(advances.reduce((a, b) => a + b) / advances.length), 400, 5, 0),
            u16(650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0),
            Buffer.alloc(10),
            u32(1, 0, 0, 0),
            Buffer.from('GAME'),
            u16(0x40, Math.min(...codes.keys()), Math.max(...codes.keys())),
            u16(ascent, -descent, 0, ascent, descent),
            u32(1, 0),
            u16(ascent, ascent, 0, 32, 1)
        ]),
        cmap: buildCmap(codes),
        glyf: Buffer.concat(outlines),
        head: Buffer.concat([
            u32(0x00010000, 0x00010000, 0, 0x5f0f3cf5),
            u16(0x000b, UNITS_PER_EM),
            u32(0, 0, 0, 0),
            u16(...box, 0, 8, 2, 1, 0)
        ]),
        hhea: Buffer.concat([
            u32(0x00010000),
            u16(ascent, -descent, 0, maxAdvance, 0, 0, box[2], 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length)
        ]),
        hmtx: Buffer.concat(glyphs.map((glyph, i) => u16(advances[i], getBounds(glyph.contours)[0]))),
        loca: u32(0, ...outlines.map(outline => (offset += outline.length))),
        maxp: Buffer.concat([
            u32(0x00010000),
            u16(
                glyphs.length,
                Math.max(...glyphs.map(glyph => glyph.contours.flat().length)),
                Math.max(...glyphs.map(glyph => glyph.contours.length)),
                0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0
            )
        ]),
        name: buildNames(),
        post: Buffer.concat([u32(0x00030000, 0), u16(-100, 50), u32(1, 0, 0, 0, 0)])
    };
}

// ====================================
// WOFF File
// ====================================

function buildWoff(tables) {
    const tags = Object.keys(tables).sort((a, b) => (a < b ? -1 : 1));
    const power = Math.floor(Math.log2(tags.length));
    const plainHeader = Buffer.concat([u32(0x00010000), u16(tags.length, 2 ** power * 16, power, (tags.length - 2 ** power) * 16)]);

    // The head table stores a checksum of the whole uncompressed font
    let plainOffset = 12 + tags.length * 16;
    const directory = tags.map((tag) => {
        const entry = Buffer.concat([Buffer.from(tag), u32(getChecksum(tables[tag]), plainOffset, tables[tag].length)]);
        plainOffset += pad(tables[tag]).length;
        return entry;
    });
    const plainFont = Buffer.concat([plainHeader, ...directory, ...tags.map(tag => pad(tables[tag]))]);
    const headChecksum = getChecksum(tables.head);
    tables.head.writeUInt32BE((0xb1b0afba - getChecksum(plainFont)) >>> 0, 8);

    let offset = 44 + tags.length * 20;
    const entries = [];
    const bodies = [];
    tags.forEach((tag) => {
        const plain = tables[tag];
        const squeezed = zlib.deflateSync(plain, { level: 9 });
        const body = squeezed.length < plain.length ? squeezed : plain;
        const checksum = tag === 'head' ? headChecksum : getChecksum(plain);
        entries.push(Buffer.concat([Buffer.from(tag), u32(offset, body.length, plain.length, checksum)]));
        bodies.push(pad(body));
        offset += pad(body).length;
    });

    return Buffer.concat([
        Buffer.from('wOFF'),
        u32(0x00010000, offset),
        u16(tags.length, 0),
        u32(plainFont.length),
        u16(1, 0),
        u32(0, 0, 0, 0, 0),
        ...entries,
        ...bodies
    ]);
}

const font = buildWoff(buildTables());
fs.writeFileSync(OUTPUT, font);
console.log(`Wrote ${path.basename(OUTPUT)} (${font.length} bytes, ${Object.keys(LETTERS).length} letters)`);
