# Testing

    npm install                       # once
    npx playwright install chromium   # once, unless a browser is already there (it is in Claude Code's cloud)
    npm test

`tests/check.mjs` runs four browsers side by side, in about three minutes. Name some to run only those: `npm test -- mouse-isle menus`.

- **rules**: true of any game made with this. Every object can be reached, has something written for it, and has a unique id in its room; exits match up;
  items have icons; the speed option works and is remembered.
- **story**: the solution in `tests/solution.mjs`, played on paper in a few seconds, with a hint at every step. Runs before any of the next.
- **mouse-…** and **touch-…**: the same solution walked through for real, in parts: `jetty1`, `town2`, `isle`, `rock`. Each part must end exactly as the next begins. A failure leaves a picture in `shots/failed-….png`.
- **muddle**, **muddle2**: twelve players who try anything on anything, in any order, and sometimes shut the game in the middle of a sentence. Every one must be able to finish. This finds dead ends, missing lines and broken conversations.
- **title**: Begin and Continue, in the game as players get it. **sideways**: a phone held sideways, where touches must land on what is drawn.
- **menus**: options, saving, loading, restarting, and mending a save that lost an item. **wander**: the jetty in the wrong order, and the hints.

When the puzzles change, change `solution.mjs`.

`npm run shots` saves pictures of every room, plain and glowing, to `shots/`. Look at them: the tests can't tell whether a room is ugly.

## Playing by script

Add `#debug` to the address and the game stops running by itself and offers `window.game`. Move time with `game.step(1/30)`, draw with `game.draw()`.
`tests/harness.mjs` wraps this:

    import { open } from './harness.mjs';
    const g = await open({ touch: true, width: 390, height: 780 });
    await g.verb('barrel', 'use');           // hold, slide to a verb, let go
    await g.use('herring', 'pelican');      // drag from the satchel
    await g.pick(/boasting match/);         // choose what to say
    await g.mix('wax', 'soot');             // one item on another
    console.log(await g.said(), await g.state());   // everything said since last asked
    await g.shot('shots/now.png'); await g.close();

`open({ live: true })` runs the ordinary loop instead, and stops at the title: `await g.press('#start')`.

To jump ahead, set the story and walk in: `game.story.restore({ ...game.story.state(), met: true, fed: true }); game.enter('jetty')`.

## What it can't tell you

The test browser draws in software. It has missed things that only showed on real graphics chips and phones, so try a real phone after changing shaders or touch handling.
