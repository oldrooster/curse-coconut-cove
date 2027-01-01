// Everything drawn over the room: verb coin, inventory, highlight button, labels and spoken lines.
import { ITEMS, VOICES } from './story.js';

const $ = id => document.getElementById(id);
const icon = n => new URL(`../assets/icons/${ITEMS[n]?.icon ?? n}.png`, import.meta.url).href;
const HOLD = 380, SLOP = 14;

// Buttons act as the finger lifts: browsers can swallow the click that follows a swipe. A click on its own is the keyboard.
export function onTap(el, fn) {
  let last = -1e9;
  el.addEventListener('pointerup', e => { if (e.button || el.disabled || !el.contains(document.elementFromPoint(e.clientX, e.clientY))) return; last = e.timeStamp; fn(); });
  el.addEventListener('click', e => { if (e.timeStamp - last > 700) fn(); });
  // No click after a touch: it would land on whatever fn() has just put under the finger
  el.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); });
}

export class UI {
  // onVerb(target, verb): target is { hot } or { item }.  onItem(id): an item was tapped in the satchel.
  // onDrag(point, raised) and onDrop(point, raised): an item is over, or let go over, the room.  onLand(): an item reached the satchel.
  constructor({ onVerb, onItem, onDrag, onDrop, onLand }) {
    Object.assign(this, { onVerb, onItem, onDrag, onDrop, onLand });
    onTap($('card'), () => this.shut?.());
    this.items = []; this.flying = new Set(); this.held = null; this.target = null; this.lit = false;

    this.verbs = [...document.querySelectorAll('#coin button')];
    for (const b of this.verbs) {
      b.querySelector('img').src = icon(b.dataset.verb);
      b.addEventListener('click', () => this.choose(b.dataset.verb));
      b.addEventListener('focus', () => this.aim(b)); b.addEventListener('pointerenter', () => this.aim(b)); b.addEventListener('pointerleave', () => this.aim(null));
    }
    // Hold, slide to a verb and let go; or let go in the middle and pick one at leisure
    addEventListener('pointermove', e => {
      if (this.target && this.dragging) this.aim(this.verbAt(e));
      if (this.held && !this.drag) this.follow(e);
    });
    addEventListener('pointerup', e => {
      if (!this.target || !this.dragging) return;
      this.dragging = false; const b = this.verbAt(e); if (b) this.choose(b.dataset.verb);
    });
    addEventListener('pointercancel', () => { this.dragging = false; });
    addEventListener('pointerdown', e => { if (this.target && !e.target.closest('#coin')) { this.closeCoin(); this.swallow = e.timeStamp; } }, true);
    addEventListener('contextmenu', e => e.preventDefault());

    this.tapped = -1e9; onTap($('bag'), () => { if (!this.drag) this.showBag(!this.open); });
    // Glows only while held, by finger, mouse or key
    const spot = $('spot'), off = () => this.highlight(false);
    spot.addEventListener('pointerdown', e => { if (e.button === 0) { spot.setPointerCapture(e.pointerId); this.highlight(true); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) spot.addEventListener(n, off);
    spot.addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Enter') this.highlight(true); });
    for (const id in ITEMS) new Image().src = icon(id); // ready before they're needed
    this.drawTray();
  }

  /* ---------- Pointer: a tap, or a hold that opens the coin ---------- */
  press(e, onTap, onHold) {
    clearTimeout(this.timer); this.pressed = null;
    if (e.button === 2) return onHold(e);
    const p = this.pressed = { id: e.pointerId, x: e.clientX, y: e.clientY };
    const end = fire => { clearTimeout(this.timer); this.pressed = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', stop); if (fire) onTap(e); };
    const move = m => { if (m.pointerId === p.id && Math.hypot(m.clientX - p.x, m.clientY - p.y) > SLOP) clearTimeout(this.timer); };
    const up = m => { if (m.pointerId === p.id) end(true); }, stop = m => { if (m.pointerId === p.id) end(false); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', stop);
    this.timer = setTimeout(() => { end(false); onHold(e); this.dragging = true; }, HOLD);
  }

  /* ---------- Verb coin ---------- */
  openCoin(target, x, y) {
    this.target = target; this.dragging = false; this.from = { x, y }; this.label(null);
    const c = $('coin'), r = 116; c.hidden = false;
    c.style.left = `${Math.min(Math.max(x, r), innerWidth - r)}px`; c.style.top = `${Math.min(Math.max(y, r), innerHeight - r)}px`;
    this.coinName = target.hot?.name ?? ITEMS[target.item].name; this.aim(null);
    $('hint').classList.add('off');
  }
  closeCoin() { this.target = null; this.dragging = false; $('coin').hidden = true; }
  verbAt(e) { // ignored until the finger really moves, as the coin may open under it near a screen edge
    if (Math.hypot(e.clientX - this.from.x, e.clientY - this.from.y) < SLOP) return null;
    return document.elementFromPoint(e.clientX, e.clientY)?.closest('#coin button') ?? null;
  }
  aim(b) {
    for (const v of this.verbs) v.classList.toggle('aim', v === b);
    $('coinName').textContent = b ? `${b.textContent.trim()}` : this.coinName;
  }
  choose(verb) { const t = this.target; if (!t) return; this.closeCoin(); this.onVerb(t, verb); }

  /* ---------- Inventory ---------- */
  // The item flies from a point on screen into the satchel button, or into its slot if the satchel is open
  give(id, from) {
    this.items.push(id); this.flying.add(id); this.drawTray();
    const el = new Image(), slot = () => $('slots').querySelector(`[data-id=${id}]`); el.src = icon(id); el.alt = ''; el.className = 'fly';
    const goal = this.open ? slot() : $('bag'), r = goal.getBoundingClientRect(), to = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    const land = () => {
      if (!this.flying.delete(id)) return;
      this.onLand?.(); el.remove(); slot()?.classList.remove('coming');
      this.bounce(this.open ? slot() : $('bag'));
    };
    if (matchMedia('(prefers-reduced-motion:reduce)').matches || !el.animate) return land();
    const at = (x, y, s, turn = 0) => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${s}) rotate(${turn}deg)`;
    const up = Math.max(60, from.y - 56), bend = { x: from.x + (to.x - from.x) * .35, y: Math.min(up, to.y) - 40 }; // lifts, then curves over
    const frames = [{ offset: 0, opacity: 0, transform: at(from.x, from.y, .35) }, { offset: .16, opacity: 1, transform: at(from.x, up, 1.12), easing: 'ease-out' }, { offset: .34, opacity: 1, transform: at(from.x, up, 1) }];
    for (let i = 1; i <= 20; i++) {
      const k = (i / 20) ** 1.7, j = 1 - k; // gathers speed as it goes
      frames.push({ offset: .34 + i / 20 * .66, opacity: 1, transform: at(j * j * from.x + 2 * j * k * bend.x + k * k * to.x, j * j * up + 2 * j * k * bend.y + k * k * to.y, 1 - .62 * k, 14 * Math.sin(k * Math.PI)) });
    }
    document.body.append(el);
    const a = el.animate(frames, { duration: 1150, fill: 'forwards' }); a.onfinish = a.oncancel = land;
  }
  restore(items) { // a loaded game: no flights, no fuss
    for (const el of document.querySelectorAll('.fly')) { for (const a of el.getAnimations()) { a.onfinish = a.oncancel = null; a.cancel(); } el.remove(); }
    this.flying.clear(); this.closeCoin(); this.label(null); this.items = [...items]; this.showBag(false); this.drawTray();
  }
  bounce(el) { el?.classList.add('fresh'); setTimeout(() => el?.classList.remove('fresh'), 700); }
  get open() { return !$('tray').hidden && !$('tray').classList.contains('tucked'); }
  lose(id) { this.items = this.items.filter(i => i !== id); if (this.held === id) this.hold(null); this.drawTray(); }
  showBag(on) { $('tray').hidden = !on; $('bag').setAttribute('aria-expanded', on); if (!on) this.hold(null); }
  hold(id) {
    this.held = id; const c = $('carry'); c.hidden = !id; if (id) c.src = icon(id);
    c.style.transform = 'translate(-200px,-200px)'; // hidden until the pointer moves
    for (const b of $('slots').children) b.setAttribute('aria-pressed', b.dataset.id === id);
    this.trayText();
  }
  follow(e) { if (e.pointerType !== 'touch') $('carry').style.transform = `translate(${e.clientX + 10}px,${e.clientY + 10}px)`; }
  // Dragging an item out of the satchel, which closes once the item is outside it so it can't cover anything
  startDrag(id, e) {
    const tray = $('tray'), pid = e.pointerId, touch = e.pointerType === 'touch', lift = touch ? 46 : 0; // held above a finger, to stay in view
    const points = m => [{ clientX: m.clientX, clientY: m.clientY }, { clientX: m.clientX, clientY: m.clientY - lift }];
    const inRoom = m => document.elementFromPoint(m.clientX, m.clientY)?.tagName === 'CANVAS';
    let on = false;
    const move = m => {
      if (m.pointerId !== pid) return;
      if (!on) {
        if (this.target) return stop(); // held still long enough to open the verb coin instead
        if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) <= SLOP) return;
        on = this.drag = true; tray.setPointerCapture(pid); this.hold(id); $('carry').classList.add('drag');
      }
      if (this.held !== id) return this.onDrag(null);
      $('carry').style.transform = `translate(${m.clientX}px,${m.clientY - lift}px) translate(-50%,-50%)`;
      const r = tray.getBoundingClientRect();
      if (m.clientX < r.left || m.clientX > r.right || m.clientY < r.top || m.clientY > r.bottom) { tray.classList.add('tucked'); $('bag').setAttribute('aria-expanded', false); }
      this.onDrag(...(inRoom(m) ? points(m) : [null]));
    };
    const stop = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel);
      if (!on) return;
      this.drag = false; $('carry').classList.remove('drag'); this.onDrag(null);
      if (tray.classList.contains('tucked')) { tray.hidden = true; tray.classList.remove('tucked'); }
    };
    const back = () => { if (this.held === id) { this.hold(null); if (!this.open) this.bounce($('bag')); } };
    const cancel = m => { if (m.pointerId === pid) { stop(); if (on) back(); } };
    const up = m => {
      if (m.pointerId !== pid) return;
      stop(); this.tapped = m.timeStamp;
      const other = document.elementFromPoint(m.clientX, m.clientY)?.closest('#slots button')?.dataset.id;
      if (!on) { if (!this.skip && other === id) this.onItem(id); return; }
      if (this.held !== id) return;
      if (other && other !== id) this.onItem(other); else if (!inRoom(m) || !this.onDrop(...points(m))) back();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
  }
  trayText(t) { $('trayText').textContent = t ?? (this.held ? `Use ${ITEMS[this.held].name} with…` : this.items.length ? 'Drag to use. Hold for more.' : 'Your satchel is empty.'); }
  drawTray() {
    $('slots').replaceChildren(...this.items.map(id => {
      const b = document.createElement('button'); b.dataset.id = id; b.type = 'button'; b.setAttribute('aria-pressed', this.held === id); b.setAttribute('aria-label', ITEMS[id].name);
      const im = new Image(); im.src = icon(id); im.alt = ''; im.draggable = false; b.append(im); b.classList.toggle('coming', this.flying.has(id));
      b.addEventListener('pointerdown', e => { this.skip = false; this.press(e, () => {}, () => { this.skip = true; this.openCoin({ item: id }, e.clientX, e.clientY); }); if (e.button === 0) this.startDrag(id, e); });
      b.addEventListener('click', e => { if (e.timeStamp - this.tapped > 700) this.onItem(id); });
      b.addEventListener('pointerenter', () => { if (!this.held) this.trayText(ITEMS[id].name); else if (this.held !== id) this.trayText(`Use ${ITEMS[this.held].name} with ${ITEMS[id].name}`); });
      b.addEventListener('pointerleave', () => this.trayText());
      return b;
    }));
    this.trayText();
  }

  /* ---------- Highlighting: main.js draws the glow while this is on ---------- */
  highlight(on) { this.lit = on; $('spot').classList.toggle('on', on); }

  /* ---------- Text ---------- */
  label(h, e, up = 34) {
    const l = $('label'); l.classList.toggle('on', !!h); if (!h) return;
    l.textContent = this.held ? `Use ${ITEMS[this.held].name} with ${h.name}` : h.name;
    l.style.transform = `translate(${Math.min(e.clientX + 18, innerWidth - l.offsetWidth - 12)}px,${Math.max(8, e.clientY - up)}px)`;
  }
  // who: whose voice it is, if not hers. Names and colours are VOICES in story.js
  line(text, who = '') {
    const el = $('line'), v = VOICES[who];
    if (text) { el.textContent = text; el.style.color = v?.[1] ?? ''; if (v) { const b = document.createElement('b'); b.textContent = v[0]; el.prepend(b); } }
    el.classList.toggle('on', !!text);
  }
  // Things she could say. pick(n) gets the one chosen. Nothing at all puts the list away
  choices(list, pick) {
    const c = $('ask'); c.hidden = !list; if (list) $('hint').classList.add('off'); c.replaceChildren(); if (!list) return;
    this.label(null); this.closeCoin(); this.showBag(false); const from = performance.now();
    list.forEach((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; onTap(b, () => { if (performance.now() - from > 250) pick(i); }); c.append(b); });
    c.scrollTop = 0;
  }
  // The name of an act, across the screen for a few seconds
  title(act, name) { const e = $('act'); e.replaceChildren(...[act, name].map((t, i) => Object.assign(document.createElement(i ? 'h2' : 'p'), { textContent: t }))); e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(this.act); this.act = setTimeout(() => { e.hidden = true; }, 5200); }
  // A picture held up to the whole screen until it is pressed
  card(src, alt, then) {
    const c = $('card'), im = c.querySelector('img'); im.src = src; im.alt = alt; c.hidden = false; const t = performance.now(); this.label(null); this.closeCoin();
    this.shut = () => { if (performance.now() - t < 500) return; c.hidden = true; this.shut = null; then?.(); };
  }
}
