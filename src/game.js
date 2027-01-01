// What makes this game this game: its rooms, where it starts, and what the puzzles do to the world.
// Start here when making another one. The words are in story.js.
import { buildJetty } from './jetty.js';

export const GAME = {
  id: 'curse-of-coconut-cove', // names the save in the browser, so it must differ between games on one site
  rooms: { // each is built the first time she goes there
    jetty: { name: 'The jetty', build: buildJetty },
  },
  start: { room: 'jetty', x: -5, z: .7, heading: .4, items: ['guide'] }, // heading 0 faces the camera, Math.PI the back wall
};

// Things story.js can make happen beyond giving, losing and taking items. What a room looks like afterwards is up to
// its own show(state), which runs after everything she does
export const effects = ({ rooms, sound, after, jolt, glance, card, walk, end, say, chill }) => {
  const play = (n, o) => sound.play(n, o);
  return {
    play, after, card, say, glance,
    hop() { rooms.jetty.hop(); },
    // What happens whenever anybody says his name
    dread() { chill(2.6); play('thunder'); },
    feed() { rooms.jetty.feed(); play('pelican', { x: -2.3, delay: .4 }); },
    stamp() { rooms.jetty.stamp(); play('knock', { x: -.1, delay: .62 }); after(.68, () => jolt(.35)); },
    openGate() { play('lock', { x: 5.5 }); play('door', { x: 5.5, delay: .5 }); },
    toTown() {
      walk([5.5, -2], [5.5, -3.5]);
      after(2.2, () => end('To be continued', 'Tilly Bilgewater is ashore, on paper and everything. Ahead of her: a town with a shortage of townspeople, a ship she hasn’t got, and a captain who doesn’t yet know her name. He’ll want to write it down.'));
    },
  };
};
