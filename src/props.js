// Furniture and short cuts for building rooms: const P = furnish(S), place things, then return P.done({ … }).
import * as THREE from 'three';
import * as T from './textures.js';
import { std, BACK } from './stage.js';
import { person, nut, pelican } from './people.js';

const { rnd } = T, AWAY = Math.PI;
export const paints = (M, ...colours) => colours.map(c => std(c, { map: M.oak.map, bumpMap: M.oak.map, bumpScale: 1.5, roughness: .85, grain: .6 }));

export function furnish(S) {
  const { scene, k, M, HW, hotspots, block, shade } = S, exits = {}, sometimes = []; // sometimes: people who aren't always there
  const cream = std('#e8d7ae', { roughness: .9 }), red = std('#b8332c', { roughness: .9 }), rockM = std('#7d748a', { map: M.stone.map, roughness: .95, grain: .5 });
  const gl = ['#2f7a4a', '#8a4a1a', '#3f5f8f', '#7a2f4a', '#a8862a'].map(c => std(c, { roughness: .2, emissive: c, emissiveIntensity: .25 }));

  // Something to click. stand: [x, z] she walks to. o.glow: the box whose surfaces light up, if not the click box. o.when(state): only there sometimes
  const hs = (id, name, at, size, stand, o = {}) => { hotspots.push({ id, name, at, size, stand, face: Math.atan2(at[0] - stand[0], Math.min(at[2], -2) - stand[1]), ...o }); };
  const board = (w, h, lines, x, y, z, tilt = 0, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: T.sign(w, h, lines, o), roughness: .85 })); m.position.set(x, y, z); m.rotation.set(0, o.ry ?? 0, tilt); m.receiveShadow = true; scene.add(m); return m; };
  const plaque = (w, h, lines, x, y, z, tilt = 0, o = {}) => { k.box(M.dark, w + .1, h + .1, .05, x, y - h / 2 - .05, z - .03, .02, 0, 0, tilt); return board(w, h, lines, x, y, z + .005, tilt, o); };

  // People. side: which side of them she stands, -1 or 1. gap: how far away
  const who = (o, { side = -1, gap = 1.05, z = -1.25, body = true } = {}) => {
    const p = person(S, o); if (o.when) sometimes.push([p, o.when]); const h = (o.h ?? 1) * 1.95, w = (o.wide ?? 1) * .85; if (body) { block(o.x - .22, o.x + .22, o.z - .25, o.z + .25); shade(o.x, o.z, 1.1, .8); }
    hs(o.id, o.name, [o.x, (o.y ?? 0) + h / 2, o.z], [w, h, .7], [o.x + side * gap, Math.max(z, o.z + .35)], { small: true, when: o.when, glow: [o.x - w * .7, o.x + w * .7, (o.y ?? 0) + .03, (o.y ?? 0) + h + .35, o.z - .45, o.z + .55] }); return p;
  };
  const coco = (o, { stand, spot = true } = {}) => { const n = nut(S, o), r = o.r ?? .17; if (o.when) sometimes.push([n, o.when]); if (spot) hs(o.id, o.name, [o.x, o.y + r * 1.2, o.z], [r * 2.7, r * 3, r * 2.7], stand ?? [o.x - .7, -1.2], { small: true, when: o.when, glow: [o.x - r * 1.5, o.x + r * 1.5, o.y + .006, o.y + r * 3.2, o.z - r * 1.4, o.z + r * 1.6] }); return n; };
  const bird = (x, y, z, o = {}) => { const b = pelican(S, { x, y, z, ...o }); hs('pelican', 'Pelican', [x, y + .5, z], [1, 1.25, .9], o.stand ?? [x + .9, -1.2], { small: true, glow: [x - .5, x + .75, y + .01, y + 1.3, z - .6, z + .85] }); return b; };

  // Ways out. back: through the back wall at x. side: off the end, -1 left or 1 right
  const back = (id, name, x, arrive, o = {}) => { exits[id] = { x, to: id, arrive, ...o.exit }; hs(id, name, [x, 1.45, BACK + .1], [1.6, 2.9, .5], [x + (o.dx ?? 0), -1.3], { face: AWAY, glow: [x - 1.05, x + 1.05, .03, 3.6, BACK - .8, BACK + .45], ...o }); };
  // A way off the edge, with a little arrow sign beside it. sign: false leaves that out
  const SIGNS = { shipyard: 'Shipyard', tavern: 'Tavern', beach: 'Beach', spring: 'Spring', brig: 'Brig', office: 'Office', galley: 'Galley', jungle: 'Jungle', wreck: 'Shore', volcano: 'Up', hall: 'Hall', laundry: 'Laundry', garden: 'Garden', treasury: 'Treasury', chamber: 'Down', jetty: 'Jetty', cellar: 'Cellar', square: 'Square', lighthouse: 'Lighthouse' };
  const arrow = (text, s) => {
    const x = s * (HW - .95), z = -1.7, w = .36 + text.length * .125, y = 1.5, t = rnd(-.06, .06); k.cyl(M.dark, .04, .055, y + .28, x, (y + .28) / 2, z - .06, 0, 0, t * .6); k.box(M.dark, w + .07, .41, .04, x, y - .205, z, .012, 0, 0, t); board(w, .35, [[text, .29]], x, y, z + .026, t, { board: '#e0c48c', ink: '#3a1c12' });
    k.add(std('#c9a566'), new THREE.CylinderGeometry(.27, .27, .05, 3), x + s * (w / 2 + .08), y + t * s * w * .5, z, Math.PI / 2, s * Math.PI / 2, 0); block(x - .12, x + .12, z - .15, z + .05); shade(x, z, .6, .4);
  };
  const side = (id, name, s, arrive, o = {}) => { if (o.sign !== false && SIGNS[id]) arrow(SIGNS[id], s); exits[id] = { side: s, z: .6, to: id, arrive, ...o.exit }; hs(id, name, [s * (HW - .4), 1.3, -.4], [2.1, 2.7, 2.7], [s * (HW - .9), .3], { face: s * Math.PI / 2, ...o }); };

  const barrel = (x, z, s = 1, lid = true) => { k.at(x, 0, z, rnd(3), () => { k.lathe(M.oak, [[.31, 0], [.39, .28], [.41, .48], [.39, .68], [.33, .95], [.3, .95], [.3, .9]], 0, 0, 0, 24); for (const [y, r] of [[.14, .365], [.7, .395], [.9, .35]]) k.add(M.iron, new THREE.TorusGeometry(r, .016, 6, 30).rotateX(Math.PI / 2).scale(1, 2, 1), 0, y, 0); k.add(lid ? M.dark : M.near, new THREE.CircleGeometry(.32, 20).rotateX(-Math.PI / 2), 0, lid ? .9 : .84, 0); }, 0, 0, s); shade(x, z, 1.2 * s, .9 * s); };
  const crate = (x, y, z, s = .8, ry = 0) => k.at(x, y, z, ry, () => { k.box(M.near, s * .9, s * .85, s * .9, 0, .02, 0, .01); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { k.box(M.oak, s, s * .22, .04, 0, .01 + i * s * .24, q * s * .48, .012); k.box(M.oak, .04, s * .22, s, q * s * .48, .01 + i * s * .24, 0, .012); } for (const q of [-1, 1]) k.box(M.dark, .08, s * .96, .05, q * s * .42, 0, s * .5, .01); k.box(M.oak, s, .04, s, 0, s * .94, 0, .01); });
  const openCrate = (x, z, w = 1, h = .55) => { for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { k.box(M.oak, w, h / 3 - .02, .04, x, .02 + i * h / 3, z + q * .35, .01, 0, 0, rnd(-.02, .02)); k.box(M.oak, .04, h / 3 - .02, .7, x + q * w * .49, .02 + i * h / 3, z, .01); } k.box(M.near, w * .94, h * .72, .64, x, 0, z, .02); shade(x, z, w * 1.5, 1); };
  const table = (x, z, w = 1.5, d = .8, h = .82) => { k.box(M.oak, w, .07, d, x, h - .07, z, .025, 0, 0, rnd(-.01, .01)); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(M.dark, .09, h - .07, .09, x + a * (w / 2 - .12), 0, z + b * (d / 2 - .1), .02, 0, 0, a * .05); k.box(M.dark, w - .3, .07, .05, x, .25, z, .01); shade(x, z, w * 1.3, d * 1.5); };
  const counter = (x, z, w, d = .6, h = 1.02) => { k.box(M.oak, w, .08, d + .1, x, h - .08, z, .025); for (let a = x - w / 2 + .15; a < x + w / 2; a += .32) k.box(M.dark, .29, h - .1, .05, a, 0, z + d / 2 - .05, .015, 0, 0, rnd(-.01, .01)); k.box(M.dark, w - .1, h - .1, .04, x, 0, z - d / 2, .01); k.box(M.oak, w, .1, .08, x, 0, z + d / 2, .02); shade(x, z + .2, w * 1.15, d * 1.9); };
  const stool = (x, z, h = .55) => { k.cyl(M.oak, .2, .18, .06, x, h, z); for (let i = 0; i < 3; i++) k.cyl(M.dark, .025, .03, h, x + Math.cos(i * 2.1) * .13, h / 2, z + Math.sin(i * 2.1) * .13, Math.sin(i * 2.1) * -.15, 0, Math.cos(i * 2.1) * .15); shade(x, z, .6, .5); };
  const shelf = (x, y, z, w, d = .25) => { k.box(M.oak, w, .05, d, x, y, z, .01); for (const q of [-1, 1]) k.box(M.dark, .05, .18, d * .8, x + q * w * .42, y - .18, z, .01); };
  const bottle = (x, y, z, h = .3, i = 0) => k.lathe(gl[i % 5], [[0, 0], [.055, 0], [.06, h * .1], [.058, h * .55], [.02, h * .75], [.02, h], [0, h]], x, y, z, 12);
  const clutter = (x0, x1, y, z) => { for (let x = x0, i = 0; x < x1; x += .15, i++) { const r = rnd(); if (r < .55) bottle(x, y, z, rnd(.2, .36), rnd(5) | 0); else if (r < .8) k.box(i % 2 ? M.book : cream, .07, rnd(.2, .28), .17, x, y, z, .006, 0, 0, rnd(-.06, .06)); else if (r < .92) k.ball(M.china, .07, x, y + .06, z); } };
  const mug = (x, y, z) => { k.cyl(M.oak, .06, .055, .15, x, y + .075, z); k.add(M.iron, new THREE.TorusGeometry(.045, .012, 6, 14), x + .07, y + .08, z); k.ball(cream, .055, x, y + .15, z, 0, 0, 0, 1, .5, 1); };
  const rug = (x, z, w, d, c = '#7a2f3a') => { k.box(std(c, { roughness: 1 }), w, .02, d, x, .005, z, .008); k.box(std('#c99a55', { roughness: 1 }), w - .25, .02, d - .25, x, .01, z, .008); k.box(std(c, { roughness: 1 }), w - .4, .02, d - .4, x, .015, z, .008); };
  const rock = (x, y, z, s = 1, sy = .8, m = rockM) => { const g = new THREE.IcosahedronGeometry(s, 2), p = g.attributes.position, a = rnd(9); for (let i = 0; i < p.count; i++) { const n = 1 + .18 * Math.sin(p.getX(i) / s * 4 + a) * Math.sin(p.getY(i) / s * 5 + a) + .1 * Math.sin(p.getZ(i) / s * 7 + a); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); k.add(m, g, x, y, z, 0, rnd(6), 0, 1, sy, 1); };
  const campfire = (x, z, burning = true) => { for (let i = 0; i < 9; i++) k.ball(rockM, .12, x + Math.cos(i * .7) * .42, .05, z + Math.sin(i * .7) * .42, 0, i, 0, 1.1, .8, 1); for (let i = 0; i < 5; i++) k.cyl(M.near, .045, .05, .7, x, .12, z, 1.2, i * 1.25, 0); if (burning) { for (let i = 0; i < 3; i++) S.flame(x + (i - 1) * .12, .2, z, 2.2); S.lamp(x, .8, z + .3, 9, 5, '#ff8a3a').userData.fire = true; } shade(x, z, 1.5, 1.2); };
  const torch = (x, y = 2.5, i = 6, c, z = BACK) => { k.cyl(M.dark, .045, .025, .6, x, y, z + .2, .35); k.cyl(M.iron, .09, .05, .14, x, y + .3, z + .31, .35); k.box(M.iron, .12, .22, .06, x, y - .15, z + .05, .01); S.flame(x, y + .36, z + .34, 2); if (i) S.lamp(x, y + .4, z + .8, i, 6, c); };
  const pane = (x, y, z, w = .8, h = 1, c = ['#ffbe62', '#8a3f1a']) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T.glow(...c) })); m.position.set(x, y, z); scene.add(m); for (const s of [-1, 1]) { k.box(M.dark, .09, h + .16, .1, x + s * (w / 2 + .03), y - h / 2 - .08, z + .02, .02); k.box(M.dark, w + .24, .1, .14, x, y + s * (h / 2 + .03) - .05, z + .03, .02); } k.box(M.dark, .04, h, .04, x, y - h / 2, z + .02, .01); k.box(M.dark, w, .04, .04, x, y, z + .02, .01); };
  // The front of a building: crooked boards, with openings cut out. doors: [x, width, height]; panes: [x, y, w, h]
  const facade = ({ x0, x1, h = 3.4, z = BACK + .1, tint, doors = [], panes = [], roof = '#5a2c3a', overhang = .5, glow = ['#a85a22', '#2a120c'] }) => {
    const paint = paints(M, ...tint), holes = [...doors.map(([x, w = 1.3, H = 2.5]) => [x - w / 2, x + w / 2, 0, H]), ...panes.map(([x, y, w = .8, H = 1]) => [x - w / 2, x + w / 2, y - H / 2, y + H / 2])];
    for (let x = x0; x < x1 - .05;) { const w = Math.min(rnd(.24, .34), x1 - x), c = x + w / 2, m = paint[rnd(paint.length) | 0], t = rnd(-.01, .01); let y = 0; for (const [, , a, b] of holes.filter(q => c > q[0] - .03 && c < q[1] + .03).sort((p, q) => p[2] - q[2])) { if (a > y + .03) k.box(m, w - .012, a - y, .07, c, y, z, .012, 0, 0, t); y = b; } k.box(m, w - .012, h - y + rnd(.1), .07, c, y, z, .012, 0, 0, t); x += w; }
    for (const x of [x0, x1]) { k.box(paint[0], .08, h, 2, x, 0, z - 1, .02); k.box(M.dark, .16, h + .1, .16, x, 0, z + .03, .03, 0, 0, rnd(-.015, .015)); }
    for (const [x, w = 1.3, H = 2.5] of doors) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.2, H + .8), new THREE.MeshBasicMaterial({ map: T.glow(...glow) })); m.position.set(x, H / 2, z - 1.5); scene.add(m); for (const s of [-1, 1]) { k.box(M.dark, .14, H + .1, .16, x + s * (w / 2 + .04), 0, z + .03, .03); k.box(M.dark, .06, H, 1.5, x + s * (w / 2 + .06), 0, z - .75, .01); } k.box(M.dark, w + .4, .16, .18, x, H, z + .04, .03, 0, 0, .012); k.box(M.stone, w + .4, .07, .6, x, 0, z + .2, .02); }
    for (const [x, y, w, H] of panes) pane(x, y, z - .02, w, H);
    const c = (x0 + x1) / 2, w = x1 - x0, tile = paints(M, roof, roof); k.at(c, h + .02, z - .5, 0, () => { k.box(M.dark, w + .7, .1, 2.6, 0, 0, 0, .03); for (let r = 0; r < 6; r++) for (let i = 0; i < w / .41 + 1; i++) k.box(tile[i % 2], .42, .05, .52, -w / 2 - .2 + i * .41 + (r % 2) * .16, .1 + rnd(.03), 1.1 - r * .42 + overhang - .5, .015, .12, rnd(-.06, .06), rnd(-.04, .04)); }, .32, rnd(-.03, .03));
  };
  const done = ({ show, ...o }) => {
    for (const h of hotspots) if (!exits[h.id]) { // keep the glow off the floor and the back wall
      const [x, y, z] = h.at, [w, t, d] = h.size, g = h.glow ??= [x - w / 2, x + w / 2, y - t / 2, y + t / 2, z - d / 2, z + d / 2]; if (g[2] > -.1) g[2] = Math.max(g[2], .03); if (S.walled) g[4] = Math.max(g[4], -2.94);
    }
    k.flush(scene); return S.finish({ bounds: { x0: -HW + .3, x1: HW - .3, z0: -2, z1: 2.7 }, exits, show(s) { for (const [p, when] of sometimes) p.visible = !!when(s); show?.(s); }, restore(s) { this.show(s); }, ...o }); };
  return { ...S, hs, board, plaque, who, coco, bird, back, side, barrel, crate, openCrate, table, counter, stool, shelf, bottle, clutter, mug, rug, rock, rockM, campfire, torch, pane, facade, done, cream, red, exits, std };
}
