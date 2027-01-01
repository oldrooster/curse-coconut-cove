// Two more kinds of place to build in, beside the boarded rooms of stage.js: bare masonry, and the waterfront.
import * as THREE from 'three';
import * as T from './textures.js';
import { createStage, std, NOISE, BACK, TOP } from './stage.js';

const { rnd } = T;

// Stone or brick walls, a flagged floor and heavy ribs. For caves and dungeons
export function createVault(HW, { tint = '#6d6a6c', brick = false, holes = [], ribs = [], scale = .32 } = {}) {
  const S = createStage(HW), { scene, k } = S, map = brick ? T.brick() : T.stone(); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const wallM = std(tint, { map, bumpMap: map, bumpScale: 3, roughness: .95, grain: scale }), rib = std(tint, { map: T.stone(), roughness: .95, grain: .5 });
  const shape = new THREE.Shape([[-17, -.2], [17, -.2], [17, 11], [-17, 11]].map(p => new THREE.Vector2(...p)));
  for (const [x, path] of holes) shape.holes.push(new THREE.Path(path.getPoints(10).map(p => p.add(new THREE.Vector2(x, 0)))));
  k.add(wallM, new THREE.ExtrudeGeometry(shape, { depth: .5, bevelEnabled: false }), 0, 0, BACK - .5);
  for (const s of [-1, 1]) k.box(wallM, .4, TOP + 1, 9, s * (HW + .2), 0, 1, .02);
  k.box(wallM, 34, .3, 10, 0, TOP + .4, 1.2);
  for (const [i, x] of ribs.entries()) { // where the pillars stand. Arches spring between them
    k.box(rib, .5, 2.7, .42, x, 0, BACK + .2, .04); k.box(rib, .62, .18, .54, x, 2.7, BACK + .24, .04);
    for (const next of [ribs[i - 1], ribs[i + 1]]) if (next !== undefined) { const d = (next - x) / 2; k.tube(rib, [[x, 2.8, BACK + .22], [x + d * .22, 4, BACK + .22], [x + d, 5.3, BACK + .22]], .17, 14); }
  }
  const f = T.stone(); f.repeat.set(9, 4); f.wrapS = f.wrapT = THREE.RepeatWrapping; S.ground(new THREE.MeshStandardMaterial({ map: f, bumpMap: f, bumpScale: 3, color: '#8d8788', roughness: .8 }));
  // Flagstones: a few dark joints
  for (let z = -2.4; z < 5; z += 1.15) k.box(S.M.near, 26, .006, .025, 0, 0, z, .002);
  for (let z = -2.4, r = 0; z < 5; z += 1.15, r++) for (let x = -HW + (r % 2) * .7; x < HW; x += 1.4) k.box(S.M.near, .025, .006, 1.13, x + rnd(-.1, .1), 0, z + .57, .002);
  scene.fog = new THREE.FogExp2('#04060a', .03);
  return { ...S, wallM, rib };
}

// Night on the waterfront: painted sky, moving sea, and a deck of planks that ends at the back. SEA is the height of the water
export const SEA = -.35;
export function createShore(HW, { from = [-8, 9.5, 6], across = 5 } = {}) {
  const S = createStage(HW), { scene, k, M, time } = S, MOON = -20.6 + across;
  scene.background = new THREE.Color('#171438'); scene.fog = new THREE.FogExp2('#232a5c', .012);
  // The horizon is a tenth of the way up the painting, and must sit where the sea ends
  const W = 84, H = W * 762 / 3072, sky = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: T.picture('sky'), fog: false, color: new THREE.Color(1.02, 1.02, 1.02) }));
  sky.position.set(across, SEA + H * .4, -44); scene.add(sky);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(130, 46).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { t: time, moon: { value: MOON } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t,moon;${NOISE}
      void main(){float far=clamp((-w.z-3.)/41.,0.,1.);vec2 q=vec2(w.x*.55,w.z*(2.6-1.7*far));
      float a=fbm(q+vec2(t*.16,t*.3)),b=fbm(q*1.9-vec2(t*.22,-t*.13));float crest=smoothstep(.5,.72,a*.6+b*.4);
      vec3 c=mix(vec3(.012,.06,.105),vec3(.035,.15,.20),a);c=mix(c,vec3(.03,.075,.17),far);
      c+=vec3(.05,.20,.24)*crest*(.6-.3*far);
      float k=(cameraPosition.z-w.z)/(cameraPosition.z+44.),x=mix(cameraPosition.x,moon,k);
      float path=exp(-pow((w.x-x)/(1.1+k*3.),2.));c+=vec3(.75,.88,.8)*path*smoothstep(.50,.64,a*.45+b*.55)*(.35+.65*far);
      gl_FragColor=vec4(c,1.);}`,
  }));
  sea.position.set(0, SEA, -21); scene.add(sea);
  // The deck: planks running away from us, a beam along the edge, and piles going down into the water
  const d = T.floor(); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.rotation = Math.PI / 2; d.repeat.set(2.2, 4); S.ground(new THREE.MeshStandardMaterial({ map: d, bumpMap: d, bumpScale: 1.5, color: new THREE.Color('#c4bcd6').multiplyScalar(2.1), roughness: .8 }));
  k.box(M.dark, 24, .2, .24, 0, -.14, BACK - .05, .04); for (let x = -11; x < 12; x += 2.1) k.cyl(M.dark, .13, .15, 1.2, x + rnd(-.3, .3), -.7, BACK - .05);
  scene.add(new THREE.HemisphereLight('#7f8fe6', '#3b2440', 1.5));
  const moon = new THREE.DirectionalLight('#a9ccff', 2.1); moon.position.set(...from); moon.target.position.set(0, 0, -1); moon.castShadow = true; moon.shadow.mapSize.set(2048, 1024);
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 8, bottom: -7, near: 1, far: 34 }); Object.assign(moon.shadow, { bias: -.0008, normalBias: .04, radius: 2 }); scene.add(moon, moon.target);
  const rim = new THREE.DirectionalLight('#c07be0', .8); rim.position.set(8, 4, 3); scene.add(rim);

  const leafM = std('#d2ffd8', { map: T.frond(), alphaTest: .3, side: THREE.DoubleSide, roughness: .7 });
  const palm = (x, z, h, lean = .6, y = 0) => k.at(x, y, z, 0, () => {
    const at = v => [lean * v * v, h * v, 0]; k.tube(M.trunk, [0, .25, .5, .75, 1].map(at), .11, 24);
    for (let i = 1; i < 15; i++) { const [a, b] = at(i / 15); k.add(M.trunk, new THREE.CylinderGeometry(.15, .11, h / 17, 9), a, b, 0, 0, 0, -lean * i / 15 / h * 2); }
    for (let i = 0; i < 3; i++) k.ball(M.husk, .12, lean + Math.cos(i * 2.1) * .15, h - .12, Math.sin(i * 2.1) * .15);
    for (let i = 0; i < 12; i++) { // leaves that rise, then hang
      const l = rnd(1.7, 2.3), g = new THREE.PlaneGeometry(1.05, l, 2, 9).translate(0, l / 2, 0), p = g.attributes.position, droop = rnd(.9, 1.5);
      for (let j = 0; j < p.count; j++) { const v = p.getY(j) / l, u = p.getX(j); p.setXYZ(j, u, v * l * .55 * .9 - v * v * droop * l * .55 - Math.abs(u) * .45, v * l * .86); }
      g.computeVertexNormals(); k.add(leafM, g, lean, h, 0, 0, i * .524 + rnd(.3), 0);
    }
  });
  // A clump of jungle: round and dark inside, leaves outside
  const bushM = std('#1d4a3c', { roughness: 1 });
  const bush = (x, y, z, s = 1) => k.at(x, y, z, rnd(6), () => {
    k.ball(bushM, .46, 0, .1, 0, 0, 0, 0, 1, .8, 1);
    for (let i = 0; i < 15; i++) { const l = rnd(.85, 1.25), g = new THREE.PlaneGeometry(.78, l, 2, 5).translate(0, l / 2, 0), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const v = p.getY(j) / l; p.setZ(j, v * v * .55 - Math.abs(p.getX(j)) * .3); } g.computeVertexNormals(); k.add(leafM, g, 0, .15, 0, .2 + (i % 3) * .36, i * 2.4, 0); }
  }, 0, 0, s);
  // A mooring post with a turn of rope
  const pile = (x, z, h, r = .15) => { k.lathe(M.oak, [[r * 1.1, -.5], [r, .3], [r * .95, h - .05], [r * .8, h], [0, h + .01]], x, 0, z, 16); for (let i = 0; i < 3; i++) k.add(M.rope, new THREE.TorusGeometry(r * 1.06, .028, 6, 20).rotateX(Math.PI / 2), x, h * .62 + i * .05, z, .06, i, 0); };
  // A hanging lantern and its light. Hang it from something
  const lantern = (x, y, z, i = 5, reach = 5) => {
    k.at(x, y, z, 0, () => { k.add(M.iron, new THREE.TorusGeometry(.045, .008, 6, 16), 0, .2, 0); k.lathe(M.iron, [[0, .17], [.03, .165], [.09, .1], [.095, .09], [.07, .09]], 0, 0, 0, 12); k.lathe(M.iron, [[0, -.11], [.085, -.11], [.09, -.09], [.07, -.08]], 0, 0, 0, 12); k.add(M.glass, new THREE.CylinderGeometry(.06, .07, .17, 12), 0, .005, 0); for (let j = 0; j < 4; j++) k.cyl(M.iron, .006, .006, .18, Math.cos(j * 1.57 + .78) * .078, 0, Math.sin(j * 1.57 + .78) * .078); S.flame(0, -.04, .05, 1); });
    return S.lamp(x, y, z + .35, i, reach);
  };
  return { ...S, palm, bush, pile, lantern, leafM };
}
