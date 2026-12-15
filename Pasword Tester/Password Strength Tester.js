const input = document.getElementById('password');
const toggle = document.getElementById('toggle');
const copyBtn = document.getElementById('copy');
const bar = document.getElementById('bar');
const label = document.getElementById('label');
const scoreEl = document.getElementById('score');
const entropyEl = document.getElementById('entropy');
const guessesEl = document.getElementById('guesses');
const t1 = document.getElementById('t1');
const t2 = document.getElementById('t2');
const t3 = document.getElementById('t3');
const t4 = document.getElementById('t4');
const warning = document.getElementById('warning');
const suggestions = document.getElementById('suggestions');
const checks = document.getElementById('checks');

const genLen = document.getElementById('genLen');
const lenVal = document.getElementById('lenVal');
const genUpper = document.getElementById('genUpper');
const genLower = document.getElementById('genLower');
const genNum = document.getElementById('genNum');
const genSym = document.getElementById('genSym');
const gen = document.getElementById('gen');

const POOL_LOWER = 'abcdefghijklmnopqrstuvwxyz';
const POOL_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const POOL_NUM = '0123456789';
const POOL_SYM = '!@#$%^&*()-_=+[]{}|;:,.<>?/~`';

const LABELS = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
const WIDTHS = [10, 30, 55, 80, 100];

function fmtTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return '—';
    if (seconds < 1) return 'less than a second';
    const units = [
        [31536000, 'year'],
        [86400, 'day'],
        [3600, 'hour'],
        [60, 'minute'],
        [1, 'second'],
    ];
    for (const [sec, name] of units) {
        if (seconds >= sec) {
            const v = Math.round(seconds / sec);
            return v + ' ' + name + (v > 1 ? 's' : '');
        }
    }
}

function renderChecks(pw) {
    const items = [
        ['At least 8 characters', pw.length >= 8],
        ['At least 12 characters', pw.length >= 12],
        ['Contains uppercase', /[A-Z]/.test(pw)],
        ['Contains lowercase', /[a-z]/.test(pw)],
        ['Contains number', /\d/.test(pw)],
        ['Contains special character', /[^A-Za-z0-9]/.test(pw)],
    ];
    checks.innerHTML = items.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${t}</li>`).join('');
}

function update() {
    const pw = input.value;
    renderChecks(pw);
    copyBtn.disabled = !pw;

    if (!pw) {
        bar.style.width = '0%';
        bar.className = 'bar';
        label.textContent = '—';
        label.className = '';
        scoreEl.textContent = 'Score: 0/4';
        entropyEl.textContent = 'Entropy: — bits';
        guessesEl.textContent = '0';
        t1.textContent = t2.textContent = t3.textContent = t4.textContent = '—';
        warning.textContent = '';
        suggestions.innerHTML = '';
        return;
    }

    const res = zxcvbn(pw);
    const score = res.score;
    bar.style.width = WIDTHS[score] + '%';
    bar.className = 'bar s' + score;
    label.textContent = LABELS[score];
    label.className = 'label s' + score;
    scoreEl.textContent = 'Score: ' + score + '/4';
    entropyEl.textContent = 'Entropy: ' + Math.round(res.entropy || 0) + ' bits';
    guessesEl.textContent = res.guesses.toLocaleString();

    const ct = res.crack_times_seconds;
    t1.textContent = fmtTime(ct.online_throttling_100_per_hour);
    t2.textContent = fmtTime(ct.online_no_throttling_10_per_second);
    t3.textContent = fmtTime(ct.offline_slow_hashing_1e4_per_second);
    t4.textContent = fmtTime(ct.offline_fast_hashing_1e10_per_second);

    warning.textContent = res.feedback.warning || '';
    suggestions.innerHTML = (res.feedback.suggestions || []).map(s => `<li>${s}</li>`).join('');
}

function generatePassword() {
    const len = parseInt(genLen.value, 10);
    let pool = '';
    if (genLower.checked) pool += POOL_LOWER;
    if (genUpper.checked) pool += POOL_UPPER;
    if (genNum.checked) pool += POOL_NUM;
    if (genSym.checked) pool += POOL_SYM;

    if (!pool) return '';

    const parts = [];
    if (genLower.checked) parts.push(POOL_LOWER[Math.floor(Math.random() * POOL_LOWER.length)]);
    if (genUpper.checked) parts.push(POOL_UPPER[Math.floor(Math.random() * POOL_UPPER.length)]);
    if (genNum.checked) parts.push(POOL_NUM[Math.floor(Math.random() * POOL_NUM.length)]);
    if (genSym.checked) parts.push(POOL_SYM[Math.floor(Math.random() * POOL_SYM.length)]);

    const remaining = Math.max(0, len - parts.length);
    for (let i = 0; i < remaining; i++) {
        parts.push(pool[Math.floor(Math.random() * pool.length)]);
    }

    for (let i = parts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [parts[i], parts[j]] = [parts[j], parts[i]];
    }

    let pw = parts.join('');
    if (pw.length > len) pw = pw.slice(0, len);
    return pw;
}

genLen.addEventListener('input', () => {
    lenVal.textContent = genLen.value;
});

function updateGenBtn() {
    gen.disabled = !(genUpper.checked || genLower.checked || genNum.checked || genSym.checked);
}

[genUpper, genLower, genNum, genSym].forEach(cb => cb.addEventListener('change', updateGenBtn));
updateGenBtn();

gen.addEventListener('click', () => {
    const pw = generatePassword();
    if (!pw) return;
    input.value = pw;
    input.dispatchEvent(new Event('input'));
    input.focus();
});

copyBtn.addEventListener('click', async () => {
    const pw = input.value;
    if (!pw) return;
    try {
        await navigator.clipboard.writeText(pw);
    } catch (e) {
        input.select();
        document.execCommand('copy');
    }
    const orig = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    setTimeout(() => { copyBtn.textContent = orig; }, 1500);
});

input.addEventListener('input', update);

toggle.addEventListener('click', () => {
    if (input.type === 'password') {
        input.type = 'text';
        toggle.textContent = 'Hide';
    } else {
        input.type = 'password';
        toggle.textContent = 'Show';
    }
});

renderChecks('');