// Opens the game in a real browser and gives tests hands to play it with. See docs/TESTING.md.
import fs from 'fs'; import http from 'http'; import path from 'path';
import { createRequire } from 'module'; import { execSync } from 'child_process';

const root = path.resolve(import.meta.dirname, '..'), require = createRequire(import.meta.url);
function playwright() {
  try { return require('playwright'); } catch { /* perhaps installed globally */ }
  try { return require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); } catch { throw new Error('Run "npm install" and "npx playwright install chromium" first'); }
}
const CLOUD = '/opt/pw-browsers/chromium'; // where Claude Code's cloud machines keep it
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg' };

export async function open({ touch = false, width = 1280, height = 720, live = false } = {}) {
  const srv = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mime[path.extname(f)] ?? 'text/plain' }); r.end(d); });
  });
  await new Promise(r => srv.listen(0, r));
  const browser = await playwright().chromium.launch({ executablePath: fs.existsSync(CLOUD) ? CLOUD : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ hasTouch: touch, isMobile: touch, viewport: { width, height } }), page = await ctx.newPage(), problems = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels|net::ERR_FAILED|Canvas2D/.test(m.text())) problems.push(m.text().slice(0, 600)); });
  page.on('pageerror', e => problems.push(e.stack));
  // Use the npm copy of three.js when there is one, so tests work offline. Fonts don't matter here
  const local = path.join(root, 'node_modules/three'), have = fs.existsSync(local) && JSON.parse(fs.readFileSync(`${local}/package.json`)).version;
  await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => {
    const [, v, file] = r.request().url().match(/three@([\d.]+)(.*)/);
    return v === have ? r.fulfill({ path: local + file, contentType: 'text/javascript' }) : r.continue();
  });
  await page.route('https://fonts.*/**', r => r.abort());
  const start = async () => {
    if (live) return page.waitForFunction(() => document.getElementById('begin').offsetParent, null, { timeout: 30000 }); // stops at the title, like the real thing
    await page.waitForFunction(() => document.getElementById('veil').classList.contains('off') || /could not/.test(document.getElementById('status').textContent), null, { timeout: 60000 });
    const failed = await page.evaluate(() => document.getElementById('veil').classList.contains('off') ? '' : document.getElementById('status').textContent);
    if (failed) throw new Error([failed, ...problems].join('\n'));
    await page.addStyleTag({ content: '#veil{display:none!important}' });
  };
  await page.goto(`http://localhost:${srv.address().port}/${live ? '' : '#debug'}`); await start();

  const cdp = await ctx.newCDPSession(page), finger = (type, ...pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt.length ? [{ x: pt[0], y: pt[1] }] : [] });
  const g = {
    page, problems, touch, width, height,
    wait: ms => page.waitForTimeout(ms),
    async down(x, y) { if (touch) await finger('touchStart', x, y); else { await page.mouse.move(x, y); await page.mouse.down(); } },
    move: (x, y) => touch ? finger('touchMove', x, y) : page.mouse.move(x, y),
    up: () => touch ? finger('touchEnd') : page.mouse.up(),
    // With #debug the game only moves when told to. This plays n frames at 30 a second, as fast as it can
    // Then on until everyone has finished talking, or asks her something
    sim: (n = 300) => page.evaluate(n => { for (let i = 0; i < n; i++) game.step(1 / 30); for (let i = 0; i < 9000 && (game.queue.length || game.trip) && !game.asking; i++) game.step(1 / 30); }, n),
    // Everything said since it was last asked
    said: () => page.evaluate(() => game.log.splice(0).join(' ')),
    line: () => page.evaluate(() => document.getElementById('line').textContent),
    state: () => page.evaluate(() => ({ ...game.snapshot(), items: [...game.ui.items], held: game.ui.held, satchel: game.ui.open, menu: game.menu.open })),
    async centre(sel) { const at = page.locator(sel); await at.evaluate(e => e.scrollIntoView({ block: 'nearest' }), null, { timeout: 5000 }); const r = await at.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; },
    async press(sel) { await g.down(...await g.centre(sel)); await g.up(); await g.wait(60); },
    // Where an object is on screen, walking towards it until it can be seen
    async find(id) {
      for (let i = 0; i < 16; i++) {
        await g.sim(100);
        const [x, y] = await page.evaluate(id => { const m = game.room.hot.find(m => m.userData.id === id); if (!m) throw new Error(`no object "${id}" in this room`); const v = m.position.clone().project(game.camera); const r = game.renderer.domElement.getBoundingClientRect(); return [r.x + (v.x + 1) / 2 * r.width, r.y + (1 - v.y) / 2 * r.height]; }, id);
        if (x > 40 && x < width - 40) return [x, y];
        await g.down(x > width / 2 ? width - 30 : 30, height * .93); await g.up(); await g.sim(120);
      }
      throw new Error(`could not get "${id}" on screen`);
    },
    async tap(id) { await g.down(...await g.find(id)); await g.up(); await g.said(); await g.sim(); return g.said(); },
    async verb(id, verb) { await g.down(...await g.find(id)); await g.wait(520); await g.move(...await g.centre(`#coin [data-verb=${verb}]`)); await g.up(); await g.said(); await g.sim(); return g.said(); },
    // Choose what to say, by a few of its words
    async pick(words) { const i = await page.evaluate(w => [...document.querySelectorAll('#ask button')].findIndex(b => new RegExp(w).test(b.textContent)), words.source); if (i < 0) throw new Error(`nothing like ${words} to say. There is: ${await page.evaluate(() => [...document.querySelectorAll('#ask button')].map(b => b.textContent).join(' | '))}`); await g.wait(280); await g.press(`#ask button >> nth=${i}`); await g.sim(30); return g.said(); },
    // Use one item on another, in the satchel
    async mix(a, b) { await page.waitForFunction(() => !document.querySelector('.fly')); for (const i of [a, b]) { if (!(await g.state()).satchel) await g.press('#bag'); await g.press(`#slots [data-id=${i}]`); } await g.sim(); return g.said(); },
    // Drag an item out of the satchel onto an object
    async use(item, id) {
      const to = await g.find(id); await page.waitForFunction(() => !document.querySelector('.fly')); if (!(await g.state()).satchel) await g.press('#bag');
      const [x, y] = await g.centre(`#slots [data-id=${item}]`); await g.down(x, y);
      for (let i = 1; i <= 6; i++) await g.move(x + (to[0] - x) * i / 6, y + (to[1] - y) * i / 6);
      await g.up(); await g.said(); await g.sim(); return g.said();
    },
    async shot(file) { await page.evaluate(() => window.game?.draw()); fs.mkdirSync(path.dirname(file), { recursive: true }); await page.screenshot({ path: file, timeout: 60000 }); },
    async reload() { await page.reload(); await start(); await listen(); },
    async close() { await browser.close(); srv.close(); },
  };
  const listen = () => live ? 0 : page.evaluate(() => { game.log = []; const line = game.ui.line.bind(game.ui); game.ui.line = (t, who) => { if (t) game.log.push(t); line(t, who); }; });
  await listen();
  return g;
}
