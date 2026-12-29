// ─── drawing ───────────────────────────────────────────────────────────────
function weave(c, k) { // cloth → contour points, in window pixels
  const { X, T1, W, M, E } = c, ease = c.near > 0 ? 1 - smooth(0.3, 0.7, c.near) : 1;
  for (let j = 0; j < 2 * NN; j++) E[j] = ease === 1 ? X[j] : T1[j] + (X[j] - T1[j]) * ease;
  if (ease === 1) for (let i = 0; i < 3; i++) uncrush(c, E, 0.8);
  for (let p = 0, w = 0; p < c.pts.length; p++) {
    let x = 0, y = 0;
    for (let j = 0; j < NN; j++, w++) { x += W[w] * E[2 * j]; y += W[w] * E[2 * j + 1]; }
    M[2 * p] = S.C[0] + x * k; M[2 * p + 1] = S.C[1] + y * k;
  }
  for (const p of c.joints) { // stretching must not break a smooth edge
    const b = 2 * p, ux = M[b] - M[b - 2], uy = M[b + 1] - M[b - 1], vx = M[b + 2] - M[b], vy = M[b + 3] - M[b + 1];
    const dx = ux + vx, dy = uy + vy, l = Math.hypot(dx, dy) || 1, lu = Math.hypot(ux, uy) / l, lv = Math.hypot(vx, vy) / l;
    M[b - 2] = M[b] - dx * lu; M[b - 1] = M[b + 1] - dy * lu; M[b + 2] = M[b] + dx * lv; M[b + 3] = M[b + 1] + dy * lv;
  }
}
function traceOutline(c) {
  const M = c.M; ctx.beginPath(); ctx.moveTo(M[0], M[1]);
  for (let p = 1; p < c.outline; p += 3) ctx.bezierCurveTo(M[2 * p], M[2 * p + 1], M[2 * p + 2], M[2 * p + 3], M[2 * p + 4], M[2 * p + 5]);
  ctx.closePath();
}
function through(P, begin) { // a smooth line through every point
  const n = P.length; if (begin) ctx.moveTo(P[0][0], P[0][1]); else ctx.lineTo(P[0][0], P[0][1]);
  for (let i = 0; i < n - 1; i++) {
    const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, n - 1)];
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
}
function sides(c, f, thin) { // both edges of a pleat, from the shoulders to the hem
  const M = c.M, n = f.n, A = [], B = [];
  for (let i = 0; i < n; i++) {
    const a = 2 * (f.at + i), b = 2 * (f.at + 2 * n - 1 - i), mx = (M[a] + M[b]) / 2, my = (M[a + 1] + M[b + 1]) / 2;
    A.push([lerp(mx, M[a], thin), lerp(my, M[a + 1], thin)]); B.push([lerp(mx, M[b], thin), lerp(my, M[b + 1], thin)]);
  }
  return [A, B];
}
// Along one edge, round the thin end, back along the other. On the flower the end is cut straight, as in the logo; near by one sees that it is round.
function foldLine(c, A, B, begin) {
  const n = A.length, z = smooth(1.05, 2.2, c.s) * 0.66, v = Math.hypot(A[0][0] - B[0][0], A[0][1] - B[0][1]) * z, dx = A[0][0] - A[1][0] + B[0][0] - B[1][0], dy = A[0][1] - A[1][1] + B[0][1] - B[1][1], l = Math.hypot(dx, dy) || 1, x = dx / l * v, y = dy / l * v;
  through(A, begin); const e = B[n - 1]; ctx.lineTo(e[0], e[1]); through(B.slice().reverse(), false); ctx.bezierCurveTo(B[0][0] + x, B[0][1] + y, A[0][0] + x, A[0][1] + y, A[0][0], A[0][1]); ctx.closePath();
}
function drawFolds(c, thin, skip) {
  if (thin <= 0) return;
  ctx.fillStyle = NIGHT; ctx.beginPath(); c.folds.forEach((f, i) => { if (i !== skip) foldLine(c, ...sides(c, f, thin), true); }); ctx.fill();
}

function lookOut(c, o) { // the sign opens a little, and there is a picture behind it: the same hole a window grows out of later
  const pr = EYES.pics[c.i], m = minis.get(pr[0]), p = new Path2D(c.disc);
  if (m) { // the middle of the picture, in a square
    const [, fx, fy, part] = pr, a = Math.min(m.width, m.height) * part, z = 74 * (1.22 - 0.16 * o); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 37, 0, TAU); ctx.clip(); ctx.globalAlpha *= smooth(0, 0.55, o); ctx.drawImage(m, fx * m.width - a / 2, fy * m.height - a / 2, a, a, -z / 2, -z / 2, z, z); ctx.restore();
  }
  c.cut.forEach((x, i) => { const k = i ? 1 - o : lerp(1, Math.max(1, Math.min(1 + EYES.hole, 34.5 / c.reach)), o); if (k > 0.01) p.addPath(x, { a: k, d: k }); }); ctx.fill(p, 'evenodd');
}
function drawHead(c, plain) { // plain: without its sign, there will be a window
  const k = S.k, o = plain ? 0 : openness(c.i), s = (c.hs || c.s) * k * (1 + EYES.head * o), away = o ? 9 * o * k / Math.hypot(c.hx, c.hy) : 0, x = S.C[0] + c.hx * (k + away), y = S.C[1] + c.hy * (k + away);
  if (y - c.notch * s > S.H + 4) return;
  const cs = Math.cos(c.phi), sn = Math.sin(c.phi), [ox, oy] = c.collar;
  ctx.fillStyle = NIGHT; ctx.beginPath(); ctx.arc(x + (ox * cs - oy * sn) * s, y + (ox * sn + oy * cs) * s, c.notch * s, 0, TAU); ctx.fill();
  ctx.fillStyle = c.colour; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); if (plain) ctx.fill(c.disc); else if (o) lookOut(c, o); else ctx.fill(c.face, 'evenodd'); ctx.restore();
}
const GAP = 9;
function drawCloak(c, bare) { // bare: without the night round it
  traceOutline(c);
  if (!bare) { ctx.strokeStyle = NIGHT; ctx.lineWidth = 2 * S.k * (c.q > 0 && S.acts[now.act].pleat ? lerp(GAP, 13 * Math.sqrt(c.s), smooth(0, 0.15, c.q)) : GAP * c.s); ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.fillStyle = c.colour; ctx.fill();
}
const BITE = [30.392, -25.5005, 68.218], FULL = 83.2;
function drawMoon(grow, k) {
  const h = now.hub; k *= h.s; ctx.save(); ctx.translate(S.C[0] + h.x * S.k, S.C[1] + h.y * S.k); ctx.scale(k, k); ctx.fillStyle = MOON;
  if (!grow) { ctx.translate(-O, -O); ctx.fill(moonPath, 'evenodd'); }
  else if (grow > 0.999) { ctx.beginPath(); ctx.arc(0, 0, FULL, 0, TAU); ctx.fill(); }
  else { // the bite slides off along its own axis
    const d0 = Math.hypot(BITE[0], BITE[1]), r = lerp(BITE[2], FULL, grow), d = lerp(d0, FULL + r, grow), ax = Math.atan2(BITE[1], BITE[0]);
    const x = (d * d + FULL * FULL - r * r) / (2 * d), h = Math.sqrt(Math.max(0, FULL * FULL - x * x)), b = Math.atan2(h, x), g = Math.PI - Math.atan2(h, x - d);
    ctx.beginPath(); ctx.arc(0, 0, FULL, ax + b, ax - b + TAU); ctx.arc(Math.cos(ax) * d, Math.sin(ax) * d, r, ax + Math.PI + g, ax + Math.PI - g, true); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ─── the title ─────────────────────────────────────────────────────────────
// White on the night, and night where a cloak flies over it: the words are read whatever the flower does.
function titleBox(W, H, m, tall) {
  const fs = tall ? clamp(W * 0.046, 16, 30) : clamp(H * 0.0255, 17, 30), h = tall ? (W - 2 * m) * 235 / 858.6 * 0.66 : clamp(H * 0.075, 44, 92), top = m + (tall ? 4 : 0);
  face(fs, 500); const lines = breakUp(WORDS.first.line, tall ? W - 2 * m : fs * 13), line = tall ? h * 1.1 + fs * 1.6 : h + fs * 1.9;
  return { fs, h, top, line, lines, end: top + line + (lines.length - 1) * fs * 1.32 + fs * 0.3, right: m + Math.max(h * 858.6 / 235, ...lines.map((s) => ctx.measureText(s).width)) };
}
function drawTitle(rise) { // it belongs to the page and leaves with it
  const { m } = S, b = S.title, top = b.top - rise; if (top + b.end < -10) return;
  const put = (colour, halo) => {
    ctx.fillStyle = colour; ctx.save(); ctx.translate(m, top); ctx.scale(b.h / 235, b.h / 235); if (halo) { ctx.strokeStyle = halo; ctx.lineWidth = 34; ctx.lineJoin = 'round'; ctx.stroke(wordPath); } ctx.fill(wordPath, 'evenodd'); ctx.restore();
    face(b.fs, 500); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    b.lines.forEach((s, i) => { const y = top + b.line + i * b.fs * 1.32; if (halo) { ctx.strokeStyle = halo; ctx.lineWidth = b.fs * 0.5; ctx.lineJoin = 'round'; ctx.strokeText(s, m, y); } ctx.fillText(s, m, y); });
  };
  put(MOON);
  const L = m - 10, T = top - 10, R = b.right + 10, B = b.end - rise + 6;
  for (const c of cloaks) { if (c.away) continue; let over = false; for (let p = 0; p < c.outline && !over; p += 3) over = c.M[2 * p] > L - 60 && c.M[2 * p] < R + 60 && c.M[2 * p + 1] > T - 60 && c.M[2 * p + 1] < B + 60; if (over) { ctx.save(); traceOutline(c); ctx.clip(); put(NIGHT, c.colour); ctx.restore(); } }
}

// One pleat straightens, becomes a slit in the cloth, and the slit opens on the sheet: the same curves all the way, first of the pleat, then of the window.
function slitOf(c, a, m) {
  const f = c.folds[a.foldNo], [A, B] = sides(c, f, 1), chain = (P) => P.slice(0, -1).map((b, i) => { const p = P[Math.max(i - 1, 0)], e = P[i + 1], d = P[Math.min(i + 2, P.length - 1)]; return [b, [b[0] + (e[0] - p[0]) / 6, b[1] + (e[1] - p[1]) / 6], [e[0] - (d[0] - b[0]) / 6, e[1] - (d[1] - b[1]) / 6], e]; });
  const n = A.length, z = smooth(1.05, 2.2, c.s) * 0.66, v = Math.hypot(A[0][0] - B[0][0], A[0][1] - B[0][1]) * z, dx = A[0][0] - A[1][0] + B[0][0] - B[1][0], dy = A[0][1] - A[1][1] + B[0][1] - B[1][1], l = Math.hypot(dx, dy) || 1, x = dx / l * v, y = dy / l * v;
  const cap = halves([B[0], [B[0][0] + x, B[0][1] + y], [A[0][0] + x, A[0][1] + y], A[0]], 0.5), top = [A[n - 1], B[n - 1]], tip = mix(...top, 0.5), up = A[n - 1][1] < A[0][1], left = A[n >> 1][0] < B[n >> 1][0];
  // from the thin end below, up one edge to the hem, and down the other one
  const one = [cap[1], ...chain(A), straight(A[n - 1], tip)], two = [straight(tip, B[n - 1]), ...chain(B).reverse().map(back), cap[0]], r = rimOf(a.b), toLeft = left === up;
  const loop = up ? toLeft ? loopOf(pair(one, CW(8, 15)(r)), pair(two, CW(0, 7)(r))) : loopOf(pair(one, CCW(0, 7)(r)), pair(two, CCW(8, 15)(r))) : toLeft ? loopOf(pair(one, CW(0, 7)(r)), pair(two, CW(8, 15)(r))) : loopOf(pair(one, CCW(8, 15)(r)), pair(two, CCW(0, 7)(r)));
  const line = smooth(0, 0.55, m), open = smooth(0.36, S.tall ? 0.8 : 1, m), sq = smooth(0.35, 1, open), cx = a.b.x + a.b.w / 2, fat = Math.max(...A.map((p, i) => Math.hypot(p[0] - B[i][0], p[1] - B[i][1]))) / 2;
  const lens = (p, half) => { const t = clamp((p[1] - a.b.y) / a.b.h, 0, 1); return [cx + clamp((p[0] - cx) / (a.b.w / 2) * 1.6, -1, 1) * half * (1 - (2 * t - 1) ** 2) ** 0.8, p[1]]; };
  if (m <= 0) return [between(loop, 0, (p) => p)];
  const out = loop.map(({ a: from, b: to, first }) => { const q = from.map((p, i) => mix(mix(p, lens(to[i], fat), line), mix(lens(to[i], a.b.w / 2), to[i], sq), open)); q.first = first; return q; });
  return [m < 1 ? smoothen(out) : out];
}
