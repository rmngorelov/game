// Small tools shared by the other files.
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

const between = (min, max) => min + Math.random() * (max - min);

const pickFrom = (list, random = Math.random) => list[Math.floor(random() * list.length)];

// Written out by hand, because the arcade font has no letters for other number styles
const formatNumber = (number) => String(Math.round(number)).replace(/\B(?=(\d{3})+$)/g, ',');

// The same seed always gives the same numbers, which is how everybody gets the same daily run
const createRandom = (seed) => {
    let state = seed | 0;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let value = Math.imul(state ^ (state >>> 15), 1 | state);
        value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
};
