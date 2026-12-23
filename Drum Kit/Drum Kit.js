(() => {
    'use strict';

    /* ============================================================
       TOAST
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

    /* ============================================================
       SYNTH DRUM SOUNDS
       ============================================================ */
    const synthSounds = {
        kick(time = 0, vel = 1) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(150 * getPitch(), time);
            osc.frequency.exponentialRampToValueAtTime(40, time + 0.15);
            gain.gain.setValueAtTime(getPadVol() * vel, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);
            osc.connect(gain).connect(masterGain);
            osc.start(time); osc.stop(time + 0.5);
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
            noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

            const osc = audioCtx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.value = 180 * getPitch();
            const oscGain = audioCtx.createGain();
            oscGain.gain.setValueAtTime(amp * 0.5, time);
            oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

            noise.connect(noiseGain).connect(masterGain);
            osc.connect(oscGain).connect(masterGain);
            noise.start(time); osc.start(time);
            noise.stop(time + 0.22); osc.stop(time + 0.18);
        },

        hat(time = 0, vel = 1) {
            const bufferSize = audioCtx.sampleRate * 0.05;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;
            const hp = audioCtx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 7500 * getPitch();
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(getPadVol() * vel * 0.55, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
            noise.connect(hp).connect(gain).connect(masterGain);
            noise.start(time); noise.stop(time + 0.06);
        },

        ohat(time = 0, vel = 1) {
            const bufferSize = audioCtx.sampleRate * 0.35;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;
            const hp = audioCtx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 6500 * getPitch();
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(getPadVol() * vel * 0.5, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
            noise.connect(hp).connect(gain).connect(masterGain);
            noise.start(time); noise.stop(time + 0.36);
        },

        crash(time = 0, vel = 1) {
            const bufferSize = audioCtx.sampleRate * 1.4;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;
            const hp = audioCtx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 5000 * getPitch();
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(getPadVol() * vel * 0.6, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 1.4);
            noise.connect(hp).connect(gain).connect(masterGain);
            noise.start(time); noise.stop(time + 1.4);
        },

        ride(time = 0, vel = 1) {
            const bufferSize = audioCtx.sampleRate * 0.9;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            const noise = audioCtx.createBufferSource();
            noise.buffer = buffer;
            const bp = audioCtx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 6000 * getPitch();
            bp.Q.value = 2;
            const gain = audioCtx.createGain();
            gain.gain.setValueAtTime(getPadVol() * vel * 0.45, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.9);

            const osc = audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = 530 * getPitch();
            const oscGain = audioCtx.createGain();
            oscGain.gain.setValueAtTime(getPadVol() * vel * 0.25, time);
            oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);

            noise.connect(bp).connect(gain).connect(masterGain);
            osc.connect(oscGain).connect(masterGain);
            noise.start(time); osc.start(time);
            noise.stop(time + 0.9); osc.stop(time + 0.6);
        },

        tom1(time = 0, vel = 1) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(280 * getPitch(), time);
            osc.frequency.exponentialRampToValueAtTime(120, time + 0.25);
            gain.gain.setValueAtTime(getPadVol() * vel, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);
            osc.connect(gain).connect(masterGain);
            osc.start(time); osc.stop(time + 0.45);
        },

        tom2(time = 0, vel = 1) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(220 * getPitch(), time);
            osc.frequency.exponentialRampToValueAtTime(90, time + 0.28);
            gain.gain.setValueAtTime(getPadVol() * vel, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);
            osc.connect(gain).connect(masterGain);
            osc.start(time); osc.stop(time + 0.5);
        },

        floor(time = 0, vel = 1) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(160 * getPitch(), time);
            osc.frequency.exponentialRampToValueAtTime(55, time + 0.32);
            gain.gain.setValueAtTime(getPadVol() * vel, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.55);
            osc.connect(gain).connect(masterGain);
            osc.start(time); osc.stop(time + 0.6);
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
            padEl.querySelector('.name').textContent = file.name.slice(0, 12).toUpperCase();
            toast(`Loaded "${file.name}" → ${sound}`);
        } catch (err) {
            toast('❌ Could not decode audio file');
        }
    }

    /* ============================================================
       TRIGGER PAD
       ============================================================ */
    function triggerPad(sound, padEl, { velocity = 1, time = 0 } = {}) {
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

        if (rec.active) {
            rec.events.push({ sound, vel: velocity, offset: t - rec.startTime });
        }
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
       RECORDER
       ============================================================ */
    const recBtn = document.getElementById('recBtn');
    const stopRecBtn = document.getElementById('stopRecBtn');
    const recStatus = document.getElementById('recStatus');
    const exportWavBtn = document.getElementById('exportWavBtn');

    const rec = { active: false, startTime: 0, events: [] };

    recBtn.addEventListener('click', () => {
        initAudio();
        if (rec.active) return;
        rec.active = true;
        rec.events = [];
        rec.startTime = audioCtx.currentTime;
        recBtn.classList.add('recording');
        recBtn.textContent = '● REC…';
        stopRecBtn.disabled = false;
        exportWavBtn.disabled = true;
        recStatus.textContent = '● Recording… play pads or auto-play';
    });

    stopRecBtn.addEventListener('click', () => {
        if (!rec.active) return;
        rec.active = false;
        recBtn.classList.remove('recording');
        recBtn.textContent = '● REC';
        stopRecBtn.disabled = true;
        const duration = audioCtx.currentTime - rec.startTime;
        recStatus.textContent = `Captured ${rec.events.length} hits (${duration.toFixed(1)}s)`;
        if (rec.events.length) exportWavBtn.disabled = false;
    });

    /* ============================================================
       EXPORT WAV
       ============================================================ */
    exportWavBtn.addEventListener('click', async () => {
        if (!rec.events.length) { toast('⚠️ Pehle record karo'); return; }
        toast('⏳ Rendering WAV…');
        try {
            const duration = Math.max(2, audioCtx.currentTime - rec.startTime);
            const wavBlob = await renderRecordingToWav(rec.events, duration);
            const url = URL.createObjectURL(wavBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `drumkit-${Date.now()}.wav`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast('✅ WAV downloaded!');
        } catch (err) {
            toast('❌ Export failed');
            console.error(err);
        }
    });

    async function renderRecordingToWav(events, duration) {
        const sampleRate = 44100;
        const offline = new OfflineAudioContext(1, sampleRate * Math.ceil(duration), sampleRate);

        const masterOffline = offline.createGain();
        masterOffline.gain.value = Number(document.getElementById('masterVol').value);
        masterOffline.connect(offline.destination);

        events.forEach(ev => {
            const buf = sampleBuffers[ev.sound];
            if (buf) {
                const src = offline.createBufferSource();
                src.buffer = buf;
                src.playbackRate.value = getPitch();
                const g = offline.createGain();
                g.gain.value = getPadVol() * ev.vel;
                src.connect(g).connect(masterOffline);
                src.start(ev.offset);
            } else {
                renderSynthOffline(offline, masterOffline, ev.sound, ev.offset, ev.vel);
            }
        });
        const rendered = await offline.startRendering();
        return audioBufferToWav(rendered);
    }

    function renderSynthOffline(offline, dest, sound, offset, vel) {
        const amp = getPadVol() * vel;

        if (sound === 'kick' || sound === 'tom1' || sound === 'tom2' || sound === 'floor') {
            const osc = offline.createOscillator();
            const g = offline.createGain();
            const startFreq = sound === 'kick' ? 150 : sound === 'tom1' ? 280 : sound === 'tom2' ? 220 : 160;
            const endFreq = sound === 'kick' ? 40 : sound === 'tom1' ? 120 : sound === 'tom2' ? 90 : 55;
            osc.frequency.setValueAtTime(startFreq, offset);
            osc.frequency.exponentialRampToValueAtTime(endFreq, offset + 0.3);
            g.gain.setValueAtTime(amp, offset);
            g.gain.exponentialRampToValueAtTime(0.001, offset + 0.4);
            osc.connect(g).connect(dest);
            osc.start(offset); osc.stop(offset + 0.5);
        } else {
            const dur = sound === 'crash' ? 1.4 : sound === 'ride' ? 0.9 : 0.3;
            const bufferSize = offline.sampleRate * dur;
            const buffer = offline.createBuffer(1, bufferSize, offline.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            const noise = offline.createBufferSource();
            noise.buffer = buffer;
            const filter = offline.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = sound === 'snare' ? 1800 : 5000;
            const g = offline.createGain();
            g.gain.setValueAtTime(amp * 0.7, offset);
            g.gain.exponentialRampToValueAtTime(0.001, offset + dur);
            noise.connect(filter).connect(g).connect(dest);
            noise.start(offset); noise.stop(offset + dur);
        }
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
       AUTO-PLAY PATTERNS
       ============================================================ */
    const PATTERNS = {
        rock: {
            name: 'Rock Basic', bpm: 120,
            steps: [
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 0.8 }],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 0.8 }],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
            ],
        },
        rock2: {
            name: 'Rock Groove', bpm: 130,
            steps: [
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.95 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }, { sound: 'kick', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.95 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'ohat', vel: 0.6 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.95 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 0.8 }],
                [{ sound: 'snare', vel: 0.95 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 0.6 }],
            ],
        },
        pop: {
            name: 'Pop Beat', bpm: 110,
            steps: [
                [{ sound: 'kick', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'snare', vel: 0.9 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 0.9 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'snare', vel: 0.9 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'snare', vel: 0.9 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 0.9 }],
                [{ sound: 'ohat', vel: 0.7 }],
                [{ sound: 'snare', vel: 0.9 }],
                [{ sound: 'hat', vel: 0.6 }],
            ],
        },
        hiphop: {
            name: 'Hip-Hop', bpm: 90,
            steps: [
                [{ sound: 'kick', vel: 1.0 }],
                [],
                [{ sound: 'snare', vel: 0.95 }],
                [],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 0.9 }],
                [{ sound: 'snare', vel: 0.95 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 0.95 }],
                [{ sound: 'kick', vel: 0.8 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 0.9 }],
                [{ sound: 'snare', vel: 0.95 }],
                [{ sound: 'hat', vel: 0.5 }],
            ],
        },
        trap: {
            name: 'Trap', bpm: 140,
            steps: [
                [{ sound: 'kick', vel: 1.0 }],
                [],
                [],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 0.95 }],
                [],
                [],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 1.0 }],
                [],
                [],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 0.95 }],
                [],
                [{ sound: 'kick', vel: 0.8 }],
                [{ sound: 'hat', vel: 0.7 }],
            ],
        },
        jazz: {
            name: 'Jazz Swing', bpm: 100,
            steps: [
                [{ sound: 'ride', vel: 0.8 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'ride', vel: 0.7 }],
                [{ sound: 'kick', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'ride', vel: 0.8 }],
                [{ sound: 'snare', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'ride', vel: 0.8 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'ride', vel: 0.7 }],
                [{ sound: 'kick', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.6 }],
                [{ sound: 'ride', vel: 0.8 }],
                [{ sound: 'snare', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
            ],
        },
        blues: {
            name: 'Blues Shuffle', bpm: 100,
            steps: [
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'hat', vel: 0.6 }],
                [],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }, { sound: 'hat', vel: 0.6 }],
                [],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'hat', vel: 0.6 }],
                [],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'hat', vel: 0.6 }],
                [{ sound: 'hat', vel: 0.5 }],
            ],
        },
        funk: {
            name: 'Funk Groove', bpm: 105,
            steps: [
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.95 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.95 }, { sound: 'ohat', vel: 0.6 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.95 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 0.7 }],
                [{ sound: 'snare', vel: 0.95 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
            ],
        },
        disco: {
            name: 'Disco Four-on-Floor', bpm: 120,
            steps: [
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'ohat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'ohat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'ohat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.9 }, { sound: 'ohat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
            ],
        },
        metal: {
            name: 'Metal Double', bpm: 160,
            steps: [
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 1.0 }, { sound: 'kick', vel: 1.0 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 1.0 }, { sound: 'kick', vel: 1.0 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [{ sound: 'kick', vel: 0.8 }, { sound: 'ohat', vel: 0.6 }],
            ],
        },
        punk: {
            name: 'Punk Fast', bpm: 180,
            steps: [
                [{ sound: 'kick', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'kick', vel: 1.0 }],
                [{ sound: 'hat', vel: 0.7 }],
                [{ sound: 'snare', vel: 1.0 }],
                [{ sound: 'ohat', vel: 0.8 }],
            ],
        },
        bolly: {
            name: 'Bollywood Dhol', bpm: 100,
            steps: [
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [],
                [{ sound: 'tom1', vel: 0.9 }],
                [{ sound: 'floor', vel: 0.8 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [],
                [{ sound: 'snare', vel: 0.9 }],
                [{ sound: 'tom2', vel: 0.8 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [],
                [{ sound: 'tom1', vel: 0.9 }],
                [{ sound: 'floor', vel: 0.8 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.6 }],
                [{ sound: 'tom2', vel: 0.9 }],
                [{ sound: 'snare', vel: 0.9 }],
                [{ sound: 'floor', vel: 0.9 }],
            ],
        },
        bhangra: {
            name: 'Bhangra', bpm: 140,
            steps: [
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.95 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }],
                [{ sound: 'tom1', vel: 0.9 }],
                [{ sound: 'snare', vel: 0.95 }],
                [{ sound: 'tom2', vel: 0.8 }],
                [{ sound: 'kick', vel: 1.0 }, { sound: 'hat', vel: 0.7 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'snare', vel: 0.95 }],
                [{ sound: 'hat', vel: 0.5 }],
                [{ sound: 'kick', vel: 0.9 }],
                [{ sound: 'floor', vel: 0.9 }],
                [{ sound: 'snare', vel: 0.95 }],
                [{ sound: 'tom1', vel: 0.9 }],
            ],
        },
    };

    /* ============================================================
       AUTO-PLAY ENGINE
       ============================================================ */
    const autoPlayBtn = document.getElementById('autoPlayBtn');
    const autoStopBtn = document.getElementById('autoStopBtn');
    const patternSelect = document.getElementById('patternSelect');
    const apStatus = document.getElementById('apStatus');
    const stepDots = document.querySelectorAll('.step-dot');

    const autoPlay = {
        active: false,
        patternKey: null,
        pattern: null,
        step: 0,
        startTime: 0,
        lookaheadMs: 25,
        scheduleAheadSec: 0.1,
        nextStepTime: 0,
        timerId: null,
    };

    patternSelect.addEventListener('change', () => {
        const key = patternSelect.value;
        if (key && PATTERNS[key]) {
            autoPlayBtn.disabled = false;
            apStatus.textContent = `${PATTERNS[key].name} — ${PATTERNS[key].bpm} BPM`;
        } else {
            autoPlayBtn.disabled = true;
            apStatus.textContent = 'Ready';
        }
    });

    autoPlayBtn.addEventListener('click', () => {
        initAudio();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const key = patternSelect.value;
        if (!key || !PATTERNS[key]) { toast('⚠️ Pehle pattern select karo'); return; }
        startAutoPlay(key);
    });

    autoStopBtn.addEventListener('click', stopAutoPlay);

    function startAutoPlay(key) {
        if (autoPlay.active) stopAutoPlay();
        autoPlay.patternKey = key;
        autoPlay.pattern = PATTERNS[key];
        autoPlay.step = 0;
        autoPlay.active = true;
        autoPlay.startTime = audioCtx.currentTime + 0.1;
        autoPlay.nextStepTime = autoPlay.startTime;

        document.getElementById('bpm').value = autoPlay.pattern.bpm;

        autoPlayBtn.classList.add('playing');
        autoPlayBtn.textContent = '▶ Playing';
        autoStopBtn.disabled = false;
        apStatus.textContent = `🎶 ${autoPlay.pattern.name}`;

        autoPlay.timerId = setInterval(scheduleAutoPlay, autoPlay.lookaheadMs);
        scheduleAutoPlay();
    }

    function stopAutoPlay() {
        autoPlay.active = false;
        clearInterval(autoPlay.timerId);
        autoPlayBtn.classList.remove('playing');
        autoPlayBtn.textContent = '▶';
        autoStopBtn.disabled = true;
        apStatus.textContent = 'Stopped';
        stepDots.forEach(d => d.classList.remove('active', 'beat'));
    }

    function scheduleAutoPlay() {
        if (!autoPlay.active) return;
        const stepDur = 60 / getBPM() / 4;
        const now = audioCtx.currentTime;

        while (autoPlay.nextStepTime < now + autoPlay.scheduleAheadSec) {
            const step = autoPlay.step;
            const time = autoPlay.nextStepTime;
            const pattern = autoPlay.pattern;

            pattern.steps[step].forEach(({ sound, vel }) => {
                triggerPad(sound, null, { velocity: vel, time });
                const padEl = document.querySelector(`.pad[data-sound="${sound}"]`);
                if (padEl) {
                    const delay = Math.max(0, (time - now) * 1000);
                    setTimeout(() => flashPad(padEl), delay);
                }
            });

            const dotDelay = Math.max(0, (time - now) * 1000);
            setTimeout(() => {
                stepDots.forEach(d => d.classList.remove('active', 'beat'));
                const dot = stepDots[step];
                if (dot) {
                    dot.classList.add('active');
                    if (step % 4 === 0) dot.classList.add('beat');
                }
            }, dotDelay);

            autoPlay.step = (autoPlay.step + 1) % 16;
            autoPlay.nextStepTime += stepDur;
        }
    }

    /* ============================================================
       PADS (Pointer + Drag-Drop)
       ============================================================ */
    document.querySelectorAll('.pad').forEach(pad => {
        pad.addEventListener('pointerdown', e => {
            e.preventDefault();
            const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.9;
            const velocity = Math.max(0.2, Math.min(1, pressure));
            triggerPad(pad.dataset.sound, pad, { velocity });
        });
        pad.addEventListener('contextmenu', e => e.preventDefault());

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
       MASTER VOLUME + RESET
       ============================================================ */
    document.getElementById('masterVol').addEventListener('input', e => {
        if (masterGain) masterGain.gain.value = Number(e.target.value);
    });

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
        36: 'kick', 37: 'tom2', 38: 'snare', 39: 'tom1',
        40: 'snare', 41: 'tom2', 42: 'hat', 43: 'tom2',
        44: 'hat', 45: 'floor', 46: 'ohat', 47: 'floor',
        48: 'tom1', 49: 'crash', 50: 'tom1', 51: 'ride',
        55: 'crash', 56: 'ride',
    };
    const midiBtn = document.getElementById('midiBtn');
    let midiAccess = null;

    async function enableMIDI() {
        if (!navigator.requestMIDIAccess) { toast('MIDI not supported'); return; }
        try {
            midiAccess = await navigator.requestMIDIAccess();
            midiAccess.inputs.forEach(input => { input.onmidimessage = onMIDIMessage; });
            midiBtn.textContent = '🎹 ON';
            toast(`MIDI: ${midiAccess.inputs.size} device(s)`);
        } catch (err) {
            toast('MIDI: denied');
        }
    }

    function onMIDIMessage(e) {
        const [status, note, velocity] = e.data;
        if ((status & 0xF0) === 0x90 && velocity > 0) {
            const sound = midiMap[note] || 'snare';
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
            midiBtn.textContent = '🎹';
            toast('MIDI off');
        }
    });

    /* ============================================================
       🎹 KEYBOARD — HAR KEY (A–Z + 0–9) SE PLAY
       ============================================================ */
    const SOUND_LIST = ['kick', 'snare', 'hat', 'ohat', 'crash', 'ride', 'tom1', 'tom2', 'floor'];

    const KEY_MAP = {
        q: 'kick', w: 'snare', e: 'hat', r: 'ohat',
        a: 'crash', s: 'ride', d: 'tom1', f: 'tom2', g: 'floor',
    };

    function keyHash(e) {
        const str = `${e.key}|${e.code}`;
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash);
    }

    function isPlayableKey(e) {
        const k = e.key;
        if (k.length !== 1) return false;
        return /^[a-zA-Z0-9]$/.test(k);
    }

    function soundForEvent(e) {
        const lower = e.key.toLowerCase();
        if (KEY_MAP[lower]) {
            const s = KEY_MAP[lower];
            return { sound: s, padEl: document.querySelector(`.pad[data-sound="${s}"]`) };
        }
        const idx = keyHash(e) % SOUND_LIST.length;
        const s = SOUND_LIST[idx];
        return { sound: s, padEl: document.querySelector(`.pad[data-sound="${s}"]`) };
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
       💾 SAVE / 📂 LOAD KIT (JSON file + localStorage backup)
       ============================================================ */
    const KIT_KEY = 'drumkit-pro-v1';

    document.getElementById('saveKitBtn').addEventListener('click', () => {
        const kit = {
            version: 1,
            bpm: getBPM(),
            pitch: getPitch(),
            padVol: getPadVol(),
            masterVol: Number(document.getElementById('masterVol').value),
            recordedEvents: rec.events || [],
            timestamp: Date.now(),
        };

        const jsonStr = JSON.stringify(kit, null, 2);

        try { localStorage.setItem(KIT_KEY, jsonStr); } catch (err) { }

        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `drumkit-kit-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        toast(`💾 Saved ${rec.events.length} hits + settings`);
    });

    document.getElementById('loadKitBtn').addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';

        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            try {
                const text = await file.text();
                applyKit(JSON.parse(text));
                toast('📂 Kit loaded from file!');
            } catch (err) {
                toast('❌ Invalid kit file');
                console.error(err);
            }
        };
        input.click();
    });

    function applyKit(kit) {
        if (!kit) return;
        document.getElementById('bpm').value = kit.bpm || 120;
        document.getElementById('pitch').value = kit.pitch || 1;
        document.getElementById('padVol').value = kit.padVol || 0.9;
        if (kit.masterVol !== undefined) {
            document.getElementById('masterVol').value = kit.masterVol;
            initAudio();
            if (masterGain) masterGain.gain.value = Number(kit.masterVol);
        }
        if (Array.isArray(kit.recordedEvents) && kit.recordedEvents.length) {
            rec.events = kit.recordedEvents;
            exportWavBtn.disabled = false;
            recStatus.textContent = `Loaded ${rec.events.length} hits`;
        }
    }

    /* ============================================================
       SERVICE WORKER
       ============================================================ */
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').catch(() => { });
        });
    }

    console.log('🥁 DRUM KIT PRO ready — Har key (A–Z + 0–9) se play!');
})();