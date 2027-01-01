// npm run shots. Pictures of every room, left to right, plain and with the glow, into shots/.
//   npm run shots -- jetty        just one room
//   npm run shots -- jetty phone  at phone size
import { open } from './harness.mjs';

const args = process.argv.slice(2), phone = args.includes('phone'), only = args.filter(a => a !== 'phone');
// The rooms are shared out between a few browsers, so this takes about a minute at most
async function some(n, of) {
  const g = await open(phone ? { touch: true, width: 390, height: 780 } : {});
  await g.page.evaluate(() => { document.getElementById('hint').style.display = 'none'; });
  const rooms = (await g.page.evaluate(() => Object.keys(game.rooms))).filter(r => !only.length || only.includes(r)).filter((r, i) => i % of === n);
for (const room of rooms) {
  for (const [i, f] of [.08, .5, .92].entries()) {
    await g.page.evaluate(([room, f]) => {
      if (room !== game.room.id || !game.shown) { game.enter(room); game.shown = true; }
      const { x0, x1 } = game.room.bounds, x = x0 + (x1 - x0) * f; // the nearest clear floor to that spot
      const p = [0, .3, -.3, .6, -.6, 1, -1].map(d => x + d).find(x => game.nav.free(x, .8)) ?? x;
      game.hero.pos.set(p, 0, .8); for (let i = 0; i < 200; i++) game.step(1 / 30);
    }, [room, f]);
    await g.shot(`shots/${room}-${i + 1}.png`);
    await g.page.evaluate(() => { game.ui.highlight(true); for (let i = 0; i < 20; i++) game.step(1 / 30); }); await g.shot(`shots/${room}-${i + 1}-glow.png`);
    await g.page.evaluate(() => { game.ui.highlight(false); for (let i = 0; i < 20; i++) game.step(1 / 30); });
  }
}
  if (g.problems.length) console.log(g.problems.join('\n'));
  await g.close();
}
await Promise.all([0, 1, 2].map(n => some(n, only.length === 1 ? 1 : 3)).slice(0, only.length === 1 ? 1 : 3));
console.log('Pictures are in shots/');
