let mediaRecorder;
let recordedChunks = [];
let stream = null;
let timerInterval = null;
let seconds = 0;

const video = document.getElementById('video');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const downloadLink = document.getElementById('downloadLink');
const recBadge = document.getElementById('recBadge');
const timerEl = document.getElementById('timer');
const statusEl = document.getElementById('status');
const audioToggle = document.getElementById('audioToggle');
const webcamToggle = document.getElementById('webcamToggle');
const qualitySel = document.getElementById('quality');

function formatTime(s) {
    const h = String(Math.floor(s / 3600)).padStart(2, '0');
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${h}:${m}:${sec}`;
}

function startTimer() {
    seconds = 0;
    timerEl.textContent = formatTime(0);
    timerInterval = setInterval(() => { seconds++; timerEl.textContent = formatTime(seconds); }, 1000);
}
function stopTimer() { clearInterval(timerInterval); timerInterval = null; }

function bitsForQuality(q) {
    if (q === 'high') return 8000000;
    if (q === 'medium') return 4000000;
    return 2000000;
}

startBtn.addEventListener('click', async () => {
    try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
            video: { frameRate: 30 },
            audio: audioToggle.checked
        });

        let finalStream = displayStream;
        if (webcamToggle.checked) {
            try {
                const camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                // Overlay webcam as picture-in-picture via canvas
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                const v1 = document.createElement('video');
                const v2 = document.createElement('video');
                v1.srcObject = displayStream;
                v2.srcObject = camStream;
                v1.muted = true; v2.muted = true;
                await Promise.all([v1.play(), v2.play()]);
                canvas.width = v1.videoWidth || 1920;
                canvas.height = v1.videoHeight || 1080;
                const draw = () => {
                    if (!mediaRecorder || mediaRecorder.state === 'inactive') return;
                    ctx.drawImage(v1, 0, 0, canvas.width, canvas.height);
                    const pw = Math.round(canvas.width * 0.22);
                    const ph = Math.round(pw * (9 / 16));
                    ctx.drawImage(v2, canvas.width - pw - 20, canvas.height - ph - 20, pw, ph);
                    requestAnimationFrame(draw);
                };
                draw();
                const canvasStream = canvas.captureStream(30);
                if (displayStream.getAudioTracks().length) {
                    displayStream.getAudioTracks().forEach(t => canvasStream.addTrack(t));
                }
                finalStream = canvasStream;
            } catch (e) {
                statusEl.textContent = 'Webcam unavailable, recording screen only';
            }
        }

        stream = finalStream;
        video.srcObject = displayStream;
        recordedChunks = [];
        document.querySelector('.preview-wrap').style.display = 'block';

        const mimeType = MediaRecorder.isTypeSupported('video/webm; codecs=vp9')
            ? 'video/webm; codecs=vp9' : 'video/webm';
        mediaRecorder = new MediaRecorder(finalStream, { mimeType, videoBitsPerSecond: bitsForQuality(qualitySel.value) });

        mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
        mediaRecorder.onstop = () => {
            const blob = new Blob(recordedChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            const fileName = `screen-recording-${Date.now()}.webm`;
            downloadLink.href = url;
            downloadLink.download = fileName;
            downloadLink.style.display = 'inline-block';
            // Auto-download
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            const playback = document.getElementById('playback');
            const playbackWrap = document.getElementById('playbackWrap');
            playback.src = url;
            playback.load();
            playbackWrap.style.display = 'block';
            const previewWrap = document.querySelector('.preview-wrap');
            playback.addEventListener('play', () => { previewWrap.style.display = 'none'; });
            playback.addEventListener('pause', () => { previewWrap.style.display = 'block'; });
            if (displayStream) displayStream.getTracks().forEach(t => t.stop());
            video.srcObject = null;
            recBadge.classList.remove('show');
            stopTimer();
            statusEl.textContent = 'Recording saved. Click Download.';
        };
        mediaRecorder.start(1000);
        startTimer();
        recBadge.classList.add('show');
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        stopBtn.disabled = false;
        downloadLink.style.display = 'none';
        statusEl.textContent = 'Recording...';
    } catch (err) {
        statusEl.textContent = 'Error: ' + err.message;
    }
});

pauseBtn.addEventListener('click', () => {
    if (!mediaRecorder) return;
    if (mediaRecorder.state === 'recording') {
        mediaRecorder.pause();
        pauseBtn.textContent = 'Resume';
        statusEl.textContent = 'Paused';
    } else if (mediaRecorder.state === 'paused') {
        mediaRecorder.resume();
        pauseBtn.textContent = 'Pause';
        statusEl.textContent = 'Recording...';
    }
});

stopBtn.addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    pauseBtn.textContent = 'Pause';
    stopBtn.disabled = true;
});