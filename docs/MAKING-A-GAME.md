# Making a game with this

## Start a new game

1. Copy the repo under a new name and turn on GitHub Pages (Settings → Pages → Source: GitHub Actions).
2. `src/game.js`: set a new `id` (it names the save and options in the browser, and every game on one
   `github.io` address shares that storage), the rooms, and where the hero starts.
3. `src/story.js`: replace `ITEMS`, the `script`, the `did` flags and `spare`.
4. Replace the rooms (`jetty.js`) one at a time, using them as examples. The older `oldrooster/blackwood-manor` repo has eleven more: halls, stairs, a cellar, a crypt, a tower.
5. `index.html`: the title, description, loading text, and canvas label. `package.json`: the name.
6. `tests/check.mjs`: rewrite `play()` for your puzzles. `rules()` works for any game.
7. `CLAUDE.md` and `README.md`: name, link, and anything about the feel that differs.

The engine files (`main`, `ui`, `menu`, `options`, `audio`, `glow`, `nav`, `build`, `stage`, `shells`) should rarely need changing.

## Measurements

One unit is a metre. `x` runs left to right, `y` up, `z` towards the camera. The back wall is at `z = -3`, the ceiling at 5.6,
the floor you can walk on is about `z = -2.45` to `2.9`, and the hero is about 1.95 tall in her hat. A heading of 0 faces the camera; `Math.PI` faces the back wall.

## Add a room

1. Copy `docs/room-template.js` to `src/study.js` and rename the function. It is a complete small room with a door and a desk.
2. Add it to `rooms` in `src/game.js`: `study: { name: 'Study', build: buildStudy }`.
3. Join it up. Each exit names the other room and the exit there that she comes out of, so both sides need one:

       // in the study                                          // on the jetty
       exits: { studyDoor: { x: -4, to: 'jetty', arrive: 'x' } }  exits: { x: { x: 6, to: 'study', arrive: 'studyDoor' } }

   Exits are doorways in the back wall, made with `doorHole()` and `doorway()`. Each exit needs a hotspot with the same id.
   One at the side of the room is `{ side: 1, z: .9, to, arrive }` (`-1` is the left). `path`, `from` and `into` give her a route to walk, for stairs.
4. In `story.js`, write lines for each of its objects. An exit's `use` and `tap` are `{ go: 'studyDoor' }`.
5. `npm test`, then `npm run shots -- study`.

A room is built the first time she walks into it, and big textures of rooms she has left are freed, so a house can be large without a long wait at the start.

For footsteps and background sound, pass `floor`, `carpets` and `sounds` to `finish()`. See `docs/SOUND.md`.

**Outdoors and underground:** `createShore(HW)` in `shells.js` gives the painted night sky, a moving sea and a plank deck, plus `palm`, `bush`, `pile` (a mooring post) and `lantern`.
`createVault(HW, { brick, ribs, holes })` gives stone or brick walls with arches, for caves and dungeons. Both return everything `createStage` does.

**Mood**, passed to `finish()`: `mood: { key, shine, lantern, reach, shadows }`. `key` dims the light that follows her, `shine` the reflections, `lantern` and `reach`
set her own light, `shadows` lets it cast them. She carries a lit lantern whenever `did.lit` is true, which nothing in the story sets yet.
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

Then in `story.js`, under the same id:

    desk: {
      look: 'Every drawer is locked, including the ones that are painted on.',
      use: () => did.opened ? 'Empty now.' : 'I need something thin and unladylike.',
      talk: 'It kept its counsel.',
      knife: () => { did.opened = true; give('letter'); return 'The lock gave up before I did.'; },
    },

An answer is a line, a list, `{ go: exit }`, or a function that changes something and returns one of those. In a list, lines are said in turn, functions among them
run when their turn comes, and a line starting `@coconut ` or `@gristle ` is another voice (a colour in `index.html`, `#line.coconut`). A key named after an item is what happens when
that item is used on it. `tap` replaces `look` for a plain click. Items with no key here fall back to `spare`.

## Add an item

1. `ITEMS` in `story.js`: `name`, `noun` ("the iron key"), `look`, `talk`. Add a line to `spare` for wrong uses.
2. An icon at `assets/icons/<id>.png`: transparent, square, 192 px.
3. If it is lying in a room: a `prop`, and a hotspot with the item's id. Its `use` is `() => { take('knife'); give('knife'); return '…'; }`.
4. Hide the prop in the room's `show({ taken })`: `knife.visible = !taken.includes('knife')`. The hotspot goes by itself.

If it is handed over some other way, just call `give(id)`. It flies up from the hero.

## Add something a puzzle changes

1. A flag in `did` in `story.js`, so it is remembered and saved.
2. In the room's `show(state)`, make the room match. It runs after everything she does, and gets all of `did`.
3. In its `restore(state)`, the same but at once, without the animation, both ways round: **restart uses it to undo things**. Often it just calls `show`.
4. For sound or drama, an entry in `effects` in `game.js`, called from the script as `fx.name()`.
5. A hotspot that comes and goes has `when: s => s.gate`.
6. A line in `nudges()` in `story.js`, so "What now?" keeps up.

## Scenes and endings

`effects` can use `chill(seconds)` (flames and lamps turn cold green and the music sinks: it happens whenever Blackgristle is named), `jolt`, `blackout(seconds)`, `glance(x, seconds)` (the camera slides to look at something), `card(picture, alt, then)`, `after(seconds, fn)`, `walk(...points)`,
`go(room, place)`, `say(...)` and `end(title, text)`. `glance` matters most on phones, which show under four metres of a room.

## Add an option

One line in `OPTIONS` in `src/options.js`. With `min`, `max`, `step` and `show` it is a slider; with `true` or `false` as `initial` it is a tick box.
Read `options.<id>` where it matters, or act on it in `applyOptions()` in `main.js` if it has to be pushed somewhere.

## Change or add characters

`Hero` in `characters.js` is built from shapes and walks by arithmetic, not animation files. Colours are in `C` near the top.
`update(t, dt, speed, wantHeading)` turns real movement into steps, so feet don't slide at any walking speed.
Other characters are part of their room. Pym the coconut and the pelican in `jetty.js` are a few balls in a `THREE.Group`, moved in the room's `update`, with a hotspot each.
`feed()`, `hop()` and `stamp()` there are called from `effects`. `talk` can be a function that steps through lines. There are no conversations with choices yet.
