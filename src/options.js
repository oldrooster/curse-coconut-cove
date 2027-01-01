// Player options, kept in the browser apart from the saved game, so loading or restarting leaves them alone.
// To add one: add a line here, then read options.<id> wherever it matters. The menu builds itself from this list.
import { GAME } from './game.js';

const times = v => `${+v.toFixed(2)}×`, percent = v => `${Math.round(v * 100)}%`;
export const OPTIONS = [
  { id: 'pace', name: 'Walking speed', min: .75, max: 3, step: .25, initial: 1, show: times },
  { id: 'music', name: 'Music', min: 0, max: 1, step: .1, initial: .7, show: percent },
  { id: 'effects', name: 'Sound effects', min: 0, max: 1, step: .1, initial: 1, show: percent },
  { id: 'reading', name: 'Time to read', min: .5, max: 3, step: .25, initial: 1, show: times, sample: true },
  { id: 'text', name: 'Text size', min: .8, max: 1.5, step: .1, initial: 1, show: percent, sample: true },
  { id: 'brightness', name: 'Brightness', min: .7, max: 1.8, step: .1, initial: 1, show: percent },
  { id: 'steady', name: 'Keep the camera steady', initial: matchMedia('(prefers-reduced-motion:reduce)').matches },
];

const SLOT = `${GAME.id}.options`;
export const options = Object.fromEntries(OPTIONS.map(o => [o.id, o.initial]));

export function setOption(o, value) {
  if (typeof o.initial === 'boolean') { if (typeof value === 'boolean') options[o.id] = value; }
  else if (Number.isFinite(value)) options[o.id] = Math.min(o.max, Math.max(o.min, value));
}
try { const kept = JSON.parse(localStorage.getItem(SLOT)) ?? {}; for (const o of OPTIONS) setOption(o, kept[o.id]); } catch { /* start with the usual ones */ }
export function keepOptions() { try { localStorage.setItem(SLOT, JSON.stringify(options)); } catch { /* they last until the page closes */ } }
