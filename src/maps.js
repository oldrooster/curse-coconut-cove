// The islands from above, to walk about between places. An ordinary room in every way, except that it is seen from high up (view),
// she is small (scale), the ground has hills (height), and she keeps to the paths (Ways).
import * as THREE from 'three';
import * as T from './textures.js';
import { createStage, std, NOISE } from './stage.js';
import { greenery } from './shells.js';
import { furnish } from './props.js';
import { shipModel } from './town.js';
import { Nav } from './nav.js';

const { rnd } = T, SEA = -.1, WIDE = .36, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
const LOOKS = {
  night: { hemi: ['#93a4f2', '#3b2c54', 1.7], sun: ['#b4d0ff', 2.5], deep: [.016, .05, .13], shallow: [.05, .30, .36], foam: [.55, .78, .92], back: '#0b1230', sand: '#c9a987', grass: ['#2f6a4c', '#4f8a4a'], rock: '#6a6480', path: '#dcb98a' },
  dusk: { hemi: ['#ffbd9a', '#4f2a58', 1.8], sun: ['#ffc98a', 2.6], deep: [.07, .045, .17], shallow: [.20, .30, .40], foam: [1., .78, .62], back: '#3a1440', sand: '#e2b384', grass: ['#4a6a3a', '#7a8a3c'], rock: '#6a4a5c', path: '#f0cd94' },
};
const wobble = (x, z) => Math.sin(x * 1.7 + z * .9) * .09 + Math.sin(x * .8 - z * 2.1 + 1) * .1 + Math.sin(x * 3.7 + z * 3.1) * .035;
const toPath = (x, z, ways) => { let best = 9; for (const w of ways) for (let i = 1; i < w.length; i++) { const [a, b] = w[i - 1], [c, d] = w[i], u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); best = Math.min(best, Math.hypot(x - a - u * t, z - b - v * t)); } return best; };

// Walking keeps to the paths. Which ones are open can change
class Ways extends Nav {
  constructor(bounds, ways) { super(bounds, []); this.open(ways); }
  open(ways) { this.ways = ways; for (let n = 0; n < this.grid.length; n++) { const p = this.pt(n); this.grid[n] = this.free(p.x, p.z) ? 1 : 0; } }
  free(x, z) { return !this.ways || toPath(x, z, this.ways) < WIDE; }
}

// land: [x, z, size] blobs that melt into one island. hills: [x, z, width, height]
function island(HW, look, { land, hills, ways }) {
  const L = LOOKS[look], base = createStage(HW), S = greenery(base), P = furnish(S), { scene, k, M, time } = P;
  const shore = (x, z) => { let s = 0; for (const [a, b, r] of land) s += Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r)); return s - .5 + wobble(x, z) * .55; }; // above 0 is dry
  const height = (x, z) => { const s = shore(x, z); let h = lerp(-.7, .32, smooth(s, -.35, .3)); for (const [a, b, r, t] of hills) h += t * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r)) * smooth(s, 0, .3); return h; };
  scene.background = new THREE.Color(L.back); scene.fog = new THREE.FogExp2(L.back, .006);
  const geo = new THREE.PlaneGeometry(29, 19, 230, 150).rotateX(-Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
  // Painted by what it is: wet sand, sand, grass, rock where it is steep or high, and the paths
  const C = c => new THREE.Color(c), sand = C(L.sand), rock = C(L.rock), dirt = C(L.path), [g1, g2] = L.grass.map(C), c = new THREE.Color();
  const paintAll = open => { const a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = shore(x, z), n = wobble(x * 1.9 + 4, z * 1.9), steep = 1 - geo.attributes.normal.getY(i);
    c.copy(sand).multiplyScalar(s < .05 ? .72 : 1); c.lerp(g1.clone().lerp(g2, .5 + n * 2.6), smooth(s + n * .5, .14, .26)); c.lerp(rock, Math.max(smooth(steep, .16, .34), smooth(y, 1.5, 2.3)));
    const d = toPath(x, z, open) + n * .35; c.lerp(dirt, (1 - smooth(d, .17, .31)) * .95); c.multiplyScalar(1 + n * .5 + (d > .2 && d < .42 ? -.12 : 0)); c.toArray(a, i * 3);
  } return a; };
  geo.setAttribute('color', new THREE.BufferAttribute(paintAll(ways), 3)); const bump = T.ground('grass'); bump.repeat.set(8, 5);
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, bumpMap: bump, bumpScale: 3, roughness: 1 })); ground.receiveShadow = ground.castShadow = true; scene.add(ground);
  // The sea knows where the shore is, and laps at it
  const N = 256, data = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) data.fill(Math.max(0, Math.min(255, (shore((i / (N - 1) - .5) * 32, (j / (N - 1) - .5) * 32) + .7) * 200)), (j * N + i) * 4, (j * N + i) * 4 + 4);
  const near = new THREE.DataTexture(data, N, N); near.magFilter = near.minFilter = THREE.LinearFilter; near.needsUpdate = true;
  const v3 = a => ({ value: new THREE.Vector3(...a) }), sea = new THREE.Mesh(new THREE.PlaneGeometry(90, 70).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { t: time, near: { value: near }, deep: v3(L.deep), shallow: v3(L.shallow), foam: v3(L.foam) },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    transparent: true, // only so that the glow ignores it
    fragmentShader: `varying vec3 w;uniform float t;uniform sampler2D near;uniform vec3 deep,shallow,foam;${NOISE}
      void main(){vec2 q=w.xz;float a=fbm(q*.5+vec2(t*.05,t*.08)),b=fbm(q*1.3-vec2(t*.09,-t*.05));
      float s=texture2D(near,q/32.+.5).r/.784-.7+(b-.5)*.10;
      vec3 c=mix(deep,shallow,clamp(smoothstep(-.52,.0,s)*.8+(a-.5)*.25,0.,1.));
      float m=fbm(vec2(q.x*.9,q.y*3.2)+vec2(t*.12,-t*.07));c+=foam*smoothstep(.64,.74,m)*.13; // crests
      float ring=sin(s*34.-t*.9+a*5.);c=mix(c,foam,smoothstep(.72,.95,ring)*smoothstep(-.38,-.06,s)*.42);
      c=mix(c,foam,smoothstep(-.075,-.02,s)*.7);
      gl_FragColor=vec4(c,1.);}` })); sea.position.y = SEA; sea.renderOrder = -2; scene.add(sea);
  scene.add(new THREE.HemisphereLight(...L.hemi)); const sun = new THREE.DirectionalLight(...L.sun); sun.position.set(-9, 12, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 11, bottom: -11, near: 1, far: 34 }); Object.assign(sun.shadow, { bias: -.0008, normalBias: .05, radius: 2 }); scene.add(sun);
  const rose = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: T.compass(), transparent: true, opacity: .5, depthWrite: false })); scene.add(rose);

  // Little models, all standing on the ground
  const on = (x, z, fn, ry = 0, s = 1) => k.at(x, height(x, z), z, ry, fn, 0, 0, s);
  const boards = []; // trees keep off the name boards
  const house = (x, z, { w = 1, d = .8, h = .9, wall = '#c98a5a', roof = '#7a3340', ry = 0, chimney = false } = {}) => on(x, z, () => {
    const W = std(wall, { map: M.oak.map, roughness: .9, grain: .8 }), R = std(roof, { roughness: .9, map: M.oak.map, grain: 1.2 }), tri = new THREE.Shape([[-w * .64, 0], [w * .64, 0], [.04, w * .62]].map(q => new THREE.Vector2(...q)));
    k.box(W, w, h + .3, d, 0, -.3, 0, .03, 0, 0, rnd(-.03, .03)); k.add(W, new THREE.ExtrudeGeometry(tri, { depth: d * .96, bevelEnabled: false }), 0, h - .04, -d * .48, 0, 0, 0, .9); for (const q of [-1, 1]) k.box(R, w * .9, .07, d + .3, q * w * .31, h + w * .25, 0, .02, 0, 0, q * -.78);
    k.box(M.dark, .24, .48, .05, -w * .2, 0, d / 2, .02); k.box(M.glass, .22, .24, .04, w * .22, h * .42, d / 2, .01); k.box(M.glass, .15, .15, .05, 0, h + .05, d / 2, .01); if (chimney) k.box(M.stone, .2, .7, .2, w * .32, h + .2, -.1, .03);
  }, ry);
  const palms = list => { for (const [x, z, s = 1] of list) on(x, z, () => S.palm(0, 0, rnd(3.2, 4.2), rnd(-.9, .9)), rnd(-.5, .5), .36 * s); };
  const leaf = ['#1f4f3a', '#2c6644', '#3c7a48'].map(c => std(look === 'dusk' ? C(c).lerp(C('#7a6a30'), .28) : c, { roughness: 1, flatShading: true }));
  const clear = (x, z, r) => toPath(x, z, ways) > r;
  const trees = (n, x0, x1, z0, z1, s = 1) => { for (let i = 0; i < n; i++) { const x = rnd(x0, x1), z = rnd(z0, z1); if (shore(x, z) < .3 || height(x, z) > 1.9 || !clear(x, z, .75 * s + .15) || boards.some(([a, b, w]) => Math.abs(x - a) < w / 2 + .45 && z > b - .5 && z < b + 1.1)) continue; on(x, z, () => { for (let j = 0; j < 3; j++) k.add(leaf[(i + j) % 3], new THREE.IcosahedronGeometry(rnd(.26, .42) * s, 1), rnd(-.25, .25), rnd(.08, .34), rnd(-.2, .2), rnd(3), rnd(3), 0, 1, .85, 1); }); } };
  const rocks = list => { for (const [x, z, s] of list) k.add(P.rockM, new THREE.DodecahedronGeometry(s, 0), x, Math.max(SEA, height(x, z)), z, rnd(3), rnd(3), rnd(3)); };
  // A name board on two little posts, leaning back so that it can be read from up here
  const named = (text, x, z, o = {}) => { const w = .5 + text.length * .17, y = Math.max(height(x, z), SEA) + .55, g = new THREE.Group(); boards.push([x, z, w]); const add = (geo, m, ...q) => { const e = new THREE.Mesh(geo, m); e.position.set(...q); g.add(e); };
    const face = T.sign(w, .52, [[text, .44]], { board: '#e8d3a0', ink: '#3a1c12' }); add(new THREE.PlaneGeometry(w, .52), new THREE.MeshBasicMaterial({ map: face, color: look === 'night' ? '#cfc6dd' : '#f2dccb' }), 0, 0, .04); add(new THREE.BoxGeometry(w + .1, .62, .05), M.dark, 0, 0, 0); for (const s of [-1, 1]) add(new THREE.BoxGeometry(.07, .9, .05), M.dark, s * w * .36, -.35, -.02);
    g.position.set(x, y, z); g.rotation.set(-.55, 0, rnd(-.04, .04)); scene.add(g); return Object.assign(g, o); };
  const exits = {};
  // Somewhere to go. to: the room, by: which of its exits she comes in at. size: of the model. near(state): stop there instead
  const place = (to, name, by, [x, z], stand, [w, h, d], o = {}) => { const y = Math.max(SEA, height(x, z)); exits[to] = { x: stand[0], z: stand[1], to, arrive: by, path: [stand], from: stand, into: stand, dark: .15 }; P.exits[to] = exits[to]; P.hs(to, name, [x, y + h / 2, z], [w, h, d], stand, { face: Math.atan2(x - stand[0], z - stand[1]), glow: [x - w / 2, x + w / 2, y + .12, y + h + .4, z - d / 2, z + d / 2], ...o }); };
  const thing = (id, name, [x, z], stand, [w, h, d], o = {}) => { const y = Math.max(SEA, height(x, z)); P.hs(id, name, [x, y + h / 2, z], [w, h, d], stand, { small: true, face: Math.atan2(x - stand[0], z - stand[1]), glow: [x - w / 2, x + w / 2, y + .1, y + h, z - d / 2, z + d / 2], ...o }); };
  const goat = (x, z, ry) => { const wool = P.std('#c9b8a0', { roughness: 1 }), g = S.prop(x, height(x, z), z, 0, ry, q => { q.ball(wool, .2, 0, .36, 0, 0, 0, 0, .8, .8, 1.35); for (const a of [-1, 1]) for (const b of [-1, 1]) q.cyl(M.dark, .025, .025, .24, a * .1, .12, b * .16); q.ball(wool, .1, 0, .58, .3, 0, 0, 0, .9, 1, 1.3); q.ball(M.dark, .045, 0, .55, .43); for (const a of [-1, 1]) { q.add(M.bone, new THREE.ConeGeometry(.035, .32, 6), a * .07, .78, .2, -.7, 0, a * -.25); q.ball(M.near, .017, a * .065, .62, .39); } q.add(wool, new THREE.ConeGeometry(.035, .13, 6), 0, .44, .37, Math.PI, 0, 0); }); return g; };
  // Soft clouds drifting between us and the island
  const dot = T.softDot(), clouds = [[-9, 5, -5], [8, 6, 5], [1, 5, -7]].map(([x, y, z], i) => { const g = new THREE.Group(); for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(3, 5), rnd(1.4, 2.2)), new THREE.MeshBasicMaterial({ map: dot, color: look === 'night' ? '#8fa0dc' : '#ffc0a8', transparent: true, opacity: .13, depthWrite: false })); m.position.set(rnd(-2, 2), 0, rnd(-.7, .7)); m.rotation.x = -.85; g.add(m); } g.position.set(x, y, z); g.userData = { x, v: .12 + i * .05 }; scene.add(g); return g; });
  const bounds = { x0: -HW + .5, x1: HW - .5, z0: -6, z1: 6 };
  const nav = new Ways(bounds, ways), done = ({ update, ...o }) => P.done({ floor: 'dirt', bounds, height, scale: .64, view: { y: 18.6, z: 18, look: .15 }, mood: { key: .35 }, nav, ...o, update(t, dt) { for (const c of clouds) c.position.x = (c.userData.x + t * c.userData.v + 17) % 34 - 17; update?.(t, dt); } });
  return { ...P, palms, trees, rocks, house, on, named, place, thing, goat, rose, height, shore, paintAll, geo, nav, done };
}

/* ---------- Act One: Coconut Cove ---------- */
export function buildCove() {
  const ways = [[[-6.3, 2.7], [-5.3, 1.7], [-3.7, 1.3], [-2.3, .75], [-.6, 1.3], [1, 1.1], [2.4, 1.5], [3.7, 1.9]], [[1, 1.1], [2.2, .1], [3.9, -.3], [5.3, -.9], [6.1, -2], [7.1, -2.3]], [[-.6, 1.3], [-.1, 2.4], [.4, 3]], [[1, 1.1], [.7, -.3], [1.1, -1.7]]];
  const I = island(11, 'night', { ways, land: [[-5.4, .6, 2.7], [-2.2, -1, 3.1], [1.6, .2, 3.1], [5, -.6, 2.6], [7.5, -2.9, 1.9], [.6, 2.2, 1.9]], hills: [[1.4, -3.2, 1.9, 1.7], [7.9, -3, 1.3, 1.1], [-4.6, -2, 1.7, .7]] }), { k, M, on, house, place, thing, height, S = I } = I;
  // The jetty, the harbour office, and what's left of her boat
  for (let i = 0; i < 9; i++) k.box(M.oak, .95, .07, .3, -7 - i * .12, .22, 3 + i * .32, .02, 0, .36, rnd(-.03, .03)); for (const i of [0, 4, 8]) for (const q of [-1, 1]) k.cyl(M.dark, .07, .08, 1.1, -7 - i * .12 + q * .48, 0, 3 + i * .32 - q * .18); house(-7.1, 1.9, { w: .9, h: .75, wall: '#3f6a6a', roof: '#b8434a', ry: .3 }); k.at(-9.1, -.02, 4, .6, () => { k.box(M.oak, .5, .2, 1, 0, 0, 0, .09); k.cyl(M.dark, .03, .03, .9, 0, .5, 0, 0, 0, .2); }, .35, .2);
  place('jetty', 'The jetty', 'gate', [-7.3, 2.9], [-6.3, 2.7], [2.2, 1.8, 3.6]); I.named('Jetty', -5.2, 3.15);
  // The town
  house(-3.9, -.3, { wall: '#c98a5a', roof: '#7a3340', chimney: true }); house(-2.5, -.7, { w: 1.2, h: 1.15, wall: '#4d5f9a', roof: '#3d5a4a' }); house(-1, -.3, { wall: '#8a3f4a', roof: '#3a3a5a', h: 1 }); house(-3.2, -1.9, { wall: '#7a8a5a', roof: '#5a3a5a', h: 1.1 }); house(-1.6, -2, { w: .9, wall: '#b08a5a', roof: '#8a3a3a', h: 1.2, chimney: true }); house(-4.7, -1.7, { w: .85, wall: '#9a5a7a', roof: '#3a4a6a' }); on(-2.3, .15, () => { k.cyl(M.stone, .2, .22, .26, 0, .13, 0); k.box(M.dark, .5, .06, .34, 0, .6, 0, .02); for (const q of [-1, 1]) k.box(M.dark, .05, .6, .05, q * .18, 0, 0); });
  S.lamp(-2.3, 1.5, .5, 5, 5); place('square', 'The town', 'cove', [-2.7, -.9], [-2.3, .75], [4.6, 2.3, 2.5]); I.named('Town', -4.6, .55);
  // The shipyard
  const ship = shipModel(I, 5, SEA + .36, 4.1, .46, .25); for (let i = 0; i < 4; i++) k.box(M.oak, 1.7, .07, .3, 3.7, .2, 2.5 + i * .31, .02, 0, rnd(-.04, .04)); house(2.6, 2.9, { w: .85, h: .7, wall: '#6a5a4a', roof: '#4a6a7a', ry: -.1 }); S.lamp(4, 1.2, 2.9, 3, 4);
  place('shipyard', 'The shipyard', 'cove', [4.4, 3.5], [3.7, 1.9], [4.2, 2.6, 2]); I.named('Shipyard', 5.4, 2.1);
  // The lighthouse
  const red = std('#b8413a', { roughness: .8 }), white = std('#e6ddd0', { roughness: .8 }), LX = 8.1, LZ = -3, LY = height(LX, LZ); on(LX, LZ, () => { for (let i = 0; i < 5; i++) k.cyl(i % 2 ? white : red, .42 - i * .05, .47 - i * .05, .46, 0, .2 + i * .46, 0); k.cyl(M.dark, .36, .36, .07, 0, 2.3, 0); k.cyl(M.dark, .03, .03, .4, .2, 2.5, .1); k.cyl(M.dark, .03, .03, .4, -.2, 2.5, .1); k.add(red, new THREE.ConeGeometry(.36, .4, 14), 0, 2.9, 0); k.box(M.dark, .2, .36, .06, 0, 0, .48, .02); });
  const lampM = std('#3a3a4a', { emissive: '#ffd27a', emissiveIntensity: 0 }), bulb = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), lampM); bulb.position.set(LX, LY + 2.52, LZ); I.scene.add(bulb);
  const ray = new THREE.Mesh(new THREE.ConeGeometry(1, 9, 20, 1, true).translate(0, -4.5, 0).rotateZ(Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float d;void main(){d=position.x/9.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float d;void main(){float a=clamp(1.-d,0.,1.);gl_FragColor=vec4(vec3(1.,.82,.45)*a*a*.3,1.);}' })), beam = new THREE.Group(); beam.add(ray); beam.position.copy(bulb.position); I.scene.add(beam);
  place('lighthouse', 'The lighthouse', 'cove', [LX, LZ], [7.1, -2.3], [1.7, 3, 1.5]); I.named('Lighthouse', 8.7, -.55);
  // Other things to have an opinion about
  for (const r of [-.7, .7]) k.box(red, .85, .03, .17, .75, height(.75, 3.55) + .02, 3.55, .01, 0, r); thing('cross', 'Large red X', [.75, 3.55], [.4, 3], [1, .5, .9]);
  const goat = I.goat(1.35, -2.5, .5); thing('goat', 'Goat', [1.35, -2.45], [1.1, -1.7], [.9, 1, .9]);
  const his = S.prop(-9.3, SEA, -4.6, 0, .5, q => { q.box(M.near, 1.7, .4, .6, 0, 0, 0, .12); q.box(M.near, .5, .4, .55, -.7, .3, 0, .05); for (const [x, h] of [[-.45, 1.3], [.15, 1.7], [.65, 1.2]]) { q.cyl(M.near, .025, .035, h, x, .35 + h / 2, 0); for (let j = 0; j < 2; j++) q.box(M.velvet, .55 - j * .12, .4, .05, x, .6 + j * h * .36, .05, .03); } q.ball(std('#7fe08a', { emissive: '#4fe06a', emissiveIntensity: 1.6 }), .08, -1, .75, 0); }); thing('hisship', 'Black ship', [-9.3, -4.6], [-2.3, .75], [2.4, 2.2, 1.4]);
  I.palms([[-5.9, .1], [-6.4, 1], [-.3, -1.3], [2.2, 3.4, .9], [-.9, 3.4], [6.2, .5], [6.9, -1.1, .8], [4.3, -2], [-5.9, -1.3], [3.2, .8, .8], [1.9, 2.5, .8], [-4, 2.5, .9]]); I.trees(150, -6.5, 8, -5, 1); I.trees(30, -6, 6, 1, 3.2, .7); I.rocks([[8.9, -4.2, .5], [9.5, -3.4, .4], [7.2, -4.7, .5], [-7.7, -.2, .4], [-4.5, 4.3, .35], [7.1, 1.1, .4], [9.7, -2.2, .3], [2.5, 4.6, .3]]); I.rose.position.set(8.6, .02, 2.6);
  let lit = false; return I.done({ sounds: [{ name: 'waves' }], show(s) { ship.sail.visible = !!s.sailOn; lit = !!s.beacon; beam.visible = lit; lampM.emissiveIntensity = lit ? 2.2 : 0; }, update(t) { ship.rotation.z = Math.sin(t * .6) * .03; his.rotation.z = Math.sin(t * .5) * .04; beam.rotation.y = t * .5; goat.rotation.x = Math.max(0, Math.sin(t * .7) - .5) * .5; } });
}

/* ---------- Act Two: the Isle of Second Thoughts ---------- */
export function buildIsle() {
  // The paths past the crossroads come and go until somebody mends the signpost
  const sure = [[[-8, -.5], [-7.7, .7], [-6.9, 1.9], [-5.7, 2.6], [-4, 2.3], [-2.6, 1.8], [-1.5, 1.7]]], unsure = [[[-1.5, 1.7], [-2.2, .4], [-3, -.7], [-3.1, -1.7]], [[-1.5, 1.7], [.2, .9], [1.6, .2], [2.2, -.3]], [[2.2, -.3], [3.5, -.2], [4.5, -1], [5, -2]], [[-1.5, 1.7], [.6, 2.5], [2.9, 2.5], [4.7, 2], [6, 1.9]], [[.6, 2.5], [.7, 3.3]]], every = [...sure, ...unsure];
  const I = island(11, 'dusk', { ways: every, land: [[-6.2, 1, 2.4], [-7.6, -1.3, 1.8], [-3.3, -1.8, 3], [0, .6, 3.2], [2, -2, 3], [5.2, -2.4, 3], [6.4, 1.6, 2.5], [1, 2.9, 1.7]], hills: [[5.3, -4, 1.9, 3.6], [2.6, -2.2, 1.2, .8], [-3.6, -4, 2, .8]] }), { k, M, on, place, thing, height, rockM, S = I } = I, lost = at => s => s.signed ? null : at, cross = [-1.5, 1.7];
  // The beach, with her ship
  const ship = shipModel(I, -8.3, SEA + .36, 4.4, .46, .2); on(-5, 3.5, () => { for (let i = 0; i < 7; i++) k.add(rockM, new THREE.DodecahedronGeometry(.07), Math.cos(i * .9) * .2, .03, Math.sin(i * .9) * .2); k.ball(M.glass, .1, 0, .08, 0, 0, 0, 0, 1, 1.5, 1); }); on(-6.1, 3.5, () => { for (const [x, h] of [[-.2, .3], [0, .45], [.2, .32]]) k.cyl(std('#d8a86a'), .07, .1, h, x, h / 2, 0); }); S.lamp(-5, .9, 3.6, 3, 3);
  place('beach', 'The beach', 'isle', [-6.8, 3.9], [-5.7, 2.6], [4.4, 2.4, 1.9]); I.named('Beach', -3.7, 3.15);
  // The wreck
  k.at(-9.1, height(-9.1, -1.4) - .05, -1.4, .9, () => { k.box(M.dark, 2.2, .16, .18, 0, 0, 0, .05); for (let i = 0; i < 6; i++) for (const q of [-1, 1]) k.tube(M.oak, [[-.95 + i * .36, .05, 0], [-.95 + i * .36, .3, q * .4], [-.95 + i * .36, .55 + (i % 3) * .22, q * .46]], .045, 6); k.cyl(M.dark, .04, .05, 1.5, .2, .7, 0, 0, 0, .5); }, .15);
  place('wreck', 'The wreck', 'isle', [-9, -1.4], [-8, -.5], [2.3, 1.7, 2]); I.named('Wreck', -8.5, 1.05);
  // The crossroads
  on(-1.5, 1, () => { k.cyl(M.dark, .05, .06, 1.3, 0, .6, 0); for (const [y, s] of [[1.1, 1], [.85, -1]]) k.box(M.oak, .6, .17, .04, s * .18, y, .05, .02, 0, 0, s * .1); }); place('jungle', 'The crossroads', 'isle', [-1.5, .95], cross, [1.2, 1.5, .8]); I.named('Crossroads', -2.9, 1.0);
  // The ghosts' village
  const straw = std('#a8742e', { roughness: 1 }), mud = std('#8a5a3a', { roughness: 1 }); for (const [x, z, s] of [[-4.1, -2.1, 1], [-2.9, -2.9, 1.15], [-1.8, -2.2, .9], [-4.4, -3.3, .9]]) on(x, z, () => { k.cyl(mud, .4, .42, .6, 0, .25, 0); k.add(straw, new THREE.ConeGeometry(.68, .7, 12), 0, .85, 0); k.box(M.near, .2, .36, .06, 0, 0, .41, .03); }, 0, s); const spook = std('#cfd4ff', { emissive: '#8a90ff', emissiveIntensity: .5 }); on(-2.5, -1.75, () => { k.ball(spook, .13, 0, .55, 0); k.add(spook, new THREE.ConeGeometry(.19, .5, 10), 0, .28, 0); });
  place('village', 'The ghosts’ village', 'isle', [-3.1, -2.6], [-3.1, -1.7], [3.7, 1.8, 1.9], { near: lost(cross) }); const names = [I.named('Village', -4.9, -.9)];
  // The spring, in its cave
  const blue = std('#3a8ad0', { emissive: '#3aa0ff', emissiveIntensity: 1.1 }); on(2.5, -1.3, () => { for (const [x, y, z, s] of [[-.55, .35, 0, .55], [.55, .35, 0, .55], [0, .85, -.1, .6], [-.3, .2, -.5, .6], [.4, .3, -.5, .6]]) k.add(rockM, new THREE.DodecahedronGeometry(s, 0), x, y, z, rnd(3), rnd(3), 0); k.box(M.near, .5, .7, .1, 0, 0, .42, .05); k.add(blue, new THREE.CircleGeometry(.3, 18).rotateX(-Math.PI / 2), 0, .05, .68, 0, 0, 0, 1, 1, .6); }); S.lamp(2.5, 1.1, -.3, 1.6, 2.5, '#5ab0ff');
  place('spring', 'The spring', 'isle', [2.5, -1.3], [2.2, -.3], [2, 1.7, 1.8], { near: lost(cross) }); names.push(I.named('Spring', .55, -.6));
  // Mount Maybe
  const lava = std('#ff7a2a', { emissive: '#ff4a10', emissiveIntensity: 1 }), VY = height(5.3, -4); on(5.3, -4, () => { k.add(rockM, new THREE.CylinderGeometry(.62, .95, .6, 11, 1, true), 0, .1, 0); k.add(lava, new THREE.CircleGeometry(.58, 18).rotateX(-Math.PI / 2), 0, .24, 0); }); for (const a of [.1, .6, -.35]) { const q = []; for (let i = 0; i < 6; i++) { const r = .75 + i * .3, x = 5.3 + Math.sin(a + i * .04) * r, z = -4 + Math.cos(a + i * .04) * r; q.push([x, height(x, z) + .02, z]); } k.tube(lava, q, .07, 12); } const fire = S.lamp(5.3, VY + 1, -3.9, 6, 5, '#ff6a2a');
  const dot = T.softDot(), puffs = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#8a5a7a', transparent: true, opacity: .4, depthWrite: false })); I.scene.add(m); return m; });
  place('volcano', 'Mount Maybe', 'isle', [5.3, -3.9], [5, -2], [3.2, VY + .6, 2.6], { near: lost(cross) }); I.hotspots.at(-1).at[1] = VY / 2; I.hotspots.at(-1).glow = [3.5, 7.1, 1.1, VY + 1, -6, -2.3]; names.push(I.named('Mount Maybe', 6.9, -1.35));
  // The temple
  const old = std('#b3a690', { map: M.stone.map, roughness: .95, grain: .5 }), jade = std('#3aa06a', { emissive: '#3ae07a', emissiveIntensity: .7 }); on(7.1, 1.2, () => { for (let i = 0; i < 4; i++) k.box(old, 2 - i * .42, .34, 1.5 - i * .32, 0, i * .32, 0, .04); k.box(old, .75, .55, .55, 0, 1.28, 0, .04); k.box(old, .95, .12, .7, 0, 1.8, 0, .04); k.box(jade, .28, .4, .06, 0, 1.3, .28, .02); for (let i = 0; i < 6; i++) k.box(old, .44, .2, .2, 0, i * .2, 1 - i * .15, .03); });
  place('temple', 'The temple', 'isle', [7.1, 1.2], [6, 1.9], [2.2, 2.1, 1.8], { near: lost(cross) }); names.push(I.named('Temple', 7.6, 2.75));
  // And the rest
  const goat = I.goat(.95, 3.75, -.5); thing('goat', 'Goat', [.95, 3.75], [.7, 3.3], [.9, 1, .9], { near: lost(cross) });
  const pink = std('#b0529a', { roughness: .6 }), arms = [[8.6, 5, 1], [9.4, 4.6, .8], [7.8, 5.2, .6]].map(([x, z, s]) => S.prop(x, SEA, z, 0, 0, q => q.tube(pink, [[0, -.5, 0], [.05, .5 * s, 0], [-.15, 1 * s, 0], [.15, 1.4 * s, 0], [.35, 1.25 * s, 0]], .11 * s + .02, 16))); thing('tentacles', 'Something in the sea', [8.7, 4.9], [6, 1.9], [2.4, 1.5, 1.2], { near: lost(cross) });
  I.palms([[-7.2, 2.7], [-4.6, 1.3], [-6.6, 0], [-.3, 2.6, .9], [-5.6, -2.3], [.2, -2.6], [3.7, 1.2], [5.6, 3.2], [2.2, 3.4], [-.4, -.4], [8.3, .3], [4.6, .7, .8], [-1.2, -3.6], [-7, -2.4], [1.1, 1.8, .8]]); I.trees(330, -7.5, 8.5, -5.5, 2.8); I.trees(70, -3, 6, .2, 3.2, .8); I.rocks([[-9.9, .2, .4], [8.9, -1, .45], [-4.9, -5.1, .4], [3.9, 4.3, .35], [8.7, -3.3, .5], [-2.4, 4, .3]]); I.rose.position.set(9.3, .02, -5);
  const paint = { true: I.paintAll(every), false: I.paintAll(sure) }; let was; 
  return I.done({ music: 'isle', sounds: [{ name: 'waves' }, { name: 'jungle', volume: .6 }], show(s) {
    const open = !!s.signed; for (const n of names) n.visible = open; fire.userData.i = s.simmer ? 12 : 5; lava.emissiveIntensity = s.simmer ? 1.8 : .7; if (was === open) return; was = open;
    I.nav.open(open ? every : sure); I.geo.attributes.color.array.set(paint[open]); I.geo.attributes.color.needsUpdate = true;
  }, update(t) {
    ship.rotation.z = Math.sin(t * .6) * .03; goat.rotation.y = -.5 + Math.sign(Math.sin(t * .6)) * .4; arms.forEach((a, i) => { a.rotation.z = Math.sin(t * 1.1 + i * 2) * .16; a.position.y = SEA - .25 + Math.sin(t * .7 + i) * .25; });
    puffs.forEach((m, i) => { const v = (t * .09 + i / 5) % 1; m.position.set(5.3 + v * v * 2.4, VY + .5 + v * 2.2, -4); m.scale.setScalar(.7 + v * 1.9); m.material.opacity = .45 * (1 - v) * Math.min(1, v * 6); });
  } });
}
