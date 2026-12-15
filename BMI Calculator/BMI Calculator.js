const $ = (id) => document.getElementById(id);

const form = $('bmiForm');
const weightKgEl = $('weightKg');
const heightCmEl = $('heightCm');
const ageEl = $('age');
const genderEl = $('gender');
const errorEl = $('error');
const resultEl = $('result');
const bmiValueEl = $('bmiValue');
const bmiCategoryEl = $('bmiCategory');
const gaugeMarkerEl = $('gaugeMarker');
const healthyRangeEl = $('healthyRange');
const bmrValueEl = $('bmrValue');
const tipEl = $('tip');
const historyListEl = $('historyList');
const historyEmptyEl = $('historyEmpty');
const clearHistoryBtn = $('clearHistory');
const contentEl = document.querySelector('.content');

const HISTORY_KEY = 'bmiHistory';
const GAUGE_MIN = 14;
const GAUGE_MAX = 40;

let bmiAnimId = null;

function getCategory(bmi) {
    if (bmi < 18.5) return { label: 'Underweight', cls: 'underweight' };
    if (bmi < 25) return { label: 'Normal weight', cls: 'normal' };
    if (bmi < 30) return { label: 'Overweight', cls: 'overweight' };
    return { label: 'Obese', cls: 'obese' };
}

function showError(msg) {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
    resultEl.classList.add('hidden');
}

function hideError() {
    errorEl.classList.add('hidden');
}

function animateBmi(target) {
    if (bmiAnimId) cancelAnimationFrame(bmiAnimId);
    const duration = 650;
    const start = performance.now();
    function frame(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        bmiValueEl.textContent = (target * eased).toFixed(1);
        if (t < 1) {
            bmiAnimId = requestAnimationFrame(frame);
        } else {
            bmiValueEl.textContent = target.toFixed(1);
        }
    }
    bmiAnimId = requestAnimationFrame(frame);
}

function calculate() {
    const weightKg = parseFloat(weightKgEl.value);
    const heightCm = parseFloat(heightCmEl.value);
    const age = parseFloat(ageEl.value);
    const gender = genderEl.value;

    if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) {
        showError('Please enter a valid weight and height.');
        return;
    }
    if (!age || age < 1 || age > 120) {
        showError('Please enter a valid age (1–120).');
        return;
    }
    hideError();

    const heightM = heightCm / 100;
    const bmi = weightKg / (heightM * heightM);
    const { label, cls } = getCategory(bmi);

    resultEl.className = cls;
    animateBmi(bmi);
    bmiCategoryEl.textContent = label;
    bmiCategoryEl.className = 'bmi-category ' + cls;

    const pct = Math.min(100, Math.max(0, ((bmi - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN)) * 100));
    gaugeMarkerEl.style.left = pct + '%';

    const lowKg = 18.5 * heightM * heightM;
    const highKg = 24.9 * heightM * heightM;
    healthyRangeEl.textContent = `${lowKg.toFixed(1)} – ${highKg.toFixed(1)} kg`;

    const bmrBase = 10 * weightKg + 6.25 * heightCm - 5 * age;
    const bmr = gender === 'male' ? bmrBase + 5 : bmrBase - 161;
    bmrValueEl.textContent = `${Math.round(bmr)} kcal/day`;

    if (cls === 'underweight') {
        tipEl.textContent = `You are below the healthy range for your height. Gaining about ${(lowKg - weightKg).toFixed(1)} kg would bring you into it.`;
    } else if (cls === 'normal') {
        tipEl.textContent = 'You are in the healthy range for your height. Keep up the good work!';
    } else {
        tipEl.textContent = `You are above the healthy range for your height. Losing about ${(weightKg - highKg).toFixed(1)} kg would bring you into it.`;
    }

    addToHistory({
        date: new Date().toISOString(),
        bmi: parseFloat(bmi.toFixed(1)),
        label,
        cls,
        weightKg: weightKgEl.value,
        heightCm: heightCmEl.value,
        age: ageEl.value,
        gender,
    });
}

form.addEventListener('submit', function (e) {
    e.preventDefault();
    calculate();
});

function loadHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
        return [];
    }
}

function saveHistory(entries) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
}

function addToHistory(entry) {
    const entries = loadHistory();
    entries.unshift(entry);
    saveHistory(entries.slice(0, 20));
    renderHistory();
}

function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
        ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function renderHistory() {
    const entries = loadHistory();
    historyListEl.innerHTML = '';
    historyEmptyEl.classList.toggle('hidden', entries.length > 0);

    entries.forEach((entry) => {
        const li = document.createElement('li');
        li.className = 'history-item ' + entry.cls;
        li.title = 'Click to load this calculation';

        const bmiSpan = document.createElement('span');
        bmiSpan.className = 'h-bmi';
        bmiSpan.textContent = entry.bmi.toFixed(1);

        const catSpan = document.createElement('span');
        catSpan.className = 'h-cat ' + entry.cls;
        catSpan.textContent = entry.label;

        const dateSpan = document.createElement('span');
        dateSpan.className = 'h-date';
        dateSpan.textContent = formatDate(entry.date);

        li.appendChild(bmiSpan);
        li.appendChild(catSpan);
        li.appendChild(dateSpan);
        li.addEventListener('click', () => loadEntry(entry));
        historyListEl.appendChild(li);
    });
}

function loadEntry(entry) {
    weightKgEl.value = entry.weightKg || '';
    heightCmEl.value = entry.heightCm || '';
    ageEl.value = entry.age || '';
    genderEl.value = entry.gender || 'male';
    calculate();
    contentEl.scrollTo({ top: 0, behavior: 'smooth' });
}

clearHistoryBtn.addEventListener('click', function () {
    saveHistory([]);
    renderHistory();
});

renderHistory();