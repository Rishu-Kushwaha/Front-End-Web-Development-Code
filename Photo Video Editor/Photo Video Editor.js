const $ = s => document.querySelector(s);
/* ---------- gallery (generated frames) ---------- */
const cats = ['All', 'Portrait', 'Landscape', 'Street', 'Product'];
const pal = [['#f6d365', '#fda085'], ['#2b5876', '#4e4376'], ['#134e5e', '#71b280'], ['#614385', '#516395'], ['#c33764', '#1d2671'], ['#e65c00', '#f9d423'], ['#0f2027', '#2c5364'], ['#b24592', '#f15f79'], ['#56ab2f', '#a8e063'], ['#3a7bd5', '#00d2ff'], ['#cb356b', '#bd3f32'], ['#232526', '#6b7b83']];
const online = { Portrait: 'https://picsum.photos/seed/csheet-portrait/640/480', Landscape: 'https://picsum.photos/seed/csheet-landscape/640/480', Street: 'https://picsum.photos/seed/csheet-street/640/480', Product: 'https://picsum.photos/seed/csheet-product/640/480' };
const frames = pal.map((p, i) => { const c = cats[1 + i % 4]; return { c, g: `linear-gradient(${30 + i * 25}deg,${p[0]},${p[1]})`, n: i + 1, src: online[c], up: false, alt: c + ' frame ' + (i + 1) } });
let cur = 'All', own = [];
function frameEl(f) {
    const d = document.createElement('div'); d.className = 'fr'; d.tabIndex = 0;
    if (f.src && f.up) { d.innerHTML = `<img alt="${f.alt || 'Uploaded photo'}" src="${f.src}"><i>${f.n}</i>`; d.title = 'Open in editor'; const go = () => { loadPhoto(f.src); $('#photo').scrollIntoView() }; d.onclick = go; d.onkeydown = e => e.key === 'Enter' && go() }
    else if (f.src) { d.innerHTML = `<img alt="${f.alt || f.c + ' frame ' + f.n}" src="${f.src}"><i>${f.n}</i>`; const im = d.querySelector('img'); im.addEventListener('error', () => { d.innerHTML = ''; d.style.background = f.g; d.setAttribute('role', 'img'); d.setAttribute('aria-label', f.c + ' frame ' + f.n); d.innerHTML = `<i>${f.n} ${f.c}</i>` }) }
    else { d.style.background = f.g; d.setAttribute('role', 'img'); d.setAttribute('aria-label', f.c + ' frame ' + f.n); d.innerHTML = `<i>${f.n} ${f.c}</i>` }
    return d
}
function drawSheet() { const s = $('#sheet'); s.innerHTML = '';[...own, ...frames].filter(f => cur === 'All' || f.c === cur).forEach(f => s.append(frameEl(f))) }
$('#tabs').append(...cats.map(c => { const b = document.createElement('button'); b.textContent = c; b.setAttribute('aria-pressed', c === cur); b.onclick = () => { cur = c;[...$('#tabs').children].forEach(x => x.setAttribute('aria-pressed', x === b)); drawSheet() }; return b }));
$('#addPh').onchange = e => { [...e.target.files].forEach(f => own.unshift({ c: 'Portrait', src: URL.createObjectURL(f), n: '+', alt: f.name, up: true })); cur = 'All'; drawSheet() };
drawSheet();
frames.slice(0, 6).forEach(f => $('#heroStrip').append(frameEl(f)));

/* ---------- shared filter controls ---------- */
const FX = [['b', 'Brightness', 100, 0, 200, '%'], ['c', 'Contrast', 100, 0, 200, '%'], ['s', 'Saturation', 100, 0, 200, '%'], ['h', 'Hue', 0, 0, 360, '°'], ['bl', 'Blur', 0, 0, 10, 'px'], ['g', 'Grayscale', 0, 0, 100, '%'], ['se', 'Sepia', 0, 0, 100, '%'], ['inv', 'Invert', 0, 0, 100, '%']];
const LOOKS = { Original: {}, Vivid: { c: 115, s: 150 }, Noir: { g: 100, c: 130, b: 95 }, Vintage: { se: 70, c: 90, s: 90, b: 105 }, Warm: { se: 30, s: 120, h: 350 }, Cool: { h: 190, s: 90, b: 105 }, Fade: { c: 80, b: 115, s: 80 }, Dramatic: { c: 150, s: 110, b: 85 } };
const base = () => Object.fromEntries(FX.map(f => [f[0], f[2]]));
const fstr = o => `brightness(${o.b}%) contrast(${o.c}%) saturate(${o.s}%) hue-rotate(${o.h}deg) blur(${o.bl}px) grayscale(${o.g}%) sepia(${o.se}%) invert(${o.inv}%)`;
function panel(host, st, onchange, extra) {
    host.innerHTML = '<h3>Looks</h3><div class="row" data-l></div><h3>Adjust</h3><div data-s></div>';
    const sl = {};
    FX.forEach(([k, n, d, mn, mx, u]) => {
        const l = document.createElement('label'); l.innerHTML = `${n}<input type="range" min="${mn}" max="${mx}" value="${d}" aria-label="${n}"><output>${d}${u}</output>`;
        const i = l.querySelector('input'), o = l.querySelector('output'); sl[k] = i;
        i.oninput = () => { st[k] = +i.value; o.textContent = i.value + u; onchange() }; host.querySelector('[data-s]').append(l)
    });
    const sync = () => FX.forEach(([k, , , , , u]) => { sl[k].value = st[k]; sl[k].nextElementSibling.textContent = st[k] + u });
    Object.entries(LOOKS).forEach(([n, v]) => { const b = document.createElement('button'); b.className = 'btn sm'; b.textContent = n; b.onclick = () => { Object.assign(st, base(), v); sync(); onchange() }; host.querySelector('[data-l]').append(b) });
    const ex = document.createElement('div'); ex.innerHTML = extra; host.append(ex);
    return { sync, root: ex }
}
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }

/* ---------- photo editor ---------- */
const P = { img: null, rot: 0, fx: 1, fy: 1, text: '', size: 48, ...base() };
const pc = $('#pc'), px = pc.getContext('2d');
const pp = panel($('#pside'), P, renderP, `
<h3>Transform</h3><div class="row"><button class="btn sm" data-a="rl">Rotate left</button><button class="btn sm" data-a="rr">Rotate right</button><button class="btn sm" data-a="fh">Flip horizontal</button><button class="btn sm" data-a="fv">Flip vertical</button></div>
<h3>Text</h3><input type="text" id="ptx" placeholder="Add a caption or watermark" aria-label="Caption text"><label><span>Size</span><input type="range" id="psz" min="16" max="160" value="48" aria-label="Text size"><output>48</output></label>
<h3>File</h3><div class="row"><button class="btn sm am" data-a="dl">Download PNG</button><button class="btn sm" data-a="jpg">Download JPG</button><button class="btn sm" data-a="rs">Reset all</button><label class="btn sm" style="cursor:pointer">New photo<input id="pf2" type="file" accept="image/*" hidden></label></div>
<p class="note" id="pn">Filters are applied in the exported file in Chrome, Edge and Firefox. Safari may export without filters.</p>`);
function renderP() {
    const i = P.img; if (!i) return; const q = P.rot % 180 !== 0, w = q ? i.naturalHeight : i.naturalWidth, h = q ? i.naturalWidth : i.naturalHeight;
    pc.width = w; pc.height = h; px.save(); px.filter = fstr(P); px.translate(w / 2, h / 2); px.rotate(P.rot * Math.PI / 180); px.scale(P.fx, P.fy);
    px.drawImage(i, -i.naturalWidth / 2, -i.naturalHeight / 2); px.restore(); px.filter = 'none';
    if (P.text) { px.font = `700 ${P.size * w / 1000 * 2}px "Bricolage Grotesque",sans-serif`; px.textAlign = 'center'; px.fillStyle = '#fff'; px.shadowColor = 'rgba(0,0,0,.6)'; px.shadowBlur = 8; px.fillText(P.text, w / 2, h - h * .06) }
}
function loadPhoto(src) { const i = new Image(); i.onload = () => { P.img = i; Object.assign(P, { rot: 0, fx: 1, fy: 1, ...base() }); pp.sync(); pc.hidden = false; $('#pe').hidden = true; renderP() }; i.src = src }
$('#pf').onchange = e => e.target.files[0] && loadPhoto(URL.createObjectURL(e.target.files[0]));
pp.root.querySelector('#pf2').onchange = e => e.target.files[0] && loadPhoto(URL.createObjectURL(e.target.files[0]));
pp.root.querySelector('#ptx').oninput = e => { P.text = e.target.value; renderP() };
pp.root.querySelector('#psz').oninput = e => { P.size = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; renderP() };
pp.root.onclick = e => {
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'rl') P.rot = (P.rot + 270) % 360; if (a === 'rr') P.rot = (P.rot + 90) % 360; if (a === 'fh') P.fx *= -1; if (a === 'fv') P.fy *= -1;
    if (a === 'rs') { Object.assign(P, { rot: 0, fx: 1, fy: 1, text: '', ...base() }); pp.sync(); pp.root.querySelector('#ptx').value = '' }
    if ((a === 'dl' || a === 'jpg') && P.img) { pc.toBlob(b => dl(b, 'edited-photo.' + (a === 'dl' ? 'png' : 'jpg')), a === 'dl' ? 'image/png' : 'image/jpeg', .92); return }
    renderP()
};

/* ---------- video editor ---------- */
const V = { speed: 1, vol: 1, t0: 0, t1: 0, ...base() };
const vv = $('#vv');
const vp = panel($('#vside'), V, () => vv.style.filter = fstr(V), `
<h3>Clip</h3>
<label><span>Speed</span><input type="range" id="vsp" min="0.25" max="3" step="0.25" value="1" aria-label="Speed"><output>1×</output></label>
<label><span>Volume</span><input type="range" id="vvo" min="0" max="100" value="100" aria-label="Volume"><output>100</output></label>
<label><span>Start (s)</span><input type="number" id="vt0" min="0" step="0.1" value="0" aria-label="Trim start seconds"><output></output></label>
<label><span>End (s)</span><input type="number" id="vt1" min="0" step="0.1" value="0" aria-label="Trim end seconds"><output></output></label>
<div class="row"><button class="btn sm" data-v="si">Set start here</button><button class="btn sm" data-v="ei">Set end here</button></div>
<h3>Export</h3><div class="row"><button class="btn sm" data-v="snap">Capture still</button><button class="btn sm am" data-v="exp">Export clip</button><label class="btn sm" style="cursor:pointer">New video<input id="vf2" type="file" accept="video/*" hidden></label></div>
<p class="note" id="vn" role="status">Export plays the trimmed clip in real time and records it with your filters.</p>`);
function loadVideo(f) { vv.src = URL.createObjectURL(f); vv.hidden = false; $('#ve').hidden = true; vv.onloadedmetadata = () => { V.t0 = 0; V.t1 = +vv.duration.toFixed(1); vp.root.querySelector('#vt0').value = 0; vp.root.querySelector('#vt1').value = V.t1; vv.style.filter = fstr(V) } }
$('#vf').onchange = e => e.target.files[0] && loadVideo(e.target.files[0]);
vp.root.querySelector('#vf2').onchange = e => e.target.files[0] && loadVideo(e.target.files[0]);
const vr = id => vp.root.querySelector(id);
vr('#vsp').oninput = e => { V.speed = +e.target.value; vv.playbackRate = V.speed; e.target.nextElementSibling.textContent = V.speed + '×' };
vr('#vvo').oninput = e => { vv.volume = e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value };
vr('#vt0').onchange = e => { V.t0 = +e.target.value; vv.currentTime = V.t0 };
vr('#vt1').onchange = e => { V.t1 = +e.target.value };
vv.addEventListener('timeupdate', () => { if (!vv.paused && V.t1 > V.t0 && vv.currentTime >= V.t1 && !V.rec) { vv.pause(); vv.currentTime = V.t0 } });
function frameTo(c) { c.width = vv.videoWidth; c.height = vv.videoHeight; const x = c.getContext('2d'); x.filter = fstr(V); x.drawImage(vv, 0, 0, c.width, c.height) }
vp.root.onclick = e => {
    const a = e.target.dataset.v; if (!a || !vv.videoWidth) return; const n = vr('#vn');
    if (a === 'si') { V.t0 = +vv.currentTime.toFixed(1); vr('#vt0').value = V.t0 }
    if (a === 'ei') { V.t1 = +vv.currentTime.toFixed(1); vr('#vt1').value = V.t1 }
    if (a === 'snap') { const c = document.createElement('canvas'); frameTo(c); c.toBlob(b => dl(b, 'frames.png')) }
    if (a === 'exp') {
        if (!window.MediaRecorder) { n.textContent = 'Your browser cannot record video. Try Chrome or Edge.'; return }
        const c = document.createElement('canvas'); c.width = vv.videoWidth; c.height = vv.videoHeight; const x = c.getContext('2d');
        const st = c.captureStream(30); try { const ct = (vv.captureStream || vv.mozCaptureStream).call(vv); ct.getAudioTracks().forEach(t => st.addTrack(t)) } catch (_) { }
        const ch = [], r = new MediaRecorder(st); r.ondataavailable = d => d.data.size && ch.push(d.data);
        r.onstop = () => { V.rec = false; vv.pause(); n.textContent = 'Done. Your download should start now.'; dl(new Blob(ch, { type: 'video/webm' }), 'edited-video.webm') };
        V.rec = true; vv.currentTime = V.t0;
        vv.onseeked = () => {
            vv.onseeked = null; r.start(); vv.play(); n.textContent = 'Recording…';
            (function loop() {
                if (!V.rec) return; x.filter = fstr(V); x.drawImage(vv, 0, 0, c.width, c.height);
                if (vv.currentTime >= V.t1 || vv.ended) { r.stop(); return } requestAnimationFrame(loop)
            })()
        }
    }
};
$('#cf').onsubmit = e => { e.preventDefault(); $('#cm').textContent = 'Request Sent. We will get back to you soon.'; e.target.reset() };