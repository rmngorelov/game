// Every sound and all of the music is made on the fly with the Web Audio API,
// so there is nothing to download.
const createSoundBox = () => {
    // Volume Constants
    const SOUND_VOLUME = 0.9;
    const MUSIC_VOLUME = 0.34;
    const FADE_TIME = 0.08;

    // Music Constants
    const STEPS_PER_BAR = 16;
    const LOOK_AHEAD = 0.22;
    const OPEN_FILTER = 16000;
    const MUFFLED_FILTER = 520;
    const LEAD_INTENSITY = 2;
    const FULL_INTENSITY = 4;

    // Crystals picked up in quick succession climb this scale
    const CRYSTAL_SCALE = [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637];

    // Notes are MIDI numbers. Each bar has 16 steps.
    // bass: r = root, f = fifth, o = octave. arp: which note of the chord to play.
    // lead: [step, note, how many steps it lasts] for each bar.
    const MINOR = [0, 3, 7, 12];
    const MAJOR = [0, 4, 7, 12];
    const songs = {
        menu: {
            tempo: 92,
            chords: [[45, MINOR], [41, MAJOR], [48, MAJOR], [43, MAJOR]],
            bass: 'r.......r.....f.',
            arp: '0.1.2.3.2.1.2.1.',
            kick: '................',
            snare: '................',
            hat: '....x.......x...',
            lead: []
        },
        battle: {
            tempo: 124,
            chords: [[45, MINOR], [41, MAJOR], [48, MAJOR], [43, MAJOR], [45, MINOR], [41, MAJOR], [48, MAJOR], [43, MAJOR]],
            bass: 'r.r.o.r.r.r.o.f.',
            arp: '0123210301232123',
            kick: 'x.......x.x.....',
            snare: '....x.......x...',
            hat: '..x...x...x...x.',
            lead: [
                [[0, 76, 4], [6, 74, 2], [8, 72, 4], [12, 69, 4]],
                [[0, 72, 4], [4, 69, 2], [6, 72, 2], [8, 77, 6], [14, 76, 2]],
                [[0, 79, 4], [4, 76, 4], [8, 72, 4], [12, 74, 2], [14, 76, 2]],
                [[0, 74, 8], [8, 71, 4], [12, 67, 4]],
                [[0, 76, 4], [4, 81, 4], [8, 79, 2], [10, 76, 4], [14, 74, 2]],
                [[0, 72, 4], [4, 74, 2], [6, 72, 2], [8, 69, 8]],
                [[0, 67, 2], [2, 72, 2], [4, 76, 4], [8, 79, 4], [12, 76, 4]],
                [[0, 74, 4], [4, 76, 2], [6, 74, 2], [8, 71, 4], [12, 74, 4]]
            ]
        },
        boss: {
            tempo: 148,
            chords: [[40, MINOR], [40, MINOR], [36, MAJOR], [38, MAJOR], [40, MINOR], [40, MINOR], [41, MAJOR], [47, MAJOR]],
            bass: 'r.rrr.rrr.rrr.of',
            arp: '0.3.2.3.0.3.2.1.',
            kick: 'x...x...x...x.x.',
            snare: '....x.......x..x',
            hat: 'x.x.x.x.x.x.x.x.',
            lead: [
                [[0, 76, 2], [3, 76, 2], [6, 79, 2], [8, 78, 4], [12, 76, 4]],
                [[0, 71, 2], [3, 71, 2], [6, 74, 2], [8, 76, 8]],
                [[0, 72, 2], [3, 72, 2], [6, 76, 2], [8, 79, 4], [12, 76, 4]],
                [[0, 74, 4], [4, 78, 4], [8, 81, 8]],
                [[0, 83, 2], [3, 83, 2], [6, 81, 2], [8, 79, 4], [12, 76, 4]],
                [[0, 79, 2], [3, 78, 2], [6, 76, 2], [8, 71, 8]],
                [[0, 77, 4], [4, 76, 4], [8, 77, 4], [12, 81, 4]],
                [[0, 75, 8], [8, 78, 4], [12, 71, 4]]
            ]
        }
    };

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const lastPlayed = {};
    const music = { song: null, bar: 0, step: 0, nextStepAt: 0, intensity: 0 };
    let context = null;
    let soundBus = null;
    let musicBus = null;
    let musicFilter = null;
    let noiseBuffer = null;
    let crystalStep = 0;
    let isMuted = false;
    let isMusicOn = true;
    let isMuffled = false;

    // ====================================
    // Setup
    // ====================================

    function wake() {
        // Browsers keep sound off until a tap or key press, and again after switching apps
        if (!AudioContextClass) return;
        if (!context) createContext();
        if (context.state !== 'running') {
            context.resume().catch(() => {
                console.log('Sound is waiting for the first tap or key press');
            });
        }
    }

    function createContext() {
        context = new AudioContextClass();

        // The limiter stops a screen full of explosions from distorting
        const limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.ratio.value = 12;
        limiter.connect(context.destination);

        // The first tap can be heard at once, and the music fades in from silence
        soundBus = context.createGain();
        soundBus.gain.value = isMuted ? 0 : SOUND_VOLUME;
        soundBus.connect(limiter);
        musicFilter = context.createBiquadFilter();
        musicFilter.type = 'lowpass';
        musicFilter.connect(limiter);
        musicBus = context.createGain();
        musicBus.gain.value = 0;
        musicBus.connect(musicFilter);

        noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        applyVolume();
    }

    function applyVolume() {
        if (!context) return;

        const now = context.currentTime;
        soundBus.gain.setTargetAtTime(isMuted ? 0 : SOUND_VOLUME, now, FADE_TIME);
        musicBus.gain.setTargetAtTime(isMuted || !isMusicOn ? 0 : MUSIC_VOLUME, now, FADE_TIME);
        musicFilter.frequency.setTargetAtTime(isMuffled ? MUFFLED_FILTER : OPEN_FILTER, now, FADE_TIME);
    }

    // ====================================
    // Building Blocks
    // ====================================

    function shapeVolume(gain, start, time, volume, attack) {
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + time);
    }

    function playTone({ type = 'square', from, to = from, time = 0.1, volume = 0.1, delay = 0, attack = 0.005, at = null, bus = soundBus }) {
        const start = at === null ? context.currentTime + delay : at;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, start);
        if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + time);
        shapeVolume(gain, start, time, volume, attack);
        oscillator.connect(gain).connect(bus);
        oscillator.start(start);
        oscillator.stop(start + time + 0.02);
    }

    function playNoise({ filter = 'lowpass', from, to = from, time = 0.1, volume = 0.1, delay = 0, at = null, bus = soundBus }) {
        const start = at === null ? context.currentTime + delay : at;
        const source = context.createBufferSource();
        const shaper = context.createBiquadFilter();
        const gain = context.createGain();
        source.buffer = noiseBuffer;
        source.loop = true;
        shaper.type = filter;
        shaper.frequency.setValueAtTime(from, start);
        if (to !== from) shaper.frequency.exponentialRampToValueAtTime(to, start + time);
        shapeVolume(gain, start, time, volume, 0.004);
        source.connect(shaper).connect(gain).connect(bus);
        source.start(start, Math.random() * 0.5);
        source.stop(start + time + 0.02);
    }

    function playNotes(notes, { gap = 0.08, time = 0.14, volume = 0.1, type = 'square' } = {}) {
        notes.forEach((note, i) => playTone({ type, from: note, time, volume, delay: i * gap }));
    }

    // Wraps a sound so that it stays quiet when it should, and never piles up on itself
    const makeSound = (name, play, shortestGap = 0) => (...details) => {
        if (!context || isMuted || context.state !== 'running') return;

        const now = context.currentTime;
        if (now - (lastPlayed[name] || -1) < shortestGap) return;
        lastPlayed[name] = now;
        play(...details);
    };

    // ====================================
    // Sounds
    // ====================================

    function playCrystal() {
        const isQuick = context.currentTime - (lastPlayed.crystalRun || -1) < 0.45;
        crystalStep = isQuick ? Math.min(crystalStep + 1, CRYSTAL_SCALE.length - 1) : 0;
        lastPlayed.crystalRun = context.currentTime;
        playTone({ type: 'triangle', from: CRYSTAL_SCALE[crystalStep], time: 0.12, volume: 0.16 });
        playTone({ type: 'sine', from: CRYSTAL_SCALE[crystalStep] * 2, time: 0.1, volume: 0.05, delay: 0.03 });
    }

    function playPop(streak) {
        // The pitch climbs with the combo
        const base = 210 * 2 ** (Math.min(streak, 40) / 40);
        playTone({ from: base * 2.2, to: base * 0.7, time: 0.11, volume: 0.1 });
        playNoise({ from: 2600, to: 300, time: 0.1, volume: 0.16 });
    }

    function playBoom(size) {
        playNoise({ from: 1400, to: 70, time: 0.32 * size, volume: 0.3 });
        playTone({ type: 'sine', from: 150, to: 38, time: 0.3 * size, volume: 0.34 });
    }

    function playBeam(time) {
        [55, 55.7, 110.4].forEach(note => playTone({ type: 'sawtooth', from: note, to: note * 1.25, time, volume: 0.1, attack: 0.06 }));
        playNoise({ filter: 'bandpass', from: 700, to: 2600, time, volume: 0.13 });
        playTone({ from: 220, to: 1760, time: 0.22, volume: 0.09 });
    }

    function playGlitch() {
        for (let i = 0; i < 6; i++) {
            playTone({ from: 180 + Math.random() * 1500, time: 0.035, volume: 0.07, delay: i * 0.035 });
        }
    }

    function playUfo() {
        for (let i = 0; i < 6; i++) {
            playTone({ type: 'sine', from: i % 2 ? 940 : 620, to: i % 2 ? 620 : 940, time: 0.16, volume: 0.07, delay: i * 0.15 });
        }
    }

    const sounds = {
        // Ship
        shoot: makeSound('shoot', () => playTone({ from: 760 + Math.random() * 60, to: 210, time: 0.06, volume: 0.026 }), 0.09),
        dash: makeSound('dash', () => {
            playNoise({ filter: 'bandpass', from: 500, to: 3200, time: 0.18, volume: 0.2 });
            playTone({ type: 'sine', from: 190, to: 620, time: 0.15, volume: 0.1 });
        }),
        beam: makeSound('beam', playBeam),
        beamReady: makeSound('beamReady', () => playNotes([392, 587, 784, 1175], { gap: 0.06, time: 0.16, volume: 0.09 })),
        block: makeSound('block', () => playNotes([880, 1319], { gap: 0.05, time: 0.2, volume: 0.15, type: 'triangle' })),
        hurt: makeSound('hurt', () => {
            playTone({ type: 'sawtooth', from: 330, to: 55, time: 0.36, volume: 0.2 });
            playNoise({ from: 1600, to: 90, time: 0.32, volume: 0.28 });
        }),
        shipDown: makeSound('shipDown', () => {
            playTone({ type: 'sawtooth', from: 460, to: 36, time: 1.2, volume: 0.2 });
            playBoom(3);
        }),

        // Aliens
        hit: makeSound('hit', () => playNoise({ filter: 'bandpass', from: 2400, to: 1300, time: 0.035, volume: 0.1 }), 0.05),
        pop: makeSound('pop', playPop, 0.035),
        armour: makeSound('armour', () => playNotes([1240, 830, 1660], { gap: 0.03, time: 0.12, volume: 0.07 })),
        alienShoot: makeSound('alienShoot', () => playTone({ from: 460, to: 150, time: 0.1, volume: 0.045 }), 0.06),
        aim: makeSound('aim', () => playNotes([1100, 1100], { gap: 0.13, time: 0.06, volume: 0.05 }), 0.1),
        warn: makeSound('warn', () => playTone({ from: 280, to: 660, time: 0.2, volume: 0.06 }), 0.1),
        ufo: makeSound('ufo', playUfo),
        shiny: makeSound('shiny', () => playNotes([1319, 1568, 2093, 2637, 3136], { gap: 0.06, time: 0.2, volume: 0.1, type: 'triangle' })),
        boom: makeSound('boom', () => playBoom(1), 0.08),

        // Bosses
        bossShoot: makeSound('bossShoot', () => playTone({ type: 'sawtooth', from: 340, to: 80, time: 0.18, volume: 0.1 }), 0.08),
        bigBoom: makeSound('bigBoom', () => playBoom(2.2), 0.2),
        column: makeSound('column', () => {
            playNoise({ from: 4200, to: 160, time: 0.32, volume: 0.24 });
            playTone({ type: 'sawtooth', from: 180, to: 60, time: 0.3, volume: 0.12 });
        }, 0.1),
        glitch: makeSound('glitch', playGlitch, 0.1),
        enrage: makeSound('enrage', () => playNotes([110, 104, 98, 147], { gap: 0.11, time: 0.2, volume: 0.16, type: 'sawtooth' })),
        bossDown: makeSound('bossDown', () => playNotes([523, 494, 440, 392, 330, 262, 196], { gap: 0.11, time: 0.2, volume: 0.1, type: 'sawtooth' })),

        // Rewards
        crystal: makeSound('crystal', playCrystal, 0.03),
        powerUp: makeSound('powerUp', () => playNotes([523, 659, 784, 1047], { gap: 0.055, volume: 0.09 })),
        combo: makeSound('combo', tier => playNotes([1, 1.5].map(step => 440 * 2 ** (tier / 6) * step), { gap: 0.06, volume: 0.08 })),
        closeCall: makeSound('closeCall', () => playTone({ type: 'sine', from: 1250, to: 2300, time: 0.08, volume: 0.12 }), 0.06),
        waveClear: makeSound('waveClear', () => playNotes([523, 659, 784, 1047, 784, 1047], { gap: 0.085, time: 0.16, volume: 0.09 })),
        mission: makeSound('mission', () => playNotes([784, 988, 1175, 1568], { gap: 0.09, time: 0.2, volume: 0.12, type: 'triangle' })),
        purchase: makeSound('purchase', () => playNotes([392, 523, 659, 784, 1047, 1319], { gap: 0.07, time: 0.22, volume: 0.09 })),
        gameOver: makeSound('gameOver', () => playNotes([392, 330, 262, 220], { gap: 0.2, time: 0.32, volume: 0.12, type: 'triangle' })),
        newBest: makeSound('newBest', () => playNotes([523, 523, 523, 784, 659, 784, 1047], { gap: 0.11, time: 0.24, volume: 0.1 })),

        // Menus
        tick: makeSound('tick', () => playTone({ from: 660, to: 880, time: 0.04, volume: 0.05 }), 0.03),
        denied: makeSound('denied', () => playNotes([170, 140], { gap: 0.09, time: 0.1, volume: 0.09 }))
    };

    // ====================================
    // Music
    // ====================================

    const toPitch = (note) => 440 * 2 ** ((note - 69) / 12);

    function playMusic(name) {
        const song = songs[name] || null;
        if (song === music.song) return;
        Object.assign(music, { song, bar: 0, step: 0, nextStepAt: 0 });
    }

    function updateMusic() {
        // Called every frame, so the music stops by itself when the tab is hidden
        if (!context || context.state !== 'running' || !music.song || isMuted || !isMusicOn) return;

        const now = context.currentTime;
        if (music.nextStepAt < now) music.nextStepAt = now + 0.05;
        while (music.nextStepAt < now + LOOK_AHEAD) {
            playStep(music.song, music.bar, music.step, music.nextStepAt);
            music.nextStepAt += 60 / music.song.tempo / 4;
            music.step += 1;
            if (music.step === STEPS_PER_BAR) {
                music.step = 0;
                music.bar += 1;
            }
        }
    }

    function playStep(song, bar, step, at) {
        const [root, chord] = song.chords[bar % song.chords.length];
        const stepTime = 60 / song.tempo / 4;
        const play = (note, options) => playTone({ from: toPitch(note), at, bus: musicBus, ...options });
        const hit = (pattern) => pattern[step] === 'x';

        const bass = { r: root, f: root + 7, o: root + 12 }[song.bass[step]];
        if (bass) {
            play(bass, { type: 'triangle', time: stepTime * 1.8, volume: 0.42 });
            play(bass, { type: 'sawtooth', time: stepTime * 1.2, volume: 0.07 });
        }

        const arp = song.arp[step];
        if (arp !== '.') play(root + 24 + chord[Number(arp)], { time: stepTime * 0.9, volume: 0.055 });

        if (hit(song.kick)) playTone({ type: 'sine', from: 160, to: 42, time: 0.14, volume: 0.6, at, bus: musicBus });
        if (hit(song.snare)) playNoise({ filter: 'highpass', from: 1700, time: 0.12, volume: 0.2, at, bus: musicBus });
        if (hit(song.hat)) playNoise({ filter: 'highpass', from: 7500, time: 0.035, volume: 0.1, at, bus: musicBus });
        if (music.intensity >= FULL_INTENSITY && step % 2 === 1) {
            playNoise({ filter: 'highpass', from: 8500, time: 0.025, volume: 0.06, at, bus: musicBus });
        }

        // The tune joins in once a combo gets going, and drops out now and then to stay fresh
        const isTuneTurn = song === songs.boss || music.intensity >= LEAD_INTENSITY || bar % 16 >= 8;
        const tune = song.lead.length > 0 && isTuneTurn ? song.lead[bar % song.lead.length] : [];
        tune.filter(([start]) => start === step).forEach(([, note, length]) => {
            play(note, { time: stepTime * length * 0.95, volume: 0.1, attack: 0.012 });
            if (music.intensity >= FULL_INTENSITY) play(note + 12, { type: 'triangle', time: stepTime * length * 0.9, volume: 0.07 });
        });
    }

    return {
        ...sounds,
        wake,
        playMusic,
        updateMusic,
        setIntensity: (intensity) => {
            music.intensity = intensity;
        },
        setMuffled: (muffled) => {
            isMuffled = muffled;
            applyVolume();
        },
        setMuted: (muted) => {
            isMuted = muted;
            applyVolume();
        },
        setMusicOn: (musicOn) => {
            isMusicOn = musicOn;
            applyVolume();
        }
    };
};
