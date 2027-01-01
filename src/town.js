// Act One, Coconut Cove: the square, the tavern, the bakery and the shipyard. And the deck of the Definitely Fine
import * as THREE from 'three';
import * as T from './textures.js';
import { BACK } from './stage.js';
import { createShore, createInside, SEA } from './shells.js';
import { furnish, paints } from './props.js';

const { rnd } = T, { damp } = THREE.MathUtils;
export const MUNGO = { id: 'mungo', name: 'Mungo', h: 1.2, wide: 1.5, belly: .07, coat: '#8a4a2e', shirt: '#d8c9a0', legs: '#31405c', hair: '#3a2214', skin: '#c98a62', beard: .7, hat: 'bandana', hatColor: '#c0392f', earring: true, iris: '#4a6a8a', brow: .1, angry: .12 };

// Frilly, and enormous. s: size
export function bloomers(S, x, y, z, s = 1) {
  const g = new THREE.Group(), m = S.std('#f4e9e6', { roughness: 1, side: THREE.DoubleSide }), pink = S.std('#e0679a', { roughness: .9 }), add = (geo, mat, ...p) => { const e = new THREE.Mesh(geo, mat); e.position.set(...p); e.castShadow = true; g.add(e); return e; };
  const puff = (q, side) => { const geo = new THREE.SphereGeometry(.34, 24, 16).scale(1, 1.25, .5), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const f = 1 + .05 * Math.sin(a * 14); p.setXYZ(i, p.getX(i) * f, p.getY(i), p.getZ(i) * f); } geo.computeVertexNormals(); add(geo, m, side * .27, -.46, 0).rotation.z = side * .16; for (const r of [0, .09]) { const t = add(new THREE.TorusGeometry(.24 - r * .5, .05, 7, 26).rotateX(Math.PI / 2).scale(1, 1, .6), m, side * .34, -.84 - r, 0); t.rotation.z = side * .12; } add(new THREE.SphereGeometry(.05, 10, 8).scale(1.8, 1, .7), pink, side * .34, -.8, .17); };
  for (const s of [-1, 1]) puff(0, s); add(new THREE.CylinderGeometry(.36, .48, .3, 28).scale(1, 1, .5), m, 0, -.15, 0); add(new THREE.CylinderGeometry(.385, .385, .07, 28).scale(1, 1, .5), pink, 0, 0, 0); add(new THREE.SphereGeometry(.07, 10, 8).scale(1.8, 1, .7), pink, 0, 0, .2);
  g.position.set(x, y, z); g.scale.setScalar(s); S.scene.add(g); return g;
}

export function buildSquare() {
  const S = createShore(12, { ground: 'cobbles', land: true }), P = furnish(S), { k, M, hs, lantern, palm, bush, block, shade, plaque } = P;
  P.facade({ x0: -8.4, x1: -3.3, h: 3.5, tint: ['#c98a5a', '#bd7c4e', '#d0966a'], doors: [[-4.6]], panes: [[-6.9, 1.75, 1.5, 1.1]], roof: '#7a3340' });
  P.facade({ x0: .9, x1: 6.1, h: 3.9, tint: ['#4d5f9a', '#43548c', '#5a6ca6'], doors: [[2.6, 1.4]], panes: [[4.6, 1.8, 1.1, 1.1], [1.6, 3.4, .5, .6], [3.9, 3.4, .5, .6]], roof: '#3d5a4a' });
  plaque(2.3, .5, [['Crumb’s Bakery', .4]], -6.4, 2.78, -2.55, .03, { board: '#e8d7ae', ink: '#7a2d1b' }); plaque(2.7, .56, [['The Soggy Biscuit', .42]], 3.9, 2.88, -2.5, -.025, { board: '#6d2f2a' });
  P.back('bakery', 'Bakery', -4.6, 'square', { dx: -.1 }); P.back('tavern', 'The Soggy Biscuit', 2.6, 'square');
  P.side('jetty', 'Down to the jetty', -1, 'gate'); P.side('shipyard', 'Shipyard', 1, 'square');
  lantern(-3.15, 2.5, -2.35, 2.5, 6); lantern(1.05, 2.6, -2.35, 7, 6); lantern(6.3, 2.5, -2.35, 5, 5); for (const x of [-3.15, 1.05, 6.3]) k.tube(M.iron, [[x, 2.85, -2.85], [x, 2.95, -2.6], [x, 2.7, -2.35]], .016, 10);
  // Washing line
  k.tube(M.rope, [[-3.35, 3.5, -2.6], [-1.2, 3.1, -2.6], [.95, 3.5, -2.6]], .016, 20); const wash = bloomers(P, -2.5, 3.2, -2.58, .95); for (const [x, c] of [[-.35, '#8fb3a0'], [.2, '#c98a5a']]) k.box(P.std(c), .28, .5, .03, x, 2.7, -2.6, .01, 0, 0, .04);
  hs('washing', 'Washing line', [-1.5, 2.85, -2.55], [3, 1.3, .4], [-2.3, -1.3], { glow: [-3.3, .7, 2.05, 3.6, -2.75, -2.3] });
  // The well. The bucket end goes down, and the anchor holds the other end
  const WX = -1.1; for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const a = (i + (r % 2) / 2) / 12 * 6.283; k.box(M.stone, .3, .19, .2, WX + Math.sin(a) * .62, r * .19, -1.95 + Math.cos(a) * .5, .05, 0, a); } k.add(M.near, new THREE.CircleGeometry(.55, 24).rotateX(-Math.PI / 2), WX, .66, -1.95); for (const s of [-1, 1]) k.box(M.dark, .1, 2, .1, WX + s * .62, .4, -1.95, .02); k.cyl(M.oak, .07, .07, 1.5, WX, 2.15, -1.95, 0, 0, Math.PI / 2); k.tube(M.rope, [[WX - .1, 2.2, -1.95], [WX - .1, .6, -1.95]], .018, 4);
  for (const s of [-1, 1]) k.box(M.dark, 1.7, .06, .62, WX, 2.45, -1.95 + s * .24, .02, s * .7); k.tube(M.rope, [[WX + .1, 2.2, -1.95], [WX + .55, 2.1, -1.5], [WX + .6, 1.45, -1.45]], .018, 10);
  const hang = (y, build) => S.prop(WX + .6, y, -1.45, 0, 0, build), anchor = hang(.85, p => { p.cyl(M.iron, .035, .035, .6, 0, .3, 0); p.add(M.iron, new THREE.TorusGeometry(.09, .022, 8, 20), 0, .64, 0); p.cyl(M.iron, .025, .025, .36, 0, .5, 0, 0, 0, Math.PI / 2); p.add(M.iron, new THREE.TorusGeometry(.26, .035, 8, 20, Math.PI), 0, .26, 0, Math.PI); for (const s of [-1, 1]) p.add(M.iron, new THREE.ConeGeometry(.07, .15, 6), s * .26, .3, 0); });
  const bisc = hang(1.05, p => { p.cyl(P.std('#b07a3c', { roughness: 1 }), .2, .2, .07, 0, .2, 0, Math.PI / 2); p.add(M.rope, new THREE.TorusGeometry(.21, .015, 6, 20), 0, .2, 0, 0, Math.PI / 2); });
  block(WX - .7, WX + .8, -2.5, -1.3); shade(WX, -1.8, 2, 1.6); hs('well', 'Town well', [WX, 1.2, -1.9], [1.5, 2.3, 1.1], [WX + 1.2, -.9], { glow: [WX - .85, WX + .95, .03, 2.8, -2.5, -1.2] });
  // The founder
  k.box(M.stone, 1, .9, .8, 7.5, 0, -2.3, .06); k.box(M.stone, 1.2, .14, 1, 7.5, .9, -2.3, .04); const grey = '#8f8a9a';
  P.who({ id: 'statue', name: 'Statue', x: 7.5, y: 1.02, z: -2.3, h: .92, coat: grey, legs: grey, boot: grey, skin: grey, hair: grey, shirt: grey, scarf: grey, belt: grey, blush: grey, trim: grey, iris: grey, hat: 'top', hatColor: grey, tash: 1.5, arms: 'up', sleepy: 1 }, { gap: .9, side: 1, z: -1.1 }).watch = false; block(6.9, 8.1, -3, -1.8); plaque(.8, .3, [['Sir Reginald Cove', .12], ['Found it', .1]], 7.5, .5, -1.87);
  P.facade({ x0: 8.3, x1: 11.9, h: 3.7, tint: ['#8a3f4a', '#7c3742', '#984a54'], doors: [[9.5]], panes: [[11, 1.8, .9, 1.1]], roof: '#3a3a5a' }); plaque(2.4, .5, [['Museum of Piracy', .36]], 10.1, 2.85, -2.5, .02, { board: '#e8d7ae', ink: '#3a1c2a' }); P.back('museum', 'Museum of Piracy', 9.5, 'square'); lantern(8.5, 2.5, -2.35, 6, 5.5);
  // Notices
  for (const s of [-1, 1]) k.box(M.dark, .1, 1.9, .1, -7.4 + s * .62, 0, -1.75, .02); k.box(M.oak, 1.45, .95, .07, -7.4, .95, -1.75, .02); for (const [x, y, w, h, t, l] of [[-7.75, 1.6, .5, .34, .05, [['Missing', .11], ['one husband', .08]]], [-7.1, 1.5, .5, .5, -.05, [['Ship', .12], ['for hire', .1], ['ask Madge', .08]]], [-7.72, 1.2, .46, .26, -.03, [['No parking', .09]]]]) P.board(w, h, l, x, y, -1.7, t, { board: '#dcc690', ink: '#3a1c12' }); block(-8.1, -6.7, -2, -1.6); hs('notices', 'Notices', [-7.4, 1.3, -1.72], [1.5, 1.3, .3], [-7.1, -.9], { glow: [-8.15, -6.65, .05, 2, -1.85, -1.6] });
  P.who({ id: 'wick', name: 'Lamp-oil seller', x: 5.5, z: -1.85, coat: '#3f6a4a', legs: '#4a3a2a', hat: 'top', hatColor: '#2f3a30', hair: '#b0542a', tash: 1.1, nose: 1.5, arms: 'hips', h: .97, iris: '#6a8a3a' }, { side: -1 }); k.at(6.45, 0, -1.85, 0, () => { P.table(0, 0, .8, .6, .7); for (let i = 0; i < 5; i++) P.bottle(-.28 + i * .14, .7, .05, .26, 4); }); block(6, 6.9, -2.2, -1.5); P.plaque(.66, .24, [['Lamp oil', .16]], 6.45, .46, -1.52);
  for (const [x, z, s] of [[-9, -3.4, 1.6], [7.4, -4.4, 1.5], [9, -3.6, 1.7], [-.9, -4, 1.3], [.2, -4.4, 1.5], [-2.2, -4.5, 1.5], [6.8, -3.9, 1.2]]) bush(x, 0, z, s); palm(-.4, -5, 5, .8); palm(8.4, -5, 4.8, -1); palm(-9, -4.5, 5.2, .8);
  return P.done({ floor: 'marble', sounds: [{ name: 'waves', volume: .4 }], show(s) { wash.visible = !s.bloomers; anchor.visible = !s.anchor; bisc.visible = !!s.anchor; }, update(t) { wash.rotation.z = Math.sin(t * 1.1) * .05; anchor.rotation.z = Math.sin(t * .8) * .04; } });
}

export function buildTavern() {
  const S = createInside(7.6, { tint: '#7a4a34', holes: [-5.4] }), P = furnish(S), { k, M, hs, lamp, block, candle } = P;
  S.doorway(-5.4, { glow: T.glow('#6a7ac0', '#141838'), open: 1 }); P.back('square', 'Out to the square', -5.4, 'tavern'); P.side('cellar', 'Cellar steps', 1, 'tavern');
  P.counter(3.3, -1.95, 4.4, .62); block(1, 5.6, -3, -1.6); for (const y of [1.55, 2.15, 2.75]) { P.shelf(3.4, y, -2.85, 3.9); P.clutter(1.6, 5.2, y + .05, -2.84); } for (const x of [1.5, 5.3]) k.box(M.dark, .12, 3.2, .3, x, 0, -2.85, .02);
  P.who({ id: 'nell', name: 'Nell', x: 3, z: -2.45, coat: '#8a2f4a', sleeve: '#e6dac0', apron: '#d8cfb8', dress: true, wide: 1.2, belly: .04, hair: '#c9b8a0', style: 'bun', skin: '#dca07e', arms: 'counter', iris: '#4a6a8a', tilt: 0 }, { body: false, z: -1.15 }); for (const x of [1.9, 2.15, 4.4]) P.mug(x, 1.02, -1.9);
  k.cyl(M.china, .24, .2, .26, 4.95, 1.15, -1.9); for (let i = 0; i < 7; i++) k.cyl(P.std('#b07a3c', { roughness: 1 }), .11, .11, .05, 4.95 + Math.cos(i * 2.4) * .09, 1.3 + i * .025, -1.9 + Math.sin(i * 2.4) * .09, rnd(-.4, .4), 0, rnd(-.4, .4)); hs('biscuits', 'Bowl of biscuits', [4.95, 1.28, -1.88], [.65, .6, .55], [4.9, -1.15], { small: true, glow: [4.6, 5.3, 1.02, 1.6, -2.2, -1.55] });
  P.who({ ...MUNGO, x: -2.2, z: -2.05, arms: 'fold' }, { side: 1, gap: 1.15 }); P.table(-3.5, -1.9, 1.1, .8); P.mug(-3.3, .82, -1.85); P.mug(-3.7, .82, -2); candle(-3.5, .83, -1.75, .14); block(-4.1, -2.9, -2.4, -1.45);
  P.who({ id: 'teague', name: 'Two-Tooth Teague', x: .1, z: -1.95, coat: '#4f6a3a', hair: '#8a8578', style: 'long', hat: 'tricorn', hatColor: '#3a2a22', feather: '#c9a23a', patch: true, beard: .4, nose: 1.4, arms: 'hips', skin: '#d39a78' }, { side: -1, gap: 1 });
  // A piano that has seen things, and the wall of fame
  k.box(M.dark, 1.5, 1.25, .5, 6.55, 0, -2.6, .04); k.box(M.oak, 1.5, .08, .35, 6.55, .72, -2.25, .02); k.box(M.china, 1.35, .03, .2, 6.55, .8, -2.2, .004); for (let i = 0; i < 12; i++) if (i % 3) k.box(M.near, .05, .03, .12, 5.93 + i * .11, .825, -2.24, .004); candle(6.1, 1.25, -2.55, .16); candle(7, 1.25, -2.55, .1); block(5.8, 7.4, -3, -2.05); hs('piano', 'Piano', [6.55, .9, -2.4], [1.6, 1.5, .8], [6.2, -1.45]);
  for (let i = 0; i < 5; i++) S.smallPicture(-3.7 + i * .74, 3.15 + (i % 2) * .5, i % 2, rnd(-.06, .06)); P.plaque(1.6, .3, [['Wall of Infamy', .24]], -2.2, 2.62, -2.9, .02); hs('infamy', 'Wall of Infamy', [-2.1, 3.3, -2.9], [3.9, 1.3, .3], [-.9, -1.3], { glow: [-4.2, .1, 2.45, 4.05, -3, -2.75] });
  P.plaque(1.3, .34, [['Mind the step', .24]], -3.95, 1.9, -2.9, -.03); hs('step', 'Sign', [-3.95, 1.9, -2.88], [1.4, .5, .2], [-4.5, -1.2], { small: true, glow: [-4.7, -3.2, 1.6, 2.2, -2.99, -2.8] });
  lamp(3.2, 3, -1.2, 12, 7, '#ffae5a'); lamp(-3.4, 1.7, -1, 7, 5); for (const x of [-1.6, 2.4]) { k.cyl(M.dark, .03, .03, 1.2, x, 5, .3); S.lantern(x, 4.1, .3, 9, 8); } P.barrel(6.9, -1.1, .9); block(6.5, 7.3, -1.5, -.7); P.stool(1.9, -1.2); P.stool(-4.6, -1.3, .5);
  return P.done({ floor: 'wood', music: 'tavern', sounds: [{ name: 'murmur' }], show() {} });
}

export function buildBakery() {
  const S = createInside(6.4, { tint: '#b0794a', holes: [4], light: ['#ffe0b0', '#5a3030', 1.4] }), P = furnish(S), { k, M, hs, block, lamp } = P, crust = P.std('#b87434', { roughness: 1 });
  S.doorway(4, { glow: T.glow('#6a7ac0', '#141838'), open: 1 }); P.back('square', 'Out to the square', 4, 'bakery');
  P.counter(-.4, -1.9, 3, .62); block(-2, 1.2, -3, -1.55); for (const y of [1.6, 2.3]) { P.shelf(-.4, y, -2.85, 3); for (let i = 0; i < 7; i++) k.ball(crust, .16, -1.6 + i * .4, y + .06, -2.82, 0, rnd(1), 0, 1.2, .3, .8); } hs('bread', 'Flat loaves', [-.4, 2, -2.84], [3.1, 1.2, .35], [1.5, -1.2], { glow: [-1.95, 1.15, 1.45, 2.65, -2.99, -2.65] });
  P.who({ id: 'crumb', name: 'Mrs Crumb', x: -.5, z: -2.4, coat: '#5a7a9a', sleeve: '#dce4e0', apron: '#efe6d4', dress: true, wide: 1.25, belly: .06, hat: 'bonnet', hatColor: '#f0e8d8', trim: '#d88a9a', hair: '#8a5a3a', style: 'curly', arms: 'counter', skin: '#e2aa8a', h: .95 }, { body: false, z: -1.15, side: 1, gap: .8 });
  const jar = S.prop(-1.45, 1.02, -1.85, 0, 0, p => { p.lathe(P.std('#d8ecec', { roughness: .1, transparent: true, opacity: .35 }), [[0, 0], [.15, 0], [.17, .1], [.17, .3], [.13, .36], [.14, .4]], 0, 0, 0, 20); p.cyl(P.std('#efe0bc', { roughness: 1 }), .15, .14, .2, 0, .11, 0); for (const s of [-1, 1]) { p.ball(M.china, .035, s * .055, .17, .14); p.ball(M.near, .016, s * .055, .17, .175); } });
  hs('gerald', 'Jar', [-1.45, 1.22, -1.85], [.5, .6, .5], [-1.9, -1.15], { small: true, when: s => !s.gerald || s.baker, glow: [-1.7, -1.2, 1.03, 1.5, -2.1, -1.6] });
  const baker = P.coco({ id: 'bakerhome', name: 'Mr Crumb', x: .62, y: 1.02, z: -1.85, r: .17, hat: 'chef', hatColor: '#f4efe4', tash: true, hair: '#8a5a3a', when: s => s.baker }, { stand: [1.25, -1.1] }), pie = S.prop(.1, 1.03, -1.75, 0, 0, p => { p.lathe(crust, [[0, .16], [.1, .15], [.19, .07], [.2, .05], [.15, 0], [0, 0]], 0, 0, 0, 24); });
  // The oven
  k.box(M.brick, 2, 2, 1, -4, 0, -2.5, .1); k.box(M.brick, 1.1, 3.6, .7, -4, 2, -2.6, .05); k.add(M.near, new THREE.CircleGeometry(.5, 24, 0, Math.PI), -4, .8, -1.985); k.box(M.near, 1, .25, .02, -4, .56, -1.99, .004); k.box(M.stone, 1.5, .1, .3, -4, .46, -1.95, .02); for (let i = 0; i < 4; i++) S.flame(-4.3 + i * .2, .68, -1.9, 1.5); lamp(-4, 1, -1.3, 10, 5, '#ff8a3a').userData.fire = true; block(-5.1, -2.9, -3, -1.9); hs('oven', 'Oven', [-4, 1, -2.1], [2, 2, .7], [-3.6, -1.15], { glow: [-5.1, -2.9, .05, 2.1, -3, -1.75] });
  for (const [x, y] of [[2.1, 0], [2.6, 0], [2.3, .3]]) k.ball(P.cream, .3, x, .25 + y, -2.5, 0, 0, 0, .9, .85, .7); block(1.8, 2.9, -3, -2.2); P.shade(2.3, -2.4, 1.5, .8); hs('flour', 'Flour', [2.35, .45, -2.45], [1.2, .9, .7], [2, -1.4]); lamp(.3, 3.2, -.8, 11, 7, '#ffc070'); S.lantern(1.9, 3.5, -.6, 4, 5); k.cyl(M.dark, .02, .02, 1.9, 1.9, 4.6, -.6); P.rug(1, .9, 3, 1.3, '#4a6a7a');
  return P.done({ floor: 'wood', sounds: [{ name: 'fire', x: -4, volume: .5 }], show(s) { jar.visible = !s.gerald || !!s.baker; baker.visible = !!s.baker; pie.visible = !!s.baker && !s.pie; } });
}

// Her ship. Used in the yard, and far off at the beach
export function shipModel(P, x, y, z, s, ry = 0) {
  const { M } = P, hull = P.std('#b8652f', { map: M.oak.map, roughness: .75, side: THREE.DoubleSide }), patch = P.std('#4a7a9a', { roughness: .9 });
  const g = P.prop(x, y, z, 0, ry, p => {
    const geo = new THREE.SphereGeometry(1, 44, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const a = q.getX(i), b = q.getY(i); q.setXYZ(i, a * 2.6, b * 1.15 + Math.abs(a) ** 3 * .7 + (a > .5 ? (a - .5) * .5 : 0), q.getZ(i) * .8 * (1 - .2 * a * a)); } geo.computeVertexNormals(); p.add(hull, geo);
    for (const [r, m] of [[0, M.oak], [-.28, M.dark]]) { const e = []; for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, c = Math.cos(a), f = r ? .93 : 1; e.push([c * 2.6 * f, Math.abs(c) ** 3 * .7 + (c > .5 ? (c - .5) * .5 : 0) + r, Math.sin(a) * .8 * (1 - .2 * c * c) * (r ? .99 : 1)]); } p.tube(m, e, .05, 70, true); }
    p.box(M.oak, 4.4, .05, 1.2, 0, -.2, 0, .02); p.cyl(M.oak, .06, .09, 3.9, .1, 1.7, 0, 0, 0, .05); p.cyl(M.oak, .04, .04, 2.2, 0, 3, .05, 0, 0, Math.PI / 2 + .05); p.cyl(M.oak, .04, .07, 1.7, 3, .9, 0, 0, 0, -1.1); p.box(patch, .45, .36, .03, -.9, -.45, .68, .01, -.55, 0, .2); p.box(patch, .3, .3, .03, .9, -.3, .74, .01, -.35, 0, -.2); p.box(hull, .9, .75, 1.1, -1.9, -.05, 0, .05); for (const s of [-1, 1]) p.add(M.glass, new THREE.CircleGeometry(.11, 16), -1.9 + s * .2, .35, .56);
    for (const s of [-1, 1]) p.tube(M.rope, [[-.1, 3.5, 0], [s * 2.2, .5, .2]], .012, 6);
  }); g.scale.setScalar(s); const sail = bloomers(P, 0, 0, 0, 1.5); sail.position.set(0, 2.95, .1); g.add(sail); g.sail = sail; return g;
}

export function buildShipyard() {
  const S = createShore(8.4), P = furnish(S), { k, M, hs, lantern, palm, pile, block } = P;
  P.side('square', 'Back to the square', -1, 'shipyard'); P.side('lighthouse', 'Path to the lighthouse', 1, 'shipyard'); const ship = shipModel(P, 3.6, SEA + 1.05, -4.9, 1.15, .06); ship.sail.visible = false;
  hs('ship', 'The Definitely Fine', [3.6, 1.6, -4.2], [6.4, 4.2, .6], [2.6, -1.6], { face: Math.PI, glow: [.2, 7.3, SEA + .1, 5.4, -6.4, -3.6] });
  const name = P.board(1.7, .28, [['Definitely Fine', .25]], 4, .98, -3.84, .02, { board: '#b55a27' }); name.rotation.x = -.35;
  k.box(M.oak, .7, .06, 1.9, 1.5, .3, -3.5, .02, .16); hs('gangplank', 'Gangplank', [1.5, .5, -3.2], [1, .8, 1.5], [1.5, -1.5], { small: true, face: Math.PI, glow: [1.1, 1.9, .05, .8, -4.5, -2.5] });
  for (const x of [0.6, 6.6]) pile(x, -2.7, .8); const anchor = S.prop(5.9, .05, -2.5, 0, .4, p => { p.cyl(M.iron, .04, .04, .8, 0, .4, 0, 0, 0, .3); p.add(M.iron, new THREE.TorusGeometry(.3, .04, 8, 20, Math.PI), .1, .3, 0, Math.PI, 0, .3); p.add(M.iron, new THREE.TorusGeometry(.1, .025, 8, 18), -.12, .85, 0); });
  P.who({ id: 'madge', name: 'Madge Plank', x: -2.1, z: -2.05, h: 1.06, wide: 1.25, coat: '#c0842f', shirt: '#8aa8a0', apron: '#6b4a2e', legs: '#3d4a60', hair: '#2a1a14', style: 'bun', skin: '#8a5a40', blush: '#a0553f', hat: 'bandana', hatColor: '#3a7a74', arms: 'hips', earring: true }, { side: 1 });
  k.at(-4.6, 0, -2.3, 0, () => { for (const x of [-.7, .7]) for (const s of [-1, 1]) k.box(M.dark, .08, .85, .08, x, 0, s * .2, .01, s * .25); k.box(M.oak, 2.1, .09, .4, 0, .82, 0, .02, 0, 0, .02); k.box(M.steel, .7, .14, .015, .2, .92, .05, .004, 0, .3, .1); k.box(M.oak, .16, .12, .05, .6, .93, -.05, .01, 0, .3); for (let i = 0; i < 9; i++) k.add(M.oak, new THREE.TorusGeometry(.05, .015, 5, 12), rnd(-.9, .9), .03, rnd(-.1, .6), 1.3, 0, 0); }); block(-5.7, -3.5, -2.8, -1.9); P.shade(-4.6, -2.2, 2.6, 1); hs('bench', 'Workbench', [-4.6, .7, -2.25], [2.2, 1.1, .7], [-4.4, -1.3]);
  P.crate(-7, 0, -2.4, .9, .1); P.crate(-6.9, .9, -2.4, .65, -.2); P.barrel(-6.1, -2.55, .9); block(-7.6, -5.7, -3, -1.85); hs('spares', 'Spare parts', [-6.8, .8, -2.4], [1.8, 1.7, .9], [-6.3, -1.2]); P.plaque(2.2, .7, [['Plank & Daughter', .3], ['(no daughter)', .2]], -2.5, 3.1, -2.85, -.02); for (const x of [-3.5, -1.5]) k.box(M.dark, .1, 3.5, .1, x, 0, -2.95, .02); hs('sign', 'Sign', [-2.5, 3.1, -2.8], [2.4, .8, .2], [-3.1, -1.1], { glow: [-3.7, -1.3, 2.6, 3.6, -2.95, -2.75] });
  lantern(-1.4, 2.5, -2.6, 8, 6.5); lantern(.6, 1.5, -2.5, 6, 5); lantern(6.6, 1.5, -2.5, 6, 5); S.lamp(3.5, 2.4, -2.6, 9, 6, '#ffc890'); palm(-8.6, -4, 5, .7);
  return P.done({ floor: 'wood', sounds: [{ name: 'waves' }], show(s) { ship.sail.visible = !!s.sailOn; anchor.visible = !!s.anchorOn; }, update(t) { ship.rotation.z = Math.sin(t * .6) * .018; ship.position.y = SEA + 1.05 + Math.sin(t * .8) * .03; ship.sail.rotation.y = Math.sin(t * .7) * .08; } });
}

export function buildDeck() {
  const S = createShore(7.6, { across: 24 }), P = furnish(S), { k, M, hs, lantern, block } = P;
  for (let x = -7.6; x < 7.7; x += .42) k.lathe(M.oak, [[.05, 0], [.06, .08], [.03, .2], [.055, .42], [.03, .6], [.05, .72]], x, .06, -2.85, 10); k.box(M.dark, 15.6, .1, .18, 0, .78, -2.85, .03); hs('sea', 'The sea', [1.6, 1.3, -3.4], [3, 1, .2], [1.4, -1.6], { face: Math.PI, glow: [0, 0, 0, 0, 0, 0] });
  // The mast, and the sail
  k.cyl(M.oak, .13, .17, 6.4, 0, 3.2, -2.1); for (const y of [.5, 1.2, 1.3]) k.add(M.rope, new THREE.TorusGeometry(.17, .03, 6, 20).rotateX(Math.PI / 2), 0, y, -2.1); k.cyl(M.oak, .07, .07, 4.2, 0, 4.7, -2, 0, 0, Math.PI / 2); const sail = bloomers(P, 0, 4.6, -1.95, 2.5); block(-.25, .25, -2.35, -1.85); hs('sail', 'The sail', [0, 3.3, -1.9], [3.4, 2.9, .7], [.8, -1.1], { glow: [-2.2, 2.2, 1.8, 5, -2.5, -1.2] });
  // The wheel
  const wheel = new THREE.Group(); S.scene.add(wheel); wheel.position.set(-4.6, 1.15, -1.95); const W = (g, m = M.oak) => { const e = new THREE.Mesh(g, m); e.castShadow = true; wheel.add(e); return e; }; W(new THREE.TorusGeometry(.46, .045, 10, 40)); W(new THREE.SphereGeometry(.1, 14, 10), M.brass); for (let i = 0; i < 8; i++) { const e = W(new THREE.CylinderGeometry(.022, .03, .62, 8).translate(0, .31, 0)); e.rotation.z = i * Math.PI / 4; } k.box(M.dark, .24, 1.15, .24, -4.6, 0, -2.15, .04); block(-4.9, -4.3, -2.4, -1.75); P.shade(-4.6, -2, 1.2, .9); hs('wheel', 'The wheel', [-4.6, 1.05, -1.95], [1.2, 1.5, .5], [-4.1, -1.1]);
  P.barrel(-2.3, -2.3, 1); block(-2.75, -1.85, -2.8, -1.85); const bird = P.bird(-2.3, .9, -2.3, { stand: [-1.5, -1.2] });
  P.who({ ...MUNGO, x: 2.9, z: -2, arms: 'down' }, { side: -1, gap: 1.15 }); P.barrel(6.9, -2.3, .95, false); hs('barrel', 'Ship’s provisions', [6.9, .6, -2.3], [.95, 1.2, .9], [6.7, -1.2]); const scale = P.std('#b9cbd8', { metalness: .55, roughness: .35 }); for (let i = 0; i < 6; i++) k.ball(scale, .05, 6.9 + Math.cos(i * 2.4) * .17, .95, -2.3 + Math.sin(i * 2.4) * .17, 0, i, .2, 1, 2.8, .5); block(6.4, 7.4, -2.8, -1.85);
  P.crate(4.9, 0, -2.3, .8, .05); P.crate(5.7, 0, -2.35, .62, -.1); block(4.4, 6.1, -2.8, -1.85); P.coco({ id: 'dentist', name: 'Dr Pullman', x: 4.9, y: .79, z: -2.25, r: .17, glasses: true, tash: true }, { stand: [4.2, -1.15] }); P.coco({ id: 'barry', name: 'Barry', x: 5.7, y: .61, z: -2.3, r: .16, hair: '#3a2214', iris: '#7a5a3a' }, { stand: [6.2, -1.1] });
  lantern(-4.6, 2.9, -2.5, 7, 6); k.cyl(M.dark, .05, .05, 3.4, -4.95, 1.7, -2.6); k.tube(M.iron, [[-4.95, 3.3, -2.6], [-4.6, 3.35, -2.5], [-4.6, 3.1, -2.5]], .015, 8); lantern(1.9, 1.5, -2.5, 5, 5); k.cyl(M.dark, .04, .04, 1.9, 2.1, .95, -2.7); lantern(6.1, 2.2, -2.6, 6, 6); k.cyl(M.dark, .04, .04, 2.6, 6.3, 1.3, -2.7); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.tube(M.rope, [[s * (2.6 + i * .5), .8, -2.8], [s * .1, 5.6, -2.2]], .018, 6);
  let blow = 0, spin = 0; return P.done({ floor: 'wood', sounds: [{ name: 'waves', volume: 1.2 }, { name: 'wind', volume: .3 }], feed() { bird.feed(); }, gust() { blow = 1; }, turn() { spin = 1; }, show() {}, update(t, dt) { blow = Math.max(0, blow - dt * .2); spin = damp(spin, 0, 1, dt); sail.rotation.x = -.05 - blow * .6 + Math.sin(t * (1 + blow * 6)) * (.02 + blow * .05); wheel.rotation.z = Math.sin(t * .5) * .1 + spin * 9; } });
}
