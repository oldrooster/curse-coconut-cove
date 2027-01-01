import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GAME, effects } from './game.js';
import { options } from './options.js';
import { Hero, WALK } from './characters.js';
import { nut, voice } from './people.js';
import { Nav } from './nav.js';
import { loadArt, seeds } from './textures.js';
import { paint } from './stage.js';
import { Sound } from './audio.js';
import { UI, onTap } from './ui.js';
import { Menu } from './menu.js';
import { Glow, sortLayers, SOLID, CAST } from './glow.js';
import { createStory } from './story.js';

const $ = id => document.getElementById(id), canvas = $('view');
const { damp, clamp } = THREE.MathUtils;
const EXPOSURE = 1.15;

const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

await loadArt();
await new Promise(r => setTimeout(r, 30)); // let the title paint
paint(); const SEED = seeds.now;
// Rooms are built the first time they are needed: rooms.jetty builds the jetty, or returns it
const rooms = {}, built = new Map();
for (const [i, [id, r]] of Object.entries(GAME.rooms).entries()) Object.defineProperty(rooms, id, { enumerable: true, get() { if (!built.has(id)) { seeds.now = r.seed ?? SEED + i * 7919; built.set(id, prepare(r.build(), id)); } return built.get(id); } });
let reflections = null, ready = false;
function prepare(r, id) {
  r.id = id; r.nav ??= new Nav(r.bounds, r.obstacles); r.scene.environment = reflections; r.scene.environmentIntensity = .5 * (r.mood?.shine ?? 1);
  for (const e of Object.values(r.exits)) if (e.side) e.x = e.side < 0 ? r.bounds.x0 : r.bounds.x1; // off the end of the scene
  sortLayers(r.scene, SOLID); sortLayers(r.foreground, CAST); if (ready) fit(r); return r;
}
// Give back the memory a room's big textures and shadows use. They return by themselves when it is next drawn
function rest(r) {
  r.scene.traverse(o => { if (o.shadow?.map) { o.shadow.map.dispose(); o.shadow.map = null; } for (const m of [o.material].flat()) for (const t of [m?.map, m?.bumpMap, m?.emissiveMap]) if (t?.image?.width >= 1024) t.dispose(); });
}
let room = rooms[GAME.start.room], nav = room.nav;

// Dim warm/cool reflections for the metal
{
  const env = new THREE.Scene(), box = new THREE.BoxGeometry();
  const lamp = (c, i, x, y, z, s) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.scale.setScalar(s); env.add(m); };
  env.background = new THREE.Color('#0b0e14');
  lamp('#ff8a3c', 9, -6, 0, 3, 3); lamp('#7fa8ff', 7, 5, 5, -3, 3); lamp('#ffc890', 3, 2, 6, 6, 2);
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromScene(env, .05).texture;
  reflections = tex; room.scene.environment = tex;
}

const hero = new Hero(room.scene);
hero.pos.set(GAME.start.x, 0, GAME.start.z); hero.heading = GAME.start.heading;
const sound = new Sound(); sound.enter(room.sounds, room.music);
hero.onStep = () => {
  const { x, z } = hero.pos, carpet = room.carpets?.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  if (room.floor) sound.play(room.floor, { x, soft: carpet ? .8 : 0 });
};
// Tilly the coconut, for when that happens. And her moustache, for when that does
const husk = new THREE.Group(), tilly = nut({ scene: husk, M: paint(), folk: [] }, { id: 'tilly', x: 0, y: 0, z: 0, r: .2, hat: 'tricorn', hatColor: '#5b3a63', iris: '#4f9a55', hair: '#a63c16' }); husk.visible = false; let nutFor = 0, rolled = 0;
const tash = new THREE.Group(), tashM = new THREE.MeshStandardMaterial({ color: '#120c0e', roughness: .9 }); for (const s of [-1, 1]) for (const [x, y, r] of [[.022, -.052, .02], [.05, -.056, .016], [.074, -.045, .011], [.088, -.03, .007]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8).scale(1.3, 1, .8), tashM); m.position.set(s * x, y, .15 - x * .5); tash.add(m); } tash.position.set(0, .172, .012); tash.scale.setScalar(1.15); hero.head.add(tash);
const blob = room.shade(0, 0, .95, .8, .7);

// Soft stage light that keeps the hero readable
const key = new THREE.SpotLight('#ffd9b0', 15, 14, .28, 1, 1.4);

const camera = new THREE.PerspectiveCamera(30, 1, .1, 60); camera.layers.enableAll();
const glow = new Glow();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
const view = new RenderPass(room.scene, camera); composer.addPass(view);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .176, .7, .82); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, chill: { value: 0 }, asp: { value: 1 }, mask: { value: null }, glow: { value: 0 }, dark: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse,mask;uniform float t,chill,asp,glow,dark;varying vec2 u;
    void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));
    c+=vec3(-.012,.004,.022)*(1.-smoothstep(0.,.35,l));c=mix(c,vec3(l)*vec3(.82,1.04,1.05),chill*.32);
    c=mix(vec3(l),c,1.16);
    if(glow>0.){ // a soft halo and bright rim round what can be clicked; the objects themselves are left as they are
      float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); // scatters the samples so the halo has no steps
      vec3 k=texture2D(mask,u).rgb;float m=k.r,halo=0.,turns=0.,last=texture2D(mask,u+vec2(.866/asp,-.5)*.002).g;
      for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 d=vec2(cos(a)/asp,sin(a));
        float g=a+j*.5236;vec2 q=vec2(cos(g)/asp,sin(g))*.012;
        halo+=texture2D(mask,u+q*j).r*.42+texture2D(mask,u+q*(1.+j)).r*.34+texture2D(mask,u+q*(2.+j)).r*.24;
        float e=texture2D(mask,u+d*.002).g;turns+=smoothstep(.02,.06,abs(e-last));last=e;}
      float rim=min(turns*.5,1.)*(1.-.75*smoothstep(2.2,3.6,turns)); // fine detail, like banisters, gets a fainter rim
      c+=glow*(vec3(1.,.72,.28)*(1.-pow(clamp(1.-halo/12.,0.,1.),2.6))*(1.-m)*(1.-.92*k.b)*1.05+vec3(1.,.86,.52)*rim*(1.-.7*k.b)*.6);}vec2 p=(u-.5)*vec2(min(asp,1.6)/1.6,1.);c*=1.-smoothstep(.32,.86,length(p))*.55;c*=1.-dark;
    c+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.028;gl_FragColor=vec4(c,1.);}`,
});
grade.uniforms.mask.value = glow.target.texture; composer.addPass(grade);

let ratio = Math.min(devicePixelRatio, 2);
// Measured from the picture itself. On iPhones innerHeight can be stale after turning the phone, or leave out the toolbar
const frameBox = { x: 0, y: 0, w: 0, h: 0 };
function measure() { const r = renderer.domElement.getBoundingClientRect(); Object.assign(frameBox, { x: r.left, y: r.top, w: r.width, h: r.height }); }
function resize() {
  measure(); const { w, h } = frameBox; if (!w || !h) return;
  camera.aspect = w / h;
  // On narrow screens pull the view in so that the figure stays a good size
  camera.fov = camera.aspect < 1 ? 37 : 30; camera.updateProjectionMatrix();
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); glow.setSize(w * ratio, h * ratio);
  ready = true; for (const r of built.values()) fit(r);
  grade.uniforms.asp.value = camera.aspect;
}
function fit(r) { r.foreground.visible = camera.aspect > 1.2; r.px.value = frameBox.h * ratio / (2 * Math.tan(camera.fov * Math.PI / 360)); }
resize(); new ResizeObserver(resize).observe(renderer.domElement);
// Turning the phone, or its toolbar sliding away, can leave the page shifted. Put it back, now and once things have settled
const pin = () => { if (scrollX || scrollY) scrollTo(0, 0); }, settled = () => { pin(); setTimeout(pin, 350); setTimeout(pin, 1000); };
for (const n of ['resize', 'orientationchange', 'scroll', 'pageshow']) addEventListener(n, settled);
visualViewport?.addEventListener('resize', settled);

let queue = [], jolt = 0, dark = 0, darkFor = 0, chill = 0, chillFor = 0, later = [];
let path = [], target = null, wantHeading = GAME.start.heading, hover = null, sayTimer = 0, vel = 0, camX = null, t = 0;
const keys = new Set();

/* ---------- Click marker ---------- */
const marker = new THREE.Mesh(new THREE.RingGeometry(.13, .165, 40), new THREE.MeshBasicMaterial({ color: '#ffc27a', transparent: true, opacity: 0, depthWrite: false }));
marker.rotation.x = -Math.PI / 2; marker.position.y = .06;

/* ---------- Moving between rooms ---------- */
const cast = [hero.root, husk, blob, key, key.target, marker]; // these come with us
for (const o of cast) sortLayers(o, CAST);
room.scene.add(...cast);
let trip = null; // { t, out, dark, swap }: the screen goes dark at `dark`, swap() changes what's there, and it lights again
// to: somewhere other than where the exit usually leads
function leave(id, to = room.exits[id]) {
  const { x, z = -1, side, path: by, dark: d } = room.exits[id]; hush(); target = null; keys.clear(); ui.closeCoin(); ui.label(null); hover = null;
  trip = { t: 0, out: true, dark: (d ?? (side ? .45 : .8)) / options.pace, swap: () => arrive(to) };
  path = by ? by.map(([x, z]) => ({ x, z })) : side ? [{ x: x + side * 2, z }] : [{ x, z: -2.6 }, { x, z: -4.3 }];
}
function enter(to) {
  const old = room; room = rooms[to]; nav = room.nav; room.scene.add(...cast); view.scene = room.scene; if (old !== room) rest(old);
  sound.enter(room.sounds, room.music); camX = null; marker.userData.t = 0; later = []; dark = darkFor = chill = chillFor = 0;
  settle();
}
function settle() { // the light and state of the room we are now in
  const m = room.mood ?? {}; hero.glow = m.lantern ?? 1; hero.light.distance = 6.5 * (m.reach ?? 1); hero.light.castShadow = !!m.shadows; light = m.key ?? 1;
  sync(); room.restore?.(world()); hero.root.scale.setScalar(room.scale ?? 1); husk.scale.setScalar(room.scale ?? 1); blob.scale.setScalar(room.scale ?? 1); hero.pos.y = 0;
}
// arrive: the exit in the new room she comes out of, or a place { x, z, heading }
function arrive({ to, arrive: by }) {
  enter(to);
  if (typeof by === 'object') { hero.pos.set(by.x, 0, by.z); hero.heading = wantHeading = by.heading ?? 0; path = []; }
  else {
    const { x, z = -1, side, from, into } = room.exits[by]; hero.heading = wantHeading = side ? -side * Math.PI / 2 : 0;
    hero.pos.set(side ? x + side * 1.6 : x, 0, side ? z : -4); path = [side ? { x: x - side * 1.1, z } : { x, z: -1.5 }];
    if (from) { hero.pos.set(from[0], 0, from[1]); path = [{ x: into[0], z: into[1] }]; hero.heading = wantHeading = Math.atan2(into[0] - from[0], into[1] - from[1]); }
  }
  hero.look.set(hero.pos.x + Math.sin(wantHeading) * 5, 1.5, hero.pos.z + Math.cos(wantHeading) * 5);
  const words = story.arrive?.(to); trip.words = words; keep();
}
/* ---------- What the story's state looks like ---------- */
const world = () => story.state();
let light = 1;
function sync() { const s = world(); hero.lit = !!s.lit; tash.visible = !!s.tash; for (const h of room.hot) h.userData.gone = !!h.userData.when && !h.userData.when(s); }
function changed() { stock(); sync(); room.show?.(world()); keep(); }
function stock() { const want = story.items(); for (const i of [...ui.items]) if (!want.includes(i)) ui.lose(i); for (const i of want) if (!ui.items.includes(i)) ui.give(i, onScreen(i)); } // the satchel always follows from what has happened
function travel(dt) {
  trip.t += dt;
  if (trip.out && trip.t > trip.dark) $('fade').classList.add('on');
  if (trip.out && trip.t > trip.dark + .6) { trip.swap(); trip = { t: 0, out: false, words: trip.words }; }
  else if (!trip.out && trip.t > .1) { $('fade').classList.remove('on'); if (!path.length) { const { words } = trip; trip = null; if (words) say(words); } }
}

/* ---------- Pointing ---------- */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();

const ui = new UI({
  onVerb(t, verb) { // chosen on the coin
    if (t.hot) return walkTo(t.hot, () => { if (verb === 'use') hero.reach = 1; const r = story.act(t.hot.id, verb); changed(); return r; });
    if (verb === 'use') ui.hold(t.item); else say(story.item(t.item, verb));
  },
  onDrag(...points) { hover = under(points); ui.label(hover, points[1], 78); },
  onDrop(...points) { const h = under(points); if (h) useHeld(h); return !!h; },
  onLand() { sound.play('pickup'); },
  onItem(id) { // tapped in the inventory
    if (queue.length || asking) return;
    if (ui.held && ui.held !== id) { const r = story.combine(ui.held, id); ui.hold(null); changed(); say(r); } else ui.hold(ui.held ? null : id);
  },
});
// Where an item is picked up: its own spot in the room, or her hands if it was given to her
function onScreen(id) {
  const spot = room.hot.find(m => m.userData.id === id)?.userData.at, p = spot ? new THREE.Vector3(...spot) : hero.pos.clone().setY(1.15);
  p.project(camera); return { x: frameBox.x + (p.x + 1) / 2 * frameBox.w, y: frameBox.y + (1 - p.y) / 2 * frameBox.h };
}
const story = createStory(effects({
    rooms, sound, hero, room: () => room, options,
    title: (a, b) => ui.title(a, b), pop(s = 2.8) { if (!story.state().nut) { nutFor = s; sound.play('poof'); } }, // a coconut, briefly
    after(s, fn) { later.push([s, fn]); }, // seconds of game time from now, unless she leaves first
    jolt(n = 1) { if (!options.steady) jolt = n; },
    glance: (x, secs) => { glance = [x, secs]; }, blackout(s = 1.5) { darkFor = s; }, chill(s = 3) { chillFor = s; }, // flames and lamps turn cold, and the music sounds far away
    card: (n, alt, then) => ui.card(new URL(`../assets/${n}.jpg`, import.meta.url).href, alt, then),
    walk(...points) { path = points.map(([x, z]) => ({ x, z })); },
    go(to, place) { hush(); target = null; path = []; trip = { t: 0, out: true, dark: .1, swap: () => arrive({ to, arrive: place }) }; },
    end: finale, say,
}));
ui.restore(story.items()); settle();

/* ---------- Saving: everything needed to put the game back as it was ---------- */
const snapshot = () => ({
  room: room.id, x: clamp(hero.pos.x, room.bounds.x0, room.bounds.x1), z: room.view ? hero.pos.z : Math.max(hero.pos.z, -1.9), heading: wantHeading, // never mid-doorway
  ...story.state(),
});
function restore(s) {
  hush(); target = null; path = []; keys.clear(); hover = null; ui.closeCoin(); ui.showBag(false);
  trip = { t: 0, out: true, dark: 0, swap() {
    story.restore(s); ui.restore(story.items()); enter(s.room in GAME.rooms ? s.room : GAME.start.room); trip.words = story.arrive?.(room.id);
    hero.pos.set(s.x, 0, s.z); hero.heading = wantHeading = s.heading; hero.look.set(s.x + Math.sin(s.heading) * 5, 1.5, s.z + Math.cos(s.heading) * 5); path = []; hush();
  } };
}
const fresh = snapshot(), AUTO = `${GAME.id}.auto`;
function keep() { if (!story.over?.()) try { localStorage.setItem(AUTO, JSON.stringify(snapshot())); } catch { /* no autosave here */ } }
const menu = new Menu({ snapshot, restore, fresh, onHint() { if (!trip && !queue.length && !asking) say(story.hint()); }, onOption(o) {
  applyOptions(); if (o?.id === 'effects') sound.play('pickup'); if (o?.sample && !trip) say('This is how long, and how large, my thoughts will be.');
} });
function applyOptions() {
  renderer.toneMappingExposure = EXPOSURE * options.brightness;
  document.documentElement.style.setProperty('--text', options.text); sound.mix();
}
applyOptions();

function pick(e) {
  measure(); mouse.set((e.clientX - frameBox.x) / frameBox.w * 2 - 1, 1 - (e.clientY - frameBox.y) / frameBox.h * 2); ray.setFromCamera(mouse, camera);
  const hits = ray.intersectObjects(room.hot, false).map(h => h.object.userData).filter(h => !h.gone);
  return hits.find(h => h.small) ?? hits[0] ?? null; // small things win over the furniture they sit on
}
// A line; several, one after another (press to hurry them along); or { go: exit }. '@coconut …' is said in another voice.
// A function among the lines is run when its turn comes
function say(text) {
  if (!text) return;
  if (text.ask) return ask(text);
  if (text.go) return leave(text.go, text.to ? text : undefined);
  if (Array.isArray(text)) { queue = [...text, ...queue]; return next(); }
  const who = text.match(/^@(\w+) /); if (who) text = text.slice(who[0].length);
  voice.who = who?.[1] ?? 'tilly'; ui.line(text, who?.[1]); sayTimer = (2.2 + text.length * .055) * options.reading; hero.talk = who ? 0 : 1 + text.length * .03;
}
// A conversation. ask: [[what she says, the answer, true if that ends it], …], or a function returning that. In (brackets) it isn't said aloud
let asking = null;
function ask(a) {
  const list = (typeof a.ask === 'function' ? a.ask() : a.ask).filter(Boolean); asking = a; ui.line(null); sayTimer = 0; hero.talk = 0; voice.who = '';
  ui.choices(list.map(l => l[0]), i => {
    const [label, reply, over] = list[i]; asking = null; ui.choices(null);
    queue = [...(label[0] === '(' ? [] : [label]), () => typeof reply === 'function' ? reply() : reply, ...(over || a.once ? [] : [a]), ...queue]; next();
  });
}
function next() { const l = queue.shift(); if (typeof l === 'function') { const more = l(); changed(); if (more && (typeof more === 'string' || Array.isArray(more) || more.ask || more.go)) queue.unshift(...[more].flat()); if (trip) queue = []; else if (queue.length) next(); else hush(); } else if (l) say(l); else hush(); }
function hush() { queue = []; asking = null; ui.choices(null); ui.line(null); voice.who = ''; sayTimer = 0; hero.talk = 0; }
function walkTo(h, then) {
  if (queue.length) return next();
  hush(); const [x, z] = h.near?.(world()) ?? h.stand; target = { h, then }; path = nav.path(hero.pos, { x, z }); if (path.length) mark(path.at(-1));
}
function useHeld(h) {
  const item = ui.held; ui.hold(null); ui.label(null); walkTo(h, () => { hero.reach = 1; const r = story.useOn(item, h.id); changed(); return r; });
}
function under(points) { return trip || !points[0] ? null : points.reduce((h, p) => h ?? pick(p), null); }
function walkFloor() {
  hush(); target = null;
  if (!ray.ray.intersectPlane(plane, hit)) hit.set(hero.pos.x, 0, 0);
  if (!room.view && (ray.ray.direction.y > -.02 || hit.z < -2.4)) { ray.ray.at((-2 - ray.ray.origin.z) / ray.ray.direction.z, hit); hit.z = -2; } // up the wall: go to the floor beneath
  if (camera.aspect < 1 && Math.abs(mouse.x) > .62) hit.x += Math.sign(mouse.x) * 2.6; // a phone shows little of the room, so a tap near the edge means keep going
  path = nav.path(hero.pos, hit); if (path.length) mark(path.at(-1));
}

canvas.addEventListener('pointermove', e => {
  hover = e.pointerType === 'touch' || ui.target || trip ? null : pick(e); canvas.classList.toggle('hot', !!hover); ui.label(hover, e);
});
canvas.addEventListener('pointerleave', () => { hover = null; ui.label(null); });
canvas.addEventListener('pointerdown', e => {
  if (ui.swallow === e.timeStamp || menu.swallow === e.timeStamp || trip || ending) return; // that click only closed the coin or menu, or we're mid-doorway
  if (asking) return; if (queue.length) return next();
  const h = pick(e);
  if (e.button === 2 && ui.held) return ui.hold(null);
  if (!h) { if (e.button === 0) walkFloor(); return; }
  ui.press(e, () => {
    const item = ui.held; if (!item) return walkTo(h, () => story.act(h.id, 'tap'));
    useHeld(h);
  }, () => ui.openCoin({ hot: h }, e.clientX, e.clientY));
});
function mark(p) { marker.position.x = p.x; marker.position.z = p.z; marker.userData.t = 1; }

addEventListener('keydown', e => {
  if (e.target.matches?.('input') && e.code !== 'Escape') return; // moving a slider, not the hero
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && !/^(Arrow|Key[WASD])/.test(e.code)) return;
  if (e.code === 'Escape') { if (menu.open) menu.show(false); else if (ui.target) ui.closeCoin(); else if (ui.held) ui.hold(null); else ui.showBag(false); }
  if (ending) return;
  if (asking) { const n = e.code.match(/^Digit([1-9])$/)?.[1]; if (n) document.querySelectorAll('#ask button')[n - 1]?.click(); return; }
  if (queue.length && /^(Space|Enter)$/.test(e.code) && !e.target.closest?.('button')) return next();
  if (e.code === 'KeyI') $('bag').click();
  if (e.code === 'KeyH') ui.highlight(true);
  if (!/^(Arrow|Key[WASD]$)/.test(e.code) || trip) return;
  e.preventDefault(); keys.add(e.code); path = []; target = null;
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyH') ui.highlight(false); });
addEventListener('blur', () => { keys.clear(); ui.highlight(false); });
const held = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0;

/* ---------- Loop ---------- */
let glance = null; // somewhere else the camera slides to for a moment: [x, seconds]
export function step(dt) {
  t += dt; if (trip) travel(dt);
  const kx = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA'), kz = held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW');
  const size = room.scale ?? 1, walk = WALK * options.pace * (room.view ? 1.5 : 1), ox = hero.pos.x, oz = hero.pos.z; let moving = false;
  if (kx || kz) {
    moving = true; vel = damp(vel, walk, 9, dt); const n = vel * dt / Math.hypot(kx, kz);
    if (room.view) { // on a map, the keys follow the path as best they can
      const a = Math.atan2(kx, kz), b = [0, .4, -.4, .8, -.8, 1.15, -1.15].map(d => a + d).find(b => nav.free(ox + Math.sin(b) * (n + .12), oz + Math.cos(b) * (n + .12))), s = vel * dt;
      if (b !== undefined) { hero.pos.x += Math.sin(b) * s; hero.pos.z += Math.cos(b) * s; }
    } else {
    if (nav.free(ox + kx * n, oz)) hero.pos.x += kx * n;
    if (nav.free(hero.pos.x, oz + kz * n)) hero.pos.z += kz * n;
    }
    // Furniture in the way: step towards the front of the room to get round it
    if (!room.view && kx && !kz && hero.pos.x === ox && ox > room.bounds.x0 + .4 && ox < room.bounds.x1 - .4 && nav.free(ox, oz + n)) { hero.pos.z += n; wantHeading = kx * .5; }
    else wantHeading = Math.atan2(kx, kz);
  } else if (path.length) {
    const p = path[0], dx = p.x - ox, dz = p.z - oz, d = Math.hypot(dx, dz), last = path.length === 1;
    moving = true; vel = damp(vel, last ? Math.min(walk, .45 + d * 3.2) : walk, 9 * Math.max(1, options.pace), dt);
    if (d <= vel * dt + .004) { hero.pos.x = p.x; hero.pos.z = p.z; path.shift(); }
    else { hero.pos.x += dx / d * vel * dt; hero.pos.z += dz / d * vel * dt; wantHeading = Math.atan2(dx, dz); }
  } else {
    if (target) { const { h, then } = target; target = null; wantHeading = h.face; hero.look.set(...h.at); say(then()); }
  }
  const speed = dt ? Math.hypot(hero.pos.x - ox, hero.pos.z - oz) / dt : 0; if (!moving) vel = 0;

  if (sayTimer > 0 && (sayTimer -= dt) <= 0) { if (queue.length) next(); else hush(); }
  for (const l of [...later]) if ((l[0] -= dt) <= 0) { later = later.filter(x => x !== l); l[1](); }
  if (hover && !moving && !sayTimer) hero.look.set(...hover.at);
  else if (moving) hero.look.set(hero.pos.x + Math.sin(wantHeading) * 5, 1.5, hero.pos.z + Math.cos(wantHeading) * 5);
  hero.pos.y = room.height?.(hero.pos.x, hero.pos.z) ?? 0; hero.update(t, dt, speed / size, wantHeading);
  nutFor = Math.max(0, nutFor - dt); const shell = nutFor > 0 || !!story.state().nut; if (shell !== husk.visible) { husk.visible = shell; if (!shell) sound.play('bonk'); } hero.root.visible = !shell;
  if (shell) { rolled += speed * dt * 4.2; husk.position.copy(hero.pos); husk.rotation.y = wantHeading; tilly.lift = damp(tilly.lift, moving ? Math.abs(Math.sin(rolled)) * .2 : 0, 18, dt); tilly.update(t, dt, { x: 0, z: 1 }); }
  chillFor = Math.max(0, chillFor - dt); chill = damp(chill, chillFor > 0 ? 1 : 0, chillFor > 0 ? 5 : 1.8, dt); if (chill < .005) chill = 0;
  room.update(t, dt, hero.pos, chill, camera); sound.update(t, dt, camX ?? 0, hero.pos.x, chill);

  blob.position.x = hero.pos.x; blob.position.z = hero.pos.z; blob.position.y = hero.pos.y + .045;
  key.position.set(hero.pos.x - 2.6, 4.6, hero.pos.z + 5.4); key.target.position.set(hero.pos.x, 1.05, hero.pos.z);
  darkFor = Math.max(0, darkFor - dt); dark = damp(dark, darkFor > 0 ? 1 : 0, darkFor > 0 ? 40 : 3, dt); grade.uniforms.dark.value = dark; key.intensity = 15 * light;
  const m = marker.userData.t = Math.max(0, (marker.userData.t || 0) - dt * 1.3); marker.material.opacity = m * .8; marker.scale.setScalar((1.35 - m * .5) * size); marker.position.y = .06 + (room.height?.(marker.position.x, marker.position.z) ?? 0);

  /* Near-fixed camera: a slow slide along the room, never past its ends */
  const half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect * (room.view ? Math.hypot(room.view.y, room.view.z) : 11), lim = Math.max(0, room.limit - half);
  if (glance && (glance[1] -= dt) <= 0) glance = null;
  const want = clamp(glance ? glance[0] : hero.pos.x * (room.view ? 1.35 : .92), -lim, lim); camX = camX === null ? want : damp(camX, want, 1.8 * Math.max(1, options.pace), dt);
  const still = options.steady, drift = still ? 0 : Math.sin(t * .23) * .05;
  const high = room.view; camera.position.set(camX * (high ? 1 : .93) + drift, (high?.y ?? 2.55) + (still ? 0 : Math.sin(t * .31) * .025), high?.z ?? 11.2);
  jolt = damp(jolt, 0, 5, dt); if (jolt > .01) { camera.position.x += Math.sin(t * 61) * jolt * .07; camera.position.y += Math.sin(t * 47) * jolt * .05; }
  camera.lookAt(camX, high ? 0 : 2.02, high?.look ?? 0);
  camera.updateMatrixWorld();
  glow.update(ui.lit, dt); grade.uniforms.glow.value = glow.amount;
  grade.uniforms.t.value = t; grade.uniforms.chill.value = chill * .7;
}

function draw() { glow.render(renderer, room, camera); composer.render(); }

let prev = 0, slow = 0, frames = 0;
function frame(now) {
  const raw = (now - prev) / 1000; prev = now;
  step(Math.min(raw, .05)); draw();
  // Drop resolution on machines that cannot keep up
  if (++frames > 30 && raw < .5) { slow = damp(slow, raw > .026 ? 1 : 0, 1, raw); if (slow > .85 && ratio > .75) { ratio = Math.max(.75, ratio * .8); slow = 0; frames = 0; resize(); } }
}
/* ---------- The end, and the beginning ---------- */
let ending = false;
function finale(title, text) {
  ending = true; hush(); ui.showBag(false); $('fade').classList.add('on'); try { localStorage.removeItem(AUTO); } catch { /* never mind */ }
  setTimeout(() => { const e = $('end'); e.hidden = false; e.children[0].textContent = title; e.children[1].textContent = text; e.children[2].focus({ preventScroll: true }); }, options.steady ? 100 : 1400);
}
onTap($('end').children[2], () => { $('end').hidden = true; ending = false; restore(fresh); });

if (location.hash === '#debug') window.game = { get queue() { return queue; }, get asking() { return asking; }, changed, get ending() { return ending; }, world, built, hero, step, draw, composer, camera, rooms, say, get room() { return room; }, get nav() { return nav; }, get trip() { return trip; }, renderer, ui, menu, sound, snapshot, enter, story, options, applyOptions, hush };
else renderer.setAnimationLoop(frame);
step(0); draw();
const open = () => { $('veil').classList.add('off'); };
if (window.game) open();
else {
  let last = null; try { last = JSON.parse(localStorage.getItem(AUTO)); } catch { /* start afresh */ }
  $('veil').classList.add('ready'); $('status').hidden = true; $('begin').hidden = false; $('carryOn').hidden = !last;
  onTap($('carryOn'), () => { open(); restore(last); });
  onTap($('start'), () => { open(); const w = story.arrive?.(room.id); if (w) say(w); });
}
