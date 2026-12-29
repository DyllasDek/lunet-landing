const NIGHT = '#0E1014', MOON = '#ECEEF1';
const TAU = Math.PI * 2, STEP = TAU / 5;

// ─── small maths ───────────────────────────────────────────────────────────
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, x) => clamp((x - a) / (b - a), 0, 1);
const smooth = (a, b, x) => { const t = ramp(a, b, x); return t * t * (3 - 2 * t); };
const wrap = (a) => a - TAU * Math.round(a / TAU);
// starts and ends softly but answers the very first pixel of scroll
const soft = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); }; // begins and stops without a push
const lean = (t) => 0.3 * t + 0.7 * t * t * (3 - 2 * t);

// ─── the mark, read from the logo file ─────────────────────────────────────
const O = 320; // the centre of the moon is the centre of the mark

function solve(A, B) { // Gauss with pivoting; B has many right sides
  const n = A.length, m = B[0].length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      if (!f) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      for (let k = 0; k < m; k++) B[r][k] -= f * B[c][k];
    }
  }
  for (let r = 0; r < n; r++) for (let k = 0; k < m; k++) B[r][k] /= A[r][r];
  return B;
}
const bend = (dx, dy) => { const d = dx * dx + dy * dy; return d < 1e-12 ? 0 : 0.5 * d * Math.log(d); };

const at = (c, t) => { // cubic point
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
  return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]];
};
function split(c, n) { // exact de Casteljau pieces, the curve does not change
  const out = []; let rest = c;
  for (let i = n; i > 1; i--) {
    const t = 1 / i, L = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const a = L(rest[0], rest[1]), b = L(rest[1], rest[2]), d = L(rest[2], rest[3]), e = L(a, b), f = L(b, d), g = L(e, f);
    out.push([rest[0], a, e, g]); rest = [g, f, d, rest[3]];
  }
  out.push(rest); return out;
}
function even(c, us) { // points at equal shares of the length
  const N = 200, s = [0]; let p = c[0];
  for (let i = 1; i <= N; i++) { const q = at(c, i / N); s.push(s[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; }
  return us.map((u) => { let i = 1; while (i < N && s[i] < u * s[N]) i++; return at(c, (i - 1 + (u * s[N] - s[i - 1]) / (s[i] - s[i - 1])) / N); });
}

function circle(a, b, c) { // through three points
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), q = (p) => p[0] * p[0] + p[1] * p[1];
  const x = (q(a) * (b[1] - c[1]) + q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / d, y = (q(a) * (c[0] - b[0]) + q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / d;
  return [x, y, Math.hypot(a[0] - x, a[1] - y)];
}

const ROWS = [0, 0.2, 0.4, 0.6, 0.8], COLS = [0, 1 / 3, 2 / 3, 1], NC = 4, NN = ROWS.length * NC + 1, TIP = NN - 1;
const NODE_U = [], NODE_V = [];
for (const u of ROWS) for (const v of COLS) { NODE_U.push(u); NODE_V.push(v); }
NODE_U.push(1); NODE_V.push(0.5);
const EDGES = [];
for (let r = 0; r < ROWS.length; r++) for (let c = 0; c < NC; c++) {
  const i = r * NC + c;
  EDGES.push([i, Math.min(i + NC, TIP), 0]); // along the pleats
  if (c < NC - 1 && r > 0) EDGES.push([i, i + 1, 1]); // across them
}

// Two neighbouring rows keep their common shape however the hem swings: cloth turns and trails, it does not tie into knots.
const PATCHES = ROWS.map((_, r) => { const a = []; for (let c = 0; c < NC; c++) a.push(r * NC + c); for (let c = 0; c < NC; c++) if (r < ROWS.length - 1) a.push((r + 1) * NC + c); if (r === ROWS.length - 1) a.push(TIP); return a; });
const SHARE = NODE_U.map((_, j) => PATCHES.filter((p) => p.includes(j)).length);

function headOf(d) { // the head and the sign cut in it, around their own centre: the sign as curves, a window will grow out of them
  const paths = d.split('M').slice(1).map((x) => 'M' + x), lines = paths.map((path) => {
    const out = []; let p = [0, 0]; for (const [, k, rest] of path.matchAll(/([MQCL])([^MQCLZ]*)/g)) {
      const v = rest.match(/-?[\d.]+/g).map(Number), n = { M: 2, L: 2, Q: 4, C: 6 }[k];
      for (let i = 0; i < v.length; i += n) { const q = []; for (let j = 0; j < n; j += 2) q.push([v[i + j], v[i + j + 1]]); const e = q[q.length - 1];
        if (k === 'L') out.push([p, [lerp(p[0], e[0], 1 / 3), lerp(p[1], e[1], 1 / 3)], [lerp(p[0], e[0], 2 / 3), lerp(p[1], e[1], 2 / 3)], e]);
        else if (k === 'Q') out.push([p, [p[0] + (q[0][0] - p[0]) * 2 / 3, p[1] + (q[0][1] - p[1]) * 2 / 3], [e[0] + (q[0][0] - e[0]) * 2 / 3, e[1] + (q[0][1] - e[1]) * 2 / 3], e]); else if (k === 'C') out.push([p, ...q]); p = e; }
    } return out;
  });
  return { face: new Path2D(d), disc: new Path2D(paths[0]), cut: paths.slice(1).map((x) => new Path2D(x)), reach: Math.max(...lines[1].flat().map((p) => Math.hypot(...p))), r: Math.hypot(...lines[0][0][0]), sign: lines[1] };
}

function makeCloak(src, i) {
  const off = (p) => [p[0] - O, p[1] - O];
  const o = src.outline, start = off(o[0]);
  const left = [start, off(o[1]), off(o[2]), off(o[3])], right = [off(o[3]), off(o[4]), off(o[5]), off(o[6])];
  const arcs = []; for (let k = 6; k < o.length - 1; k += 3) arcs.push([o[k], o[k + 1], o[k + 2], o[k + 3]].map(off));
  // The notch round the head is a gap of night, so it is drawn as one: the cloth slides under it and the gap stays even.
  const head = src.head.slice(0, 2).map((v) => v - O);
  const beyond = arcs.map((c) => Math.hypot(...c[3]) > 158), first = beyond.indexOf(true) - 1, last = beyond.lastIndexOf(true) + 1;
  const P1 = arcs[first][3], P2 = arcs[last][3], [notchX, notchY, notch] = circle(P1, arcs[(first + last) / 2][3], P2), R = (Math.hypot(...P1) + Math.hypot(...P2)) / 2;
  const a1 = Math.atan2(P1[1], P1[0]), a2 = a1 + wrap(Math.atan2(P2[1], P2[0]) - a1);
  const bridge = []; let q = P1;
  for (let k = 1; k <= 4; k++) {
    const b0 = lerp(a1, a2, (k - 1) / 4), b1 = lerp(a1, a2, k / 4), h = 4 / 3 * Math.tan((b1 - b0) / 4) * R;
    const e = k === 4 ? P2 : [Math.cos(b1) * R, Math.sin(b1) * R];
    bridge.push([q, [q[0] - Math.sin(b0) * h, q[1] + Math.cos(b0) * h], [e[0] + Math.sin(b1) * h, e[1] - Math.cos(b1) * h], e]); q = e;
  }
  const curve = [...split(left, 10), ...split(right, 10), ...arcs.slice(0, first + 1), ...bridge, ...arcs.slice(last + 1)];
  const pts = [start]; for (const c of curve) pts.push(c[1], c[2], c[3]);
  const outline = pts.length, folds = [], joints = []; // where two pieces meet without a corner
  for (let p = 3; p < outline - 1; p += 3) { const a = pts[p - 1], b = pts[p], c = pts[p + 1], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; if (Math.abs(ux * vy - uy * vx) < 0.02 * Math.hypot(ux, uy) * Math.hypot(vx, vy)) joints.push(p); }
  for (const f of src.folds) { folds.push({ at: pts.length, n: f.length / 2 }); for (const p of f) pts.push(off(p)); }

  const L = even(left, ROWS), Rr = even([right[3], right[2], right[1], right[0]], ROWS), rest = [];
  ROWS.forEach((_, r) => COLS.forEach((v) => rest.push([lerp(L[r][0], Rr[r][0], v), lerp(L[r][1], Rr[r][1], v)])));
  rest.push(right[0]);

  // Thin-plate weights: the cloth bends as smoothly as a plane can, and an unmoved net returns the mark itself.
  const n = NN + 3, A = [], B = [];
  for (let r = 0; r < n; r++) {
    A.push(new Array(n).fill(0)); B.push(new Array(NN).fill(0));
    if (r < NN) { for (let c = 0; c < NN; c++) A[r][c] = bend(rest[r][0] - rest[c][0], rest[r][1] - rest[c][1]); A[r][NN] = 1; A[r][NN + 1] = rest[r][0]; A[r][NN + 2] = rest[r][1]; B[r][r] = 1; }
    else for (let c = 0; c < NN; c++) A[r][c] = r === NN ? 1 : rest[c][r - NN - 1];
  }
  const K = solve(A, B), W = new Float64Array(pts.length * NN);
  pts.forEach((p, k) => {
    for (let j = 0; j < NN; j++) {
      let w = K[NN][j] + p[0] * K[NN + 1][j] + p[1] * K[NN + 2][j];
      for (let c = 0; c < NN; c++) w += bend(p[0] - rest[c][0], p[1] - rest[c][1]) * K[c][j];
      W[k * NN + j] = w;
    }
  });
  const turn = -i * STEP, cs = Math.cos(turn), sn = Math.sin(turn);
  const up = (p) => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs]; // the same cloak standing at the top
  const headUp = up(head), F64 = (k) => new Float64Array(k);
  return {
    i, colour: src.colour, pts, outline, folds, joints, W, rest, head, headUp, notch, collar: up([notchX - head[0], notchY - head[1]]),
    arm: rest.map((p) => { const a = up(p); return [a[0] - headUp[0], a[1] - headUp[1]]; }),
    ...headOf(src.face),
    X: F64(NN * 2), V: F64(NN * 2), T: F64(NN * 2), T0: F64(NN * 2), T1: F64(NN * 2), F: F64(NN * 2), G: F64(NN), E: F64(NN * 2), M: F64(pts.length * 2), q: 0, s: 1, near: 0,
  };
}
const cloaks = DATA.cloaks.map(makeCloak);
const moonPath = new Path2D(DATA.moon), wordPath = new Path2D(DATA.word);

// ─── what the page has sent ────────────────────────────────────────────────
let canvas = null, ctx = null, calm = false, hidden = false;
const shift = performance.timeOrigin - env.base, clockNow = () => performance.now() + shift; // one clock for the page and the worker
