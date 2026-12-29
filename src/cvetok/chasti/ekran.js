let S = null; // everything that depends on the window
// The page goes round the whole table, one step at a time: the lilac one stands at the top first, then the ring, the leaf, the wave, the flame
// and the lilac one again. Everybody who comes to the top opens. In window heights: open, look, close.
const TOUR = [1, 2, 3, 4, 0], PACE = { first: 0.28, open: 0.85, close: 0.85, last: 1.2, end: 0.6 }; // a cloak closes exactly as it opens: the way up is the way down, backwards
const REACH = 350; // how far from the centre a turning cloak gets, in its own units
function measure({ W, H, seen, ratio }) {
  const dpr = Math.min(ratio || 1, 3, Math.sqrt(9e6 / (W * H)));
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
  let t = PACE.first; S.t = { acts: [] };
  for (const n of TOUR.keys()) { const a = t, b = a + PACE.open, c = b + S.acts[n].look, d = c + (n === TOUR.length - 1 ? PACE.last : PACE.close); S.t.acts.push({ a, b, c, d }); let at = b; for (const L of S.acts[n].list) { L.start = at; L.stop = at + L.look * 0.98; at += L.look; L.till = at; } t = d; }
  S.t.E = t; S.t.F1 = t + PACE.end; S.road = Math.round(S.t.F1 * H + H);
}

// Where everything stands at a point of the scroll. Pure: the same point always gives the same picture.
// The very end goes by itself: once the whole circle is seen again, everybody moves up, the moon fills, the empty place is drawn. t: 0…1.
const finale = { t: 0, on: false, len: 1.6, back: 0.55, edge: 0 };
function ends(p) { // whether it should be on: it answers to where the scroll has turned, and does not waver
  const { E, F1 } = S.t; if (finale.on) { finale.edge = Math.max(finale.edge, p); return p > E - 0.06 && p > finale.edge - 0.12; }
  finale.edge = p < E - 0.06 ? E - 0.18 : Math.min(finale.edge, p); if (p > E - 0.06 && p > finale.edge + 0.12 || p > F1 - 0.03) { finale.edge = p; return true; } return false;
}
const MOONS = [0, 0.26, 0.44, 0.62, 0.8, 1];
function stand(p) {
  const t = S.t, A = t.acts, first = lean(ramp(0, A[0].a + 0.4, p));
  let who = -1, q = 0, act = -1, turn = 0, moon = 0, aim = null;
  A.forEach((x, n) => {
    if (p > x.a && p < x.d) { act = n; who = S.acts[n].who; q = p < x.b ? ramp(x.a, x.b, p) : 1 - ramp(x.c, x.d, p); const a = S.acts[n]; aim = a.pleat ? a : p < (x.b + x.c) / 2 ? a.open : a.shut; }
    turn -= STEP * lean(n ? ramp(A[n - 1].d - 0.4, x.a + 0.4, p) : ramp(0, x.a + 0.4, p)); // the next one is on the way while the last one is still going back
    moon += (MOONS[n + 1] - MOONS[n]) * (n < A.length - 1 ? smooth(x.d - 0.4, x.d + 0.3, p) : soft(finale.t));
  });
  const end = soft(finale.t) * (1 - smooth(0.02, 0.5, q)), cam = (a, b, e) => { S.k = lerp(a.k, b.k, e); S.C = [lerp(a.C[0], b.C[0], e), lerp(a.C[1], b.C[1], e)]; };
  if (end > 0) cam(S.whole, S.last, end); else cam(S.near, S.whole, first);
  const a = act < 0 ? null : S.acts[act], wider = 1 + 0.2 * end, L = q > 0 ? lead(cloaks[who], q, a, aim, wider) : null, hub = { x: 0, y: 0, s: 1 };
  if (L) { // everybody comes nearer together with the one who opens: the table is approached, nobody hides
    const g = turn + who * STEP + S.last.shift[who] * end, cs = Math.cos(g), sn = Math.sin(g), dx = L.x - L.s * cloaks[who].headUp[0] * wider, dy = L.y - L.s * cloaks[who].headUp[1] * wider;
    hub.x = dx * cs - dy * sn; hub.y = dx * sn + dy * cs; hub.s = L.s;
  }
  return { p, act, who, q, L, hub, i: 0, j: -1, st: 0, g: 0, turn, moon, end, zone: 0, free: 1 - smooth(0, 0.6, p), covered: !!L && (a.pleat ? q > 0.74 : cloaks[who].r * L.s * S.k > aim.far * 1.02) };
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
