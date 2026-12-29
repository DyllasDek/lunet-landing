let S = null, dense = 3; // everything that depends on the window; how many points of the screen to one of the page at most
// The page goes round the whole table, one step at a time: the lilac one stands at the top first, then the ring, the leaf, the wave, the flame
// and the lilac one again. Everybody who comes to the top opens.
const TOUR = [1, 2, 3, 4, 0], MOONS = [0, 0.26, 0.44, 0.62, 0.8, 1];
const REACH = 350; // how far from the centre a turning cloak gets, in its own units
function measure({ W, H, seen, ratio }) {
  const dpr = Math.min(ratio || 1, dense, Math.sqrt(9e6 / (W * H)));
  const tall = H > W * 1.05, m = tall ? clamp(W * 0.062, 20, 56) : clamp(H * 0.05, 28, 60), title = titleBox(W, H, m, tall);
  // First screen: the flower is bigger than the window, there is more to turn and to scroll to. But no turning cloak ever comes over the words.
  let near, whole;
  if (tall) {
    const d = Math.min(W * 1.5, (seen - title.end) * 1.12), k = d / 636;
    near = { k, C: [W / 2, title.end + REACH * k + 6] }; whole = { k: Math.min(W * 1.5, seen * 0.9) / 636, C: [W / 2, seen * 0.5] };
  } else {
    const C = [W * 0.59, H * 0.6], free = Math.hypot(C[0] - title.right, C[1] - title.end) - 14, k = Math.min(free / REACH, H * 1.14 / 636, W * 0.94 / 636);
    near = { k, C }; whole = { k: Math.min(H * 0.93, W * 0.8) / 636, C: [W / 2, H / 2] };
  }
  S = { W, H, seen, dpr, tall, m, near, whole, title, k: near.k, C: near.C, step: tall ? 0.13 : 0.23 };
  layActs();
  S.last = lastScreen();
  S.stops = [{ act: -1, i: 0, turn: 0, moon: 0 }, ...S.things.map((L) => ({ act: L.act, i: L.i, turn: -STEP * (L.act + 1), moon: MOONS[L.act] })), { act: -1, i: 0, turn: -STEP * TOUR.length, moon: MOONS[TOUR.length - 1] }];
  S.end = S.stops.length - 1; S.road = S.stops.length * H;
}

// Where everything stands at a moment t (0…1) of the passage from the stop a to the stop b, a < b. Pure: the way back is the same way backwards.
const RHYTHM = { // when it happens: the one closes, the wheel turns, the moon grows, the next one opens, the end comes
  first: { open: [0.25, 1], turn: [0, 0.6], moon: [0, 1] }, next: { shut: [0, 0.43], open: [0.57, 1], turn: [0.2, 0.8], moon: [0.24, 0.74] }, // between the two the flower is seen whole, and turns
  last: { shut: [0, 0.46], turn: [0.2, 0.6], moon: [0.2, 0.6], end: [0.36, 1] }, over: { turn: [0, 0.6], moon: [0, 0.6], end: [0.1, 1] },
};
const legOf = (a, b) => { const A = S.stops[a], B = S.stops[b]; return { a, b, ta: A.turn, tb: b - a > 1 ? A.turn + wrap(B.turn - A.turn) : B.turn, beat: a === 0 ? (b === S.end ? RHYTHM.over : RHYTHM.first) : b === S.end ? RHYTHM.last : RHYTHM.next }; }; // to a far stop the wheel goes the short way round
// What the eye sees of an opening — the hole growing over the window — lies in the second half of its way: it is given the most of the time.
const SEEN = [[0, 0, 1.35], [0.32, 0.41, 1], [0.86, 0.83, 0.9], [1, 1, 1.35]];
const unhurried = (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let i = 0; while (x > SEEN[i + 1][0]) i++; const [a, p, u] = SEEN[i], [b, q, v] = SEEN[i + 1], h = b - a, t = (x - a) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * h * u + (3 * t2 - 2 * t3) * q + (t3 - t2) * h * v; };
const turnAt = (leg, t) => S.stops[leg.a].act >= 0 && S.stops[leg.a].act === S.stops[leg.b].act ? leg.ta : lerp(leg.ta, leg.tb, lean(ramp(...leg.beat.turn, t)));
function stand(leg, t, bump = 0) {
  const A = S.stops[leg.a], B = S.stops[leg.b], same = A.act >= 0 && A.act === B.act, z = leg.beat, turn = turnAt(leg, t + bump);
  let act = -1, i = 0, q = 0, moon = A.moon, end = 0; const first = leg.a ? 1 : lean(ramp(...z.turn, t + bump)); // the table is looked at as a whole
  if (same) { act = A.act; i = A.i; q = 1; } else {
    if (A.act >= 0 && t < z.shut[1]) { act = A.act; i = A.i; q = unhurried(1 - ramp(...z.shut, t)); } else if (B.act >= 0 && t + bump > z.open[0]) { act = B.act; i = B.i; q = unhurried(ramp(...z.open, t + bump)); }
    moon = lerp(A.moon, B.moon, smooth(...z.moon, t)); if (z.end) { const e = smooth(...z.end, t); moon = lerp(moon, 1, e); end = e * (1 - smooth(0.02, 0.5, q)); }
  }
  const who = act < 0 ? -1 : S.acts[act].who, aim = act < 0 ? null : S.acts[act].pleat ? S.acts[act] : S.acts[act].list[i].aim, near = leg.a ? S.whole : S.near;
  const cam = (a, b, e) => { S.k = lerp(a.k, b.k, e); S.C = [lerp(a.C[0], b.C[0], e), lerp(a.C[1], b.C[1], e)]; }; cam(near, S.whole, first); if (end > 0) cam({ k: S.k, C: S.C }, S.last, end);
  const a = act < 0 ? null : S.acts[act], wider = 1 + 0.2 * end, L = q > 0 ? lead(cloaks[who], q, a, aim, wider) : null, hub = { x: 0, y: 0, s: 1 };
  if (L) { // everybody comes nearer together with the one who opens: the table is approached, nobody hides
    const g = turn + who * STEP + S.last.shift[who] * end, cs = Math.cos(g), sn = Math.sin(g), dx = L.x - L.s * cloaks[who].headUp[0] * wider, dy = L.y - L.s * cloaks[who].headUp[1] * wider;
    hub.x = dx * cs - dy * sn; hub.y = dx * sn + dy * cs; hub.s = L.s;
  }
  const p = leg.a ? 1 + t : (t + bump) * 1.13;
  return { p, act, who, q, L, hub, i, j: -1, st: 0, g: 0, turn, moon, end, zone: 0, free: leg.a ? 0 : 1 - smooth(0, 0.6, p), covered: !!L && (a.pleat ? q > 0.74 : cloaks[who].r * L.s * S.k > aim.far * 1.02) };
}

// ─── the cloak that opens ──────────────────────────────────────────────────
// The ring's one comes with its pleats, the others with the sign on the head: straight into the sign.
function sail(j, a) { // the opened cloak as a sail over the window, in units from the centre of the flower
  const u = NODE_U[j], v = NODE_V[j], w = a.wide * Math.pow(1 - u * u, 0.7);
  return [(a.cx + (2 * v - 1) * w - S.C[0]) / S.k, (lerp(a.bottom, a.top, u) + 0.05 * S.H * (4 * v * (1 - v)) * (1 - u) - S.C[1]) / S.k];
}
function lead(c, q, a, aim, wider) { const head = [c.headUp[0] * wider, c.headUp[1] * wider];
  if (a.pleat) {
    const step = S.step * S.H / S.k * smooth(0, 0.36, q), s = Math.exp(Math.log(a.big) * (0.35 * q + 0.65 * q * q * (3 - 2 * q))), z = (s - 1) / (a.big - 1);
    const ex = (a.cx - S.C[0]) / S.k, ey = (a.bottom - S.C[1]) / S.k - 15 * a.big;
    return { s, hs: Math.pow(s, 0.82), ex, ey, x: lerp(head[0], ex, z), y: lerp(head[1], ey, z) + step * (1 - smooth(0.4, 0.78, q)) + 0.5 * S.H / S.k * smooth(0.55, 0.9, q), sy: 0.5 * S.H / S.k * smooth(0.55, 0.9, q) };
  }
  const s = Math.exp(Math.log(aim.big) * smooth(0, 0.9, q) ** 0.9), z = smooth(0.04, 0.6, q);
  return { s, hs: s, x: lerp(head[0], (aim.cx - S.C[0]) / S.k, z), y: lerp(head[1], (aim.cy - S.C[1]) / S.k, z), sy: 0 };
}
function pose(c, turn, q, out) {
  const n = now, a = n && n.act >= 0 ? S.acts[n.act] : null, e = n ? n.end : 0;
  let phi = turn + c.i * STEP, s = 1, hx = c.headUp[0], hy = c.headUp[1], L = null, ox = 0, oy = 0;
  if (e > 0) { phi += S.last.shift[c.i] * e; hx *= 1 + 0.2 * e; hy *= 1 + 0.2 * e; } // everybody moves up, there is room for one more
  if (q > 0) { L = n.L; s = L.s; hx = L.x; hy = L.y - L.sy; }
  else if (n && n.q > 0) { s = n.hub.s; hx *= s; hy *= s; ox = n.hub.x; oy = n.hub.y; }
  const cs = Math.cos(phi), sn = Math.sin(phi), px = ox + hx * cs - hy * sn, py = oy + hx * sn + hy * cs;
  for (let j = 0; j < NN; j++) {
    let x = c.arm[j][0], y = c.arm[j][1];
    if (q > 0 && a.pleat) {
      const b = sail(j, a), w = smooth(0, 1, q * 1.45 - 0.45 * NODE_U[j]); // the hem opens later than the shoulders
      x = lerp(x, (b[0] - L.ex) / a.big, w); y = lerp(y, (b[1] - L.ey) / a.big, w);
    }
    out[2 * j] = px + s * (x * cs - y * sn); out[2 * j + 1] = py + s * (x * sn + y * cs);
  }
  c.q = q; c.near = n ? n.q : 0; c.s = s; c.hs = L ? L.hs : s; c.phi = phi; c.hx = px; c.hy = py + (L ? L.sy : 0);
  const X = S.C[0] + px * S.k, Y = S.C[1] + py * S.k, r = 275 * s * S.k; // too far beyond the edge to be seen
  c.away = !!n && q === 0 && (n.covered || X < -r || Y < -r || X > S.W + r || Y > S.H + r);
}
