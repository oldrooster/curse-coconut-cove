// Walkable floor on a grid: A* around the furniture, then straighten the path.
const C = .2, PAD = .27;
export class Nav {
  constructor({ x0, x1, z0, z1 }, obstacles) {
    Object.assign(this, { x0, x1, z0, z1, obstacles });
    this.w = Math.round((x1 - x0) / C) + 1; this.h = Math.round((z1 - z0) / C) + 1;
    this.grid = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.grid[j * this.w + i] = this.free(x0 + i * C, z0 + j * C) ? 1 : 0;
  }
  free(x, z) {
    return x >= this.x0 - .001 && x <= this.x1 + .001 && z >= this.z0 - .001 && z <= this.z1 + .001 &&
      !this.obstacles.some(([a, b, c, d]) => x > a - PAD && x < b + PAD && z > c - PAD && z < d + PAD);
  }
  clear(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .06);
    for (let i = 1; i <= n; i++) if (!this.free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
    return true;
  }
  nearest(x, z) {
    let best = 0, bd = 1e9;
    for (let n = 0; n < this.grid.length; n++) if (this.grid[n]) {
      const d = (this.x0 + n % this.w * C - x) ** 2 + (this.z0 + Math.floor(n / this.w) * C - z) ** 2;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  pt(n) { return { x: this.x0 + n % this.w * C, z: this.z0 + Math.floor(n / this.w) * C }; }
  path(from, to) {
    const start = { x: from.x, z: from.z }, goal = this.free(to.x, to.z) ? { x: to.x, z: to.z } : this.pt(this.nearest(to.x, to.z));
    if (this.clear(start, goal)) return [goal];
    const s = this.nearest(start.x, start.z), e = this.nearest(goal.x, goal.z), { w, h, grid } = this;
    const g = new Map([[s, 0]]), prev = new Map(), open = new Set([s]), done = new Set(), ex = e % w, ez = Math.floor(e / w);
    const f = n => g.get(n) + Math.hypot(n % w - ex, Math.floor(n / w) - ez);
    while (open.size) {
      let c = -1, bf = 1e9; for (const n of open) { const v = f(n); if (v < bf) { bf = v; c = n; } }
      if (c === e) break;
      open.delete(c); done.add(c); const cx = c % w, cz = Math.floor(c / w);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, z = cz + dz, n = z * w + x;
        if (x < 0 || z < 0 || x >= w || z >= h || !grid[n] || done.has(n)) continue;
        if (dx && dz && !(grid[cz * w + x] && grid[z * w + cx])) continue;
        const v = g.get(c) + Math.hypot(dx, dz);
        if (v < (g.get(n) ?? 1e9)) { g.set(n, v); prev.set(n, c); open.add(n); }
      }
    }
    if (!prev.has(e)) return [];
    const raw = [goal]; for (let n = e; n !== undefined; n = prev.get(n)) raw.unshift(this.pt(n));
    const out = []; let at = start, i = 0;
    while (i < raw.length) { let j = raw.length - 1; while (j > i && !this.clear(at, raw[j])) j--; out.push(at = raw[j]); i = j + 1; }
    return out;
  }
}
