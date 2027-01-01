// Plays sounds.js: footsteps, one-off effects, each room's background, and music. Silent until the first press,
// because browsers insist on that. Every sound has a place in the room, so it moves as the camera does.
import { SOUNDS, MUSIC } from './sounds.js';
import { options } from './options.js';

const url = f => new URL(`../assets/sounds/${f}.mp3`, import.meta.url), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Sound {
  constructor() {
    this.ctx = null; this.clips = new Map(); this.beds = []; this.last = {}; this.heard = {}; this.musicAt = MUSIC.first; this.track = Object.keys(MUSIC.tunes)[0]; this.x = 0;
    const wake = () => {
      if (!this.ctx) this.start();
      if (this.ctx && this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
    };
    for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx?.suspend(); else this.ctx?.resume().catch(() => {}); });
  }
  start() {
    const C = window.AudioContext ?? window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(), limit = c.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = .003; limit.connect(c.destination);
    const bus = () => { const g = c.createGain(); g.gain.value = 0; g.connect(limit); return g; };
    this.fx = bus(); this.score = bus(); this.tone = c.createBiquadFilter(); this.tone.frequency.value = 16000; this.tone.connect(this.score); // tone: a chill muffles the music
    this.mix();
    for (const f of Object.values(SOUNDS).flatMap(s => s.files)) this.load(f); this.load(this.track);
  }
  load(f) {
    if (this.ctx && !this.clips.has(f)) {
      const c = this.ctx; fetch(url(f)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)).then(b => { if (!(f in MUSIC.tunes) || f === this.track) this.clips.set(f, b); }).catch(e => console.warn(`No sound "${f}":`, e.message));
    }
  }
  // Called whenever the options change. Squared, so the slider feels even
  mix() { if (this.ctx) for (const [bus, v] of [[this.fx, options.effects], [this.score, options.music]]) bus.gain.setTargetAtTime(v * v * 2, this.ctx.currentTime, .05); }

  source(file, volume, x, to = this.fx) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner?.() ?? null; s.buffer = this.clips.get(file); g.gain.value = volume;
    s.connect(g); if (p) { g.connect(p).connect(to); p.pan.value = this.pan(x); } else g.connect(to);
    return { s, g, p, x };
  }
  pan(x) { return x === undefined ? 0 : clamp((x - this.x) / 9, -.8, .8); }

  // x: where in the room. soft: 0 to 1, as if on carpet or behind something. delay: seconds
  play(name, { x, volume = 1, soft = 0, delay = 0, rate = 1 } = {}) {
    const d = SOUNDS[name], c = this.ctx; if (!d || !c || c.state !== 'running') return;
    const at = c.currentTime + delay; if (Math.abs(at - (this.last[name] ?? -1)) < .09) return;
    const choices = d.files.filter(f => this.clips.has(f)), fresh = choices.filter(f => f !== this.heard[name]), from = fresh.length ? fresh : choices; if (!from.length) return;
    const file = this.heard[name] = from[Math.floor(Math.random() * from.length)]; this.last[name] = at;
    const n = this.source(file, d.volume * volume * (1 - soft * .35), x); n.s.playbackRate.value = rate * (.96 + Math.random() * .08);
    if (soft) { const f = c.createBiquadFilter(); f.frequency.value = 5000 * (1 - soft) + 500; n.s.disconnect(); n.s.connect(f).connect(n.g); }
    n.s.start(at);
  }

  // A room's background: [{ name, x, volume, reach, every }]. reach: how far away it fades to a murmur. every: repeats on the beat instead of looping
  enter(list = [], track = Object.keys(MUSIC.tunes)[0]) {
    if (track !== this.track) { this.hushMusic(1.5); this.clips.delete(this.track); this.track = track; this.load(track); } // a tune takes a lot of memory, so only one is kept
    for (const b of this.beds) this.end(b, .8); this.beds = list.map(b => ({ ...b })); }
  // Music fades out, and stays away for a while
  hushMusic(rest = 20, fade = 1.5) { this.musicAt = rest; if (this.tune) { this.end({ node: this.tune }, fade); this.tune = null; } }
  end(b, fade) { if (!b.node) return; const t = this.ctx.currentTime; b.node.g.gain.setTargetAtTime(0, t, fade / 3); b.node.s.stop(t + fade * 2); b.node = null; }

  update(t, dt, camX, heroX, chill) {
    const c = this.ctx; this.x = camX; if (!c || c.state !== 'running') return;
    for (const b of this.beds) {
      const d = SOUNDS[b.name], near = b.x === undefined ? 1 : 1 / (1 + (Math.abs(heroX - b.x) / (b.reach ?? 4)) ** 2), v = (b.volume ?? 1) * near;
      if (b.every) { const beat = Math.floor(t / b.every); if (b.beat !== undefined && beat !== b.beat) this.play(b.name, { x: b.x, volume: v, rate: beat % 2 ? 1 : .88 }); b.beat = beat; continue; }
      if (!b.node && this.clips.has(d.files[0])) {
        const n = b.node = this.source(d.files[0], 0, b.x); n.s.loop = true; n.s.loopStart = .2; n.s.loopEnd = .2 + d.loop; n.s.start(0, .2 + Math.random() * d.loop);
      }
      if (b.node) { b.node.g.gain.setTargetAtTime(d.volume * v, c.currentTime, .3); b.node.p?.pan.setTargetAtTime(this.pan(b.x), c.currentTime, .1); }
    }
    if (!this.tune && this.clips.has(this.track) && (this.musicAt -= dt) <= 0) {
      const n = this.tune = this.source(this.track, MUSIC.tunes[this.track], undefined, this.tone); n.s.onended = () => { if (this.tune === n) { this.tune = null; this.musicAt = MUSIC.rest; } };
      const [from, length, times] = MUSIC.loop?.[this.track] ?? [];
      if (times > 1) { Object.assign(n.s, { loop: true, loopStart: from, loopEnd: from + length }); n.last = c.currentTime + from + length * (times - 1.5); }
      n.s.start();
    }
    if (this.tune?.last < c.currentTime) { this.tune.s.loop = false; this.tune.last = Infinity; } // last time round: carry on into the ending
    this.tone.frequency.setTargetAtTime(16000 * (1 - Math.min(1, chill)) ** 3 + 350, c.currentTime, .3);
  }
}
