// A small, complete room to copy. Save it as src/<name>.js, then follow "Add a room" in docs/MAKING-A-GAME.md.
import * as THREE from 'three';
import * as T from './textures.js';
import { createStage, std, BACK, TOP } from './stage.js';

const HW = 7, DOOR = -4, PAINT = '#3f6a72'; // half the room's width, where its door is, and the colour of the boards

export function buildStudy() {
  const { scene, k, M, hotspots, block, candle, shell, ground, wainscot, doorHole, doorway, smallPicture, sconce, shade, cobwebs, lamp, finish } = createStage(HW);

  // Walls, floor, panelling (leaving a gap for the door)
  shell({ paper: T.planks(HW * 2, TOP, PAINT), sidePaper: T.planks(7, TOP, PAINT), holes: [[DOOR, doorHole()]] });
  const boards = T.floor(); boards.repeat.set(5, 2.2);
  ground(new THREE.MeshStandardMaterial({ map: boards, roughness: .6 }));
  wainscot([[-HW, DOOR - 1.05], [DOOR + 1.05, HW]]);

  // The door. Its hotspot id is the name of the exit below
  doorway(DOOR, { glow: T.glow('#2c3a55', '#0a0f1a'), open: 1 });
  hotspots.push({ id: 'studyDoor', name: 'Hallway', at: [DOOR, 1.65, BACK], size: [1.7, 3.3, .5], stand: [DOOR, -1.9], face: Math.PI, glow: [DOOR - 1.3, DOOR + 1.3, 0, 4, -6, BACK - .02] });

  // A desk: shapes placed around a point, then a box to walk round, then something to click
  k.at(1, 0, -2.2, 0, () => {
    k.box(M.dark, 1.9, .07, .8, 0, .78, 0, .02);
    for (const s of [-1, 1]) k.box(M.oak, .5, .78, .7, s * .62, 0, 0, .02);
    candle(-.7, .85, 0); k.box(std('#7a2f28'), .3, .06, .22, .1, .85, .05, .01, 0, .3, 0);
  });
  block(.05, 1.95, -2.65, -1.75);
  hotspots.push({ id: 'desk', name: 'Desk', at: [1, .6, -2.2], size: [2, 1.3, .9], stand: [1, -1.3], face: Math.PI });

  sconce(-1.5); sconce(3.6); smallPicture(1, 2.9, 0, .03);
  k.flush(scene); // merges everything placed with k. Nothing added to k after this will show

  shade(0, BACK, 18, 1.4, .85); shade(1, -2.2, 2.8, 1.6); cobwebs([[-HW + .05, 5.25, -2.6, 1.7, 1, .5]]);

  // Light: a cool, dim fill, a warm lamp near every flame, and one strong beam that casts shadows
  scene.add(new THREE.HemisphereLight('#7084a8', '#33231f', .8));
  lamp(-1.5, 2.75, -2.3, 9, 7); lamp(3.6, 2.75, -2.3, 9, 7); lamp(.3, 1.4, -1.8, 6, 5);
  const beam = new THREE.SpotLight('#a4c4ff', 260, 24, .35, .6, 1.6);
  beam.position.set(6, 9, 3); beam.target.position.set(2, 0, -.5); beam.castShadow = true; beam.shadow.mapSize.set(1024, 1024); beam.shadow.bias = -.0008; scene.add(beam, beam.target);

  return finish({
    bounds: { x0: -HW + .6, x1: HW - .6, z0: -2.45, z1: 2.9 },
    exits: { studyDoor: { x: DOOR, to: 'jetty', arrive: 'studyDoor' } }, // arrive: the exit in the other room she steps out of
    floor: 'wood', sounds: [{ name: 'waves', x: DOOR, reach: 5 }],
    show({ taken }) {}, restore(s) { this.show(s); }, // make the room match the story
    // Also: foreground (dark shapes near the camera) and lit (which dust is in a beam). See jetty.js
  });
}
