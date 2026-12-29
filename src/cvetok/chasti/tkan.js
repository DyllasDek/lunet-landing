// ─── cloth ─────────────────────────────────────────────────────────────────
// Every cloak is a net of 21 knots with real inertia. The shoulders are sewn to the wheel, the rest is dragged along,
// remembers its cut and passes the pull on from the shoulders to the hem.
const CLOTH = { dt: 1 / 240, shoulder: 14, slack: [18, 105], hem: 2.8, strand: 60, across: 20, shape: 2600, inner: 2.5, memory: 0.42, air: 12, airSoft: 1800, stretch: [1.1, 1.2], squeeze: [0.8, 0.6], flutter: 900, hand: 1400, near: 520, brush: 9, reach: 30 };
const KM = NODE_U.map(() => 0);
const cut = () => NODE_U.forEach((u, j) => { KM[j] = lerp(CLOTH.shoulder, CLOTH.hem, Math.pow(u, 0.55)) ** 2; }); cut();
let clock = 0, frameDt = 1 / 60, hold = null, hover = null;
const breath = { on: false, t: 0, dir: 1 };

// A jerk of the hand may fold the net over itself. The same cloak merely bent never does, so the more a cell is crushed, the closer the whole cloak is
// brought to its bent self: the swing stays, the crumple does not.
const CELLS = [], BENT = new Float64Array(2 * NN), CRUSH = [0.62, 0.3];
for (let j = 0; j < TIP; j++) if (j % NC < NC - 1) CELLS.push(j + NC < TIP ? [j, j + 1, j + 1 + NC, j + NC] : [j, j + 1, TIP]);
const cellArea = (P, q) => { let a = 0; for (let i = 0; i < q.length; i++) { const k = 2 * q[i], j = 2 * q[(i + 1) % q.length]; a += P[k] * P[j + 1] - P[j] * P[k + 1]; } return a; };
const crushed = (c, P) => { let m = 1; for (const q of CELLS) m = Math.min(m, cellArea(P, q) / cellArea(c.T, q)); return m; };
function bent(c, P) { // turned about the shoulders, the hem more than the back
  const T = c.T; let px = 0, py = 0, dot = 0, cross = 0; for (let j = 0; j < NC; j++) { px += T[2 * j] / NC; py += T[2 * j + 1] / NC; }
  for (let j = NC; j < NN; j++) { const ax = T[2 * j] - px, ay = T[2 * j + 1] - py, bx = P[2 * j] - px, by = P[2 * j + 1] - py, w = NODE_U[j]; dot += w * (ax * bx + ay * by); cross += w * (ax * by - ay * bx); }
  const g = 1.05 * Math.tanh(Math.atan2(cross, dot) / 1.05);
  for (let j = 0; j < NN; j++) { const a = g * 1.15 * Math.min(1, NODE_U[j] * 1.5), cs = Math.cos(a), sn = Math.sin(a), x = T[2 * j] - px, y = T[2 * j + 1] - py; BENT[2 * j] = px + x * cs - y * sn; BENT[2 * j + 1] = py + x * sn + y * cs; }
}
function uncrush(c, P, most, V) {
  const m = crushed(c, P); if (m >= CRUSH[0]) return; bent(c, P); const k = most * smooth(CRUSH[0], CRUSH[1], m);
  for (let j = 2 * NC; j < 2 * NN; j++) { P[j] += (BENT[j] - P[j]) * k; if (V) V[j] += ((c.T1[j] - c.T0[j]) / frameDt - V[j]) * k * 0.5; }
}
function substep(c, f, dt, spin) {
  const { X, V, T, T0, T1, F, G } = c, firm = c.q > 0 ? 1 + 40 * c.q : 1;
  let gust = 0;
  if (breath.on) { const g = (breath.t - 0.42 * ((breath.dir > 0 ? c.i : 5 - c.i) % 5)) / 2.6; if (g > 0 && g < 1) gust = Math.sin(Math.PI * g) ** 2; }
  const flap = CLOTH.flutter * Math.min(Math.abs(spin) / 9, 1) ** 1.5;
  for (let j = 0; j < 2 * NN; j++) T[j] = lerp(T0[j], T1[j], f);
  for (let j = 0; j < NN; j++) {
    const a = 2 * j, b = a + 1;
    const vx = (T1[a] - T0[a]) / frameDt, vy = (T1[b] - T0[b]) / frameDt; // velocity of the place this knot belongs to
    if (j < NC) { X[a] = T[a]; X[b] = T[b]; V[a] = vx; V[b] = vy; continue; }
    const dx = X[a] - T[a], dy = X[b] - T[b], rx = V[a] - vx, ry = V[b] - vy;
    const far = (dx * dx + dy * dy) / (CLOTH.slack[0] + CLOTH.slack[1] * NODE_U[j]) ** 2 / c.s / c.s; // the further from its place, the tighter
    const km = KM[j] * firm * (1 + Math.min(40, 2 * far * far)), cm = 2 * CLOTH.memory * Math.sqrt(km);
    let fx = -km * dx - cm * rx, fy = -km * dy - cm * ry;
    const pull = (n, k) => {
      const e = 2 * n;
      fx += k * (X[e] - T[e] - dx) + CLOTH.inner * (V[e] - (T1[e] - T0[e]) / frameDt - rx);
      fy += k * (X[e + 1] - T[e + 1] - dy) + CLOTH.inner * (V[e + 1] - (T1[e + 1] - T0[e + 1]) / frameDt - ry);
    };
    if (j === TIP) for (let n = TIP - NC; n < TIP; n++) pull(n, CLOTH.strand / 2);
    else {
      pull(j - NC, CLOTH.strand); pull(Math.min(j + NC, TIP), CLOTH.strand * 0.8);
      if (j % NC) pull(j - 1, CLOTH.across);
      if (j % NC < NC - 1) pull(j + 1, CLOTH.across);
    }
    const speed = Math.hypot(V[a], V[b]), air = CLOTH.air * NODE_U[j] / (1 + speed / CLOTH.airSoft) / (c.q > 0 ? 1 + 20 * c.q : 1);
    fx -= air * V[a]; fy -= air * V[b];
    if (flap > 1 || gust) {
      const r = Math.hypot(T[a], T[b]) || 1, nx = T[a] / r, ny = T[b] / r, u = NODE_U[j];
      const w = flap * u * Math.sin(TAU * (1.15 * u + 0.35 * NODE_V[j] - 2.7 * clock) + c.i * 2.1) + gust * u * u * 520 * breath.dir;
      const lift = gust * u * 240 * (NODE_V[j] - 0.2);
      fx += -ny * w + nx * lift; fy += nx * w + ny * lift;
    }
    if (hold && G[j] > 0.01) { // the piece of cloth in the hand goes with the hand
      const g = CLOTH.hand * G[j] * hold.grip;
      fx += g * (hold.ox * G[j] - dx) - 2 * Math.sqrt(g) * rx; fy += g * (hold.oy * G[j] - dy) - 2 * Math.sqrt(g) * ry;
    } else if (hover && hover.power > 0.01) { // and before that it reaches for it
      const hx = hover.p[0] - T[a], hy = hover.p[1] - T[b], d = Math.hypot(hx, hy) || 1, w = Math.exp(-d * d / 9800) * hover.power * NODE_U[j] ** 0.4;
      if (w > 0.02) { const l = Math.min(CLOTH.reach, d) / d; fx += CLOTH.near * w * (hx * l - dx) + CLOTH.brush * w * hover.v[0]; fy += CLOTH.near * w * (hy * l - dy) + CLOTH.brush * w * hover.v[1]; }
    }
    F[a] = fx; F[b] = fy;
  }
  for (const P of PATCHES) {
    let tx = 0, ty = 0, xx = 0, xy = 0, dot = 0, cross = 0; const n = P.length;
    for (const j of P) { tx += T[2 * j]; ty += T[2 * j + 1]; xx += X[2 * j]; xy += X[2 * j + 1]; }
    tx /= n; ty /= n; xx /= n; xy /= n;
    for (const j of P) { const px = T[2 * j] - tx, py = T[2 * j + 1] - ty, qx = X[2 * j] - xx, qy = X[2 * j + 1] - xy; dot += px * qx + py * qy; cross += px * qy - py * qx; }
    const l = Math.hypot(dot, cross) || 1, cs = dot / l, sn = cross / l;
    for (const j of P) {
      if (j < NC) continue;
      const px = T[2 * j] - tx, py = T[2 * j + 1] - ty, k = CLOTH.shape / SHARE[j];
      F[2 * j] += k * (xx + px * cs - py * sn - X[2 * j]); F[2 * j + 1] += k * (xy + px * sn + py * cs - X[2 * j + 1]);
    }
  }
  for (let j = NC; j < NN; j++) {
    const a = 2 * j, b = a + 1; V[a] += F[a] * dt; V[b] += F[b] * dt; X[a] += V[a] * dt; X[b] += V[b] * dt;
    const dx = X[a] - T[a], dy = X[b] - T[b], d = Math.hypot(dx, dy), most = 1.25 * (CLOTH.slack[0] + CLOTH.slack[1] * NODE_U[j]) * c.s;
    if (d > most) { // however hard it is thrown, a cloak stays a cloak
      const nx = dx / d, ny = dy / d, vx = (T1[a] - T0[a]) / frameDt, vy = (T1[b] - T0[b]) / frameDt, out = Math.max(0, (V[a] - vx) * nx + (V[b] - vy) * ny);
      X[a] = T[a] + nx * most; X[b] = T[b] + ny * most; V[a] -= nx * out; V[b] -= ny * out;
    }
  }
  if (c.near === 0) uncrush(c, X, 0.35, V);
  for (let it = 0; it < 2; it++) for (const [i, j, way] of EDGES) { // cloth neither stretches nor crumples to nothing
    const a = 2 * i, b = 2 * j, want = Math.hypot(T[a] - T[b], T[a + 1] - T[b + 1]);
    let dx = X[b] - X[a], dy = X[b + 1] - X[a + 1]; const len = Math.hypot(dx, dy) || 1e-6;
    const lim = clamp(len, want * CLOTH.squeeze[way], want * CLOTH.stretch[way]);
    if (lim === len) continue;
    const wa = i < NC ? 0 : 1, wb = j < NC ? 0 : 1, g = 0.6 * (len - lim) / len / (wa + wb || 1);
    dx *= g; dy *= g; const v = 0.6 / dt;
    X[a] += dx * wa; X[a + 1] += dy * wa; X[b] -= dx * wb; X[b + 1] -= dy * wb;
    V[a] += dx * wa * v; V[a + 1] += dy * wa * v; V[b] -= dx * wb * v; V[b + 1] -= dy * wb * v;
  }
}

// ─── wheel ─────────────────────────────────────────────────────────────────
const FRICTION = [0.42, 0.5, 0.045]; // dry, thick, and air that grows with speed
const brake = (w) => FRICTION[0] + FRICTION[1] * w + FRICTION[2] * w * w;
const wheel = { turn: [0, 0], speed: 0, slow: 1, home: false };
function travel(w) { let s = 0; const n = 120; for (let i = 0; i < n; i++) { const v = (i + 0.5) / n * w; s += v / brake(v) * w / n; } return s; }
// A thrown flower always comes to rest standing as the mark stands: the friction is matched to the throw, nothing snaps.
function throwOff(speed, zone) {
  wheel.speed = clamp(speed, -17, 17); wheel.slow = 1; wheel.home = false;
  const way = travel(Math.abs(wheel.speed)), dir = Math.sign(wheel.speed), notch = zone ? TAU : STEP, from = wheel.turn[zone];
  if (way < 0.02) { wheel.speed = 0; wheel.home = zone === 1; return; }
  const goal = Math.round((from + dir * way) / notch) * notch, need = (goal - from) * dir, slow = way / need;
  if (need > 0 && slow > 0.72 && slow < 1.4) wheel.slow = slow; else wheel.home = zone === 1;
}
function roll(dt, zone) {
  if (wheel.speed) {
    let left = dt, w = Math.abs(wheel.speed), way = 0; const sgn = Math.sign(wheel.speed);
    while (left > 1e-9 && w > 0) { const h = Math.min(left, 1 / 480), n = Math.max(0, w - brake(w) * wheel.slow * h); way += (w + n) / 2 * h; w = n; left -= h; }
    wheel.turn[zone] += sgn * way; wheel.speed = sgn * w;
    if (!w) { // absorb the last hundredth of a turn
      const notch = zone ? TAU : STEP, g = Math.round(wheel.turn[zone] / notch) * notch;
      if (Math.abs(g - wheel.turn[zone]) < 0.02) wheel.turn[zone] = g;
    }
  } else if (wheel.home) { // between the cloaks the page itself says where the flower stands
    const g = Math.round(wheel.turn[zone] / TAU) * TAU, d = g - wheel.turn[zone];
    wheel.turn[zone] += d * (1 - Math.exp(-3.2 * dt)); if (Math.abs(d) < 2e-4) { wheel.turn[zone] = g; wheel.home = false; }
  }
}

// ─── invitation ────────────────────────────────────────────────────────────
// Until the visitor has turned or scrolled anything, the flower now and then does a small part of what scrolling does, and goes back.
const invite = { live: true, t: -1, wait: 0, bump: 0, count: 0 };
const nudge = (t) => 0.3 * smooth(0, 0.75, t) * (1 - smooth(0.95, 2.5, t));
function accept() { if (invite.live) { invite.live = false; if (invite.t < 0) invite.bump = 0; } }

// ─── hand and scroll between their news ────────────────────────────────────
// The page hears of the hand and of the scroll 60 to 120 times a second and unevenly, the picture moves 120 times and evenly.
// So between two news the last movement is carried on, and when the next one differs a little, the difference melts in a few frames.
// `early` ms are added on top: that much of the way from here to the glass is made up for.
const CARRY = { look: [30, 2.6], cap: [1.35, 2], doubt: [1.7, 2.9], melt: 11, brake: [0.8, 0.98], leap: 4, rest: 70, lead: 0.026, low: 2.5 }; // in ms or in shares of the usual pause between news
function follower(ahead) { let early = ahead; // the faster the hand, the less is promised in advance: 1.5 degrees and no more, a sudden stop must not carry the flower past it
  const s = [], past = []; let z = 0, t0 = 0, v = 0, miss = 0, seen = 0, dirty = false, shown = 0, pace = 0, gap = 12, moved = -1e9, rare = 12, slow = false, was_ = false;
  const reach = () => gap * CARRY.cap[0] + CARRY.cap[1] + early, guess = (t) => {
    const a = t - t0; if (a <= 0) return z + v * a;
    return z + v * Math.min(a, reach()) * (1 - smooth(gap * CARRY.doubt[0] + early, gap * CARRY.doubt[1] + early, a));
  };
  return {
    get last() { return z; },
    put(t, value) {
      const n0 = s.length; if (n0 && t <= s[n0 - 1][0]) { if (value === z) return; t = s[n0 - 1][0] + 0.5; }
      if (n0 && !ahead && t - t0 < 180) { rare += (t - t0 - rare) * 0.3; slow = rare > (slow ? 26 : 34); } // inside another page a frame may come once in 50 ms
      if (n0 && t - t0 < 40) gap = clamp(gap + (t - t0 - gap) * 0.2, 7, 20);
      dirty = true;
      if (!ahead) { past.push([t, value]); if (past.length > 8) past.shift(); }
      s.push([t, value]); while (s.length > 2 && t - s[1][0] >= Math.max(CARRY.look[0], gap * CARRY.look[1])) s.shift();
      const n = s.length; let a = 0, b = 0, c = 0, d = 0; for (const [x, y] of s) { a += x - t; b += y; } a /= n; b /= n;
      for (const [x, y] of s) { c += (x - t - a) * (y - b); d += (x - t - a) ** 2; }
      v = n > 1 && d > 0 && t - s[n - 2][0] < 60 ? c / d : 0;
      if (n > 2) {
        const f = s[n - (gap < 11 ? 3 : 2)], w = (value - f[1]) / (t - f[0]), keep = v ? clamp(w / v, 0, 1) : 1;
        v *= lerp(keep * keep, 1, smooth(CARRY.brake[0], CARRY.brake[1], keep)); // a braking hand is believed at once
        const e = s[n - 2], was = (e[1] - s[0][1]) / Math.max(1, e[0] - s[0][0]), leap = (value - e[1]) / Math.max(1, t - e[0]);
        if (leap) v *= Math.min(1, CARRY.leap * Math.abs(was / leap)); // and a leap, like the End key, is not a movement to be carried on
      } else v = 0;
      if (value !== z) moved = t;
      z = value; t0 = t; if (ahead) early = Math.min(early + 0.25, clamp(CARRY.lead / Math.abs(v || 1e-9) - 5.5, CARRY.low, ahead));
    },
    at(t) {
      if (slow && past.length > 1) { // rare news are not guessed: the way is gone a little later, evenly, along what is already known
        const back = t - rare * 1.25, n = past.length; let i = n - 1; while (i > 0 && past[i - 1][0] > back) i--; const [b, y] = past[i], [a, x] = past[Math.max(0, i - 1)], w = past[Math.max(0, i - 2)], u = past[Math.min(n - 1, i + 1)], h = b - a || 1, k = clamp((back - a) / h, 0, 1);
        const va = (y - w[1]) / Math.max(1, b - w[0]) * h, vb = (u[1] - x) / Math.max(1, u[0] - a) * h, goal = back >= past[n - 1][0] ? z : x + (y - x) * (3 * k * k - 2 * k ** 3) + va * (k - 2 * k * k + k ** 3) + vb * (k ** 3 - k * k);
        if (!was_) miss = shown - goal; was_ = true; miss *= Math.exp(-Math.max(0, t - seen) / 30); seen = t; dirty = false; pace = 0; return shown = goal + miss;
      }
      was_ = false;
      t += early; const dt = Math.max(0, t - seen), melt = Math.exp(-dt / CARRY.melt); seen = t;
      if (dirty) { miss = s.length > 1 ? shown + pace * dt + miss * (melt - 1) - guess(t) : 0; dirty = false; } else miss *= melt;
      if (Math.abs(miss) < 1e-6) miss = 0;
      pace = t - t0 < reach() ? v : 0; return shown = guess(t) + miss;
    },
    moving(t) { return t - t0 < gap * 1.5 + early; },
    still(t) { return t - moved > (slow ? Math.max(CARRY.rest, rare * 1.4) : CARRY.rest) && Math.abs(miss) < CARRY.rest / 1000; },
    set(value) { s.length = past.length = 0; z = value; v = miss = pace = 0; shown = value; t0 = moved = -1e9; dirty = false; },
  };
}
const page = follower(0); // where the page is scrolled to, in pixels

// ─── hand ──────────────────────────────────────────────────────────────────
const EARLY = 7;
let now = null;
const spot = (e) => [(e.x - S.C[0]) / S.k, (e.y - S.C[1]) / S.k];
const canHold = () => !!now && now.free > 0.3 && now.q === 0;
function takeHand(e) {
  if (hold || !canHold()) return post({ k: 'free' });
  const p = spot(e), r = Math.hypot(...p); if (r > 345) return post({ k: 'free' });
  hold = { id: e.id, p, a: Math.atan2(p[1], p[0]), sum: 0, done: 0, way: follower(EARLY), dir: 0, slip: 0, was: wheel.speed, home: wheel.home, trail: [[e.t, 0]], grip: 0, ox: 0, oy: 0, r, rr: r };
  hold.way.put(e.t, 0); wheel.speed = 0; wheel.home = false;
  for (const c of cloaks) for (let j = 0; j < NN; j++) { const d = Math.hypot(c.X[2 * j] - p[0], c.X[2 * j + 1] - p[1]); c.G[j] = r > 165 ? Math.exp(-d * d / (2 * 34 * 34)) : 0; }
  wake();
}
function moveHand(e) {
  if (!hold) {
    if (!e.mouse || !now) return;
    const p = spot(e), on = canHold() && Math.hypot(...p) < 330;
    if (on && !calm) {
      if (!hover) hover = { p, power: 0, v: [0, 0], at: e.t };
      const h = Math.max(4, e.t - hover.at) / 1000, q = [0, 1].map((k) => clamp((p[k] - hover.p[k]) / h, -900, 900)); // the passing hand ruffles it
      hover.v = [0, 1].map((k) => lerp(hover.v[k], q[k], 0.4)); hover.at = e.t; hover.p = p; hover.want = 1; hover.fresh = 3; wake();
    } else if (hover) { hover.want = 0; wake(); }
    return;
  }
  if (e.id !== hold.id) return;
  for (const m of e.more || [e]) {
    const p = spot(m), r = Math.hypot(...p), a = Math.atan2(p[1], p[0]), d = wrap(a - hold.a) * Math.min(1, (r / 70) ** 2); // near the axle the angle is all noise
    hold.a = a; hold.p = p; hold.sum += d; if (d) accept();
    hold.way.put(m.t, hold.sum); hold.trail.push([m.t, hold.sum]); while (hold.trail.length > 2 && m.t - hold.trail[0][0] > 90) hold.trail.shift();
  }
  wake();
}
function letGo(e) {
  if (!hold || e.id !== hold.id) return;
  const h = hold, z = now.zone; hold = null; wake();
  if (e.k === 'cancel') { if (h.was) throwOff(h.was, z); else wheel.home = h.home || z === 1; return; } // the finger went scrolling
  const [t0, a0] = h.trail[0], [t1, a1] = h.trail[h.trail.length - 1];
  const v = calm || e.t - t1 > 70 || t1 - t0 < 4 ? 0 : (a1 - a0) / Math.max(t1 - t0, 12) * 1000 / Math.max(now.free, 0.3);
  throwOff(v, z); if (calm) wheel.home = false;
}
function follow(t) { // the wheel under the hand, at the moment of this very frame
  const z = now.zone, at = hold.way.at(t), raw = at - hold.done; hold.done = at; let d = raw;
  if (d * hold.dir < 0 && !hold.way.moving(t)) { hold.slip += d; d = 0; } // the hand has stopped short: the cloth slips under it a little, nothing jumps back
  else if (d) { hold.dir = Math.sign(d); if (hold.slip) { const pay = clamp(hold.slip, -Math.abs(d) * 0.12, Math.abs(d) * 0.12); hold.slip -= pay; d += pay; } }
  wheel.turn[z] += d / now.free;
  hold.rr += (Math.hypot(...hold.p) - hold.rr) * (1 - Math.exp(-frameDt / 0.012));
  const out = 34 * Math.tanh((hold.rr - hold.r) / 60), a = hold.a + (hold.r > 70 ? at - hold.sum : 0); hold.ox = Math.cos(a) * out; hold.oy = Math.sin(a) * out;
}
