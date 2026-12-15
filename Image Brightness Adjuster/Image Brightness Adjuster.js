const previewImg = document.getElementById('previewImg');
const emptyState = document.getElementById('emptyState');
const dropZone = document.getElementById('dropZone');
const imageInfo = document.getElementById('imageInfo');
const originalBadge = document.getElementById('originalBadge');
const fileInput = document.getElementById('fileInput');
const resetBtn = document.getElementById('resetBtn');
const compareBtn = document.getElementById('compareBtn');
const downloadBtn = document.getElementById('downloadBtn');
const presetBtns = document.querySelectorAll('.preset-btn');

const FILTERS = [
    { id: 'brightness', label: 'brightnessValue', defaultValue: 100, unit: '%', css: v => `brightness(${v}%)` },
    { id: 'contrast', label: 'contrastValue', defaultValue: 100, unit: '%', css: v => `contrast(${v}%)` },
    { id: 'saturation', label: 'saturationValue', defaultValue: 100, unit: '%', css: v => `saturate(${v}%)` },
    { id: 'hue', label: 'hueValue', defaultValue: 0, unit: '°', css: v => `hue-rotate(${v}deg)` },
    { id: 'blur', label: 'blurValue', defaultValue: 0, unit: 'px', css: v => `blur(${v}px)` },
    { id: 'grayscale', label: 'grayscaleValue', defaultValue: 0, unit: '%', css: v => `grayscale(${v}%)` },
    { id: 'sepia', label: 'sepiaValue', defaultValue: 0, unit: '%', css: v => `sepia(${v}%)` }
];

const PRESETS = {
    normal: {},
    bright: { brightness: 140, contrast: 110 },
    dark: { brightness: 60, contrast: 115 },
    vivid: { brightness: 110, contrast: 130, saturation: 180 },
    warm: { brightness: 105, contrast: 105, saturation: 130, sepia: 35 },
    cool: { brightness: 105, contrast: 110, hue: 15, saturation: 90 },
    mono: { grayscale: 100, contrast: 120, brightness: 105 },
    vintage: { sepia: 60, contrast: 90, brightness: 95, saturation: 70 }
};

let currentFileName = 'image';
let objectUrl = null;

function getFilterString() {
    return FILTERS.map(f => f.css(document.getElementById(f.id).value)).join(' ');
}

function updateLabel(filter) {
    const slider = document.getElementById(filter.id);
    document.getElementById(filter.label).textContent = slider.value + filter.unit;
}

function applyFilters() {
    previewImg.style.filter = getFilterString();
    FILTERS.forEach(updateLabel);
    markActivePreset();
}

function markActivePreset() {
    const current = {};
    FILTERS.forEach(f => { current[f.id] = Number(document.getElementById(f.id).value); });

    presetBtns.forEach(btn => {
        const preset = { ...Object.fromEntries(FILTERS.map(f => [f.id, f.defaultValue])), ...(PRESETS[btn.dataset.preset] || {}) };
        const isActive = FILTERS.every(f => current[f.id] === preset[f.id]);
        btn.classList.toggle('active', isActive);
    });
}

function setFilters(values) {
    FILTERS.forEach(f => {
        const slider = document.getElementById(f.id);
        slider.value = values[f.id] !== undefined ? values[f.id] : f.defaultValue;
    });
    applyFilters();
}

function resetFilters() {
    setFilters({});
}

function formatSize(bytes) {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function updateImageInfo(name, file) {
    const dims = previewImg.naturalWidth ? `${previewImg.naturalWidth} × ${previewImg.naturalHeight}` : '';
    const size = file ? formatSize(file.size) : '';
    imageInfo.textContent = [name, dims, size].filter(Boolean).join(' · ');
    currentFileName = (name || 'image').replace(/\.[^.]+$/, '');
}

function loadImage(src, name, file) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = src.startsWith('blob:') ? src : null;
    downloadBtn.disabled = true;
    previewImg.src = src;
    previewImg.onload = () => {
        previewImg.classList.remove('is-hidden');
        emptyState.classList.add('is-hidden');
        downloadBtn.disabled = false;
        updateImageInfo(name, file);
    };
    previewImg.onerror = () => {
        previewImg.classList.add('is-hidden');
        emptyState.classList.remove('is-hidden');
        imageInfo.textContent = 'Could not load that image. Try another file.';
    };
}

function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) {
        imageInfo.textContent = 'Please choose an image file.';
        return;
    }
    loadImage(URL.createObjectURL(file), file.name, file);
}

FILTERS.forEach(f => {
    const slider = document.getElementById(f.id);
    slider.addEventListener('input', applyFilters);
    slider.addEventListener('dblclick', () => {
        slider.value = f.defaultValue;
        applyFilters();
    });
});

presetBtns.forEach(btn => {
    btn.addEventListener('click', () => setFilters(PRESETS[btn.dataset.preset] || {}));
});

fileInput.addEventListener('change', () => {
    handleFile(fileInput.files[0]);
    fileInput.value = '';
});

emptyState.addEventListener('click', () => fileInput.click());

resetBtn.addEventListener('click', resetFilters);

['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, e => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });
});

['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, e => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
    });
});

dropZone.addEventListener('drop', e => handleFile(e.dataTransfer.files[0]));

window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => e.preventDefault());

function showOriginal() {
    previewImg.style.filter = 'none';
    originalBadge.classList.add('show');
}

function hideOriginal() {
    applyFilters();
    originalBadge.classList.remove('show');
}

compareBtn.addEventListener('mousedown', showOriginal);
compareBtn.addEventListener('mouseup', hideOriginal);
compareBtn.addEventListener('mouseleave', hideOriginal);
compareBtn.addEventListener('touchstart', e => { e.preventDefault(); showOriginal(); }, { passive: false });
compareBtn.addEventListener('touchend', hideOriginal);

downloadBtn.addEventListener('click', () => {
    if (!previewImg.naturalWidth) return;

    const canvas = document.createElement('canvas');
    canvas.width = previewImg.naturalWidth;
    canvas.height = previewImg.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.filter = getFilterString();
    ctx.drawImage(previewImg, 0, 0);

    canvas.toBlob(blob => {
        if (!blob) return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${currentFileName || 'image'}-adjusted.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, 'image/png');
});

applyFilters();