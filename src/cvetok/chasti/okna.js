// ─── windows in the cloth ──────────────────────────────────────────────────
// A window is the sign itself: the very curves of the logo, cut into pieces, and every piece knows which part of the rim of the window it becomes.
// So there is no moment when one shape is changed for another: at the beginning it is the sign to the last point, at the end the window.
const box = (x, y, w, h, r) => ({ x, y, w, h, r });
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], straight = (a, b) => [a, mix(a, b, 1 / 3), mix(a, b, 2 / 3), b], back = (c) => [c[3], c[2], c[1], c[0]];
function halves(c, t) { const a = mix(c[0], c[1], t), b = mix(c[1], c[2], t), d = mix(c[2], c[3], t), e = mix(a, b, t), f = mix(b, d, t), g = mix(e, f, t); return [[c[0], a, e, g], [g, f, d, c[3]]]; }
const piece = (c, t0, t1) => { const r = t1 >= 1 ? c : halves(c, t1)[0]; return t0 <= 0 ? r : halves(r, t0 / t1)[1]; };
const reach = (c) => (Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]) + Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) + Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1]) + Math.hypot(c[3][0] - c[2][0], c[3][1] - c[2][1])) / 2;

// The rim of a four-cornered window with round corners, clockwise from the middle of the top: 16 pieces, each corner and each side in two.
function rim(C, R) {
  const at = C.map((c, i) => { // where the rounding begins and ends
    const a = C[(i + 3) % 4], b = C[(i + 1) % 4], la = Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, lb = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1, r = Math.min(R[i], la / 2, lb / 2), p = mix(c, a, r / la), q = mix(c, b, r / lb);
    return { p, q, arc: halves([p, mix(p, c, 0.5523), mix(q, c, 0.5523), q], 0.5) };
  }), out = [];
  for (const i of [0, 1, 2, 3]) { const a = at[i], b = at[(i + 1) % 4], m = mix(a.q, b.p, 0.5); out.push(straight(a.q, m), straight(m, b.p), ...b.arc); }
  return [...out.slice(1), out[0]]; // the first half of the top goes last
}
const rimOf = (b) => rim([[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]], [b.r, b.r, b.r, b.r]);
const run = (from, to) => { const a = []; for (let i = from; ; i = (i + 1) % 16) { a.push(i); if (i === to) return a; } }; // pieces of the rim, clockwise
const CW = (from, to) => (r) => run(from, to).map((i) => r[i]), CCW = (from, to) => (r) => run(from, to).reverse().map((i) => back(r[i]));

// Two lines of curves side by side: cut both at all the joints of either, then piece answers to piece.
function pair(sign, rimPart) {
  const cuts = (line) => { const l = line.map(reach), all = l.reduce((a, b) => a + b, 0) || 1; let s = 0; return [0, ...l.map((x) => (s += x) / all)]; };
  const a = cuts(sign), b = cuts(rimPart), t = [...a, ...b].sort((x, y) => x - y).filter((x, i, all) => !i || x - all[i - 1] > 1e-6), out = [];
  const take = (line, c, from, to) => { const mid = (from + to) / 2; let i = 0; while (i < line.length - 1 && c[i + 1] < mid) i++; const w = c[i + 1] - c[i] || 1; return piece(line[i], clamp((from - c[i]) / w, 0, 1), clamp((to - c[i]) / w, 0, 1)); };
  for (let i = 1; i < t.length; i++) { const c = take(sign, a, t[i - 1], t[i]), p = out.length && out[out.length - 1].a; out.push({ a: c, b: take(rimPart, b, t[i - 1], t[i]), first: !p || bent2(p, c) }); } return out;
}
const bent2 = (p, c) => { const ux = p[3][0] - p[2][0], uy = p[3][1] - p[2][1], vx = c[1][0] - c[0][0], vy = c[1][1] - c[0][1]; return ux * vx + uy * vy < 0.995 * Math.hypot(ux, uy) * Math.hypot(vx, vy); }; // a corner of the sign stays a corner until the very window
const loopOf = (...sides) => sides.flat();
function between(loop, w, from) { // `from` puts a point of the sign on the screen, w goes from the sign to the window
  const out = loop.map(({ a, b, first }) => { const c = a.map((p, i) => mix(from(p), b[i], w)); c.first = first; return c; });
  return w > 0 && w < 1 ? smoothen(out) : out;
}
function smoothen(out) { // where there was no corner there is none on the way either
  out.forEach((c, i) => {
    if (c.first || !i) return; const d = out[i - 1], p = c[0], ux = p[0] - d[2][0], uy = p[1] - d[2][1], vx = c[1][0] - p[0], vy = c[1][1] - p[1], x = ux + vx, y = uy + vy, l = Math.hypot(x, y); if (l < 1e-9) return;
    const u = Math.hypot(ux, uy) / l, v = Math.hypot(vx, vy) / l; d[2] = [p[0] - x * u, p[1] - y * u]; c[1] = [p[0] + x * v, p[1] + y * v];
  });
  return out;
}
function trace(loops) { ctx.beginPath(); for (const l of loops) { ctx.moveTo(...l[0][0]); for (const c of l) ctx.bezierCurveTo(...c[1], ...c[2], ...c[3]); ctx.closePath(); } }
function pane(loops, inside, cloth, light) { // the hole in the cloth, and what lies behind it as it gets lighter there (what is fainter than one shade is not drawn: with almost no opacity Safari paints a gradient white)
  if (cloth) { trace(loops); ctx.strokeStyle = cloth; ctx.lineWidth = S.m * 0.36; ctx.lineJoin = 'round'; ctx.stroke(); }
  trace(loops); ctx.fillStyle = NIGHT; ctx.fill(); if (light < 0.006) return; ctx.save(); trace(loops); ctx.clip(); if (light < 1) ctx.globalAlpha = light; inside(); ctx.restore();
}

// Which side of the sign becomes which part of the rim. Tips go to corners or to the middles of the sides.
const SIDES = {
  leaf: (s, r) => loopOf(pair([s[0]], CCW(6, 13)(r)), pair([s[1]], CCW(14, 5)(r))),
  star: (s, r) => loopOf(...[0, 1, 2, 3].map((i) => pair([s[i]], CW(4 * i, 4 * i + 3)(r)))),
  flame: (s, r) => loopOf(pair(s.slice(0, 4), CCW(2, 13)(r)), pair([s[4]], CCW(0, 1)(r)), pair([s[5]], CCW(14, 15)(r))), // both tongues go to the upper corners
};
// The wave has two backs. It grows as one piece, and only when it is a wide flag it is cut: the cut opens from nothing.
const WAVE_CUT = [0.12, 0.88];
function waveLoops(s, b1, b2, w, from, apart) {
  const t = halves(s[1], WAVE_CUT[0]), l = halves(s[2], WAVE_CUT[1]), xc = (b1.x + b1.w + b2.x) / 2, yt = (b1.y + b2.y) / 2, yb = (b1.y + b1.h + b2.y + b2.h) / 2, e = apart;
  const own = (x, y, u, v) => [lerp(x, u, e), lerp(y, v, e)], R1 = rim([[b1.x, b1.y], own(xc, yt, b1.x + b1.w, b1.y), own(xc, yb, b1.x + b1.w, b1.y + b1.h), [b1.x, b1.y + b1.h]], [b1.r, b1.r * e, b1.r * e, b1.r]);
  const R2 = rim([own(xc, yt, b2.x, b2.y), [b2.x + b2.w, b2.y], [b2.x + b2.w, b2.y + b2.h], own(xc, yb, b2.x, b2.y + b2.h)], [b2.r * e, b2.r, b2.r, b2.r * e]);
  const top1 = pair([s[0], t[0]], CW(11, 1)(R1)), low1 = pair([l[1], s[3]], CW(6, 10)(R1)), top2 = pair([t[1]], CW(14, 1)(R2)), low2 = pair([l[0]], CW(2, 9)(R2));
  if (e <= 0) return [between(loopOf(top1, top2.map((x) => ({ ...x, first: false })), low2, low1.map((x) => ({ ...x, first: false }))), w, from)];
  const A = t[0][3], B = l[0][3]; // the two lips of the cut
  const two = [between(loopOf(top1, pair([straight(A, B)], CW(2, 5)(R1)), low1), w, from), between(loopOf(top2, low2, pair([straight(B, A)], CW(10, 13)(R2))), w, from)]; two.apart = e; return two;
}
// On a phone the second window lies over the first: a strip of the cloth goes round it, or the two pictures run into one.
let lone = 0; // 1 or 2 while only that one of two windows is being painted, so neither picture looks out of the other's window
function seam(loops, cloth) {
  if (loops.length < 2 || !S.tall) return; ctx.save(); trace([loops[1]]); ctx.rect(-S.W, -S.H, 3 * S.W, 3 * S.H); ctx.clip('evenodd'); trace([loops[1]]); ctx.strokeStyle = cloth; ctx.lineWidth = S.m * 0.62 * smooth(0, 1, loops.apart); ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}
