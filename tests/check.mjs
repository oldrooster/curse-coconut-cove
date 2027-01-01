// npm test. Several browsers at once: the rules every room must follow, then the whole game by mouse and by touch.
import assert from 'assert/strict';
import { open } from './harness.mjs';
import { ACT1, ACT2, ACT3 } from './solution.mjs';

/* ---------- True of any game built on this. Nothing here should need changing ---------- */
async function rules() {
  const g = await open({ width: 480, height: 270 });
  const wrong = await g.page.evaluate(async () => {
    const { GAME } = await import('./src/game.js'), { ITEMS } = await import('./src/story.js'), { SOUNDS, MUSIC } = await import('./src/sounds.js'), bad = [];
    for (const [id, r] of Object.entries(game.rooms)) {
      const near = Object.values(r.exits)[0] ?? { x: 0 }, from = id === GAME.start.room ? GAME.start : { x: near.x, z: -1.5 }, seen = new Set();
      for (const { userData: h } of (game.enter(id), r.hot)) {
        const at = `${id}/${h.id}`, [x, z] = h.near?.(game.world()) ?? h.stand, to = { x, z };
        if (seen.has(h.id)) bad.push(`${at}: two objects share this id`); seen.add(h.id);
        if (!r.nav.free(to.x, to.z)) bad.push(`${at}: its stand spot is inside furniture or outside the room`);
        else { const p = r.nav.path(from, to).at(-1); if (!p || Math.hypot(p.x - to.x, p.z - to.z) > .01) bad.push(`${at}: she can't walk there`); }
        if (!game.story.knows(h.id, id)) { bad.push(`${at}: nothing written for it in story.js`); continue; }
        for (const v of ['look', 'talk']) { const said = game.story.act(h.id, v); if (typeof said !== 'string' && typeof said !== 'function' && !said?.ask && !(Array.isArray(said) && said.length)) bad.push(`${at}: no "${v}" line`); }
      }
      for (const [door, x] of Object.entries(r.exits)) {
        if (!game.rooms[x.to]?.exits[x.arrive]) bad.push(`${id}: exit "${door}" leads to ${x.to}/${x.arrive}, which doesn't exist`);
        if (!seen.has(door)) bad.push(`${id}: exit "${door}" has no object to click`);
      }
    }
    for (const [id, item] of Object.entries(ITEMS)) {
      for (const k of ['name', 'noun', 'look', 'talk']) if (!item[k]) bad.push(`item ${id}: no ${k}`);
      if (!(await fetch(`assets/icons/${item.icon ?? id}.png`)).ok) bad.push(`item ${id}: no assets/icons/${item.icon ?? id}.png`);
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
// The steps are in solution.mjs, in parts that are played at the same time. Each part starts from the state the one before it must end in
const SAVE = 'curse-of-coconut-cove.save', AUTO = 'curse-of-coconut-cove.auto';
const same = (a, b) => { for (const k of Object.keys(b)) if (!['x', 'z', 'heading', 'seen', 'held', 'satchel', 'menu'].includes(k)) assert.deepEqual(a[k], b[k], k); };
const PARTS = Object.entries({ ...ACT1, ...ACT2, ...ACT3 }), order = a => a.slice().sort().join();
// Where each part begins, worked out by playing the ones before it straight from the story, without walking about
const starts = {};
async function prepare() {
  const g = await open({ width: 480, height: 270 });
  const all = await g.page.evaluate(async ({ parts, strip }) => {
    const { createStory } = await import('./src/story.js'), out = {}, bad = []; let room = 'jetty', said = [], waiting = null;
    const nothing = new Proxy({}, { get: (_, k) => k === 'id' ? room : () => {} }), fx = new Proxy({}, { get: (_, k) => k === 'room' ? () => nothing : k === 'go' ? (to => { room = to; }) : k === 'say' ? run : k === 'card' ? ((n, alt, then) => { waiting = then; }) : () => {} }), story = createStory(fx);
    function run(r) { const q = [r]; while (q.length) { const l = q.shift(); if (!l) continue; if (typeof l === 'function') q.unshift(l()); else if (Array.isArray(l)) q.unshift(...l); else if (l.ask) { const list = (typeof l.ask === 'function' ? l.ask() : l.ask).filter(Boolean), w = answers.shift(); if (!w) { bad.push(`${step}: nothing chosen from ${list.map(x => x[0]).join(' | ')}`); return; } const c = list.find(x => new RegExp(w).test(x[0])); if (!c) { bad.push(`${step}: no ${w} among ${list.map(x => x[0]).join(' | ')}`); return; } q.unshift(c[1], ...(c[2] || l.once ? [] : [l])); } else if (l.go) { const e = game.rooms[room].exits[l.go]; room = e.to; run(story.arrive(room)); } else said.push(l); if (waiting) { const w = waiting; waiting = null; w(); } } }
    let answers = [], step = ''; run(story.arrive(room)); said = [];
    for (const [name, steps] of parts) {
      out[name] = { ...story.state(), room, x: 0, z: 1, heading: 0 };
      for (const [id, verb, want, ...more] of steps) {
        step = `${name}: ${room}/${id} ${verb ?? ''}`; said = []; answers = more.filter(m => m !== 'card');
        if (id === 'end') { if (!story.over()) bad.push('it never ended'); continue; } if (id === '@') { if (room !== verb) bad.push(`${step}: in ${room} instead`); run(story.arrive(room)); continue; }
        if (!story.hint()) bad.push(`${step}: no hint`);
        if (id === '>') { run(story.act(want ?? verb, 'use')); if (room !== verb) bad.push(`${step}: still in ${room}`); continue; }
        if (id.includes('+')) { const [a, b] = id.split('+'); for (const i of [a, b]) if (!story.items().includes(i)) bad.push(`${step}: no ${i} in the satchel`); run(story.combine(a, b)); } else if (['look', 'talk', 'use', 'tap'].includes(verb)) run(story.act(id, verb)); else { if (!story.items().includes(verb)) bad.push(`${step}: no ${verb} in the satchel`); run(story.useOn(verb, id)); }
        if (!new RegExp(want).test(said.join(' '))) bad.push(`${step}: expected ${want}, heard: ${said.join(' ').slice(0, 300)}`);
      }
    }
    return { out, bad };
  }, { parts: PARTS.map(([n, s]) => [n, s.map(x => x.map(y => y instanceof RegExp ? y.source : y))]) });
  await g.close(); assert.deepEqual(all.bad, []); Object.assign(starts, all.out);
}
async function play(how, part) {
  const i = PARTS.findIndex(p => p[0] === part), g = await open(how), steps = PARTS[i][1]; await g.sim(30);
  if (i) { await g.page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify({ v: 1, when: 1, ...s })), [SAVE, starts[part]]); await g.press('#gear'); await g.press('#load'); await g.press('#load'); await g.sim(60); }
  for (const [id, verb, want, ...more] of steps) {
    const where = `${part}: ${id} ${verb ?? ''}`; try {
      if (id === 'end') { await g.wait(1800); assert.equal(await g.page.locator('#end h2').textContent(), 'The End'); await g.press('#end button'); await g.sim(60); assert.equal((await g.state()).room, 'jetty'); assert(!(await g.state()).met); continue; }
      if (id === '@') { await g.sim(120); assert.equal((await g.state()).room, verb); continue; }
      if (id === '>') { await g.tap(want ?? verb); await g.sim(60); assert.equal((await g.state()).room, verb); continue; }
      let heard = id.includes('+') ? await g.mix(...id.split('+')) : ['talk', 'use', 'look'].includes(verb) ? await g.verb(id, verb) : verb === 'tap' ? await g.tap(id) : await g.use(verb, id);
      for (const m of more) if (m === 'card') { await g.wait(700); await g.press('#card'); await g.sim(); heard += ' ' + await g.said(); } else heard += ' ' + await g.pick(m);
      assert.match(heard, want); if (!id.includes('+')) assert.equal((await g.state()).satchel, false, 'the satchel must not open by itself');
    } catch (e) { e.stack = `${where}: ${e.stack}`; await g.shot(`shots/failed-${how.touch ? 'touch' : 'mouse'}-${part}.png`); throw e; }
  }
  if (PARTS[i + 1]) { const s = await g.state(), want = starts[PARTS[i + 1][0]]; for (const k of Object.keys(want)) if (!['x', 'z', 'heading', 'seen'].includes(k)) assert.deepEqual(s[k], want[k], `${part} ended with a different ${k}`); }
  assert.deepEqual(g.problems, []); await g.close();
}

// Players who try anything in any order, and now and then shut the game in the middle of a sentence. Every one of them must be able to finish
// Half of what they do is on the right lines, or this would take all day
async function muddle(seed) {
  const g = await open({ width: 480, height: 270 });
  const bad = await g.page.evaluate(async ([seed, tips, words]) => {
    const { createStory, ITEMS, VOICES } = await import('./src/story.js'), { GAME } = await import('./src/game.js'), bad = new Set(), rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, any = a => a[rnd() * a.length | 0];
    for (const r of Object.keys(GAME.rooms)) game.rooms[r]; const stuck = [], steps = [];
    for (let n = 0; n < 6; n++) {
      let room = 'jetty', at = '', quit = false, wait = null, lines = 0; const nothing = new Proxy({}, { get: (_, k) => k === 'id' ? room : () => {} }), fx = new Proxy({}, { get: (_, k) => k === 'room' ? () => nothing : k === 'go' ? (to => { if (!game.rooms[to]) bad.add(`${at}: goes to ${to}`); room = to; }) : k === 'say' ? run : k === 'card' ? ((n, alt, then) => { wait = then; }) : () => {} });
      let story = createStory(fx);
      function run(r) { const q = [r]; while (q.length) { if (rnd() < .012) { quit = true; return; } const l = q.shift(); if (l === undefined || l === null || l === '') continue; if (typeof l === 'function') { const was = room, v = l(); if (room !== was) { run(story.arrive(room)); return; } q.unshift(v); } else if (Array.isArray(l)) q.unshift(...l); else if (l.ask) { const list = (typeof l.ask === 'function' ? l.ask() : l.ask).filter(Boolean); if (!list.length || list.length > 7) bad.add(`${at}: ${list.length} things to say`); const good = list.filter(x => words.some(w => new RegExp(w).test(x[0]))), c = good.length && rnd() < .5 ? any(good) : any(list); if (!c) return; q.unshift(c[1], ...(c[2] || l.once ? [] : [l])); if (++lines > 400) return; } else if (l.go) { const e = game.rooms[room].exits[l.go]; if (!e) { bad.add(`${at}: no exit ${l.go}`); return; } room = e.to; run(story.arrive(room)); return; } else { if (typeof l !== 'string') bad.add(`${at}: said ${JSON.stringify(l)}`); else { const w = l.match(/^@(\w+) /)?.[1]; if (w && !VOICES[w] || /undefined|\[object|NaN|=>/.test(l) || /^@(?!\w+ )/.test(l)) bad.add(`${at}: “${l}”`); } } if (wait) { const w = wait; wait = null; w(); } } }
      let i = 0; for (; i < 100000 && !story.over(); i++) {
        if (quit) { const s = JSON.parse(JSON.stringify(story.state())); quit = false; wait = null; story = createStory(fx); story.restore(s); run(story.arrive(room)); continue; }
        lines = 0; const s = story.state(), hot = game.rooms[room].hot.map(h => h.userData).filter(h => !h.when || h.when(s)), h = any(hot), items = story.items(), what = rnd(); if (!hot.length) { bad.add(`${room} is empty`); break; }
        at = `${room}/${h.id}`; if (!story.hint()) bad.add(`no hint in ${room} with ${JSON.stringify(s)}`);
        const tip = rnd() < .5 && any(tips.filter(([i, v]) => hot.some(h => h.id === i) && (['use', 'talk', 'tap'].includes(v) || items.includes(v)))), can = tip || rnd() < .1 && tips.filter(([i]) => i.includes('+') && i.split('+').every(x => items.includes(x))).map(([i]) => i)[0];
        if (typeof can === 'string') run(story.combine(...can.split('+'))); else if (can) { at = `${room}/${can}`; run(['use', 'talk', 'tap'].includes(can[1]) ? story.act(...can) : story.useOn(can[1], can[0])); } else if (what < .5) { const v = any(['tap', 'use', 'talk', 'look']); at += ' ' + v; const r = story.act(h.id, v); if (!r) bad.add(`${at}: nothing`); run(r); } else if (what < .9 && items.length) { const t = any(items); at += ' ' + t; const r = story.useOn(t, h.id); if (!r) bad.add(`${at}: nothing`); run(r); } else if (items.length > 1) { const a = any(items), b = any(items.filter(x => x !== a)); at = `${a}+${b}`; run(story.combine(a, b)); run(story.item(a, any(['look', 'talk']))); }
      }
      steps.push(i); if (!story.over()) stuck.push(`stuck in ${room}: ${story.hint()} ${JSON.stringify(story.state())}`);
    }
    return { bad: [...bad], stuck, steps };
  }, [seed, PARTS.flatMap(([, s]) => s.map(x => [x[0], x[1]])).concat([['gristlenut', 'talk'], ['dusty', 'talk'], ['lumley', 'talk']]), PARTS.flatMap(([, s]) => s.flatMap(x => x.slice(3).filter(w => w.source).map(w => w.source)))]);
  await g.close(); assert.deepEqual([bad.bad.slice(0, 25), bad.stuck], [[], []]); return bad.steps;
}

// Saving, loading, restarting and options. Opening the options must not nudge one of them. Restart asks first. Load survives a reload
async function menus(how) {
  const g = await open(how); await g.sim(30); const fresh = await g.state(), has = async id => (await g.state()).items.includes(id);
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
  await g.sim(30); assert.match(await hint(), /harbour office/); await g.verb('barrel', 'use'); await g.use('herring', 'pelican'); assert.match(await g.use('stamp', 'harbourmaster'), /Papers first/);
  await g.verb('harbourmaster', 'talk'); assert.match(await hint(), /They should meet/); await g.use('stamp', 'harbourmaster'); assert.match(await hint(), /slot/);
  await g.use('permit', 'gate'); assert.match(await hint(), /shipyard/); assert.deepEqual(g.problems, []); await g.close();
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
const jobs = { rules, title: () => title(PHONE), sideways: landscape, menus: () => menus(PC), wander, muddle: () => muddle(7), muddle2: () => muddle(4242), ...Object.fromEntries(PARTS.flatMap(([p]) => [[`mouse-${p}`, () => play(PC, p)], [`touch-${p}`, () => play(PHONE, p)]])) };
const only = process.argv.slice(2), names = Object.keys(jobs).filter(n => !only.length || only.includes(n)); // npm test -- mouse-isle menus
if (!names.length) { console.log(`No such test. There are: ${Object.keys(jobs).join(', ')}`); process.exit(1); }
const plays = names.some(n => /^(mouse|touch)-/.test(n)), results = new Map(), go = async n => { const t = Date.now(); let error; try { if (n === 'story') await prepare(); else await jobs[n](); } catch (e) { error = e; } results.set(n, error); console.log(error ? 'FAIL' : 'ok  ', n, `${((Date.now() - t) / 1000).toFixed(0)}s`, error?.stack ?? ''); };
if (plays) await go('story'); // the solution must work on paper before anybody walks it
// Four at a time: any more and they slow one another down. The long ones go first
const waiting = names.filter(n => !(results.get('story') && /^(mouse|touch)-/.test(n))).sort((a, b) => /-/.test(b) - /-/.test(a));
await Promise.all([0, 1, 2, 3].map(async () => { while (waiting.length) await go(waiting.shift()); }));
process.exit([...results.values()].some(Boolean) ? 1 : 0);
