(() => {
    'use strict';

    /* ---------- Audio context (lazy init on first gesture) ---------- */
    let audioCtx = null;
    let masterGain = null;
    let analyser = null;
    let recorderDest = null;
    let mediaRecorder = null;
    let recordedChunks = [];
    let isRecording = false;

    // Track active nodes so we can stop them all
    const activeNodes = new Set();

    function initAudio() {
        if (audioCtx) return;

        audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.7;

        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;

        // Destination for recorder (separate branch)
        recorderDest = audioCtx.createMediaStreamDestination();

        masterGain.connect(analyser);
        analyser.connect(audioCtx.destination);
        masterGain.connect(recorderDest);
    }

    /* ---------- Helper: register a node for cleanup ---------- */
    function track(node, { stopAfter } = {}) {
        activeNodes.add(node);
        if (stopAfter) {
            setTimeout(() => {
                try { node.stop?.(); } catch { }
                activeNodes.delete(node);
            }, stopAfter * 1000);
        }
        return node;
    }

    /* ---------- Noise buffer generators ---------- */
    function createNoiseBuffer(type = 'white', seconds = 2) {
        const length = audioCtx.sampleRate * seconds;
        const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);

        if (type === 'white') {
            for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
        } else if (type === 'pink') {
            // Paul Kellet's pink noise approximation
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < length; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
                b6 = white * 0.115926;
            }
        } else if (type === 'brown') {
            let lastOut = 0;
            for (let i = 0; i < length; i++) {
                const white = Math.random() * 2 - 1;
                lastOut = (lastOut + 0.02 * white) / 1.02;
                data[i] = lastOut * 3.5;
            }
        }
        return buffer;
    }

    /* ---------- Distortion curve for glitch ---------- */
    function makeDistortionCurve(amount = 50) {
        const n = 44100;
        const curve = new Float32Array(n);
        const deg = Math.PI / 180;
        for (let i = 0; i < n; i++) {
            const x = (i * 2) / n - 1;
            curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
        }
        return curve;
    }

    /* ---------- Disturbance generators ---------- */

    // 1) Noise burst (white / pink / brown)
    function playNoise(type = 'white', duration = 0.6) {
        initAudio();
        const src = audioCtx.createBufferSource();
        src.buffer = createNoiseBuffer(type, Math.max(duration, 1));

        const gain = audioCtx.createGain();
        const now = audioCtx.currentTime;
        const intensity = Number(document.getElementById('intensity').value);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.8 * intensity + 0.2, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        src.connect(gain).connect(masterGain);
        src.start(now);
        src.stop(now + duration);

        track(src, { stopAfter: duration + 0.1 });
    }

    // 2) Bitcrusher — uses WaveShaper + stepped gain modulation
    function playBitcrush(duration = 0.5) {
        initAudio();
        const src = audioCtx.createBufferSource();
        src.buffer = createNoiseBuffer('white', 1);

        // WaveShaper for harsh quantization
        const shaper = audioCtx.createWaveShaper();
        const curve = new Float32Array(256);
        const steps = 8;
        for (let i = 0; i < 256; i++) {
            const x = (i / 255) * 2 - 1;
            curve[i] = Math.round(x * steps) / steps;
        }
        shaper.curve = curve;

        // Square-wave LFO for sample-rate reduction feel
        const lfo = audioCtx.createOscillator();
        lfo.type = 'square';
        lfo.frequency.value = 30;
        const lfoGain = audioCtx.createGain();
        lfoGain.gain.value = 0.5;

        const gain = audioCtx.createGain();
        const now = audioCtx.currentTime;
        const intensity = Number(document.getElementById('intensity').value);
        gain.gain.value = 0.6 * intensity + 0.2;

        src.connect(shaper).connect(gain).connect(masterGain);
        lfo.connect(lfoGain).connect(gain.gain);

        src.start(now);
        lfo.start(now);
        src.stop(now + duration);
        lfo.stop(now + duration);

        track(src, { stopAfter: duration + 0.1 });
        track(lfo, { stopAfter: duration + 0.1 });
    }

    // 3) Pitch sweep — sine oscillator with exponential frequency glide
    function playPitchSweep(duration = 0.8) {
        initAudio();
        const osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';

        const gain = audioCtx.createGain();
        const now = audioCtx.currentTime;
        const intensity = Number(document.getElementById('intensity').value);

        // Sweep from high → low (or reverse randomly)
        const startFreq = 80 + Math.random() * 1200;
        const endFreq = 40 + Math.random() * 200;

        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.35 * intensity + 0.1, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain).connect(masterGain);
        osc.start(now);
        osc.stop(now + duration);
        track(osc, { stopAfter: duration + 0.1 });
    }

    // 4) Glitch burst — rapid random-frequency square blips + distortion
    function playGlitch(duration = 0.5) {
        initAudio();
        const osc = audioCtx.createOscillator();
        osc.type = 'square';

        const shaper = audioCtx.createWaveShaper();
        shaper.curve = makeDistortionCurve(80);

        const gain = audioCtx.createGain();
        const now = audioCtx.currentTime;
        const intensity = Number(document.getElementById('intensity').value);

        // Random frequency jumps every 40ms
        const steps = Math.floor(duration / 0.04);
        for (let i = 0; i < steps; i++) {
            const f = 80 + Math.random() * 1400;
            osc.frequency.setValueAtTime(f, now + i * 0.04);
        }

        // Stuttering gain
        gain.gain.setValueAtTime(0.3 * intensity + 0.15, now);
        for (let i = 0; i < steps; i++) {
            const g = Math.random() > 0.4 ? (0.3 * intensity + 0.15) : 0.001;
            gain.gain.setValueAtTime(g, now + i * 0.04);
        }
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(shaper).connect(gain).connect(masterGain);
        osc.start(now);
        osc.stop(now + duration);
        track(osc, { stopAfter: duration + 0.1 });
    }

    /* ---------- Pad dispatcher ---------- */
    function firePad(type) {
        switch (type) {
            case 'white': playNoise('white', 0.6); break;
            case 'pink': playNoise('pink', 0.8); break;
            case 'brown': playNoise('brown', 1.0); break;
            case 'crush': playBitcrush(0.5); break;
            case 'sweep': playPitchSweep(0.8); break;
            case 'glitch': playGlitch(0.5); break;
        }
        lastType = type;
    }

    /* ---------- Visual feedback ---------- */
    function flashPad(btn) {
        btn.classList.add('firing');
        setTimeout(() => btn.classList.remove('firing'), 120);
    }

    /* ---------- Randomize: fire 5–10 random pads ---------- */
    function randomize() {
        const types = ['white', 'pink', 'brown', 'crush', 'sweep', 'glitch'];
        const count = 5 + Math.floor(Math.random() * 6);
        for (let i = 0; i < count; i++) {
            setTimeout(() => {
                const t = types[Math.floor(Math.random() * types.length)];
                firePad(t);
                const btn = document.querySelector(`.pad[data-type="${t}"]`);
                if (btn) flashPad(btn);
            }, i * 220);
        }
    }

    /* ---------- Stop all active nodes ---------- */
    function stopAll() {
        activeNodes.forEach(node => {
            try { node.stop?.(); } catch { }
        });
        activeNodes.clear();
    }

    /* ---------- Visualizer ---------- */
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

        const timeData = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteTimeDomainData(timeData);

        const w = canvas.width / devicePixelRatio;
        const h = canvas.height / devicePixelRatio;

        ctx.clearRect(0, 0, w, h);

        // Waveform line
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#ff2d95';
        ctx.shadowBlur = 18;
        ctx.shadowColor = '#ff2d95';
        ctx.beginPath();

        const sliceW = w / timeData.length;
        let x = 0;
        for (let i = 0; i < timeData.length; i++) {
            const v = timeData[i] / 128;
            const y = (v * h) / 2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += sliceW;
        }
        ctx.lineTo(w, h / 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Frequency bars behind
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(freqData);

        const bars = freqData.length;
        const barW = w / bars;
        for (let i = 0; i < bars; i++) {
            const v = freqData[i] / 255;
            const barH = v * h * 0.7;
            const hue = 300 - (i / bars) * 160;
            ctx.fillStyle = `hsla(${hue}, 100%, 55%, 0.25)`;
            ctx.fillRect(i * barW, h - barH, barW - 2, barH);
        }
    }
    draw();

    /* ---------- Recording ---------- */
    const recordBtn = document.getElementById('recordBtn');

    function toggleRecord() {
        if (!audioCtx) initAudio();

        if (!isRecording) {
            mediaRecorder = new MediaRecorder(recorderDest.stream);
            recordedChunks = [];
            mediaRecorder.ondataavailable = e => {
                if (e.data.size > 0) recordedChunks.push(e.data);
            };
            mediaRecorder.onstop = () => {
                const blob = new Blob(recordedChunks, { type: 'audio/webm' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `disturbance-${Date.now()}.webm`;
                a.click();
                URL.revokeObjectURL(url);
            };
            mediaRecorder.start();
            isRecording = true;
            recordBtn.classList.add('recording');
            recordBtn.textContent = '■ Stop Rec';
        } else {
            mediaRecorder.stop();
            isRecording = false;
            recordBtn.classList.remove('recording');
            recordBtn.textContent = '● Record';
        }
    }

    /* ---------- Loop last disturbance ---------- */
    let lastType = null;
    let loopTimer = null;

    function syncLoop() {
        const on = document.getElementById('loopToggle').checked;
        clearInterval(loopTimer);
        if (on && lastType) {
            loopTimer = setInterval(() => {
                firePad(lastType);
            }, 650);
        }
    }

    /* ---------- Wire up events ---------- */
    const pads = document.querySelectorAll('.pad');
    pads.forEach(pad => {
        pad.addEventListener('click', () => {
            firePad(pad.dataset.type);
            flashPad(pad);
            syncLoop();
        });
    });

    document.getElementById('randomBtn').addEventListener('click', randomize);
    document.getElementById('stopBtn').addEventListener('click', stopAll);

    document.getElementById('loopToggle').addEventListener('change', syncLoop);

    document.getElementById('masterVol').addEventListener('input', e => {
        if (masterGain) masterGain.gain.value = Number(e.target.value);
    });

    recordBtn.addEventListener('click', toggleRecord);

    /* ---------- Keyboard shortcuts ---------- */
    document.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT') return;
        const k = e.key.toLowerCase();

        if (k >= '1' && k <= '6') {
            const pad = document.querySelector(`.pad[data-key="${k}"]`);
            if (pad) {
                firePad(pad.dataset.type);
                flashPad(pad);
                syncLoop();
            }
        }
        if (k === 'r') randomize();
        if (e.code === 'Space') {
            e.preventDefault();
            stopAll();
        }
    });
})();