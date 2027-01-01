# The look

A pop-up pirate storybook by moonlight: crooked boards, curling clouds, chunky toy-like people, and nothing quite level.
Teal and violet night against amber lanterns, with one or two hot reds. It should feel warm, silly and a little bit magical, never grim.

It is a homage to the pirate adventure games of the 1990s. Borrow the mood, never their characters, names, lines or pictures.

## Light

Most of the look is light, not detail. Each room has:

- a generous violet-blue `HemisphereLight`. Night here is a colour, not darkness;
- **one** moon or strong beam that casts shadows;
- warm `lamp`s beside every visible flame (`lantern()` does both). Something that glows but lights nothing looks fake;
- one place the eye goes first. On the jetty it is the lit hatch.

The hero has a soft light that follows her, so she stays readable everywhere. Shadow-casting lights are the main cost on phones: two a room at most.

`shade()` under every piece of furniture, or it floats. Dark leaves near the camera add depth, but keep them away from things to click.

**Blackgristle is green.** His lantern, his cabin, and the lamps when he is named (`chill`). Keep that sickly green for him and his curse alone.

## Shape

Tilt things: signs, roofs, posts and boards a degree or three, each its own way. Big heads, big hats, small feet. Cursed people are coconuts with eyebrows.
Signs are painted with `T.sign()` in Pirata One, and every sign is a chance for a joke.

## Finish

Set in `main.js`: exposure, gentle bloom, then a grade with richer colour, grain and a soft vignette.
Changing three.js versions has shifted bloom and shadows before. Compare `npm run shots` before and after.

## Texture and art

Painted in code in `textures.js` where possible: wood, boards, stone, signs, palm leaves, coconut husk.

Generated with Gemini (`gemini-3.1-flash-image`) where a painter's hand matters. Eleven images so far: three skies (`sky.jpg`, `dusk.jpg`, `storm.jpg`), the captain on `poster.jpg`, three full-screen cards (`map.jpg`, `cursed.jpg`, `ending.jpg`), and four sheets of icons.
(`floor.jpg` came with the scaffold.) To add a picture, put it in `assets/` as a JPEG and add its name to `loadArt` in `textures.js`.

Every prompt began with the same style, so that they match:

> Hand-painted background and prop art for a whimsical 1990s cartoon pirate comedy adventure game: bold crooked exaggerated shapes, rich painterly gouache brushwork, deep teal, violet and indigo night with warm amber lantern light.

- **Backdrop** (4:1, 2K): "Very wide panoramic backdrop, *[place, sky, what is where]*. A perfectly straight level sea horizon runs the full width very low in the picture, about one tenth up from the bottom edge. No foreground, no people, no text, no border, no frame."
  One backdrop can serve a whole island: slide it with `across` in `createShore`.
- **Portrait** (3:4): "Portrait for a pirate poster, filling the whole image edge to edge, no frame, no text, no signature. *[Who, clothes, mood]*. Head centred in the upper half. *[Background]*." Lettering is added afterwards, never by the model.
- **Icons** (16:9, eight at once, then cut up): "Sprite sheet of eight game icons in an exact 4 columns by 2 rows grid, each centred and filling about 70 percent of its cell, on a perfectly uniform pure black background, no grid lines, no text, no letters, no frames. Hand-painted whimsical cartoon pirate adventure game style, bold chunky crooked readable silhouettes, rich saturated colour, warm amber rim light. Top row, left to right: *[…]*. Bottom row: *[…]*."

**Keeping a face the same:** send Gemini `poster.jpg` along with the prompt whenever Blackgristle is painted again, or a screenshot of Tilly.
A painting shown full screen with `card()` costs less than modelling a scene that is seen once.

## On screen

Pirata One for the title and signs, IM Fell English for everything said. Warm cream on dark wood, brass edges. Few words. Controls sit in the corners and stay out of the room.
Finger targets are at least 54 px, and the text option must not push anything off a 390 px wide screen.
