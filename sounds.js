// Small synthesised sound effects. Nothing to download, and gentler than recorded blasts.
const createSoundBox = () => {
    const MASTER_VOLUME = 0.5;

    let context = null;
    let output = null;
    let isMuted = false;

    function getContext() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;

        if (!context) {
            context = new AudioContextClass();
            output = context.createGain();
            output.gain.value = MASTER_VOLUME;
            output.connect(context.destination);
        }

        // Browsers suspend audio until a tap or key press, and again after switching apps
        if (context.state !== 'running') {
            context.resume().catch(() => {
                console.log('Sound is waiting for the first tap or key press');
            });
        }

        return context;
    }

    function playTone({ from, to = from, duration = 0.12, delay = 0, volume = 0.2, type = 'sine' }) {
        if (isMuted) return;

        const audio = getContext();
        if (!audio) return;

        const start = audio.currentTime + delay;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, start);
        oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

        oscillator.connect(gain).connect(output);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.02);
    }

    function playNotes(notes, { gap, duration, volume, type }) {
        notes.forEach((note, i) => playTone({ from: note, duration, delay: i * gap, volume, type }));
    }

    return {
        setMuted: (muted) => {
            isMuted = muted;
        },
        bubble: () => playTone({ from: 380, to: 760, duration: 0.08, volume: 0.05 }),
        bump: () => playTone({ from: 300, to: 420, duration: 0.09, volume: 0.12, type: 'triangle' }),
        pop: (voice) => {
            playTone({ from: voice, to: voice * 1.9, duration: 0.11, volume: 0.22, type: 'triangle' });
            playTone({ from: voice * 1.5, to: voice * 2.4, duration: 0.12, delay: 0.09, volume: 0.14 });
        },
        giggle: (voice) => {
            [1, 1.25, 1.1, 1.4].forEach((step, i) => (
                playTone({ from: voice * step, to: voice * step * 1.2, duration: 0.09, delay: i * 0.1, volume: 0.2, type: 'triangle' })
            ));
        },
        star: () => playNotes([988, 1319], { gap: 0.07, duration: 0.16, volume: 0.12 }),
        powerUp: () => playNotes([523, 659, 784, 1047], { gap: 0.07, duration: 0.16, volume: 0.15, type: 'triangle' }),
        oops: () => playTone({ from: 420, to: 160, duration: 0.32, volume: 0.2, type: 'triangle' }),
        notYet: () => playTone({ from: 260, to: 220, duration: 0.12, volume: 0.12, type: 'triangle' }),
        wave: () => playNotes([392, 523, 659], { gap: 0.1, duration: 0.2, volume: 0.15, type: 'triangle' }),
        rainbow: () => playNotes([523, 587, 659, 784, 880, 1047, 1319], { gap: 0.06, duration: 0.28, volume: 0.14 }),
        finish: () => playNotes([523, 659, 784, 659, 784, 1047], { gap: 0.13, duration: 0.28, volume: 0.17, type: 'triangle' })
    };
};
