# Sound

`src/sounds.js` lists every sound, its files and how loud it is. `src/audio.js` plays them. Browsers allow no sound until the first press, so nothing plays before that.

## Using it

- **When a puzzle does something:** `play('door', { x: 5.5, delay: .5 })` in `effects` in `game.js`. `x` is where it is in the room; leave it out for sounds that aren't anywhere.
- **A room's background**, passed to `finish()`:

      floor: 'wood',                       // names her footsteps
      carpets: [[-3.4, 3.2, -.9, 2]],      // x0, x1, z0, z1 where they go soft
      sounds: [{ name: 'waves' }, { name: 'parrot', x: -6.5, reach: 3, every: 8 }],

  Without `every`, a sound loops. It grows as she walks towards its `x`, and is at half strength `reach` metres away. A sound with no `x` is the same everywhere.
- **A second tune:** `MUSIC.tunes` in `sounds.js`. A room asks for one with `music: 'name'`. `sound.hushMusic(seconds)` clears the air before something dramatic.
- **Music** goes round without a gap, plays its own ending, rests three seconds and starts again. `MUSIC.loop` in `sounds.js` says which part goes round and how often. `chill()` muffles it.
  Gemini's 30-second clips fade out well before the end, so find a whole number of bars that repeats, and make the file match itself for 0.1 seconds either side of the join. Level it with one fixed gain: `loudnorm` shifts as it goes, and the join would show.
- Footsteps follow her feet, so they keep time at any walking speed.

## Adding a sound

1. Make it (below), trim the silence off, and save it as a mono 64 kbps MP3 in `assets/sounds/`. Peak around 0.7; quiet it in `sounds.js`, not in the file.
2. Add a line to `src/sounds.js`. `npm test` checks that the file exists.
3. For a loop, blend the end into the start, then repeat the first 0.4 seconds at the end of the file. `loop` is the length without that extra piece.
   The player loops from 0.2 seconds in, which hides the gap MP3s add at each end.

## Making them, cheaply

The jetty cost 160 ElevenLabs credits (waves, pelican, thunder) and one $0.04 music clip. The full game added five effects (250 credits) and three longer tunes. Everything else came from Blackwood Manor.
Make each sound once, short, and let the code vary it: one three-second recording of footsteps was cut into four, and loops are ten seconds.
Every effect listed in `sounds.js` is downloaded by every player, so take out any that nothing uses. Tunes are fetched only when a room asks for them.

**Effects: ElevenLabs**, `POST /v1/sound-generation`, model `eleven_text_to_sound_v3`, 10 credits a second. Always set `duration_seconds`. `prompt_influence` 0.5.
Say what it is made of, how close it is, and "no music":

- "Gentle small sea waves lapping steadily against a wooden jetty at night, soft water slaps and a faint creak of rope, close, constant, no music, no birds" (10 s)
- "One short comical grumpy pelican croak followed by a wet gulp, cartoon, close and dry, no music" (2 s)
- "Single distant ominous roll of thunder over the sea, low and soft, comedic timing, no rain, no music" (4 s)
- "Four slow separate footsteps of small leather boots on old wooden floorboards, close and dry, evenly spaced with silence between each step, faint creak, no music" (3 s)

- "Tropical jungle at dusk, steady crickets, distant soft tree frogs and an occasional far bird, calm constant ambience, no music" (10 s)
- "Small crowded pirate tavern, low steady murmur of happy voices and occasional clinking mugs, constant ambience, no words, no music" (10 s)
- "Cartoon magic curse: short sparkling whoosh ending in a hollow coconut pop, no music" (2 s)
- "Single hollow coconut knock, comedic woodblock bonk, dry and close, no music" (1 s)

**Music: Gemini**, `lyria-3-clip-preview:generateContent` with `responseModalities: ["AUDIO"]`. Thirty seconds, about $0.04:

> Instrumental background music for a whimsical Caribbean pirate comedy adventure game, moonlit harbour at night. Laid-back reggae-tinged calypso groove: marimba and steel pan carry a sly, catchy, slightly mischievous melody in a minor key, nylon guitar offbeats, round upright bass, soft shaker and light hand percussion, a hint of accordion. 92 BPM. Warm, playful, mysterious, lots of space. Steady level throughout, no big intro, no climax, no ending, no vocals.

Longer tunes, two to three minutes with a proper ending, come from `lyria-3-pro-preview` in the same way. They need no loop, only the rest between. Each prompt began "Instrumental for a whimsical pirate comedy adventure game" and ended "Steady level throughout, clear ending, no vocals, no singing":

- tavern: a jolly wonky sea-shanty reel, accordion, fiddle, tin whistle, banjo, stomping, out-of-tune piano, 112 BPM
- isle: marimba, kalimba, pizzicato strings, bamboo flute, a melody that keeps hesitating and changing its mind, 88 BPM
- rock: comic menace, tiptoeing bassoon, pompous tuba march, harpsichord, pizzicato strings, distant timpani, 100 BPM

Claude can't hear. It can check timing, loudness and spectrograms, but asking a model to describe short effects proved unreliable, so a person should listen to anything new.
