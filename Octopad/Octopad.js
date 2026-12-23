(() => {
    'use strict';

    /* ============================================================
       TOAST HELPER
       ============================================================ */
    const toastEl = document.getElementById('toast');
    let toastTimer = null;
    function toast(msg, duration = 2000) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), duration);
    }

    /* ============================================================
       AUDIO CONTEXT
       ============================================================ */
    let audioCtx = null;
    let masterGain = null;
    let analyser = null;
    let recorderDest = null;

    function initAudio() {
        if (audioCtx) return;
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.85;
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        recorderDest = audioCtx.createMediaStreamDestination();
        masterGain.connect(analyser);
        analyser.connect(audioCtx.destination);
        masterGain.connect(recorderDest);
    }

    /* ============================================================
       SETTINGS
       ============================================================ */
    const getPitch = () => Number(document.getElementById('pitch').value);
    const getPadVol = () => Number(document.getElementById('padVol').value);
    const getBPM = () => Number(document.getElementById('bpm').value) || 120;
    const isQuantize = () => document.getElementById('quantize').checked;

    /* ============================================================
       SYNTH SOUNDS
       ============================================================ */
    const synthSounds = {
        kick(time = 0, vel = 1) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(160 * getPitch(), time);
            osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);
            gain.gain.setValueAtTime(getPadVol() * vel, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);
            osc.connect(gain).connect(masterGain);
            osc.start(time);
            osc.stop(time + 0.45);
        },
        snare(time = 0, vel = 1) {
            const bufferSize = audioCtx.sampleRate * 0.2;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;
            const noiseGain = audioCtx.createGain();
            const amp = getPadVol() * vel;
            noiseGain.gain.setValueAtTime(amp * 0.7, time);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
            const osc = audioCtx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.value = 180 * getPitch();
            const oscGain = audioCtx.createGain();
            oscGain.gain.setValueAtTime(amp * 0.5, time);
            oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
            noise.connect(noiseGain).connect(masterGain);
            osc.connect(oscGain).connect(masterGain);
            noise.start(time); osc.start(time);
            noise.stop(time + 0.2); osc.stop(time + 0.16);
        },
        hat(time = 0, vel = 1) {
            const bufferSize = audioCtx.sampleRate * 0.06;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;
            const hp = audioCtx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 7000 * getPitch();
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(getPadVol() * vel * 0.6, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
            noise.connect(hp).connect(gain).connect(masterGain);
            noise.start(time); noise.stop(time + 0.08);
        },
        clap(time = 0, vel = 1) {
            for (let i = 0; i < 3; i++) {
                const t = time + i * 0.012;
                const bufferSize = audioCtx.sampleRate * 0.15;
                const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let j = 0; j < bufferSize; j++) data[j] = Math.random() * 2 - 1;
                const noise = audioCtx.createBufferSource();
                noise.buffer = buffer;
                const bp = audioCtx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.value = 1800 * getPitch();
                bp.Q.value = 3;
                const gain = audioCtx.createGain();
                gain.gain.setValueAtTime(getPadVol() * vel * 0.6, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
                noise.connect(bp).connect(gain).connect(masterGain);
                noise.start(t); noise.stop(t + 0.15);
            }
        },
        tom(time = 0, vel = 1) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(220 * getPitch(), time);
            osc.frequency.exponentialRampToValueAtTime(80, time + 0.25);
            gain.gain.setValueAtTime(getPadVol() * vel, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
            osc.connect(gain).connect(masterGain);
            osc.start(time); osc.stop(time + 0.4);
        },
        rim(time = 0, vel = 1) {
            const osc = audioCtx.createOscillator();
            osc.type = 'square';
            osc.frequency.value = 800 * getPitch();
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(getPadVol() * vel * 0.4, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);
            osc.connect(gain).connect(masterGain);
            osc.start(time); osc.stop(time + 0.04);
        },
        cowbell(time = 0, vel = 1) {
            const osc1 = audioCtx.createOscillator();
            const osc2 = audioCtx.createOscillator();
            osc1.type = 'square'; osc2.type = 'square';
            osc1.frequency.value = 540 * getPitch();
            osc2.frequency.value = 800 * getPitch();
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(getPadVol() * vel * 0.35, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
            osc1.connect(gain); osc2.connect(gain);
            gain.connect(masterGain);
            osc1.start(time); osc2.start(time);
            osc1.stop(time + 0.3); osc2.stop(time + 0.3);
        },
        noise(time = 0, vel = 1) {
            const bufferSize = audioCtx.sampleRate * 0.4;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            const noiseSrc = audioCtx.createBufferSource();
            noiseSrc.buffer = buffer;
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(400 * getPitch(), time);
            filter.frequency.exponentialRampToValueAtTime(4000 * getPitch(), time + 0.3);
            filter.Q.value = 1.5;
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(getPadVol() * vel * 0.7, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.38);
            noiseSrc.connect(filter).connect(gain).connect(masterGain);
            noiseSrc.start(time); noiseSrc.stop(time + 0.4);
        },
    };

    /* ============================================================
       SAMPLE STORAGE
       ============================================================ */
    const sampleBuffers = {};

    async function loadSampleFromFile(sound, file) {
        initAudio();
        try {
            const arrayBuffer = await file.arrayBuffer();
            const buffer = await audioCtx.decodeAudioData(arrayBuffer);
            sampleBuffers[sound] = buffer;
            const padEl = document.querySelector(`.pad[data-sound="${sound}"]`);
            padEl.classList.add('loaded');
            padEl.querySelector('.name').textContent = file.name.slice(0, 10).toUpperCase();
            toast(`Loaded "${file.name}" → ${sound}`);
        } catch (err) {
            toast('❌ Could not decode audio file');
        }
    }

    /* ============================================================
       TRIGGER PAD
       ============================================================ */
    function triggerPad(sound, padEl, { velocity = 1, time = 0, record = true } = {}) {
        initAudio();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const t = time || audioCtx.currentTime;

        const buffer = sampleBuffers[sound];
        if (buffer) {
            const src = audioCtx.createBufferSource();
            src.buffer = buffer;
            src.playbackRate.value = getPitch();
            const gain = audioCtx.createGain();
            gain.gain.value = getPadVol() * velocity;
            src.connect(gain).connect(masterGain);
            src.start(t);
        } else {
            synthSounds[sound](t, velocity);
        }

        if (padEl) flashPad(padEl);
        if (record) looper.capture(sound, velocity, t);
    }

    function flashPad(padEl) {
        padEl.classList.add('hit');
        const rect = padEl.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        const size = Math.max(rect.width, rect.height);
        ripple.style.width = ripple.style.height = `${size}px`;
        ripple.style.left = `${rect.width / 2 - size / 2}px`;
        ripple.style.top = `${rect.height / 2 - size / 2}px`;
        padEl.appendChild(ripple);
        setTimeout(() => ripple.remove(), 450);
        setTimeout(() => padEl.classList.remove('hit'), 120);
    }

    /* ============================================================
       VISUALIZER
       ============================================================ */
    const canvas = document.getElementById('visualizer');
    const ctx = canvas.getContext('2d');
    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * devicePixelRatio;
        canvas.height = rect.height * devicePixelRatio;
        ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    function draw() {
        requestAnimationFrame(draw);
        if (!analyser) return;
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const w = canvas.width / devicePixelRatio;
        const h = canvas.height / devicePixelRatio;
        ctx.clearRect(0, 0, w, h);
        const bars = data.length;
        const barW = w / bars;
        for (let i = 0; i < bars; i++) {
            const v = data[i] / 255;
            const barH = v * h * 0.9;
            const hue = 40 - (i / bars) * 40;
            ctx.fillStyle = `hsl(${hue}, 100%, ${45 + v * 25}%)`;
            ctx.fillRect(i * barW, h - barH, barW - 2, barH);
        }
    }
    draw();

    /* ============================================================
       UI ELEMENTS
       ============================================================ */
    const recBtn = document.getElementById('recBtn');
    const playLoopBtn = document.getElementById('playLoopBtn');
    const stopLoopBtn = document.getElementById('stopLoopBtn');
    const recStatus = document.getElementById('recStatus');
    const midiStatus = document.getElementById('midiStatus');

    /* ============================================================
       MULTI-TRACK LOOPER
       ============================================================ */
    const LOOP_LENGTH = 8;
    const TRACK_COUNT = 4;

    const looper = {
        tracks: [],
        playing: false,
        cycleStart: 0,
        rafId: null,
        intervalId: null,
        captureArmed: null,
        captureStart: 0,

        init() {
            this.tracks = [];
            const container = document.getElementById('tracks');
            container.innerHTML = '';
            for (let i = 0; i < TRACK_COUNT; i++) {
                const track = {
                    events: [], muted: false, armed: false,
                    el: null, fillEl: null, hitsEl: null, armBtn: null,
                };
                const row = document.createElement('div');
                row.className = 'track';
                row.dataset.track = i;
                const armBtn = document.createElement('button');
                armBtn.className = 'track-btn rec-arm';
                armBtn.textContent = '●';
                armBtn.title = `Arm track ${i + 1}`;
                armBtn.addEventListener('click', () => this.armTrack(i));
                const bar = document.createElement('div');
                bar.className = 'track-bar';
                const fill = document.createElement('div');
                fill.className = 'track-fill';
                const hits = document.createElement('div');
                hits.className = 'track-hits';
                bar.appendChild(hits);
                bar.appendChild(fill);
                const label = document.createElement('span');
                label.className = 'track-label';
                label.textContent = `T${i + 1}`;
                row.appendChild(armBtn);
                row.appendChild(bar);
                row.appendChild(label);
                container.appendChild(row);
                track.el = row;
                track.fillEl = fill;
                track.hitsEl = hits;
                track.armBtn = armBtn;
                this.tracks.push(track);
            }
        },

        armTrack(index) {
            this.tracks.forEach((t, i) => {
                t.armed = i === index ? !t.armed : false;
                t.armBtn.classList.toggle('active', t.armed);
                t.el.classList.toggle('armed', t.armed);
            });
            if (this.tracks[index].armed) {
                if (!this.playing) this.startLoopCycle();
                this.tracks[index].events = [];
                this.tracks[index].hitsEl.innerHTML = '';
                this.captureArmed = index;
                this.captureStart = audioCtx.currentTime;
                recStatus.textContent = `● Arming T${index + 1}…`;
            } else {
                this.captureArmed = null;
                recStatus.textContent = 'Ready';
            }
        },

        capture(sound, vel, time) {
            if (this.captureArmed == null) return;
            const track = this.tracks[this.captureArmed];
            if (!track) return;
            let offset = time - this.captureStart;
            if (offset < 0 || offset > LOOP_LENGTH) return;
            if (isQuantize()) {
                const step = (60 / getBPM()) / 4;
                offset = Math.round(offset / step) * step;
            }
            track.events.push({ sound, vel, offset });
            const marker = document.createElement('div');
            marker.className = 'track-hit';
            marker.style.left = `${(offset / LOOP_LENGTH) * 100}%`;
            track.hitsEl.appendChild(marker);
        },

        startLoopCycle() {
            initAudio();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            this.playing = true;
            this.cycleStart = audioCtx.currentTime;
            this.scheduleCycle();
            this.startPlayhead();
            playLoopBtn.disabled = false;
            stopLoopBtn.disabled = false;
            playLoopBtn.classList.add('playing');
            playLoopBtn.textContent = '▶ Playing';
        },

        scheduleCycle() {
            const now = audioCtx.currentTime;
            const cycleStart = this.cycleStart;
            this.tracks.forEach(track => {
                if (track.muted) return;
                track.events.forEach(ev => {
                    const when = cycleStart + ev.offset;
                    if (when < now) return;
                    triggerPad(ev.sound, null, { velocity: ev.vel, time: when, record: false });
                });
            });
            this.intervalId = setTimeout(() => {
                if (!this.playing) return;
                this.cycleStart = audioCtx.currentTime;
                this.scheduleCycle();
            }, LOOP_LENGTH * 1000);
        },

        startPlayhead() {
            const tick = () => {
                if (!this.playing) return;
                const elapsed = audioCtx.currentTime - this.cycleStart;
                const pct = Math.min(100, (elapsed / LOOP_LENGTH) * 100);
                this.tracks.forEach(track => {
                    track.fillEl.style.width = `${pct}%`;
                });
                this.rafId = requestAnimationFrame(tick);
            };
            tick();
        },

        stop() {
            this.playing = false;
            clearTimeout(this.intervalId);
            cancelAnimationFrame(this.rafId);
            this.tracks.forEach(track => track.fillEl.style.width = '0%');
            playLoopBtn.classList.remove('playing');
            playLoopBtn.textContent = '▶ Play';
            stopLoopBtn.disabled = true;
        },
    };

    looper.init();

    /* ============================================================
       REC BUTTON
       ============================================================ */
    let recActive = false;
    recBtn.addEventListener('click', () => {
        initAudio();
        if (!recActive) {
            recActive = true;
            recBtn.classList.add('recording');
            recBtn.textContent = '■ STOP';
            if (!looper.tracks[0].armed) looper.armTrack(0);
        } else {
            recActive = false;
            recBtn.classList.remove('recording');
            recBtn.textContent = '● REC';
            if (looper.tracks[0].armed) looper.armTrack(0);
        }
    });

    playLoopBtn.addEventListener('click', () => {
        if (!looper.playing) looper.startLoopCycle();
    });
    stopLoopBtn.addEventListener('click', () => looper.stop());

    /* ============================================================
       PADS — pointer + drag-drop sample
       ============================================================ */
    document.querySelectorAll('.pad').forEach(pad => {
        pad.addEventListener('pointerdown', e => {
            e.preventDefault();
            const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.9;
            const velocity = Math.max(0.2, Math.min(1, pressure));
            triggerPad(pad.dataset.sound, pad, { velocity });
        });
        pad.addEventListener('contextmenu', e => e.preventDefault());

        // Drag & drop audio files
        pad.addEventListener('dragover', e => { e.preventDefault(); pad.style.borderColor = 'var(--accent-3)'; });
        pad.addEventListener('dragleave', () => { pad.style.borderColor = ''; });
        pad.addEventListener('drop', e => {
            e.preventDefault();
            pad.style.borderColor = '';
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('audio/')) loadSampleFromFile(pad.dataset.sound, file);
        });
    });

    /* ============================================================
       MASTER VOLUME
       ============================================================ */
    document.getElementById('masterVol').addEventListener('input', e => {
        if (masterGain) masterGain.gain.value = Number(e.target.value);
    });

    /* ============================================================
       RESET
       ============================================================ */
    document.getElementById('resetBtn').addEventListener('click', () => {
        document.getElementById('pitch').value = 1;
        document.getElementById('padVol').value = 0.9;
    });

    /* ============================================================
       METRONOME
       ============================================================ */
    let metroOn = false;
    let metroInterval = null;
    const metroBtn = document.getElementById('metronomeBtn');

    function toggleMetronome() {
        initAudio();
        metroOn = !metroOn;
        metroBtn.textContent = metroOn ? '🎵 ON' : '🎵';
        clearInterval(metroInterval);
        if (metroOn) {
            const interval = (60 / getBPM()) * 1000;
            let beat = 0;
            const tick = () => {
                const t = audioCtx.currentTime;
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.frequency.value = beat % 4 === 0 ? 1000 : 800;
                gain.gain.setValueAtTime(0.25, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
                osc.connect(gain).connect(masterGain);
                osc.start(t); osc.stop(t + 0.06);
                beat++;
            };
            tick();
            metroInterval = setInterval(tick, interval);
        }
    }
    metroBtn.addEventListener('click', toggleMetronome);

    /* ============================================================
       MIDI
       ============================================================ */
    const midiMap = {
        36: 'kick', 37: 'rim', 38: 'snare', 39: 'clap',
        40: 'snare', 41: 'tom', 42: 'hat', 43: 'tom',
        44: 'hat', 45: 'tom', 46: 'hat', 47: 'tom',
        49: 'noise', 50: 'tom', 51: 'hat', 56: 'cowbell',
    };
    const midiBtn = document.getElementById('midiBtn');
    let midiAccess = null;

    async function enableMIDI() {
        if (!navigator.requestMIDIAccess) { midiStatus.textContent = 'MIDI: not supported'; return; }
        try {
            midiAccess = await navigator.requestMIDIAccess();
            midiAccess.inputs.forEach(input => { input.onmidimessage = onMIDIMessage; });
            midiStatus.textContent = `MIDI: on (${midiAccess.inputs.size})`;
            midiBtn.textContent = '🎹 ON';
        } catch (err) {
            midiStatus.textContent = 'MIDI: denied';
        }
    }

    function onMIDIMessage(e) {
        const [status, note, velocity] = e.data;
        if ((status & 0xF0) === 0x90 && velocity > 0) {
            const sound = midiMap[note] || 'kick';
            const vel = velocity / 127;
            const padEl = document.querySelector(`.pad[data-sound="${sound}"]`);
            triggerPad(sound, padEl, { velocity: vel });
        }
    }

    midiBtn.addEventListener('click', () => {
        if (!midiAccess) enableMIDI();
        else {
            midiAccess.inputs.forEach(input => { input.onmidimessage = null; });
            midiAccess = null;
            midiStatus.textContent = 'MIDI: off';
            midiBtn.textContent = '🎹';
        }
    });

    /* ============================================================
       KEYBOARD — SIRF LETTERS + NUMBERS
       ============================================================ */
    const SOUND_LIST = ['kick', 'snare', 'hat', 'clap', 'tom', 'rim', 'cowbell', 'noise'];

    function keyHash(e) {
        const str = `${e.key}|${e.code}`;
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash);
    }

    function soundForEvent(e) {
        const pad = document.querySelector(`.pad[data-key="${e.key.toLowerCase()}"]`);
        if (pad) return { sound: pad.dataset.sound, padEl: pad };
        const idx = keyHash(e) % SOUND_LIST.length;
        const sound = SOUND_LIST[idx];
        return { sound, padEl: document.querySelector(`.pad[data-sound="${sound}"]`) };
    }

    function isPlayableKey(e) {
        const k = e.key;
        if (k.length !== 1) return false;
        return /^[a-zA-Z0-9]$/.test(k);
    }

    document.addEventListener('keydown', e => {
        const tag = e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.repeat) return;
        if (!isPlayableKey(e)) return;
        e.preventDefault();
        const { sound, padEl } = soundForEvent(e);
        triggerPad(sound, padEl, { velocity: 0.9 });
    });

    /* ============================================================
       EXPORT WAV (OfflineAudioContext render)
       ============================================================ */
    document.getElementById('exportWavBtn').addEventListener('click', async () => {
        if (!looper.tracks.some(t => t.events.length)) {
            toast('⚠️ Pehle kuch record karo!');
            return;
        }
        toast('⏳ Rendering WAV…');
        try {
            const wavBlob = await renderLoopToWav();
            const url = URL.createObjectURL(wavBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `octopad-${Date.now()}.wav`;
            a.click();
            URL.revokeObjectURL(url);
            toast('✅ WAV downloaded!');
        } catch (err) {
            toast('❌ Export failed');
            console.error(err);
        }
    });

    async function renderLoopToWav() {
        const sampleRate = 44100;
        const offline = new OfflineAudioContext(1, sampleRate * LOOP_LENGTH, sampleRate);

        // Recreate each event in offline context
        const allEvents = [];
        looper.tracks.forEach(t => {
            if (!t.muted) t.events.forEach(ev => allEvents.push(ev));
        });

        // Use simple synthesis for offline render (since we can't easily port all synth code)
        // For sample buffers, copy them; for synth, approximate with simple tones
        allEvents.forEach(ev => {
            const buf = sampleBuffers[ev.sound];
            if (buf) {
                const src = offline.createBufferSource();
                src.buffer = buf;
                src.playbackRate.value = getPitch();
                const g = offline.createGain();
                g.gain.value = getPadVol() * ev.vel;
                src.connect(g).connect(offline.destination);
                src.start(ev.offset);
            } else {
                // simple fallback sine blip for export
                const osc = offline.createOscillator();
                const g = offline.createGain();
                osc.frequency.value = 200;
                g.gain.setValueAtTime(getPadVol() * ev.vel, ev.offset);
                g.gain.exponentialRampToValueAtTime(0.001, ev.offset + 0.2);
                osc.connect(g).connect(offline.destination);
                osc.start(ev.offset);
                osc.stop(ev.offset + 0.2);
            }
        });

        const rendered = await offline.startRendering();
        return audioBufferToWav(rendered);
    }

    function audioBufferToWav(buffer) {
        const numChannels = buffer.numberOfChannels;
        const sampleRate = buffer.sampleRate;
        const length = buffer.length * numChannels * 2;
        const ab = new ArrayBuffer(44 + length);
        const view = new DataView(ab);
        const writeString = (offset, str) => {
            for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
        };
        writeString(0, 'RIFF');
        view.setUint32(4, 36 + length, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, numChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * numChannels * 2, true);
        view.setUint16(32, numChannels * 2, true);
        view.setUint16(34, 16, true);
        writeString(36, 'data');
        view.setUint32(40, length, true);

        let offset = 44;
        for (let i = 0; i < buffer.length; i++) {
            for (let ch = 0; ch < numChannels; ch++) {
                const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
                view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
                offset += 2;
            }
        }
        return new Blob([ab], { type: 'audio/wav' });
    }

    /* ============================================================
       SAVE / LOAD KIT (localStorage)
       ============================================================ */
    const KIT_KEY = 'octopad-kit-v1';

    document.getElementById('saveKitBtn').addEventListener('click', () => {
        const kit = {
            bpm: getBPM(),
            pitch: getPitch(),
            padVol: getPadVol(),
            quantize: isQuantize(),
            tracks: looper.tracks.map(t => ({ events: t.events, muted: t.muted })),
            timestamp: Date.now(),
        };
        try {
            localStorage.setItem(KIT_KEY, JSON.stringify(kit));
            toast('💾 Kit saved to localStorage');
        } catch (err) {
            toast('❌ Save failed (storage full?)');
        }
    });

    document.getElementById('loadKitBtn').addEventListener('click', () => {
        try {
            const raw = localStorage.getItem(KIT_KEY);
            if (!raw) { toast('⚠️ Koi saved kit nahi hai'); return; }
            const kit = JSON.parse(raw);
            document.getElementById('bpm').value = kit.bpm || 120;
            document.getElementById('pitch').value = kit.pitch || 1;
            document.getElementById('padVol').value = kit.padVol || 0.9;
            document.getElementById('quantize').checked = kit.quantize !== false;

            if (kit.tracks) {
                kit.tracks.forEach((savedTrack, i) => {
                    if (!looper.tracks[i]) return;
                    looper.tracks[i].events = savedTrack.events || [];
                    looper.tracks[i].muted = savedTrack.muted || false;
                    looper.tracks[i].hitsEl.innerHTML = '';
                    looper.tracks[i].events.forEach(ev => {
                        const marker = document.createElement('div');
                        marker.className = 'track-hit';
                        marker.style.left = `${(ev.offset / LOOP_LENGTH) * 100}%`;
                        looper.tracks[i].hitsEl.appendChild(marker);
                    });
                });
            }
            toast('📂 Kit loaded!');
        } catch (err) {
            toast('❌ Load failed');
        }
    });

    /* ============================================================
       SHARE (encode in URL hash)
       ============================================================ */
    document.getElementById('shareBtn').addEventListener('click', () => {
        const payload = {
            bpm: getBPM(),
            tracks: looper.tracks.map(t => t.events),
        };
        try {
            const encoded = btoa(JSON.stringify(payload));
            const url = `${location.origin}${location.pathname}#kit=${encoded}`;
            navigator.clipboard.writeText(url).then(() => {
                toast('🔗 Link copied! Share it.');
            }).catch(() => {
                prompt('Copy this link:', url);
            });
        } catch (err) {
            toast('❌ Share failed');
        }
    });

    // Load from URL hash on startup
    window.addEventListener('load', () => {
        const hash = location.hash;
        if (hash.startsWith('#kit=')) {
            try {
                const data = JSON.parse(atob(hash.slice(5)));
                if (data.bpm) document.getElementById('bpm').value = data.bpm;
                if (data.tracks) {
                    data.tracks.forEach((events, i) => {
                        if (looper.tracks[i]) {
                            looper.tracks[i].events = events || [];
                            looper.tracks[i].hitsEl.innerHTML = '';
                            events.forEach(ev => {
                                const marker = document.createElement('div');
                                marker.className = 'track-hit';
                                marker.style.left = `${(ev.offset / LOOP_LENGTH) * 100}%`;
                                looper.tracks[i].hitsEl.appendChild(marker);
                            });
                        }
                    });
                    toast('📥 Kit loaded from URL');
                }
            } catch (err) {
                console.warn('Invalid kit hash');
            }
        }
    });

    /* ============================================================
       SERVICE WORKER (offline)
       ============================================================ */
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').catch(err => {
                console.warn('SW registration failed:', err);
            });
        });
    }

    /* ============================================================
       INIT
       ============================================================ */
    console.log('🐙 OCTOPAD PRO ready — A-Z + 0-9 se play karo!');
})();