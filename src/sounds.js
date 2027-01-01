// Every sound in the game: the files in assets/sounds, and how loud each plays (1 is as recorded).
// Several files means one is picked at random each time. loop: seconds before it repeats. See docs/SOUND.md.
export const SOUNDS = {
  wood: { files: ['wood-1', 'wood-2', 'wood-3', 'wood-4'], volume: .16 }, // footsteps are named after a room's floor
  dirt: { files: ['dirt-1', 'dirt-2'], volume: .2 },
  marble: { files: ['marble-1', 'marble-2', 'marble-3'], volume: .15 },
  waves: { files: ['waves'], volume: .3, loop: 8.7 },
  jungle: { files: ['jungle'], volume: .35, loop: 8.7 },
  murmur: { files: ['murmur'], volume: .4, loop: 8.7 },
  fire: { files: ['fire'], volume: .5, loop: 7.6 },
  wind: { files: ['wind'], volume: .3, loop: 9.7 },
  drip: { files: ['drip'], volume: .5, loop: 6.35 },
  pickup: { files: ['pickup'], volume: .4 },
  lock: { files: ['lock'], volume: .6 },
  door: { files: ['door'], volume: .45 },
  stone: { files: ['stone'], volume: .45 },
  knock: { files: ['knock'], volume: .7 },
  pelican: { files: ['pelican'], volume: .5 },
  thunder: { files: ['thunder'], volume: .55 },
  poof: { files: ['poof'], volume: .4 },
  bonk: { files: ['bonk'], volume: .35 },
  splash: { files: ['gulpsplash'], volume: .45 },
  bell: { files: ['bell'], volume: .4 },
  smash: { files: ['smash'], volume: .5 },
  slab: { files: ['slab'], volume: .6 },
  winch: { files: ['winch'], volume: .5 },
  ghost: { files: ['ghost'], volume: .3 },
};
// A room says which tune it wants (music: 'name'), or gets the first. Each goes round a few times, plays its ending, rests briefly, then starts again.
// loop: where the part that goes round starts, how long it is, and how many times to play it. A tune without one plays straight through
export const MUSIC = { tunes: { cove: .5, tavern: .5, isle: .55, rock: .5 }, loop: { cove: [.5, 15.6464, 6] }, first: 2, rest: 3 };
