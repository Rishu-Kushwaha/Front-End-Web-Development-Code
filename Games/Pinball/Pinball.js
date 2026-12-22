const $ = id => document.getElementById(id);
const g = $('c').getContext('2d');
const R = 9, GRAVITY = 900;

// ---------- Table ----------
const walls = [
    [10, 200, 10, 520], [10, 520, 105, 620], [390, 200, 390, 680], [355, 180, 355, 690],
    [355, 520, 255, 620], [355, 680, 390, 680],
    [55, 430, 55, 500], [305, 430, 305, 500]
];
for (let i = 0; i < 20; i++) {
    const a = Math.PI * (1 + i / 20), b = Math.PI * (1 + (i + 1) / 20);
    walls.push([200 + 190 * Math.cos(a), 200 + 190 * Math.sin(a), 200 + 190 * Math.cos(b), 200 + 190 * Math.sin(b)]);
}
const slings = [[55, 500, 105, 555], [305, 500, 255, 555]];
const bumpers = [[115, 200], [250, 190], [182, 285]].map(([x, y]) => ({ x, y, r: 25, lit: 0 }));
const targets = [90, 136, 182, 228, 274].map(x => ({ x, y: 105, hit: false }));
const flippers = [{ x: 105, y: 620, dir: 1, a: .5, w: 0, on: false }, { x: 255, y: 620, dir: -1, a: .5, w: 0, on: false }];

// ---------- State ----------
let balls = [], sparks = [], score = 0, left = 3, mult = 1, hits = 0;
let state = 'start', charge = 0, charging = false, saveTime = 0;
let shake = 0, tilt = 0, tilted = false, banner = '', bannerTime = 0;
let best = 0, muted = false, audio;
try { best = +localStorage.getItem('neonPinballBest') || 0; } catch (e) { }

// ---------- Sound and effects ----------
function beep(freq, len = .08) {
    if (muted || !audio) return;
    const o = audio.createOscillator(), v = audio.createGain();
    o.type = 'square'; o.frequency.value = freq;
    v.gain.setValueAtTime(.06, audio.currentTime);
    v.gain.exponentialRampToValueAtTime(.001, audio.currentTime + len);
    o.connect(v).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + len);
}
function burst(x, y, color) {
    for (let i = 0; i < 12; i++)
        sparks.push({ x, y, vx: (Math.random() - .5) * 300, vy: (Math.random() - .5) * 300, life: .4, color });
}
function say(text) { banner = text; bannerTime = 1.5; }
function add(points) { score += points * mult; }

// ---------- Game flow ----------
const newBall = () => balls.push({ x: 372, y: 668, vx: 0, vy: 0, trail: [] });
function serve() { newBall(); tilted = false; tilt = 0; saveTime = 0; }
function start() {
    score = 0; left = 3; mult = 1; hits = 0; balls = []; sparks = [];
    targets.forEach(t => t.hit = false);
    serve(); state = 'play'; $('overlay').hidden = true;
}
function overlay(title, msg, label) {
    $('title').textContent = title; $('msg').textContent = msg;
    $('play').textContent = label; $('overlay').hidden = false;
}
function pause() {
    if (state === 'play') { state = 'pause'; release(false); flippers.forEach(f => f.on = false); overlay('Paused', 'Take a break', 'Resume'); }
    else if (state === 'pause') { state = 'play'; $('overlay').hidden = true; }
}
function gameOver() {
    state = 'over';
    const record = score > best;
    if (record) { best = score; try { localStorage.setItem('neonPinballBest', best); } catch (e) { } }
    overlay(record ? 'New best!' : 'Game over', 'Score: ' + score, 'Play again');
}

// ---------- Controls ----------
const inLane = b => b.x > 355 && b.y > 640 && Math.abs(b.vy) < 60;
function press() { if (state === 'play' && balls.some(inLane)) charging = true; }
function release(fire = true) {
    if (charging && fire) balls.filter(inLane).forEach(b => {
        b.vy = -(950 + 450 * charge); saveTime = saveTime || 10; beep(200, .2);
    });
    charging = false; charge = 0;
}
function flip(i, on) {
    if (on && (tilted || state !== 'play')) return;
    if (on && !flippers[i].on) beep(120, .04);
    flippers[i].on = on;
}
function nudge() {
    if (state !== 'play' || tilted) return;
    shake = .25; tilt += 1;
    balls.filter(b => !inLane(b)).forEach(b => { b.vx += (Math.random() - .5) * 220; b.vy -= 120; });
    if (tilt > 3) { tilted = true; saveTime = 0; flippers.forEach(f => f.on = false); say('TILT'); }
}
function mute() { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; }
function unlock() { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); }

const keys = { ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1 };
addEventListener('keydown', e => {
    unlock();
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.code in keys) flip(keys[e.code], true);
    if (e.repeat) return;
    if (e.code === 'Space') state === 'play' ? press() : state === 'pause' ? pause() : start();
    if (e.code === 'KeyN') nudge();
    if (e.code === 'KeyP') pause();
    if (e.code === 'KeyM') mute();
});
addEventListener('keyup', e => {
    if (e.code in keys) flip(keys[e.code], false);
    if (e.code === 'Space') release();
});
function hold(id, down, up) {
    const el = $(id);
    el.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); down(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, up));
}
hold('left', () => flip(0, true), () => flip(0, false));
hold('right', () => flip(1, true), () => flip(1, false));
hold('launch', press, () => release());
$('nudge').onclick = nudge; $('pause').onclick = pause; $('mute').onclick = mute;
$('play').onclick = e => { e.target.blur(); unlock(); state === 'pause' ? pause() : start(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });

// ---------- Physics ----------
function collide(b, x1, y1, x2, y2, thick, bounce, f) {
    const dx = x2 - x1, dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy)));
    const px = x1 + dx * t, py = y1 + dy * t, d = Math.hypot(b.x - px, b.y - py), min = R + thick;
    if (d >= min || !d) return;
    const nx = (b.x - px) / d, ny = (b.y - py) / d;
    b.x = px + nx * min; b.y = py + ny * min;
    const sx = f ? -f.w * (py - f.y) : 0, sy = f ? f.w * (px - f.x) : 0;
    const vn = (b.vx - sx) * nx + (b.vy - sy) * ny;
    if (vn < 0) { b.vx -= (1 + bounce) * vn * nx; b.vy -= (1 + bounce) * vn * ny; return { nx, ny, vn }; }
}
const tip = f => [f.x + f.dir * 62 * Math.cos(f.a), f.y + 62 * Math.sin(f.a)];

function step(dt) {
    for (const f of flippers) {
        const old = f.a;
        f.a += Math.max(-14 * dt, Math.min(14 * dt, (f.on ? -.5 : .5) - f.a));
        f.w = f.dir * (f.a - old) / dt;
    }
    for (const b of balls) {
        b.vy += GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        for (const s of walls) collide(b, ...s, 3, .45);
        for (const f of flippers) collide(b, f.x, f.y, ...tip(f), 6, .3, f);
        for (const s of slings) {
            const c = collide(b, ...s, 4, .5);
            if (c && c.vn < -80 && !tilted) { b.vx += c.nx * 260; b.vy += c.ny * 260; add(50); beep(330); burst(b.x, b.y, '#3df5ff'); }
        }
        for (const m of bumpers) {
            const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy);
            if (d && d < m.r + R) {
                b.x = m.x + dx / d * (m.r + R); b.y = m.y + dy / d * (m.r + R);
                b.vx = dx / d * 520; b.vy = dy / d * 520;
                m.lit = .15; add(100); beep(520); burst(b.x, b.y, '#ffe63d');
                if (++hits % 15 === 0 && balls.length === 1) { newBall(); newBall(); balls[1].vy = -1100; balls[2].vy = -1300; say('MULTIBALL'); }
            }
        }
        for (const t of targets) if (!t.hit && Math.hypot(b.x - t.x, b.y - t.y) < R + 10) {
            t.hit = true; add(250); beep(780); burst(t.x, t.y, '#ff3df2');
        }
        const v = Math.hypot(b.vx, b.vy);
        if (v > 1500) { b.vx *= 1500 / v; b.vy *= 1500 / v; }
    }
    if (targets.every(t => t.hit)) {
        add(2000); mult = Math.min(5, mult + 1); say('MULTIPLIER x' + mult); beep(1040, .3);
        targets.forEach(t => t.hit = false);
    }
    // balls bounce off each other
    balls.forEach((a, i) => balls.slice(i + 1).forEach(b => {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (!d || d >= R * 2) return;
        const nx = dx / d, ny = dy / d, o = (R * 2 - d) / 2, p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        if (p > 0) { a.vx -= p * nx; a.vy -= p * ny; b.vx += p * nx; b.vy += p * ny; }
    }));
    const before = balls.length;
    balls = balls.filter(b => b.y < 710);
    if (balls.length < before && !balls.length) {
        beep(90, .5);
        if (saveTime > 0) { serve(); say('BALL SAVED'); }
        else { left--; mult = 1; if (left > 0) serve(); else gameOver(); }
    }
}

// ---------- Drawing ----------
function line(x1, y1, x2, y2, w, color) {
    g.strokeStyle = g.shadowColor = color; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function circle(x, y, r, color) {
    g.fillStyle = g.shadowColor = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
function draw() {
    g.save(); g.shadowBlur = 0; g.fillStyle = '#12103a'; g.fillRect(0, 0, 400, 700);
    if (shake > 0) g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
    g.shadowBlur = 12;
    walls.forEach(s => line(...s, 4, '#3df5ff'));
    slings.forEach(s => line(...s, 7, '#ff3df2'));
    targets.forEach(t => circle(t.x, t.y, 10, t.hit ? '#ff3df2' : '#3b3575'));
    bumpers.forEach(m => { circle(m.x, m.y, m.r, m.lit > 0 ? '#fff' : '#ffe63d'); circle(m.x, m.y, m.r * .6, '#12103a'); });
    flippers.forEach(f => line(f.x, f.y, ...tip(f), 12, tilted ? '#666' : '#ff3df2'));
    balls.forEach(b => {
        b.trail.forEach((p, i) => { g.globalAlpha = i / 30; circle(p[0], p[1], R * i / 8, '#3df5ff'); });
        g.globalAlpha = 1; circle(b.x, b.y, R, '#eef6ff');
    });
    sparks.forEach(s => { g.globalAlpha = Math.max(0, s.life * 2.5); circle(s.x, s.y, 2, s.color); });
    g.globalAlpha = 1;
    if (charge) line(397, 680, 397, 680 - charge * 200, 5, '#ffe63d');
    g.textAlign = 'center'; g.font = 'bold 24px system-ui'; g.fillStyle = '#fff';
    if (bannerTime > 0) g.fillText(banner, 182, 380);
    g.font = '12px system-ui';
    if (saveTime > 0) g.fillText('Ball save ' + Math.ceil(saveTime), 182, 680);
    g.restore();
    $('score').textContent = score; $('balls').textContent = left;
    $('multi').textContent = 'x' + mult; $('best').textContent = Math.max(best, score);
}

let last = performance.now();
function loop(now) {
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    if (state === 'play') {
        if (charging) charge = Math.min(1, charge + dt);
        saveTime = Math.max(0, saveTime - dt); tilt = Math.max(0, tilt - dt * .4);
        shake -= dt; bannerTime -= dt;
        bumpers.forEach(m => m.lit -= dt);
        for (let i = 0; i < 8 && state === 'play'; i++) step(dt / 8);
        balls.forEach(b => { b.trail.push([b.x, b.y]); if (b.trail.length > 8) b.trail.shift(); });
        sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; });
        sparks = sparks.filter(s => s.life > 0);
    }
    draw();
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);