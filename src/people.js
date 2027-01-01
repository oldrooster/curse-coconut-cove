// Everybody except Tilly: people, ghosts, coconuts and one pelican, all put together from the same few shapes.
// Each is added to its room by itself, looks at Tilly, blinks, and moves its mouth when its voice is the one speaking.
import * as THREE from 'three';
import * as T from './textures.js';
import { Kit } from './build.js';
import { std as cloth } from './characters.js';

const { damp, clamp, lerp, smoothstep } = THREE.MathUtils;
export const voice = { who: '' }; // whoever's line is on screen: set by main.js

const made = new Map();
const keep = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
const mat = (c, o = {}) => keep(c + JSON.stringify(o), () => cloth(c, { side: THREE.DoubleSide, ...o }));
const spook = c => keep('ghost' + c, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).lerp(new THREE.Color('#b9c8ff'), .5), emissive: '#5068d8', emissiveIntensity: .32, roughness: 1, side: THREE.DoubleSide }));
const dark = () => mat('#100c12'), ball = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 20, 14).scale(x, y, z);
const part = (to, m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const e = new THREE.Mesh(geo, m); e.position.set(x, y, z); e.rotation.set(rx, ry, rz); e.castShadow = true; to.add(e); return e; };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function eye(to, r, x, y, z, lid, iris, ry = 0, rest = -.1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; to.add(g);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), keep('eye' + iris, () => new THREE.MeshStandardMaterial({ map: T.eye(iris), roughness: .2 }))));
  const l = part(g, lid, new THREE.SphereGeometry(r * 1.09, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2)); l.userData.rest = rest; return l;
}
const blinker = lids => { let b = 1 + Math.random() * 3; return dt => { b -= dt; if (b < -.14) b = 1.5 + Math.random() * 3.5; for (const l of lids) l.rotation.x = b < 0 ? 1.1 : l.userData.rest - .25; }; };

// A brim folded up against the crown. points: 3 for a tricorn, 2 for an admiral's hat
function brim(points, r, tall) {
  const pts = [[.62, .03], [.8, 0], [1, 0], [1.02, .02], [.8, .03], [.62, .06]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), g = new THREE.LatheGeometry(pts, 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x), q = smoothstep(d, r * .62, r), c = Math.abs(Math.cos(points / 2 * (a - (points === 3 ? Math.PI / 2 : 0)))) ** 1.5;
    const k = lerp(d, lerp(r * .72, r * 1.2, c), q); p.setXYZ(i, Math.cos(a) * k, p.getY(i) + q * lerp(tall, r * .1, c), Math.sin(a) * k);
  }
  g.computeVertexNormals(); return g;
}
const HATS = { // k: kit on top of the head, r: the head's radius, m: the hat's colour
  tricorn(k, r, m, trim) { k.add(m, brim(3, r * 1.75, r * .8)); k.lathe(m, [[r * .98, 0], [r, r * .3], [r * .8, r * .75], [0, r * .85]], 0, 0, 0, 24); k.add(trim, new THREE.TorusGeometry(r * .99, r * .06, 6, 30).rotateX(Math.PI / 2), 0, r * .12); },
  bicorne(k, r, m, trim) { k.add(m, brim(2, r * 1.9, r * 1.9)); k.lathe(m, [[r, 0], [r * 1.02, r * .6], [r * .8, r * 1.5], [0, r * 1.7]], 0, 0, 0, 24); k.add(trim, new THREE.TorusGeometry(r, r * .07, 6, 30).rotateX(Math.PI / 2), 0, r * .12); k.ball(trim, r * .25, 0, r * 1.05, r * 1.42, 0, 0, 0, 1, 1, .4); },
  cap(k, r, m, trim) { k.cyl(m, r * 1.05, r * .85, r * .45, 0, r * .35, 0); k.cyl(trim, r * .88, r * .88, r * .16, 0, r * .06, 0); k.ball(dark(), r * .75, 0, 0, r * .5, .25, 0, 0, 1, .12, .7); k.ball(trim, r * .14, 0, r * .36, r * .98, 0, 0, 0, 1, 1, .5); },
  top(k, r, m, trim) { k.cyl(m, r * .95, r * .82, r * 1.5, 0, r * .75, 0); k.cyl(m, r * 1.45, r * 1.45, r * .07, 0, 0, 0); k.cyl(trim, r * .87, r * .87, r * .25, 0, r * .18, 0); },
  chef(k, r, m) { k.cyl(m, r * .9, r * .86, r * .7, 0, r * .3, 0); for (let i = 0; i < 7; i++) k.ball(m, r * .5, Math.cos(i * .9) * r * .55, r * .9, Math.sin(i * .9) * r * .55); k.ball(m, r * .6, 0, r * 1.05, 0); },
  bandana(k, r, m) { k.ball(m, r * 1.06, 0, -r * .3, 0, -.15, 0, 0, 1, .95, 1.02); k.ball(m, r * .2, r * .5, -r * .35, -r * .9); for (const s of [-1, 1]) k.ball(m, r * .2, r * .5 + s * r * .15, -r * .75, -r * 1.02, 0, 0, s * .3, .7, 2, .4); },
  night(k, r, m, trim) { k.tube(m, [[0, -r * .1, 0], [0, r * .8, -r * .1], [r * .7, r * 1.1, -r * .2], [r * 1.25, r * .3, -r * .1]], r * .42); k.lathe(m, [[r * 1.02, -r * .1], [r * .9, r * .4], [r * .4, r * .9]], 0, 0, 0, 20); k.ball(trim, r * .3, r * 1.3, r * .1, -r * .1); },
  bonnet(k, r, m, trim) { k.ball(m, r * 1.15, 0, -r * .25, -r * .2, -.3, 0, 0, 1, 1, .95); k.add(trim, new THREE.TorusGeometry(r * 1.05, r * .12, 6, 26), 0, -r * .25, r * .1, -.15); },
  helmet(k, r, m) { k.ball(m, r * 1.1, 0, -r * .2, 0, 0, 0, 0, 1, .95, 1.05); k.lathe(m, [[r * 1.05, -r * .15], [r * 1.5, -r * .25]], 0, 0, 0, 24); k.ball(m, r * .14, 0, r * .85, 0); },
};

/* ---------- A person, about 1.9 tall with a hat on. Feet at y, facing `face` (0 is towards the camera) ---------- */
// id: whose voice it has. wide, belly, h: shape. arms: down, hips, fold, counter, up or cane. See town.js for examples
export function person(S, o) {
  const g = new THREE.Group(), c = o.ghost ? spook : mat, k = new Kit(), w = o.wide ?? 1, b = o.belly ?? 0; g.position.set(o.x, o.y ?? 0, o.z); g.rotation.y = o.face ?? 0; g.scale.setScalar(o.h ?? 1); S.scene.add(g);
  const coat = c(o.coat ?? '#46607a'), skin = c(o.skin ?? '#e0a583'), legs = c(o.legs ?? '#3b3448'), boot = c(o.boot ?? '#3a241a'), hair = c(o.hair ?? '#4a3222'), trim = o.ghost ? c('#ffffff') : mat(o.trim ?? '#c99a45', { metalness: .5, roughness: .45 }), shirt = c(o.shirt ?? '#e6dac0');
  const low = o.dress || o.ghost;
  if (low) k.lathe(coat, [[o.ghost ? .1 : .4 * w, o.ghost ? .25 : 0], [.37 * w, .3], [.27 * w, .68], [.2 * w + b * .6, .95]], 0, 0, 0, 30);
  else for (const s of [-1, 1]) { k.tube(legs, [[s * .1 * w, .95, 0], [s * .115 * w, .5, .025], [s * .12 * w, .15, 0]], .09, 10); k.ball(boot, .1, s * .125 * w, .06, .06, 0, s * .2, 0, .85, .65, 1.6); k.cyl(boot, .105, .088, .28, s * .12 * w, .2, 0); }
  if (o.tails) k.lathe(coat, [[.34 * w, .42], [.28 * w, .7], [.2 * w + b * .7, .97]], 0, 0, 0, 30);
  k.add(coat, new THREE.LatheGeometry(new THREE.SplineCurve([[.17, .84], [.195 + b, .98], [.2 + b * .9, 1.12], [.2 + b * .3, 1.3], [.16, 1.42], [.07, 1.48]].map(q => new THREE.Vector2(...q))).getPoints(26), 30), 0, 0, 0, 0, 0, 0, w, 1, .84 + b * .6);
  k.cyl(skin, .06, .07, .14, 0, 1.5, 0); k.add(c(o.scarf ?? o.shirt ?? '#e6dac0'), new THREE.TorusGeometry(.078, .032, 8, 20).rotateX(Math.PI / 2), 0, 1.475, .005);
  k.add(c(o.belt ?? '#2a1a14'), new THREE.TorusGeometry(1, .09, 8, 30).rotateX(Math.PI / 2), 0, .95, 0, 0, 0, 0, (.19 + b) * w, .3, (.16 + b) * 1.02); k.box(trim, .07, .06, .02, 0, .92, (.17 + b) * 1.04, .01);
  for (const y of [1.08, 1.2, 1.32]) k.ball(trim, .014, 0, y, lerp(.175, .155, (y - 1.08) * 4) + b * (1.3 - (y - 1.08) * 4), 0, 0, 0, 1, 1, .5);
  if (o.apron) { k.ball(c(o.apron), .2 + b * .9, 0, .88, .05, 0, 0, 0, .95 * w, 1.75, .78 + b); k.box(c(o.apron), .2, .28, .02, 0, 1.12, .155 + b * .75, .008, -.1); }
  const A = { down: s => [[s * .3, 1.12, .03], [s * .28, .9, .1]], hips: s => [[s * .47, 1.13, -.02], [s * .26, .98, .12]], fold: s => [[s * .34, 1.13, .12 + b], [s * -.05, 1.15 + s * .03, .27 + b * 1.2]], counter: s => [[s * .34, 1.13, .14], [s * .2, 1.06, .4]], up: s => s > 0 ? [[.42, 1.3, .1], [.46, 1.62, .18]] : [[-.3, 1.12, .03], [-.28, .9, .1]], cane: s => [[s * .33, 1.12, .12], [s * .03, 1.05, .34]] }[o.arms ?? 'down'];
  for (const s of [-1, 1]) {
    const [e, h] = A(s), sh = [s * .175 * w, 1.37, 0], ex = [e[0] * w, e[1], e[2]], hx = [h[0] * w, h[1], h[2]];
    k.ball(c(o.sleeve ?? o.coat ?? '#46607a'), .082, ...sh); k.tube(c(o.sleeve ?? o.coat ?? '#46607a'), [sh, ex, hx], .06, 14); k.ball(shirt, .066, ...hx, 0, 0, 0, 1, .8, 1);
    const end = new THREE.Vector3(...hx).sub(new THREE.Vector3(...ex)).normalize().multiplyScalar(.075);
    if (o.hook && s > 0) { const m = mat('#c9a04a', { metalness: .8, roughness: .3 }); k.cyl(m, .05, .06, .07, hx[0], hx[1], hx[2]); k.add(m, new THREE.TorusGeometry(.065, .016, 8, 20, 4.2), hx[0] + end.x * 1.7, hx[1] + end.y * 1.7, hx[2] + end.z * 1.7, 0, Math.PI / 2, 2.6); }
    else k.ball(skin, .055, hx[0] + end.x, hx[1] + end.y, hx[2] + end.z, 0, 0, 0, .9, 1.1, 1);
  }
  if (o.arms === 'cane') k.cyl(boot, .016, .012, 1, 0, .52, .36);
  if (o.extra) o.extra(k, c);
  k.flush(g);

  const head = new THREE.Group(), R = .18 * (o.head ?? 1), q = new Kit(); head.position.set(0, 1.55 + R * .8, .01); g.add(head);
  q.ball(skin, R, 0, 0, 0, 0, 0, 0, o.face2 ?? .96, 1.12, .95); q.ball(skin, R * .72, 0, -R * .5, R * .16, 0, 0, 0, 1, .8, .95); // jaw
  const nose = o.nose ?? 1; q.ball(c(o.blush ?? '#cf7d62'), R * .24 * nose, 0, -R * .06, R * (.98 + .08 * nose), .2, 0, 0, .85, .95, 1.15);
  for (const s of [-1, 1]) { q.ball(skin, R * .24, s * R * .96, -R * .06, 0, 0, 0, 0, .5, 1, .8); q.ball(c(o.blush ?? '#cf7d62'), R * .2, s * R * .56, -R * .3, R * .68, 0, 0, 0, 1, .8, .5); }
  const H = o.style ?? 'short';
  if (H !== 'bald') q.ball(hair, R * 1.08, 0, R * .2, -R * .22, 0, 0, 0, 1, 1.02, .98);
  if (H === 'bald') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.ball(hair, R * .28, s * R * .88, R * (.05 - i * .2), -R * (.25 + i * .12));
  if (H === 'long' || H === 'plait') { q.ball(hair, R * .95, 0, -R * .5, -R * .42, 0, 0, 0, 1.12, 1.5, .6); for (const s of [-1, 1]) q.ball(hair, R * .26, s * R * .95, -R * .5, R * .1, 0, 0, s * .1, .8, 3, 1); }
  if (H === 'plait') for (let i = 0; i < 6; i++) q.ball(hair, R * (.3 - i * .025), R * .9, -R * (1 + i * .36), R * .35);
  if (H === 'bun') { q.ball(hair, R * .5, 0, R * 1.25, -R * .3); for (const s of [-1, 1]) q.ball(hair, R * .3, s * R * .8, R * .45, R * .35); }
  if (H === 'curly') for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 26 * 1.5, d = Math.sqrt(Math.max(0, 1 - y * y)); if (Math.sin(a) * d > .45 && y < .7) continue; q.ball(hair, R * .36, Math.cos(a) * d * R * 1.05, y * R * 1.1 + R * .15, Math.sin(a) * d * R - R * .12); }
  if (o.beard) { const L = o.beard; for (let r = 0; r < 3 + L * 3; r++) { const v = r / (2 + L * 3), n = Math.max(1, Math.round(5 - v * 4)); for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) * 2 - 1; q.ball(hair, R * (.36 - v * .08), u * R * (.78 - v * .4), -R * (.55 + v * L * 1.5), R * (.72 - Math.abs(u) * .45 + v * .1), 0, 0, 0, 1, 1.25, .8); } } for (const s of [-1, 1]) q.ball(hair, R * .3, s * R * .86, -R * .3, R * .25, 0, 0, 0, .7, 1.5, .9); }
  if (o.tash) for (const s of [-1, 1]) { q.ball(hair, R * .22, s * R * .24, -R * .36, R * 1.02, 0, 0, s * -.3, 1.6 * o.tash, .6, .6); if (o.tash > 1) q.ball(hair, R * .12, s * R * .62 * o.tash, -R * .26, R * .92, 0, 0, s * .6, 1.5, .7, .7); }
  if (o.glasses) { for (const s of [-1, 1]) q.add(trim, new THREE.TorusGeometry(R * .32, R * .035, 6, 22), s * R * .4, R * .16, R * 1.02); q.cyl(trim, R * .03, R * .03, R * .2, 0, R * .16, R * 1.06, 0, 0, Math.PI / 2); }
  if (o.patch) { q.ball(dark(), R * .3, R * .38, R * .16, R * .84, 0, .35, 0, 1, 1, .4); q.add(dark(), new THREE.TorusGeometry(R * 1.05, R * .03, 5, 30), 0, R * .25, 0, Math.PI / 2 - .1, .25); }
  if (o.earring) q.add(trim, new THREE.TorusGeometry(R * .14, R * .03, 6, 16), -R * 1.02, -R * .4, 0, 0, Math.PI / 2);
  if (o.hat) { q.at(0, R * .62, -R * .08, 0, () => HATS[o.hat](q, R, c(o.hatColor ?? '#3d2c44'), trim), -.1, o.tilt ?? -.07); }
  if (o.feather) { const f = new THREE.PlaneGeometry(.1, .5, 2, 10), p = f.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / .5 + .5; p.setXYZ(i, p.getX(i) * Math.sin(v * 2.6 + .3) + v * v * .2, v * .42, -v * v * .22); } f.computeVertexNormals(); q.add(c(o.feather), f, R * .9, R * .9, -R * .2, 0, 0, -.35); }
  q.flush(head);
  const lids = [], brows = []; for (const s of [-1, 1]) { if (!(o.patch && s > 0)) lids.push(eye(head, R * .24, s * R * .38, R * .14, R * .78, skin, o.iris ?? '#5d6f3a', s * .2, o.sleepy ?? -.12)); brows.push(part(head, hair, new THREE.CapsuleGeometry(R * (o.brow ?? .07), R * .36, 3, 8).rotateZ(Math.PI / 2), s * R * .4, R * .52, R * .94, 0, s * .35, s * (o.angry ?? -.12))); }
  const mouth = part(head, mat('#5a1f22'), ball(R * .2, 1.25, .5, .4), 0, -R * .56, R * .84), blink = blinker(lids), seed = o.x * 3.1 + o.z;
  const me = {
    group: g, head, id: o.id, watch: true, get visible() { return g.visible; }, set visible(v) { g.visible = v; },
    update(t, dt, hero) {
      if (!g.visible) return; const on = voice.who === o.id;
      const yaw = me.watch ? wrap(Math.atan2(hero.x - g.position.x, hero.z - g.position.z) - g.rotation.y) : 0;
      head.rotation.y = damp(head.rotation.y, Math.abs(yaw) > 2 ? 0 : clamp(yaw, -.9, .9), 3, dt); head.rotation.x = damp(head.rotation.x, on ? Math.sin(t * 7) * .09 : o.sleepy > .5 ? .3 : .02, 9, dt); head.rotation.z = Math.sin(t * .7 + seed) * .03 + (on ? Math.sin(t * 4.3) * .05 : 0);
      mouth.scale.y = damp(mouth.scale.y, on ? .6 + Math.abs(Math.sin(t * 12)) * 2 : .35, 25, dt); brows.forEach((e, i) => { e.position.y = R * .52 + (on ? Math.sin(t * 5) * R * .05 : 0); });
      g.scale.y = (o.h ?? 1) * (1 + Math.sin(t * 1.5 + seed) * .006); if (o.ghost) { g.position.y = (o.y ?? 0) + .12 + Math.sin(t * 1.2 + seed) * .07; g.rotation.z = Math.sin(t * .8 + seed) * .03; }
      if (lids.length && !(o.sleepy > .8)) blink(dt); else for (const l of lids) l.rotation.x = 1.1;
    },
  };
  S.folk.push(me); return me;
}
// The villain. He takes up room
export const gristle = (S, o) => person(S, { id: 'gristle', h: 1.22, wide: 1.42, belly: .1, coat: '#5b2452', legs: '#2a2030', shirt: '#b9b08a', scarf: '#8f8a66', hair: '#14101a', skin: '#c9a48a', beard: 1.5, tash: 1.7, hat: 'bicorne', hatColor: '#26303a', feather: '#8a5fb0', tails: true, hook: true, arms: 'hips', nose: 1.5, brow: .13, angry: .42, iris: '#a8d84a', earring: true, head: 1.02, ...o });

/* ---------- Somebody who is currently a coconut ---------- */
export function nut(S, o) {
  const r = o.r ?? .17, g = new THREE.Group(), husk = S.M.husk, k = new Kit(), pale = mat(o.hair ?? '#e8e4da'); g.position.set(o.x, o.y + r, o.z); S.scene.add(g); part(g, husk, ball(r, 1, 1.08, 1));
  const lids = [], face = o.face ?? 0; for (const s of [-1, 1]) { lids.push(eye(g, r * .235, s * r * .34, r * .2, r * .84, husk, o.iris ?? '#5d6f3a', s * .12, o.sleepy ?? .05)); part(g, pale, ball(r * .15, 1.7, .5, .6), s * r * .37, r * .57, r * .92, 0, 0, s * .22 * (o.angry ? -1.6 : 1)); }
  part(g, husk, ball(r * .17), 0, -r * .06, r * 1.05); const mouth = part(g, dark(), ball(r * .15, 1.1, .7, .4), 0, -r * .57, r * .86);
  if (o.tash) for (const s of [-1, 1]) k.ball(pale, r * .22, s * r * .31, -r * .28, r * .95, 0, 0, s * -.35, 1.7, .62, .6);
  if (o.beard) for (let i = 0; i < 16; i++) { const a = (i % 8) / 7 * 2 - 1, y = i > 7 ? 1 : 0; k.ball(pale, r * .3, a * r * (.8 - y * .35), -r * (.55 + y * .5), r * (.7 - Math.abs(a) * .4), 0, 0, 0, 1, 1.6, .7); }
  if (o.glasses) for (const s of [-1, 1]) k.add(mat('#c99a45', { metalness: .5 }), new THREE.TorusGeometry(r * .32, r * .04, 6, 20), s * r * .36, r * .2, r * 1.06);
  if (o.hat) k.at(0, r * .82, 0, 0, () => HATS[o.hat](k, r * .8, mat(o.hatColor ?? '#22305c'), mat(o.trim ?? '#c99a45', { metalness: .5 })), -.1, -.12);
  k.flush(g); const blink = blinker(lids); let hop = 0, was = false;
  const me = { group: g, id: o.id, base: g.position.clone(), lift: 0, get visible() { return g.visible; }, set visible(v) { g.visible = v; },
    update(t, dt, hero) {
      if (!g.visible) return; const on = voice.who === o.id; if (on && !was) hop = 1; was = on; hop = Math.max(0, hop - dt * 1.3);
      g.position.y = me.base.y + Math.abs(Math.sin(hop * 7)) * .07 * hop + me.lift; g.rotation.y = damp(g.rotation.y, face + clamp(wrap(Math.atan2(hero.x - g.position.x, hero.z - g.position.z) - face), -.9, .9), 3, dt);
      g.rotation.z = Math.sin(t * 1.3 + o.x * 5) * .03 + (on ? Math.sin(t * 9) * .05 : 0); mouth.scale.y = on ? .6 + Math.abs(Math.sin(t * 13)) * 1.5 : .6; blink(dt);
    } };
  S.folk.push(me); return me;
}

/* ---------- The pelican. feed() makes it open wide and swallow; hold(true) puts a stamp's handle in its beak ---------- */
export function pelican(S, { x, y, z, face = .5 }) {
  const bird = new THREE.Group(), p = new Kit(), { M } = S; bird.position.set(x, y, z); bird.rotation.y = face; S.scene.add(bird);
  const white = mat('#e9e4e0'), wing = mat('#8b93ad'), billM = mat('#f0a032', { roughness: .5 }), pouchM = mat('#e8813a', { roughness: .6 });
  p.ball(white, .25, 0, .33, -.04, -.35, 0, 0, .95, 1, 1.3); for (const s of [-1, 1]) { p.ball(wing, .22, s * .19, .36, -.1, -.5, 0, s * .1, .38, .9, 1.45); p.cyl(billM, .016, .016, .16, s * .07, .07, 0); p.ball(billM, .06, s * .07, .012, .04, 0, 0, 0, 1, .25, 1.4); }
  p.ball(wing, .1, 0, .36, -.4, -.3, 0, 0, 1, .4, 1.6); p.tube(white, [[0, .42, .14], [0, .58, .25], [0, .75, .18], [0, .92, .12]], .075, 18); p.flush(bird);
  const head = new THREE.Group(), jaw = new THREE.Group(); head.position.set(0, .96, .13); bird.add(head);
  part(head, white, ball(.115, .95, 1, 1.1)); for (const i of [-1, 0, 1]) part(head, white, ball(.02, .7, 3, .7), i * .025, .12, -.06, -.7, 0, i * .3);
  part(head, billM, ball(.27, .2, .09, 1), 0, -.02, .33, .16); head.add(jaw); jaw.position.set(0, -.045, .09); part(jaw, billM, ball(.26, .18, .05, 1), 0, -.01, .24, .16); part(jaw, pouchM, ball(.2, .3, .55, 1.05), 0, -.06, .18, .16);
  const blink = blinker([-1, 1].map(s => eye(head, .036, s * .075, .035, .07, white, '#c9a227', s * .75, .15)));
  const handle = new THREE.Group(); part(handle, M.oak, ball(.05, 1, 1.3, 1), 0, .1, 0); part(handle, M.oak, new THREE.CylinderGeometry(.025, .04, .14, 12), 0, .02, 0); part(handle, M.brass, new THREE.CylinderGeometry(.045, .045, .03, 14), 0, -.05, 0); handle.position.set(.05, .06, .3); handle.rotation.set(.3, 0, -.9); jaw.add(handle); handle.visible = false;
  let gulp = 0, held = false;
  const me = { group: bird, id: 'pelican', get visible() { return bird.visible; }, set visible(v) { bird.visible = v; }, feed() { gulp = 2.2; }, still() { gulp = 0; handle.visible = held; }, hold(on) { held = on; if (gulp <= 1.2) handle.visible = on; },
    update(t, dt, hero) {
      if (!bird.visible) return; gulp = Math.max(0, gulp - dt); if (gulp > 0 && gulp < 1.2) handle.visible = held; const wide = gulp > 1.1 ? 1 : gulp > .9 ? (gulp - .9) * 5 : 0;
      head.rotation.y = damp(head.rotation.y, clamp(wrap(Math.atan2(hero.x - bird.position.x, hero.z - bird.position.z) - bird.rotation.y), -1.1, 1.1) * .8, 2.5, dt); head.rotation.x = damp(head.rotation.x, wide ? -.6 : gulp > 0 ? -.95 : .12 + Math.sin(t * .8) * .05, 7, dt);
      jaw.rotation.x = damp(jaw.rotation.x, wide * .6 + (handle.visible ? .1 : .02), 10, dt); bird.scale.y = 1 + Math.sin(t * 1.6) * .012; blink(dt);
    } };
  S.folk.push(me); return me;
}
