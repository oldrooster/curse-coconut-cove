// Surface textures: a few painted images from assets/, and the rest drawn on 2D canvases.
import * as THREE from 'three';

let seed = 7;
export const seeds = { get now() { return seed; }, set now(v) { seed = v; } }; // rooms are built in any order, so each starts from its own seed

export const rnd = (a = 1, b) => {
  seed = (seed * 16807) % 2147483647;
  const r = seed / 2147483647;
  return b === undefined ? r * a : a + r * (b - a);
};

export function canvasTex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Painted source images, and the lettering used on signs. Everything else is drawn by the functions below.
const art = {};
export const loadArt = () => Promise.all([
  ...['floor', 'sky', 'dusk', 'storm', 'poster'].map(async n => { const im = art[n] = new Image(); im.src = new URL(`../assets/${n}.jpg`, import.meta.url); await im.decode(); }),
  document.fonts.load('40px "Pirata One"').catch(() => {}), // without it, signs are in Georgia
]);
export const picture = n => canvasTex(art[n].naturalWidth, art[n].naturalHeight, g => g.drawImage(art[n], 0, 0));

// The painting is one tile of eight planks. Sliding each row by its own amount hides the repeat.
export const floor = () => canvasTex(2048, 2048, (g, w, h) => {
  const im = art.floor, s = im.width / 8;
  for (let r = 0; r < 16; r++) {
    const off = rnd(1024) | 0;
    for (let x = -off; x < w; x += 1024) g.drawImage(im, 0, (r % 8) * s, im.width, s, x, r * 128, 1024, 128);
  }
  for (let i = 0; i < 40; i++) blotch(g, rnd(w), rnd(h), rnd(60, 260), '0,0,0', .2);
}, { repeat: true });

const blotch = (g, x, y, r, color, a) => {
  const k = g.createRadialGradient(x, y, 0, x, y, r);
  k.addColorStop(0, `rgba(${color},${a})`);
  k.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = k;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};

function grain(g, w, h, n, dark, light) {
  for (let i = 0; i < n; i++) {
    const y = rnd(h), amp = rnd(1, 5), f = rnd(.004, .014), p = rnd(6.28);
    g.strokeStyle = rnd() < .65 ? `rgba(${dark},${rnd(.08, .4)})` : `rgba(${light},${rnd(.04, .2)})`;
    g.lineWidth = rnd(.5, 2.4);
    g.beginPath();
    for (let x = -10; x <= w + 10; x += 16) g.lineTo(x, y + Math.sin(x * f + p) * amp);
    g.stroke();
  }
}

// Neutral carved wood: tinted by material colour. Grain runs along U.
export const wood = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#b9a894'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) blotch(g, rnd(w), rnd(h), rnd(40, 130), rnd() < .5 ? '60,40,25' : '255,235,205', .22);
  grain(g, w, h, 170, '45,26,14', '255,236,205');
}, { repeat: true });

export const stone = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#8e8a84'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) blotch(g, rnd(w), rnd(h), rnd(8, 70), rnd() < .6 ? '40,38,42' : '220,212,200', .22);
  g.strokeStyle = 'rgba(30,28,32,.5)';
  for (let i = 0; i < 7; i++) {
    let x = rnd(w), y = rnd(h); g.lineWidth = rnd(.6, 1.8); g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 12; j++) g.lineTo(x += rnd(-22, 26), y += rnd(-20, 24));
    g.stroke();
  }
}, { repeat: true });

export const brick = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#17110f'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 10; r++) for (let c = -1; c < 6; c++) {
    g.fillStyle = `hsl(${rnd(8, 20)} ${rnd(20, 34)}% ${rnd(14, 26)}%)`;
    g.beginPath(); g.roundRect(c * 100 + (r % 2) * 50 + 4, r * 51 + 4, 92, 43, 7); g.fill();
  }
}, { repeat: true });

export const landscape = i => canvasTex(256, 200, (g, w, h) => {
  const k = g.createLinearGradient(0, 0, 0, h);
  k.addColorStop(0, '#2e3a40'); k.addColorStop(.55, '#a0875a'); k.addColorStop(.6, '#33382a'); k.addColorStop(1, '#12150f');
  g.fillStyle = k; g.fillRect(0, 0, w, h);
  g.fillStyle = '#14160f';
  for (let j = 0; j < 9; j++) { const x = rnd(w), s = rnd(14, 34); g.beginPath(); g.ellipse(x, h * .58 - s * .4, s * .7, s, 0, 0, 7); g.fill(); }
  if (i) { g.fillRect(100, 62, 60, 62); g.beginPath(); g.moveTo(92, 64); g.lineTo(130, 30); g.lineTo(168, 64); g.fill(); g.fillStyle = '#d9a34e'; g.fillRect(124, 78, 8, 12); }
  for (let j = 0; j < 20; j++) blotch(g, rnd(w), rnd(h), rnd(20, 60), '10,8,4', .3);
});

export const cobweb = () => canvasTex(512, 512, (g, w) => {
  g.strokeStyle = 'rgba(215,225,235,.55)';
  const A = Math.PI / 2, n = 7, ends = [];
  for (let i = 0; i <= n; i++) ends.push([i / n * A, rnd(.72, .98) * w]);
  g.lineWidth = 1.6;
  for (const [a, r] of ends) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
  g.lineWidth = 1.1;
  for (let k = .12; k < .98; k += rnd(.06, .1)) for (let i = 0; i < n; i++) {
    if (rnd() < .1) continue;
    const [a, r] = ends[i], [b, s] = ends[i + 1], m = (a + b) / 2, q = (r + s) / 2 * k * .86;
    g.beginPath(); g.moveTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
    g.quadraticCurveTo(Math.cos(m) * q, Math.sin(m) * q, Math.cos(b) * s * k, Math.sin(b) * s * k); g.stroke();
  }
});

export const softDot = () => canvasTex(128, 128, g => {
  const k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.3, 'rgba(255,255,255,.5)'); k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k; g.fillRect(0, 0, 128, 128);
});

export const eye = iris => canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#e6dfd0'; g.fillRect(0, 0, w, h);
  g.translate(w * .25, h / 2); // SphereGeometry maps u = .25 to +Z
  g.fillStyle = '#1a120c'; g.beginPath(); g.ellipse(0, 0, 25, 25, 0, 0, 7); g.fill();
  g.fillStyle = iris; g.beginPath(); g.ellipse(0, 0, 21, 21, 0, 0, 7); g.fill();
  g.fillStyle = '#080506'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-7, -8, 5, 0, 7); g.fill();
});

// The view through a doorway: light at head height, fading to dark
export const glow = (inner, outer) => canvasTex(128, 192, (g, w, h) => {
  g.fillStyle = outer; g.fillRect(0, 0, w, h);
  const k = g.createRadialGradient(w / 2, h * .6, 0, w / 2, h * .6, h * .55);
  k.addColorStop(0, inner); k.addColorStop(1, outer); g.fillStyle = k; g.fillRect(0, 0, w, h);
});

/* ---------- Ashore ---------- */
// A wall of upright boards, flaking paint over bare wood. One unique canvas for a whole back wall
export const planks = (wUnits, hUnits, tint = '#2f6a70') => canvasTex(Math.min(4096, Math.round(wUnits * 220)), 1024, (g, w, h) => {
  const px = w / wUnits; g.fillStyle = '#1a1212'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w;) {
    const b = rnd(.24, .36) * px; g.save(); g.beginPath(); g.rect(x + 2, 0, b - 4, h); g.clip();
    g.fillStyle = tint; g.fillRect(x, 0, b, h); g.fillStyle = rnd() < .5 ? `rgba(0,0,10,${rnd(.04, .24)})` : `rgba(255,235,200,${rnd(.02, .12)})`; g.fillRect(x, 0, b, h);
    for (let i = 0; i < 9; i++) { g.save(); g.translate(x + rnd(b), rnd(h)); g.scale(.18, 1); blotch(g, 0, 0, rnd(50, 190), rnd() < .5 ? '78,56,42' : '16,14,26', rnd(.15, .6)); g.restore(); }
    for (let i = 0; i < 7; i++) { g.strokeStyle = `rgba(14,8,12,${rnd(.1, .4)})`; g.lineWidth = rnd(.6, 2); const q = x + rnd(b); g.beginPath(); for (let y = 0; y <= h; y += 40) g.lineTo(q + Math.sin(y * .01 + i) * 3, y); g.stroke(); }
    g.restore(); x += b;
  }
});
// A painted board. lines: text, or [text, size]
export const sign = (w, h, lines, { board = '#7b4f2c', ink = '#f3dfae', font = 'Pirata One' } = {}) => canvasTex(Math.round(w * 400), Math.round(h * 400), (g, W, H) => {
  g.fillStyle = board; g.fillRect(0, 0, W, H); grain(g, W, H, H / 5, '30,16,8', '255,226,170');
  for (let i = 0; i < 9; i++) blotch(g, rnd(W), rnd(H), rnd(20, 90), '20,10,6', .25);
  g.textAlign = 'center'; g.textBaseline = 'middle'; const sizes = lines.map(l => (Array.isArray(l) ? l[1] : .3) * 400), all = sizes.reduce((a, b) => a + b, 0); let y = (H - all) / 2;
  lines.forEach((l, i) => { const t = Array.isArray(l) ? l[0] : l; g.font = `${sizes[i] * .95}px "${font}",Georgia,serif`; y += sizes[i] / 2; g.fillStyle = 'rgba(20,8,4,.75)'; g.fillText(t, W / 2 + 3, y + 4, W * .92); g.fillStyle = ink; g.fillText(t, W / 2, y, W * .92); y += sizes[i] / 2; });
});
// One palm leaf, tip at the top. Cut out with alphaTest
export const frond = () => canvasTex(256, 768, (g, w, h) => {
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) for (const s of [-1, 1]) {
    const v = i / 46, y = h - 30 - v * (h - 60), l = (w * .47) * Math.sin(Math.PI * (v * .8 + .16)) * rnd(.86, 1);
    g.fillStyle = `hsl(${rnd(140, 168)} ${rnd(38, 56)}% ${rnd(20, 36)}%)`; g.beginPath(); g.moveTo(w / 2, y + 13); g.quadraticCurveTo(w / 2 + s * l * .6, y - 24, w / 2 + s * l, y - 18 + l * .25); g.quadraticCurveTo(w / 2 + s * l * .5, y + 6, w / 2, y - 13); g.fill();
  }
  g.strokeStyle = '#8c9a55'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 30); g.stroke();
});
// Hairy brown shell
export const husk = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#7a4a28'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) blotch(g, rnd(w), rnd(h), rnd(14, 60), rnd() < .5 ? '40,20,10' : '190,125,70', .3);
  for (let i = 0; i < 620; i++) { const x = rnd(w), y = rnd(h); g.strokeStyle = rnd() < .5 ? `rgba(40,20,10,${rnd(.2, .7)})` : `rgba(214,150,92,${rnd(.15, .6)})`; g.lineWidth = rnd(.6, 1.8); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd(-5, 5), y + 9, x + rnd(-8, 8), y + rnd(12, 26)); g.stroke(); }
}, { repeat: true });

// What is underfoot out of doors: 'sand', 'grass', 'ash' or 'cobbles'
// A compass rose, to float on the sea of a map
export const compass = () => canvasTex(512, 512, (g, w) => {
  g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2); g.strokeStyle = g.fillStyle = '#f0d9a8'; g.lineWidth = 5; for (const r of [118, 132]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  for (let i = 0; i < 8; i++) { const l = i % 2 ? 120 : 190; g.save(); g.rotate(i * Math.PI / 4); for (const s of [-1, 1]) { g.fillStyle = s < 0 ? '#f0d9a8' : '#a8603a'; g.beginPath(); g.moveTo(0, -l); g.lineTo(s * 24, -24); g.lineTo(0, 0); g.fill(); } g.restore(); }
  g.fillStyle = '#f0d9a8'; g.font = '64px "Pirata One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, x, y] of [['N', 0, -222], ['E', 224, 0], ['S', 0, 224], ['W', -222, 0]]) g.fillText(t, x, y);
});

export const ground = kind => canvasTex(1024, 1024, (g, w, h) => {
  const [base, lo, hi] = { sand: ['#d8b27c', '150,100,70', '255,232,180'], grass: ['#4d6a3a', '24,44,34', '150,170,84'], cobbles: ['#3a3040', '20,16,26', '120,104,120'], ash: ['#4a3c48', '24,16,26', '150,90,80'] }[kind];
  const wrapped = (x, y, r, c, a) => { for (const i of [-w, 0, w]) for (const j of [-h, 0, h]) if (x + i + r > 0 && x + i - r < w && y + j + r > 0 && y + j - r < h) blotch(g, x + i, y + j, r, c, a); };
  g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) wrapped(rnd(w), rnd(h), rnd(40, 170), rnd() < .5 ? lo : hi, .16);
  if (kind === 'cobbles') for (let r = 0; r < 16; r++) for (let c = 0; c < 12; c++) for (const wrap of [0, w]) { const s = Math.sin(r * 91.7 + c * 37.3) * .5 + .5, x = (c + (r % 2) * .5) * w / 12 - (wrap && c > 5 ? wrap : 0), y = r * 64; g.fillStyle = `hsl(${268 + s * 40} ${10 + s * 8}% ${34 + s * 16}%)`; g.beginPath(); g.roundRect(x + 4, y + 4, w / 12 - 8, 55, 20); g.fill(); g.fillStyle = 'rgba(255,240,230,.10)'; g.beginPath(); g.roundRect(x + 12, y + 8, w / 12 - 30, 16, 8); g.fill(); }
  else for (let i = 0; i < 2600; i++) { const x = rnd(w), y = rnd(h), l = kind === 'grass' ? rnd(8, 26) : rnd(2, 7); g.strokeStyle = `rgba(${rnd() < .5 ? lo : hi},${rnd(.15, .5)})`; g.lineWidth = rnd(1, 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-6, 6), y - l); g.stroke(); }
}, { repeat: true });
