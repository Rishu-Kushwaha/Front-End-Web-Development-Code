let qrInstance = null;
let html5QrCode = null;
let html5QrFile = null;
let isCameraRunning = false;

const textInput = document.getElementById('qr-text');
const fgInput = document.getElementById('qr-fg');
const bgInput = document.getElementById('qr-bg');
const eccInput = document.getElementById('qr-ecc');
const sizeInput = document.getElementById('qr-size');
const qrContainer = document.getElementById('qrcode');
const qrWrapper = document.getElementById('qr-wrapper');
const verifyBadge = document.getElementById('verify-badge');

function generateQR() {
    const text = textInput.value.trim();
    const fg = fgInput.value;
    const bg = bgInput.value;
    const size = parseInt(sizeInput.value, 10);
    const eccMap = {
        'L': QRCode.CorrectLevel.L,
        'M': QRCode.CorrectLevel.M,
        'Q': QRCode.CorrectLevel.Q,
        'H': QRCode.CorrectLevel.H
    };

    document.getElementById('fg-label').textContent = fg;
    document.getElementById('bg-label').textContent = bg;
    document.getElementById('size-label').textContent = `${size} × ${size} px`;
    qrWrapper.style.backgroundColor = bg;
    verifyBadge.textContent = '';

    if (!text) {
        qrContainer.innerHTML = '';
        return;
    }

    qrContainer.innerHTML = '';
    qrInstance = new QRCode(qrContainer, {
        text: text,
        width: size,
        height: size,
        colorDark: fg,
        colorLight: bg,
        correctLevel: eccMap[eccInput.value]
    });
}

function downloadQR() {
    const canvas = qrContainer.querySelector('canvas');
    const img = qrContainer.querySelector('img');
    let dataUrl = '';

    if (canvas) {
        dataUrl = canvas.toDataURL('image/png');
    } else if (img) {
        dataUrl = img.src;
    }

    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `qr-code-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
}

async function testGeneratedQR() {
    const canvas = qrContainer.querySelector('canvas');
    if (!canvas) return;

    verifyBadge.innerHTML = '<span class="text-indigo-400">Testing readability...</span>';

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

    const file = new File([blob], "test-qr.png", { type: "image/png" });
    html5QrFile = new Html5Qrcode("file-reader");
    try {
        const decodedText = await html5QrFile.scanFile(file, false);
        verifyBadge.innerHTML = `<span class="text-emerald-400 font-medium">✓ Verified Readable: "${decodedText.slice(0, 30)}${decodedText.length > 30 ? '...' : ''}"</span>`;
    } catch (err) {
        verifyBadge.innerHTML = `<span class="text-rose-400 font-medium">⚠ Low Contrast / Unreadable! Adjust colors.</span>`;
    }
}

function handleScanSuccess(decodedText) {
    const resultBox = document.getElementById('scan-result');
    const statusBadge = document.getElementById('scan-status');
    const openLinkBtn = document.getElementById('open-link-btn');

    resultBox.textContent = decodedText;
    statusBadge.textContent = 'Decoded ✓';
    statusBadge.className = 'text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';

    try {
        const url = new URL(decodedText);
        if (url.protocol === 'http:' || url.protocol === 'https:') {
            openLinkBtn.href = decodedText;
            openLinkBtn.classList.remove('hidden');
        } else {
            openLinkBtn.classList.add('hidden');
        }
    } catch {
        openLinkBtn.classList.add('hidden');
    }
}

async function startCamera() {
    if (isCameraRunning) return;
    const readerEl = document.getElementById('reader');
    readerEl.innerHTML = '';

    html5QrCode = new Html5Qrcode("reader");
    try {
        await html5QrCode.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 220, height: 220 } },
            (decodedText) => {
                handleScanSuccess(decodedText);
            },
            () => { }
        );
        isCameraRunning = true;
        document.getElementById('btn-start-cam').classList.add('hidden');
        document.getElementById('btn-stop-cam').classList.remove('hidden');
        readerEl.textContent = 'Camera active';
    } catch (err) {
        readerEl.textContent = 'Camera unavailable in this environment.';
    }
}

async function stopCamera() {
    if (!isCameraRunning) return;
    try {
        await html5QrCode.stop();
    } catch (err) { }
    isCameraRunning = false;
    html5QrCode = null;

    document.getElementById('btn-start-cam').classList.remove('hidden');
    document.getElementById('btn-stop-cam').classList.add('hidden');

    const readerEl = document.getElementById('reader');
    readerEl.innerHTML = 'Camera inactive. Click "Start Camera" or upload an image below.';
}

function switchTab(tab) {
    const genView = document.getElementById('view-generate');
    const scanView = document.getElementById('view-scan');
    const tabGen = document.getElementById('tab-generate');
    const tabScan = document.getElementById('tab-scan');

    if (tab === 'generate') {
        genView.classList.remove('hidden');
        scanView.classList.add('hidden');
        tabGen.className = 'px-5 py-2 rounded-lg text-sm font-medium transition-all bg-indigo-600 text-white shadow-lg shadow-indigo-600/25';
        tabScan.className = 'px-5 py-2 rounded-lg text-sm font-medium transition-all text-slate-400 hover:text-white';
    } else {
        genView.classList.add('hidden');
        scanView.classList.remove('hidden');
        tabGen.className = 'px-5 py-2 rounded-lg text-sm font-medium transition-all text-slate-400 hover:text-white';
        tabScan.className = 'px-5 py-2 rounded-lg text-sm font-medium transition-all bg-indigo-600 text-white shadow-lg shadow-indigo-600/25';
    }
}

function copyResult() {
    const resultBox = document.getElementById('scan-result');
    const text = resultBox.textContent;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
    } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
    }
}

function scanImageFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    scanFile(file);
}

async function scanFile(file) {
    if (html5QrFile) {
        try { await html5QrFile.clear(); } catch (e) { }
    }
    html5QrFile = new Html5Qrcode("file-reader");
    try {
        const decodedText = await html5QrFile.scanFile(file, false);
        handleScanSuccess(decodedText);
    } catch (err) {
        document.getElementById('scan-status').textContent = 'Failed';
        document.getElementById('scan-status').className = 'text-xs px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30';
    }
}

textInput.addEventListener('input', () => {
    if (document.getElementById('view-generate').classList.contains('hidden')) return;
    generateQR();
});

fgInput.addEventListener('input', () => {
    document.getElementById('fg-label').textContent = fgInput.value;
    if (document.getElementById('view-generate').classList.contains('hidden')) return;
    generateQR();
});

bgInput.addEventListener('input', () => {
    document.getElementById('bg-label').textContent = bgInput.value;
    if (document.getElementById('view-generate').classList.contains('hidden')) return;
    generateQR();
});

eccInput.addEventListener('change', () => {
    if (document.getElementById('view-generate').classList.contains('hidden')) return;
    generateQR();
});

sizeInput.addEventListener('input', () => {
    const size = parseInt(sizeInput.value, 10);
    document.getElementById('size-label').textContent = `${size} × ${size} px`;
    if (document.getElementById('view-generate').classList.contains('hidden')) return;
    generateQR();
});

window.addEventListener('load', generateQR);