// Drawings for the game. They are inline SVG so they stay sharp at any size and work offline.
const SPACE_ART = (() => {
    const INK = '#1b1b3a';

    const svg = (content) => `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${content}</svg>`;

    // The eyes blink as one group; the pupils move separately so they can follow the ship
    const eyes = (list) => {
        const whites = list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('');
        const pupils = list.map(([x, y, r]) => (
            `<circle cx="${x}" cy="${y + r * 0.1}" r="${r * 0.55}" fill="${INK}"/>` +
            `<circle cx="${x + r * 0.2}" cy="${y - r * 0.15}" r="${r * 0.18}" fill="#fff"/>`
        )).join('');
        return `<g class="pal-eyes">${whites}<g class="pal-pupils">${pupils}</g></g>`;
    };

    const smile = (x, y, width, depth) => (
        `<path d="M${x - width} ${y} Q${x} ${y + depth} ${x + width} ${y}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
    );

    const openSmile = (x, y, width, depth) => (
        `<path d="M${x - width} ${y} H${x + width} Q${x + width} ${y + depth} ${x} ${y + depth} Q${x - width} ${y + depth} ${x - width} ${y} Z" fill="${INK}"/>` +
        `<ellipse cx="${x}" cy="${y + depth * 0.78}" rx="${width * 0.5}" ry="${depth * 0.2}" fill="#ff7a8a"/>`
    );

    const cheeks = (y, left, right) => (
        `<circle cx="${left}" cy="${y}" r="5" fill="#ff5d7d" opacity="0.45"/><circle cx="${right}" cy="${y}" r="5" fill="#ff5d7d" opacity="0.45"/>`
    );

    const pals = [
        {
            id: 'blip',
            name: 'Blip',
            voice: 520,
            art: svg(
                '<path d="M50 28 Q48 16 57 11" fill="none" stroke="#4ea331" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="10" r="7" fill="#ffd23f"/>' +
                '<path d="M12 60 C12 36 30 24 50 24 C70 24 88 36 88 60 V84 Q80 97 70 86 Q60 76 50 88 Q40 97 30 86 Q20 78 12 84 Z" fill="#7ed957"/>' +
                eyes([[50, 48, 17]]) + cheeks(66, 25, 75) + smile(50, 71, 11, 13)
            )
        },
        {
            id: 'zuzu',
            name: 'Zuzu',
            voice: 700,
            art: svg(
                '<ellipse cx="30" cy="20" rx="9" ry="19" fill="#ff8fc7" transform="rotate(-14 30 20)"/><ellipse cx="70" cy="20" rx="9" ry="19" fill="#ff8fc7" transform="rotate(14 70 20)"/>' +
                '<ellipse cx="30" cy="21" rx="4" ry="12" fill="#ffd0e8" transform="rotate(-14 30 21)"/><ellipse cx="70" cy="21" rx="4" ry="12" fill="#ffd0e8" transform="rotate(14 70 21)"/>' +
                '<ellipse cx="34" cy="92" rx="11" ry="6" fill="#e86fae"/><ellipse cx="66" cy="92" rx="11" ry="6" fill="#e86fae"/>' +
                '<circle cx="50" cy="60" r="34" fill="#ff8fc7"/>' +
                eyes([[37, 55, 11], [63, 55, 11]]) + cheeks(70, 26, 74) + openSmile(50, 70, 9, 12)
            )
        },
        {
            id: 'momo',
            name: 'Momo',
            voice: 420,
            art: svg(
                '<path d="M16 58 Q2 52 5 40" fill="none" stroke="#f08a24" stroke-width="8" stroke-linecap="round"/><path d="M84 58 Q98 52 95 40" fill="none" stroke="#f08a24" stroke-width="8" stroke-linecap="round"/>' +
                '<rect x="26" y="80" width="14" height="15" rx="6" fill="#f08a24"/><rect x="60" y="80" width="14" height="15" rx="6" fill="#f08a24"/>' +
                '<rect x="14" y="16" width="72" height="72" rx="24" fill="#ffa947"/>' +
                eyes([[29, 44, 9], [50, 36, 11], [71, 44, 9]]) + cheeks(60, 26, 74) + openSmile(50, 60, 14, 16) +
                '<rect x="44" y="60" width="6" height="6" rx="1.5" fill="#fff"/>'
            )
        },
        {
            id: 'ollie',
            name: 'Ollie',
            voice: 340,
            art: svg(
                '<path d="M22 60 Q20 92 8 88 M40 66 Q40 98 30 94 M60 66 Q60 98 70 94 M78 60 Q80 92 92 88" fill="none" stroke="#3a9be8" stroke-width="11" stroke-linecap="round"/>' +
                '<path d="M12 50 C12 24 28 8 50 8 C72 8 88 24 88 50 C88 70 72 76 50 76 C28 76 12 70 12 50 Z" fill="#5bb8ff"/>' +
                '<circle cx="28" cy="24" r="4" fill="#9ad6ff"/><circle cx="38" cy="16" r="3" fill="#9ad6ff"/>' +
                eyes([[36, 42, 12], [64, 42, 12]]) + cheeks(58, 24, 76) + smile(50, 59, 9, 11)
            )
        },
        {
            id: 'dot',
            name: 'Dot',
            voice: 840,
            art: svg(
                '<path d="M50 5 L62 22 L82 17 L83 38 L97 52 L83 66 L82 86 L62 83 L50 97 L38 83 L18 86 L17 66 L3 52 L17 38 L18 17 L38 22 Z" fill="#ffdc4d" stroke="#ffdc4d" stroke-width="6" stroke-linejoin="round"/>' +
                '<circle cx="30" cy="30" r="3" fill="#f0a92e"/><circle cx="70" cy="30" r="3" fill="#f0a92e"/><circle cx="50" cy="22" r="3" fill="#f0a92e"/>' +
                eyes([[37, 48, 11], [63, 48, 11]]) + cheeks(62, 24, 76) + openSmile(50, 63, 10, 13)
            )
        },
        {
            id: 'wobble',
            name: 'King Wobble',
            voice: 220,
            isBoss: true,
            art: svg(
                '<path d="M8 66 C8 40 26 27 50 27 C74 27 92 40 92 66 C92 88 80 95 68 90 Q59 86 50 92 Q41 98 32 91 C18 96 8 88 8 66 Z" fill="#a579f2"/>' +
                '<ellipse cx="50" cy="80" rx="22" ry="9" fill="#c6a8ff"/>' +
                '<path d="M29 31 L26 7 L40 18 L50 3 L60 18 L74 7 L71 31 Q50 24 29 31 Z" fill="#ffd23f"/><circle cx="50" cy="20" r="4" fill="#ff5d7d"/>' +
                eyes([[34, 50, 12], [66, 50, 12]]) + cheeks(66, 20, 80) + openSmile(50, 63, 14, 14) +
                '<rect x="42" y="63" width="6" height="6" rx="1.5" fill="#fff"/><rect x="52" y="63" width="6" height="6" rx="1.5" fill="#fff"/>'
            )
        }
    ];

    const flame = (x, y, size) => (
        `<g class="ship-flame"><path d="M${x - size} ${y} Q${x} ${y + size * 3.4} ${x + size} ${y} Z" fill="#ff9f1c"/>` +
        `<path d="M${x - size * 0.5} ${y} Q${x} ${y + size * 2} ${x + size * 0.5} ${y} Z" fill="#ffe66d"/></g>`
    );

    const ships = [
        {
            id: 'rocket',
            name: 'Rocket',
            art: svg(
                flame(50, 80, 11) +
                '<path d="M30 52 L10 78 Q9 84 16 83 L34 78 Z M70 52 L90 78 Q91 84 84 83 L66 78 Z" fill="#e23e57"/>' +
                '<path d="M50 3 C68 18 74 40 70 80 H30 C26 40 32 18 50 3 Z" fill="#fff"/>' +
                '<path d="M50 3 C59 10 65 19 68 30 H32 C35 19 41 10 50 3 Z" fill="#ff5d73"/>' +
                '<rect x="30" y="72" width="40" height="9" rx="4" fill="#c9d3ea"/>' +
                '<circle cx="50" cy="49" r="13" fill="#2b3a7a"/><circle cx="50" cy="49" r="9" fill="#7fd8ff"/><circle cx="46" cy="45" r="3" fill="#fff"/>'
            )
        },
        {
            id: 'saucer',
            name: 'Saucer',
            art: svg(
                flame(32, 72, 7) + flame(68, 72, 7) +
                '<path d="M26 48 C26 20 74 20 74 48 Z" fill="#c8f3ff" opacity="0.9"/>' +
                '<circle cx="50" cy="40" r="11" fill="#7ed957"/><circle cx="46" cy="38" r="2.4" fill="#1b1b3a"/><circle cx="54" cy="38" r="2.4" fill="#1b1b3a"/>' +
                '<path d="M45 43 Q50 48 55 43" fill="none" stroke="#1b1b3a" stroke-width="2" stroke-linecap="round"/>' +
                '<ellipse cx="50" cy="59" rx="46" ry="17" fill="#2ec4b6"/><ellipse cx="50" cy="53" rx="34" ry="8" fill="#7be8dd"/>' +
                '<circle cx="18" cy="61" r="4" fill="#ffd23f"/><circle cx="39" cy="68" r="4" fill="#ff5d73"/><circle cx="61" cy="68" r="4" fill="#ffd23f"/><circle cx="82" cy="61" r="4" fill="#ff5d73"/>'
            )
        },
        {
            id: 'kitty',
            name: 'Kitty',
            art: svg(
                flame(50, 82, 10) +
                '<path d="M16 60 Q2 72 8 86 L28 78 Z M84 60 Q98 72 92 86 L72 78 Z" fill="#8e6be0"/>' +
                '<path d="M18 46 L18 9 Q19 5 23 8 L42 24 H58 L77 8 Q81 5 82 9 L82 46 C84 72 70 84 50 84 C30 84 16 72 18 46 Z" fill="#b79cff"/>' +
                '<path d="M25 18 L36 28 L25 34 Z M75 18 L64 28 L75 34 Z" fill="#ff9ecb"/>' +
                '<circle cx="36" cy="48" r="7" fill="#1b1b3a"/><circle cx="64" cy="48" r="7" fill="#1b1b3a"/><circle cx="38" cy="45" r="2.4" fill="#fff"/><circle cx="66" cy="45" r="2.4" fill="#fff"/>' +
                '<path d="M46 58 H54 L50 63 Z" fill="#ff7aa8"/><path d="M50 63 Q46 70 40 66 M50 63 Q54 70 60 66" fill="none" stroke="#1b1b3a" stroke-width="2.5" stroke-linecap="round"/>' +
                '<path d="M10 56 L26 59 M10 67 L26 65 M90 56 L74 59 M90 67 L74 65" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'
            )
        },
        {
            id: 'classic',
            name: 'Classic',
            art: '<img class="classic-ship" src="ship.png" alt="" draggable="false">'
        }
    ];

    const starShape = 'M50 6 L63 36 L95 39 L71 61 L78 93 L50 76 L22 93 L29 61 L5 39 L37 36 Z';

    const icons = {
        star: svg(`<path d="${starShape}" fill="#ffd23f" stroke="#ffd23f" stroke-width="6" stroke-linejoin="round"/>`),
        heart: svg('<path d="M50 88 C10 60 6 40 12 27 C20 10 41 11 50 29 C59 11 80 10 88 27 C94 40 90 60 50 88 Z" fill="#ff5d73"/><ellipse cx="28" cy="33" rx="7" ry="9" fill="#ffb3bd" transform="rotate(30 28 33)"/>'),
        rapid: svg('<path d="M58 6 L22 56 H46 L40 94 L78 42 H54 Z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>'),
        spread: svg('<circle cx="50" cy="28" r="17" fill="#fff"/><circle cx="24" cy="66" r="17" fill="#fff"/><circle cx="76" cy="66" r="17" fill="#fff"/>'),
        shield: svg('<path d="M50 8 L86 20 V48 C86 72 70 86 50 94 C30 86 14 72 14 48 V20 Z" fill="#fff"/><path d="M50 20 L74 28 V48 C74 65 64 75 50 82 Z" fill="#a8dcff"/>'),
        rainbow: svg(['#ff5d73', '#ff9f1c', '#ffe14d', '#5fd068', '#4db5ff'].map((color, i) => (
            `<path d="M${10 + i * 7} 74 A${40 - i * 7} ${40 - i * 7} 0 0 1 ${90 - i * 7} 74" fill="none" stroke="${color}" stroke-width="7.5"/>`
        )).join('') + '<circle cx="16" cy="76" r="11" fill="#fff"/><circle cx="30" cy="78" r="9" fill="#fff"/><circle cx="84" cy="76" r="11" fill="#fff"/><circle cx="70" cy="78" r="9" fill="#fff"/>'),
        soundOn: svg('<path d="M12 38 H30 L52 18 V82 L30 62 H12 Z" fill="#fff"/><path d="M64 36 Q74 50 64 64 M76 24 Q96 50 76 76" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>'),
        soundOff: svg('<path d="M12 38 H30 L52 18 V82 L30 62 H12 Z" fill="#fff"/><path d="M66 38 L90 62 M90 38 L66 62" stroke="#ff8f9d" stroke-width="9" stroke-linecap="round"/>'),
        pause: svg('<rect x="24" y="18" width="19" height="64" rx="6" fill="#fff"/><rect x="57" y="18" width="19" height="64" rx="6" fill="#fff"/>')
    };

    return { pals, ships, icons };
})();
