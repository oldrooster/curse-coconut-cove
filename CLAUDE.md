# Curse of Coconut Cove

A 3D point-and-click pirate comedy in three.js: three acts on three islands, twenty-seven rooms, and a walkable map of each of the first two islands. Plain ES modules, **no build step**:
what is in the repo is what runs.
Player-facing summary in `README.md`, who's who and what happens in `docs/STORY.md`, the solution in `docs/WALKTHROUGH.md`.

## Git

- Always commit and push directly to `main`. Don't leave work on a feature branch.
- Every push to `main` deploys to https://oldrooster.github.io/curse-coconut-cove/ (`.github/workflows/pages.yml`).
  Only `index.html`, `src/` and `assets/` are published.

## Commands

    npm install          # once, for the tests only. The game itself needs nothing installed
    npm start            # http://localhost:5173
    npm test             # rules every room must follow, plus the whole game by mouse and touch. About three minutes. npm test -- mouse-isle menus runs only those
    npm run shots        # pictures of every room into shots/ (add a room id, and "phone")

Before pushing: `npm test`, and look at `npm run shots` if anything visual changed. More in `docs/TESTING.md`.

## Where things are

| To change | Look in |
| --- | --- |
| Rooms, starting place, what puzzles do to the world, save name | `src/game.js` |
| Every word, puzzle step and hint | `src/story/act1.js`, `act2.js`, `act3.js` |
| Items, voices, how replies and conversations work | `src/story.js` |
| A room's furniture, lights, clickable objects, and who is in it | `src/jetty.js`, `town.js` (Act One), `isle.js` (Two), `rock.js` (Three), `extras.js` (the outlying places of all three) |
| The islands seen from above, which she walks between places | `src/maps.js` |
| People, coconuts and pelicans; furniture, signs and exits | `src/people.js`, `src/props.js` |
| The solution the tests play | `tests/solution.mjs` |
| What all rooms share: walls, doors, materials, candles, dust | `src/stage.js`; `src/shells.js` for the waterfront (sky, sea, palms, lanterns) and caves |
| Tilly and how she moves | `src/characters.js` |
| Sounds and music | `src/sounds.js` (the list), `src/audio.js` (the player), a room's `sounds` and `floor` |
| Player options (speed, sound, text, brightness) | `src/options.js` |
| Settings menu, saving | `src/menu.js`, and `snapshot`/`restore` in `src/main.js` |
| Verb coin, satchel, dragging, captions | `src/ui.js`, styles in `index.html` |
| Camera, input, walking, colour grade, game loop | `src/main.js` |
| Highlight glow, path-finding, modelling, textures | `src/glow.js`, `nav.js`, `build.js`, `textures.js` |

Step-by-step guides: **`docs/MAKING-A-GAME.md`** (new game, room, object, item, option, character),
**`docs/LOOK.md`** (style, lighting, art prompts) and **`docs/SOUND.md`** (effects, music, prompts). Read the relevant one before that kind of work.

## How it should feel

Decided with the project's owner, or carried over from Blackwood Manor. Keep to these unless asked to change them.

- A homage to the Monkey Island games: whimsical, colourful, silly, moonlit Caribbean. Borrow the mood, never their characters, names, lines or pictures.
- The hero, Tilly Bilgewater, wants to be a pirate. The evil pirate, Captain Blackgristle, is the one she has to defeat. Each act has its own island.
- The camera barely moves: a slow slide along the room, never past its ends.
- Places out of doors are joined by an island map, seen from above, with a small Tilly walking the paths. Indoors, doors lead straight from room to room.
- Click or tap looks at a thing (or goes through an open way out). Holding opens the verb coin: look, talk, use.
- The satchel is top left, and never opens by itself. Items you pick up fly into it. Drag one out to use it, and
  the satchel closes as it leaves the box.
- The highlight glows only while its button is held: no words, edges only, objects and room otherwise unchanged.
- Tilly talks in the first person: one or two short, sunny, over-confident sentences, with the joke at the end. Every object answers look,
  talk and use, and every wrong idea still gets an answer, preferably the funniest one.
- Naming Blackgristle turns the lanterns cold and green, with thunder (`fx.dread()`, or `named()` in `story.js`). That green is his alone.
- Nobody dies, and nothing is frightening. Puzzles are medium at most, daft but fair, and "What now?" always has a nudge.
- Everything must work with a mouse, with a finger on a phone, and with reduced motion.

## Things that will bite

- three.js is pinned in the import map in `index.html` and in `package.json`. Change both together.
- `k.flush(scene)` merges everything placed with the kit. Shapes added to `k` afterwards never appear.
- A map is a room with `view`, `scale`, `height` and its own `nav`. Anything new in `main.js` that assumes flat ground or the usual camera must allow for them.
- At most 16 clickable things in a room: `glow.js` has room for no more.
- Objects are merged into big meshes, so the glow finds them by position: each hotspot's `glow` box
  (`[x0, x1, y0, y1, z0, z1]`, or its click box if there is none) says which surfaces light up.
- Save data is `story.state()`, the flags in `d`, and where she stands. Her satchel follows from the flags (`when` in `ITEMS`): nothing is ever given or taken. A new flag is saved by itself, but
  the room's `show()` and `restore()` must show it, or loading and restarting leave the room wrong. Old saves must still load.
- Rooms are built on first visit (`rooms.x` builds it). Don't touch another room from an effect unless she is sure to have been there.
- `after()` timers and queued lines are dropped when she changes room. Set flags first, tell the story after.
- The order of `rooms` in `game.js` seeds each room's random details. Add new ones at the end or existing rooms change.
- The place is saved by itself after every step, under `<id>.auto`, for the title's Continue. The game can be shut in the middle of any scene, so whatever is set by then must leave a way on. `npm test -- muddle` checks.
- Buttons use `onTap` from `ui.js`, not `click`. Phones drop the click after a swipe, and a late click can land on
  whatever just appeared under the finger.
- On iPhones `innerHeight` can be wrong and the page can shift, putting touches beside what is drawn. Use `frameBox` in `main.js` for the picture's size, and keep `html` and `body` pinned.
- In shaders, clamp before `pow()`. A value a hair below zero is fine on some graphics chips and black on others.
- One absurdly bright pixel becomes a white screen through the bloom. `stage.js` guards the lit materials.
- New transparent things must go through `sortLayers` (done for everything in a room when the game starts).
- No sound can play before the first press. `audio.js` handles it: call `sound.play()` freely, and it stays quiet until then.
- Fixed times for walking should be divided by `options.pace`.

## Costs and privacy

- The owner wants image and sound costs kept sensible: ask before anything beyond a few pictures or sounds.
- Sound effects come from ElevenLabs and music from Gemini, both paid. Make each once, short, and vary it in code. See `docs/SOUND.md`.
- Art comes from paid image generation (Gemini). Prefer textures painted in code (`textures.js`), reuse what is in
  `assets/`, and make several icons in one image. See `docs/LOOK.md`.
- The repo and site are public. No keys or personal details in files.
