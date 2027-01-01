// Small modelling kit: place shapes with nested transforms, then merge everything by material.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd } from './textures.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const e = new THREE.Euler(), q = new THREE.Quaternion();
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), V(sx, sy, sz));

// Planar-map each triangle in world units, running the grain along the longest side.
export function grainUV(geo, scale = .45) {
  geo.computeBoundingBox();
  const s = geo.boundingBox.getSize(V()).toArray(), p = geo.attributes.position, uv = geo.attributes.uv;
  const ou = rnd(1), ov = rnd(1), a = V(), b = V(), c = V();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    const n = b.cross(c).toArray().map(Math.abs), k = n.indexOf(Math.max(...n));
    const [u, v] = [0, 1, 2].filter(d => d !== k).sort((m, o) => s[o] - s[m]);
    for (let j = i; j < i + 3; j++) uv.setXY(j, p.getComponent(j, u) * scale + ou, p.getComponent(j, v) * scale * 1.6 + ov);
  }
  return geo;
}

export class Kit {
  constructor() { this.m = new THREE.Matrix4(); this.buckets = new Map(); }
  at(x, y, z, ry, fn, rx = 0, rz = 0, s = 1) {
    const keep = this.m;
    this.m = keep.clone().multiply(mat4(x, y, z, rx, ry, rz, s));
    fn(); this.m = keep;
  }
  add(mat, geo, ...t) {
    if (geo.index) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (mat.userData.grain) grainUV(geo, mat.userData.grain);
    geo.clearGroups();
    geo.applyMatrix4(this.m.clone().multiply(mat4(...t)));
    if (!this.buckets.has(mat)) this.buckets.set(mat, []);
    this.buckets.get(mat).push(geo);
  }
  // Centred on x and z, standing on y.
  box(mat, w, h, d, x = 0, y = 0, z = 0, r = .02, ...rot) {
    this.add(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * .49, h * .49, d * .49)), x, y + h / 2, z, ...rot);
  }
  lathe(mat, pts, x = 0, y = 0, z = 0, seg = 20, ...t) {
    this.add(mat, lathe(pts, seg), x, y, z, ...t);
  }
  cyl(mat, r1, r2, h, x, y, z, ...t) { this.add(mat, new THREE.CylinderGeometry(r1, r2, h, 14), x, y, z, ...t); }
  ball(mat, r, x, y, z, ...t) { this.add(mat, new THREE.SphereGeometry(r, 18, 14), x, y, z, ...t); }
  tube(mat, pts, r, seg = 16, closed = false) {
    this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), seg, r, 7, closed));
  }
  flush(scene) {
    for (const [mat, list] of this.buckets) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = !mat.userData.noCast; m.receiveShadow = true;
      scene.add(mat.userData.mesh = m);
    }
    this.buckets.clear();
  }
}

// Smooth lathe through [radius, height] points.
export function lathe(pts, seg = 20, smooth = true) {
  let v = pts.map(p => new THREE.Vector2(...p));
  if (smooth) v = new THREE.SplineCurve(v).getPoints(pts.length * 5).map(p => (p.x = Math.max(p.x, 0), p));
  return new THREE.LatheGeometry(v, seg);
}
