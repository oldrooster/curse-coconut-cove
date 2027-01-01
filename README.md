# Curse of Coconut Cove

Tilly Bilgewater wants to be a pirate. Captain Blackgristle wants everyone who annoys him to be a coconut. One of them is going to be disappointed.

A 3D point-and-click pirate comedy, and a fond homage to the pirate adventure games of the 1990s. Three acts on three islands, twenty-seven places to explore, island maps to walk about on, and about forty people, ghosts, plants and coconuts to talk to.
Built with [three.js](https://threejs.org), with no build step. **[Play it](https://oldrooster.github.io/curse-coconut-cove/)**

    npm start     # then open http://localhost:5173

- Click or tap the floor to walk, or an object to look at it. Arrow keys or WASD also walk.
- Hold (or right-click) on an object for the verb coin: look, talk or use.
- Hold the star button (or H) to make everything you can click glow. The satchel (I) holds what you've picked up: drag an item out onto whatever you want to use it on (or click the item, then the object).
- When there is something to choose, press an answer, or its number.
- Stuck? The gear → **What now?** gives a nudge. There is a [walkthrough](docs/WALKTHROUGH.md) too, which spoils everything.
- The gear opens settings: save, load, restart, and options for walking speed, music, sound effects, reading time, text size, brightness, camera movement and full screen. There is one save, kept in the browser, and your place is also kept as you go, so Continue picks up where you left off.

## Working on it

- [The story](docs/STORY.md): who's who and what happens (spoilers)
- [Making a game](docs/MAKING-A-GAME.md): add rooms, objects, items, puzzles and options
- [The look](docs/LOOK.md): style, lighting, and prompts for matching art
- [Sound](docs/SOUND.md): effects, music, and how to make more cheaply
- [Testing](docs/TESTING.md): `npm test` plays the whole game, `npm run shots` photographs every room
- [A room to copy](docs/room-template.js)

| File | What it holds |
| --- | --- |
| `src/game.js` | **Start here.** The rooms, the starting place, and what puzzles do to the world |
| `src/story/act1.js`, `act2.js`, `act3.js` | Every line, reaction, puzzle and hint, an act to a file |
| `src/story.js` | The items, the voices, and what runs the acts |
| `src/jetty.js`, `town.js`, `isle.js`, `rock.js`, `extras.js` | The rooms |
| `src/maps.js` | The islands from above |
| `src/people.js`, `src/props.js` | Building blocks for rooms: people, coconuts, pelicans, signs, tables, barrels, exits |
| `src/stage.js`, `src/shells.js` | What every room shares: walls, materials, doorways, candles, dust. Shells for the waterfront and for caves |
| `src/characters.js` | Tilly (walks by arithmetic, no animation files) |
| `src/sounds.js`, `src/audio.js` | The list of sounds, and what plays them |
| `src/options.js`, `src/menu.js` | The player's options, the settings menu and the saved game |
| `src/ui.js` | Verb coin, satchel, captions |
| `src/main.js` | Renderer, camera, input, walking between rooms, game loop, colour grade |
| `src/glow.js`, `src/nav.js` | The highlight glow, and finding a way round the furniture |
| `src/build.js`, `src/textures.js` | Modelling kit, and textures painted in code |
| `assets/` | Painted skies, pictures and icons, and the music, AI-generated with Gemini. Sound effects, AI-generated with ElevenLabs. Lettering in [Pirata One](assets/fonts/pirata-one-OFL.txt) |
| `tests/` | Plays the game in a real browser |

The engine comes from [Blackwood Manor](https://github.com/oldrooster/blackwood-manor).
