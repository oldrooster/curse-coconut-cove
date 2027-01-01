// What every room is built from: shell, materials, doorways, candles, dust and the hooks main.js uses.
import * as THREE from 'three';
import * as T from './textures.js';
import { Kit, V } from './build.js';

const { rnd } = T;
export const BACK = -3, TOP = 5.6; // the back wall's z, and the ceiling height

// Bump-mapped surfaces seen edge-on can produce a single absurdly bright (or invalid) pixel, which bloom
// then smears over the whole screen. Swap those for the plain surface colour, in every lit material.
THREE.ShaderChunk.opaque_fragment = `if (!(outgoingLight.r + outgoingLight.g + outgoingLight.b < 90.)) outgoingLight = diffuseColor.rgb * .05;
${THREE.ShaderChunk.opaque_fragment}`;

// Paints the shared materials, so that every room can start from a known seed
export const paint = () => shared ??= materials();

export const std = (color, o = {}) => {
  const { grain, noCast, ...p } = o;
  const m = new THREE.MeshStandardMaterial({ color, roughness: .8, ...p });
  Object.assign(m.userData, { grain, noCast });
  return m;
};

export function archPath(P, w, y0, spring, apex) {
  const p = new P();
  p.moveTo(-w, y0); p.lineTo(w, y0); p.lineTo(w, spring);
  p.quadraticCurveTo(w * .95, spring + (apex - spring) * .62, 0, apex);
  p.quadraticCurveTo(-w * .95, spring + (apex - spring) * .62, -w, spring);
  p.closePath();
  return p;
}

let shared; // materials are painted once and used by every room
function materials() {
  const wood = T.wood(), stoneT = T.stone(), woodBump = { bumpMap: wood, bumpScale: 1.2 };
  return {
    oak: std('#6b4229', { map: wood, ...woodBump, roughness: .52, grain: .45 }),
    dark: std('#3b2419', { map: wood, ...woodBump, roughness: .48, grain: .5 }),
    stone: std('#8f8a86', { map: stoneT, bumpMap: stoneT, bumpScale: 2, roughness: .9, grain: .6 }),
    brick: std('#8a7a72', { map: T.brick(), roughness: 1, grain: .9 }),
    gold: std('#b98a3e', { metalness: .85, roughness: .38 }),
    brass: std('#a8803c', { metalness: .9, roughness: .3 }),
    iron: std('#2a2a30', { metalness: .7, roughness: .5 }),
    steel: std('#a3adba', { metalness: .8, roughness: .36 }),
    velvet: std('#4a2140', { roughness: .95, side: THREE.DoubleSide }),
    chair: std('#5c6034', { roughness: .85 }),
    sheet: std('#a9a99f', { roughness: 1, side: THREE.DoubleSide }),
    wax: std('#e6d5ad', { roughness: .6, emissive: '#c46a22', emissiveIntensity: .35 }),
    bone: std('#c9b992', { roughness: .7 }),
    book: std('#5b2a25', { roughness: .8 }),
    paper: std('#cdbd96', { roughness: 1 }),
    china: std('#d8d5ca', { roughness: .25 }),
    ember: std('#1a0d08', { roughness: 1, emissive: '#ff4a10', emissiveIntensity: .7 }),
    near: std('#0b0a0d', { roughness: .9, noCast: true }),
    fore: std('#0b0a0d', { roughness: .9, noCast: true }),
    plaster: std('#4c4a45', { roughness: 1 }),
    rope: std('#b8995f', { roughness: 1 }),
    trunk: std('#8a7060', { map: wood, ...woodBump, roughness: .95, grain: .7 }),
    husk: std('#ffffff', { map: T.husk(), roughness: .95 }),
    glass: std('#ffb254', { roughness: .3, emissive: '#ff9a30', emissiveIntensity: 1.1 }),
  };
}

export const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return n(p)*.55+n(p*2.1)*.28+n(p*4.3)*.17;}`;
export const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

export function createStage(HW) {
  const scene = new THREE.Scene(), k = new Kit(), M = shared ??= materials();
  scene.background = new THREE.Color('#05070c'); scene.fog = new THREE.FogExp2('#0a121e', .018);
  const time = { value: 0 }, chill = { value: 0 }, px = { value: 1000 };
  const flames = []; // [x, y, z, size]
  const obstacles = [], hotspots = [], folk = []; // folk: the people in the room, who move by themselves
  const block = (x0, x1, z0, z1) => obstacles.push([x0, x1, z0, z1]);
  const wp = V();
  const flame = (x, y, z, s = 1) => { wp.set(x, y, z).applyMatrix4(k.m); flames.push([wp.x, wp.y, wp.z, s]); };
  const candle = (x, y, z, h = .2, r = .026) => {
    k.lathe(M.wax, [[0, h], [r * .7, h], [r, h - .012], [r * .93, h * .6], [r * 1.12, h * .25], [r * 1.05, 0]], x, y, z, 10);
    k.lathe(M.brass, [[0, 0], [r * 2.2, .004], [r * 2.5, .02], [r * 2.2, .012]], x, y - .006, z, 12);
    flame(x, y + h + .035, z, .85 + rnd(.3));
  };

  /* ---------- Walls and ceiling. holes: outlines cut through the back wall ---------- */
  const shell = ({ holes, paper, sidePaper, ceiling = [-12, 12] }) => {
    const shape = new THREE.Shape([[-17, -.2], [17, -.2], [17, 11], [-17, 11]].map(p => new THREE.Vector2(...p)));
    for (const [x, path] of holes) shape.holes.push(new THREE.Path(path.getPoints(10).map(p => p.add(new THREE.Vector2(x, 0)))));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: .5, bevelEnabled: false }), uv = geo.attributes.uv, p = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + HW) / (HW * 2), p.getY(i) / TOP);
    const wall = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: paper, roughness: .88 }));
    wall.position.z = BACK - .5; wall.castShadow = wall.receiveShadow = true; scene.add(wall);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(8, TOP), new THREE.MeshStandardMaterial({ map: sidePaper, roughness: .88 }));
      w.position.set(s * HW, TOP / 2, 1); w.rotation.y = -s * Math.PI / 2; w.receiveShadow = true; scene.add(w);
      k.box(M.oak, .1, 1.05, 8, s * (HW - .05), 0, 1);
      k.box(M.dark, .18, .09, 8, s * (HW - .07), 1.05, 1);
      k.box(M.dark, .16, .2, 8, s * (HW - .08), 0, 1);
      k.box(M.dark, .3, .3, 8, s * (HW - .13), TOP - .3, 1, .06);
      for (let z = -2.4; z < 4; z += 1.1) k.box(M.dark, .05, .62, .8, s * (HW - .11), .3, z, .025);
    }
    // Ceiling, cornice, picture rail and beams
    const [a, b] = ceiling, l = Math.max(a, -HW), r = Math.min(b, HW);
    k.box(M.plaster, b - a, .3, 9, (a + b) / 2, TOP, 1.2);
    k.box(M.dark, r - l, .32, .3, (l + r) / 2, TOP - .32, BACK + .15, .07);
    k.box(M.oak, r - l, .1, .16, (l + r) / 2, TOP - .5, BACK + .08, .03);
    for (let x = -9; x <= 9; x += 3) if (x < b) k.box(M.dark, .34, .34, 8, x, TOP - .34, 1.2, .05);
  };
  const ground = mat => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(23, 10), mat); f.rotation.x = -Math.PI / 2; f.position.z = 1.9; f.receiveShadow = true; scene.add(f);
  };
  const wainscot = runs => {
    for (const [a, b] of runs) {
      const w = b - a, c = (a + b) / 2, n = Math.max(1, Math.round(w / .92)), pw = w / n;
      k.box(M.oak, w, 1.04, .08, c, 0, BACK + .04);
      k.box(M.dark, w, .2, .16, c, 0, BACK + .08);
      k.box(M.dark, w, .08, .2, c, 1.03, BACK + .1);
      for (let i = 0; i < n; i++) {
        const x = a + pw * (i + .5);
        k.box(M.dark, pw - .2, .66, .06, x, .29, BACK + .08, .028);
        k.box(M.oak, pw - .34, .52, .06, x, .36, BACK + .1, .028);
      }
    }
  };

  /* ---------- An arched doorway you can walk through. glow: what shows beyond it ---------- */
  const doorHole = () => archPath(THREE.Path, .78, 0, 2.43, 3.3);
  const doorway = (x, { glow, casts = true, open = 0 }) => {
    const beyond = casts ? M.plaster : std('#4c3a2c', { roughness: 1, noCast: true });
    k.at(x, 0, BACK, 0, () => {
      const f = archPath(THREE.Shape, .98, 0, 2.5, 3.55); f.holes.push(archPath(THREE.Path, .76, .02, 2.42, 3.28));
      k.add(M.stone, new THREE.ExtrudeGeometry(f, { depth: .22, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }));
      const r = archPath(THREE.Shape, .9, 0, 2.48, 3.45); r.holes.push(archPath(THREE.Path, .76, .02, 2.42, 3.28));
      k.add(M.stone, new THREE.ExtrudeGeometry(r, { depth: .56, bevelEnabled: false }), 0, 0, -.55);
      k.box(M.stone, 2.1, .06, .5, 0, 0, .25, .02); k.box(M.stone, 1.6, .05, .8, 0, 0, -.3, .01);
      for (const s of [-1, 1]) k.box(beyond, .1, 3.8, 2.2, s * 1.2, 0, -1.6); k.box(beyond, 2.6, .1, 2.3, 0, 3.7, -1.6); k.box(beyond, 2.6, 3.8, .1, 0, 0, -2.75);
      k.box(beyond, 2.4, .04, 2.3, 0, 0, -1.7, .01);
    });
    const view = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.7), new THREE.MeshBasicMaterial({ map: glow })); view.position.set(x, 1.85, BACK - 2.68); scene.add(view);
    const leaf = new THREE.Group(), p = new Kit(); // hinged on the left, swinging away from us
    p.at(.77, 0, 0, 0, () => {
      p.add(M.dark, new THREE.ExtrudeGeometry(archPath(THREE.Shape, .755, .05, 2.42, 3.27), { depth: .06, bevelEnabled: false }));
      for (let i = -2; i <= 2; i++) p.box(M.oak, .285, [3.02, 2.76, 2.36][Math.abs(i)] + .1, .05, i * .296, .02, .08, .015);
      for (const y of [.55, 2.05]) {
        p.box(M.iron, 1.2, .09, .025, -.12, y, .115, .01);
        p.add(M.iron, new THREE.TorusGeometry(.085, .02, 6, 14), .52, y + .045, .12);
        for (const x of [-.6, -.3, 0, .3]) p.ball(M.iron, .024, x, y + .045, .13);
      }
      p.add(M.brass, new THREE.TorusGeometry(.085, .017, 8, 20), .52, 1.2, .15, .15, 0, 0); p.ball(M.brass, .036, .52, 1.29, .14);
    });
    p.flush(leaf); leaf.position.set(x - .77, 0, BACK - .3); scene.add(leaf);
    const d = { want: open, now: open, tick(dt) { d.now = THREE.MathUtils.damp(d.now, d.want, 1.6, dt); leaf.rotation.y = d.now * 1.5; } };
    doors.push(d); return d;
  };
  const doors = [];

  // A gilt frame round a painting, centred on the current transform
  const frame = (mat, pw, ph) => {
    k.add(mat, new THREE.PlaneGeometry(pw, ph), 0, 0, .03);
    for (const s of [-1, 1]) {
      k.box(M.gold, .13, ph + .24, .1, s * (pw / 2 + .05), -(ph + .24) / 2, .04, .045); k.box(M.gold, pw + .24, .13, .1, 0, s * (ph / 2 + .05) - .065, .04, .045);
      k.box(M.gold, .05, ph + .34, .06, s * (pw / 2 + .13), -(ph + .34) / 2, .03, .025); k.box(M.gold, pw + .34, .05, .06, 0, s * (ph / 2 + .13) - .025, .03, .025);
      for (const t of [-1, 1]) { k.ball(M.gold, .1, s * (pw / 2 + .08), t * (ph / 2 + .08), .06, 0, 0, 0, 1, 1, .5); k.ball(M.gold, .055, s * (pw / 2 + .08), t * (ph / 2 + .08), .12); }
    }
    k.ball(M.gold, .13, 0, ph / 2 + .15, .06, 0, 0, 0, 1.5, .9, .5); k.ball(M.gold, .06, 0, ph / 2 + .22, .1);
  };
  const smallPicture = (x, y, i, tilt) => k.at(x, y, BACK + .03, 0, () => {
    k.add(new THREE.MeshStandardMaterial({ map: T.landscape(i), roughness: .5 }), new THREE.PlaneGeometry(.5, .4), 0, 0, .03);
    for (const s of [-1, 1]) { k.box(M.gold, .07, .54, .06, s * .28, -.27, .02, .025); k.box(M.gold, .62, .07, .06, 0, s * .23 - .035, .02, .025); }
  }, .04, tilt);
  const sconce = (x, y = 2.7, z = BACK) => k.at(x, y, z, 0, () => {
    k.ball(M.brass, .1, 0, 0, .02, 0, 0, 0, .8, 1.5, .35);
    for (const q of [-1, 1]) { k.tube(M.brass, [[0, -.05, .03], [q * .07, -.12, .14], [q * .15, -.03, .17], [q * .15, .04, .17]], .013); candle(q * .15, .05, .17, .17); }
  });

  // A piece that can move or vanish on its own
  const prop = (x, y, z, rx, ry, build) => {
    const g = new THREE.Group(), pk = new Kit(); build(pk); pk.flush(g);
    g.position.set(x, y, z); g.rotation.set(rx, ry, 0, 'YXZ'); scene.add(g); return g;
  };
  const dot = T.softDot();
  const shade = (x, z, w, d, a = .75) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: '#000', alphaMap: dot, map: dot, transparent: true, opacity: a, depthWrite: false }));
    m.material.alphaMap = null; m.rotation.x = -Math.PI / 2; m.position.set(x, .045, z); m.renderOrder = 1; scene.add(m);
    return m;
  };
  const cobwebs = list => {
    const web = T.cobweb(), webM = new THREE.MeshBasicMaterial({ map: web, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, color: '#8fa0b0' });
    for (const [x, y, z, s, fx, ry] of list) {
      const g = new THREE.PlaneGeometry(1, 1).translate(.5, -.5, 0), m = new THREE.Mesh(g, webM);
      m.position.set(x, y, z); m.scale.set(s * fx, s, 1); m.rotation.y = ry; scene.add(m);
    }
  };
  const lamps = [];
  const lamp = (x, y, z, i, dist, c = '#ff9a4a') => { const l = new THREE.PointLight(c, i, dist, 1.8); l.position.set(x, y, z); l.userData.i = i; scene.add(l); lamps.push(l); return l; };

  /* ---------- Called last, once everything is placed. lit: GLSL that brightens dust in a beam ---------- */
  const finish = ({ bounds, exits, lit = 'float lit=0.;', snow = 0, foreground = new THREE.Group(), update = () => {}, ...extra }) => {
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(flames.flatMap(f => f.slice(0, 3)), 3));
    pg.setAttribute('s', new THREE.Float32BufferAttribute(flames.map(f => f[3]), 1));
    scene.add(new THREE.Points(pg, new THREE.ShaderMaterial({
      ...additive, uniforms: { t: time, px, chill },
      vertexShader: 'attribute float s;varying float k;uniform float t,px;void main(){k=position.x*7.+position.z*13.;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=.46*s*px/-p.z;}',
      fragmentShader: `varying float k;uniform float t,chill;${NOISE}
        void main(){vec2 p=(gl_PointCoord-.5)*2.;p.y=-p.y;float fl=n(vec2(t*5.+k,k));p.x+=(n(vec2(t*2.4,k))-.5)*.1*(p.y+.2);
        float y=(p.y+.16)/(.42+.12*fl);float w=.105*sqrt(clamp(y*3.,0.,1.))*(1.-y);
        float b=smoothstep(w,w*.35,abs(p.x))*step(0.,y)*step(y,1.);float halo=exp(-dot(p,p)*7.)*(.2+.07*fl);
        vec3 c=mix(vec3(1.,.5,.13),vec3(1.,.87,.55),b);gl_FragColor=vec4(mix(c,c.bgr,chill*.85)*(b*1.7+halo),1.);}`,
    })));

    const N = snow ? 1500 : 900, dp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) dp.set([rnd(-HW - (snow && 4), HW + (snow && 4)), rnd(0, snow ? 8 : 5), rnd(snow ? -9 : -2.8, snow ? 7 : 5)], i * 3);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
      ...additive, uniforms: { t: time, px },
      vertexShader: `uniform float t,px;varying float b;void main(){vec3 q=position;float k=q.x*31.+q.y*17.;
        q+=vec3(sin(t*.13+k)*.4,sin(t*.17+k*1.3)*.3,cos(t*.11+k)*.4);
        ${snow ? `q.y=mod(q.y-t*(.5+.3*fract(k))*${snow.toFixed(2)},8.);q.x+=sin(t*.6+k)*.3;` : ''}
        ${lit}
        b=${snow ? '.55+.45*fract(k*3.7)' : '(.1+lit*.75)*(.6+.4*sin(t*.7+k*3.))'};vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=max(1.5,${snow ? '.055' : '.028'}*px/-p.z);}`,
      fragmentShader: 'varying float b;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.72,.82,1.)*b*smoothstep(1.,.1,d)*.6,1.);}',
    }));
    dust.frustumCulled = false; scene.add(dust);

    // Invisible boxes that catch the pointer
    const hot = hotspots.map(h => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...h.size)); m.position.set(...h.at); m.userData = h; m.updateMatrixWorld();
      return m;
    });
    const icy = new THREE.Color('#7fe0b0'), base = lamps.map(l => l.color.clone());
    return {
      scene, hot, obstacles, folk, px, shade, bounds, exits, foreground, limit: HW + .4, ...extra,
      update(t, dt, hero, cold, camera) {
        time.value = t; chill.value = cold;
        for (const d of doors) d.tick(dt);
        update(t, dt, hero, cold, camera); for (const f of folk) f.update(t, dt, hero);
        lamps.forEach((l, i) => {
          const f = l.userData.fire ? .86 + .1 * Math.sin(t * 11) * Math.sin(t * 6.7) + .06 * Math.sin(t * 23) : .93 + .07 * Math.sin(t * 9 + i * 4) * Math.sin(t * 5.3 + i);
          l.intensity = l.userData.i * f * (1 - cold * .45); l.color.copy(base[i]).lerp(icy, cold * .75);
        });
      },
    };
  };
  return { HW, scene, k, M, time, chill, obstacles, hotspots, folk, lamps, block, flame, candle, shell, ground, wainscot, doorHole, doorway, frame, smallPicture, sconce, prop, shade, cobwebs, lamp, finish };
}
