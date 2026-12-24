// ============================================================
//  FULL VIRTUAL PIANO — 33 instruments + 50 songs
//  Pure HTML/CSS/JS · Web Audio API · Web MIDI · MIDI export
// ============================================================

let ctx = null, masterGain = null, reverbSend = null, reverbReturn = null;
let viewOctave = 3;
const OCTAVES_VISIBLE = 4;
let sustainOn = false, showLabels = true;
let currentInstrument = 'piano';
const activeNotes = new Map();
const sustainedKeys = new Set();
const activePointers = new Map();
const midiActive = new Map();
const pressedChars = new Set();

let recording = false, recordStartTime = 0, recordedNotes = [];
let activeRecordedNotes = new Map();
let playingBack = false, playbackTimers = [];

let songPlaying = false, songTimeouts = [], currentSongName = '';

const midiToElement = new Map();
const KEY_SEMITONES = { 'z': 0, 's': 1, 'x': 2, 'd': 3, 'c': 4, 'v': 5, 'g': 6, 'b': 7, 'h': 8, 'n': 9, 'j': 10, 'm': 11, 'q': 12, '2': 13, 'w': 14, '3': 15, 'e': 16, 'r': 17, '5': 18, 't': 19, '6': 20, 'y': 21, '7': 22, 'u': 23, 'i': 24 };
const WHITE_OFFSETS = [0, 2, 4, 5, 7, 9, 11];
const WHITE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const BLACK_OFFSETS = [1, 3, 6, 8, 10];
const BLACK_AFTER = [0, 1, 3, 4, 5];

const $ = id => document.getElementById(id);
const piano = $('piano'), instrumentSel = $('instrument');
const volumeSlider = $('volume'), reverbSlider = $('reverb'), velocitySlider = $('velocity');
const octDownBtn = $('octDown'), octUpBtn = $('octUp'), octLabel = $('octLabel');
const sustainBtn = $('sustainBtn'), labelsBtn = $('labelsBtn');
const recordBtn = $('recordBtn'), stopRecBtn = $('stopRecBtn'), playBtn = $('playBtn');
const exportMidiBtn = $('exportMidiBtn'), clearRecBtn = $('clearRecBtn'), panicBtn = $('panicBtn');
const midiStatus = $('midiStatus');
const songSelect = $('songSelect'), playSongBtn = $('playSongBtn'), stopSongBtn = $('stopSongBtn'), songInfo = $('songInfo');

// ============================================================
//  AUDIO CONTEXT + REVERB
// ============================================================

function initAudio() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = parseFloat(volumeSlider.value);
    masterGain.connect(ctx.destination);

    const reverbConvolver = ctx.createConvolver();
    reverbConvolver.buffer = generateImpulse(2.0, 2.5);
    reverbSend = ctx.createGain();
    reverbSend.gain.value = parseFloat(reverbSlider.value);
    reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.5;
    reverbSend.connect(reverbConvolver);
    reverbConvolver.connect(reverbReturn);
    reverbReturn.connect(masterGain);
}

function generateImpulse(duration, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
        }
    }
    return impulse;
}

// ============================================================
//  SYNTH ENGINES
// ============================================================

function fadeOut(gain, oscs, fade) {
    const now = ctx.currentTime;
    try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + fade);
    } catch (_) { }
    setTimeout(() => {
        oscs.forEach(o => { try { o.stop(); } catch (_) { } try { o.disconnect(); } catch (_) { } });
        try { gain.disconnect(); } catch (_) { }
    }, (fade + 0.15) * 1000);
}

function synthHarmonic(c, freq, vel) {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.connect(masterGain); out.connect(reverbSend);
    const [a, d, s, r] = c.env;
    const peak = vel * 0.55;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(peak, now + a);
    out.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * s), now + a + d);
    out.gain.exponentialRampToValueAtTime(0.0001, now + a + d + r + 1.5);

    const oscs = c.partials.map(([ratio, gain]) => {
        const osc = ctx.createOscillator();
        osc.type = c.wave || 'sine';
        osc.frequency.value = freq * ratio;
        const g = ctx.createGain();
        g.gain.value = gain;
        osc.connect(g).connect(out);
        osc.start(now);
        osc.stop(now + a + d + r + 1.6);
        return osc;
    });

    if (c.tremolo) {
        const [tf, td] = c.tremolo;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = tf;
        const lg = ctx.createGain();
        lg.gain.value = td * peak;
        lfo.connect(lg); lg.connect(out.gain);
        lfo.start(now); lfo.stop(now + a + d + r + 1.6);
        oscs.push(lfo);
    }
    return { release: (f = 0.1) => fadeOut(out, oscs, f) };
}

function synthFM(c, freq, vel) {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.connect(masterGain); out.connect(reverbSend);
    const [a, d, s, r] = c.env;
    const peak = vel * 0.55;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(peak, now + a);
    out.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * s), now + a + d);
    out.gain.exponentialRampToValueAtTime(0.0001, now + a + d + r + 1.5);

    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.value = freq;
    const modulator = ctx.createOscillator();
    modulator.type = 'sine';
    modulator.frequency.value = freq * c.modRatio;
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(freq * c.modIndex, now);
    modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.05), now + a + d);
    modulator.connect(modGain).connect(carrier.frequency);
    carrier.connect(out);
    carrier.start(now); modulator.start(now);
    carrier.stop(now + a + d + r + 1.6); modulator.stop(now + a + d + r + 1.6);
    return { release: (f = 0.1) => fadeOut(out, [carrier, modulator], f) };
}

function synthSaw(c, freq, vel) {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.connect(masterGain); out.connect(reverbSend);
    const [a, d, s, r] = c.env;
    const peak = vel * 0.45;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(peak, now + a);
    out.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * s), now + a + d);
    out.gain.exponentialRampToValueAtTime(0.0001, now + a + d + r + 1.5);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(8000, freq * (c.filterFreq || 5));
    filter.Q.value = c.filterQ || 1;
    if (c.filterEnv) {
        filter.frequency.setValueAtTime(Math.min(12000, freq * (c.filterFreq || 5) * 2), now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(200, freq * (c.filterFreq || 5) * 0.3), now + a + d + 0.3);
    }
    filter.connect(out);

    const oscs = [];
    const num = c.numOscs || 1, detune = c.detune || 0;
    for (let i = 0; i < num; i++) {
        const osc = ctx.createOscillator();
        osc.type = c.wave || 'sawtooth';
        const det = (i - (num - 1) / 2) * detune;
        osc.frequency.value = freq * (1 + det);
        const g = ctx.createGain();
        g.gain.value = 1 / Math.sqrt(num);
        osc.connect(g).connect(filter);
        osc.start(now);
        osc.stop(now + a + d + r + 1.6);
        oscs.push(osc);
    }
    return { release: (f = 0.1) => fadeOut(out, oscs, f) };
}

function synthSine(c, freq, vel) {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.connect(masterGain); out.connect(reverbSend);
    const [a, d, s, r] = c.env;
    const peak = vel * 0.5;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(peak, now + a);
    out.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * s), now + a + d);
    out.gain.exponentialRampToValueAtTime(0.0001, now + a + d + r + 1.5);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    if (c.pitchDrop) {
        osc.frequency.setValueAtTime(freq * (1 + c.pitchDrop), now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.05);
    }
    osc.connect(out);
    osc.start(now);
    osc.stop(now + a + d + r + 1.6);
    const oscs = [osc];

    if (c.vibrato) {
        const [vf, vd] = c.vibrato;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = vf;
        const lg = ctx.createGain();
        lg.gain.value = vd * freq;
        lfo.connect(lg).connect(osc.frequency);
        lfo.start(now); lfo.stop(now + a + d + r + 1.6);
        oscs.push(lfo);
    }
    if (c.noise) {
        const noise = ctx.createBufferSource();
        const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * c.noise;
        noise.buffer = buf;
        const ng = ctx.createGain();
        ng.gain.value = 0.3;
        noise.connect(ng).connect(out);
        noise.start(now); noise.stop(now + 3);
        oscs.push(noise);
    }
    return { release: (f = 0.1) => fadeOut(out, oscs, f) };
}

function synthPluck(c, freq, vel) {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.connect(masterGain); out.connect(reverbSend);
    const [a, d, s, r] = c.env;
    const peak = vel * 0.55;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(peak, now + a);
    out.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * s), now + a + d);
    out.gain.exponentialRampToValueAtTime(0.0001, now + a + d + r + 1.5);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(8000, freq * (c.filterFreq || 6)), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.5), now + d + 0.2);
    filter.Q.value = c.filterQ || 2;
    filter.connect(out);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    osc.connect(filter);
    osc.start(now); osc.stop(now + a + d + r + 1.6);

    return { release: (f = 0.1) => fadeOut(out, [osc], f) };
}

function synthFormant(c, freq, vel) {
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.connect(masterGain); out.connect(reverbSend);
    const [a, d, s, r] = c.env;
    const peak = vel * 0.45;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(peak, now + a);
    out.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * s), now + a + d);
    out.gain.exponentialRampToValueAtTime(0.0001, now + a + d + r + 1.5);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    osc.start(now); osc.stop(now + a + d + r + 1.6);

    c.formants.forEach(([f, q]) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = f;
        bp.Q.value = q;
        osc.connect(bp).connect(out);
    });

    return { release: (f = 0.1) => fadeOut(out, [osc], f) };
}

// ============================================================
//  INSTRUMENT REGISTRY — 33 instruments
// ============================================================

const INST = {
    piano: { synth: 'harmonic', wave: 'sine', partials: [[1, 0.55], [2, 0.25], [3, 0.12], [4, 0.06], [1.004, 0.30]], env: [0.005, 0.12, 0.25, 3], label: '🎹 Grand Piano' },
    epiano: { synth: 'fm', modRatio: 14, modIndex: 3, env: [0.008, 0.3, 0.35, 2.5], label: '🎛 Electric Piano' },
    organ: { synth: 'harmonic', wave: 'square', partials: [[1, 0.5], [2, 0.3], [3, 0.2], [4, 0.1], [8, 0.05]], env: [0.02, 0.05, 0.8, 0.1], label: '🕹 Organ' },
    harpsichord: { synth: 'pluck', filterFreq: 8, filterQ: 1, env: [0.001, 0.25, 0.4, 0.2], label: '🎹 Harpsichord' },
    strings: { synth: 'saw', numOscs: 3, detune: 0.006, filterFreq: 6, filterQ: 1, env: [0.25, 0.1, 0.7, 0.3], label: '🎻 Strings' },
    synth: { synth: 'saw', numOscs: 2, detune: 0.008, filterFreq: 8, filterQ: 3, filterEnv: true, env: [0.01, 0.4, 0.4, 0.15], label: '⚡ Synth Lead' },
    bell: { synth: 'fm', modRatio: 3.5, modIndex: 4, env: [0.002, 0.3, 0.1, 3.5], label: '🔔 Bell' },
    guitar: { synth: 'pluck', filterFreq: 5, filterQ: 2, env: [0.002, 0.3, 0.5, 0.15], label: '🎸 Acoustic Guitar' },
    eguitar: { synth: 'saw', numOscs: 2, detune: 0.01, filterFreq: 3, filterQ: 5, env: [0.005, 0.2, 0.7, 0.15], label: '🎸 Electric Guitar' },
    bass: { synth: 'saw', numOscs: 2, detune: 0.005, filterFreq: 2, filterQ: 2, env: [0.005, 0.15, 0.4, 0.1], label: '🎸 Bass Guitar' },
    subbass: { synth: 'sine', env: [0.01, 0.2, 0.8, 0.1], label: '🔊 Sub Bass' },
    bass808: { synth: 'sine', pitchDrop: 0.5, env: [0.005, 0.5, 0.3, 0.4], label: '💥 808 Bass' },
    flute: { synth: 'sine', vibrato: [5, 0.004], noise: 0.05, env: [0.05, 0.1, 0.9, 0.15], label: '🪈 Flute' },
    clarinet: { synth: 'saw', numOscs: 1, wave: 'square', filterFreq: 3, filterQ: 1, env: [0.05, 0.1, 0.9, 0.15], label: '🎷 Clarinet' },
    trumpet: { synth: 'saw', numOscs: 2, detune: 0.002, filterFreq: 4, filterQ: 2, env: [0.03, 0.1, 0.9, 0.1], label: '🎺 Trumpet' },
    violin: { synth: 'saw', numOscs: 3, detune: 0.003, filterFreq: 5, filterQ: 2, env: [0.08, 0.1, 0.9, 0.2], label: '🎻 Violin' },
    cello: { synth: 'saw', numOscs: 3, detune: 0.003, filterFreq: 3, filterQ: 2, env: [0.12, 0.1, 0.9, 0.25], label: '🎻 Cello' },
    marimba: { synth: 'harmonic', wave: 'sine', partials: [[1, 1], [4, 0.3], [10, 0.05]], env: [0.002, 0.3, 0.1, 0.3], label: '🎵 Marimba' },
    xylophone: { synth: 'harmonic', wave: 'sine', partials: [[1, 1], [3, 0.3], [6, 0.1]], env: [0.001, 0.15, 0.05, 0.2], label: '🎵 Xylophone' },
    kalimba: { synth: 'harmonic', wave: 'sine', partials: [[1, 1], [5, 0.15], [10, 0.02]], env: [0.002, 0.5, 0.15, 0.5], label: '🎵 Kalimba' },
    vibraphone: { synth: 'harmonic', wave: 'sine', partials: [[1, 1], [4, 0.15], [10, 0.02]], env: [0.005, 0.8, 0.3, 1.0], tremolo: [5, 0.15], label: '🎵 Vibraphone' },
    musicbox: { synth: 'harmonic', wave: 'sine', partials: [[1, 1], [6, 0.2], [12, 0.05]], env: [0.001, 0.4, 0.1, 1.5], label: '🎵 Music Box' },
    glock: { synth: 'harmonic', wave: 'sine', partials: [[1, 1], [4, 0.4], [7, 0.1]], env: [0.001, 0.3, 0.1, 1.5], label: '🎵 Glockenspiel' },
    tubebell: { synth: 'fm', modRatio: 1.4, modIndex: 6, env: [0.005, 1.0, 0.05, 3.5], label: '🔔 Tubular Bell' },
    choir: { synth: 'formant', formants: [[700, 3], [1200, 2], [2600, 1]], env: [0.15, 0.1, 0.9, 0.3], label: '🎤 Choir' },
    pad: { synth: 'saw', numOscs: 5, detune: 0.01, filterFreq: 2, filterQ: 2, env: [0.5, 0.1, 0.9, 0.5], label: '🌈 Warm Pad' },
    pluck: { synth: 'saw', numOscs: 1, filterFreq: 10, filterQ: 8, filterEnv: true, env: [0.001, 0.2, 0, 0.15], label: '✨ Synth Pluck' },
    harp: { synth: 'pluck', filterFreq: 6, filterQ: 1, env: [0.001, 0.3, 0.5, 0.2], label: '🎵 Harp' },
    koto: { synth: 'pluck', filterFreq: 4, filterQ: 3, env: [0.001, 0.25, 0.4, 0.3], label: '🎵 Koto' },
    steeldrum: { synth: 'harmonic', wave: 'sine', partials: [[1, 1], [2, 0.5], [3, 0.2], [5, 0.1]], env: [0.002, 0.4, 0.2, 0.8], label: '🥁 Steel Drum' },
    whistle: { synth: 'sine', vibrato: [6, 0.008], env: [0.01, 0.1, 0.9, 0.1], label: '🎵 Whistle' },
    brass: { synth: 'saw', numOscs: 3, detune: 0.003, filterFreq: 3, filterQ: 3, env: [0.02, 0.1, 0.8, 0.15], label: '🎺 Brass Section' },
    voicepad: { synth: 'harmonic', wave: 'sine', partials: [[1, 1], [2, 0.3]], env: [0.3, 0.1, 0.9, 0.5], label: '🎤 Voice Pad' },
};

function createNote(name, freq, vel) {
    const c = INST[name] || INST.piano;
    switch (c.synth) {
        case 'harmonic': return synthHarmonic(c, freq, vel);
        case 'fm': return synthFM(c, freq, vel);
        case 'saw': return synthSaw(c, freq, vel);
        case 'sine': return synthSine(c, freq, vel);
        case 'pluck': return synthPluck(c, freq, vel);
        case 'formant': return synthFormant(c, freq, vel);
        default: return synthHarmonic(INST.piano, freq, vel);
    }
}

Object.entries(INST).forEach(([key, c]) => {
    const opt = document.createElement('option');
    opt.value = key; opt.textContent = c.label;
    instrumentSel.appendChild(opt);
});

// ============================================================
//  NOTE LIFECYCLE
// ============================================================

function freqFromMidi(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

function noteOn(keyId, midi, velocity, source, instrumentOverride) {
    if (!ctx) initAudio();
    if (ctx.state === 'suspended') ctx.resume();
    if (activeNotes.has(keyId)) forceRelease(keyId);

    const inst = instrumentOverride || currentInstrument;
    const note = createNote(inst, freqFromMidi(midi), velocity);
    activeNotes.set(keyId, { note, midi, source, instrument: inst, velocity });

    updateKeyVisual(midi, true);
    if (recording) {
        activeRecordedNotes.set(keyId, { note: midi, velocity, start: ctx.currentTime - recordStartTime, instrument: inst });
    }
}

function noteOff(keyId) {
    const data = activeNotes.get(keyId);
    if (!data) return;
    if (sustainOn) { sustainedKeys.add(keyId); if (recording) recordNoteEnd(keyId); return; }
    data.note.release();
    activeNotes.delete(keyId);
    updateKeyVisual(data.midi, false);
    if (recording) recordNoteEnd(keyId);
}

function forceRelease(keyId, fade = 0.1) {
    const data = activeNotes.get(keyId);
    if (!data) return;
    data.note.release(fade);
    activeNotes.delete(keyId);
    updateKeyVisual(data.midi, false);
}

function releaseAllSustained() {
    sustainedKeys.forEach(k => forceRelease(k, 0.12));
    sustainedKeys.clear();
}

function panic() {
    activeNotes.forEach((_, keyId) => forceRelease(keyId, 0.05));
    activeNotes.clear();
    sustainedKeys.clear();
    piano.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    if (playingBack) stopPlayback();
    if (songPlaying) stopSong();
}

// ============================================================
//  PIANO VIEW
// ============================================================

function buildPiano() {
    piano.innerHTML = ''; midiToElement.clear();
    const whiteCount = OCTAVES_VISIBLE * 7;
    const wW = 100 / whiteCount, bW = wW * 0.62;

    for (let o = 0; o < OCTAVES_VISIBLE; o++) {
        const oct = viewOctave + o;
        for (let s = 0; s < 7; s++) {
            const midi = (oct + 1) * 12 + WHITE_OFFSETS[s];
            const el = document.createElement('div');
            el.className = 'white-key';
            el.dataset.midi = midi;
            el.innerHTML = `<span class="note-name">${WHITE_NAMES[s]}${oct}</span><span class="kb-hint">${kbForSemitone(WHITE_OFFSETS[s] + o * 12) || ''}</span>`;
            piano.appendChild(el);
            midiToElement.set(midi, el);
        }
    }

    for (let o = 0; o < OCTAVES_VISIBLE; o++) {
        const oct = viewOctave + o;
        for (let b = 0; b < 5; b++) {
            const midi = (oct + 1) * 12 + BLACK_OFFSETS[b];
            const wIdx = o * 7 + BLACK_AFTER[b];
            const left = (wIdx + 1) * wW - bW / 2;
            const el = document.createElement('div');
            el.className = 'black-key';
            el.dataset.midi = midi;
            el.style.left = left + '%';
            el.style.width = bW + '%';
            el.innerHTML = `<span class="kb-hint">${kbForSemitone(BLACK_OFFSETS[b] + o * 12) || ''}</span>`;
            piano.appendChild(el);
            midiToElement.set(midi, el);
        }
    }
    piano.classList.toggle('hide-labels', !showLabels);
    octLabel.textContent = viewOctave;
}

function kbForSemitone(off) {
    for (const [k, v] of Object.entries(KEY_SEMITONES)) if (v === off) return k.toUpperCase();
    return null;
}

function updateKeyVisual(midi, on) {
    const el = midiToElement.get(midi);
    if (el) el.classList.toggle('active', on);
}

// ============================================================
//  POINTER INPUT
// ============================================================

function startPointerNote(el, e) {
    const midi = parseInt(el.dataset.midi);
    const rect = el.getBoundingClientRect();
    const yRatio = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const vel = 0.35 + yRatio * 0.65;
    const keyId = 'ptr-' + e.pointerId;
    noteOn(keyId, midi, vel, 'mouse');
    activePointers.set(e.pointerId, { el, midi, keyId });
}

function stopPointerNote(id) {
    const info = activePointers.get(id);
    if (!info) return;
    noteOff(info.keyId);
    activePointers.delete(id);
}

piano.addEventListener('pointerdown', e => {
    const el = e.target.closest('.white-key, .black-key');
    if (!el) return;
    e.preventDefault();
    startPointerNote(el, e);
});

document.addEventListener('pointermove', e => {
    const info = activePointers.get(e.pointerId);
    if (!info) return;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const keyEl = under && under.closest('.white-key, .black-key');
    if (keyEl && keyEl !== info.el) { stopPointerNote(e.pointerId); startPointerNote(keyEl, e); }
});

document.addEventListener('pointerup', e => stopPointerNote(e.pointerId));
document.addEventListener('pointercancel', e => stopPointerNote(e.pointerId));

// ============================================================
//  KEYBOARD INPUT
// ============================================================

document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ') {
        e.preventDefault();
        if (!sustainOn) { sustainOn = true; sustainBtn.classList.add('active'); }
        return;
    }
    if (e.repeat) return;
    const ch = e.key.toLowerCase();
    if (!(ch in KEY_SEMITONES) || pressedChars.has(ch)) return;
    e.preventDefault();
    pressedChars.add(ch);
    const midi = (viewOctave + 1) * 12 + KEY_SEMITONES[ch];
    noteOn('kbd-' + ch, midi, parseFloat(velocitySlider.value), 'keyboard');
});

document.addEventListener('keyup', e => {
    if (e.key === ' ') { sustainOn = false; sustainBtn.classList.remove('active'); releaseAllSustained(); return; }
    const ch = e.key.toLowerCase();
    if (!pressedChars.has(ch)) return;
    pressedChars.delete(ch);
    noteOff('kbd-' + ch);
});

// ============================================================
//  50 SONG THEMES
//  Format: [name, bpm, instrument, notes]
//  notes: "midi:durBeats"  chord: "60+64+67:2"  rest: "r:1"
// ============================================================

const SONGS = [
    ['Twinkle Twinkle', 100, 'piano', '60:1 60:1 67:1 67:1 69:1 69:1 67:2 65:1 65:1 64:1 64:1 62:1 62:1 60:2'],
    ['Happy Birthday', 120, 'piano', '67:0.5 67:0.5 69:1 67:1 72:1 71:2 67:0.5 67:0.5 69:1 67:1 74:1 72:2'],
    ['Mary Had a Little Lamb', 110, 'piano', '64:1 62:1 60:1 62:1 64:1 64:1 64:2 62:1 62:1 62:2 64:1 67:1 67:2'],
    ['Ode to Joy', 110, 'piano', '64:1 64:1 65:1 67:1 67:1 65:1 64:1 62:1 60:1 60:1 62:1 64:1 64:1.5 62:0.5 62:2'],
    ['Jingle Bells', 130, 'piano', '64:1 64:1 64:2 64:1 64:1 64:2 64:1 67:1 60:1.5 62:0.5 64:4 65:1 65:1 65:1.5 65:0.5 65:1 64:1 64:1 64:0.5 64:0.5 64:1 62:1 62:1 64:1 62:2 67:2'],
    ['Silent Night', 80, 'bell', '67:1.5 69:0.5 67:1 64:3 67:1.5 69:0.5 67:1 64:3 62:1.5 62:0.5 59:1 60:1.5 60:0.5 55:3'],
    ['Amazing Grace', 90, 'flute', '67:1 60:2 64:1 60:1 64:1 62:1 60:1.5 57:0.5 67:1 69:1 67:0.5 60:2 64:1 67:1 64:1 60:1 62:1 60:1'],
    ['Fur Elise', 130, 'piano', '76:0.5 75:0.5 76:0.5 75:0.5 76:0.5 71:0.5 74:0.5 72:1 60:1 64:0.5 69:0.5 71:1'],
    ['Canon in D', 80, 'strings', '62:1 66:1 69:1 66:1 59:1 62:1 66:1 62:1 57:1 61:1 64:1 61:1 55:1 59:1 62:1 59:1'],
    ['Moonlight Sonata', 60, 'piano', '68:0.333 71:0.333 76:0.333 68:0.333 71:0.333 76:0.333 68:0.333 71:0.333 76:0.333 68:0.333 72:0.333 76:0.333'],
    ['Greensleeves', 90, 'harp', '69:1 72:1.5 74:0.5 76:1 74:1.5 72:0.5 71:1 69:2 67:1 69:1.5 71:0.5 72:1 71:1.5 69:0.5 68:1 66:2'],
    ['Auld Lang Syne', 90, 'strings', '67:1 60:1.5 60:0.5 62:1 60:1 65:1 64:2 67:1 60:1.5 60:0.5 62:1 60:1 62:1 60:2'],
    ['Row Row Row Your Boat', 100, 'piano', '60:1 60:1 60:1.5 62:0.5 64:1 60:1 64:1 62:1.5 62:0.5 60:1 62:1 64:1 62:1.5 62:0.5 60:1 60:1 60:1 60:1'],
    ['London Bridge', 120, 'piano', '67:1.5 69:0.5 67:1 65:1 64:1 62:1 60:1.5 62:0.5 64:1 62:1 60:1 60:1 64:1 67:1'],
    ['Frere Jacques', 100, 'piano', '60:1 62:1 64:1 60:1 60:1 62:1 64:1 60:1 64:1 65:1 67:2 64:1 65:1 67:2'],
    ['Old MacDonald', 120, 'piano', '60:1 60:1 60:1 67:1 67:1 69:1 69:1 67:2 62:1 62:1 64:1 64:1 60:1 60:1 60:2'],
    ['Yankee Doodle', 130, 'piano', '60:1 60:1 62:1 64:1 60:1 64:1 62:1 64:1 60:1 60:1 62:1 64:1 60:2 67:2'],
    ['Oh Susanna', 100, 'guitar', '60:1 62:1 64:1 64:0.5 64:0.5 62:1 64:1 60:1 64:1 67:1 64:1 62:1 60:1 62:1 64:1 64:1.5 64:0.5 62:1 62:1.5 62:0.5 60:1 62:1 64:1'],
    ['Swan Lake', 70, 'strings', '69:2 68:1 67:1 66:1 64:1 62:2 64:1 66:1 67:1 66:1 64:1 62:1 59:2'],
    ['Turkish March', 130, 'piano', '71:0.33 72:0.33 71:0.33 69:0.33 71:0.33 72:0.33 71:0.33 69:0.33 71:0.33 72:0.33 71:0.33 69:0.33 68:0.33 71:0.33 74:0.33 68:0.33 71:0.33 74:0.33'],
    ['Eine Kleine Nachtmusik', 140, 'strings', '67:1 62:0.5 67:0.5 74:2 72:0.5 67:0.5 71:1 71:0.5 66:0.5 67:2'],
    ['Blue Danube', 150, 'strings', '62:1 62:1 62:1 66:2 62:1 67:2 67:1 62:2 62:1 66:2 62:1 67:2'],
    ['William Tell Overture', 150, 'trumpet', '74:0.5 74:0.5 74:0.5 74:0.5 72:0.33 74:0.33 72:0.33 67:0.33 67:0.33 67:0.33 67:0.33 72:0.33 67:0.33 72:0.33 67:0.33 67:0.33'],
    ['Beethoven 5th', 110, 'strings', '67:1 67:1 67:1 63:3 65:1 65:1 65:1 60:3'],
    ['Bach Minuet in G', 100, 'harpsichord', '74:1 67:1 69:1 71:1 72:1 70:1 71:1 69:1 67:1 65:1 67:1 69:1 67:2'],
    ['Bach Prelude in C', 70, 'piano', '60+64+67:1 62+65+69:1 60+64+67:1 62+65+69:1 60+64+67:1 62+65+69:1 60+64+67:1 62+65+69:1'],
    ['Chopsticks', 100, 'piano', '67:0.5 67:0.5 67:0.5 67:0.5 67:0.5 67:0.5 67:0.5 67:0.5 64:0.5 64:0.5 64:0.5 64:0.5 64:0.5 64:0.5 64:0.5 64:0.5'],
    ['Wedding March', 120, 'organ', '67:1 72:1 76:1 71:1 72:1 76:1 79:1 76:1 72:1 79:1 84:2'],
    ['Scarborough Fair', 80, 'harp', '62:2 62:1 62:1 67:2 64:1 62:2 60:1 62:2 62:1 62:1 67:2 69:1 67:2 64:1 65:2'],
    ['Danny Boy', 80, 'flute', '67:1 60:1 64:1 67:1 69:1.5 68:0.5 67:2 72:1 71:1 69:1 67:2 64:1 65:1 64:1 62:2'],
    ['House of the Rising Sun', 100, 'guitar', '57:0.5 60:0.5 64:0.5 69:0.5 57:0.5 60:0.5 64:0.5 69:0.5 55:0.5 60:0.5 64:0.5 67:0.5 55:0.5 60:0.5 64:0.5 67:0.5'],
    ['Autumn Leaves', 90, 'epiano', '67:1 70:1 72:1 75:2 74:1 72:1 70:1 67:2 69:1 72:1 74:1 70:1 67:1 65:1 63:1 67:2'],
    ['Fly Me to the Moon', 100, 'epiano', '62:1 64:1 67:1 69:1 67:1 64:1 60:1 62:1 64:1 67:1 72:1 67:1 64:1 62:1 60:2'],
    ['Over the Rainbow', 80, 'strings', '72:1.5 71:0.5 72:1 64:1 67:2 71:1 69:1 71:1 64:1 60:3'],
    ['What a Wonderful World', 70, 'trumpet', '65:1 65:1 65:1 67:1 69:1 67:2 72:1 69:1 67:1 65:1 62:2'],
    ['Habanera (Carmen)', 90, 'strings', '62:1 66:0.5 65:0.5 66:0.5 65:0.5 62:0.5 64:0.5 63:0.5 64:0.5 63:0.5 64:0.5 65:0.5 66:0.5 67:0.5 69:2'],
    ['Mountain King', 100, 'strings', '59:0.5 60:0.5 61:0.5 62:0.5 64:0.5 62:0.5 64:0.5 61:0.5 59:0.5 60:0.5 61:0.5 62:0.5 64:0.5 61:0.5 59:2'],
    ['Morning Mood', 90, 'flute', '67:1 60:1 64:1 67:1 72:2 67:2 71:1 62:1 66:1 71:1 74:2 71:2 69:1 60:1 64:1 69:1 74:2 69:2'],
    ['Imperial March', 100, 'brass', '69:1 69:1 69:1 64:0.5 68:0.5 69:1 64:1 68:1 69:2'],
    ['Hedwig Theme', 130, 'bell', '71:0.33 76:1.33 75:0.33 71:0.33 76:0.33 75:0.66 71:0.33 76:0.33 75:0.66 71:0.33 76:0.33 75:0.33 71:0.33 76:0.33 69:1'],
    ['Pirates Theme', 130, 'strings', '62:2 62:2 62:0.5 62:0.5 62:0.5 62:0.5 62:1 64:0.5 65:1.5 65:0.5 65:0.5 65:0.5 65:0.5 65:1 64:0.5 62:1.5'],
    ['Game of Thrones', 90, 'cello', '60:0.5 63:1 62:0.5 60:1 58:0.5 60:1 56:2 60:0.5 63:1 62:0.5 60:1 63:0.5 65:1 66:2'],
    ['Super Mario', 140, 'synth', '64:0.5 64:0.5 r:0.5 64:0.5 r:0.5 60:0.5 64:0.5 r:0.5 67:1 r:1 55:1 r:1 59:0.5 r:0.5 55:1'],
    ['Tetris Theme', 130, 'synth', '64:1 71:0.5 69:0.5 67:1 66:0.5 65:0.5 64:0.5 59:0.5 60:0.5 62:0.5 59:1 62:0.5 64:0.5 71:0.5 69:0.5 68:1 67:1'],
    ['Zelda Theme', 120, 'harp', '67:0.5 72:0.5 76:0.5 72:0.5 71:0.5 76:0.5 67:0.5 72:0.5 76:0.5 72:0.5 71:0.5 76:0.5 67:0.5 74:0.5 74:0.5 74:0.5 71:1'],
    ['Smoke on the Water', 120, 'eguitar', '55:0.5 58:0.5 60:1 55:0.5 58:0.5 61:0.5 60:1 55:0.5 58:0.5 60:0.5 58:0.5 55:2'],
    ['Seven Nation Army', 120, 'bass', '64:1 64:1.5 67:1.5 64:1 64:1.5 66:0.5 67:1 62:1 64:1'],
    ['The Entertainer', 130, 'piano', '64:0.5 67:0.5 69:0.5 72:0.5 69:0.5 67:0.5 72:0.5 67:0.5 64:0.5 67:0.5 69:0.5 72:0.5 71:0.5 72:0.5 74:0.5 76:0.5'],
    ['Sugar Plum Fairy', 100, 'bell', '64:0.33 64:0.33 64:0.33 64:1 66:0.33 64:0.33 66:0.33 64:1 64:0.33 64:0.33 64:0.33 64:1 66:0.33 64:0.33 66:0.33 64:1'],
    ['Carol of the Bells', 150, 'bell', '55:0.5 58:0.5 62:0.5 58:0.5 55:0.5 58:0.5 62:0.5 58:0.5 55:0.5 58:0.5 62:0.5 58:0.5 53:0.5 57:0.5 60:0.5 57:0.5'],
];

SONGS.forEach(([name], i) => {
    const opt = document.createElement('option');
    opt.value = i; opt.textContent = name;
    songSelect.appendChild(opt);
});

// ============================================================
//  SONG PARSER + PLAYER
// ============================================================

function parseSong(notesStr, bpm) {
    const tokens = notesStr.trim().split(/\s+/);
    const beatDur = 60 / bpm;
    const events = [];
    let time = 0;
    for (const tok of tokens) {
        const [ns, ds] = tok.split(':');
        const dur = parseFloat(ds) * beatDur;
        if (ns === 'r') { /* rest */ }
        else if (ns.includes('+')) {
            ns.split('+').map(Number).forEach(m => events.push({ midi: m, time, duration: dur }));
        } else {
            events.push({ midi: Number(ns), time, duration: dur });
        }
        time += dur;
    }
    return { events, totalDuration: time };
}

function playSong() {
    const idx = songSelect.value;
    if (idx === '') return;
    const [name, bpm, instrument, notesStr] = SONGS[Number(idx)];
    if (songPlaying) stopSong();

    if (!ctx) initAudio();
    if (ctx.state === 'suspended') ctx.resume();

    const { events, totalDuration } = parseSong(notesStr, bpm);
    songPlaying = true;
    currentSongName = name;
    songInfo.textContent = `▶ ${name} (${bpm} BPM, ${instrument})`;
    playSongBtn.disabled = true;
    stopSongBtn.disabled = false;

    events.forEach((ev, i) => {
        const keyId = `song-${i}-${Math.random().toString(36).slice(2, 6)}`;
        const t1 = setTimeout(() => {
            if (!songPlaying) return;
            noteOn(keyId, ev.midi, 0.75, 'song', instrument);
        }, ev.time * 1000);
        songTimeouts.push(t1);

        const t2 = setTimeout(() => {
            if (!songPlaying) return;
            noteOff(keyId);
        }, (ev.time + ev.duration) * 1000);
        songTimeouts.push(t2);
    });

    const endT = setTimeout(() => { stopSong(); }, (totalDuration + 0.5) * 1000);
    songTimeouts.push(endT);
}

function stopSong() {
    songTimeouts.forEach(t => clearTimeout(t));
    songTimeouts = [];
    songPlaying = false;
    playSongBtn.disabled = false;
    stopSongBtn.disabled = true;
    songInfo.textContent = 'Stopped';
    activeNotes.forEach((data, keyId) => {
        if (keyId.startsWith('song-')) forceRelease(keyId, 0.08);
    });
}

playSongBtn.addEventListener('click', playSong);
stopSongBtn.addEventListener('click', stopSong);

songSelect.addEventListener('change', () => {
    const idx = songSelect.value;
    if (idx === '') { songInfo.textContent = 'No song loaded'; return; }
    const [name, bpm, inst] = SONGS[Number(idx)];
    songInfo.textContent = `📻 ${name} · ${bpm} BPM · ${inst}`;
    if (INST[inst]) {
        currentInstrument = inst;
        instrumentSel.value = inst;
    }
});

// ============================================================
//  RECORDING (note-level)
// ============================================================

function recordNoteEnd(keyId) {
    const s = activeRecordedNotes.get(keyId);
    if (!s) return;
    const dur = Math.max(0.05, (ctx.currentTime - recordStartTime) - s.start);
    recordedNotes.push({ ...s, duration: dur });
    activeRecordedNotes.delete(keyId);
}

recordBtn.addEventListener('click', () => {
    if (!ctx) initAudio();
    recording = true;
    recordStartTime = ctx.currentTime;
    recordedNotes = []; activeRecordedNotes.clear();
    recordBtn.classList.add('recording');
    recordBtn.textContent = '● Recording';
    stopRecBtn.disabled = false; playBtn.disabled = true;
    exportMidiBtn.disabled = true; clearRecBtn.disabled = true;
});

stopRecBtn.addEventListener('click', () => {
    if (!recording) return;
    recording = false;
    activeRecordedNotes.forEach((s, k) => {
        const dur = Math.max(0.05, (ctx.currentTime - recordStartTime) - s.start);
        recordedNotes.push({ ...s, duration: dur });
    });
    activeRecordedNotes.clear();
    recordBtn.classList.remove('recording');
    recordBtn.textContent = '● Record';
    stopRecBtn.disabled = true;
    if (recordedNotes.length > 0) {
        playBtn.disabled = false; exportMidiBtn.disabled = false; clearRecBtn.disabled = false;
    }
});

function playbackRecording() {
    if (recordedNotes.length === 0) return;
    if (playingBack) stopPlayback();
    if (!ctx) initAudio();
    if (ctx.state === 'suspended') ctx.resume();
    playingBack = true;
    recordedNotes.forEach((n, i) => {
        const keyId = 'pb-' + i + '-' + Math.random().toString(36).slice(2, 6);
        playbackTimers.push(setTimeout(() => {
            noteOn(keyId, n.note, n.velocity, 'playback', n.instrument);
        }, n.start * 1000));
        playbackTimers.push(setTimeout(() => {
            const d = activeNotes.get(keyId);
            if (d) { d.note.release(); activeNotes.delete(keyId); updateKeyVisual(d.midi, false); }
        }, (n.start + n.duration) * 1000));
    });
    const maxEnd = Math.max(...recordedNotes.map(n => n.start + n.duration));
    playbackTimers.push(setTimeout(() => { playingBack = false; }, (maxEnd + 0.5) * 1000));
}

function stopPlayback() {
    playbackTimers.forEach(t => clearTimeout(t));
    playbackTimers = [];
    playingBack = false;
    activeNotes.forEach((_, k) => { if (k.startsWith('pb-')) forceRelease(k, 0.1); });
}

playBtn.addEventListener('click', () => playingBack ? stopPlayback() : playbackRecording());

clearRecBtn.addEventListener('click', () => {
    recordedNotes = []; activeRecordedNotes.clear();
    playBtn.disabled = true; exportMidiBtn.disabled = true; clearRecBtn.disabled = true;
});

exportMidiBtn.addEventListener('click', () => {
    if (recordedNotes.length === 0) return;
    const PPQ = 96, BPM = 120, tps = PPQ * BPM / 60;
    const events = [];
    recordedNotes.forEach(n => {
        events.push({ tick: Math.round(n.start * tps), type: 0x90, note: n.note, vel: Math.min(127, Math.max(1, Math.round(n.velocity * 127))) });
        events.push({ tick: Math.round((n.start + n.duration) * tps), type: 0x80, note: n.note, vel: 0 });
    });
    events.sort((a, b) => a.tick - b.tick);
    const trackData = []; let lastTick = 0;
    events.forEach(ev => {
        let delta = Math.max(0, ev.tick - lastTick);
        const vlq = []; vlq.unshift(delta & 0x7F); delta >>= 7;
        while (delta > 0) { vlq.unshift((delta & 0x7F) | 0x80); delta >>= 7; }
        trackData.push(...vlq, ev.type, ev.note, ev.vel);
        lastTick = ev.tick;
    });
    trackData.push(0x00, 0xFF, 0x2F, 0x00);
    const header = [0x4D, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, (PPQ >> 8) & 0xFF, PPQ & 0xFF];
    const len = trackData.length;
    const trackHdr = [0x4D, 0x54, 0x72, 0x6B, (len >> 24) & 0xFF, (len >> 16) & 0xFF, (len >> 8) & 0xFF, len & 0xFF];
    const bytes = new Uint8Array([...header, ...trackHdr, ...trackData]);
    const blob = new Blob([bytes], { type: 'audio/midi' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'recording.mid'; a.click();
});

// ============================================================
//  MIDI INPUT
// ============================================================

async function initMIDI() {
    if (!navigator.requestMIDIAccess) { midiStatus.textContent = 'MIDI: not supported'; return; }
    try {
        const access = await navigator.requestMIDIAccess();
        const update = () => {
            const inputs = Array.from(access.inputs.values());
            midiStatus.textContent = `MIDI: ${inputs.length} device${inputs.length === 1 ? '' : 's'}`;
            inputs.forEach(i => i.onmidimessage = handleMIDI);
        };
        update();
        access.onstatechange = update;
    } catch (err) { midiStatus.textContent = 'MIDI: ' + err.message; }
}

function handleMIDI(e) {
    const [st, d1, d2] = e.data;
    const type = st & 0xF0;
    if (type === 0x90 && d2 > 0) {
        midiActive.set(d1, 'midi-' + d1);
        noteOn('midi-' + d1, d1, d2 / 127, 'midi');
    } else if (type === 0x80 || (type === 0x90 && d2 === 0)) {
        const k = midiActive.get(d1);
        if (k) { noteOff(k); midiActive.delete(d1); }
    } else if (type === 0xB0 && d1 === 64) {
        if (d2 >= 64) { sustainOn = true; sustainBtn.classList.add('active'); }
        else { sustainOn = false; sustainBtn.classList.remove('active'); releaseAllSustained(); }
    } else if (type === 0xB0 && d1 === 123) {
        panic();
    }
}

// ============================================================
//  UI CONTROLS
// ============================================================

instrumentSel.addEventListener('change', e => { currentInstrument = e.target.value; });
volumeSlider.addEventListener('input', e => { if (masterGain) masterGain.gain.setTargetAtTime(parseFloat(e.target.value), ctx.currentTime, 0.01); });
reverbSlider.addEventListener('input', e => { if (reverbSend) reverbSend.gain.setTargetAtTime(parseFloat(e.target.value), ctx.currentTime, 0.01); });
sustainBtn.addEventListener('click', () => {
    sustainOn = !sustainOn; sustainBtn.classList.toggle('active', sustainOn);
    if (!sustainOn) releaseAllSustained();
});
labelsBtn.addEventListener('click', () => {
    showLabels = !showLabels; piano.classList.toggle('hide-labels', !showLabels);
    labelsBtn.classList.toggle('active', showLabels);
});
octDownBtn.addEventListener('click', () => { panic(); viewOctave = Math.max(1, viewOctave - 1); buildPiano(); });
octUpBtn.addEventListener('click', () => { panic(); viewOctave = Math.min(6, viewOctave + 1); buildPiano(); });
panicBtn.addEventListener('click', panic);

// ============================================================
//  INIT
// ============================================================
buildPiano();
labelsBtn.classList.add('active');
initMIDI();