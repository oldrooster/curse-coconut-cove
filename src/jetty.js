// Act One, Coconut Cove: the jetty, where Tilly comes ashore. Left to right: signpost, sinking boat, herring, pelican,
// harbour office, lost property, town gate.
import * as THREE from 'three';
import * as T from './textures.js';
import { std } from './stage.js';
import { person, nut as coconut } from './people.js';
import { MUNGO } from './town.js';
import { createShore, SEA } from './shells.js';

const { rnd } = T, { damp, clamp } = THREE.MathUtils, AWAY = Math.PI;

export function buildJetty() {
  const HW = 8.2, S = createShore(HW), { scene, k, M, hotspots, block, prop, shade, lamp, lantern, palm, bush, pile, finish } = S;
  const paint = ['#2f7f84', '#276d78', '#3a8c86', '#256470'].map(c => std(c, { map: M.oak.map, bumpMap: M.oak.map, bumpScale: 1.5, roughness: .85, grain: .6 })), red = std('#b8332c', { roughness: .9 }), cream = std('#e8d7ae', { roughness: .9 }), tin = std('#6d7b86', { metalness: .6, roughness: .5 });
  const board = (w, h, lines, x, y, z, tilt = 0, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: T.sign(w, h, lines, o), roughness: .85 })); m.position.set(x, y, z); m.rotation.z = tilt; m.receiveShadow = true; scene.add(m); return m; };
  const fruit = (x, y, z, r, face, turn = 0) => k.at(x, y, z, turn, () => { // a coconut, possibly somebody
    k.ball(M.husk, r, 0, 0, 0, rnd(-.2, .2), 0, rnd(-.2, .2), 1, 1.1, 1); if (!face) return;
    for (const s of [-1, 1]) { k.ball(M.china, r * .2, s * r * .34, r * .2, r * .86); k.ball(M.near, r * .09, s * r * .34, r * .2, r * 1.03); k.box(M.near, r * .36, r * .07, r * .08, s * r * .36, r * .5, r * .9, .004, 0, 0, s * -.35); }
    k.ball(M.near, r * .13, 0, -r * .3, r * .95, 0, 0, 0, 1, 1.3, .5);
  });

  /* ---------- Signpost ---------- */
  k.box(M.oak, .15, 3, .15, -7.15, -.1, -1.95, .03, 0, 0, .05);
  const arrow = (text, y, side, tilt, w = 1.25) => { const x = -7.2 + side * .22; k.box(M.dark, w + .06, .36, .05, x, y - .18, -1.85, .015, 0, 0, tilt); board(w, .3, [[text, .25]], x, y, -1.818, tilt); k.add(M.dark, new THREE.CylinderGeometry(.24, .24, .05, 3), x + side * (w / 2 + .07), y + side * tilt * w * .55, -1.85, Math.PI / 2, side * -Math.PI / 2, 0); };
  arrow('Town', 2.6, 1, .06); arrow('Sharks', 2.14, -1, .05); arrow('Home, if you must', 1.68, -1, -.07, 1.5);
  block(-7.4, -6.9, -2.3, -1.7); shade(-7.15, -1.9, 1.1, .7);
  hotspots.push({ id: 'signpost', name: 'Signpost', at: [-7.15, 2, -1.9], size: [1.9, 1.7, .4], stand: [-6.7, -1.1], face: -2.6, glow: [-8.4, -6.1, .1, 3.05, -2.1, -1.7] });

  /* ---------- The Probably Fine: her boat, most of it ---------- */
  const hullM = std('#c9692f', { map: M.oak.map, roughness: .7, side: THREE.DoubleSide });
  const boat = prop(-5.5, SEA + .42, -4.05, .1, .25, p => {
    const hull = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), q = hull.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setXYZ(i, x * 1.35, y * .5 + Math.abs(x) ** 3 * .24, q.getZ(i) * .56 * (1 - .25 * x * x)); }
    hull.computeVertexNormals(); p.add(hullM, hull);
    const edge = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, x = Math.cos(a); edge.push([x * 1.35, Math.abs(x) ** 3 * .24 + .01, Math.sin(a) * .56 * (1 - .25 * x * x)]); } p.tube(M.oak, edge, .035, 60, true);
    p.box(M.oak, .24, .04, 1, -.25, -.1, 0, .01); p.box(M.oak, .24, .04, .9, .55, -.06, 0, .01);
    p.at(.2, .1, .1, .5, () => { p.cyl(M.oak, .022, .022, 1.9, 0, 0, 0, 0, 0, 1.35); p.box(M.oak, .5, .16, .03, 1.05, .13, 0, .012, 0, 0, -.22); });
    p.box(cream, .34, .26, .02, .55, -.28, .5, .008, -.35, 0, .3); for (const s of [-1, 1]) p.ball(M.iron, .018, .55 + s * .12, -.14, .53); // a patch
    p.cyl(M.oak, .025, .03, 1.5, -.6, .7, 0, 0, 0, .1); p.add(cream, new THREE.PlaneGeometry(.62, .5, 1, 1), -.36, 1.05, .02, 0, 0, -.05); p.ball(M.near, .07, -.36, 1.08, .025, 0, 0, 0, 1, .9, .2); for (const s of [-1, 1]) p.box(M.near, .26, .03, .01, -.36, .93, .03, .004, 0, 0, s * .5); // her own flag
  });
  const spurt = new THREE.Mesh(new THREE.ConeGeometry(.022, .42, 8, 1, true).rotateX(Math.PI).translate(0, .25, 0), new THREE.MeshBasicMaterial({ color: '#9fd8e6', transparent: true, opacity: .5, depthWrite: false })); spurt.position.set(.15, -.1, 0); boat.add(spurt);
  const name = new THREE.Mesh(new THREE.PlaneGeometry(.95, .17), std('#ffffff', { map: T.sign(.95, .17, [['Probably Fine', .16]], { board: '#b55a27' }), side: THREE.DoubleSide })); name.position.set(-.2, -.06, .565); name.rotation.x = -.2; boat.add(name); boat.scale.setScalar(1.18);
  pile(-7.75, -2.72, .7); pile(-4.35, -2.75, .62, .13); k.tube(M.rope, [[-4.35, .45, -2.8], [-4.4, .2, -3.2], [-4.45, .2, -3.6], [-4.3, .42, -3.95]], .022);
  hotspots.push({ id: 'boat', name: 'The Probably Fine', at: [-5.5, .55, -4.05], size: [3, 1.9, 1], stand: [-5.4, -1.8], face: AWAY, glow: [-7.4, -3.7, SEA + .02, 2.4, -5.1, -3.1] });
  hotspots.push({ id: 'ship', name: 'Ship on the horizon', at: [-16, 2.6, -30], size: [6, 5, .2], stand: [-7.6, -.3], face: AWAY + .3, glow: [0, 0, 0, 0, 0, 0] });

  /* ---------- Herring ---------- */
  k.at(-3.75, 0, -2.15, .2, () => {
    k.lathe(M.oak, [[.31, 0], [.39, .28], [.41, .48], [.39, .68], [.33, .95], [.3, .95], [.34, .8]], 0, 0, 0, 24); for (const [y, r] of [[.14, .365], [.7, .395], [.9, .35]]) k.add(M.iron, new THREE.TorusGeometry(r, .016, 6, 30).rotateX(Math.PI / 2).scale(1, 2, 1), 0, y, 0);
    k.add(M.near, new THREE.CircleGeometry(.32, 20).rotateX(-Math.PI / 2), 0, .84, 0);
    const scale = std('#b9cbd8', { metalness: .55, roughness: .35 });
    for (let i = 0; i < 9; i++) k.at(Math.cos(i * 2.4) * .2, .86, Math.sin(i * 2.4) * .2, i, () => { k.ball(scale, .055, 0, .04, 0, 0, 0, 0, 1, 2.8, .5); for (const s of [-1, 1]) k.ball(scale, .05, s * .045, .24, 0, 0, 0, s * -.7, .5, 1.5, .25); }, rnd(-.25, .25), rnd(-.3, .3));
  });
  board(.5, .2, [['Herring', .17]], -3.69, .48, -1.73, .04, { board: '#d8c08a', ink: '#3a1c12' }).rotation.y = .12;
  block(-4.2, -3.3, -2.6, -1.7); shade(-3.75, -2.1, 1.3, .9);
  hotspots.push({ id: 'barrel', name: 'Barrel of herring', at: [-3.75, .65, -2.1], size: [.9, 1.35, .9], stand: [-3.85, -1.25], face: AWAY, glow: [-4.25, -3.25, .05, 1.35, -2.65, -1.65] });

  /* ---------- The pelican ---------- */
  const PX = -2.35, PZ = -2.35, top = 1.15; pile(PX, PZ, top, .2);
  const white = std('#e9e4e0', { roughness: .9 }), wing = std('#8b93ad', { roughness: .9 }), billM = std('#f0a032', { roughness: .5 }), pouchM = std('#e8813a', { roughness: .6, side: THREE.DoubleSide });
  const bird = prop(PX, top, PZ, 0, .5, p => {
    p.ball(white, .25, 0, .33, -.04, -.35, 0, 0, .95, 1, 1.3); for (const s of [-1, 1]) { p.ball(wing, .22, s * .19, .36, -.1, -.5, 0, s * .1, .38, .9, 1.45); p.cyl(billM, .016, .016, .16, s * .07, .07, 0); p.ball(billM, .06, s * .07, .012, .04, 0, 0, 0, 1, .25, 1.4); }
    p.ball(wing, .1, 0, .36, -.4, -.3, 0, 0, 1, .4, 1.6); p.tube(white, [[0, .42, .14], [0, .58, .25], [0, .75, .18], [0, .92, .12]], .075, 18);
  });
  const head = new THREE.Group(), jaw = new THREE.Group(); head.position.set(0, .96, .13); bird.add(head);
  const part = (to, mat, geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; to.add(m); return m; }, ball = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 22, 16).scale(x, y, z);
  part(head, white, ball(.115, .95, 1, 1.1), 0, 0, 0); for (const i of [-1, 0, 1]) part(head, white, ball(.02, .7, 3, .7), i * .025, .12, -.06, -.7, 0, i * .3);
  part(head, billM, ball(.27, .2, .09, 1), 0, -.02, .33, .16); head.add(jaw); jaw.position.set(0, -.045, .09);
  part(jaw, billM, ball(.26, .18, .05, 1), 0, -.01, .24, .16); part(jaw, pouchM, ball(.2, .3, .55, 1.05), 0, -.06, .18, .16);
  const eyeM = new THREE.MeshStandardMaterial({ map: T.eye('#c9a227'), roughness: .2 }), lids = []; const eye = (to, r, x, y, z, lid, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; to.add(g); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), eyeM)); const l = part(g, lid, new THREE.SphereGeometry(r * 1.09, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0); l.userData.rest = -.15; lids.push(l); return l; };
  for (const s of [-1, 1]) eye(head, .036, s * .075, .035, .07, white, s * .75).userData.rest = .15;
  const handle = new THREE.Group(); part(handle, M.oak, ball(.05, 1, 1.3, 1), 0, .1, 0); part(handle, M.oak, new THREE.CylinderGeometry(.025, .04, .14, 12), 0, .02, 0); part(handle, M.brass, new THREE.CylinderGeometry(.045, .045, .03, 14), 0, -.05, 0); handle.position.set(.05, .06, .3); handle.rotation.set(.3, 0, -.9); jaw.add(handle);
  block(PX - .25, PX + .25, PZ - .3, PZ + .25); shade(PX, PZ, .9, .7);
  hotspots.push({ id: 'pelican', name: 'Pelican', at: [PX + .05, 1.6, PZ + .1], size: [1, 1.3, .9], stand: [PX + .8, -1.4], face: -2.45, glow: [PX - .5, PX + .75, top + .005, 2.5, PZ - .6, PZ + .85] });

  /* ---------- The harbour office ---------- */
  const X0 = -1.3, X1 = 2.95, F = -2.72, H0 = -.8, H1 = 1.15, SILL = 1.02, LINTEL = 2.3;
  for (let x = X0; x < X1 - .05;) { // boards, none of them quite straight, leaving the hatch open
    const w = Math.min(rnd(.24, .34), X1 - x), c = x + w / 2, m = paint[rnd(4) | 0], t = rnd(-.012, .012);
    if (c > H0 && c < H1) { k.box(m, w - .012, SILL, .07, c, 0, F, .012, 0, 0, t); k.box(m, w - .012, 3.15 - LINTEL + rnd(.1), .07, c, LINTEL, F, .012, 0, 0, t); } else k.box(m, w - .012, 3.15 + rnd(.1), .07, c, 0, F, .012, 0, 0, t);
    x += w;
  }
  for (const x of [X0, X1]) { k.box(paint[1], .08, 3.2, 1.9, x, 0, F - .95, .02); k.box(M.dark, .15, 3.3, .15, x, 0, F + .03, .03, 0, 0, x < 0 ? .015 : -.02); }
  for (const x of [H0, H1]) k.box(M.dark, .1, LINTEL - SILL + .1, .12, x, SILL - .05, F + .02, .02); k.box(M.dark, H1 - H0 + .2, .12, .13, (H0 + H1) / 2, LINTEL - .04, F + .02, .02, 0, 0, .012);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3), new THREE.MeshBasicMaterial({ map: T.glow('#a85a22', '#2a120c') })); inside.position.set(.8, 1.5, F - 1.3); scene.add(inside); k.box(M.dark, 4.2, .06, 1.9, .8, 3.1, F - .95, .01);
  // Shelves of things nobody has collected
  for (const y of [1.42, 1.98]) k.box(M.oak, 2.5, .05, .25, .2, y, F - 1.05, .01);
  const bottle = (c, x, y, h) => k.lathe(c, [[0, 0], [.055, 0], [.06, h * .1], [.058, h * .55], [.02, h * .75], [.02, h], [0, h]], x, y, F - 1, 12); const gl = ['#2f7a4a', '#8a4a1a', '#3f5f8f', '#7a2f4a'].map(c => std(c, { roughness: .2, emissive: c, emissiveIntensity: .25 }));
  for (let i = 0; i < 6; i++) bottle(gl[i % 4], -.72 + i * .17, 1.47, rnd(.2, .34)); for (let i = 0; i < 7; i++) k.box(i % 2 ? M.book : cream, .07, rnd(.2, .29), .18, .5 + i * .08, 1.47, F - 1, .006, 0, 0, i === 6 ? -.2 : 0);
  for (let i = 0; i < 5; i++) k.add(cream, new THREE.CylinderGeometry(.035, .035, .24, 10), -.6 + i * .09, 2.07 + (i % 2) * .05, F - 1, Math.PI / 2, 0, 0);
  // The counter, and what is on it
  k.box(M.oak, H1 - H0 + .35, .08, .62, (H0 + H1) / 2, SILL - .03, F + .12, .025, 0, 0, .008); for (const x of [H0 + .1, H1 - .1]) k.box(M.dark, .08, .32, .34, x, SILL - .36, F + .2, .03, .35);
  const TOP = SILL + .055; k.box(M.iron, .24, .035, .18, -.42, TOP, F + .2, .01, 0, .3); k.box(red, .2, .012, .14, -.42, TOP + .035, F + .2, .004, 0, .3); k.lathe(M.brass, [[0, .1], [.02, .1], [.03, .085], [.075, .05], [.08, 0], [0, 0]], .88, TOP, F + .25, 18); k.ball(M.brass, .016, .88, TOP + .115, F + .25);
  const paper = prop(-.12, TOP + .006, F + .28, 0, .25, p => { p.box(cream, .2, .006, .27, 0, 0, 0, .002); for (let i = 0; i < 4; i++) p.box(M.near, .13, .001, .006, 0, .006, -.09 + i * .04, .0004); });
  // Roof, chimney and a striped awning
  k.at(.82, 3.18, F - .55, 0, () => { k.box(M.dark, 5.1, .1, 2.7, 0, 0, 0, .03); for (let r = 0; r < 6; r++) for (let i = 0; i < 13; i++) k.box(M.dark, .42, .05, .52, -2.5 + i * .41 + (r % 2) * .16 + rnd(-.03, .03), .1 + rnd(.03), 1.15 - r * .42, .015, .12, rnd(-.06, .06), rnd(-.04, .04)); }, .2, -.045);
  k.cyl(tin, .11, .12, .9, 2.35, 3.75, F - .7, 0, 0, .12); k.cyl(tin, .19, .05, .14, 2.29, 4.28, F - .7, 0, 0, .2);
  for (let i = 0; i < 11; i++) { const x = H0 - .2 + i * .235; k.box(i % 2 ? cream : red, .236, .025, .78, x, 2.62, F + .36, .008, .42, 0, 0); k.add(i % 2 ? cream : red, new THREE.CylinderGeometry(.118, .118, .025, 16, 1, false, -Math.PI / 2, Math.PI), x, 2.475, F + .715, Math.PI / 2, 0, 0); }
  for (const x of [H0 - .22, H1 + .2]) k.cyl(M.iron, .012, .012, .78, x, 2.35, F + .36, 1.2);
  k.box(M.dark, 2.6, .5, .07, .5, 3.14, F + .86, .02, 0, 0, .03); board(2.5, .44, [['Harbour Office', .38]], .5, 3.39, F + .905, .03); for (const s of [-1, 1]) k.box(M.dark, .07, .62, .07, .5 + s * 1.05, 2.98 + s * .03, F + .8, .01);
  hotspots.push({ id: 'office', name: 'Harbour office', at: [.5, 2.4, F + .1], size: [4.3, 2.5, .3], stand: [1.5, -1.5], face: AWAY, glow: [-.95, 1.95, 3.08, 3.75, F + .865, F + 1] });
  lantern(X0 + .06, 2.28, F + .32, 7, 6); k.tube(M.iron, [[X0, 2.62, F + .05], [X0 + .03, 2.68, F + .2], [X0 + .06, 2.5, F + .32]], .014, 10); lamp(.2, 1.95, F - .35, 5, 3.4, '#ffae5a');
  block(X0 - .1, X1 + .1, -3.2, -2.05); shade(.8, F + .25, 5, 1.1);

  // Crew wanted
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(.84, 1.12), std('#ffffff', { map: T.picture('poster'), roughness: .95 })); poster.position.set(2.14, 1.68, F + .06); poster.rotation.z = .035; scene.add(poster); for (const [x, y] of [[-.37, .52], [.38, .54], [-.38, -.5]]) k.ball(M.iron, .014, 2.14 + x, 1.68 + y, F + .068);
  hotspots.push({ id: 'poster', name: 'Poster', small: true, at: [2.14, 1.68, F + .08], size: [.95, 1.25, .16], stand: [1.35, -1.4], face: 2.55, glow: [1.7, 2.58, 1.1, 2.26, F + .04, F + .15] });

  /* ---------- The harbourmaster ---------- */
  const NX = .32, NY = TOP + .2, nut = new THREE.Group(); nut.position.set(NX, NY, F + .2); scene.add(nut);
  part(nut, M.husk, ball(.2, 1, 1.08, 1), 0, 0, 0); const moustache = std('#e8e4da', { roughness: 1 }), navy = std('#22305c', { roughness: .8 });
  const nutLids = [-1, 1].map(s => eye(nut, .047, s * .068, .04, .168, M.husk, s * .12)); nutLids.forEach((l, i) => { l.userData.rest = .1; part(nut, moustache, ball(.03, 1.7, .5, .6), (i * 2 - 1) * .075, .115, .185, 0, 0, (i * 2 - 1) * .22); part(nut, moustache, ball(.045, 1.7, .62, .6), (i * 2 - 1) * .062, -.055, .19, 0, 0, (i * 2 - 1) * -.35); });
  part(nut, M.husk, ball(.034), 0, -.012, .21); const mouth = part(nut, M.near, ball(.03, 1.1, .7, .4), 0, -.115, .172);
  const cap = new THREE.Group(); cap.position.set(0, .17, 0); cap.rotation.set(-.1, 0, -.12); nut.add(cap); part(cap, navy, new THREE.CylinderGeometry(.19, .145, .09, 28), 0, .07, 0); part(cap, M.gold, new THREE.CylinderGeometry(.15, .15, .03, 28), 0, .015, 0); part(cap, M.near, ball(.13, 1, .12, .7), 0, .005, .1, .25); part(cap, M.gold, ball(.026, 1, 1, .5), 0, .07, .17);
  hotspots.push({ id: 'harbourmaster', name: 'Harbourmaster', small: true, at: [NX, NY + .07, F + .2], size: [.6, .72, .5], stand: [NX - .95, -1.45], face: 2.35, glow: [NX - .25, NX + .25, TOP + .004, NY + .36, F - .08, F + .5] });

  /* ---------- Lost property ---------- */
  k.at(3.72, 0, -2.3, -.12, () => {
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { k.box(M.oak, .95, .15, .035, 0, .02 + i * .18, s * .33, .01, 0, 0, rnd(-.02, .02)); k.box(M.oak, .035, .15, .66, s * .46, .02 + i * .18, 0, .01); } k.box(M.near, .88, .4, .6, 0, 0, 0, .02);
    fruit(-.27, .52, .08, .17, true, .25); fruit(.1, .53, .12, .18, false, 0); fruit(.34, .5, -.08, .15, true, -.5); fruit(-.1, .56, -.16, .17, false); fruit(.03, .79, -.02, .16, true, .1); fruit(.72, .15, .25, .15, false);
  });
  board(.8, .2, [['Lost property', .17]], 3.76, .29, -1.945, .03, { board: '#d8c08a', ink: '#3a1c12' }).rotation.y = -.12;
  block(3.15, 4.3, -2.8, -1.85); shade(3.8, -2.2, 1.6, 1);
  hotspots.push({ id: 'coconuts', name: 'Coconuts', at: [3.75, .5, -2.25], size: [1.15, 1.1, .8], stand: [3.6, -1.35], face: AWAY, glow: [3.1, 4.62, .01, 1.05, -2.67, -1.75] });

  /* ---------- The gate, and the way up to town ---------- */
  const GX = 5.5, GZ = -2.72;
  for (const s of [-1, 1]) { k.box(M.oak, .24, 3, .24, GX + s * .88, 0, GZ, .04, 0, 0, s * -.02); k.box(M.dark, .34, .12, .34, GX + s * .88, 2.98, GZ, .04); fruit(GX + s * .88, 3.24, GZ, .16, s > 0, -.2); }
  k.box(M.dark, 2.5, .5, .1, GX, 2.42, GZ + .12, .03, 0, 0, .025); board(2.38, .42, [['Coconut Cove', .36]], GX, 2.67, GZ + .18, .025);
  const leaf = prop(GX - .74, .06, GZ, 0, 0, p => { for (let i = 0; i < 6; i++) p.box(paint[i % 4], .225, 1.72 + [0, .1, .17, .17, .1, 0][i], .05, .13 + i * .245, 0, 0, .015, 0, 0, (i % 2 ? 1 : -1) * .01); for (const y of [.3, 1.4]) p.box(M.dark, 1.46, .13, .05, .74, y, .05, .015); p.box(M.dark, 1.5, .11, .04, .74, .86, .045, .015, 0, 0, .68); p.box(M.brass, .2, .28, .05, 1.24, .88, .09, .015); p.box(M.near, .13, .022, .02, 1.24, 1.04, .115, .004); });
  const notice = new THREE.Mesh(new THREE.PlaneGeometry(.62, .46), std('#ffffff', { map: T.sign(.62, .46, [['No admittance', .11], ['without a stamped permit', .075], ['(or with a rude one)', .065]], { board: '#dcc690', ink: '#3a1c12' }) })); notice.position.set(.6, 1.22, .082); notice.rotation.z = -.04; leaf.add(notice);
  const gate = { want: 0, now: 0 };
  hotspots.push({ id: 'gate', name: 'Town gate', at: [GX, 1.35, GZ + .1], size: [2, 2.9, .4], stand: [GX - .35, -1.5], face: AWAY, glow: [GX - 1.05, GX + 1.05, .03, 3.5, GZ - .2, GZ + .25] });
  lantern(GX - .88, 2.2, GZ + .36, 6, 5.5); lantern(GX + .88, 2.2, GZ + .36, 0, 1); for (const s of [-1, 1]) k.tube(M.iron, [[GX + s * .88, 2.56, GZ + .1], [GX + s * .88, 2.62, GZ + .24], [GX + s * .88, 2.42, GZ + .36]], .014, 10);
  const fence = (a, b) => { for (let x = a; x < b; x += .27) k.box(M.oak, .16, 1.15 + rnd(.25), .05, x, 0, GZ, .02, 0, 0, rnd(-.05, .05)); for (const y of [.35, .9]) k.box(M.dark, b - a, .09, .05, (a + b) / 2, y, GZ - .05, .015); }; fence(3.15, 4.5); fence(6.6, 11.5);
  block(3, GX - .75, -3.2, -2.45); block(GX + .75, 11, -3.2, -2.45); block(GX - .8, GX + .8, -3.2, -2.35);
  // Steps up through the jungle
  const grass = std('#1c3f35', { roughness: 1 }), rock = std('#8d8398', { map: M.stone.map, roughness: .95, grain: .5 });
  k.box(std('#8a7460', { roughness: 1 }), 9, .5, 1.5, 7.6, -.5, -3.6, .05); k.box(grass, 10, .5, 9, 8.1, .9, -8.3, .1, .36); k.ball(grass, 1, 9.4, .4, -6.5, 0, 0, 0, 3, 1.9, 2); k.ball(grass, 1, 3.55, -.1, -5.2, 0, 0, 0, 1.1, 1, 1.3);
  for (let i = 0; i < 15; i++) k.box(rock, 1.7 + rnd(-.1, .1), .24, .56, GX + Math.sin(i * .35) * .25, -.1 + i * .17, -3.75 - i * .42, .05, 0, rnd(-.05, .05), rnd(-.02, .02));
  for (const [x, y, z, s] of [[3.5, 0, -3.9, 1], [4.1, .6, -5, 1], [3.9, 1.4, -6.6, 1.3], [4.3, 2.2, -8.6, 1.4], [6.9, 0, -3.9, 1], [7.1, .6, -4.9, 1.2], [8.2, .1, -4, 1.1], [9.4, .1, -4.1, 1.3], [8.6, 1, -5.4, 1.4], [7.2, 1.5, -6.5, 1.4], [9.8, 1.5, -5.8, 1.6], [6.8, 2.5, -8.8, 1.5], [8.4, 2.5, -8, 1.7], [10.2, 2.7, -7.6, 1.9], [5.4, 2.7, -11.4, 1.6], [3.1, 1.4, -7.8, 1.2], [3, .3, -5.6, 1.2], [3.6, 2.9, -11, 1.5], [7.4, 3.4, -11.6, 1.7]]) bush(x, y, z, s);
  palm(7.6, -4.4, 4.4, -.9); palm(3.75, -4.7, 4.9, .7); palm(9.3, -5.2, 5.4, -1.2, .8); palm(6.9, -8.8, 3.6, .5, 2.2);

  // Something dark and leafy, close to the camera at each end
  const fore = new THREE.Group(), fm = new THREE.MeshStandardMaterial({ map: S.leafM.map, alphaTest: .45, side: THREE.DoubleSide, color: '#05060c' });
  for (const [x, y, r, s] of [[-9.1, 4.6, -2.2, 1], [-9.3, 4.9, -2.7, 1], [-8.8, 5, -1.9, 1], [9.2, 4.8, 2.3, 1], [9.1, 5, 1.9, 1], [9.4, 4.6, 2.8, 1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.95, 2.7).translate(0, 1.35, 0), fm); m.position.set(x, y, 3.6); m.rotation.z = r; fore.add(m); } scene.add(fore);
  // The epilogue: Pym with arms, the others with teeth, and somebody new holding down the paperwork
  const home = s => s.won, folk = [person(S, { id: 'coconut', x: .32, z: F - .55, y: .06, h: 1.04, coat: '#22305c', hair: '#e8e4da', tash: 1.3, hat: 'cap', hatColor: '#22305c', arms: 'counter', iris: '#5d6f3a' }), coconut(S, { id: 'gristle', x: .88, y: TOP, z: F + .24, r: .17, hat: 'bicorne', hatColor: '#26303a', beard: true, tash: true, hair: '#14101a', angry: true, iris: '#a8d84a' })];
  const guest = (o, side) => { folk.push(person(S, o)); hotspots.push({ id: o.spot, name: o.name, small: true, when: home, at: [o.x, 1, o.z], size: [.85, 2, .7], stand: [o.x + side, -1], face: side < 0 ? 2.4 : -2.4, glow: [o.x - .5, o.x + .5, .03, 2.5, o.z - .4, o.z + .5] }); };
  guest({ id: 'dentist', spot: 'pullman', name: 'Dr Pullman', x: -6.2, z: -1.85, coat: '#3a7a8a', hair: '#8a7a6a', tash: 1.2, glasses: true, h: .96 }, 1); guest({ id: 'baker', spot: 'mrcrumb', name: 'Mr Crumb', x: 6.95, z: -1.7, coat: '#d8cfc0', apron: '#f4efe4', hat: 'chef', hatColor: '#f4efe4', hair: '#8a5a3a', tash: 1, belly: .09, wide: 1.2, arms: 'hips' }, -1); guest({ ...MUNGO, spot: 'mungohome', x: 4.75, z: -2 }, -.9);
  hotspots.push({ id: 'gristlenut', name: 'Paperweight', small: true, when: home, at: [.88, TOP + .25, F + .24], size: [.42, .55, .4], stand: [1.4, -1.4], face: -2.7, glow: [.65, 1.1, TOP + .004, TOP + .6, F, F + .5] });
  k.flush(scene);

  let gulp = 0, hop = 0, thud = 0, chew = 0, blink = 2;
  return finish({
    bounds: { x0: -7.9, x1: 7.9, z0: -2.1, z1: 2.7 }, exits: { gate: { x: GX, to: 'square', arrive: 'jetty', path: [[GX, -2], [GX, -3.5]], from: [GX, -3.3], into: [GX - .3, -1.3] } }, foreground: fore,
    floor: 'wood', sounds: [{ name: 'waves' }],
    hop() { hop = 1; }, feed() { gulp = 2.2; }, stamp() { thud = 1.3; },
    show({ fed, met, stamped, gate: open, won }) { for (const f of folk) f.visible = !!won; nut.visible = !won; if (gulp <= 1.2) handle.visible = !fed; paper.visible = met && !stamped; gate.want = open ? 1 : 0; },
    restore(s) { gulp = hop = thud = chew = 0; this.show(s); handle.visible = !s.fed; gate.now = gate.want; },
    update(t, dt, hero) {
      for (const f of folk) f.update(t, dt, hero);
      gate.now = damp(gate.now, gate.want, 1.7, dt); leaf.rotation.y = gate.now * 1.45;
      boat.position.y = SEA + .4 + Math.sin(t * .9) * .035; boat.rotation.z = .24 + Math.sin(t * .7) * .025; boat.rotation.x = .1 + Math.sin(t * 1.1) * .03; spurt.scale.set(1, .8 + .3 * Math.sin(t * 9) * Math.sin(t * 5.3), 1);
      // The pelican watches her. Fed, it opens wide, drops the stamp, and swallows
      gulp = Math.max(0, gulp - dt); if (gulp > 0 && gulp < 1.2) handle.visible = false; const wide = gulp > 1.1 ? 1 : gulp > .9 ? (gulp - .9) * 5 : 0;
      const at = clamp(Math.atan2(hero.x - PX, hero.z - PZ) - bird.rotation.y, -1.1, 1.1); head.rotation.y = damp(head.rotation.y, at * .8, 2.5, dt); head.rotation.x = damp(head.rotation.x, wide ? -.6 : gulp > 0 ? -.95 : .12 + Math.sin(t * .8) * .05, 7, dt);
      jaw.rotation.x = damp(jaw.rotation.x, wide * .6 + (handle.visible ? .1 : .02), 10, dt); bird.scale.y = 1 + Math.sin(t * 1.6) * .012;
      // The harbourmaster hops when he speaks, and is the heavy part of a stamp
      hop = Math.max(0, hop - dt * .55); thud = Math.max(0, thud - dt); chew = hop > .25 ? Math.abs(Math.sin(t * 13)) : 0; mouth.scale.y = .5 + chew * 1.5;
      const jump = hop > .55 ? Math.abs(Math.sin((1 - hop) * 7)) * .07 : 0, leap = thud > .75 ? Math.sin((1.3 - thud) / .55 * Math.PI / 2) * .5 : thud > .6 ? (thud - .6) / .15 * .5 : 0;
      const over = thud > 0 ? clamp((1.3 - thud) * 4, 0, 1) * clamp(thud * 4, 0, 1) : 0; nut.position.set(NX - over * .44, NY + jump + leap, F + .2 + over * .07); nut.rotation.y = damp(nut.rotation.y, clamp(Math.atan2(hero.x - NX, hero.z - F), -.9, .9), 3, dt); nut.rotation.z = Math.sin(t * 1.3) * .03 + (hop > 0 ? Math.sin(t * 9) * .06 * hop : 0);
      blink -= dt; if (blink < -.14) blink = 1.5 + Math.random() * 3; for (const l of lids) l.rotation.x = blink < 0 ? 1.1 : l.userData.rest - .25;
    },
  });
}
