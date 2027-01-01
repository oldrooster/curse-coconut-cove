// What makes this game this game: its rooms, where it starts, and what the puzzles do to the world.
// Start here when making another one. The words are in story.js and the story folder.
import { buildJetty } from './jetty.js';
import { buildSquare, buildTavern, buildBakery, buildShipyard, buildDeck } from './town.js';
import { buildLighthouse, buildMuseum, buildCellar, buildWreck, buildVolcano, buildGhostship, buildLaundry, buildTreasury, buildGarden } from './extras.js';
import { buildCove, buildIsle } from './maps.js';
import { buildBeach, buildJungle, buildVillage, buildSpring, buildTemple } from './isle.js';
import { buildLanding, buildBrig, buildHall, buildGalley, buildOffice, buildChamber, buildRoof } from './rock.js';

export const GAME = {
  id: 'curse-of-coconut-cove', // names the save in the browser, so it must differ between games on one site
  rooms: { // each is built the first time she goes there. Add new ones at the end
    jetty: { name: 'The jetty', build: buildJetty },
    square: { name: 'The town square', build: buildSquare }, tavern: { name: 'The Soggy Biscuit', build: buildTavern }, bakery: { name: 'Crumb’s Bakery', build: buildBakery }, shipyard: { name: 'The shipyard', build: buildShipyard }, deck: { name: 'The Definitely Fine', build: buildDeck },
    beach: { name: 'The beach', build: buildBeach }, jungle: { name: 'The crossroads', build: buildJungle }, village: { name: 'The ghosts’ village', build: buildVillage }, spring: { name: 'The spring', build: buildSpring }, temple: { name: 'The temple', build: buildTemple },
    landing: { name: 'Gristle Rock', build: buildLanding }, brig: { name: 'The brig', build: buildBrig }, hall: { name: 'The great hall', build: buildHall }, galley: { name: 'The galley', build: buildGalley }, office: { name: 'The records office', build: buildOffice }, chamber: { name: 'The captain’s bedroom', build: buildChamber }, roof: { name: 'The roof', build: buildRoof },
    lighthouse: { name: 'The lighthouse', build: buildLighthouse }, museum: { name: 'The Museum of Piracy', build: buildMuseum }, cellar: { name: 'The tavern cellar', build: buildCellar },
    wreck: { name: 'The wreck', build: buildWreck }, volcano: { name: 'Mount Maybe', build: buildVolcano }, ghostship: { name: 'Aboard the Maybe', build: buildGhostship },
    laundry: { name: 'The laundry', build: buildLaundry }, treasury: { name: 'The treasury', build: buildTreasury }, garden: { name: 'The kitchen garden', build: buildGarden },
    cove: { name: 'Coconut Cove', build: buildCove }, isle: { name: 'The Isle of Second Thoughts', build: buildIsle }, // the islands from above
  },
  start: { room: 'jetty', x: -5, z: .7, heading: .4 }, // heading 0 faces the camera, Math.PI the back wall
};

// What the story can make happen, apart from changing what has happened (the satchel and the rooms follow that by themselves).
// Anything particular to a room is a function that room returns: fx.room().feed()
export const effects = ({ sound, chill, pop, ...rest }) => ({
  ...rest, chill, pop, play: (n, o) => sound.play(n, o),
  // What happens whenever anybody says his name. Once she has been cursed, she also goes pop
  dread(d) { chill(2.6); sound.play('thunder'); if (d?.cursed && !d.won) pop(); },
});
