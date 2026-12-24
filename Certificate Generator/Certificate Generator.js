const $ = id => document.getElementById(id);
const cert = $('cert'), ctx = cert.getContext('2d');
const pad = $('pad'), pen = pad.getContext('2d');
const W = cert.width, H = cert.height;
const images = { logo: null, sign: null, bg: null };
const fields = ['template', 'accent', 'font', 'org', 'title', 'name', 'desc', 'date', 'certId', 'signer'];
let drawn = false, drawing = false;

const themes = {
  classic: { paper: '#fffaf0', ink: '#2b2b2b' },
  modern: { paper: '#ffffff', ink: '#14304d' },
  royal: { paper: '#111c3a', ink: '#f5efe0' },
  minimal: { paper: '#ffffff', ink: '#222222' }
};

function text(str, y, size, font, color, x = W / 2, maxWidth = 1300) {
  const weight = font === 'Great Vibes' ? 400 : font === 'Poppins' ? 400 : 700;
  do { ctx.font = `${weight} ${size}px "${font}"`; }
  while (ctx.measureText(str).width > maxWidth && --size > 12);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(str, x, y);
}

function wrap(str, y, maxWidth, color) {
  ctx.font = '400 30px Poppins';
  const lines = [''];
  for (const word of str.split(/\s+/)) {
    const test = (lines.at(-1) + ' ' + word).trim();
    if (ctx.measureText(test).width > maxWidth && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = test;
  }
  lines.slice(0, 4).forEach((l, i) => text(l, y + i * 46, 30, 'Poppins', color));
}

function fit(img, cx, cy, maxW, maxH) {
  const s = Math.min(maxW / img.width, maxH / img.height);
  ctx.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2, img.width * s, img.height * s);
}

function frame(type, color) {
  ctx.strokeStyle = ctx.fillStyle = color;
  const box = (gap, width) => { ctx.lineWidth = width; ctx.strokeRect(gap, gap, W - gap * 2, H - gap * 2); };
  if (type === 'modern') {
    ctx.fillRect(0, 0, 55, H);
    ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W - 280, 0); ctx.lineTo(W, 280); ctx.fill();
  } else if (type === 'minimal') {
    box(50, 3);
  } else {
    box(35, 18); box(65, 3);
    if (type === 'royal') [[65, 65], [W - 65, 65], [65, H - 65], [W - 65, H - 65]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
    });
  }
}

function draw(recipient = $('name').value) {
  const type = $('template').value, accent = $('accent').value;
  const { paper, ink } = themes[type];
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  if (images.bg) ctx.drawImage(images.bg, 0, 0, W, H);
  frame(type, accent);

  if (images.logo) fit(images.logo, W / 2, 165, 260, 130);
  text($('org').value, 285, 42, 'Cinzel', ink);
  text($('title').value, 390, 72, 'Playfair Display', accent);
  text('This certificate is proudly presented to', 470, 30, 'Poppins', ink);
  text(recipient, 605, 110, $('font').value, ink);
  ctx.fillStyle = accent;
  ctx.fillRect(400, 640, 800, 3);
  wrap($('desc').value, 705, 1100, ink);

  const d = $('date').value;
  const date = d ? new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  text(date, 935, 30, 'Poppins', ink, 360, 360);
  if (images.sign) fit(images.sign, 1240, 895, 300, 110);
  else if (drawn) fit(pad, 1240, 895, 300, 110);
  [[360, 'Date'], [1240, $('signer').value]].forEach(([x, label]) => {
    ctx.fillStyle = ink;
    ctx.fillRect(x - 180, 955, 360, 2);
    text(label, 995, 28, 'Poppins', ink, x, 360);
  });

  if ($('seal').checked) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const r = i % 2 ? 72 : 84, a = i * Math.PI / 30;
      ctx.lineTo(W / 2 + r * Math.cos(a), 935 + r * Math.sin(a));
    }
    ctx.fill();
    text('★', 958, 70, 'Poppins', paper);
  }
  text('Certificate ID: ' + $('certId').value, 1052, 22, 'Poppins', ink);
}

function save() {
  try {
    localStorage.setItem('certData', JSON.stringify(Object.fromEntries(fields.map(f => [f, $(f).value]))));
  } catch { }
}
function update() { draw(); save(); }

// Image uploads
['logo', 'sign', 'bg'].forEach(key => $(key).addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) { images[key] = null; return draw(); }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => { images[key] = img; draw(); };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}));

// Signature pad
function point(e) {
  const r = pad.getBoundingClientRect();
  return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height];
}
pad.onpointerdown = e => {
  drawing = true;
  pad.setPointerCapture(e.pointerId);
  pen.lineWidth = 4; pen.lineCap = 'round'; pen.strokeStyle = '#1a3a8f';
  pen.beginPath(); pen.moveTo(...point(e));
};
pad.onpointermove = e => {
  if (!drawing) return;
  pen.lineTo(...point(e)); pen.stroke();
  drawn = true; draw();
};
pad.onpointerup = pad.onpointercancel = () => drawing = false;
$('clearSign').onclick = () => {
  pen.clearRect(0, 0, pad.width, pad.height);
  drawn = false; images.sign = null; $('sign').value = '';
  draw();
};

// Export
const fileName = n => (n.trim().replace(/[\\/:*?"<>|]+/g, '') || 'certificate');

function makePdf(names) {
  if (!window.jspdf) return $('status').textContent = 'PDF library did not load. Check your internet connection.';
  const pdf = new jspdf.jsPDF({ orientation: 'landscape', unit: 'px', format: [W, H], compress: true });
  const baseId = $('certId').value;
  names.forEach((n, i) => {
    if (names.length > 1) $('certId').value = `${baseId}-${i + 1}`;
    if (i) pdf.addPage([W, H], 'landscape');
    draw(n);
    pdf.addImage(cert.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
  });
  $('certId').value = baseId;
  draw();
  pdf.save(names.length > 1 ? 'certificates.pdf' : fileName(names[0]) + '.pdf');
  $('status').textContent = `${names.length} certificate(s) saved as PDF.`;
}

$('png').onclick = () => {
  const a = document.createElement('a');
  a.download = fileName($('name').value) + '.png';
  a.href = cert.toDataURL('image/png');
  a.click();
};
$('pdf').onclick = () => makePdf([$('name').value]);
$('print').onclick = () => window.print();
$('bulk').onclick = () => {
  const names = $('names').value.split('\n').map(n => n.trim()).filter(Boolean);
  if (!names.length) return $('status').textContent = 'Add at least one name in the bulk box.';
  makePdf(names);
};
$('csv').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  const rows = (await file.text()).split(/\r?\n/).map(r => r.split(',')[0].replace(/"/g, '').trim()).filter(Boolean);
  if (rows[0]?.toLowerCase() === 'name') rows.shift();
  $('names').value = rows.join('\n');
};

$('reset').onclick = () => {
  try { localStorage.removeItem('certData'); } catch { }
  location.reload();
};

// Start
$('date').value = new Date().toLocaleDateString('en-CA');
$('certId').value = 'CERT-' + Date.now().toString().slice(-6);
try {
  const saved = JSON.parse(localStorage.getItem('certData')) || {};
  fields.forEach(f => { if (f in saved) $(f).value = saved[f]; });
} catch { }
fields.concat('seal').forEach(f => $(f).addEventListener('input', update));
draw();
Promise.all(['400 40px "Great Vibes"', '700 40px "Playfair Display"', '700 40px Cinzel', '400 40px Poppins']
  .map(f => document.fonts.load(f))).finally(() => draw());