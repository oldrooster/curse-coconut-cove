// npm test. Several browsers at once: the rules every room must follow, then the whole game by mouse and by touch.
import assert from 'assert/strict';
import { open } from './harness.mjs';

/* ---------- True of any game built on this. Nothing here should need changing ---------- */
async function rules() {
  const g = await open({ width: 480, height: 270 });
  const wrong = await g.page.evaluate(async () => {
    const { GAME } = await import('./src/game.js'), { ITEMS } = await import('./src/story.js'), { SOUNDS, MUSIC } = await import('./src/sounds.js'), bad = [];
    for (const [id, r] of Object.entries(game.rooms)) {
      const near = Object.values(r.exits)[0] ?? { x: 0 }, from = id === GAME.start.room ? GAME.start : { x: near.x, z: -1.5 }, seen = new Set();
      for (const { userData: h } of r.hot) {
        const at = `${id}/${h.id}`, to = { x: h.stand[0], z: h.stand[1] };
        if (seen.has(h.id)) bad.push(`${at}: two objects share this id`); seen.add(h.id);
        if (!r.nav.free(to.x, to.z)) bad.push(`${at}: its stand spot is inside furniture or outside the room`);
        else { const p = r.nav.path(from, to).at(-1); if (!p || Math.hypot(p.x - to.x, p.z - to.z) > .01) bad.push(`${at}: she can't walk there`); }
        if (!game.story.knows(h.id)) { bad.push(`${at}: nothing written for it in story.js`); continue; }
        for (const v of ['look', 'talk']) { const said = game.story.act(h.id, v); if (typeof said !== 'string' && !(Array.isArray(said) && said.length)) bad.push(`${at}: no "${v}" line`); }
      }
      for (const [door, x] of Object.entries(r.exits)) {
        if (!game.rooms[x.to]?.exits[x.arrive]) bad.push(`${id}: exit "${door}" leads to ${x.to}/${x.arrive}, which doesn't exist`);
        if (!seen.has(door)) bad.push(`${id}: exit "${door}" has no object to click`);
      }
    }
    for (const [id, item] of Object.entries(ITEMS)) {
      for (const k of ['name', 'noun', 'look', 'talk']) if (!item[k]) bad.push(`item ${id}: no ${k}`);
      if (!(await fetch(`assets/icons/${id}.png`)).ok) bad.push(`item ${id}: no assets/icons/${id}.png`);
    }
    for (const f of [...Object.values(SOUNDS).flatMap(s => s.files), ...Object.keys(MUSIC.tunes)]) if (!(await fetch(`assets/sounds/${f}.mp3`)).ok) bad.push(`no assets/sounds/${f}.mp3`);
    for (const [id, r] of Object.entries(game.rooms)) for (const n of [r.floor, ...(r.sounds ?? []).map(s => s.name)]) if (n && !SOUNDS[n]) bad.push(`${id}: no sound called "${n}" in sounds.js`);
    return bad;
  });
  assert.deepEqual(wrong, []);

  await g.reload();
  // Options: kept over a reload, and speed really is speed
  const run = pace => g.page.evaluate(pace => { game.options.pace = pace; game.hero.pos.set(-3, 0, 1.6); const x = game.hero.pos.x; dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' })); for (let i = 0; i < 60; i++) game.step(1 / 60); dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight' })); return game.hero.pos.x - x; }, pace);
  const [slow, fast] = [await run(1), await run(2)]; assert(fast > slow * 1.8, `twice the pace went ${(fast / slow).toFixed(2)} times as far`);
  await g.page.evaluate(() => { const i = document.getElementById('opt-pace'); i.value = 2.5; i.dispatchEvent(new Event('input')); });
  await g.reload(); assert.equal(await g.page.evaluate(() => game.options.pace), 2.5);
  assert.deepEqual(g.problems, []); await g.close();
}

/* ---------- This game from start to finish. Rewrite this whenever the puzzles change ---------- */
// When it grows long, play it in two halves at once: have the first end in exactly the state the second starts from
const SAVE = 'curse-of-coconut-cove.save', AUTO = 'curse-of-coconut-cove.auto';
const same = (a, b) => { for (const k of Object.keys(b)) if (!['x', 'z', 'heading', 'seen'].includes(k)) assert.deepEqual(a[k], b[k], k); };
async function play(how) {
  const g = await open(how), fresh = await g.state(), has = async id => (await g.state()).items.includes(id);
  // Nothing opens the gate yet
  assert.match(await g.tap('gate'), /^Bolted/); assert.match(await g.verb('pelican', 'use'), /It pulled/);
  assert.match(await g.verb('harbourmaster', 'talk'), /You’re a coconut.*BLACKGRISTLE.*pelican has my stamp/);
  assert.match(await g.verb('harbourmaster', 'talk'), /No stamp, no permit/);

  // A fish for a stamp
  assert.match(await g.verb('barrel', 'use'), /first theft/); assert(await has('herring')); assert.match(await g.verb('barrel', 'use'), /lifestyle/);
  assert.equal((await g.state()).satchel, false, 'picking things up must not open the satchel');
  assert.match(await g.use('guide', 'pelican'), /page twelve/); assert.match(await g.use('herring', 'pelican'), /out fell a stamp/);
  assert(await has('stamp')); assert(!await has('herring'));

  // The poster is held up to the screen until it is pressed
  await g.tap('poster'); await g.wait(600); await g.press('#card'); await g.sim(); assert.match(await g.said(), /putting him right/);

  // A stamp for a permit, and a permit for a gate
  assert.match(await g.use('stamp', 'harbourmaster'), /whole career/); assert(await has('permit')); assert(!await has('stamp'));
  assert.match(await g.use('permit', 'gate'), /I’m in/); assert.deepEqual((await g.state()).items, ['guide']);
  await g.tap('gate'); await g.wait(1800); assert.equal(await g.page.locator('#end h2').textContent(), 'To be continued');
  await g.press('#end button'); await g.sim(60); same(await g.state(), fresh);
  assert.deepEqual(g.problems, []); await g.close();
}

// Saving, loading, restarting and options. Opening the options must not nudge one of them. Restart asks first. Load survives a reload
async function menus(how) {
  const g = await open(how), fresh = await g.state(), has = async id => (await g.state()).items.includes(id);
  await g.verb('barrel', 'use'); await g.use('herring', 'pelican'); assert(await has('stamp'));
  const options = () => g.page.evaluate(() => ({ ...game.options })), usual = await options();
  await g.press('#gear'); await g.press('#save'); await g.press('#gear'); const saved = await g.state();
  await g.press('#gear'); await g.press('#options'); await g.wait(400); assert.deepEqual(await options(), usual); await g.press('#gear');
  await g.press('#gear'); await g.press('#restart'); assert(await has('stamp')); await g.press('#restart'); await g.sim(60); same(await g.state(), fresh);
  assert(await g.page.evaluate(k => localStorage.getItem(k), AUTO));
  await g.reload(); await g.press('#gear'); await g.press('#load'); await g.press('#load'); await g.sim(60); same(await g.state(), saved);
  await g.wait(700); assert.equal(await g.page.evaluate(() => getComputedStyle(document.getElementById('fade')).opacity), '0', 'the screen must light up again');
  // A save from halfway through a sentence, with the stamp not yet handed over, must not leave her stuck
  await g.page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify({ v: 1, when: 1, ...s, items: ['guide'] })), [SAVE, saved]); await g.press('#gear'); await g.press('#load'); await g.press('#load'); await g.sim(60); assert(await has('stamp'));

  assert.deepEqual(g.problems, []); await g.close();
}

// Asking the pelican first is allowed: the stamp can be had before she knows what it's for, and "What now?" keeps up
async function wander() {
  const g = await open(PHONE), hint = () => g.page.evaluate(() => game.story.hint());
  assert.match(await hint(), /harbour office/); await g.verb('barrel', 'use'); await g.use('herring', 'pelican'); assert.match(await g.use('stamp', 'harbourmaster'), /Papers first/);
  await g.verb('harbourmaster', 'talk'); assert.match(await hint(), /They should meet/); await g.use('stamp', 'harbourmaster'); assert.match(await hint(), /slot/);
  await g.use('permit', 'gate'); assert.match(await hint(), /destiny/); assert.deepEqual(g.problems, []); await g.close();
}

// The title, as a player meets it: Begin works, and next time there is a Continue
async function title(how) {
  const g = await open({ ...how, live: true }); assert.equal(await g.page.locator('#carryOn').isVisible(), false);
  await g.press('#start'); await g.page.waitForFunction(() => document.getElementById('line').textContent, null, { timeout: 15000 });
  await g.press('#gear'); await g.press('#nudge'); await g.wait(300); assert(await g.line());
  await g.page.evaluate(s => { localStorage.setItem('curse-of-coconut-cove.auto', JSON.stringify(s)); }, { room: 'jetty', x: 0, z: 0, heading: 0, items: ['guide', 'stamp'], met: true, fed: true, taken: ['herring'], seen: ['jetty'] }); await g.reload(); await g.press('#carryOn');
  await g.page.waitForFunction(() => document.getElementById('veil').classList.contains('off')); assert.deepEqual(g.problems, []); await g.close();
}

// A phone on its side. Touches must land where things are drawn, even when the browser is wrong about its own height, as iPhones can be
async function landscape() {
  const g = await open({ touch: true, width: 844, height: 340 });
  await g.page.evaluate(() => { Object.defineProperty(window, 'innerHeight', { value: 410, configurable: true }); dispatchEvent(new Event('resize')); });
  assert.match(await g.tap('barrel'), /^Pickled herring/);
  for (const [sel, open] of [['#bag', 'satchel'], ['#gear', 'menu']]) { // both edges of each button, and nothing just below it
    const r = await g.page.locator(sel).boundingBox(), x = r.x + r.width / 2, tap = async y => { await g.down(x, y); await g.up(); await g.wait(60); return (await g.state())[open]; };
    assert.equal(await tap(r.y + 6), true); assert.equal(await tap(r.y + r.height - 6), false); assert.equal(await tap(r.y + r.height + 6), false);
  }
  const at = await g.page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<i style="position:absolute;top:900px">x</i>'); scrollTo(0, 80); const v = scrollY; return v; });
  assert.equal(at, 0, 'the page must not scroll'); assert.deepEqual(g.problems, []); await g.close();
}

const PC = { width: 960, height: 540 }, PHONE = { touch: true, width: 390, height: 780 };
const jobs = { rules, title: () => title(PHONE), sideways: landscape, mouse: () => play(PC), touch: () => play(PHONE), menus: () => menus(PC), wander };
const only = process.argv.slice(2), names = Object.keys(jobs).filter(n => !only.length || only.includes(n)); // npm test -- mouse menus
if (!names.length) { console.log(`No such test. There are: ${Object.keys(jobs).join(', ')}`); process.exit(1); }
const done = await Promise.allSettled(names.map(async n => { const t = Date.now(); try { await jobs[n](); } finally { jobs[n].took = ((Date.now() - t) / 1000).toFixed(0); } }));
done.forEach((r, i) => console.log(r.status === 'fulfilled' ? 'ok  ' : 'FAIL', names[i], `${jobs[names[i]].took}s`, r.reason?.stack ?? ''));
process.exit(done.every(r => r.status === 'fulfilled') ? 0 : 1);
