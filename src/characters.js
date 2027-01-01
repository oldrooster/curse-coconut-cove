// The hero: walks, blinks, looks around, reaches, and can hold a lantern. Colours are in C.
import * as THREE from 'three';
import * as T from './textures.js';
import { V, lathe } from './build.js';

const { lerp, clamp, smoothstep, damp } = THREE.MathUtils;
const gauss = (d, w) => Math.exp(-(d * d) / (w * w));

// Cool rim light so the figure always separates from the dark room.
function rim(mat, color = '#7fa6e0', power = 3, amount = .55) {
  mat.onBeforeCompile = s => {
    s.uniforms.rimC = { value: new THREE.Color(color).multiplyScalar(amount) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;')
      .replace('#include <opaque_fragment>', `float rimF=pow(1.-saturate(dot(normal,normalize(vViewPosition))),${power.toFixed(1)});
        outgoingLight+=rimC*rimF*(.35+.65*saturate(normal.y+.4));\n#include <opaque_fragment>`);
  };
  return mat;
}
export const std = (color, o = {}) => rim(new THREE.MeshStandardMaterial({ color, roughness: .85, ...o }));

// A tube that is re-bent every frame along a -> joint -> b, so knees and elbows stay smooth.
class Limb {
  constructor(mat, radii, seg = 14, sides = 12) {
    this.radii = radii; this.seg = seg; this.sides = sides;
    const g = this.geo = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((seg + 1) * sides * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((seg + 1) * sides * 3), 3));
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides;
      idx.push(a, b, c, b, d, c);
    }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
  }
  radius(t) {
    const r = this.radii, f = t * (r.length - 1), i = Math.min(Math.floor(f), r.length - 2);
    return lerp(r[i], r[i + 1], smoothstep(f - i, 0, 1));
  }
  point(t, a, j, b, out) {
    const k = .17;
    if (t < .5 - k) return out.lerpVectors(a, j, t * 2);
    if (t > .5 + k) return out.lerpVectors(j, b, t * 2 - 1);
    const u = (t - .5 + k) / (2 * k), p = tmp1.lerpVectors(a, j, 1 - 2 * k), q = tmp2.lerpVectors(j, b, 2 * k);
    return out.set(0, 0, 0).addScaledVector(p, (1 - u) ** 2).addScaledVector(j, 2 * u * (1 - u)).addScaledVector(q, u * u);
  }
  update(a, j, b) {
    const { seg, sides } = this, P = this.geo.attributes.position, N = this.geo.attributes.normal;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      this.point(t, a, j, b, c0); this.point(Math.min(t + .02, 1), a, j, b, c1); this.point(Math.max(t - .02, 0), a, j, b, c2);
      tan.subVectors(c1, c2).normalize(); side.set(1, 0, 0).addScaledVector(tan, -tan.x).normalize(); up.crossVectors(tan, side);
      const r = this.radius(t);
      for (let s = 0; s < sides; s++) {
        const q = s / sides * Math.PI * 2, x = Math.cos(q), y = Math.sin(q), n = i * sides + s;
        const nx = side.x * x + up.x * y, ny = side.y * x + up.y * y, nz = side.z * x + up.z * y;
        N.setXYZ(n, nx, ny, nz); P.setXYZ(n, c0.x + nx * r, c0.y + ny * r, c0.z + nz * r);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}
const tmp1 = V(), tmp2 = V(), c0 = V(), c1 = V(), c2 = V(), tan = V(), side = V(), up = V(), dir = V(), pole = V();

// Two-bone IK: returns the joint position, and pulls the end in if it is out of reach.
function bend(a, b, l1, l2, poleDir, out) {
  dir.subVectors(b, a);
  let d = dir.length(); const max = (l1 + l2) * .999;
  if (d > max) { b.copy(a).addScaledVector(dir, max / d); d = max; }
  dir.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  pole.copy(poleDir).addScaledVector(dir, -poleDir.dot(dir)).normalize();
  return out.copy(a).addScaledVector(dir, x).addScaledVector(pole, h);
}

export const WALK = 1.75; // metres per second at the usual pace

export class Hero {
  constructor(scene) {
    const C = {
      coat: std('#176a72'), shirt: std('#eadcbc'), cuff: std('#d9c69c'), trousers: std('#6d2a3c'), boot: std('#4a2c1c', { roughness: .5 }),
      skin: std('#ffffff', { vertexColors: true, roughness: .62 }), lid: std('#cf9c80', { roughness: .65 }), hair: std('#8c3212', { roughness: .55, side: THREE.DoubleSide }),
      scarf: std('#c22f2b', { side: THREE.DoubleSide }), hat: std('#4b3148', { side: THREE.DoubleSide }), hand: std('#e3ab87', { roughness: .62 }),
      lip: std('#93403a', { roughness: .5 }), brass: new THREE.MeshStandardMaterial({ color: '#b08a45', metalness: .85, roughness: .35 }),
    };
    this.root = new THREE.Group(); scene.add(this.root);
    const mesh = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
    };
    const sph = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 24, 18).scale(sx, sy, sz);

    /* Legs and boots */
    this.legs = [-1, 1].map(s => {
      const limb = new Limb(C.trousers, [.085, .082, .072, .056, .04]); this.root.add(limb.mesh);
      const foot = new THREE.Group(); this.root.add(foot);
      const shaft = new THREE.Group(); this.root.add(shaft); // follows the shin
      mesh(shaft, lathe([[.05, -.03], [.06, .06], [.07, .15], [.084, .23], [.1, .252], [.108, .228], [.102, .185], [.088, .19]], 20), C.boot);
      const toe = sph(.072, .8, .72, 1.75), p = toe.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -.03) p.setY(i, -.03);
      toe.computeVertexNormals(); mesh(foot, toe, C.boot, 0, -.03, .055);
      mesh(foot, new THREE.BoxGeometry(.075, .035, .07), C.boot, 0, -.065, -.03);
      return { s, limb, foot, shaft, hip: V(s * .075, .9, 0), ankle: V(), knee: V() };
    });

    /* Torso, moved as one piece from the hips up */
    const torso = this.torso = new THREE.Group(); torso.position.y = .9; this.root.add(torso);
    const body = lathe([[.15, -.06], [.138, .04], [.135, .1], [.158, .24], [.165, .34], [.13, .43], [.062, .49], [.05, .53]], 28).scale(1, 1, .8);
    mesh(torso, body, C.coat);
    mesh(torso, new THREE.TorusGeometry(.14, .024, 10, 32).rotateX(Math.PI / 2).scale(1, 1.6, .84), C.scarf, 0, .05);
    mesh(torso, new THREE.TorusGeometry(.032, .008, 8, 4, Math.PI * 2).rotateZ(Math.PI / 4), C.brass, 0, .052, .142);
    mesh(torso, sph(.03, .9, 3.4, .5), C.scarf, .118, -.05, .085, -.12, 0, .16); mesh(torso, sph(.026, .9, 2.8, .5), C.scarf, .142, -.03, .06, -.1, 0, .3);
    for (const [y, z] of [[.17, .121], [.25, .13]]) mesh(torso, sph(.012, 1, 1, .5), C.brass, .035, y, z);
    for (const s of [-1, 1]) mesh(torso, sph(.07, .95, .8, .9), C.shirt, s * .13, .37, 0); // puffed shoulders
    mesh(torso, lathe([[.1, .44], [.125, .455], [.1, .5], [.06, .53]], 28).scale(1, 1, .84), C.shirt);
    // Neckerchief, with a trailing tail
    mesh(torso, new THREE.TorusGeometry(.07, .024, 12, 32).rotateX(Math.PI / 2).scale(1.05, 1.15, 1), C.scarf, 0, .522, .006, .2, 0, .05); mesh(torso, sph(.03, 1, .9, .7), C.scarf, .012, .497, .078);
    for (const s of [-1, 1]) mesh(torso, sph(.022, .8, 2.6, .5), C.scarf, .012 + s * .024, .445, .1, -.12, 0, s * .35);
    this.tail = new THREE.PlaneGeometry(.09, .44, 5, 16).translate(0, -.22, 0); this.tailBase = this.tail.attributes.position.array.slice();
    mesh(torso, this.tail, C.scarf, -.055, .525, -.085, 0, .5);

    /* Coat tails, open at the front: bent by the legs each frame */
    const S = this.S = 48, R = this.R = 12, idx = [];
    this.skirt = new THREE.BufferGeometry();
    this.skirt.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S * (R + 1) * 3), 3));
    for (let r = 0; r < R; r++) for (let s = 0; s < S - 1; s++) { const a = r * S + s, b = a + 1; idx.push(a, b, a + S, b, b + S, a + S); }
    this.skirt.setIndex(idx);
    C.coat3 = std('#176a72', { side: THREE.DoubleSide });
    const sk = mesh(this.root, this.skirt, C.coat3); sk.frustumCulled = false;

    /* Arms */
    this.arms = [-1, 1].map(s => {
      const limb = new Limb(C.shirt, [.05, .066, .058, .066, .05]); torso.add(limb.mesh);
      const hand = new THREE.Group(); torso.add(hand);
      mesh(hand, lathe([[.045, .03], [.052, .02], [.05, -.005], [.045, -.02]], 18), C.scarf);
      mesh(hand, lathe([[.045, -.012], [.07, -.035], [.066, -.045], [.04, -.03]], 18), C.cuff);
      mesh(hand, sph(.045, .75, 1.2, 1), C.hand, 0, -.075, 0);
      mesh(hand, sph(.017, 1, 1.9, 1), C.hand, 0, -.075, .042, -.45);
      for (let i = 0; i < 3; i++) mesh(hand, sph(.017, 1, 1.8, 1), C.hand, 0, -.115, -.022 + i * .02, .1 - i * .1);
      return { s, limb, hand, sh: V(s * .135, .365, 0), wrist: V(), elbow: V() };
    });

    /* Head */
    const head = this.head = new THREE.Group(); head.position.set(0, .565, .012); torso.add(head);
    mesh(head, new THREE.CylinderGeometry(.043, .05, .1, 14), C.lid, 0, -.01, -.012);
    const g = new THREE.SphereGeometry(1, 72, 56), p = g.attributes.position, col = new Float32Array(p.count * 3), n = V();
    const base = new THREE.Color('#efc3a3'), blush = new THREE.Color('#d9775f'), shade = new THREE.Color('#a8705c'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(p, i); const { x, y, z } = n, ax = Math.abs(x), front = smoothstep(z, 0, .6);
      const low = smoothstep(-y, .05, 1);
      let rx = .148 * (1 - low * .34), ry = .172, rz = .15 * (1 - low * .12);
      let d = 1;
      d += front * .07 * gauss(Math.hypot(ax - .52, y + .22), .27);          // cheeks
      d -= front * .1 * gauss(Math.hypot((ax - .39) * .9, y - .1), .2);      // eye sockets
      d += front * .05 * gauss(Math.hypot(ax - .38, (y - .36) * 1.7), .24);  // brow
      d += front * .1 * gauss(Math.hypot(ax, y + .82), .22);                 // chin
      let zz = z * rz * d;
      zz += front * (.052 * gauss(Math.hypot(ax * 1.5, y + .22), .15) + .02 * gauss(ax, .1) * smoothstep(y, -.25, .0) * (1 - smoothstep(y, .1, .4))); // nose
      p.setXYZ(i, x * rx * d, y * ry * d, zz);
      const b = front * Math.min(1, .55 * gauss(Math.hypot(ax - .5, y + .27), .22) + .6 * gauss(Math.hypot(ax, y + .23), .13));
      c.copy(base).lerp(blush, b * .75).lerp(shade, front * .5 * gauss(Math.hypot(ax - .37, y - .1), .26)); c.toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const H = new THREE.Group(); H.position.y = .165; head.add(H); this.H = H;
    mesh(H, g, C.skin);
    const eyeM = new THREE.MeshStandardMaterial({ map: T.eye('#3f9a5c'), roughness: .15 });
    this.eyes = [-1, 1].map(s => {
      const e = new THREE.Group(); e.position.set(s * .054, .01, .107); H.add(e);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(.039, 28, 20), eyeM); e.add(ball);
      const lid = mesh(e, new THREE.SphereGeometry(.0422, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), C.lid);
      const lash = new THREE.TorusGeometry(.0424, .0042, 6, 24, Math.PI).rotateX(Math.PI / 2); const l = new THREE.Mesh(lash, C.hair); lid.add(l);
      const low = mesh(e, new THREE.SphereGeometry(.0412, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), C.lid, 0, 0, 0, Math.PI + .56);
      low.castShadow = false;
      const brow = mesh(H, new THREE.CapsuleGeometry(.0085, .044, 4, 10).rotateZ(Math.PI / 2).scale(1, 1, .7), C.hair, s * .056, .068, .138, 0, s * .4, s * -.12);
      return { s, ball, lid, brow };
    });
    mesh(H, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-.034, -.073, .121), V(.002, -.103, .146), V(.038, -.068, .118)), 14, .0065, 8), C.lip);
    for (const s of [-1, 1]) mesh(H, sph(.03, .45, 1, .8), C.lid, s * .142, -.02, -.005);
    // Thick hair to the shoulders, open at the face
    const open = .92, hg = new THREE.SphereGeometry(1, 64, 30, Math.PI / 2 + open, Math.PI * 2 - open * 2, 0, Math.PI * .72), hp = hg.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), a = Math.atan2(z, x), l = smoothstep(-y, -.1, .65), h = Math.hypot(x, z) || 1;
      const strand = 1 + Math.sin(a * 21) * .022 + Math.sin(a * 7 + y * 9) * .05 * l, r = lerp(h * .178, .176 + .006 * smoothstep(-y, .3, .7), l) * strand;
      hp.setXYZ(i, x / h * r, y * (y < 0 ? .36 : .2) - l * .016 * Math.sin(a * 7), z / h * r - .012);
    }
    hg.computeVertexNormals(); mesh(H, hg, C.hair);
    for (const s of [-1, 1]) { mesh(H, sph(.032, .8, 4.6, 1), C.hair, s * .138, -.05, .066, .05, 0, s * .1); mesh(H, new THREE.TorusGeometry(.02, .0042, 8, 20), C.brass, s * .158, -.088, .088, 0, s * .5); }
    for (const [x, r, l] of [[-.085, .75, 1.7], [-.045, .55, 1.75], [.005, .8, 1.7], [.06, 1.05, 1.8], [.1, .7, 1.7]]) mesh(H, sph(.034, 1, l, .55), C.hair, x, .108, .115 - Math.abs(x) * .32, -.35, x * 3, r * .5);
    // Hat
    const hat = new THREE.Group(); hat.position.set(0, .098, -.012); hat.rotation.set(-.12, 0, -.09); H.add(hat);
    // Three-cornered: the brim is folded up against the crown between the points
    const fold = (r, a) => { const q = smoothstep(r, .155, .33), p = Math.abs(Math.cos(1.5 * (a - Math.PI / 2))) ** 1.5; return [lerp(r, lerp(.2, .375, p), q), q * lerp(.15, .035, p)]; };
    const brim = lathe([[.15, .012], [.2, 0], [.27, -.012], [.33, 0], [.33, .01], [.27, 0], [.19, .016], [.15, .03]], 90), bp = brim.attributes.position;
    for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i), a = Math.atan2(z, x), [r, up] = fold(Math.hypot(x, z), a); bp.setXYZ(i, Math.cos(a) * r, bp.getY(i) + up, Math.sin(a) * r); }
    brim.computeVertexNormals(); mesh(hat, brim, C.hat);
    const trim = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, [r, up] = fold(.33, a); trim.push(V(Math.cos(a) * r, up + .005, Math.sin(a) * r)); }
    mesh(hat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trim, true), 144, .0085, 6, true), C.brass);
    const crown = lathe([[.166, 0], [.17, .03], [.16, .1], [.146, .15], [.11, .175], [.05, .164], [0, .158]], 36); mesh(hat, crown, C.hat);
    mesh(hat, lathe([[.169, .008], [.174, .014], [.172, .046], [.166, .052]], 36), C.scarf);
    const fe = new THREE.PlaneGeometry(.085, .34, 6, 14), fp = fe.attributes.position;
    for (let i = 0; i < fp.count; i++) { const v = (fp.getY(i) + .17) / .34; fp.setXYZ(i, fp.getX(i) * Math.sin(Math.PI * (v * .86 + .1)) * 1.2 + v * v * .04, fp.getY(i) + .17, -v * v * .22 + Math.abs(fp.getX(i)) * .4); }
    fe.computeVertexNormals(); mesh(hat, fe, std('#f0a93a', { side: THREE.DoubleSide }), -.165, .05, .02, -.35, -1.2, .25);

    /* Lantern */
    const L = this.lantern = new THREE.Group(); torso.add(L);
    const lm = (geo, mat, y, ...r) => { const m = mesh(L, geo, mat, 0, y, 0, ...r); m.receiveShadow = false; return m; };
    lm(new THREE.TorusGeometry(.052, .0055, 8, 24), C.brass, -.045);
    lm(lathe([[0, -.09], [.02, -.095], [.03, -.115], [.07, -.135], [.074, -.145], [.05, -.15]], 20), C.brass, 0);
    lm(lathe([[.05, -.29], [.07, -.292], [.072, -.315], [.082, -.33], [.082, -.34], [0, -.342]], 20), C.brass, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, b = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .16, 6), C.brass); b.position.set(Math.cos(a) * .062, -.22, Math.sin(a) * .062); L.add(b); }
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.054, .054, .145, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ff9c3c', transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    glass.position.y = -.22; L.add(glass);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(.02, 12, 10).scale(1, 1.9, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.1, .8) })); fl.position.y = -.225; L.add(fl);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.softDot(), color: '#ff9440', opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(.75); halo.position.y = -.22; L.add(halo);
    this.light = new THREE.PointLight('#ffa050', 3.6, 6.5, 1.6); this.light.position.y = -.22; L.add(this.light); this.halo = halo;

    this.lit = false; this.glow = 1; // lit: does she have the lantern yet?  glow: how much it lights up (more in dark rooms)
    this.pos = this.root.position; this.heading = .5; this.phase = 0; this.walk = 0; this.speed = 0; this.swing = 0; this.swingV = 0;
    this.blink = 2; this.look = V(0, 1.5, 9); this.lookYaw = 0; this.lookPitch = 0; this.talk = 0; this.reach = 0; // reach counts down from 1
  }

  // speed: metres per second actually travelled this frame
  update(t, dt, speed, wantHeading) {
    const turn = Math.atan2(Math.sin(wantHeading - this.heading), Math.cos(wantHeading - this.heading));
    const step = turn * (1 - Math.exp(-dt * 9 * Math.max(1, speed / WALK))); this.heading += step;
    this.root.rotation.y = this.heading;
    this.speed = damp(this.speed, speed, 12, dt);
    const w = this.walk = damp(this.walk, speed > .15 ? 1 : 0, 9, dt), k = clamp(this.speed / WALK, 0, 1.1);
    const S = .7 + .22 * clamp((this.speed / WALK - 1) / 2, 0, 1), ph = this.phase = (this.phase + this.speed * dt / (S / .6)) % 1, TAU = Math.PI * 2;
    const foot = Math.floor(ph * 2); if (foot !== this.foot) { this.foot = foot; if (w > .35) this.onStep?.(); } // a heel comes down
    const breathe = Math.sin(t * 1.7);
    const bob = -w * (.03 + .02 * Math.cos(ph * TAU * 2 - .6)) - (1 - w) * .004 * breathe;
    const sway = Math.sin(ph * TAU + .9) * .014 * w + (1 - w) * Math.sin(t * .6) * .006;

    /* Legs */
    for (const L of this.legs) {
      const p = (ph + (L.s > 0 ? .5 : 0)) % 1; let z, y = .1, pitch;
      if (p < .6) { const q = p / .6; z = lerp(S / 2, -S / 2, q); const h = smoothstep(q, .62, 1); y += h * .075; pitch = lerp(-.28, 0, smoothstep(q, 0, .18)) + h * .62; }
      else { const q = (p - .6) / .4; z = lerp(-S / 2, S / 2, q * q * (3 - 2 * q)); y += .075 * (1 - q) + Math.sin(q * Math.PI) * .1; pitch = lerp(.62, -.28, smoothstep(q, .1, 1)); }
      const idleZ = L.s > 0 ? .055 : -.035;
      L.ankle.set(L.s * lerp(.1, .062, w), lerp(.1, y, w), lerp(idleZ, z, w));
      const a = tmpHip.copy(L.hip); a.y += bob; a.x += sway;
      bend(a, L.ankle, .42, .41, FWD, L.knee);
      L.limb.update(a, L.knee, L.ankle);
      L.foot.position.copy(L.ankle); L.shaft.position.copy(L.ankle); L.shaft.quaternion.setFromUnitVectors(UP, tmpV.subVectors(L.knee, L.ankle).normalize()); L.foot.rotation.set(pitch * w, L.s * lerp(.28, .06, w), 0);
    }

    /* Torso and head */
    const twist = Math.sin(ph * TAU) * .11 * w;
    this.torso.position.set(sway, .9 + bob, 0);
    this.torso.rotation.set(.035 + w * .07, twist, -Math.sin(ph * TAU + .9) * .03 * w + (1 - w) * .012 * Math.sin(t * .6));

    // Head turns towards whatever is interesting, within reason
    const dx = this.look.x - this.pos.x, dz = this.look.z - this.pos.z, dy = this.look.y - 1.62;
    let yaw = Math.atan2(dx, dz) - this.heading; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    if (Math.abs(yaw) > 2.2) yaw = 0;
    this.lookYaw = damp(this.lookYaw, clamp(yaw, -.95, .95), 5, dt); this.lookPitch = damp(this.lookPitch, clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -.45, .4), 5, dt);
    this.talk = Math.max(0, this.talk - dt);
    const nod = this.talk > 0 ? Math.sin(t * 7) * .025 + Math.sin(t * 3.1) * .03 : 0;
    this.head.rotation.set(this.lookPitch * .8 - .05 * w + nod, this.lookYaw * .85 - twist, Math.sin(t * .5) * .03 - this.lookYaw * .06, 'YXZ');
    this.blink -= dt; if (this.blink < -.16) this.blink = 1.6 + Math.random() * 3.6;
    const shut = this.blink < 0 ? Math.sin(-this.blink / .16 * Math.PI) : 0;
    for (const e of this.eyes) {
      e.ball.rotation.set(this.lookPitch * .25, clamp(yaw - this.lookYaw, -.4, .4) + Math.sin(t * .37) * .06, 0);
      e.lid.rotation.x = lerp(-.72, .8, shut); e.brow.position.y = .068 + (this.talk > 0 ? .005 * Math.sin(t * 4 + e.s) : 0) - shut * .003;
    }

    this.reach = Math.max(0, this.reach - dt * 1.1);
    /* Arms: left swings, right carries the lantern */
    for (const A of this.arms) {
      const sw = Math.sin(ph * TAU) * w * (A.s > 0 ? -1 : 1);
      if (A.s < 0 || !this.lit) A.wrist.set(A.s * (.215 + .015 * w), -.05 + Math.abs(sw) * .035 + breathe * .003, .04 + sw * .21 * k);
      else A.wrist.set(.2, .2 + breathe * .005 + sw * .012, .27 + sw * .035);
      if (A.s < 0) A.wrist.lerp(REACH, smoothstep(Math.sin(this.reach * Math.PI), 0, .8));
      bend(A.sh, A.wrist, .26, .25, A.s < 0 ? ELBOW_L : this.lit ? ELBOW_R : ELBOW_R2, A.elbow);
      A.limb.update(A.sh, A.elbow, A.wrist);
      A.hand.position.copy(A.wrist);
      A.hand.quaternion.setFromUnitVectors(DOWN, tmpV.subVectors(A.wrist, A.elbow).normalize());
      if (A.s > 0) this.lantern.position.copy(A.wrist).add(tmpV.set(0, -.045, .085));
    }
    // Lantern hangs as a damped pendulum
    const push = -(speed - (this.last || 0)) * 1.4 + Math.sin(ph * TAU * 2) * w * 3.2 * dt + step * .5; this.last = speed;
    this.swingV += push; this.swingV += (-this.swing * 46 - this.swingV * 2.4) * dt; this.swing = clamp(this.swing + this.swingV * dt, -.6, .6);
    this.lantern.rotation.set(-this.torso.rotation.x + this.swing, .5, 0);
    for (const m of this.lantern.children) if (m !== this.light) m.visible = this.lit;
    this.light.intensity = (this.lit ? 3.6 : 0) * this.glow * (.94 + .06 * Math.sin(t * 13) * Math.sin(t * 7.1)); this.halo.material.opacity = .3 + .04 * Math.sin(t * 13);

    this.cloth(t, w, bob, sway);
  }

  cloth(t, w, bob, sway) {
    const { S, R, legs } = this, P = this.skirt.attributes.position;
    for (let r = 0; r <= R; r++) {
      const h = r / R, y = .965 - h * .4 + bob * (1 - h * .4), gap = .16 + h * .5;
      for (let s = 0; s < S; s++) {
        const a = gap + s / (S - 1) * (Math.PI * 2 - gap * 2), sn = Math.sin(a), cs = Math.cos(a); // a = 0 faces forward
        const rad = lerp(.146, .275, h ** .8) + Math.sin(a * 8 + .5) * .015 * h;
        const sd = smoothstep(sn, -.35, .35);
        const reach = lerp(legs[0].knee.z, legs[1].knee.z, sd) * h * .95, ank = lerp(legs[0].ankle.z, legs[1].ankle.z, sd);
        let z = cs * rad * .86;
        z += cs > 0 ? Math.max(0, reach - .03) * Math.sqrt(cs) : Math.min(0, ank * .55) * h * Math.sqrt(-cs);
        z -= w * h * h * .055 + Math.sin(t * 5 + a * 2) * .008 * h * w;
        P.setXYZ(r * S + s, sn * rad + sway * (1 - h) + Math.sin(t * 1.3 + h * 2) * .004 * h, y + (cs < 0 ? -.03 * h * -cs : 0) + Math.sin(a * 8 + .5) * .006 * h, z);
      }
    }
    P.needsUpdate = true; this.skirt.computeVertexNormals();
    const p = this.tail.attributes.position, b = this.tailBase;
    for (let i = 0; i < p.count; i++) {
      const h = -b[i * 3 + 1] / .44, f = Math.sin(t * (2 + w * 5) - h * 4) * h;
      p.setXYZ(i, b[i * 3] * (1 + h * .3) + f * .015, b[i * 3 + 1] * (1 - w * .14 * h) - .02 * Math.sin(h * 3), -.125 * Math.min(1, h * 2.6) - h * h * w * .2 + f * (.01 + .03 * w) + Math.abs(b[i * 3]) * .1);
    }
    p.needsUpdate = true; this.tail.computeVertexNormals();
  }
}
const FWD = V(0, 0, 1), DOWN = V(0, -1, 0), UP = V(0, 1, 0), ELBOW_L = V(-.35, 0, -1), ELBOW_R = V(.45, -.5, -.6), ELBOW_R2 = V(.35, 0, -1), REACH = V(-.1, .27, .42), tmpHip = V(), tmpV = V();
