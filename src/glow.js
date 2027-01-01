// The glow round everything you can click, shown while the highlight button is held.
// The room is drawn a second time as flat ids: any surface inside an object's box gets that object's number.
// The grade shader in main.js then draws a halo and a bright rim from that picture.
import * as THREE from 'three';

const MAX = 16;
// Camera layers: solid scenery, whatever passes in front without catching the glow, and see-through effects (never part of the mask)
export const SOLID = 0, CAST = 1, EFFECT = 2;
export function sortLayers(root, layer) {
  root.traverse(o => { if (o.material) o.layers.set(o.material.transparent || o.isPoints || o.isSprite ? EFFECT : layer); });
}

const vertexShader = `varying vec3 w;void main(){vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  p=modelMatrix*p;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;

export class Glow {
  constructor() {
    this.amount = 0;
    this.target = new THREE.WebGLRenderTarget(1, 1);
    this.u = { lo: { value: Array.from({ length: MAX }, () => new THREE.Vector3()) }, hi: { value: Array.from({ length: MAX }, () => new THREE.Vector3()) }, n: { value: 0 } };
    this.ids = new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader, side: THREE.DoubleSide,
      fragmentShader: `varying vec3 w;uniform vec3 lo[${MAX}],hi[${MAX}];uniform int n;
        void main(){gl_FragColor=vec4(0.,0.,0.,1.);for(int i=0;i<${MAX};i++){if(i>=n)break;
        if(all(greaterThan(w,lo[i]))&&all(lessThan(w,hi[i]))){gl_FragColor=vec4(1.,float(i+1)/${MAX}.,0.,1.);break;}}}`,
    });
    this.blank = new THREE.ShaderMaterial({ vertexShader, side: THREE.DoubleSide, fragmentShader: 'void main(){gl_FragColor=vec4(0.,0.,1.,1.);}' });
  }
  setSize(w, h) { this.target.setSize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }

  update(on, dt) { this.amount = THREE.MathUtils.damp(this.amount, on ? 1 : 0, 14, dt); if (this.amount < .01) this.amount = 0; }

  render(renderer, room, camera) {
    if (!this.amount) return;
    const list = room.hot.map(m => m.userData).filter(h => !h.gone).sort((a, b) => !!b.small - !!a.small); // small things win
    this.u.n.value = list.length;
    list.forEach((h, i) => {
      const [x0, x1, y0, y1, z0, z1] = h.glow ?? h.at.flatMap((c, k) => [c - h.size[k] / 2, c + h.size[k] / 2]);
      this.u.lo.value[i].set(x0, y0, z0); this.u.hi.value[i].set(x1, y1, z1);
    });
    const { scene } = room, { background } = scene, layers = camera.layers.mask, shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false; scene.background = null; renderer.setRenderTarget(this.target);
    camera.layers.set(SOLID); scene.overrideMaterial = this.ids; renderer.render(scene, camera);
    renderer.autoClear = false; camera.layers.set(CAST); scene.overrideMaterial = this.blank; renderer.render(scene, camera);
    renderer.autoClear = true; scene.overrideMaterial = null; scene.background = background; camera.layers.mask = layers;
    renderer.shadowMap.autoUpdate = shadows; renderer.setRenderTarget(null);
  }
}
