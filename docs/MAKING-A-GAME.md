# Making a game with this

## Start a new game

1. Copy the repo under a new name and turn on GitHub Pages (Settings → Pages → Source: GitHub Actions).
2. `src/game.js`: set a new `id` (it names the save and options in the browser, and every game on one
   `github.io` address shares that storage), the rooms, and where the hero starts.
3. `src/story.js`: replace `ITEMS`, `VOICES` and `SPARE`. `src/story/`: replace the acts.
4. Replace the rooms one at a time, using them as examples.
5. `index.html`: the title, description, loading text, and canvas label. `package.json`: the name.
6. `tests/solution.mjs`: your solution, step by step. `rules` and `muddle` in `check.mjs` work for any game.
7. `CLAUDE.md` and `README.md`: name, link, and anything about the feel that differs.

The engine files (`main`, `ui`, `menu`, `options`, `audio`, `glow`, `nav`, `build`, `stage`, `shells`) should rarely need changing.

## Measurements

One unit is a metre. `x` runs left to right, `y` up, `z` towards the camera. The back wall is at `z = -3`, the ceiling at 5.6,
the floor you can walk on is about `z = -2.45` to `2.9`, and the hero is about 1.95 tall in her hat. A heading of 0 faces the camera; `Math.PI` faces the back wall.

## Add a room

The quick way is `furnish(S)` in `src/props.js`, which most rooms use. It takes what a shell returns and adds people, furniture and exits, each with its hotspot:

    export function buildAttic() {
      const S = createInside(6.5, { tint: '#8a5a4a', holes: [-4] }), P = furnish(S);
      S.doorway(-4, { glow: T.glow('#ffb060', '#3a1a12'), open: 1 });
      P.back('tavern', 'Down to the tavern', -4, 'attic');       // a door in the back wall. P.side(id, name, -1 or 1, arrive) is off the edge
      P.who({ id: 'hilda', name: 'Hilda', x: 1, z: -2, coat: '#7a3a4a', hair: '#e8e4da', arms: 'hips' });
      P.table(3, -2.2); P.hs('table', 'Table', [3, .6, -2.2], [1.4, 1.2, .9], [3, -1.2]);
      return P.done({ floor: 'wood', music: 'tavern', show(s) {} });
    }

The id of an exit is the id of the room it leads to, and `arrive` is the exit there that she comes out of. For the long way, with everything by hand:

1. Copy `docs/room-template.js` to `src/study.js` and rename the function. It is a complete small room with a door and a desk.
2. Add it to the end of `rooms` in `src/game.js`: `study: { name: 'Study', build: buildStudy }`.
3. Join it up. Each exit names the other room and the exit there that she comes out of, so both sides need one:

       // in the study                                          // on the jetty
       exits: { studyDoor: { x: -4, to: 'jetty', arrive: 'x' } }  exits: { x: { x: 6, to: 'study', arrive: 'studyDoor' } }

   Exits are doorways in the back wall, made with `doorHole()` and `doorway()`. Each exit needs a hotspot with the same id.
   One at the side of the room is `{ side: 1, z: .9, to, arrive }` (`-1` is the left). `path`, `from` and `into` give her a route to walk, for stairs.
4. In its act in `src/story/`, under `rooms`, write lines for each of its objects. An exit is `way('What she says on looking at it.', { talk: '…' })`. What she says on first walking in goes in `firsts`.
5. `npm test`, then `npm run shots -- study`.

A room is built the first time she walks into it, and big textures of rooms she has left are freed, so a house can be large without a long wait at the start.

For footsteps and background sound, pass `floor`, `carpets` and `sounds` to `finish()`. See `docs/SOUND.md`.

**Shells**, in `shells.js`: `createShore(HW, { sky, ground, land, across })` is outdoors. `sky` is `'sky'`, `'dusk'` or `'storm'`, `ground` is `'deck'`, `'sand'`, `'grass'`, `'ash'` or `'cobbles'`, `land: true` has no sea, and `across` slides the sky along.
`createInside(HW, { tint, holes })` is a boarded room.
`createVault(HW, { brick, ribs, holes })` gives stone or brick walls with arches, for caves and dungeons. Both return everything `createStage` does.

**Mood**, passed to `finish()`: `mood: { key, shine, lantern, reach, shadows }`. `key` dims the light that follows her, `shine` the reflections, `lantern` and `reach`
set her own light, `shadows` lets it cast them. She carries a lit lantern whenever `d.lit` is true, which nothing in the story sets yet.
`music: 'name'` picks another tune from `sounds.js`.

What `createStage(HW)` gives you (`HW` is half the room's width):

| | |
| --- | --- |
| `shell`, `ground`, `wainscot` | Walls and ceiling, floor, panelling |
| `doorHole`, `doorway` | An arched door. `doorway` returns `{ want, now }`: 1 is open. Set `want` to swing it, both to snap it |
| `k` | The modelling kit: `box`, `lathe`, `cyl`, `ball`, `tube`, `add`, and `at` to group shapes round a point |
| `M` | Shared materials: `oak`, `dark`, `stone`, `brass`, `gold`, `iron`, `velvet`, `bone`, `wax`… |
| `candle`, `flame`, `sconce`, `lamp` | Flames, and the flickering light that should sit near them |
| `frame`, `smallPicture`, `cobwebs`, `shade` | Set dressing. `shade` is the soft dark patch that sits furniture on the floor |
| `prop` | A separate piece that can move or vanish, such as something you pick up |
| `block(x0, x1, z0, z1)` | Floor she must walk round |
| `finish({...})` | Called last. Adds flames, dust and click boxes, and returns the room. Anything extra you pass becomes part of the room |

## Add an object to click

    hotspots.push({ id: 'desk', name: 'Desk', at: [1, .6, -2.2], size: [2, 1.3, .9], stand: [1, -1.3], face: Math.PI });

`at` and `size` are the click box, `stand` is where she goes (`x, z`), `face` which way she turns. `small: true` lets it win over furniture behind it.
`glow: [x0, x1, y0, y1, z0, z1]` fits the highlight more closely: include the object and leave out the wall and floor, or they light up too.

Then in its act in `src/story/`, under the room and the same id:

    desk: {
      look: 'Every drawer’s locked, including the ones that are painted on.',
      use: () => d.opened ? 'It’s empty now.' : 'I need something thin and unladylike.',
      talk: 'It kept its counsel.',
      knife: () => [set('opened'), 'The lock gave up before I did.'],
      any: i => `I put ${i} on it. It’s a desk. It’s used to it.`,
    },

An answer is a line, a list, `{ go: exit }`, a conversation, or a function returning one of those. In a list, lines are said in turn, functions among them run when their turn comes and may return more lines, and a line starting `@nell ` is another voice (listed in `VOICES`).
A key named after an item is what happens when that item is used on it. `any` is for all the other items. `tap` replaces `look` for a plain click.

## An island map

`src/maps.js`. `island(HW, look, { ways, land, hills })` makes the ground and sea: `ways` are the paths she can walk, as lists of `[x, z]`, `land` the blobs that melt into one island, `hills` what stands up on it. Then:

    house(-3.9, -.3, { wall: '#c98a5a' });                                     // models stand on the ground by themselves
    place('bakery', 'Bakery', 'cove', [-3.9, -.3], [-3.5, .8], [1.2, 1.8, 1]); // room, name, the exit there she comes in by, where it is, where she stands (on a path), its size
    thing('goat', 'Goat', [1.3, -2.4], [1.1, -1.7], [.9, 1, .9]);              // something to click that isn't a way out
    I.named('Bakery', -4.6, 1.2);                                              // a name board. Put these before `trees`, which keep clear of them

In the room itself, `P.side('cove', 'Out to the island', -1, 'bakery')` leads back. A place with `near(state)` makes her stop somewhere else on the way, which is how the Isle's paths lose heart.

## Conversations

    talk: chat(() => [
      ['What she asks', 'the answer, which can be anything above'],
      d.baker && ['Something she can only ask later', ['@crumb One line.', 'And another.']],
      ['(Something she does, not says)', () => duel(), true],     // true: this ends the conversation
    ], 'How she says goodbye.', ['@crumb The reply.']),

It comes round again after each answer until something ends it. At most seven at once. `{ ask: [...] }` is the same without the goodbye, and `once: true` asks only once.
Other helpers: `cycle('a', 'b')` takes turns, `named('…')` is for a line with Blackgristle's name in it.

## Add an item

1. `ITEMS` in `story.js`: `name`, `noun` ("the iron key"), `look`, `talk`, and `when`, which says when she has it: `s => s.key && !s.opened`. That is all there is to giving and taking.
2. An icon at `assets/icons/<id>.png`: transparent, square, 192 px. Or `icon: 'key'` to share another's.
3. If it is lying in a room: a `prop`, hidden in the room's `show(s)`, and a hotspot with `when: s => !s.key`.

Two items used on each other go in `pairs` in an act: `'wax+soot': …`.

## Add something a puzzle changes

1. A new flag in `d`, set with `set('flag')` in a list, or `d.flag = true` in a function. It is saved by itself.
2. In the room's `show(state)`, make the room match. It runs after everything she does, and gets all of `d`. People with a `when` come and go by themselves.
3. With `done()`, `restore` is the same as `show`. If you animate a change, write a `restore` that does it at once, both ways round: **restart uses it to undo things**.
4. For drama, `fx`: see below. Something only one room can do is a function the room returns: `fx.room().gust()`.
5. A line in the act's `hint()`, so "What now?" keeps up, and a step in `tests/solution.mjs`.

Somebody may shut the game in the middle of any list. Whatever has been set by then must leave a way on. `npm test -- muddle` tries this.

## Scenes and endings

`fx` can use `chill(seconds)` (flames and lamps turn cold green and the music sinks: it happens whenever Blackgristle is named), `jolt`, `blackout(seconds)`, `glance(x, seconds)` (the camera slides to look at something), `card(picture, alt, then)`, `after(seconds, fn)`, `walk(...points)`,
`title(act, name)`, `pop(seconds)` (she is a coconut for a moment), `go(room, place)`, `say(...)` and `end(title, text)`. `glance` matters most on phones, which show under four metres of a room.

## Add an option

One line in `OPTIONS` in `src/options.js`. With `min`, `max`, `step` and `show` it is a slider; with `true` or `false` as `initial` it is a tick box.
Read `options.<id>` where it matters, or act on it in `applyOptions()` in `main.js` if it has to be pushed somewhere.

## Change or add characters

`Hero` in `characters.js` is built from shapes and walks by arithmetic, not animation files. Colours are in `C` near the top.
`update(t, dt, speed, wantHeading)` turns real movement into steps, so feet don't slide at any walking speed.
Everyone else is made by `src/people.js`: `person` (coat, hair, hat, arms, moustache and so on, all optional), `gristle`, `nut` (a coconut with a face) and `pelican`. Their mouths move when their `id` is the voice speaking.
Pym and the first pelican, in `jetty.js`, came before that and are built by hand.
