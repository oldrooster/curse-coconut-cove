// The settings menu: save, load, restart and the player's options. One saved game, kept in this browser.
import { GAME } from './game.js';
import { OPTIONS, options, setOption, keepOptions } from './options.js';
import { onTap } from './ui.js';

const $ = id => document.getElementById(id), SLOT = `${GAME.id}.save`;

function read() {
  try { const s = JSON.parse(localStorage.getItem(SLOT)); return s?.v === 1 ? s : null; } catch { return null; }
}

export class Menu {
  // snapshot() describes the game as it stands; restore(state) goes back to one; fresh is the state at the start;
  // onOption(option) follows every change to an option
  constructor({ snapshot, restore, fresh, onOption, onHint }) {
    this.armed = null; this.onOption = onOption; this.buildOptions();
    onTap($('gear'), () => this.show($('menu').hidden));
    onTap($('save'), () => {
      this.arm(null); let ok = true;
      try { localStorage.setItem(SLOT, JSON.stringify({ v: 1, when: Date.now(), ...snapshot() })); } catch { ok = false; }
      this.draw(); $('saveText').textContent = ok ? 'Saved' : 'This browser won’t let the game save';
    });
    onTap($('nudge'), () => { this.show(false); onHint(); });
    // These two throw away where you are, so they ask first
    onTap($('load'), () => { const s = read(); if (s && this.arm('load')) { this.show(false); restore(s); } });
    onTap($('restart'), () => { if (this.arm('restart')) { this.show(false); restore(fresh); } });
    // Pressing anywhere else closes the menu, and does nothing more
    addEventListener('pointerdown', e => { if (this.open && !e.target.closest('#menu,#gear')) { this.show(false); if (e.target.tagName === 'CANVAS') this.swallow = e.timeStamp; } }, true);
  }
  buildOptions() {
    this.rows = OPTIONS.map(o => {
      const row = document.createElement('label'), input = document.createElement('input'), out = document.createElement('output'), flag = !o.show;
      row.className = flag ? 'flag' : 'slide'; input.id = `opt-${o.id}`; input.type = flag ? 'checkbox' : 'range'; row.append(o.name, out, input);
      if (!flag) Object.assign(input, { min: o.min, max: o.max, step: o.step });
      const draw = () => { if (flag) input.checked = options[o.id]; else { input.value = options[o.id]; out.textContent = o.show(options[o.id]); input.setAttribute('aria-valuetext', out.textContent); } };
      input.addEventListener('input', () => { setOption(o, flag ? input.checked : +input.value); draw(); keepOptions(); this.onOption(o); });
      $('optionRows').append(row); draw(); return draw;
    });
    onTap($('options'), () => this.page(true)); onTap($('back'), () => this.page(false));
    onTap($('usual'), () => { for (const o of OPTIONS) setOption(o, o.initial); for (const draw of this.rows) draw(); keepOptions(); this.onOption(null); });
    // Phones that can't do this (iPhones) don't get the button
    const full = $('full'), name = () => { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; };
    full.hidden = !document.fullscreenEnabled; name(); document.addEventListener('fullscreenchange', name);
    onTap(full, () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => {}); });
  }
  page(opts) { $('menuMain').hidden = opts; $('menuOptions').hidden = !opts; this.arm(null); $(opts ? 'back' : 'options').focus({ preventScroll: true }); $('menu').scrollTop = 0; }
  get open() { return !$('menu').hidden; }
  show(on) { $('menu').hidden = !on; $('gear').setAttribute('aria-expanded', on); this.arm(null); $('menuMain').hidden = false; $('menuOptions').hidden = true; if (on) this.draw(); }
  arm(which) { // true on the second press
    const sure = !!which && this.armed === which; this.armed = sure ? null : which;
    for (const id of ['load', 'restart']) $(id).classList.toggle('sure', this.armed === id);
    if (!sure) this.draw(); return sure;
  }
  draw() {
    const s = read(), ask = 'Press again to lose unsaved progress';
    $('saveText').textContent = s ? 'Replaces your last save' : 'Keep your place in this browser';
    $('load').disabled = !s;
    $('loadText').textContent = this.armed === 'load' ? ask : s ? `${GAME.rooms[s.room]?.name ?? 'Somewhere'}, ${new Date(s.when).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : 'Nothing saved yet';
    $('restartText').textContent = this.armed === 'restart' ? ask : 'Back to the beginning. Your save is kept';
  }
}
